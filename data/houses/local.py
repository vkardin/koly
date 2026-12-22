"""Collects the groups of addresses whose directory answers only connections from Ukraine.

Run on any computer in Ukraine, whenever it has power and internet; each run continues where
the last one stopped. The addresses come from the published house tiles, the answers go to the
same cache the GitHub workflow uses (a clone of the `houses-cache` branch):

    python -m houses.local --cache ../../koly-cache/cache --crawler poltava --hours 2

tools/collect-addresses.ps1 does all of it on Windows, including saving the result to GitHub.
"""

from __future__ import annotations

import argparse
import asyncio
import gzip
import json
import logging
import math
import time
from pathlib import Path

import httpx
from shapely.geometry import Point, shape
from shapely.prepared import prep

from common.http import USER_AGENT

from .crawl import CRAWLERS, FIRST, Address, crawl, load_cache, save_cache
from .osm import REGIONS_FILE

SITE = "https://vkardin.github.io/koly/v1/houses/"
LON0, LAT0, K = 22.0, 52.5, 82.0
COS = math.cos(math.radians(48.4))


def _get_json(http: httpx.Client, url: str, tries: int = 6) -> dict:
    """GitHub Pages now and then answers 503 or drops a connection: wait and ask again."""
    for attempt in range(1, tries + 1):
        try:
            resp = http.get(url)
            if resp.status_code < 500:
                return resp.raise_for_status().json()
        except httpx.TransportError:
            if attempt == tries:
                raise
        if attempt < tries:
            time.sleep(min(30, 2 ** attempt))
    return resp.raise_for_status().json()


def addresses(region: str, keep: Path | None = None) -> list[Address]:
    """Every published building of `region`, as the address the directories are asked about.

    With `keep`, the list is saved there and reused while the published map has not changed,
    so a restart does not download every tile again."""
    if keep is not None:
        with httpx.Client(headers={"User-Agent": USER_AGENT}, timeout=30) as http:
            stamp = _get_json(http, SITE + "index.json").get("generatedAt")
        saved = keep / f"addresses-{region}.json.gz"
        if stamp and saved.exists():
            data = json.loads(gzip.decompress(saved.read_bytes()))
            if data.get("generatedAt") == stamp:
                logging.info("map unchanged since %s: using the saved list of addresses", stamp)
                return [Address(*row) for row in data["rows"]]
        out = addresses(region)
        if stamp:
            keep.mkdir(parents=True, exist_ok=True)
            rows = [[a.region, a.city, a.street, a.old_street, a.number] for a in out]
            saved.write_bytes(gzip.compress(json.dumps({"generatedAt": stamp, "rows": rows}, ensure_ascii=False).encode()))
        return out
    geo = json.loads(REGIONS_FILE.read_text(encoding="utf-8"))
    area = shape(next(f["geometry"] for f in geo["features"] if f["properties"]["id"] == region))
    inside = prep(area)
    w, s, e, n = area.bounds
    with httpx.Client(headers={"User-Agent": USER_AGENT}, timeout=30) as http:
        index = _get_json(http, SITE + "index.json")
        size, q = index["tileSize"], index["q"]
        x0, x1 = (w - LON0) * COS * K, (e - LON0) * COS * K
        y0, y1 = (LAT0 - n) * K, (LAT0 - s) * K
        out: list[Address] = []
        for key in index["tiles"]:
            tx, ty = map(int, key.split("_"))
            if not (x0 - size <= tx * size <= x1 and y0 - size <= ty * size <= y1):
                continue
            t = _get_json(http, SITE + key + ".json")
            x = y = 0
            for i in range(len(t["x"])):
                x += t["x"][i]
                y += t["y"][i]
                lon = (tx * size + x / q) / (COS * K) + LON0
                lat = LAT0 - (ty * size + y / q) / K
                if inside.contains(Point(lon, lat)):
                    out.append(Address(region, t["cities"][t["c"][i]], t["streets"][t["s"][i]], "", t["n"][i]))
    return out


# Latin names, so the PowerShell console's code page can't garble the city names.
ALIASES = {"kryvyi-rih": "кривий ріг", "kryvyi rih": "кривий ріг", "dnipro": "дніпро", "kamianske": "кам’янське",
           "nikopol": "нікополь", "kyiv": "київ", "lviv": "львів", "poltava": "полтава"}


def merge_caches(ours: dict[str, dict], theirs: dict[str, dict]) -> dict[str, dict]:
    """Both copies of one cache: per address the newer answer, a found group over a miss of the same day."""
    out = dict(theirs)
    for key, entry in ours.items():
        other = out.get(key)
        if other is None or (entry["t"], bool(entry.get("g"))) >= (other["t"], bool(other.get("g"))):
            out[key] = entry
    return out


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, required=True)
    # Any crawler: besides the Ukraine-only directories, this also helps when a directory starts
    # refusing GitHub's runners (YASNO for Dnipropetrovsk, Dec 2026).
    parser.add_argument("--crawler", default="poltava", choices=sorted(CRAWLERS))
    parser.add_argument("--merge", type=Path, metavar="OTHER",
                        help="merge another copy of this crawler's cache file into ours (newest answer wins) and exit")
    parser.add_argument("--hours", type=float, default=2)
    parser.add_argument("--first", default="", help="cities to look up first, comma-separated, e.g. 'кривий ріг,дніпро'")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    crawler = CRAWLERS[args.crawler]
    if args.merge:
        ours = args.cache / f"{crawler.id}.json.gz"
        merged = merge_caches(load_cache(ours), load_cache(args.merge))
        save_cache(ours, merged)
        print(json.dumps({"merged": len(merged)}))
        return 0
    if crawler.paused:
        print(json.dumps({"crawler": crawler.id, "todo": 0, "run": {}, "paused": crawler.paused}))
        return 0
    if crawler.source:
        parser.error(f"{crawler.id} is read by the GitHub workflows (houses/bystreet.py), not from here")
    # Next to the cache clone, not in it: the list is ours, not something to save to GitHub.
    found = addresses(crawler.region, keep=args.cache.resolve().parent.parent / "koly-addresses")
    logging.info("%d published addresses in %s", len(found), crawler.region)
    first = ([ALIASES.get(c.strip().casefold(), c.strip()) for c in args.first.split(",") if c.strip()]
             or FIRST.get(crawler.id, []))
    summary = asyncio.run(crawl(crawler, found, args.cache, args.hours * 3600, 75, first))
    print(json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
