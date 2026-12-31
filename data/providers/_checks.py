"""Reads a region from more than one source and records whether they agree.

The primary provider decides what is published. Every other source of the same region
(another parser of the operator's site, an open mirror) is read too and compared day by
day, group by group. When they agree the region file says so; when they differ, the other
source's version of the differing days is published next to the main one, with its name and
link, so people can see both. If the primary source fails, the first other source that
works is published instead, so a parsing error at one source does not leave a region empty.
The same goes for emergency mode without hours: newer hours from another source are used, and
the region stays marked as being in emergency mode. When the operator's notice says that schedules
do not apply in the whole region, hours are not taken from anywhere: they are not in effect.
The schedule from before the emergency is published apart, as `before`, only to go by.

Other sources that read the operator's own site are throttled (`min_interval`), so the
operator does not get more requests than before; mirrors live on GitHub and are cheap.
"""

from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path
from typing import Callable

from common.http import NotPublished, ProviderError
from common.models import DaySchedule, Emergency, RegionFile, RegionSchedule, SourceCheck, SourceKind
from common.notices import emergency_declared, schedules_cancelled
from common.timeutil import iso_kyiv, now_kyiv, today_kyiv

from . import _mirror

log = logging.getLogger("koly.checks")


@dataclass(frozen=True)
class Source:
    id: str
    kind: SourceKind
    name: str
    url: str
    read: Callable[[str], RegionSchedule]
    # Sources that hit the operator's own site are read at most this often.
    min_interval: timedelta | None = None
    # The source does not tell "no power" from "possibly no power": only the hours are compared.
    hours_only: bool = False


def mirror(m: _mirror.Mirror, source_id: str) -> Source:
    name = m.page.rstrip("/").rsplit("/", 1)[-1]
    return Source(source_id, "mirror", name, m.page,
                  lambda region_id: _mirror.fetch(m, region_id, today_kyiv(), now_kyiv()))


def svitlobot() -> Source:
    """Svitlobot's open timetables (CC BY 4.0): one more independent copy, the last to be trusted."""
    from . import _svitlobot

    return Source("svitlobot", "mirror", "Svitlobot", _svitlobot.PAGE, lambda region_id: _svitlobot.fetch(region_id),
                  min_interval=timedelta(minutes=30), hours_only=True)


def library(operator_id: str, url: str) -> Source:
    from .uamonitor import _library  # imported late: the library is optional for most tests

    return Source(f"uem:{operator_id}", "library", "ukraine-energy-monitor", url,
                  lambda region_id: asyncio.run(_library(operator_id, region_id, today_kyiv())),
                  min_interval=timedelta(minutes=30))


def _intervals(day: DaySchedule, group: str, hours_only: bool = False) -> list[tuple[str, str, str]]:
    # Some sources end the day at 23:59, others at 24:00: the same moment.
    found = [(i.from_, "24:00" if i.to == "23:59" else i.to, i.type) for i in day.groups.get(group, [])]
    if not hours_only:
        return found
    merged: list[tuple[str, str, str]] = []
    for start, end, _ in found:  # sorted: touching hours are one outage whatever their kind
        if merged and merged[-1][1] == start:
            merged[-1] = (merged[-1][0], end, "off")
        else:
            merged.append((start, end, "off"))
    return merged


def compare(main: RegionSchedule, other: RegionSchedule, today: str,
            hours_only: bool = False) -> tuple[str, list[DaySchedule]]:
    """'same', 'different' or 'none' (nothing to compare) plus the other source's differing days (dates from today on).

    Only groups both sources know are compared: sources sometimes name or list groups
    differently, and a group one of them lacks is not a disagreement about hours.
    """
    if main.no_schedules != other.no_schedules:
        # One says "schedules are not applied", the other lists a day without outages: the same thing,
        # unless the one with a schedule has outages today.
        listed = other if main.no_schedules else main
        busy = any(any(d.groups.values()) for d in listed.days if d.date == today)
        if not busy:
            return "same", []
        return "different", [d for d in other.days if d.date >= today]
    mine = {d.date: d for d in main.days if d.date >= today}
    differing: list[DaySchedule] = []
    compared = 0
    for day in other.days:
        if day.date < today:
            continue
        own = mine.get(day.date)
        if own is None:
            if not other.no_schedules and any(day.groups.values()):
                differing.append(day)  # only the other source has this day yet
            continue
        shared = [g for g in day.groups if g in own.groups]
        if not shared:
            continue
        compared += 1
        if any(_intervals(own, g, hours_only) != _intervals(day, g, hours_only) for g in shared):
            differing.append(DaySchedule(date=day.date, groups={g: day.groups[g] for g in shared}))
    if differing:
        return "different", differing
    # Nothing in common to compare (e.g. the other source has only an older day): no verdict.
    return ("same" if compared or main.no_schedules else "none"), []


def _stamp(schedule: RegionSchedule) -> datetime:
    return datetime.fromisoformat(schedule.updated_at)


def _has_newer_hours(other: RegionSchedule, main: RegionSchedule, today: str) -> bool:
    """`other` has outage hours for today and was updated after `main`."""
    if other.no_schedules or not other.updated_at or not main.updated_at:
        return False
    if datetime.fromisoformat(other.updated_at) <= datetime.fromisoformat(main.updated_at):
        return False
    return any(d.date == today and any(d.groups.values()) for d in other.days)


def _day(days: list[DaySchedule], date: str) -> DaySchedule | None:
    return next((d for d in days if d.date == date), None)


def _without_empty_tomorrow(schedule: RegionSchedule, today: str) -> RegionSchedule:
    """Without schedules only today is listed: an empty tomorrow would read as "no outages tomorrow"."""
    if not schedule.no_schedules:
        return schedule
    kept = [d for d in schedule.days if d.date <= today] or schedule.days[:1]
    return schedule.model_copy(update={"days": kept})


def _with_today(schedule: RegionSchedule, previous: RegionFile | None, today: str) -> RegionSchedule:
    """In the evening some operators replace today's hours with tomorrow's: today stays as last published."""
    if schedule.no_schedules or previous is None or _day(schedule.days, today) or not any(d.date > today for d in schedule.days):
        return schedule
    emergency = previous.status == "no_schedules" and previous.emergency.active
    if emergency and previous.beforeFrom:
        return schedule  # today's hours there are yesterday's
    kept = _day(previous.before if emergency else previous.days, today)
    if kept is None or set(kept.groups) != set(schedule.days[0].groups):
        return schedule
    return schedule.model_copy(update={"days": sorted([kept, *schedule.days], key=lambda d: d.date)})


def _latest_today(main: RegionSchedule, previous: RegionFile | None, readings: list, today: str) -> RegionSchedule:
    """The source has moved on to tomorrow during an emergency: today's hours come from whoever has them latest."""
    known = datetime.fromisoformat(previous.updatedAt) if previous is not None and _day(main.days, today) else None
    found = [s for _, s, _ in readings if s is not None and not s.no_schedules and s.updated_at
             and _day(s.days, today) and (known is None or _stamp(s) > known)]
    if not found:
        return main
    day = _day(max(found, key=_stamp).days, today)
    return main.model_copy(update={"days": [day, *(d for d in main.days if d.date > today)]})


def _rolls_back(schedule: RegionSchedule, previous: RegionFile | None, today: str) -> bool:
    """A stand-in source with an earlier version than the one already published for today."""
    if previous is None or schedule.updated_at is None or previous.status == "no_schedules" or not _day(previous.days, today):
        return False
    return _stamp(schedule) < datetime.fromisoformat(previous.updatedAt)


def _still_newer(previous: RegionFile | None, main: RegionSchedule, today: str) -> bool:
    """The hours published earlier in this emergency are later than the source's "emergency, no hours"."""
    if previous is None or previous.status == "no_schedules" or not previous.emergency.active or not main.updated_at:
        return False
    day = _day(previous.days, today)
    return (day is not None and any(day.groups.values())
            and datetime.fromisoformat(previous.updatedAt) > _stamp(main))


def _previous(site: Path | None, region_id: str) -> RegionFile | None:
    if site is None:
        return None
    path = site / "v1" / "regions" / f"{region_id}.json"
    try:
        return RegionFile.model_validate_json(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


class Checked:
    """`provider` (one region) cross-checked against `sources`, in order of trust."""

    def __init__(self, provider, sources: list[Source], extras=None) -> None:
        self.provider = provider
        self.sources = sources
        # Optional: returns (operator notice, weekly possible schedule) for the region.
        self.extras = extras
        self.id = provider.id
        self.region_ids = list(provider.region_ids)
        self.source_url = provider.source_url
        self.site: Path | None = None
        if hasattr(provider, "min_interval"):
            self.min_interval = provider.min_interval

    def bind_site(self, site: Path) -> None:
        self.site = site

    def _read_all(self, region_id: str, now: datetime, main: RegionSchedule | None = None) -> list[tuple[Source, RegionSchedule | None, str | None]]:
        previous = _previous(self.site, region_id)
        last = {c.source: c for c in previous.checks} if previous else {}
        # A verdict about hours that have changed since is no verdict: then every source is read again.
        changed = main is not None and previous is not None and main.days != previous.days
        out: list[tuple[Source, RegionSchedule | None, str | None]] = []
        for source in self.sources:
            prev = last.get(source.id)
            if (source.min_interval and prev is not None and not changed
                    and now - datetime.fromisoformat(prev.checkedAt) < source.min_interval):
                out.append((source, None, "reuse"))
                continue
            try:
                out.append((source, source.read(region_id), None))
            except NotPublished as error:
                out.append((source, None, f"not published: {error}"))
            except Exception as error:  # someone else's data: anything can go wrong
                out.append((source, None, f"{type(error).__name__}: {error}"[:200]))
        return out

    def fetch(self) -> list[RegionSchedule]:
        region_id = self.region_ids[0]
        now = now_kyiv()
        today = today_kyiv(now).isoformat()
        previous = _previous(self.site, region_id)
        own_today = True
        stand_in = None
        primary_error: Exception | None = None
        try:
            main = self.provider.fetch()[0]
        except Exception as error:
            primary_error = error
            main = None
        else:
            own_today = _day(main.days, today) is not None
            main = _with_today(_without_empty_tomorrow(main, today), previous, today)
        readings = self._read_all(region_id, now, main)
        if main is None:
            # The primary source failed or has nothing yet: publish the first other source that has data.
            for i, (source, schedule, _) in enumerate(readings):
                if schedule is not None and not _rolls_back(schedule, previous, today):
                    log.warning("%s: primary failed (%s), using %s", region_id, primary_error, source.id)
                    main = _with_today(_without_empty_tomorrow(schedule, today), previous, today)
                    stand_in = readings[i]
                    readings = readings[:i] + readings[i + 1:]
                    break
            else:
                if isinstance(primary_error, NotPublished):
                    raise primary_error
                raise ProviderError(str(primary_error)[:400]) from primary_error
        notice, possible = main.notice, None
        own_words = False  # the notice is worded by the mirror, not by the operator
        if self.extras is not None:
            try:
                copied, found, *more = self.extras()
                possible = [d for d in found if d.date >= today]
                if notice is None:  # the operator's page was not read: the mirror's copy of the notice
                    notice, own_words = copied, bool(more and more[0])
            except Exception as error:  # extras never cost the region its schedule
                log.warning("%s: notice and possible schedule not read: %s", region_id, error)
                if notice is None and previous is not None:
                    notice = previous.notice  # a failed request does not withdraw the notice
        notice = notice or None  # "" is a page without a notice
        if emergency_declared(notice, region_id) and not main.emergency.active:
            if not own_words or primary_error is not None or not getattr(self.provider, "reports_emergency", True):
                main = main.model_copy(update={"emergency": Emergency(active=True)})
            else:
                notice = None  # the operator's own data says that schedules apply
        if stand_in and notice and previous is not None and previous.emergency.active and not main.emergency.active:
            # Only the main source tells of the emergency and it did not answer: it is not over because of that.
            main = main.model_copy(update={"emergency": Emergency(active=True)})
        listed: list[RegionSchedule] = []  # hours known, but not in effect
        only_hours = stand_in or not getattr(self.provider, "reports_emergency", True)
        if only_hours and main.emergency.active and not main.no_schedules and schedules_cancelled(notice, region_id):
            # A source that gives only hours cannot tell that they are cancelled: the notice does.
            listed = [main]
            main = main.model_copy(update={
                "no_schedules": True, "updated_at": previous.updatedAt if previous is not None else main.updated_at,
                "days": [DaySchedule(date=today, groups={g: [] for g in main.days[0].groups})]})
        if not own_today and not main.no_schedules and main.emergency.active:
            main = _latest_today(main, previous, readings, today)
        cancelled = main.no_schedules and main.emergency.active and schedules_cancelled(notice, region_id)
        if main.no_schedules and main.emergency.active and not cancelled:
            # Emergency mode without hours: the latest newer hours for today from another source fill them in.
            newer = [i for i, (_, s, _) in enumerate(readings) if s is not None and _has_newer_hours(s, main, today)]
            if newer:
                i = max(newer, key=lambda n: _stamp(readings[n][1]))  # the first of equals: the more trusted one
                source, schedule, _ = readings[i]
                log.warning("%s: emergency without hours, using the hours of %s", region_id, source.id)
                main = main.model_copy(update={
                    "days": schedule.days, "no_schedules": False, "updated_at": schedule.updated_at})
                readings = readings[:i] + readings[i + 1:]
            elif _still_newer(previous, main, today):
                # The source of the hours was not read this time: they have not stopped being true.
                main = main.model_copy(update={
                    "days": [d for d in previous.days if d.date >= today], "no_schedules": False,
                    "updated_at": previous.updatedAt})
        before: list[DaySchedule] = []
        before_at = None
        if main.no_schedules and main.emergency.active:
            # Hours another source still lists: not in effect, but something to go by (see `publish`).
            listed += [s for _, s, _ in readings if s is not None and not s.no_schedules and s.updated_at
                      and any(d.date >= today and any(d.groups.values()) for d in s.days)]
            if listed:
                latest = max(listed, key=_stamp)
                before = [d for d in latest.days if d.date >= today and any(d.groups.values())]
                before_at = latest.updated_at
        last = {c.source: c for c in previous.checks} if previous else {}
        checks: list[SourceCheck] = []
        for source, schedule, note in readings:
            if note == "reuse" and previous is not None and main.days != previous.days:
                # The hours have changed since that verdict (seen only now: the main source failed).
                try:
                    schedule, note = source.read(region_id), None
                except Exception as error:
                    schedule, note = None, f"{type(error).__name__}: {error}"[:200]
            if note == "reuse":
                prev = last[source.id]
                # Keep the earlier reading only while it still says something about today on.
                checks.append(prev.model_copy(update={"days": [d for d in prev.days if d.date >= today]}))
                continue
            base = dict(source=source.id, kind=source.kind, name=source.name, url=source.url,
                        checkedAt=iso_kyiv(now))
            if schedule is None:
                if note and note.startswith("not published"):
                    continue  # nothing to compare yet: not a failure of the source
                checks.append(SourceCheck(**base, result="failed"))
                continue
            result, days = compare(main, schedule, today, source.hours_only)
            if result == "none":
                continue
            if (result == "different" and schedule.updated_at and main.updated_at
                    and datetime.fromisoformat(schedule.updated_at) < datetime.fromisoformat(main.updated_at)):
                # The other source shows an earlier version of the schedule: worth noting, not showing.
                result, days = "older", []
            if result == "different" and cancelled:
                # The other source still lists hours that the operator has cancelled.
                result, days = "older", []
            checks.append(SourceCheck(**base, updatedAt=schedule.updated_at, result=result, days=days))
            if result == "different":
                log.warning("%s: %s disagrees on %s", region_id, source.id, [d.date for d in days] or "schedules")
        update: dict = {"checks": checks, "notice": notice, "before": before, "before_at": before_at}
        if possible is not None:
            update["possible"] = possible
        return [main.model_copy(update=update)]
