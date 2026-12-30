"""What DTEK publishes next to the schedule in force: its notice and the weekly "possible" schedule.

Both come from the DTEK pages, read through the open mirror outage-data-ua (the same data as
`DisconSchedule.attention` and `DisconSchedule.preset` on the page):

- `attention.text`: the operator's notice, e.g. that emergency outages replace the schedule in
  part of the region. Published as `notice`, word for word.
- `preset`: the weekly schedule of possible outages per group and weekday. Published as
  `possible` for today and tomorrow, so people see what may happen when the schedule in force is
  empty or does not apply.
"""

from __future__ import annotations

import re
from datetime import date, datetime, time, timedelta
from typing import Callable

from common.http import ProviderError, get
from common.models import DaySchedule
from common.notices import clean
from common.timeutil import KYIV, now_kyiv, today_kyiv

from . import _dtek_site, _mirror

_GPV = re.compile(r"^GPV(\d+)\.(\d+)$")


def _notice(payload: dict) -> str | None:
    attention = payload.get("attention")
    text = attention.get("text") if isinstance(attention, dict) else attention if isinstance(attention, str) else None
    if not isinstance(text, str):
        return None
    return clean(text)


def _current(payload: dict, now: datetime) -> bool:
    """The file speaks about today: yesterday's "schedules do not apply" must not cancel today's hours."""
    fact = payload.get("fact")
    data = fact.get("data") if isinstance(fact, dict) else None
    midnight = str(int(datetime.combine(today_kyiv(now), time(), KYIV).timestamp()))
    if isinstance(data, dict) and midnight in data:
        return True
    try:
        return now - _mirror.refreshed_at(payload) < timedelta(hours=6)
    except ProviderError:
        return False


def _possible(payload: dict, groups: Callable[[str], str | None], today: date) -> list[DaySchedule]:
    preset = payload.get("preset")
    data = preset.get("data") if isinstance(preset, dict) else None
    if not isinstance(data, dict):
        return []
    days: list[DaySchedule] = []
    for day in (today, today + timedelta(days=1)):
        weekday = str(day.isoweekday())
        renamed = {}
        for raw, week in data.items():
            name = groups(raw)
            if name and isinstance(week, dict) and isinstance(week.get(weekday), dict):
                renamed[f"GPV{name}"] = week[weekday]
        if not renamed:
            continue
        stamp = int(datetime.combine(day, time(), KYIV).timestamp())
        fact = {"data": {str(stamp): renamed}, "update": day.strftime("%d.%m.%Y 00:00")}
        days += _dtek_site.parse_fact(fact, "possible").days
    return days


def dtek_groups(raw: str) -> str | None:
    """DTEK's own groups: "GPV2.2" -> "2.2"; CEK's (GPV1001.1 …) are left out."""
    m = _GPV.match(raw)
    return f"{int(m[1])}.{int(m[2])}" if m and int(m[1]) < 1000 else None


def cek_groups(raw: str) -> str | None:
    """CEK groups on DnEM pages: "GPV1003.2" -> "3.2"."""
    m = _GPV.match(raw)
    return f"{int(m[1]) - 1000}.{int(m[2])}" if m and 1001 <= int(m[1]) <= 1099 else None


class DtekExtras:
    """Notice and weekly possible schedule of one DTEK region, from the mirror."""

    def __init__(self, mirror_name: str, groups: Callable[[str], str | None] = dtek_groups) -> None:
        self.url = _mirror.OUTAGE_DATA_UA.format(name=mirror_name)
        self.groups = groups

    def __call__(self) -> tuple[str | None, list[DaySchedule], bool]:
        """Notice, possible schedule, and whether the notice is the mirror's own wording, not the operator's."""
        payload = get(self.url, accept="application/json").json()
        if not isinstance(payload, dict):
            return None, [], False
        meta = payload.get("meta")
        own_words = isinstance(meta, dict) and bool(meta.get("fallback"))
        notice = _notice(payload) if _current(payload, now_kyiv()) else None
        return notice, _possible(payload, self.groups, today_kyiv()), own_words
