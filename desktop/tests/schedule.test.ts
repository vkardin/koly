import assert from "node:assert/strict";
import { test } from "node:test";
import { beforeEmergency, beforeIsYesterdays, buildSegments, dialParts, filamentShare, formatCountdown, hoursBefore, kyivNow, placeStatus, type KyivNow } from "../src/core/schedule";
import type { RegionFile } from "../src/core/types";

function region(days: RegionFile["days"]): RegionFile {
  return {
    id: "r",
    provider: "p",
    sourceUrl: "https://example.org",
    fetchedAt: "",
    updatedAt: "",
    status: "ok",
    emergency: { active: false, note: null, since: null },
    days,
  };
}

const at = (date: string, tomorrow: string, hh: number, mm: number): KyivNow => ({ date, tomorrow, minutes: hh * 60 + mm });

test("segments cover the whole day and off wins over maybe", () => {
  const segs = buildSegments([
    { from: "08:00", to: "12:00", type: "maybe" },
    { from: "10:00", to: "11:00", type: "off" },
    { from: "22:00", to: "24:00", type: "off" },
  ]);
  assert.deepEqual(
    segs.map((s) => [s.start, s.end, s.state]),
    [
      [0, 480, "on"],
      [480, 600, "maybe"],
      [600, 660, "off"],
      [660, 720, "maybe"],
      [720, 1320, "on"],
      [1320, 1440, "off"],
    ],
  );
});

test("no intervals means power on all day", () => {
  assert.deepEqual(buildSegments([]), [{ start: 0, end: 1440, state: "on" }]);
});

test("countdown to the next change today", () => {
  const r = region([{ date: "2026-11-07", groups: { "1.1": [{ from: "18:00", to: "22:00", type: "off" }] } }]);
  const ps = placeStatus(r, "1.1", at("2026-11-07", "2026-11-08", 15, 46));
  assert.equal(ps.state, "on");
  assert.equal(formatCountdown(ps.untilChange!), "2:14");
  assert.equal(ps.changeAt, 1080);
  assert.equal(ps.nextState, "off");
  assert.equal(ps.nextStateEnd, 1320);
});

test("outage that continues past midnight is merged across days", () => {
  const r = region([
    { date: "2026-11-07", groups: { g: [{ from: "22:00", to: "24:00", type: "off" }] } },
    { date: "2026-11-08", groups: { g: [{ from: "00:00", to: "02:00", type: "off" }] } },
  ]);
  const ps = placeStatus(r, "g", at("2026-11-07", "2026-11-08", 23, 0));
  assert.equal(ps.state, "off");
  assert.equal(ps.untilChange, 180);
  assert.equal(ps.changeAt, 1440 + 120);
  assert.equal(ps.nextState, "on");
});

test("without tomorrow's schedule there is no change after the last event", () => {
  const r = region([{ date: "2026-11-07", groups: { g: [{ from: "08:00", to: "10:00", type: "off" }] } }]);
  const ps = placeStatus(r, "g", at("2026-11-07", "2026-11-08", 12, 0));
  assert.equal(ps.state, "on");
  assert.equal(ps.untilChange, null);
  assert.equal(ps.hasTomorrow, false);
});

test("next day becomes today after midnight", () => {
  const r = region([
    { date: "2026-11-07", groups: { g: [] } },
    { date: "2026-11-08", groups: { g: [{ from: "00:00", to: "04:00", type: "off" }] } },
  ]);
  const ps = placeStatus(r, "g", at("2026-11-08", "2026-11-09", 0, 30));
  assert.equal(ps.hasToday, true);
  assert.equal(ps.state, "off");
  assert.equal(ps.untilChange, 210);
});

test("missing day is reported as missing, not as power on", () => {
  const r = region([{ date: "2026-11-06", groups: { g: [] } }]);
  const ps = placeStatus(r, "g", at("2026-11-07", "2026-11-08", 9, 0));
  assert.equal(ps.hasToday, false);
});

test("Kyiv time is used regardless of the system time zone", () => {
  // 2026-11-07 22:30 UTC is 00:30 on 2026-11-08 in Kyiv (UTC+2 in winter).
  const n = kyivNow(new Date("2026-11-07T22:30:00Z"));
  assert.equal(n.date, "2026-11-08");
  assert.equal(n.tomorrow, "2026-11-09");
  assert.equal(Math.round(n.minutes), 30);
});

test("daylight saving switch keeps the Kyiv wall clock", () => {
  // Summer time: UTC+3. 2026-07-01 21:15 UTC is 00:15 on 2026-07-02.
  const summer = kyivNow(new Date("2026-07-01T21:15:00Z"));
  assert.equal(summer.date, "2026-07-02");
  assert.equal(Math.round(summer.minutes), 15);
  // Clocks go back on 2026-10-25 at 04:00 local; 01:30 UTC is 03:30 local (UTC+2).
  const after = kyivNow(new Date("2026-10-25T01:30:00Z"));
  assert.equal(after.date, "2026-10-25");
  assert.equal(Math.round(after.minutes), 210);
});

test("countdown rounds up partial minutes and never goes negative", () => {
  assert.equal(formatCountdown(0.2), "0:01");
  assert.equal(formatCountdown(-5), "0:00");
  assert.equal(formatCountdown(125), "2:05");
});

import { dayDetails, sourceSummary } from "../src/core/details";

test("detailed view: rows know what is over, going on and next, and the day adds up", () => {
  const r = region([
    {
      date: "2026-11-28",
      groups: {
        "1.1": [
          { from: "02:00", to: "06:00", type: "off" },
          { from: "10:00", to: "13:30", type: "off" },
          { from: "16:00", to: "17:00", type: "maybe" },
          { from: "22:00", to: "24:00", type: "off" },
        ],
      },
    },
  ]);
  const d = dayDetails(r, "1.1", "2026-11-28", 11 * 60)!;
  assert.deepEqual(
    d.rows.map((x) => [x.start, x.end, x.state, x.time]),
    [
      [120, 360, "off", "past"],
      [600, 810, "off", "now"],
      [960, 1020, "maybe", "next"],
      [1320, 1440, "off", "later"],
    ],
  );
  assert.equal(d.offMinutes, 240 + 210 + 120);
  assert.equal(d.maybeMinutes, 60);
  assert.equal(d.onMinutes, 1440 - 240 - 210 - 120 - 60);
  // The longest stretch with power: 13:30–16:00 is 150 min, 17:00–22:00 is 300 min.
  assert.deepEqual(d.longestOn, { start: 1020, end: 1320 });
});

test("detailed view: a day not published is null, tomorrow has nothing 'now' or 'past'", () => {
  const r = region([{ date: "2026-11-29", groups: { "1.1": [{ from: "00:00", to: "04:00", type: "off" }] } }]);
  assert.equal(dayDetails(r, "1.1", "2026-11-28", 600), null);
  const d = dayDetails(r, "1.1", "2026-11-29", null)!;
  assert.deepEqual(d.rows.map((x) => x.time), ["later"]);
});

test("detailed view: sources summary counts the matching ones", () => {
  const r = { ...region([]), sourceUrl: "https://www.example.org/x", updatedAt: "2026-11-28T12:03:00+02:00" };
  r.checks = [
    { source: "a", kind: "mirror", name: "A", url: "", result: "same" },
    { source: "b", kind: "mirror", name: "B", url: "", result: "different" },
  ];
  const s = sourceSummary(r)!;
  assert.equal(s.host, "example.org");
  assert.equal(s.updatedAt, "12:03");
  assert.equal(s.agree, 1);
  assert.equal(s.checks.length, 2);
});

test("the filament burns down to an outage and warms up to the power", () => {
  const r = region([{ date: "2026-11-28", groups: { "1.1": [{ from: "10:00", to: "14:00", type: "off" }] } }]);
  const share = (hh: number) => {
    const now = at("2026-11-28", "2026-11-29", hh, 0);
    return filamentShare(placeStatus(r, "1.1", now), now.minutes);
  };
  assert.equal(share(5), 0.5);
  assert.equal(share(13), 0.75);
  assert.equal(share(20), 1);
});

test("the clock shows the next twelve hours, over midnight too", () => {
  const r = region([
    { date: "2026-11-28", groups: { "1.1": [{ from: "20:00", to: "24:00", type: "off" }] } },
    { date: "2026-11-29", groups: { "1.1": [{ from: "00:00", to: "02:00", type: "off" }] } },
  ]);
  const now = at("2026-11-28", "2026-11-29", 18, 30);
  const parts = dialParts(placeStatus(r, "1.1", now), now.minutes);
  assert.deepEqual(parts.map((p) => [p.from, p.to, p.state, p.length, p.current]), [
    [1110, 1200, "on", 1200, true],
    [1200, 1560, "off", 360, false],
    [1560, 1830, "on", null, false],
  ]);
  // Tomorrow is not published: nobody knows how long the last stretch is.
  const alone = dialParts(placeStatus(region([r.days[0]]), "1.1", now), now.minutes);
  assert.deepEqual(alone.map((p) => [p.to, p.length]), [[1200, 1200], [1440, null]]);
});

test("the schedule from before an emergency is only drawn while there are no hours", () => {
  const days = [{ date: "2026-11-28", groups: { "1.1": [{ from: "08:30", to: "12:00", type: "off" as const }] } }];
  const r: RegionFile = { ...region([]), status: "no_schedules", emergency: { active: true, note: null, since: null }, before: days };
  assert.equal(hoursBefore(r, "1.1", "2026-11-28"), "08:30–12:00");
  assert.deepEqual(beforeEmergency(r, "2026-11-28")?.days, days);
  assert.equal(beforeEmergency(r, "2026-11-29"), undefined);
  assert.equal(beforeEmergency({ ...r, status: "ok" }, "2026-11-28"), undefined);
  assert.equal(beforeEmergency({ ...r, before: undefined }, "2026-11-28"), undefined);
  assert.equal(beforeIsYesterdays(r, "2026-11-28"), false);
  assert.equal(beforeIsYesterdays({ ...r, beforeFrom: "2026-11-27" }, "2026-11-28"), true);
  assert.equal(beforeIsYesterdays({ ...r, beforeFrom: "2026-11-27" }, "2026-11-29"), false);
});
