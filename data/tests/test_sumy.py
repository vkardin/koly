"""The narrow picture of Sumyoblenergo, drawn here with the reader's own glyphs at the real positions."""

import io
from datetime import date

import pytest
from PIL import Image, ImageDraw
from ua_outages.providers.base import SourceFormatError
from ua_outages.providers import sumy_news as reader

from providers._sumy import NARROW_WIDTH, read_narrow_tables

DAY = date(2026, 12, 25)
LINES = [(156, 158), (219, 225), (354, 357), (484, 487), (614, 617), (745, 748), (875, 878), (1005, 1008),
         (1136, 1138), (1266, 1269), (1396, 1399), (1527, 1529), (1657, 1660), (1787, 1789)]  # fmt: skip
HOURS = {"1.1": (0, 2), "1.2": (22, 24), "2.1": (20, 24), "2.2": (18, 22), "3.1": (16, 20), "3.2": (14, 18),
         "4.1": (12, 16), "4.2": (10, 14), "5.1": (8, 12), "5.2": (6, 10), "6.1": (4, 6), "6.2": (2, 4)}  # fmt: skip


def write(image, font, text, x, y, color):
    glyphs = {}
    for char, width, rows in reader.font(font).templates:
        glyphs.setdefault(char, (width, rows))
    for char in text:
        width, rows = glyphs[char]
        for dy, row in enumerate(rows):
            for dx in range(width):
                if row >> dx & 1:
                    image.putpixel((x + dx, y + dy), color)
        x += width + 2


def picture(wrong_length=False):
    image = Image.new("RGB", (NARROW_WIDTH, 1862), (0, 30, 90))
    draw = ImageDraw.Draw(image)
    for top, bottom in LINES:
        draw.rectangle((40, top, 541, bottom - 1), fill="white")
    for left, right in ((40, 42), (189, 192), (540, 542)):
        draw.rectangle((left, 156, right - 1, 1788), fill="white")
    # The light edge of the real picture.
    draw.line((651, 0, 651, 1861), fill="white")
    draw.line((0, 1861, 651, 1861), fill="white")
    write(image, "header", "ГПВна25.12.2026", 160, 70, (255, 255, 255))
    for (_, top), (group, (start, end)) in zip(LINES[1:], HOURS.items()):
        color = reader.BOX_GREY if group.endswith(".1") else reader.BOX_YELLOW
        write(image, "label", group, 80, top + 20, (255, 255, 255))
        draw.rectangle((202, top + 10, 439, top + 118), fill=color)
        write(image, "time", f"{start:02}:00-{end % 24:02}:00", 230, top + 30, (0, 0, 0))
        length = 3 if wrong_length and group == "3.1" else end - start
        write(image, "length", f"{length}год.00хв.", 240, top + 75, (102, 102, 102))
    out = io.BytesIO()
    image.save(out, "PNG")
    return out.getvalue()


def test_narrow_table_is_read():
    read_narrow_tables()
    read_narrow_tables()
    groups, unknown = reader.parse_image(picture(), DAY)
    assert unknown == {}
    got = {g: [(o.start.hour, o.end.hour or 24) for o in outages] for g, outages in groups.items()}
    assert got == {g: [hours] for g, hours in HOURS.items()}


def test_narrow_table_is_still_checked():
    read_narrow_tables()
    _, unknown = reader.parse_image(picture(wrong_length=True), DAY)
    assert list(unknown) == ["3.1"]
    with pytest.raises(SourceFormatError):
        reader.parse_image(picture(), date(2026, 12, 26))
