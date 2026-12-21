from types import SimpleNamespace

from houses import bystreet
from houses.crawl import Address, _searches
from houses.match import house_key, house_keys, match_streets


def m(labels, street):
    return [label for _, label in match_streets([(str(i), x) for i, x in enumerate(labels)], street)]


def test_house_numbers_never_merge():
    assert house_key("12-А") == house_key("12 а") == house_key("12/А") == house_key("12A") == "12а"
    assert house_key("4/1") == house_key("4-1") == "4/1" != house_key("41")
    assert house_key("7 к1") == house_key("7 корп. 1") == house_key("7к1")
    assert house_keys("1,3,5/А") == ["1", "3", "5а"]


def test_streets_named_after_people():
    lviv = ["Шевченка Т.", "Шевченка - Порічкова", "Шевченка Т. (проспект)", "Городоцька-Шевченка"]
    assert m(lviv, "вулиця Тараса Шевченка") == ["Шевченка Т."]
    assert m(lviv, "проспект Тараса Шевченка") == ["Шевченка Т. (проспект)"]
    assert m(["Франка І.", "Петра Франка", "Франка-Герцена"], "вулиця Івана Франка") == ["Франка І."]
    assert m(["Франка І.", "Петра Франка"], "вулиця Петра Франка") == ["Петра Франка"]
    assert m(["Чупринки", "Чупринки Т. ген."], "вулиця Генерала Тараса Чупринки") == ["Чупринки Т. ген."]
    assert m(["вул. Бандери Степана", "вул. Степана Бандери"], "вулиця Степана Бандери") == ["вул. Бандери Степана", "вул. Степана Бандери"]
    assert m(["вул. Шевченка"], "вулиця Тараса Шевченка") == ["вул. Шевченка"]
    assert m(["Грушевського О."], "вулиця Михайла Грушевського") == []


def test_other_streets_are_not_guessed():
    assert m(["вул. Садова Нова"], "Садова вулиця") == []
    assert m(["пров. Шевченка", "пл. Шевченка"], "вулиця Шевченка") == []
    assert m(["вул. Нова 2-а"], "1-ша Нова вулиця") == []
    assert m(["вул. Івана"], "вулиця Івана Франка") == []


def test_searches_by_surname_and_apostrophe():
    assert _searches("вулиця Тараса Шевченка")[:2] == ["Тараса Шевченка", "Шевченка"]
    assert "Кам'янське" in _searches("Кам’янське")


class Fake:
    http = SimpleNamespace(count=0)
    asked: list = []

    def open(self): ...
    def cities(self, name): return [("a", "с. Озерне"), ("b", "сел Озерне"), ("c", "м. Одеса")]

    def streets(self, city):
        return {"a": [("1", "вул. Лісова")], "b": [("2", "вул. Садова"), ("3", "вул. Шевченка"), ("4", "вул. Миру")],
                "c": [("5", "вул. Базарна"), ("6", "вул. Базарна (Усатове)")]}[city]

    def houses(self, city, street):
        return {"2": {"7": ("odesa", ["2.2"])}, "3": {"1/А": ("odesa", ["1.1"])}, "4": {},
                "5": {"1": ("odesa", ["3.1"]), "2": ("odesa", ["3.1"])}, "6": {"2": ("odesa", ["4.1"]), "9": ("odesa", ["4.1"])}}[street]


def run(monkeypatch, addrs, cache=None):
    monkeypatch.setattr(bystreet, "sources", lambda: {"x": Fake})
    cache = {} if cache is None else cache
    crawler = SimpleNamespace(id="x", source="x", region="odesa", publishes_as="odesa")
    bystreet.collect(crawler, addrs, cache, lambda: None, 60, 75)
    return cache


def test_street_by_street(monkeypatch):
    def a(city, street, n): return Address("odesa", city, street, "", n)
    addrs = [a("Озерне", "Садова вулиця", "7"), a("Озерне", "вулиця Тараса Шевченка", "1а"), a("Озерне", "вулиця Миру", "3"),
             a("Одеса", "Базарна вулиця", "1"), a("Одеса", "Базарна вулиця", "2"), a("Одеса", "Базарна вулиця", "9")]
    c = run(monkeypatch, addrs)
    got = [c[x.key].get("g") or c[x.key]["m"] for x in addrs]
    # The settlement is the one whose streets these are; a house on two streets of one name stays unknown.
    assert got == [["2.2"], ["1.1"], "house", ["3.1"], "ambiguous", ["4.1"]]


def test_a_found_group_survives_one_miss(monkeypatch):
    a = Address("odesa", "Одеса", "Базарна вулиця", "", "77")
    c = run(monkeypatch, [a], {a.key: {"g": ["5.1"], "t": "2026-11-01"}})
    assert c[a.key]["g"] == ["5.1"] and c[a.key]["x"]
    c[a.key]["t"] = "2026-01-01"
    assert run(monkeypatch, [a], c)[a.key]["m"] == "house"


def test_whole_addresses_in_the_street_are_cut():
    from houses.crawl import _street_only

    assert _street_only("вулиця Шевченка, 45, Полтава, 36000") == "вулиця Шевченка"
    assert _street_only("Байківці, вул. Смиковецька") == "вул. Смиковецька"
    assert _street_only("вулиця Шевченка") == "вулиця Шевченка"


def test_groups_written_in_other_ways(monkeypatch):
    src = bystreet.Inneti("https://x", "ternopil", 0, "names")
    monkeypatch.setattr(src, "_list", lambda path, params: [
        {"buildingName": "1", "chergGpv": "3/2"}, {"buildingName": "2", "chergGpv": "3,1"}, {"buildingName": "3", "chergGpv": "Не входить"}])
    assert src.houses("1", "2") == {"1": ("ternopil", ["3.2"]), "2": ("ternopil", ["3.1"]), "3": ("ternopil", [])}
