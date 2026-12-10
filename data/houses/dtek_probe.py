"""One-off check of how a DTEK shutdowns page answers "which houses of this street, which group".

    python -m houses.dtek_probe --network dnem --city "Кривий Ріг" --street "Чайна" --out ../../koly-addresses/probe

Saves the page and every answer under --out and prints what it found, so the street-at-a-time
collector can be written against the real answers instead of guesses.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

import httpx

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
      "Chrome/131.0 Safari/537.36")


def js_value(page: str, name: str):
    """The JSON assigned to `name` in the page, or None."""
    at = page.find(name)
    if at < 0:
        return None
    m = re.compile(r"\s*=\s*").match(page, at + len(name))
    if not m:
        return None
    try:
        value, _ = json.JSONDecoder().raw_decode(page, m.end())
        return value
    except ValueError:
        return None


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--network", default="dnem")
    p.add_argument("--city", default="Кривий Ріг")
    p.add_argument("--street", default="Чайна")
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args(argv)
    a.out.mkdir(parents=True, exist_ok=True)
    base = f"https://www.dtek-{a.network}.com.ua"
    report: dict = {}
    with httpx.Client(headers={"User-Agent": UA, "Accept-Language": "uk"}, timeout=30, follow_redirects=True) as http:
        r = http.get(base + "/ua/shutdowns", headers={"Accept": "text/html"})
        page = r.text
        (a.out / "page.html").write_text(page, encoding="utf-8")
        report["page"] = {"status": r.status_code, "bytes": len(page), "imperva": "Incapsula" in page}
        report["DisconSchedule keys"] = sorted(set(re.findall(r"DisconSchedule\.(\w+)\s*=", page)))
        m = re.search(r'<meta name="csrf-token" content="([^"]+)"', page)
        token = m[1] if m else None
        report["csrf"] = bool(token)
        report["ajax urls"] = sorted(set(re.findall(r"[\"'](/ua/ajax[^\"']*)[\"']", page)))[:10]
        report["methods in page"] = sorted(set(re.findall(r"method[\"']?\s*[:=]\s*[\"'](\w+)[\"']", page)))[:30]
        streets = js_value(page, "DisconSchedule.streets")
        fact = js_value(page, "DisconSchedule.fact") or {}
        update = fact.get("update", "") if isinstance(fact, dict) else ""
        if isinstance(streets, dict):
            report["streets"] = {"cities": len(streets), "sample cities": list(streets)[:8],
                                 "streets total": sum(len(v) for v in streets.values() if isinstance(v, list))}
            city_key = next((c for c in streets if a.city.casefold() in c.casefold()), None)
            report["city key"] = city_key
            if city_key:
                hits = [s for s in streets[city_key] if a.street.casefold() in s.casefold()]
                report["street hits"] = hits[:10]
        else:
            report["streets"] = type(streets).__name__
            city_key, hits = None, []

        headers = {"X-Requested-With": "XMLHttpRequest", "Referer": base + "/ua/shutdowns",
                   "Accept": "application/json, text/javascript, */*; q=0.01"}
        if token:
            headers["X-CSRF-Token"] = token
        tries = []
        city_value = city_key or ("м. " + a.city)
        for street_value in (report.get("street hits") or [])[:2] or ["вул. " + a.street]:
            tries.append({"method": "getHomeNum", "data[0][name]": "city", "data[0][value]": city_value,
                          "data[1][name]": "street", "data[1][value]": street_value,
                          "data[2][name]": "updateFact", "data[2][value]": update})
        tries.append({"method": "getStreets", "data[0][name]": "city", "data[0][value]": city_value})
        report["answers"] = []
        for n, form in enumerate(tries):
            try:
                resp = http.post(base + "/ua/ajax", data=form, headers=headers)
                body = resp.text
            except httpx.HTTPError as err:
                report["answers"].append({"form": form, "error": str(err)})
                continue
            (a.out / f"answer-{n}.txt").write_text(body, encoding="utf-8")
            entry = {"form": {k: v for k, v in form.items() if "value" in k or k == "method"},
                     "status": resp.status_code, "bytes": len(body), "start": body[:300]}
            try:
                j = resp.json()
                entry["json keys"] = list(j)[:10] if isinstance(j, dict) else type(j).__name__
                data = j.get("data") if isinstance(j, dict) else None
                if isinstance(data, dict):
                    first = list(data.items())[:3]
                    entry["data sample"] = first
                    entry["houses"] = len(data)
            except ValueError:
                pass
            report["answers"].append(entry)
    (a.out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=1)[:4000])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
