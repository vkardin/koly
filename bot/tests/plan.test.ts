import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSegments } from "../../desktop/src/core/schedule";
import { kyivEpoch, noticeText, planEvents, quietHour, segmentsOf } from "../src/server/plan";
import { nowText, tomorrowText } from "../src/server/text";
import { cleanPrefs, type Region } from "../src/shared/types";
import { extra } from "../src/shared/extra";

const region = (days: Region["days"], more: Partial<Region> = {}): Region => ({
  id: "dnipropetrovsk", provider: "t", sourceUrl: "", fetchedAt: "", updatedAt: "", status: "ok", emergency: { active: false, note: null, since: null }, days, ...more,
});
const off = (from: string, to: string) => ({ from, to, type: "off" as const });
const maybe = (from: string, to: string) => ({ from, to, type: "maybe" as const });

test("Kyiv time becomes the right moment in winter, summer and on the night of the clock change", () => {
  assert.equal(kyivEpoch("2026-12-22", 18 * 60), Date.parse("2026-12-22T18:00:00+02:00") / 1000);
  assert.equal(kyivEpoch("2026-07-01", 18 * 60), Date.parse("2026-07-01T18:00:00+03:00") / 1000);
  assert.equal(kyivEpoch("2027-03-28", 6 * 60), Date.parse("2027-03-28T06:00:00+03:00") / 1000);
  assert.equal(kyivEpoch("2027-03-27", 1440 + 6 * 60), Date.parse("2027-03-28T06:00:00+03:00") / 1000);
});

test("the server sees the same day as the apps", () => {
  for (const list of [[], [off("00:00", "04:00"), maybe("03:00", "05:30"), off("20:00", "24:00")], [maybe("10:00", "14:00"), off("11:00", "12:00")], [off("08:00", "10:00"), off("10:00", "12:00")]]) {
    assert.deepEqual(segmentsOf({ date: "x", groups: { a: list } }, "a"), buildSegments(list));
  }
});

test("an outage over midnight is one event, and an unknown end stays unknown", () => {
  const both = planEvents(region([{ date: "2026-12-22", groups: { a: [off("22:00", "24:00")] } }, { date: "2026-12-23", groups: { a: [off("00:00", "02:00")] } }]), "a", "2026-12-22");
  assert.deepEqual(both.map((e) => [e.kind, e.minutes, e.until]), [["off", 1320, 120], ["on", 120, null]]);
  const one = planEvents(region([{ date: "2026-12-22", groups: { a: [off("22:00", "24:00")] } }]), "a", "2026-12-22");
  assert.deepEqual(one.map((e) => [e.kind, e.until]), [["off", null]]);
  assert.deepEqual(planEvents(region([{ date: "2026-12-22", groups: {} }], { status: "no_schedules" }), "a", "2026-12-22"), []);
});

test("messages", () => {
  const at = Date.parse("2026-12-22T18:00:00+02:00") / 1000;
  assert.equal(noticeText("uk", "off", "<Дім>", { at, minutes: 1080, until: 1320 }, at - 15 * 60), "<b>&lt;Дім&gt;: відключення через 15 хв</b>\nСвітла не буде з 18:00 до 22:00.");
  assert.match(noticeText("ru", "off", "Дом", { at, minutes: 1080, until: 0 }, at - 60), /до 24:00/);
  assert.match(noticeText("uk", "tomorrow", "Дім", { segments: buildSegments([off("06:00", "10:30")]) }, at), /4,5 год: 06:00–10:30/);
  const r = region([{ date: "2026-12-22", groups: { a: [off("18:00", "22:00")] } }]);
  const text = nowText("uk", "Дім", r, "a", new Date("2026-12-22T15:46:00+02:00"));
  assert.match(text, /Світло є/); assert.match(text, /2 год 14 хв/); assert.match(text, /18:00–22:00/);
  assert.match(tomorrowText("uk", "Дім", r, "a", new Date("2026-12-22T15:46:00+02:00")), /ще не опубліковано/);
  assert.match(nowText("uk", "Дім", region([], { status: "no_schedules", emergency: { active: true, note: null, since: null } }), "a"), /Екстрені/);
  const night = new Date("2026-11-08T00:10:00+02:00");
  const silent = (beforeFrom: string | null) => region([], { status: "no_schedules", emergency: { active: true, note: null, since: null }, beforeFrom, before: [{ date: "2026-11-08", groups: { a: [{ from: "08:00", to: "12:00", type: "off" }] } }] });
  assert.match(nowText("uk", "Дім", silent("2026-11-07"), "a", night), /Вчорашній графік: 08:00–12:00/);
  assert.match(nowText("uk", "Дім", silent(null), "a", night), /Останній відомий графік: 08:00/);
});

test("quiet hours follow Kyiv", () => {
  assert.equal(quietHour(Date.parse("2026-12-22T23:00:00+02:00")), true);
  assert.equal(quietHour(Date.parse("2026-12-22T06:59:00+02:00")), true);
  assert.equal(quietHour(Date.parse("2026-12-22T07:00:00+02:00")), false);
});

test("settings from outside are cleaned", () => {
  assert.equal(cleanPrefs("x"), null);
  const p = cleanPrefs({ lang: "xx", places: [{ id: "a", label: " Дім ", regionId: "kyiv", group: "1.1" }, { id: "a", label: "x", regionId: "kyiv", group: "1.1" }, { id: "b", label: "x", regionId: "../etc", group: "1" }], mainPlaceId: "zz", notify: { leadMinutes: 7, quietNight: false }, updatedAt: 9e15 })!;
  assert.equal(p.lang, "uk"); assert.equal(p.places.length, 1); assert.equal(p.places[0].label, "Дім");
  assert.equal(p.mainPlaceId, "a"); assert.equal(p.notify.leadMinutes, 15); assert.equal(p.notify.quietNight, false);
  assert.ok(p.updatedAt <= Date.now() + 60_000);
  assert.equal(cleanPrefs({ places: Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, label: "x", regionId: "kyiv", group: "1.1" })) })!.places.length, 10);
});

test("Telegram's own limits for the bot's texts", () => {
  for (const l of ["uk", "en", "ru"] as const) { assert.ok(extra[l].bot_about.length <= 120, `${l} about`); assert.ok(extra[l].bot_description.length <= 512, `${l} description`); }
});
