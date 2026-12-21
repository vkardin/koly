"""Directories that answer with a whole street at once: one request instead of one per building.

- DTEK (`dtek-*.com.ua/ua/shutdowns`): the page every visitor gets carries the list of all
  settlements and streets; the form "find your address" on it asks for the houses of one street
  and gets each house's groups. Kyiv city, Kyiv region, Dnipropetrovsk (CEK's houses included) and Odesa.
- The operators on the inneti platform (Zakarpattia, Ternopil) and Lvivoblenergo: `pw_cities`,
  `pw_streets` and the buildings of a street.
- Prykarpattiaoblenergo answers one address at a time (`Prykarpattia` below).

Everything is asked one request at a time, about one a second. When a site stops answering in its
usual form (a challenge page, a refusal), the run ends and what was found is kept: nothing is
worked around.
"""

from __future__ import annotations

import json
import logging
import re
import time
from collections import Counter, defaultdict
from datetime import date, timedelta

import httpx

from common.http import USER_AGENT

from .match import _GIVEN, _TITLES, house_key, house_keys, match_streets

log = logging.getLogger("koly.houses.bystreet")

VERSION = 102  # raised when matching here improves: misses are then looked up again
FOUND_SINCE = 101  # groups found by these versions still hold


class Refused(Exception):
    """The site no longer answers as it does to its own visitors: stop asking."""


class Http:
    def __init__(self, gap: float) -> None:
        self.gap = gap
        self.last = 0.0
        self.count = 0
        self.client = httpx.Client(headers={"User-Agent": USER_AGENT}, timeout=60, follow_redirects=True)

    def ask(self, method: str, url: str, **kw) -> httpx.Response:
        for attempt in (1, 2, 3, 4):
            wait = self.last + self.gap - time.monotonic()
            if wait > 0:
                time.sleep(wait)
            self.last = time.monotonic()
            self.count += 1
            try:
                r = self.client.request(method, url, **kw)
            except httpx.TransportError:
                if attempt == 4:
                    raise
                time.sleep(10 * attempt)
                continue
            if r.status_code == 429 or r.status_code >= 500:
                if attempt == 4:
                    raise Refused(f"HTTP {r.status_code}")
                time.sleep(30 * attempt)
                continue
            if r.status_code == 403:
                raise Refused("HTTP 403")
            return r
        raise Refused("no answer")


class Dtek:
    """One DTEK site, read slowly: it stops answering after about fifty requests in a row, so there is
    one request in a minute and a half, and the streets that add the most buildings go first.
    Groups come as "GPV4.1"; on the Dnipropetrovsk site "GPV1004.1" is CEK's 4.1."""

    def __init__(self, host: str, region: str, cek_region: str | None = None, gap: float = 90.0) -> None:
        self.base = f"https://www.{host}"
        self.region, self.cek_region = region, cek_region
        self.http = Http(gap)
        self.token = ""
        self.all: dict[str, list[str]] = {}

    def open(self) -> None:
        html = self.http.ask("GET", self.base + "/ua/shutdowns").text
        m = re.search(r"DisconSchedule\.streets\s*=\s*", html)
        token = re.search(r'name="csrf-token" content="([^"]+)"', html)
        if not m or not token:
            raise Refused(f"the page has no street list (HTTP answer of {len(html)} characters)")
        streets, _ = json.JSONDecoder().raw_decode(html, m.end())
        # Kyiv's site has one city and so a plain list.
        self.all = streets if isinstance(streets, dict) else {"": streets}
        self.token = token[1]

    def cities(self, name: str) -> list[tuple[str, str]]:
        return [(c, c) for c in self.all if "не використовувати" not in c]

    def streets(self, city: str) -> list[tuple[str, str]]:
        return [(s, s) for s in dict.fromkeys(self.all.get(city, []))]

    def houses(self, city: str, street: str) -> dict[str, tuple[str, list[str]]]:
        fields = ([("city", city)] if city else []) + [("street", street)]
        data = {"method": "getHomeNum"}
        for i, (name, value) in enumerate(fields):
            data[f"data[{i}][name]"], data[f"data[{i}][value]"] = name, value
        for attempt in (1, 2):
            r = self.http.ask("POST", self.base + "/ua/ajax", data=data, headers={
                "X-CSRF-Token": self.token, "X-Requested-With": "XMLHttpRequest", "Referer": self.base + "/ua/shutdowns"})
            try:
                answer = r.json()
                break
            except ValueError:
                if attempt == 2:
                    raise Refused("not the usual answer") from None
                self.open()  # the visit has expired: open the page again, like a visitor would
        out = {}
        for label, info in (answer.get("data") or {}).items() if isinstance(answer.get("data"), dict) else []:
            own, cek = [], []
            for raw in info.get("sub_type_reason") or []:
                if m := re.fullmatch(r"GPV(\d+)\.(\d+)", raw or ""):
                    q = int(m[1])
                    (cek if q > 1000 else own).append(f"{q - 1000 if q > 1000 else q}.{int(m[2])}")
            if own:
                out[label] = (self.region, own)
            elif cek and self.cek_region:
                out[label] = (self.cek_region, cek)
            else:
                out[label] = (self.region, [])
        return out


class Inneti:
    """`pw_cities` / `pw_streets` / buildings: Lviv, Ternopil, Zakarpattia."""

    def __init__(self, api: str, region: str, gap: float, buildings: str) -> None:
        self.api, self.region, self.kind = api, region, buildings
        self.http = Http(gap)

    def _list(self, path: str, params: dict) -> list:
        r = self.http.ask("GET", self.api + path, params=params, headers={"Accept": "application/json"})
        try:
            j = r.json()
        except ValueError:
            raise Refused("not the usual answer") from None
        if isinstance(j, dict):
            j = j.get("hydra:member", j.get("member", j.get("buildingNames")))
        if not isinstance(j, list):
            raise Refused(f"{path}: HTTP {r.status_code}, not a list: {r.text[:160]!r}")
        return [x for x in j if isinstance(x, dict)]

    def open(self) -> None:
        pass

    def cities(self, name: str) -> list[tuple[str, str]]:
        # Searched by the longest piece without an apostrophe: directories spell those differently.
        term = max(re.split(r"['’ʼ`]", name), key=len)
        return [(str(x["id"]), str(x.get("name") or "")) for x in self._list("/pw_cities", {"pagination": "false", "name": term})]

    def streets(self, city: str) -> list[tuple[str, str]]:
        return [(str(x["id"]), str(x.get("name") or "")) for x in self._list("/pw_streets", {"pagination": "false", "city.id": city})]

    def houses(self, city: str, street: str) -> dict[str, tuple[str, list[str]]]:
        rows = (self._list("/pw-accounts/building-names", {"cityId": city, "streetId": street}) if self.kind == "names"
                else self._list("/pw_accounts", {"pagination": "false", "city.id": city, "street.id": street}))
        seen: dict[str, Counter] = defaultdict(Counter)
        for x in rows:  # only the building and its group are read
            name, group = str(x.get("buildingName") or "").strip(), str(x.get("chergGpv") or "").strip()
            if name:
                seen[name][group] += 1
        out = {}
        for name, groups in seen.items():
            # "3.2", "3,2", "3/2": the operators write one group in several ways.
            good = list(dict.fromkeys(f"{int(m[1])}.{int(m[2])}" for g, _ in groups.most_common()
                                      if (m := re.fullmatch(r"\s*(\d{1,2})\s*[.,/-]\s*(\d{1,2})\s*", g))))
            out[name] = (self.region, good)
        return out


def sources() -> dict:
    return {
        "dtek-dnem": lambda: Dtek("dtek-dnem.com.ua", "dnipropetrovsk", "dnipropetrovsk-cek"),
        "dtek-kem": lambda: Dtek("dtek-kem.com.ua", "kyiv-city"),
        "dtek-krem": lambda: Dtek("dtek-krem.com.ua", "kyiv"),
        "dtek-oem": lambda: Dtek("dtek-oem.com.ua", "odesa"),
        "loe": lambda: Inneti("https://power-api.loe.lviv.ua/api", "lviv", 2.5, "accounts"),
        "ternopil": lambda: Inneti("https://api-poweron.toe.com.ua/api", "ternopil", 1.0, "names"),
        "zakarpattia": lambda: Inneti("https://api-outage-zakarpat-energy.inneti.net/api", "zakarpattia", 1.5, "accounts"),
    }


def pick_city(source, name: str, streets: list[str]) -> str | None:
    """The directory's settlement: by name, and where several have it, by whose streets these are."""
    from .crawl import same_name

    found = [c for c in source.cities(name) if same_name(c[1], name)]
    if not found:
        return None
    if len(found) == 1:
        return found[0][0]
    fits = []
    for cid, _ in found[:6]:
        entries = source.streets(cid)
        fits.append((sum(bool(match_streets(entries, s)) for s in streets[:40]), cid))
    fits.sort(reverse=True)
    if fits[0][0] >= 2 and fits[0][0] >= 2 * fits[1][0]:
        return fits[0][1]
    raise LookupError("ambiguous")


def collect(crawler, addresses, cache: dict, save, budget_s: float, max_age_days: int, first=(), known=frozenset()) -> dict:
    """Looks up every address of the region street by street; fills `cache` (see `crawl`).

    `known`: addresses whose group another directory already gave; streets of those can wait.
    """
    source = sources()[crawler.source]()
    today = date.today()
    stale_before = (today - timedelta(days=max_age_days)).isoformat()
    miss_before = (today - timedelta(days=30)).isoformat()
    now = today.isoformat()

    def fresh(key: str) -> bool:
        e = cache.get(key)
        if not e or (e.get("v") or 0) < (FOUND_SINCE if e.get("g") else VERSION):
            return False
        return e["t"] >= (stale_before if e.get("g") else miss_before)

    by_city: dict[str, dict[tuple[str, str], list]] = defaultdict(lambda: defaultdict(list))
    size: Counter = Counter()
    for a in addresses:
        if a.city or crawler.region == "kyiv-city":
            by_city[a.city][(a.street, a.old_street)].append(a)
            size[a.city] += 1
    todo = {c: {s: l for s, l in st.items() if not all(fresh(a.key) for a in l)} for c, st in by_city.items()}
    todo = {c: st for c, st in todo.items() if st}
    total = sum(len(l) for st in todo.values() for l in st.values())
    order = {c.casefold(): n for n, c in enumerate(first)}
    stats: Counter = Counter()
    started, last_save = time.monotonic(), time.monotonic()

    def put(a, entry: dict) -> None:
        old = cache.get(a.key)
        if not entry.get("g") and old and old.get("g") and not old.get("x"):
            # Found before, not now: believed only when the next look says the same.
            cache[a.key] = {**old, "x": now, "t": now, "v": VERSION}
            stats["kept"] += 1
            return
        cache[a.key] = {**entry, "t": now, "v": VERSION}
        stats["found" if entry.get("g") else entry["m"]] += 1

    log.info("%s: %d addresses to look up in %d settlements", crawler.id, total, len(todo))
    try:
        if todo:
            source.open()
        places: dict[str, tuple[str, list] | None] = {}

        def place_of(city: str):
            """(settlement id, its streets), or None when the directory does not have it."""
            if city not in places:
                try:
                    cid = pick_city(source, city, [s for s, _ in by_city[city]]) if city else ""
                    why = "city"
                except LookupError as error:
                    cid, why = None, str(error)
                if cid is None:
                    for l in todo[city].values():
                        for a in l:
                            put(a, {"m": why})
                    places[city] = None
                else:
                    entries = source.streets(cid)
                    if not entries and size[city] > 300:
                        raise Refused(f"no streets for {city}")  # a town without streets is a broken answer
                    places[city] = (cid, entries)
            return places[city]

        def gain(city: str, addrs: list) -> float:
            """How much a street adds: its buildings without a group anywhere, more in the first cities."""
            new = sum(a.key not in known for a in addrs)
            return (new + 0.1 * (len(addrs) - new)) * (2.5 if city.casefold() in order else 1)

        jobs = [(city, street, addrs) for city, st in todo.items() for street, addrs in st.items()]
        if getattr(source, "all", None) is not None:
            jobs.sort(key=lambda j: (-gain(j[0], j[2]), j[0], j[1]))  # every request counts
        else:
            jobs.sort(key=lambda j: (order.get(j[0].casefold(), len(order)), -size[j[0]], j[0], -len(j[2]), j[1]))
        for city, (street, old), addrs in jobs:
            if time.monotonic() - started > budget_s:
                break
            place = place_of(city)
            if place is None:
                continue
            cid, entries = place
            matched = match_streets(entries, street) or (match_streets(entries, old) if old else [])
            if not matched:
                for a in addrs:
                    put(a, {"m": "street"})
                if stats["logged"] < 40:
                    stats["logged"] += 1
                    log.info("no street %r in %r", street, city)
                continue
            answers: dict[str, list[tuple[str, tuple[str, ...]]]] = defaultdict(list)
            for sid, _ in matched[:6]:
                for label, (region, groups) in source.houses(cid, sid).items():
                    for key in house_keys(label):
                        value = (region, tuple(groups))
                        if value not in answers[key]:
                            answers[key].append(value)
            for a in addrs:
                seen = answers.get(house_key(a.number), [])
                with_group = [v for v in seen if v[1]]
                if len(with_group) == 1:
                    region, groups = with_group[0]
                    entry = {"g": list(groups)}
                    if region != crawler.publishes_as:
                        entry["r"] = region
                    put(a, entry)
                else:
                    put(a, {"m": "ambiguous" if with_group else "nogroup" if seen else "house"})
            if time.monotonic() - last_save > 120:
                save()
                last_save = time.monotonic()
    except Refused as why:
        stats["refused"] += 1
        log.error("%s: %s, stopping this run", crawler.id, why)
    save()
    stats.pop("logged", None)
    summary = {"crawler": crawler.id, "todo": total, "run": dict(stats), "cached": len(cache),
               "withGroup": sum(1 for e in cache.values() if e.get("g")), "requests": source.http.count}
    log.info("%s", summary)
    return summary


# ---- Prykarpattia: one address per request ----

IF_URL = "https://be-svitlo.oe.if.ua/schedule-by-search"


def _spellings(street: str) -> list[str]:
    """How the operator may write a street: its search wants the exact name, without the kind of street."""
    from .crawl import _bare

    words = [w for w in _bare(street).split() if w.casefold() not in _TITLES]
    given = [w for w in words if w.casefold().replace("’", "").replace("'", "") in _GIVEN]
    rest = [w for w in words if w not in given]
    out = [_bare(street)]
    if given and rest:
        surname = " ".join(rest)
        initials = ".".join(w[0] for w in given) + "."
        out += [f"{surname} {initials}", f"{surname} {' '.join(given)}", surname, f"{initials} {surname}", f"{initials}{surname}"]
    return list(dict.fromkeys(o for o in out if o))


def collect_prykarpattia(crawler, addresses, cache: dict, save, budget_s: float, max_age_days: int) -> dict:
    http = Http(1.0)
    now = date.today().isoformat()
    stale_before = (date.today() - timedelta(days=max_age_days)).isoformat()
    miss_before = (date.today() - timedelta(days=30)).isoformat()
    streets: dict[tuple[str, str], list] = defaultdict(list)
    size: Counter = Counter()
    for a in addresses:
        e = cache.get(a.key)
        size[a.city] += 1
        if a.city and not (e and (e.get("v") or 0) >= (FOUND_SINCE if e.get("g") else VERSION) and e["t"] >= (stale_before if e.get("g") else miss_before)):
            streets[(a.city, a.street)].append(a)
    total = sum(map(len, streets.values()))
    stats: Counter = Counter()
    started = last_save = time.monotonic()

    def search(city: str, street: str, number: str) -> list[str] | None:
        r = http.ask("POST", IF_URL, data={"accountNumber": "", "userSearchChoice": "pobut", "address": f"{city},{street},{number}"},
                     headers={"Accept": "application/json"})
        try:
            j = r.json()
        except ValueError:
            raise Refused("not the usual answer") from None
        c = j.get("current", j)
        if c.get("hasQueue") == "yes" and str(c.get("queue", "")).isdigit() and str(c.get("subQueue", "")).isdigit():
            return [f"{c['queue']}.{c['subQueue']}"]
        if c.get("hasQueue") == "many":
            return [g for g in c.get("possibleQueues") or [] if re.fullmatch(r"\d\.\d", str(g))]
        return None

    try:
        for (city, street), addrs in sorted(streets.items(), key=lambda x: (-size[x[0][0]], x[0][0], -len(x[1]))):
            spelling = None
            misses = 0
            for a in addrs:
                if time.monotonic() - started > budget_s:
                    raise TimeoutError
                if spelling is None and misses >= 2:
                    cache[a.key] = {"m": "street", "t": now, "v": VERSION}
                    stats["street"] += 1
                    continue
                number = house_key(a.number).upper()
                groups = None
                for s in [spelling] if spelling else _spellings(street):
                    groups = search(city, s, number)
                    if groups is not None:
                        spelling = s
                        break
                if groups:
                    cache[a.key] = {"g": groups, "t": now, "v": VERSION}
                    stats["found"] += 1
                else:
                    misses += 1
                    cache[a.key] = {"m": "house", "t": now, "v": VERSION}
                    stats["house"] += 1
                if time.monotonic() - last_save > 120:
                    save()
                    last_save = time.monotonic()
    except TimeoutError:
        pass
    except Refused as why:
        stats["refused"] += 1
        log.error("%s: %s, stopping this run", crawler.id, why)
    save()
    summary = {"crawler": crawler.id, "todo": total, "run": dict(stats), "cached": len(cache),
               "withGroup": sum(1 for e in cache.values() if e.get("g")), "requests": http.count}
    log.info("%s", summary)
    return summary
