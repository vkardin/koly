"""Finds the outage group of every addressed building in the operators' open address directories.

    python -m houses.crawl --buildings out/buildings.tsv.gz --cache cache/ --crawler yasno-kem --budget 300

The directories are the ones the operators offer on their own sites for "find your group by
address" (read through the open library `ukraine-energy-monitor`). They are walked slowly:
one request at a time, at least a second apart (more where the library asks for it), every
answer cached, so a full pass over a region takes days of small runs, not a burst. Endpoints
behind a captcha, personal accounts and anything by name are never used.

Accuracy over coverage: a building gets a group only when its settlement, street and number
each match exactly one directory entry. Anything ambiguous stays without a group.

Results go to `cache/<crawler>.json.gz`: address key → {"g": [groups], "t": date} or
{"m": why it was not found, "t": date}. Groups of addresses rarely change: a found group is
checked again after `--max-age` days (about two and a half months), a miss after a month.
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import gzip
import json
import logging
import time
from collections import Counter
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path
from typing import Iterable

log = logging.getLogger("koly.houses.crawl")


@dataclass(frozen=True)
class Crawler:
    id: str
    operator: str  # operator id in ukraine-energy-monitor
    region: str  # where the buildings are (map region)
    publishes_as: str  # region id whose schedule the groups belong to
    # Only addresses another crawler could not place (e.g. CEK after DTEK in Dnipropetrovsk).
    after: str | None = None
    # The directory answers only connections from Ukraine: collected with houses/local.py on a
    # computer there, not by the GitHub workflow.
    local: bool = False
    # Answers with a whole street at once (houses/bystreet.py); the value names the source there.
    source: str | None = None
    # Why nothing is asked for now; groups collected earlier stay on the map.
    paused: str | None = None


# In order of trust: the first one that placed a building gives its group.
CRAWLERS: dict[str, Crawler] = {c.id: c for c in [
    Crawler("dtek-kem", "dtek-kem", "kyiv-city", "kyiv-city", source="dtek-kem"),
    Crawler("dtek-krem", "dtek-krem", "kyiv", "kyiv", source="dtek-krem"),
    Crawler("dtek-dnem", "dtek-dnem", "dnipropetrovsk", "dnipropetrovsk", source="dtek-dnem"),
    Crawler("dtek-oem", "dtek-oem", "odesa", "odesa", source="dtek-oem"),
    Crawler("lviv", "lviv-oe", "lviv", "lviv", source="loe"),
    Crawler("ternopil-streets", "ternopil-oe", "ternopil", "ternopil", source="ternopil"),
    Crawler("zakarpattia", "zakarpattia-oe", "zakarpattia", "zakarpattia", source="zakarpattia"),
    Crawler("prykarpattia", "prykarpattia-oe", "ivano-frankivsk", "ivano-frankivsk", source="prykarpattia"),
    Crawler("yasno-kem", "dtek-kem", "kyiv-city", "kyiv-city"),
    Crawler("yasno-dnem", "dtek-dnem", "dnipropetrovsk", "dnipropetrovsk"),
    Crawler("yasno-cek", "cek", "dnipropetrovsk", "dnipropetrovsk-cek", after="yasno-dnem"),
    Crawler("loe", "lviv-oe", "lviv", "lviv"),
    Crawler("ternopil", "ternopil-oe", "ternopil", "ternopil"),
    Crawler("khmelnytskyi", "khmelnytskyi-oe", "khmelnytskyi", "khmelnytskyi"),
    Crawler("mykolaiv", "mykolaiv-oe", "mykolaiv", "mykolaiv"),
    # Since December 2026 the site gives our named client an empty list of settlements, and the full
    # one only to browsers. We do not pose as one: this waits for the operator's permission.
    Crawler("zhytomyr", "zhytomyr-oe", "zhytomyr", "zhytomyr", paused="the operator's site does not serve collectors"),
    Crawler("poltava", "poltava-oe", "poltava", "poltava", local=True),
]}

MIN_GAP = 1.0  # seconds between requests to one directory, whatever the library allows
# YASNO's public API serves its own app to millions of people; a few requests a second from us
# are nothing next to that, and its directories are by far the largest (Kyiv, Dnipropetrovsk).
GAPS = {"dtek-kem": 0.35, "dtek-dnem": 0.35, "cek": 0.5}
# Raised whenever matching improves: addresses missed by an older matcher are looked up again.
MATCHER = 9
# Misses of version 8 that were wrong: "ambiguous" for a town listed under two branches of the operator
# (Poltava, Kremenchuk), "city" while the site's search was broken (Zhytomyr, December 2026).
REDO = {8: {"ambiguous", "city"}}
MISS_AGE_DAYS = 30
# Cities looked up before the rest of their region: where the apps are tested first.
FIRST = {"dtek-dnem": ["кривий ріг", "дніпро"], "yasno-dnem": ["кривий ріг", "дніпро"], "yasno-cek": ["кривий ріг", "дніпро"]}
BAN_PAUSE = 20 * 60  # seconds to wait after a directory's firewall refused us (GitHub saw 15+ min bans)


@dataclass
class Address:
    region: str
    city: str
    street: str
    old_street: str
    number: str

    @property
    def key(self) -> str:
        return "|".join(x.casefold() for x in (self.region, self.city, self.street, self.number))


def _street_only(street: str) -> str:
    """Some mappers put the whole address into the street: "вулиця Шевченка, 45, Полтава, 36000"."""
    parts = [p.strip() for p in street.split(",") if p.strip()]
    if len(parts) < 2:
        return street
    return next((p for p in parts if any(w.strip(".").casefold() in _KINDS and _KINDS[w.strip(".").casefold()] for w in p.split())), parts[0])


def read_buildings(path: Path, region: str | None = None, shapes: bool = False) -> Iterable[tuple]:
    """(address, lon, lat), plus the outline ("lon,lat lon,lat …" or "") when `shapes` is set."""
    with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f, delimiter="\t", quoting=csv.QUOTE_NONE):
            if region and row["region"] != region:
                continue
            addr = Address(row["region"], row["city"], _street_only(row["street"]), row["old_street"], row["number"])
            if shapes:
                yield addr, float(row["lon"]), float(row["lat"]), row.get("shape") or ""
            else:
                yield addr, float(row["lon"]), float(row["lat"])


def load_cache(path: Path) -> dict[str, dict]:
    if not path.exists():
        return {}
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return json.load(f)


def save_cache(path: Path, cache: dict[str, dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    with gzip.open(tmp, "wt", encoding="utf-8", compresslevel=9) as f:
        json.dump(cache, f, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    tmp.replace(path)


# ---- matching directory entries ----

# Kinds of street and settlement, in their usual spellings. Two names match when their words match
# once these are set aside, and their kinds agree whenever both names give one.
_KINDS = {
    "вулиця": "вул", "вул": "вул", "ул": "вул",
    "провулок": "пров", "пров": "пров", "пер": "пров",
    "проспект": "просп", "просп": "просп", "пр-т": "просп", "пр": "просп",
    "бульвар": "бул", "бульв": "бул", "бул": "бул",
    "площа": "пл", "пл": "пл", "майдан": "майдан",
    "тупик": "туп", "туп": "туп", "узвіз": "узвіз", "шосе": "шосе", "набережна": "наб", "наб": "наб",
    "проїзд": "проїзд", "алея": "алея", "в'їзд": "вїзд", "вїзд": "вїзд", "лінія": "лінія", "квартал": "кв", "кв": "кв",
    "мікрорайон": "мкр", "мкр": "мкр", "мкрн": "мкр", "мкр-н": "мкр", "м-н": "мкр", "мрн": "мкр", "мікр": "мкр",
    "масив": "масив", "урочище": "ур",
    "місто": "", "м": "", "село": "", "с": "", "сел": "", "селище": "", "смт": "", "с-ще": "", "сщ": "", "хутір": "", "х": "",
}
_TOKEN = __import__("re").compile(r"[^\W_]+(?:['’ʼ-][^\W_]+)*")
# "1-ша", "1-й", "2-га", "3-я": an ordinal is its number, whatever the ending.
_ORDINAL = __import__("re").compile(r"^([0-9]{1,3})(?:-?(?:й|ий|ій|а|ша|га|тя|я|е|ге|ше|те))?$")


_PARENS = __import__("re").compile(r"\([^()]*\)")
# Ordinals written as words: "пров. Протипохилий перший" is "1-й Протипохилий провулок".
_WORD_ORDINALS = {}
for _n, _stems in enumerate([("перш",), ("друг",), ("трет",), ("четверт",), ("пʼят", "п'ят", "пят"), ("шост",),
                             ("сьом",), ("восьм",), ("девʼят", "дев'ят", "девят"), ("десят",)], start=1):
    for _stem in _stems:
        for _end in ("ий", "ій", "а", "я", "е", "є", "ого", "ої"):
            _WORD_ORDINALS[_stem + _end] = str(_n)


def _parts(text: str) -> tuple[str | None, list[str]]:
    from ua_outages.providers._address import fold

    text = _PARENS.sub(" ", text)  # "Хмельницький (Хмельницький РЕМ)": the note is not the name
    kind = None
    words: list[str] = []
    for tok in _TOKEN.findall(fold(text).replace("’", "'").replace("ʼ", "'")):
        if tok in _KINDS:
            kind = kind or (_KINDS[tok] or None)
        elif m := _ORDINAL.match(tok):
            words.append(m[1])
        elif tok.replace("'", "ʼ") in _WORD_ORDINALS or tok in _WORD_ORDINALS:
            words.append(_WORD_ORDINALS.get(tok) or _WORD_ORDINALS[tok.replace("'", "ʼ")])
        else:
            words.append(tok.replace("'", ""))
    return kind, words


def _bare(text: str) -> str:
    """The name to search a directory by: no kind of street, no note, apostrophes kept."""
    from ua_outages.providers._address import fold

    words = [t for t in _TOKEN.findall(_PARENS.sub(" ", text)) if fold(t).replace("’", "'").replace("ʼ", "'") not in _KINDS]
    # Directories spell ordinals their own way ("1-а Нова", "Нова 1-ша"): search by the other words.
    named = [w for w in words if not _ORDINAL.match(fold(w))]
    return " ".join(named or words) or text


def _searches(text: str) -> list[str]:
    """What to ask a directory for: the name, its surname alone ("Шевченка Т." is not found by
    "Тараса Шевченка"), and both ways to write an apostrophe."""
    name = _bare(text)
    last = name.split()[-1]
    out = [name] + ([last] if last != name and len(last) >= 4 else [])
    for s in list(out):
        for a in "'’ʼ":
            if any(x in s for x in "'’ʼ`"):
                out.append(__import__("re").sub(r"['’ʼ`]", a, s))
    return list(dict.fromkeys(out))


def same_name(a: str, b: str, kinds: bool = True) -> bool:
    """ "вулиця Тараса Шевченка" = "Шевченка Т. вул." ≠ "пров. Шевченка"."""
    ka, wa = _parts(a)
    kb, wb = _parts(b)
    if kinds and ka and kb and ka != kb:
        return False
    if not wa or not wb:
        return False
    if sorted(wa) == sorted(wb):
        return True
    if len(wa) != len(wb):
        return False
    # Initials: "Т Шевченка" for "Тараса Шевченка".
    full_a = sorted(w for w in wa if len(w) > 1)
    full_b = sorted(w for w in wb if len(w) > 1)
    ini_a = sorted(w[0] for w in wa if len(w) == 1)
    ini_b = sorted(w[0] for w in wb if len(w) == 1)
    if ini_a and not ini_b:
        rest = list(full_b)
        for w in full_a:
            if w not in rest:
                return False
            rest.remove(w)
        return sorted(w[0] for w in rest) == ini_a
    if ini_b and not ini_a:
        return same_name(b, a, kinds)
    return False


_FEED = __import__("re").compile(r"\s*ввод\s*\d+\s*$", __import__("re").I)
_CORNER = __import__("re").compile(r"\bріг\b|/", __import__("re").I)


def _house(text: str) -> str:
    from .match import house_key

    return house_key(text)


def best(choices, query: str, house: bool = False):
    """The one choice that names `query`, or None when there is none or more than one."""
    if house:
        want = _house(query)
        exact = [c for c in choices if _house(c.label) == want]
        if len(exact) == 1:
            return exact[0]
        # "11 ввод 1", "11 ввод 2": one building with two feeds. The first feed stands for it.
        feeds = sorted((c for c in choices if _house(_FEED.sub("", c.label)) == want), key=lambda c: c.label)
        return feeds[0] if feeds and not exact else None
    found = [c for c in choices if same_name(c.label, query)]
    if not found:
        from .match import match_streets

        fits = match_streets([(str(i), c.label) for i, c in enumerate(choices)], query)
        found = [choices[int(i)] for i, _ in fits]
    if not found:
        # The map and the directory disagree on the kind ("Європейська площа", "вул. Європейська"):
        # fine when the name itself is unmistakable, i.e. only one street of any kind has it.
        loose = [c for c in choices if same_name(c.label, query, kinds=False) and not _CORNER.search(c.label)]
        found = loose if len(loose) == 1 else []
    if len(found) > 1:
        # "Наукова" and "Наукова (Брюховичі)": the one without a note is the place itself.
        found = [c for c in found if not _PARENS.search(c.label)]
    return found[0] if len(found) == 1 else None


class Miss(Exception):
    """The address is not (unambiguously) in the directory; the reason is the message."""


class Several(Miss):
    """The address stands under several branches of the operator: fine when all give one group."""

    def __init__(self, paths: list[tuple[str, ...]]) -> None:
        super().__init__("ambiguous")
        self.paths = paths


def _current(entry: dict) -> bool:
    """Was this miss recorded by matching that is still as good as today's?"""
    v = entry.get("v") or 0
    return v >= MATCHER or (v in REDO and entry.get("m") not in REDO[v])


@dataclass
class Walker:
    lookup: object
    http: object
    options_cache: dict = field(default_factory=dict)
    requests: int = 0
    samples: dict = field(default_factory=dict)

    async def options(self, path: tuple[str, ...], query: str) -> list:
        key = (path, query)
        if key not in self.options_cache:
            self.requests += 1
            self.options_cache[key] = await self.lookup.options(self.http, list(path), query)
            if len(self.options_cache) > 50_000:
                self.options_cache.clear()
        return self.options_cache[key]

    def _role(self, step) -> str:
        if step.house:
            return "house"
        prompt = step.prompt.casefold()
        if "вулиц" in prompt:
            return "street"
        if "населен" in prompt:
            return "city"
        return "area"  # a district or branch of the operator, which OSM does not have

    async def _pick(self, step, path: tuple[str, ...], query: str, role: str):
        if not query:
            raise Miss(role)
        # Even for a step that can list everything, search by the name: lists are cut at 40 entries,
        # a search puts the exact match first (and the library caches the whole list it filters).
        # Directories search by the name alone: "Інженерна вулиця" finds nothing, "Інженерна" does.
        choices = []
        found = None
        for search in [query] if step.house else _searches(query):
            choices = await self.options(path, search)
            found = best(choices, query, house=step.house)
            if found is not None:
                break
        if found is None:
            if self.samples.get(role, 0) < 12:
                self.samples[role] = self.samples.get(role, 0) + 1
                log.info("no %s match for %r among %s", role, query, [c.label for c in choices[:6]])
            raise Miss(role)
        return found

    async def find(self, addr: Address, path: tuple[str, ...] = (), start: int = 0) -> tuple[str, ...]:
        steps = self.lookup.steps
        for i in range(start, len(steps)):
            step = steps[i]
            role = self._role(step)
            if role == "area":
                if not step.browse:
                    raise Miss("area")
                # Try every area: the same village name can be in two of them.
                found: list[tuple[str, ...]] = []
                misses: list[str] = []
                areas = await self.options(path, "")
                if not areas:
                    # The first list of a directory is never empty: the site is in trouble. On 10.12.2026 one
                    # such answer marked 20 thousand buildings of Zhytomyr region as "not in the directory".
                    self.options_cache.pop((path, ""), None)
                    raise RuntimeError("the directory has no areas right now")
                for area in areas:
                    try:
                        found.append(await self.find(addr, path + (area.id,), i + 1))
                    except Miss as miss:
                        misses.append(str(miss))
                if len(found) == 1:
                    return found[0]
                if found:
                    raise Several(found)
                for reason in ("ambiguous", "house", "street"):
                    if reason in misses:
                        raise Miss(reason)
                following = steps[i + 1] if i + 1 < len(steps) else None
                if following is not None and following.browse:
                    lists = [await self.options(path + (area.id,), "") for area in areas]
                    if not any(lists):
                        # Every branch without a single settlement: the site's search is broken, which
                        # says nothing about this address.
                        raise RuntimeError("the directory lists no settlements right now")
                raise Miss("city")
            if role == "street":
                try:
                    choice = await self._pick(step, path, addr.street, "street")
                except Miss:
                    if not addr.old_street:
                        raise
                    choice = await self._pick(step, path, addr.old_street, "street")
            else:
                choice = await self._pick(step, path, addr.city if role == "city" else addr.number, role)
            path = path + (choice.id,)
        return path


async def crawl(crawler: Crawler, buildings: Path | Iterable[Address], cache_dir: Path, budget_s: float,
                max_age_days: int, first: Iterable[str] = ()) -> dict:
    import aiohttp
    from ua_outages import operator
    from ua_outages.http import CachingFetcher, ResponseCache, Throttle

    from common.http import USER_AGENT

    op = operator(crawler.operator)
    lookup = op.lookup if op else None
    if lookup is None:
        raise SystemExit(f"{crawler.operator}: no address directory")
    if not lookup.steps:
        raise SystemExit(f"{crawler.operator}: directory has no steps")
    cache_path = cache_dir / f"{crawler.id}.json.gz"
    cache = load_cache(cache_path)
    gate = load_cache(cache_dir / f"{crawler.after}.json.gz") if crawler.after else None
    today = date.today()
    stale_before = (today - timedelta(days=max_age_days)).isoformat()
    miss_before = (today - timedelta(days=MISS_AGE_DAYS)).isoformat()

    # Work list: bigger settlements first, so the most people are covered soonest.
    todo: list[Address] = []
    sizes: Counter[str] = Counter()
    seen: set[str] = set()
    source = ((a for a, _, _ in read_buildings(buildings, crawler.region)) if isinstance(buildings, Path)
              else (a for a in buildings if a.region == crawler.region))
    for addr in source:
        if crawler.region != "kyiv-city" and not addr.city:
            continue
        if addr.key in seen:
            continue
        seen.add(addr.key)
        if gate is not None:
            other = gate.get(addr.key)
            # Also a house missing from DTEK's list of a street: often the other company serves it.
            if other is None or other.get("g") or other.get("m") not in ("city", "street", "house"):
                continue  # not looked up there yet, or found there
        entry = cache.get(addr.key)
        # A found group holds for months; a miss is tried again sooner (the directory or the map
        # may have gained the address), and at once when matching has improved.
        if entry and (entry["t"] >= stale_before if entry.get("g")
                      else entry["t"] >= miss_before and _current(entry)):
            continue
        todo.append(addr)
        sizes[addr.city] += 1
    # Cities asked for first (in that order), then bigger settlements first.
    order = {c.casefold(): n for n, c in enumerate(first)}
    todo.sort(key=lambda a: (order.get(a.city.casefold(), len(order)), -sizes[a.city], a.city, a.street, a.number))
    log.info("%s: %d addresses to look up, %d cached", crawler.id, len(todo), len(cache))

    started = time.monotonic()
    stats: Counter[str] = Counter()
    gap = GAPS.get(crawler.operator) or max(MIN_GAP, float(getattr(lookup, "request_gap", 0)))
    async with aiohttp.ClientSession() as session:
        http = CachingFetcher(session, lookup.hosts, cache=ResponseCache(ttl=6 * 3600, max_bytes=64 << 20, max_entries=20_000),
                              throttle=Throttle(gap), timeout=25, user_agent=USER_AGENT)
        walker = Walker(lookup, http)
        dead_streets: dict[tuple[str, str], str] = {}  # (city, street) -> why it was not found
        errors_in_row = bans = 0
        for n, addr in enumerate(todo):
            if time.monotonic() - started > budget_s:
                break
            if (reason := dead_streets.get((addr.city, addr.street))) is not None:
                cache[addr.key] = {"m": reason, "t": today.isoformat(), "v": MATCHER}
                stats[reason] += 1
                continue
            try:
                try:
                    paths = [await walker.find(addr)]
                except Several as several:
                    paths = several.paths
                answers = []
                for path in paths:
                    walker.requests += 1
                    if (g := list((await lookup.resolve(http, list(path))).groups)) and g not in answers:
                        answers.append(g)
                if len(answers) > 1:
                    raise Miss("ambiguous")
                groups = answers[0] if answers else []
                cache[addr.key] = {"g": groups, "t": today.isoformat(), "v": MATCHER} if groups else {"m": "nogroup", "t": today.isoformat(), "v": MATCHER}
                stats["found" if groups else "nogroup"] += 1
                errors_in_row = 0
                bans = 0
            except Miss as miss:
                reason = str(miss)
                cache[addr.key] = {"m": reason, "t": today.isoformat(), "v": MATCHER}
                stats[reason] += 1
                if reason in ("street", "city"):
                    dead_streets[(addr.city, addr.street)] = reason
                errors_in_row = 0
            except ValueError as error:  # the directory contradicts itself: not worth retrying soon
                cache[addr.key] = {"m": "invalid", "t": today.isoformat(), "v": MATCHER}
                stats["invalid"] += 1
                log.debug("%s: %s", addr.key, error)
            except Exception as error:  # network trouble: leave it for the next run
                if "HTTP 403" in str(error):
                    # YASNO's firewall refuses some searches outright ("Чайна" in Kryvyi Rih, every time)
                    # and then shuts the door on the whole connection for a while. Skip that street for
                    # a month and wait the ban out instead of hammering it.
                    # The whole street, saved: a restart must not walk into the same refusal house by house.
                    for other in todo:
                        if other.city == addr.city and other.street == addr.street:
                            cache[other.key] = {"m": "refused", "t": today.isoformat(), "v": MATCHER}
                    dead_streets[(addr.city, addr.street)] = "refused"
                    stats["refused"] += 1
                    bans += 1
                    log.warning("%s: refused (HTTP 403), pausing %d min", addr.key, BAN_PAUSE // 60)
                    if bans >= 4:
                        log.error("%s: refused again and again, stopping this run", crawler.id)
                        break
                    save_cache(cache_path, cache)
                    if time.monotonic() - started + BAN_PAUSE > budget_s:
                        break
                    await asyncio.sleep(BAN_PAUSE)
                    continue
                stats["error"] += 1
                errors_in_row += 1
                # The end of the message carries the HTTP status; the start is the (long) address.
                log.warning("%s: %s: %s", addr.key, type(error).__name__, str(error)[-200:])
                if errors_in_row >= 20:
                    log.error("%s: too many errors in a row, stopping this run", crawler.id)
                    break
                await asyncio.sleep(min(60, 2 ** min(errors_in_row, 6)))
            if n % 100 == 0 and n:
                log.info("%s: %d/%d, %s, %d requests", crawler.id, n, len(todo), dict(stats), walker.requests)
                save_cache(cache_path, cache)
    save_cache(cache_path, cache)
    found = sum(1 for e in cache.values() if e.get("g"))
    summary = {"crawler": crawler.id, "todo": len(todo), "run": dict(stats), "cached": len(cache), "withGroup": found,
               "requests": walker.requests}
    log.info("%s", summary)
    return summary


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--buildings", type=Path, required=True)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--crawler", required=True, choices=sorted(CRAWLERS))
    parser.add_argument("--budget", type=float, default=300, help="minutes")
    parser.add_argument("--max-age", type=int, default=75, help="days before a found group is checked again")
    parser.add_argument("--first", default="", help="cities to look up first, comma-separated")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    crawler = CRAWLERS[args.crawler]
    if crawler.paused:
        print(json.dumps({"crawler": crawler.id, "todo": 0, "run": {}, "paused": crawler.paused}))
        return 0
    if crawler.source:
        from . import bystreet

        path = args.cache / f"{crawler.id}.json.gz"
        cache = load_cache(path)
        addrs = (a for a, _, _ in read_buildings(args.buildings, crawler.region))
        save = lambda: save_cache(path, cache)  # noqa: E731
        first = [c.strip() for c in args.first.split(",") if c.strip()] or FIRST.get(crawler.id, [])
        known = {k for c in CRAWLERS.values() if c.region == crawler.region and c.id != crawler.id
                 for k, e in load_cache(args.cache / f"{c.id}.json.gz").items() if e.get("g")}
        summary = (bystreet.collect_prykarpattia(crawler, addrs, cache, save, args.budget * 60, args.max_age)
                   if crawler.source == "prykarpattia"
                   else bystreet.collect(crawler, addrs, cache, save, args.budget * 60, args.max_age, first, known))
        print(json.dumps(summary, ensure_ascii=False))
        return 0
    first = [c.strip() for c in args.first.split(",") if c.strip()] or FIRST.get(crawler.id, [])
    summary = asyncio.run(crawl(crawler, args.buildings, args.cache, args.budget * 60, args.max_age, first))
    print(json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
