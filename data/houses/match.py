"""Matching a mapped address to an entry of an operator's directory.

The map says "вулиця Тараса Шевченка, 12А"; directories say "вул. Шевченка Тараса", "Шевченка Т.",
"Шевченка", and "12/А". `match_streets` ranks how well a name fits and returns only the best fit;
`house_key` is the one spelling of a house number both sides are compared by.
"""

from __future__ import annotations

import re

from .crawl import _CORNER, _KINDS, _PARENS, _parts

# Words that say who the person was. Directories write, shorten or leave them out as they like.
_TITLES = {
    "генерала", "ген", "академіка", "акад", "гетьмана", "гетьм", "полковника", "полк", "маршала", "адмірала",
    "отамана", "князя", "кн", "княгині", "короля", "професора", "проф", "митрополита", "митр", "героя", "лікаря",
    "доктора", "капітана", "кап", "лейтенанта", "майора", "сержанта", "солдата", "сотника", "святого", "св",
    "святої", "космонавта", "архітектора", "композитора", "художника", "поета", "письменника", "братів", "бр",
    "сестер", "отця", "єпископа", "патріарха", "кардинала", "імені", "ім", "льотчика", "інженера", "родини",
}
# Given names as streets carry them (genitive). Only these may be missing on one side.
_GIVEN = set("""
авраама агатангела адама анатолія андрія андрея антона антонія анни аркадія арсена артема артура афанасія аполлона
бориса богдана болеслава броніслава вадима валентина валентини валерія валерії варвари василя василини віктора вікторії
віри віталія владислава володимира вʼячеслава вячеслава всеволода гаврила галини ганни генріха георгія герасима гервасія
гната гліба григорія густава давида дарини дем'яна демяна дениса дмитра дмитрія домініка едуарда елеонори еміля
євгена євгенія євгенії євдокії євгенa зіновія зінаїди зої івана ігоря ілларіона іларіона іллі ілька інни ірини йосипа йосифа
казимира каленика катерини кирила климента клима климентія корнила костянтина костя ксенії кузьми лаврентія лариси левка лева
леоніда леонтія лесі лесі леся лідії лілії любові людмили лук'яна лукяна луки льва магдалини макара максима маркіяна
марка маркa марії мартина маруcі марусі матвія мелетія миколи мирослава митрофана михайла михайлини мойсея наталії назара
назарія нестора надії ніни нікіти никифора оксани олега олександра олександри олекси олексія олени олеся олени ольги омеляна
онисима онуфрія опанаса ореста осипа остапа павла панаса пантелеймона параски петра пилипа платона прокопа раїси раїcи ростислава
романа руслана савви сави самійла самуїла святослава семена серафима сергія сидора симона симоновa соломії софії софрона
станіслава степана степаниди таїсії тамари тараса тадея теодора терентія тетяни тимофія тимоша тихона тараcа уласа устима
устина федора федька феодосія филимона філарета франца фріца фелікса харитона христини хоми юліана юлії юліуша юрія юхима
якима якова ярослава яреми яни ґжицького
юрка назарa артемія вацлава джона джорджа джохара ернеста жана карла людвіга миколая оноре олімпіади петруся рональда симона
станіславa тимка фрідріха чарльза шарля шолома ярини
""".replace("'", "").replace("ʼ", "").split())

_LATIN = str.maketrans("aceiokpxy", "асеіокрху")
_HOUSE_KIND = re.compile(r"^(?:будинок|буд|№|д)\.?\s*(?=\d)")
_BLOCK = re.compile(r"\s*(?:корпус|корп|к)\.?\s*(?=[\dа-яіїєґ])")


def house_key(text: str) -> str:
    """"12-А", "12 а", "12/А", "12A" → "12а"; but "4/1" stays "4/1" and is never "41"."""
    s = _PARENS.sub(" ", text).casefold().replace("’", "").replace("'", "").replace('"', "").replace("«", "").replace("»", "")
    s = _HOUSE_KIND.sub("", s.strip()).translate(_LATIN)
    s = _BLOCK.sub("к", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"(?<=\d)\s*[-–—\\/]\s*(?=\d)", "/", s)  # 12-1 = 12/1
    s = re.sub(r"(?<=\d) (?=\d)", "/", s)
    s = re.sub(r"[-–—\\/]\s*(?=[а-яіїєґ])", "", s)  # 12/А = 12А
    return re.sub(r"[\s.,]+", "", s)


def house_keys(label: str) -> list[str]:
    """A directory entry may name several houses: "1,3,5/А"."""
    if "," in label:
        return [k for k in (house_key(p) for p in label.split(",")) if k and k[0].isdigit()]
    key = house_key(label)
    return [key] if key else []


def _rank(want: list[str], have: list[str]) -> int | None:
    """0 the same words … 3 only the surname agrees and nothing contradicts it; None: another name."""
    if not want or not have:
        return None
    if sorted(want) == sorted(have):
        return 0
    a = [w for w in want if w not in _TITLES] or want
    b = [w for w in have if w not in _TITLES] or have
    if sorted(a) == sorted(b):
        return 1
    ini_a, ini_b = [w for w in a if len(w) == 1 and not w.isdigit()], [w for w in b if len(w) == 1 and not w.isdigit()]
    full_a, full_b = [w for w in a if w not in ini_a], [w for w in b if w not in ini_b]
    common = [w for w in full_a if w in full_b]
    if not common:
        return None
    only_a, only_b = [w for w in full_a if w not in common], [w for w in full_b if w not in common]
    if only_a and only_b:
        return None  # "Петра Франка" is not "Івана Франка"
    if any(w not in _GIVEN for w in only_a + only_b) or all(w in _GIVEN or w.isdigit() for w in common):
        return None
    extra, initials = (only_a, ini_b) if only_a else (only_b, ini_a)
    if extra and initials:
        # "Шевченка Т. Г." for "Тараса Шевченка": the given name must fit one of the initials.
        return 2 if all(w[0] in initials for w in extra) else None
    return 3


def match_streets(entries: list[tuple[str, str]], street: str) -> list[tuple[str, str]]:
    """The directory entries (id, label) that are `street`: all of the best rank, or none when unsure.

    Several entries come back when the directory lists one street more than once (two spellings, or
    one name in several parts of a city); the caller then goes by which of them has the house.
    """
    kind, want = _parts(street)
    ranked: list[tuple[int, bool, tuple[str, str], list[str], bool]] = []
    for entry in entries:
        if _CORNER.search(entry[1]):
            continue
        k, have = _parts(entry[1])
        if k is None and (note := re.search(r"\(([^()]+)\)", entry[1])):
            k = _KINDS.get(note[1].strip(" .").casefold()) or None  # "Шевченка Т. (проспект)"
        r = _rank(want, have)
        if r is not None:
            ranked.append((r, bool(kind and k and k != kind), entry, have, bool(kind and k == kind)))
    same_kind = [x for x in ranked if not x[1]]
    pool = same_kind or ranked
    if not pool:
        return []
    if not same_kind and len(pool) > 1:
        return []  # the kind differs and more than one street has the name
    top = min(x[0] for x in pool)
    found = [x for x in pool if x[0] == top]
    if any(x[4] for x in found):
        found = [x for x in found if x[4]]
    if top >= 2 and len({tuple(sorted(x[3])) for x in found}) > 1:
        return []  # "Франка І." and "Франка": which one it is stays unknown
    if top == 3 and len(pool) != len(found):
        return []
    return [x[2] for x in found]
