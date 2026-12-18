import assert from "node:assert/strict";
import { test } from "node:test";
import { durationAt } from "../src/core/render";
// @ts-expect-error: the map module is plain JavaScript; only its pure helpers are tested here.
import { regionSummary } from "../../web/powermap.js";

const entry = { id: "r", status: "ok", groups: ["1.1"] };
const file = (days: unknown[]) => ({ status: "ok", days });
const off = (from: string, to: string) => ({ from, to, type: "off" });
const now = { date: "2026-12-18", minute: 22 * 60 };

test("an outage to midnight has no end while tomorrow is not published", () => {
  const s = regionSummary(entry, file([{ date: "2026-12-18", groups: { "1.1": [off("21:00", "24:00")] } }]), now);
  assert.equal(s.groups[0].state, "off");
  assert.equal(s.groups[0].next, null);
});

test("an outage over midnight ends tomorrow", () => {
  const days = [
    { date: "2026-12-18", groups: { "1.1": [off("21:00", "24:00")] } },
    { date: "2026-12-19", groups: { "1.1": [off("00:00", "02:30")] } },
  ];
  assert.equal(regionSummary(entry, file(days), now).groups[0].next, 1440 + 150);
});

test("an outage that ends at midnight ends at midnight", () => {
  const days = [
    { date: "2026-12-18", groups: { "1.1": [off("21:00", "24:00")] } },
    { date: "2026-12-19", groups: { "1.1": [] } },
  ];
  assert.equal(regionSummary(entry, file(days), now).groups[0].next, 1440);
});

test("a day without a schedule is not a region without data", () => {
  assert.equal(regionSummary(entry, file([{ date: "2026-12-18", groups: {} }]), { date: "2026-12-19", minute: 600 }).kind, "notoday");
});

test("the hours on an outage step aside from the now marker", () => {
  assert.equal(durationAt(25, 29, null), 50);
  assert.equal(durationAt(25, 29, 80), 50);
  const at = durationAt(25, 29, 42)!;
  assert.ok(25 + (29 * at) / 100 < 42 - 6);
  assert.equal(durationAt(40, 14, 47), null);
});
