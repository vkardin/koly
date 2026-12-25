"""Sumyoblenergo's narrow picture, for the reader of `ukraine-energy-monitor`.

The library knows the table with room for two outages in a row (780 px) and wider. When every
queue has at most one outage the operator draws a narrower picture (first seen 25.12.2026):

- 652 px wide, the table ends about 110 px before the right edge instead of 40;
- the date in the header reaches almost to the edge, and the last column of pixels is light.

Everything else is the same, so only these places are adjusted. The library still checks each
label, interval and length, and a picture that does not add up is refused as before.
"""

from __future__ import annotations

from PIL import Image

NARROW_WIDTH = 652
# Without these columns the right line of the table is as far from the edge as in the wider pictures.
_EXTRA_RIGHT = 70
_EDGE = 4


def read_narrow_tables() -> None:
    """Teaches the library's reader the narrow picture; safe to call more than once."""
    from ua_outages.providers import sumy_news as reader

    if NARROW_WIDTH in reader.WIDTHS:
        return  # done already, or the library has learned it
    locate_table, header_glyphs = reader.locate_table, reader.header_glyphs

    def locate(planes):
        if planes.width != NARROW_WIDTH:
            return locate_table(planes)
        width = NARROW_WIDTH - _EXTRA_RIGHT
        light = Image.frombytes("L", (planes.width, planes.height), planes.light).crop((0, 0, width, planes.height))
        return locate_table(planes._replace(width=width, light=light.tobytes()))

    def header(planes, table_top):
        if planes.width != NARROW_WIDTH:
            return header_glyphs(planes, table_top)
        x0, y0, x1 = reader.HEADER_BOX
        return reader._white_glyphs(planes, x0, min(x1, planes.width - _EDGE), y0, table_top - 8)

    reader.WIDTHS = reader.WIDTHS | {NARROW_WIDTH}
    reader.locate_table, reader.header_glyphs = locate, header
