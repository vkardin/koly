import asyncio
import gzip
import json
from pathlib import Path

import pytest
from ua_outages.providers.base import Choice, Resolution, Step

from houses.crawl import Address, Miss, Walker, best
from houses.tiles import build, project


def c(i, label):
    return Choice(str(i), label)


def test_best_needs_one_exact_match():
    assert best([c(1, "вул. Наукова"), c(2, "вул. Наукова (Брюховичі)")], "вулиця Наукова").id == "1"
    assert best([c(1, "Шевченка Тараса")], "вулиця Тараса Шевченка").id == "1"
    assert best([c(1, "Петрівка"), c(2, "с. Петрівка")], "Петрівка") is None  # ambiguous
    assert best([c(1, "12-А"), c(2, "12")], "12а", house=True).id == "1"
    assert best([c(1, "12/1")], "12", house=True) is None


class FakeLookup:
    """Area → city → street → house, like Zhytomyr's directory."""

    steps = (
        Step("Оберіть РЕМ (район)", browse=True, in_label=False),
        Step("Напишіть назву населеного пункту", browse=True),
        Step("Напишіть назву вулиці", browse=True),
        Step("Напишіть номер будинку", browse=True, house=True),
    )
    tree = {
        "a1": {"Озерне": {"Лісова": {"5": "1.1"}}},
        "a2": {"Озерне": {"Садова": {"7": "2.2"}}, "Житомир": {"Київська": {"49": "3.1", "49А": "3.2"}}},
    }

    async def options(self, http, path, query):
        node = self.tree
        for p in path:
            node = node[p]
        return [c(k, k) for k in node]

    async def resolve(self, http, path):
        node = self.tree
        for p in path:
            node = node[p]
        return Resolution((node,))


def find(addr):
    w = Walker(FakeLookup(), None)
    return asyncio.run(w.find(addr))


def test_walker_finds_the_area_by_city_and_street():
    assert find(Address("zhytomyr", "Житомир", "вулиця Київська", "", "49А")) == ("a2", "Житомир", "Київська", "49А")
    assert find(Address("zhytomyr", "Озерне", "Садова", "", "7")) == ("a2", "Озерне", "Садова", "7")


def test_walker_misses_are_specific():
    with pytest.raises(Miss, match="street"):
        find(Address("zhytomyr", "Озерне", "Польова", "", "1"))
    with pytest.raises(Miss, match="house"):
        find(Address("zhytomyr", "Житомир", "Київська", "", "50"))
    with pytest.raises(Miss, match="city"):
        find(Address("zhytomyr", "Бердичів", "Київська", "", "1"))


def test_old_street_name_is_tried():
    assert find(Address("zhytomyr", "Озерне", "Нова", "Лісова", "5"))[2] == "Лісова"


def test_tiles_put_buildings_where_the_map_draws_them(tmp_path: Path):
    osm = tmp_path / "osm"
    osm.mkdir()
    with gzip.open(osm / "buildings.tsv.gz", "wt", encoding="utf-8") as f:
        f.write("region\tlon\tlat\tcity\tcity_from\tstreet\told_street\tnumber\tshape\n")
        f.write("lviv\t24.03\t49.84\tЛьвів\ttag\tНаукова\t\t1\t24.0299,49.8399 24.0301,49.8399 24.0301,49.8401 24.0299,49.8401\n")
    with gzip.open(osm / "roads.tsv.gz", "wt", encoding="utf-8") as f:
        f.write("")
    cache = tmp_path / "cache"
    cache.mkdir()
    key = Address("lviv", "Львів", "Наукова", "", "1").key
    with gzip.open(cache / "loe.json.gz", "wt", encoding="utf-8") as f:
        json.dump({key: {"g": ["1.2"], "t": "2026-11-26"}}, f)
    index = build(osm, cache, tmp_path / "site", "2026-11-26T12:00:00+02:00")
    [(name, count)] = index["tiles"].items()
    tile = json.loads((tmp_path / "site/v1/houses" / f"{name}.json").read_text())
    x, y = project(24.03, 49.84)
    tx, ty = tile["tile"]
    assert abs(tx * 8 + tile["x"][0] / 1024 - x) < 0.002 and abs(ty * 8 + tile["y"][0] / 1024 - y) < 0.002
    assert tile["regions"] == ["lviv"] and tile["groups"] == [[0, "1.2"]] and tile["g"] == [0]
    assert isinstance(tile["p"][0], list) and len(tile["p"][0]) == 8  # four corners
    assert index["coverage"]["lviv"] == {"houses": 1, "withGroup": 1}
    streets = json.loads((tmp_path / "site/v1/houses/streets.json").read_text())
    assert streets["items"] == [[0, "Львів", "Наукова", [name]]]


def test_same_name_handles_kinds_initials_and_order():
    from houses.crawl import same_name

    assert same_name("вулиця Тараса Шевченка", "Шевченка Т. вул.")
    assert same_name("вул. Героїв Майдану", "Героїв Майдану")
    assert not same_name("вулиця Шевченка", "пров. Шевченка")
    assert same_name("проспект Миру", "пр-т Миру")
    assert same_name("вулиця Кам’янецька", "вул. Кам'янецька")
    assert not same_name("вулиця Садова", "вулиця Садова Нова")


def test_notes_in_parentheses_are_not_part_of_the_name():
    assert best([c(1, "Хмельницький (Хмельницький РЕМ)")], "Хмельницький").id == "1"
    assert best([c(1, "Петрівка (Петриківський р-н)"), c(2, "Петрівка (Царичанський р-н)")], "Петрівка") is None
    assert best([c(1, "12 (гуртожиток)")], "12", house=True).id == "1"


def test_ordinals_match_whatever_the_ending():
    from houses.crawl import _bare, same_name

    assert same_name("1-ша Нова вулиця", "вул. Нова 1-а")
    assert not same_name("1-ша Нова вулиця", "вул. Нова 2-а")
    assert _bare("1-ша Нова вулиця") == "Нова"
    assert _bare("вулиця Кам’янецька") == "Кам’янецька"


def test_word_ordinals_kind_fallback_and_feeds():
    from types import SimpleNamespace as C

    from houses.crawl import best, same_name

    assert same_name("1-й Протипохилий провулок", "пров. Протипохилий перший")
    # A different kind is accepted only when one street of any kind has the name, never a corner.
    assert best([C(label="вул. Європейська"), C(label="ріг вул. Глинки/вул. Європейська")], "Європейська площа").label == "вул. Європейська"
    assert best([C(label="вул. Шевченка"), C(label="пров. Шевченка")], "Шевченка площа") is None
    # A building with two feeds: the first one; an exact number still wins.
    assert best([C(label="11 ввод 2"), C(label="11 ввод 1")], "11", house=True).label == "11 ввод 1"
    assert best([C(label="11"), C(label="11 ввод 2")], "11", house=True).label == "11"


def test_infer_from_unanimous_neighbours_only():
    from collections import namedtuple

    from houses.tiles import infer_from_neighbours

    A = namedtuple("A", "city street region")
    g41, g82 = ("dnipropetrovsk", ("4.1",)), ("dnipropetrovsk", ("8.2",))
    same = [(i * 0.02, 0.0, A("КР", "Вул", ""), g41, None) for i in range(4)]
    tiles = {(0, 0): same + [(0.1, 0.0, A("КР", "Вул", ""), None, None)]}
    assert infer_from_neighbours(tiles) == {(0.1, 0.0): g41}
    # Neighbours split between groups: no guess.
    split = same[:2] + [(0.04, 0.0, A("КР", "Вул", ""), g82, None), (0.06, 0.0, A("КР", "Вул", ""), g82, None)]
    assert infer_from_neighbours({(0, 0): split + [(0.1, 0.0, A("КР", "Вул", ""), None, None)]}) == {}


class TwoBranches(FakeLookup):
    """A city listed under two branches of the operator, like Poltava."""

    tree = {
        "a1": {"Полтава": {"Зоряна": {"15": "1.1", "17": "1.1"}}},
        "a2": {"Полтава": {"Зоряна": {"15": "1.1", "17": "2.2"}}},
    }


class BrokenSearch(FakeLookup):
    tree = {"a1": {}, "a2": {}}


def crawl_with(monkeypatch, tmp_path, lookup, rows, cache=None):
    from types import SimpleNamespace

    import ua_outages
    import ua_outages.http

    from houses import crawl as m

    lookup.hosts = frozenset({"example.org"})
    monkeypatch.setattr(ua_outages, "operator", lambda _: SimpleNamespace(lookup=lookup))
    monkeypatch.setattr(m.asyncio, "sleep", lambda *_: _done())
    crawler = m.Crawler("t", "t", "poltava", "poltava")
    if cache:
        m.save_cache(tmp_path / "t.json.gz", cache)
    asyncio.run(m.crawl(crawler, rows, tmp_path, 60, 75))
    return m.load_cache(tmp_path / "t.json.gz")


async def _done():
    return None


def test_a_city_under_two_branches(monkeypatch, tmp_path):
    rows = [Address("poltava", "Полтава", "Зоряна вулиця", "", n) for n in ("15", "17")]
    old = {a.key: {"m": "ambiguous", "t": "2099-01-01", "v": 8} for a in rows}
    c = crawl_with(monkeypatch, tmp_path, TwoBranches(), rows, old)
    assert c[rows[0].key]["g"] == ["1.1"]  # both say the same
    assert c[rows[1].key]["m"] == "ambiguous"  # they do not


def test_a_broken_search_is_not_a_miss(monkeypatch, tmp_path):
    rows = [Address("poltava", "Житомир", "Київська вулиця", "", str(n)) for n in range(1, 40)]
    assert crawl_with(monkeypatch, tmp_path, BrokenSearch(), rows) == {}


def test_a_paused_directory_is_not_asked(capsys, tmp_path):
    from houses import local

    assert local.main(["--cache", str(tmp_path), "--crawler", "zhytomyr"]) == 0
    assert json.loads(capsys.readouterr().out)["todo"] == 0
    assert not list(tmp_path.iterdir())
