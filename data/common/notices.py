"""The operator's own notice above its schedule: its text and what it means for the hours."""

from __future__ import annotations

import html as _html
import re

_TAGS = re.compile(r"<[^>]+>")
_SITE_WORKS = re.compile(r"технічн\w+ робот|сервіс\w* тимчасово", re.I)
_ABOUT_POWER = re.compile(r"графік|черг|аварійн|екстрен|стабілізаційн|застосовано|скасовано", re.I)
# "Schedules do not apply" (but not "may not apply": then the hours still count) ...
_NOT_IN_EFFECT = re.compile(r"графік[^.!?]*(?<!може )(?<!можуть )\bне\s+(?:ді[юєя]|застосов)", re.I)
# ... but only in a part of the region, so the rest may still have hours.
_PART = re.compile(r"частин|частков|район|громад", re.I)
_CITY = re.compile(r"\bміст[оаіу]\b|\bм\.", re.I)


_EMERGENCY = re.compile(r"(?:екстрен|аварійн)\w*\s+(?:\w+\s+)?відключен", re.I)
_OVER = re.compile(r"скасован|завершен|припинен|не застосов", re.I)


def clean(text: str) -> str | None:
    """Plain text of a notice; None if it is empty or only about the operator's site."""
    text = _html.unescape(_TAGS.sub(" ", text)).replace("\r", "")
    lines = [re.sub(r" ([.,;:!?])", r"\1", " ".join(line.split())) for line in text.split("\n")]
    text = "\n".join(line for line in lines if line).strip()
    if _SITE_WORKS.search(text) and not _ABOUT_POWER.search(text):
        return None  # "some of our services are down": about the operator's site, not about the power
    return text[:1000] or None


def schedules_cancelled(notice: str | None, region_id: str) -> bool:
    """The operator itself says that schedules do not apply in the whole region.

    The hours its page still lists are then the schedule from before, not in effect.
    """
    if not notice or not _NOT_IN_EFFECT.search(notice) or _PART.search(notice):
        return False
    return region_id == "kyiv-city" or not _CITY.search(notice)


def emergency_declared(notice: str | None, region_id: str) -> bool:
    """The operator says that emergency outages are in effect in the whole region."""
    if not notice or not _EMERGENCY.search(notice) or _PART.search(notice):
        return False
    if any(_EMERGENCY.search(s) and _OVER.search(s) for s in re.split(r"[.!?\n]", notice)):
        return False
    return region_id == "kyiv-city" or not _CITY.search(notice)
