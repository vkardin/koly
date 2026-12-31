"""Merges fresh provider results with the published site and writes changed files.

Rules:
- A file is rewritten only when its content changed (compared by hash, ignoring
  fetch/generation times), or when the last fetch time is older than HEARTBEAT,
  so clients can tell fresh data from a stopped pipeline.
- A failed provider never replaces published data: the last valid file is kept
  and marked "stale".
- Anything written is validated by the schema models first.
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from pathlib import Path
from typing import Iterable

from pydantic import ValidationError

from .models import DaySchedule, IndexFile, RegionFile, RegionIndexEntry, RegionSchedule
from .regions import REGION_AREA, REGION_NAMES, REGION_ORDER
from .timeutil import iso_kyiv

log = logging.getLogger("koly.publish")

HEARTBEAT = timedelta(minutes=60)
# A region whose source does not answer is marked stale after this time since the last good fetch
# (which is written at least every HEARTBEAT).
STALE_AFTER = timedelta(minutes=100)


@dataclass
class ProviderResult:
    provider_id: str
    source_url: str
    region_ids: list[str]
    schedules: list[RegionSchedule] = field(default_factory=list)
    error: str | None = None
    # True when the source answered but has nothing for today yet (not an incident).
    not_published: bool = False
    # True when the provider was not due this run; its regions stay as published.
    skipped: bool = False


@dataclass
class PublishReport:
    written: list[str] = field(default_factory=list)
    stale: list[str] = field(default_factory=list)
    failed: list[str] = field(default_factory=list)


def _dump(model) -> dict:
    return model.model_dump(mode="json", by_alias=True)


def _content_hash(data: dict, ignore: Iterable[str]) -> str:
    trimmed = {k: v for k, v in data.items() if k not in set(ignore)}
    if "checks" in trimmed:
        # When a source was last read is not news; what it said is.
        trimmed["checks"] = [{k: v for k, v in c.items() if k != "checkedAt"} for c in trimmed["checks"]]
    raw = json.dumps(trimmed, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )
    os.replace(tmp, path)


def _load_region(path: Path) -> RegionFile | None:
    if not path.exists():
        return None
    try:
        return RegionFile.model_validate_json(path.read_text(encoding="utf-8"))
    except (ValidationError, ValueError) as error:
        log.warning("published %s is invalid, ignoring it: %s", path.name, error)
        return None


def _older_than(stamp: str, now: datetime, age: timedelta) -> bool:
    return now - datetime.fromisoformat(stamp) >= age


def _shift(date: str, days: int) -> str:
    return (datetime.fromisoformat(date) + timedelta(days=days)).date().isoformat()


def _before(
    schedule: RegionSchedule, previous: RegionFile | None, today: str
) -> tuple[list[DaySchedule], str | None, str | None]:
    """The last known hours for an emergency without hours, when they were updated and whose they are.

    First what was published before the emergency. Operators go on changing the hours on their pages
    while it lasts, so a later version from another source replaces it. Empty once real hours are back.
    After midnight, until somebody has hours for the new day, yesterday's stand in for them: the third
    value is then yesterday's date, and the apps say so. They are never carried further than one day.
    """
    if not (schedule.no_schedules and schedule.emergency.active):
        return [], None, None
    kept: list[DaySchedule] = []
    kept_at = None
    if previous is not None:
        kept, kept_at = previous.before, previous.beforeAt
        if previous.status != "no_schedules" and any(any(d.groups.values()) for d in previous.days):
            kept, kept_at = previous.days, previous.updatedAt
    yesterday = _shift(today, -1)
    copied = _shift(previous.beforeFrom, 1) if previous is not None and previous.beforeFrom else None
    copy = next((d for d in kept if d.date == today == copied), None)
    kept = [d for d in kept if d.date != copied]
    days = {d.date: d for d in schedule.before}
    later = bool(days) and (kept_at is None or (
        schedule.before_at is not None
        and datetime.fromisoformat(schedule.before_at) > datetime.fromisoformat(kept_at)))
    old = {d.date: d for d in kept}
    merged = old | days if later else days | old
    found = [merged[date] for date in sorted(merged) if date >= today and any(merged[date].groups.values())]
    copied_from = None
    if not any(d.date == today for d in found):
        last = next((d for d in kept if d.date == yesterday and any(d.groups.values())), None)
        copy = copy or (DaySchedule(date=today, groups=last.groups) if last else None)
        if copy is not None:
            found, copied_from = [copy, *found], yesterday
    return found, (schedule.before_at if later else kept_at) if found else None, copied_from


def publish(site: Path, results: list[ProviderResult], now: datetime) -> PublishReport:
    v1 = site / "v1"
    regions_dir = v1 / "regions"
    report = PublishReport()
    now_iso = iso_kyiv(now)
    current: dict[str, RegionFile] = {}

    for path in sorted(regions_dir.glob("*.json")) if regions_dir.exists() else []:
        region = _load_region(path)
        if region:
            current[region.id] = region

    for result in results:
        if result.skipped:
            continue
        fresh = {s.region_id: s for s in result.schedules} if not result.error else {}
        for region_id in result.region_ids:
            previous = current.get(region_id)
            schedule = fresh.get(region_id)
            candidate: RegionFile | None = None
            if schedule is not None:
                updated_at = schedule.updated_at
                if updated_at is None:
                    # No timestamp at the source: keep the previous one while days are unchanged.
                    same_days = previous is not None and [_dump(d) for d in previous.days] == [
                        _dump(d) for d in schedule.days
                    ]
                    updated_at = previous.updatedAt if same_days else now_iso
                before, before_at, before_from = _before(schedule, previous, now_iso[:10])
                try:
                    candidate = RegionFile(
                        id=region_id,
                        provider=result.provider_id,
                        sourceUrl=result.source_url,
                        fetchedAt=now_iso,
                        updatedAt=updated_at,
                        status="no_schedules" if schedule.no_schedules else "ok",
                        emergency=schedule.emergency,
                        days=schedule.days,
                        checks=schedule.checks,
                        notice=schedule.notice,
                        possible=schedule.possible,
                        before=before,
                        beforeAt=before_at,
                        beforeFrom=before_from,
                    )
                except ValidationError as error:
                    log.error("%s: schedule failed validation: %s", region_id, error)
            if candidate is None:
                reason = result.error or "no valid schedule for region"
                log.error("%s/%s failed: %s", result.provider_id, region_id, reason)
                if previous is None:
                    report.failed.append(region_id)
                    continue
                has_today = any(d.date == now_iso[:10] for d in previous.days)
                if has_today and not _older_than(previous.fetchedAt, now, STALE_AFTER):
                    continue  # one missed reading is not outdated data
                report.stale.append(region_id)
                # "No schedules" stays what it is: marked stale, its empty days would read as power all day.
                # Apps see the age of the file themselves.
                if previous.status in ("stale", "no_schedules"):
                    continue
                candidate = previous.model_copy(update={"status": "stale"})
            elif previous is not None:
                same = _content_hash(_dump(candidate), ["fetchedAt"]) == _content_hash(
                    _dump(previous), ["fetchedAt"]
                )
                if same and not _older_than(previous.fetchedAt, now, HEARTBEAT):
                    continue

            RegionFile.model_validate(_dump(candidate))
            _write_json(regions_dir / f"{region_id}.json", _dump(candidate))
            current[region_id] = candidate
            report.written.append(f"v1/regions/{region_id}.json")

    _publish_index(v1, current, now_iso, now, report)
    nojekyll = site / ".nojekyll"
    if not nojekyll.exists():
        nojekyll.write_text("", encoding="utf-8")
    return report


def _publish_index(
    v1: Path, regions: dict[str, RegionFile], now_iso: str, now: datetime, report: PublishReport
) -> None:
    order = {rid: i for i, rid in enumerate(REGION_ORDER)}
    entries = [
        RegionIndexEntry(
            id=r.id,
            area=REGION_AREA.get(r.id),
            name=REGION_NAMES[r.id],
            provider=r.provider,
            groups=r.groups(),
            updatedAt=r.updatedAt,
            status=r.status,
        )
        for r in sorted(regions.values(), key=lambda r: order.get(r.id, len(order)))
        if r.id in REGION_NAMES
    ]
    if not entries:
        log.error("no regions with data, index not written")
        return
    index = IndexFile(generatedAt=now_iso, regions=entries)
    path = v1 / "index.json"
    if path.exists():
        try:
            old = IndexFile.model_validate_json(path.read_text(encoding="utf-8"))
            if _content_hash(_dump(old), ["generatedAt"]) == _content_hash(
                _dump(index), ["generatedAt"]
            ) and not _older_than(old.generatedAt, now, HEARTBEAT):
                return
        except (ValidationError, ValueError):
            pass
    _write_json(path, _dump(index))
    report.written.append("v1/index.json")
