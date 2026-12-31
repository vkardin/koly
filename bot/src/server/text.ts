// What the bot answers to /now and /tomorrow.
import { beforeIsYesterdays, hoursBefore, isStale, kyivNow, placeStatus } from "../../../desktop/src/core/schedule";
import { tr } from "../shared/i18n";
import { changeLine, duration, spans, stateLabel, tomorrowDetail, untilCaption } from "../shared/text";
import type { Lang, Region } from "../shared/types";
import { escapeHtml } from "./plan";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function nowText(lang: Lang, label: string, region: Region | null, group: string, at = new Date()): string {
  const name = `<b>${escapeHtml(label)}</b>`;
  if (!region) return `${name}: ${tr(lang, "bot_loading")}`;
  if (region.status === "no_schedules") {
    const today = kyivNow(at).date;
    const before = hoursBefore(region as never, group, today);
    return region.emergency.active ? `⚠️ ${name}: ${tr(lang, "emergency_title")}\n${tr(lang, "emergency_body")}${before ? `\n${tr(lang, beforeIsYesterdays(region as never, today) ? "yesterday_hours" : "emergency_before", before)}` : ""}` : `🟡 ${name}: ${tr(lang, "no_schedules")}`;
  }
  const now = kyivNow(at);
  const st = placeStatus(region as never, group, now);
  if (!st.hasToday) return `${name}: ${tr(lang, "no_data_today")}`;
  const lines = [`${st.state === "on" ? "🟡" : st.state === "off" ? "⚫️" : "🟠"} ${name}: ${stateLabel(lang, st.state)}`];
  if (st.untilChange != null) lines.push(`${cap(untilCaption(lang, st.nextState))}: ${duration(lang, st.untilChange)}`);
  lines.push(cap(changeLine(lang, st)));
  const list = spans(st.today);
  lines.push(`${tr(lang, "today")}: ${list || tr(lang, "source_no_outages")}`);
  if (region.emergency.active) lines.push(`⚠️ ${tr(lang, "emergency_title")}. ${tr(lang, "emergency_body")}`);
  if (isStale(region as never, at.getTime())) lines.push(`⚠️ ${tr(lang, "region_stale")}`);
  return lines.join("\n");
}

export function tomorrowText(lang: Lang, label: string, region: Region | null, group: string, at = new Date()): string {
  const name = `<b>${escapeHtml(label)}</b>`;
  if (!region) return `${name}: ${tr(lang, "bot_loading")}`;
  if (region.status === "no_schedules" && region.emergency.active) return `⚠️ ${name}: ${tr(lang, "emergency_title")}\n${tr(lang, "tomorrow_not_published")}`;
  if (region.status === "no_schedules") return `${name}: ${tr(lang, "no_schedules")}`;
  const st = placeStatus(region as never, group, kyivNow(at));
  return `${name}\n${st.tomorrow ? tomorrowDetail(lang, st.tomorrow) : tr(lang, "tomorrow_not_published")}`;
}
