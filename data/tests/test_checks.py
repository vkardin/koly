from datetime import timedelta

import pytest

from common.http import NotPublished, ProviderError
from common.models import DaySchedule, Interval, RegionSchedule
from common.timeutil import today_kyiv
from providers._checks import Checked, Source, compare

TODAY = today_kyiv()
T = TODAY.isoformat()
TOMORROW = (TODAY + timedelta(days=1)).isoformat()


def day(date, **groups):
    return DaySchedule(date=date, groups={
        g.replace("_", "."): [Interval(**{"from": a, "to": b, "type": "off"}) for a, b in spans]
        for g, spans in groups.items()
    })


def sched(*days, no=False):
    return RegionSchedule(region_id="lviv", days=list(days), no_schedules=no)


def test_same_when_shared_groups_agree():
    a = sched(day(T, **{"1_1": [("08:00", "12:00")], "1_2": []}))
    b = sched(day(T, **{"1_1": [("08:00", "12:00")]}))
    assert compare(a, b, T) == ("same", [])


def test_different_hours_are_reported_with_the_other_version():
    a = sched(day(T, **{"1_1": [("08:00", "12:00")]}))
    b = sched(day(T, **{"1_1": [("08:00", "12:30")]}))
    result, days = compare(a, b, T)
    assert result == "different"
    assert days[0].groups["1.1"][0].to == "12:30"


def test_day_only_the_other_source_has_is_reported():
    a = sched(day(T, **{"1_1": []}))
    b = sched(day(T, **{"1_1": []}), day(TOMORROW, **{"1_1": [("00:00", "04:00")]}))
    result, days = compare(a, b, T)
    assert result == "different" and [d.date for d in days] == [TOMORROW]


def test_nothing_in_common_gives_no_verdict():
    a = sched(day(T, **{"1_1": []}))
    b = sched(day(T, **{"9_9": []}))
    assert compare(a, b, T)[0] == "none"


class Fake:
    id = "fake"
    region_ids = ["lviv"]
    source_url = "https://example.org"

    def __init__(self, result):
        self.result = result

    def fetch(self):
        if isinstance(self.result, Exception):
            raise self.result
        return [self.result]


def test_checked_records_agreement_and_disagreement():
    main = sched(day(T, **{"1_1": [("08:00", "12:00")]}))
    other = sched(day(T, **{"1_1": [("09:00", "12:00")]}))
    p = Checked(Fake(main), [
        Source("a", "mirror", "A", "https://a", lambda r: main),
        Source("b", "mirror", "B", "https://b", lambda r: other),
        Source("c", "mirror", "C", "https://c", lambda r: (_ for _ in ()).throw(ProviderError("down"))),
        Source("d", "mirror", "D", "https://d", lambda r: (_ for _ in ()).throw(NotPublished("not yet"))),
    ])
    [out] = p.fetch()
    assert [(c.source, c.result) for c in out.checks] == [("a", "same"), ("b", "different"), ("c", "failed")]
    assert out.checks[1].days[0].groups["1.1"][0].from_ == "09:00"


def test_checked_falls_back_to_the_first_working_source():
    other = sched(day(T, **{"1_1": [("09:00", "12:00")]}))
    p = Checked(Fake(ProviderError("parse")), [
        Source("x", "mirror", "X", "https://x", lambda r: (_ for _ in ()).throw(ProviderError("down"))),
        Source("y", "mirror", "Y", "https://y", lambda r: other),
    ])
    [out] = p.fetch()
    assert out.days == other.days
    assert [(c.source, c.result) for c in out.checks] == [("x", "failed")]


def test_checked_keeps_not_published_when_nothing_has_data():
    p = Checked(Fake(NotPublished("none")), [
        Source("x", "mirror", "X", "https://x", lambda r: (_ for _ in ()).throw(NotPublished("none"))),
    ])
    try:
        p.fetch()
    except NotPublished:
        pass
    else:
        raise AssertionError("expected NotPublished")


def test_older_other_source_is_not_shown():
    main = sched(day(T, **{"1_1": [("08:00", "12:00")]})).model_copy(update={"updated_at": f"{T}T13:00:00+02:00"})
    old = sched(day(T, **{"1_1": [("06:00", "08:00")]})).model_copy(update={"updated_at": f"{T}T09:30:00+02:00"})
    [out] = Checked(Fake(main), [Source("m", "mirror", "M", "https://m", lambda r: old)]).fetch()
    assert [(c.result, c.days) for c in out.checks] == [("older", [])]


def test_end_of_day_spellings_agree():
    a = sched(day(T, **{"1_1": [("20:00", "24:00")]}))
    b = sched(day(T, **{"1_1": [("20:00", "23:59")]}))
    assert compare(a, b, T)[0] == "same"


def test_dtek_notice_and_possible_schedule():
    from datetime import date

    from providers._extras import _notice, _possible, cek_groups, dtek_groups

    week = {str(h): ("no" if h <= 2 else "mfirst" if h == 3 else "yes") for h in range(1, 25)}
    payload = {
        "attention": {"text": "<p>Екстрені відключення.</p>\\nГрафіки   не діють."},
        "preset": {"data": {"GPV2.2": {str(d): week for d in range(1, 8)}, "GPV1003.1": {str(d): week for d in range(1, 8)}}},
    }
    assert _notice(payload) == "Екстрені відключення.\\nГрафіки не діють." or _notice(payload).startswith("Екстрені")
    days = _possible(payload, dtek_groups, date(2026, 11, 26))
    assert [d.date for d in days] == ["2026-11-26", "2026-11-27"]
    assert list(days[0].groups) == ["2.2"]
    assert [(i.from_, i.to, i.type) for i in days[0].groups["2.2"]] == [("00:00", "02:00", "off"), ("02:00", "02:30", "maybe")]
    assert list(_possible(payload, cek_groups, date(2026, 11, 26))[0].groups) == ["3.1"]


def test_no_schedules_equals_a_day_without_outages():
    quiet = sched(day(T, **{"1_1": []}), day(TOMORROW, **{"1_1": [("08:00", "10:00")]}))
    assert compare(quiet, sched(day(T, **{"1_1": []}), no=True), T) == ("same", [])
    busy = sched(day(T, **{"1_1": [("08:00", "10:00")]}))
    assert compare(busy, sched(day(T, **{"1_1": []}), no=True), T)[0] == "different"


def test_a_notice_about_the_site_is_not_about_the_power():
    from providers._extras import _notice

    assert _notice({"attention": {"text": "Ми проводимо технічні роботи, деякі сервіси тимчасово недоступні."}}) is None
    assert _notice({"attention": {"text": "Діють аварійні відключення, графіки не застосовуються."}})


def test_poltava_gets_back_the_halves_its_format_loses():
    from providers._mirror import restore_lost_halves

    d = DaySchedule(date=T, groups={"1.2": [Interval(**{"from": a, "to": b, "type": t}) for a, b, t in
                                            [("09:30", "11:00", "off"), ("11:30", "12:00", "maybe"), ("15:00", "17:00", "off"), ("17:00", "17:30", "maybe")]]})
    got = [(i.from_, i.to, i.type) for i in restore_lost_halves(d).groups["1.2"]]
    assert got == [("09:30", "11:30", "off"), ("11:30", "12:00", "maybe"), ("15:00", "17:00", "off"), ("17:00", "17:30", "maybe")]


def test_khmelnytskyi_numeric_dates():
    from datetime import date

    from providers.khmelnytskoblenergo import parse

    page = ("<p>За розпорядженням НЕК «Укренерго» 22.12.2026 р. на Хмельниччині будуть застосовані графіки погодинних відключень (ГПВ).</p>"
            "<p>Години відсутності електроенергії:</p><p>Підчерга 1.1 – 08:00-11:00; 20:00-22:00.</p><p>Підчерга 1.2 – 08:00-11:00.</p>"
            "<p>За розпорядженням НЕК «Укренерго» 21.12.2026 р. на Хмельниччині будуть застосовані графіки.</p>"
            "<p>Години відсутності електроенергії:</p><p>Підчерга 1.1 – 06:00-08:00.</p><p>Підчерга 1.2 – 22:00-24:00.</p>")
    r = parse(page, date(2026, 12, 21))
    assert [d.date for d in r.days] == ["2026-12-21", "2026-12-22"]
    assert r.days[1].groups["1.1"][1].from_ == "20:00" and r.days[0].groups["1.2"][0].to == "24:00"


def test_mykolaiv_rota_is_possible_not_in_force():
    from providers.mykolaivoblenergo import parse

    series = [{"id": i + 1, "start": f"{i // 2:02d}:{i % 2 * 30:02d}:00"} for i in range(48)]
    queues = [{"id": 1, "name": "1.1"}]
    row = lambda slot, kind: {"time_series_id": slot, "outage_queue_id": 1, "type": kind}  # noqa: E731
    day = lambda d, rows: {"from": f"2026-12-{d - 1}T22:00:00Z", "to": f"2026-12-{d}T21:59:00Z", "series": rows}  # noqa: E731
    r = parse([day(21, [row(3, "OFF"), row(1, "POSSIBLE_OUTAGE"), row(2, "POSSIBLE_OUTAGE"), row(4, "POSSIBLE_OUTAGE")]),
               day(22, [row(1, "POSSIBLE_OUTAGE")])], queues, series)
    assert [d.date for d in r.days] == ["2026-12-21"]
    assert [(i.from_, i.to, i.type) for i in r.days[0].groups["1.1"]] == [("01:00", "01:30", "off")]
    assert [(i.from_, i.to) for i in r.possible[0].groups["1.1"]] == [("00:00", "02:00")]
    assert [d.date for d in r.possible] == ["2026-12-21", "2026-12-22"]


def test_an_old_verdict_is_not_kept_for_new_hours(tmp_path):
    import json

    from common.publish import ProviderResult, publish
    from common.timeutil import now_kyiv

    old = sched(day(T, **{"1_1": [("08:00", "11:00")]}))
    new = sched(day(T, **{"1_1": [("08:00", "12:00")]}))
    reads = []

    def svit(_):
        reads.append(1)
        return new

    def region(first):
        p = Checked(Fake(ProviderError("down")), [Source("m", "mirror", "M", "https://m", lambda r: first),
                                                  Source("s", "mirror", "S", "https://s", svit, min_interval=timedelta(minutes=30))])
        p.bind_site(tmp_path)
        r = p.fetch()
        publish(tmp_path, [ProviderResult("fake", "https://example.org", ["lviv"], r)], now_kyiv())
        return json.loads((tmp_path / "v1/regions/lviv.json").read_text())["checks"]

    assert region(old)[0]["result"] == "different"
    assert region(old)[0]["result"] == "different" and len(reads) == 1  # same hours: not asked again
    assert region(new)[0]["result"] == "same" and len(reads) == 2


def emergency_without_hours(updated_at):
    from common.models import Emergency

    return sched(day(T, **{"1_1": []}), day(TOMORROW, **{"1_1": []}), no=True).model_copy(
        update={"updated_at": updated_at, "emergency": Emergency(active=True)})


def test_emergency_without_hours_takes_newer_hours_from_another_source():
    main = emergency_without_hours(f"{T}T01:00:00+02:00")
    hours = sched(day(T, **{"1_1": [("08:00", "12:00")]})).model_copy(update={"updated_at": f"{T}T02:00:00+02:00"})
    [out] = Checked(Fake(main), [
        Source("x", "mirror", "X", "https://x", lambda r: (_ for _ in ()).throw(ProviderError("old"))),
        Source("y", "mirror", "Y", "https://y", lambda r: hours),
    ]).fetch()
    assert out.days == hours.days and out.updated_at == hours.updated_at
    assert out.emergency.active and not out.no_schedules
    assert [(c.source, c.result) for c in out.checks] == [("x", "failed")]


def test_emergency_without_hours_ignores_older_hours():
    main = emergency_without_hours(f"{T}T03:00:00+02:00")
    hours = sched(day(T, **{"1_1": [("08:00", "12:00")]})).model_copy(update={"updated_at": f"{T}T02:00:00+02:00"})
    [out] = Checked(Fake(main), [Source("y", "mirror", "Y", "https://y", lambda r: hours)]).fetch()
    assert out.no_schedules and out.days == main.days[:1]


CANCELLED = "Введені екстрені відключення електроенергії.\nГрафіки відключень при цьому не діють."


def newer_hours():
    return sched(day(T, **{"1_1": [("08:00", "12:00")]})).model_copy(update={"updated_at": f"{T}T02:00:00+02:00"})


@pytest.mark.parametrize("page_notice, copied", [(CANCELLED, None), (None, CANCELLED)])
def test_cancelled_hours_are_not_taken_from_another_source(page_notice, copied):
    main = emergency_without_hours(f"{T}T01:00:00+02:00").model_copy(update={"notice": page_notice})
    source = Source("y", "mirror", "Y", "https://y", lambda r: newer_hours())
    [out] = Checked(Fake(main), [source], lambda: (copied, [])).fetch()
    assert out.no_schedules and out.emergency.active and out.days == main.days[:1]
    assert out.notice == CANCELLED
    assert [(c.result, c.days) for c in out.checks] == [("older", [])]


def test_the_page_without_a_notice_wins_over_an_old_copy():
    main = emergency_without_hours(f"{T}T01:00:00+02:00").model_copy(update={"notice": ""})
    source = Source("y", "mirror", "Y", "https://y", lambda r: newer_hours())
    [out] = Checked(Fake(main), [source], lambda: (CANCELLED, [])).fetch()
    assert out.notice is None and not out.no_schedules and out.days == newer_hours().days


def test_a_schedule_that_may_not_apply_is_still_collected():
    main = emergency_without_hours(f"{T}T01:00:00+02:00")
    source = Source("y", "mirror", "Y", "https://y", lambda r: newer_hours())
    [out] = Checked(Fake(main), [source], lambda: ("Повідомлено про аварію. Графік може не діяти.", [])).fetch()
    assert not out.no_schedules and out.emergency.active and out.days == newer_hours().days


def test_the_latest_of_newer_hours_is_used():
    main = emergency_without_hours(f"{T}T01:00:00+02:00")
    latest = sched(day(T, **{"1_1": [("12:00", "19:30")]})).model_copy(update={"updated_at": f"{T}T03:00:00+02:00"})
    [out] = Checked(Fake(main), [Source("x", "mirror", "X", "https://x", lambda r: newer_hours()),
                                 Source("y", "mirror", "Y", "https://y", lambda r: latest)]).fetch()
    assert out.days == latest.days and out.updated_at == latest.updated_at


def mirror_file(refreshed, date):
    from datetime import datetime, time

    from common.timeutil import KYIV
    stamp = str(int(datetime.combine(date, time(), KYIV).timestamp()))
    hours = {str(h): "no" if h == 13 else "yes" for h in range(1, 25)}
    return {"lastUpdated": refreshed.isoformat(), "fact": {"update": None, "data": {stamp: {"GPV1.1": hours}}}}


def test_mirror_without_an_update_time_and_unchanged_for_hours():
    from common.timeutil import iso_kyiv, now_kyiv
    from providers import _mirror

    now = now_kyiv().replace(second=0, microsecond=0)
    refreshed = now - timedelta(hours=9)
    mirror = _mirror.outage_data_ua("dnipro")
    out = _mirror.parse(mirror_file(refreshed, TODAY), "dnipropetrovsk", TODAY, now, mirror, False)
    assert out.updated_at == iso_kyiv(refreshed)
    assert [(i.from_, i.to) for i in out.days[0].groups["1.1"]] == [("12:00", "13:00")]
    with pytest.raises(ProviderError):  # but an old file that does not reach today says nothing
        _mirror.parse(mirror_file(refreshed, TODAY - timedelta(days=1)), "dnipropetrovsk", TODAY, now, mirror, False)


def published(tmp_path, schedule):
    from common.publish import ProviderResult, publish
    from common.timeutil import now_kyiv

    publish(tmp_path, [ProviderResult("fake", "https://example.org", ["lviv"], [schedule])], now_kyiv())


def fetch(tmp_path, main, *hours, extras=None, stamped=None):
    sources = [Source(str(n), "mirror", str(n), "https://x", lambda r, h=h: h) for n, h in enumerate(hours)]
    provider = Fake(main)
    if stamped is not None:
        provider.reports_emergency = stamped
    checked = Checked(provider, sources, extras)
    checked.bind_site(tmp_path)
    [out] = checked.fetch()
    return out


def at(schedule, time, **more):
    return schedule.model_copy(update={"updated_at": f"{T}T{time}:00+02:00", **more})


OFF = {"1_1": [("08:00", "12:00")]}
LATER = {"1_1": [("13:00", "17:00")]}


def test_todays_hours_stay_when_the_page_moves_on_to_tomorrow(tmp_path):
    published(tmp_path, at(sched(day(T, **OFF)), "10:00"))
    out = fetch(tmp_path, at(sched(day(TOMORROW, **LATER)), "20:00"))
    assert [d.date for d in out.days] == [T, TOMORROW]
    assert out.days[0] == day(T, **OFF)


def test_an_earlier_version_does_not_replace_a_later_one(tmp_path):
    published(tmp_path, at(sched(day(T, **LATER)), "10:00"))
    with pytest.raises(ProviderError):
        fetch(tmp_path, ProviderError("down"), at(sched(day(T, **OFF)), "06:00"))
    assert fetch(tmp_path, ProviderError("down"), at(sched(day(T, **OFF)), "11:00")).days == [day(T, **OFF)]


def test_emergency_hours_stay_when_their_source_is_missed_once(tmp_path):
    main = emergency_without_hours(f"{T}T01:00:00+02:00")
    published(tmp_path, fetch(tmp_path, main, newer_hours()))
    out = fetch(tmp_path, main)
    assert not out.no_schedules and out.emergency.active and out.days == newer_hours().days
    # A newer "emergency, no hours" of the source does end them.
    assert fetch(tmp_path, emergency_without_hours(f"{T}T03:00:00+02:00")).no_schedules


def test_the_notice_survives_a_failed_request(tmp_path):
    main = emergency_without_hours(f"{T}T01:00:00+02:00")
    published(tmp_path, fetch(tmp_path, main, newer_hours(), extras=lambda: (CANCELLED, [])))

    def down():
        raise ProviderError("down")
    out = fetch(tmp_path, main, newer_hours(), extras=down)
    assert out.notice == CANCELLED and out.no_schedules


def test_emergency_known_only_from_the_notice(tmp_path):
    hours = at(sched(day(T, **OFF)), "10:00")
    declared = lambda own: lambda: ("Екстрені відключення. Плановий графік не діє.", [], own)
    out = fetch(tmp_path, hours, extras=declared(True), stamped=False)  # a mirror says nothing of emergencies itself
    assert out.emergency.active and out.no_schedules and out.before == hours.days
    out = fetch(tmp_path, hours, extras=lambda: ("Введені екстрені відключення. Графік може не діяти.", [], True), stamped=False)
    assert out.emergency.active and not out.no_schedules and out.days == hours.days
    out = fetch(tmp_path, hours, extras=declared(True))  # the operator's own data denies the mirror's wording
    assert not out.emergency.active and out.notice is None
    assert fetch(tmp_path, hours, extras=declared(False)).emergency.active  # the operator's own words count


def test_emergency_today_with_tomorrow_already_published(tmp_path):
    from common.models import Emergency

    published(tmp_path, at(sched(day(T, **OFF)), "10:00"))
    main = at(sched(day(TOMORROW, **OFF)), "20:00", emergency=Emergency(active=True))
    out = fetch(tmp_path, main)
    assert [d.date for d in out.days] == [T, TOMORROW] and out.days[0] == day(T, **OFF)
    out = fetch(tmp_path, main, at(sched(day(T, **LATER)), "15:00"))  # changed after our last look
    assert out.days == [day(T, **LATER), day(TOMORROW, **OFF)]


@pytest.mark.parametrize("notice, declared", [
    ("Екстрені відключення. Плановий графік не діє.", True),
    ("Введені аварійні відключення.", True),
    ("Екстрені відключення скасовано. Діють графіки.", False),
    ("У частині області екстрені відключення.", False),
    ("Повідомлено про аварію або масові відключення. Графік може не діяти.", False),
])
def test_emergency_declared(notice, declared):
    from common.notices import emergency_declared

    assert emergency_declared(notice, "kyiv") is declared


@pytest.mark.parametrize("notice, in_effect", [(CANCELLED, False), ("Графік може не діяти.", True)])
def test_a_silent_main_source_does_not_end_the_emergency(tmp_path, notice, in_effect):
    published(tmp_path, fetch(tmp_path, emergency_without_hours(f"{T}T01:00:00+02:00"), extras=lambda: (notice, [])))
    out = fetch(tmp_path, ProviderError("down"), newer_hours(), extras=lambda: (notice, []))
    assert out.emergency.active and out.no_schedules is not in_effect
    assert (out.days if in_effect else out.before) == newer_hours().days
