import { DAY_MINUTES, formatHm, type PlaceStatus, type Segment, type SegmentState } from "../../../desktop/src/core/schedule";
import { tr } from "./i18n";
import type { Lang } from "./types";

/** "24:00" for the end of the day, "08:00" otherwise. */
export const endHm = (m: number) => (m > 0 && m % DAY_MINUTES === 0 ? "24:00" : formatHm(m));

/** A moment in minutes from today's midnight: "18:00", "24:00", "05:00 завтра". */
export const moment = (lang: Lang, m: number) => (m > DAY_MINUTES ? tr(lang, "time_tomorrow", endHm(m)) : endHm(m));

export const stateLabel = (lang: Lang, s: SegmentState) => tr(lang, s === "on" ? "light_on" : s === "off" ? "light_off" : "light_maybe");

/** "о 18:00 · до 22:00 без світла" and similar. */
export function changeLine(lang: Lang, st: PlaceStatus): string {
  if (st.changeAt == null) return tr(lang, "no_changes_today");
  const at = moment(lang, st.changeAt);
  // After a change that is itself tomorrow, "tomorrow" is already said.
  const end = st.nextStateEnd == null ? null : st.changeAt > DAY_MINUTES ? endHm(st.nextStateEnd) : moment(lang, st.nextStateEnd);
  if (st.nextState === "off") return end ? tr(lang, "change_off_until", at, end) : tr(lang, "change_off", at);
  if (st.nextState === "maybe") return end ? tr(lang, "change_maybe_until", at, end) : tr(lang, "change_maybe", at);
  return tr(lang, "change_on", at);
}

export const untilCaption = (lang: Lang, next: SegmentState | null) =>
  tr(lang, next === "off" ? "cd_until_off" : next === "maybe" ? "cd_until_maybe" : "cd_until_on");

/** "2 год 14 хв", "46 хв", "3 год". */
export function duration(lang: Lang, minutes: number): string {
  const total = Math.max(0, Math.ceil(minutes - 1e-6)), h = Math.floor(total / 60), m = total % 60;
  return h === 0 ? tr(lang, "duration_m", m) : m === 0 ? tr(lang, "duration_h", h) : tr(lang, "duration_hm", h, m);
}

export const hours = (lang: Lang, minutes: number) => new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(minutes / 60);

export const spans = (segments: Segment[]) => segments.filter((s) => s.state !== "on")
  .map((s) => `${formatHm(s.start)}–${endHm(s.end)}${s.state === "maybe" ? "?" : ""}`).join(", ");

export const offMinutes = (segments: Segment[]) => segments.filter((s) => s.state === "off").reduce((a, s) => a + s.end - s.start, 0);

/** "Без світла 6,5 год: 06:00–10:30, 13:00–16:30", or that nothing is planned. */
export const tomorrowDetail = (lang: Lang, segments: Segment[]) =>
  segments.some((s) => s.state !== "on") ? tr(lang, "n_tomorrow_detail", hours(lang, offMinutes(segments)), spans(segments)) : tr(lang, "n_tomorrow_body_none");
