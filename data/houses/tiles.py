"""Builds the house layer of the power map: small tiles of buildings with their group.

    python -m houses.tiles --osm out/ --cache cache/ --site ../site

Tiles are squares of TILE map units (an equirectangular projection scaled for latitude 48.4, about 11 km) in
`v1/houses/<tx>_<ty>.json`, listed in `v1/houses/index.json`. A tile holds every addressed
building in it (a point, its street and number) and, where an operator's directory gave one,
its group; plus the streets to draw under them. Clients colour each building by its group's
schedule right now, so tiles change only when the buildings or the directory answers do.

Map data © OpenStreetMap contributors, ODbL. The published tiles are a derived database under
the same licence.
"""

from __future__ import annotations

import argparse
import gzip
import json
import logging
import math
import os
from collections import defaultdict
from pathlib import Path

from shapely.geometry import LineString, Polygon

from .crawl import CRAWLERS, Address, load_cache, read_buildings

log = logging.getLogger("koly.houses.tiles")

# Same projection as data/tools/make_map.py.
LON0, LAT0, K = 22.0, 52.5, 82.0
COS = math.cos(math.radians(48.4))
TILE = 8  # map units per tile side
CITY_MIN = 300  # towns smaller than this are not listed in the coverage by town
Q = 1024  # building positions: 1/Q of a unit (~1.3 m)
QR = 256  # street vertices: 1/QR of a unit (~5 m)


def project(lon: float, lat: float) -> tuple[float, float]:
    return (lon - LON0) * COS * K, (LAT0 - lat) * K


def _groups_for(addr: Address, caches: dict[str, dict[str, dict]]) -> tuple[str, tuple[str, ...]] | None:
    """(schedule region, groups) from the first crawler of the building's region that placed it."""
    for crawler in CRAWLERS.values():
        if crawler.region != addr.region:
            continue
        entry = caches.get(crawler.id, {}).get(addr.key)
        if entry and entry.get("g"):
            return crawler.publishes_as, tuple(entry["g"])
    return None


def _outline(shape: str, qx: int, qy: int, ox: float, oy: float) -> list[int] | int:
    """A building outline as offsets from the building's point, simplified to about a metre."""
    if not shape:
        return 0
    pts = [project(*map(float, p.split(","))) for p in shape.split(" ")]
    if len(pts) < 3:
        return 0
    try:
        poly = Polygon(pts).simplify(0.6 / Q * 1.36, preserve_topology=True)
    except Exception:  # broken outlines exist; the point is enough then
        return 0
    if poly.is_empty or not hasattr(poly, "exterior"):
        return 0
    out: list[int] = []
    for vx, vy in list(poly.exterior.coords)[:-1]:
        out += [round((vx - ox) * Q) - qx, round((vy - oy) * Q) - qy]
    return out if len(out) >= 6 else 0


def _write(path: Path, data: dict) -> bool:
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    if path.exists() and path.read_text(encoding="utf-8") == raw:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(raw, encoding="utf-8")
    os.replace(tmp, path)
    return True


OVERRIDES = Path(__file__).resolve().parent / "overrides.json"
OVERRIDE_TOLERANCE = 4 / 1357  # map units: a report carries the building's own point, so a few metres


def load_overrides(path: Path = OVERRIDES) -> dict[tuple[int, int], list[tuple[float, float, str, tuple[str, ...]]]]:
    """Groups confirmed from approved reports, keyed by a coarse grid of their points."""
    if not path.exists():
        return {}
    grid: dict[tuple[int, int], list] = defaultdict(list)
    for o in json.loads(path.read_text(encoding="utf-8")).get("items", []):
        x, y = project(o["lon"], o["lat"])
        grid[(round(x * 100), round(y * 100))].append((x, y, o["region"], tuple(o["groups"])))
    return grid


def load_street_overrides(path: Path = OVERRIDES) -> dict[tuple[str, str], tuple[str, tuple[str, ...]]]:
    """Whole streets confirmed from reports: (town, street) -> (region, groups)."""
    if not path.exists():
        return {}
    return {(o["city"].casefold(), o["street"].casefold()): (o["region"], tuple(o["groups"]))
            for o in json.loads(path.read_text(encoding="utf-8")).get("streets", [])}


def _override_for(grid, x: float, y: float):
    gx, gy = round(x * 100), round(y * 100)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for ox, oy, region, groups in grid.get((gx + dx, gy + dy), ()):
                if abs(ox - x) < OVERRIDE_TOLERANCE and abs(oy - y) < OVERRIDE_TOLERANCE:
                    return region, groups
    return None


# Inferring a building's group from its neighbours: a substation feeds whole blocks, so a building
# whose neighbours all share one group almost surely has it too. Unanimous neighbours only.
# Checked on the published data (hiding known buildings): 99.5% right.
SAME_STREET_M = 400   # known buildings of the same street within this distance...
SAME_STREET_MIN = 3   # ...at least this many, all in one group
NEARBY_M = 150        # or any known buildings within this distance...
NEARBY_MIN = 4        # ...at least this many, all in one group
M_PER_UNIT = 1357.0


def infer_from_neighbours(tiles) -> dict[tuple[float, float], tuple[str, tuple[str, ...]]]:
    cell = SAME_STREET_M / M_PER_UNIT
    grid: dict[tuple[int, int], list] = defaultdict(list)
    for houses in tiles.values():
        for x, y, addr, found, _ in houses:
            if found:
                grid[(int(x // cell), int(y // cell))].append((x, y, addr.city, addr.street.casefold(), found))
    out = {}
    for houses in tiles.values():
        for x, y, addr, found, _ in houses:
            if found:
                continue
            same, near = set(), set()
            n_same = n_near = 0
            cx, cy = int(x // cell), int(y // cell)
            street = addr.street.casefold()
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for hx, hy, hc, hs, hg in grid.get((cx + dx, cy + dy), ()):
                        d = math.hypot(hx - x, hy - y) * M_PER_UNIT
                        if d <= SAME_STREET_M and hc == addr.city and hs == street:
                            same.add(hg)
                            n_same += 1
                        if d <= NEARBY_M:
                            near.add(hg)
                            n_near += 1
            if n_same >= SAME_STREET_MIN and len(same) == 1:
                out[(x, y)] = next(iter(same))
            elif n_near >= NEARBY_MIN and len(near) == 1:
                out[(x, y)] = next(iter(near))
    return out


def build(osm: Path, cache_dir: Path, site: Path, generated_at: str) -> dict:
    caches = {cid: load_cache(cache_dir / f"{cid}.json.gz") for cid in CRAWLERS}
    overrides = load_overrides()
    streets_set = load_street_overrides()
    # Only regions with an open address directory: elsewhere every building would be "group unknown",
    # and the map keeps showing the region instead.
    covered = {c.region for c in CRAWLERS.values()}
    tiles: dict[tuple[int, int], list] = defaultdict(list)
    coverage: dict[str, dict[str, int]] = defaultdict(lambda: {"houses": 0, "withGroup": 0})
    by_city: dict[tuple[str, str], list[int]] = defaultdict(lambda: [0, 0])
    for addr, lon, lat, shape in read_buildings(osm / "buildings.tsv.gz", shapes=True):
        if addr.region not in covered:
            continue
        x, y = project(lon, lat)
        key = (math.floor(x / TILE), math.floor(y / TILE))
        # An approved report wins over the directory: someone who lives there said so.
        # A confirmed building wins; a confirmed street only fills buildings the directory has no group for
        # (long streets are often split between groups).
        found = (_override_for(overrides, x, y) or _groups_for(addr, caches)
                 or streets_set.get((addr.city.casefold(), addr.street.casefold())))
        tiles[key].append((x, y, addr, found, shape))
        coverage[addr.region]["houses"] += 1
        by_city[(addr.region, addr.city)][0] += 1
        if found:
            coverage[addr.region]["withGroup"] += 1
            by_city[(addr.region, addr.city)][1] += 1

    inferred = infer_from_neighbours(tiles)
    for houses in tiles.values():
        for x, y, addr, found, shape in houses:
            if (x, y) in inferred:
                coverage[addr.region]["inferred"] = coverage[addr.region].get("inferred", 0) + 1
                bc = by_city[(addr.region, addr.city)]
                if len(bc) == 2:
                    bc.append(0)
                bc[2] += 1

    roads: dict[tuple[int, int], list] = defaultdict(list)
    with gzip.open(osm / "roads.tsv.gz", "rt", encoding="utf-8") as f:
        for line in f:
            cls, _, coords = line.rstrip("\n").partition("\t")
            pts = [project(*map(float, p.split(","))) for p in coords.split(" ")]
            if len(pts) > 2:
                pts = list(LineString(pts).simplify(0.5 / QR).coords)
            touched = {(math.floor(px / TILE), math.floor(py / TILE)) for px, py in pts}
            for t in touched:
                if t in tiles:
                    roads[t].append((int(cls), pts))

    out_dir = site / "v1" / "houses"
    written = 0
    # Street index for the map's address search: (region, city, street) -> tiles it is in.
    street_tiles: dict[tuple[str, str, str], dict[str, int]] = defaultdict(dict)
    names: set[str] = set()
    for (tx, ty), houses in tiles.items():
        ox, oy = tx * TILE, ty * TILE
        houses.sort(key=lambda h: (h[1], h[0]))
        outlines: list = []
        regions: list[str] = []
        group_sets: dict[tuple[int, tuple[str, ...]], int] = {}
        streets: dict[str, int] = {}
        cities: dict[str, int] = {}
        xs, ys, gs, ss, cs, ns, est = [], [], [], [], [], [], []
        px = py = 0
        for i, (x, y, addr, found, shape) in enumerate(houses):
            if not found and (x, y) in inferred:
                found = inferred[(x, y)]
                est.append(i)
            qx, qy = round((x - ox) * Q), round((y - oy) * Q)
            outlines.append(_outline(shape, qx, qy, ox, oy))
            xs.append(qx - px)
            ys.append(qy - py)
            px, py = qx, qy
            if found:
                region, groups = found
                if region not in regions:
                    regions.append(region)
                gs.append(group_sets.setdefault((regions.index(region), groups), len(group_sets)))
            else:
                gs.append(-1)
            ss.append(streets.setdefault(addr.street, len(streets)))
            st = street_tiles[(addr.region, addr.city, addr.street)]
            st[f"{tx}_{ty}"] = st.get(f"{tx}_{ty}", 0) + 1
            cs.append(cities.setdefault(addr.city, len(cities)))
            ns.append(addr.number)
        lines = []
        for cls, pts in sorted(roads.get((tx, ty), []), key=lambda r: -r[0]):
            flat = [cls]
            lx = ly = None
            for vx, vy in pts:
                qx, qy = round((vx - ox) * QR), round((vy - oy) * QR)
                if lx is None:
                    flat += [qx, qy]
                elif (qx, qy) != (lx, ly):
                    flat += [qx - lx, qy - ly]
                lx, ly = qx, qy
            if len(flat) >= 5:
                lines.append(flat)
        data = {
            "v": 1, "tile": [tx, ty],
            "regions": regions,
            "groups": [[ri, *g] for (ri, g) in group_sets],
            "cities": list(cities), "streets": list(streets),
            "x": xs, "y": ys, "g": gs, "c": cs, "s": ss, "n": ns,
            # Outline of each building: vertex offsets from its point in 1/Q units, dx,dy pairs; 0 if none.
            "p": outlines,
            "roads": lines,
        }
        if est:
            # Buildings whose group is inferred from their neighbours, not from a directory.
            data["e"] = est
        name = f"{tx}_{ty}.json"
        names.add(name)
        written += _write(out_dir / name, data)
    for old in out_dir.glob("*_*.json"):
        if old.name not in names:
            old.unlink()
    index = {
        "v": 1, "tileSize": TILE, "q": Q, "qRoads": QR,
        "projection": {"lon0": LON0, "lat0": LAT0, "k": K, "cosLat": round(COS, 9)},
        "attribution": "© OpenStreetMap contributors (ODbL)",
        "streets": "streets.json",
        "tiles": {f"{tx}_{ty}": len(h) for (tx, ty), h in sorted(tiles.items())},
        "coverage": {r: coverage[r] for r in sorted(coverage)},
        # Per town with at least CITY_MIN buildings: [buildings, with a known group, inferred from neighbours].
        "cities": {r: {c: v for (rr, c), v in sorted(by_city.items()) if rr == r and v[0] >= CITY_MIN}
                   for r in sorted(coverage)},
    }
    region_list = sorted({r for r, _, _ in street_tiles})
    items = sorted(street_tiles.items(), key=lambda kv: -sum(kv[1].values()))
    written += _write(out_dir / "streets.json", {
        "v": 1, "regions": region_list,
        "items": [[region_list.index(r), c, st, sorted(t, key=lambda k: -t[k])] for (r, c, st), t in items],
    })
    names.add("streets.json")
    index_path = out_dir / "index.json"
    try:
        old = json.loads(index_path.read_text(encoding="utf-8"))
        old.pop("generatedAt", None)
    except (OSError, ValueError):
        old = None
    if old != index or written:
        _write(index_path, {**index, "generatedAt": generated_at})
    log.info("%d tiles, %d rewritten; coverage %s", len(tiles), written, dict(coverage))
    return index


def main(argv: list[str] | None = None) -> int:
    from common.timeutil import iso_kyiv, now_kyiv

    parser = argparse.ArgumentParser()
    parser.add_argument("--osm", type=Path, required=True)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--site", type=Path, required=True)
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    build(args.osm, args.cache, args.site, iso_kyiv(now_kyiv()))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
