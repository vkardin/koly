"""Turns an approved "wrong group" report (a GitHub issue) into an entry of overrides.json.

    python -m houses.apply_report            reads ISSUE_BODY, ISSUE_NUMBER and COMMENT from the environment

The comment that approves may give the group itself ("ok 4.1"), needed when the reporter was not sure.
Prints a short line for the reply on the issue; exits with 1 when there is nothing to apply.
"""

from __future__ import annotations

import json
import os
import re
import sys
from datetime import date
from pathlib import Path

OVERRIDES = Path(__file__).resolve().parent / "overrides.json"
APPROVE = re.compile(r"^\s*(?:ok|ок|\+|так|да|yes)\b\s*([0-9]{1,4}\.[0-9]{1,2})?", re.I)
# "the whole street", in the approving answer or ticked in the report form
WHOLE_STREET = re.compile(r"вулиц|улиц|street", re.I)
GROUP = re.compile(r"^[0-9]{1,4}\.[0-9]{1,2}$")


def field(body: str, name: str) -> str:
    m = re.search(rf"\*\*{re.escape(name)}:\*\*\s*(.+)", body)
    return m[1].strip() if m else ""


def main() -> int:
    body = os.environ.get("ISSUE_BODY", "")
    comment = os.environ.get("COMMENT", "")
    number = int(os.environ.get("ISSUE_NUMBER", "0") or 0)
    from_comment = None
    if comment:
        m = APPROVE.match(comment)
        if not m:
            print("not an approval")
            return 1
        from_comment = m[1]
    region = field(body, "Region")
    group = from_comment or field(body, "Right group")
    where = re.search(r"\[(-?[0-9.]+),\s*(-?[0-9.]+)\]", field(body, "Where"))
    if not re.fullmatch(r"[a-z-]{2,40}", region or "") or not GROUP.match(group or "") or not where:
        print("Не хватает данных: нужна область, очередь и место. Ответьте, например: ok 4.1")
        return 1
    lat, lon = float(where[1]), float(where[2])
    data = json.loads(OVERRIDES.read_text(encoding="utf-8")) if OVERRIDES.exists() else {"v": 1, "items": []}
    report_text = body.split("**Where:**", 1)[-1]
    if WHOLE_STREET.search(comment or "") or re.search(r"\[(?:whole street|у?ся вулиця|вся улица)\]", report_text, re.I):
        # "Street, number, town" as the apps send it.
        parts = [p.strip() for p in field(body, "Address").split(",")]
        if len(parts) < 3:
            print("Не удалось понять улицу из адреса. Ответьте ok 4.1, чтобы записать только этот дом.")
            return 1
        city, street = parts[-1], ", ".join(parts[:-2])
        items = [o for o in data.get("streets", []) if (o["city"].casefold(), o["street"].casefold()) != (city.casefold(), street.casefold())]
        items.append({"city": city, "street": street, "region": region, "groups": [group], "issue": number, "at": date.today().isoformat()})
        data["streets"] = sorted(items, key=lambda o: (o["city"], o["street"]))
        OVERRIDES.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"Принято для улицы {street} ({city}): группа {group} для домов, чья очередь неизвестна. Дома окрасятся после пересборки, обычно за полчаса.")
        return 0
    # One answer per building: a newer report replaces an older one at the same spot.
    items = [o for o in data["items"] if abs(o["lat"] - lat) > 2e-5 or abs(o["lon"] - lon) > 2e-5]
    items.append({"lat": lat, "lon": lon, "region": region, "groups": [group], "issue": number, "at": date.today().isoformat()})
    data["items"] = sorted(items, key=lambda o: (o["lat"], o["lon"]))
    OVERRIDES.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Принято: группа {group} ({region}). Дом окрасится на карте после пересборки, обычно за полчаса.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
