// What to warn about: every state change ahead, computed once per group, not per person.
import { DAY_MINUTES, addDays, parseHm, type Segment, type SegmentState } from "../../../desktop/src/core/schedule";
import type { DaySchedule, Lang, Region } from "../shared/types";
import { tr, type Key } from "../shared/i18n";
import { endHm, tomorrowDetail } from "../shared/text";

export type EventKind = "off" | "maybe" | "on";
export interface PowerEvent {
  /** Epoch seconds of the change. */
  at: number;
  kind: EventKind;
  /** Kyiv wall clock of the change, minutes from its day's midnight. */
  minutes: number;
  /** Kyiv wall clock of the end of the new state; null when it is not published. */
  until: number | null;
}

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Kyiv", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
});
function wallMinutes(epochMs: number): number {
  const p: Record<string, number> = {};
  for (const x of parts.formatToParts(epochMs)) p[x.type] = Number(x.value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 60_000;
}

/** Real moment of a Kyiv wall-clock time; minutes may run past midnight. Right across clock changes. */
export function kyivEpoch(date: string, minutes: number): number {
  const [y, m, d] = date.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d, 0, minutes) / 60_000;
  let utc = wall - 120;
  for (let i = 0; i < 2; i++) utc += wall - wallMinutes(utc * 60_000);
  return utc * 60;
}

/** The same timeline as the apps build ("off" wins over "maybe"), without walking every minute of the day. */
export function segmentsOf(day: DaySchedule | undefined, group: string): Segment[] {
  const list = (day?.groups[group] ?? []).map((i) => ({ from: parseHm(i.from), to: parseHm(i.to), type: i.type }));
  const cuts = [...new Set([0, DAY_MINUTES, ...list.flatMap((i) => [i.from, i.to])])].sort((a, b) => a - b);
  const out: Segment[] = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const start = cuts[k], end = cuts[k + 1];
    let state: SegmentState = "on";
    for (const i of list) if (i.from <= start && i.to >= end && (i.type === "off" || state === "on")) state = i.type;
    const last = out[out.length - 1];
    if (last && last.state === state) last.end = end; else out.push({ start, end, state });
  }
  return out;
}

export function planEvents(region: Region, group: string, today: string): PowerEvent[] {
  if (region.status === "no_schedules") return [];
  const day = (date: string) => region.days.find((d) => d.date === date);
  const first = day(today);
  if (!first) return [];
  const second = day(addDays(today, 1));
  const line = segmentsOf(first, group);
  if (second) {
    for (const s of segmentsOf(second, group)) {
      const last = line[line.length - 1];
      if (s.start === 0 && last.state === s.state) last.end = DAY_MINUTES + s.end;
      else line.push({ start: DAY_MINUTES + s.start, end: DAY_MINUTES + s.end, state: s.state });
    }
  }
  const horizon = second ? DAY_MINUTES * 2 : DAY_MINUTES;
  const out: PowerEvent[] = [];
  for (let i = 1; i < line.length; i++) {
    const cur = line[i], prev = line[i - 1];
    // "Off" turning into "maybe" is not news worth a message.
    if (cur.state === "maybe" && prev.state === "off") continue;
    out.push({ at: kyivEpoch(today, cur.start), kind: cur.state, minutes: cur.start % DAY_MINUTES, until: cur.end < horizon ? cur.end % DAY_MINUTES : null });
  }
  return out;
}

export function quietHour(epochMs: number): boolean {
  const h = Math.floor((wallMinutes(epochMs) % DAY_MINUTES) / 60);
  return h >= 23 || h < 7;
}

export type JobType = EventKind | "changed" | "tomorrow";
export interface JobData { at?: number; minutes?: number; until?: number | null; segments?: Segment[] }

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The message for one person's place: bold first line, details under it. */
export function noticeText(lang: Lang, type: JobType, label: string, data: JobData, nowSec: number): string {
  const name = escapeHtml(label);
  const say = (title: Key, body: string, ...args: Array<string | number>) => `<b>${tr(lang, title, name, ...args)}</b>\n${body}`;
  if (type === "changed") return say("n_changed_title", tr(lang, "n_changed_body"));
  if (type === "tomorrow") return say("n_tomorrow_title", tomorrowDetail(lang, data.segments ?? []));
  const left = Math.max(1, Math.ceil(((data.at ?? nowSec) - nowSec) / 60));
  const at = endHm(data.minutes ?? 0);
  if (type === "off") return say("n_off_title", data.until != null ? tr(lang, "n_off_body", at, data.until === 0 ? "24:00" : endHm(data.until)) : tr(lang, "n_off_body_open", at), left);
  if (type === "maybe") return say("n_maybe_title", tr(lang, "n_maybe_body", at), left);
  return say("n_on_title", tr(lang, "n_on_body", at), left);
}
