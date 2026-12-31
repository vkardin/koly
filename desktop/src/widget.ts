import "./styles/fonts.css";
import "./styles/base.css";
import "./styles/widget.css";
import { invoke } from "@tauri-apps/api/core";
import { emit, listen } from "@tauri-apps/api/event";
import { CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu } from "@tauri-apps/api/menu";
import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import { LogicalSize, PhysicalPosition, availableMonitors, getCurrentWindow } from "@tauri-apps/api/window";
import { ensureDemoRegions, loadCachedState, refresh, type DataState } from "./core/data";
import { dayDetails, sourceSummary, type DayDetails } from "./core/details";
import { agoText, durationText, getLang, setLang, t, trayLabels, type StringKey } from "./core/i18n";
import { checkAfterRefresh, checkUpcoming } from "./core/notify";
import { countdownHtml, esc, filamentSvg, logoMark, renderBar, renderClock } from "./core/render";
import { beforeEmergency, beforeIsYesterdays, dialParts, filamentShare, formatHm, isStale, kyivNow, placeStatus, type PlaceStatus } from "./core/schedule";
import { loadSettings, onSettingsChanged, readJson, saveSettings, writeJson } from "./core/store";
import { applyTheme, onSystemThemeChange } from "./core/theme";
import { findUpdate, installAndRestart } from "./core/update";
import type { Place, Settings, WidgetView, WindowMode } from "./core/types";

const win = getCurrentWindow();
const root = document.getElementById("root")!;
const MARGIN = 10; // transparent margin around the widget, in CSS px

let settings: Settings;
let data: DataState;
let refreshing = false;
/** Epoch ms of the last refresh attempt, successful or not. */
let lastAttempt = 0;
let lastTraySig = "";
let updateVersion: string | null = null;

function mainPlace(): Place | undefined {
  return settings.places.find((p) => p.id === settings.mainPlaceId) ?? settings.places[0];
}

function regionIds(): string[] {
  return settings.places.map((p) => p.regionId);
}

function stateLabel(state: PlaceStatus["state"]): string {
  return state === "on" ? t("lightOn") : state === "off" ? t("lightOff") : t("lightMaybe");
}

function inText(ps: PlaceStatus): string {
  const next = ps.nextState;
  return next === "off" ? t("offIn") : next === "maybe" ? t("maybeIn") : t("onIn");
}

function placeIssue(place: Place): string | null {
  const region = data.regions[place.regionId];
  if (!region) return t("noData");
  // Emergency outages replace the schedule: that is not the same as "no outages planned".
  if (region.status === "no_schedules") return t(region.emergency?.active ? "emergency" : "noSchedules");
  // The operator renumbered its queues: a group it no longer has would read as "power all day".
  const groups = data.index?.regions.find((r) => r.id === place.regionId)?.groups;
  if (groups && groups.length > 0 && !groups.includes(place.group)) return t("groupGone", { group: place.group });
  // Never present a missing day as "power on all day".
  if (!region.days.some((d) => d.date === kyivNow().date)) return t("noData");
  return null;
}

/** Emergency outages without hours: the region with the schedule from before them, drawn dimmed. */
function beforeOf(place: Place) {
  const region = data.regions[place.regionId];
  const groups = data.index?.regions.find((r) => r.id === place.regionId)?.groups;
  if (groups && groups.length > 0 && !groups.includes(place.group)) return undefined;
  return beforeEmergency(region, kyivNow().date);
}

function statusFooter(): string {
  const parts = [t("updatedAgo", { ago: agoText(data.checkedAt) })];
  if (data.demo) parts.push(`<b class="warn">${esc(t("demo"))}</b>`);
  else if (data.offline) parts.push(`<b class="warn">${esc(t("offline"))}</b>`);
  const stale = settings.places.some((p) => isStale(data.regions[p.regionId]));
  if (stale && !data.demo) parts.push(`<b class="warn">${esc(t("stale"))}</b>`);
  return parts.join(", ");
}

function emergencyBanner(places: Place[]): string {
  const active = places.find((p) => data.regions[p.regionId]?.emergency?.active);
  if (!active) return "";
  const note = data.regions[active.regionId].emergency.note;
  const drawn = places.filter((p) => beforeOf(p));
  const yesterdays = drawn.some((p) => beforeIsYesterdays(data.regions[p.regionId], kyivNow().date));
  const below = drawn.length ? `<br>${esc(t(yesterdays ? "yesterdayBelow" : "emergencyBefore"))}` : "";
  return `<div class="emergency" role="alert">⚡ ${esc(t("emergency"))}${note ? ` — ${esc(note)}` : ""}${below}</div>`;
}

/** Short warnings for the compact views, which have no footer: emergency, offline, stale, demo. */
function compactAlerts(place: Place): string {
  const region = data.regions[place.regionId];
  const items: string[] = [];
  if (region?.emergency?.active) items.push(`⚡ ${t("emergency")}`);
  if (data.demo) items.push(t("demo"));
  else if (data.offline) items.push(t("offline"));
  if (!data.demo && isStale(region)) items.push(t("stale"));
  return items.length ? `<div class="compact-alert" role="status">${esc(items.join(" · "))}</div>` : "";
}

/** A moment in minutes from today's midnight: "18:00", "24:00", "05:00 tomorrow". */
function momentText(minutes: number): string {
  if (minutes === 1440) return "24:00";
  return minutes > 1440 ? t("timeTomorrow", { time: formatHm(minutes % 1440) }) : formatHm(minutes);
}

function changeAtText(ps: PlaceStatus): string {
  return ps.changeAt != null ? t("untilTime", { time: momentText(ps.changeAt) }) : "";
}

/** Full sentence for tooltips and screen readers: the big "2:14" alone reads like a clock time. */
function spokenStatus(place: Place, ps: PlaceStatus, issue: string | null): string {
  if (issue) return `${place.label}: ${issue}`;
  if (ps.untilChange == null) return `${place.label}: ${stateLabel(ps.state)}, ${t("noChangesToday")}`;
  return `${place.label}: ${stateLabel(ps.state)} ${changeAtText(ps)}, ${inText(ps)} ${durationText(ps.untilChange)}`;
}

function settingsButton(): string {
  return `<button class="icon-btn" data-action="settings" title="${esc(t("openSettings"))}" aria-label="${esc(t("openSettings"))}">
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-2.5a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1c.5.4 1.1.8 1.7 1l.4 2.5h4l.4-2.5c.6-.2 1.2-.6 1.7-1l2.4 1 2-3.4-2-1.6Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
  </button>`;
}

function refreshButton(): string {
  return `<button class="icon-btn${refreshing ? " spinning" : ""}" data-action="refresh" title="${esc(t("refresh"))}" aria-label="${esc(t("refresh"))}" aria-busy="${refreshing}" aria-disabled="${refreshing}">
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </button>`;
}

function emptyState(): string {
  return `<div class="empty"><div>${esc(t("noPlaces"))}</div>
    <button class="btn" data-action="settings">${esc(t("addPlace"))}</button></div>`;
}

/** The small Є whose filament shows the time left: in the compact views it stands where a dot would. */
const markOf = (ps: PlaceStatus, issue: string | null, now: number, size: number) =>
  logoMark(size, issue ? "none" : ps.state, issue ? 0 : filamentShare(ps, now));
const lit = (ps: PlaceStatus, issue: string | null) => (!issue && ps.state === "on" ? " lit" : "");

/** The main place as a lamp: lit while there is power, the filament burning down to the outage. */
function lamp(place: Place): string {
  const now = kyivNow();
  const issue = placeIssue(place);
  const ps = placeStatus(data.regions[place.regionId], place.group, now);
  const spoken = spokenStatus(place, ps, issue);
  const count = issue
    ? `<div class="lamp-issue">${esc(issue)}</div>`
    : ps.untilChange != null
      ? `<div class="lamp-row"><span class="count">${countdownHtml(ps.untilChange)}</span>${ps.changeAt != null ? `<span class="lamp-at">${esc(t("atTime", { time: momentText(ps.changeAt) }))}</span>` : ""}</div>`
      : `<div class="lamp-at">${esc(t("noChangesToday"))}</div>`;
  const under = issue ? "" : [place.label, ps.untilChange != null ? inText(ps) : ""].filter(Boolean).join(", ");
  return `<div class="lamp${lit(ps, issue)}" role="group" aria-label="${esc(spoken)}" title="${esc(spoken)}">
    <div class="lamp-scene">
      <div class="lamp-over">${esc(issue ? place.label : stateLabel(ps.state))}</div>
      <span class="head-right">${refreshButton()}${settingsButton()}</span>
      ${filamentSvg(issue ? "none" : ps.state, issue ? 0 : filamentShare(ps, now.minutes))}
      <div class="lamp-under">${esc(under)}</div>
    </div>
    <div class="lamp-text">${count}</div>
  </div>`;
}

function renderStrip(): string {
  const place = mainPlace();
  if (!place) return `<div class="widget strip">${emptyState()}</div>`;
  const now = kyivNow();
  const issue = placeIssue(place);
  const ps = placeStatus(data.regions[place.regionId], place.group, now);
  const count = issue ? "—" : ps.untilChange != null ? countdownHtml(ps.untilChange) : "—";
  const caption = issue ?? (ps.untilChange != null ? inText(ps) : t("noChangesToday"));
  const tip = spokenStatus(place, ps, issue);
  return `<div class="widget strip${lit(ps, issue)}" role="group" aria-label="${esc(tip)}" title="${esc(tip)}">
    ${markOf(ps, issue, now.minutes, 38)}
    <div class="strip-text">
      <div class="strip-place">${esc(place.label)}</div>
      <div class="strip-caption">${esc(issue ? caption : `${stateLabel(ps.state)}, ${caption.toLowerCase()}`)}</div>
      ${compactAlerts(place)}
    </div>
    <div class="count state-${issue ? "none" : ps.state}">${count}</div>
    <div class="strip-actions">${refreshButton()}${settingsButton()}</div>
  </div>`;
}

function renderCardPlace(place: Place): string {
  const now = kyivNow();
  const issue = placeIssue(place);
  const region = data.regions[place.regionId];
  const ps = placeStatus(region, place.group, now);
  // The strips stay in an emergency: the schedule from before it, dimmed.
  const old = issue ? beforeOf(place) : undefined;
  const shown = old ? placeStatus(old, place.group, now) : issue ? null : ps;
  const isMain = place.id === (mainPlace()?.id ?? "");
  let countLine: string;
  if (issue) countLine = `<span class="muted">${esc(issue)}</span>`;
  else if (ps.untilChange != null)
    countLine = `<span class="muted">${esc(inText(ps))}</span> <b class="count-sm state-${ps.state}">${countdownHtml(ps.untilChange)}</b>${ps.changeAt != null ? `<span class="muted change-at">${esc(t("atTime", { time: momentText(ps.changeAt) }))}</span>` : ""}`;
  else countLine = `<span class="muted">${esc(t("noChangesToday"))}</span>`;
  const bar = shown?.hasToday ? renderBar(shown.today, { nowMinutes: now.minutes, labels: isMain, durations: isMain, compact: !isMain }) : "";
  const tomorrow =
    settings.showTomorrow && shown?.tomorrow
      ? `<div class="tomorrow"><span class="muted small">${esc(t("tomorrow"))}</span>${renderBar(shown.tomorrow, { compact: true })}</div>`
      : "";
  const spoken = spokenStatus(place, ps, issue);
  if (isMain) return bar || tomorrow ? `<div class="place${old ? " dimmed" : ""}">${bar}${tomorrow}</div>` : "";
  return `<div class="place">
    <div class="place-head" title="${esc(spoken)}" role="group" aria-label="${esc(spoken)}">
      <span class="dot state-${issue ? "none" : ps.state}" aria-hidden="true"></span>
      <span class="place-label">${esc(place.label)}</span>
      <span class="place-count">${countLine}</span>
    </div>
    ${old ? `<div class="dimmed">${bar}${tomorrow}</div>` : bar + tomorrow}
  </div>`;
}

function renderCard(): string {
  const places = settings.places;
  const main = mainPlace();
  return `<div class="widget card">
    ${main ? lamp(main) : ""}
    ${emergencyBanner(places)}
    ${data.demo ? `<div class="demo-note">${esc(t("demoLong"))}</div>` : ""}
    ${places.length ? places.map(renderCardPlace).join("") : emptyState()}
    ${updateVersion ? `<button class="update-link" data-action="update">${esc(t("updateAvailable", { v: updateVersion }))}</button>` : ""}
    <div class="card-foot muted small">${statusFooter()}, ${esc(t("unofficial").toLowerCase())}</div>
  </div>`;
}

function renderRingView(): string {
  const place = mainPlace();
  if (!place) return `<div class="widget ring-view">${emptyState()}</div>`;
  const now = kyivNow();
  const issue = placeIssue(place);
  const ps = placeStatus(data.regions[place.regionId], place.group, now);
  const spoken = spokenStatus(place, ps, issue);
  // In an emergency the clock keeps the hours from before it, dimmed; its face is never lit.
  const old = issue ? beforeOf(place) : undefined;
  const shown = old ? { ...placeStatus(old, place.group, now), state: "maybe" as const } : issue ? null : ps;
  const next = !shown ? [] : dialParts(shown, now.minutes).filter((p) => !p.current).slice(0, 2);
  const lines = next.map((p) => {
    const at = t("atTime", { time: momentText(p.from) });
    const what = p.state === "on" ? t("clockOn") : p.state === "off" ? t("clockOff") : t("clockMaybe");
    return `<div>${esc(`${what} ${at}, ${p.length != null ? t("clockFor", { len: durationText(p.length) }) : t("clockAtLeast")}`)}</div>`;
  });
  const head = issue ?? `${stateLabel(ps.state)}${ps.untilChange != null ? `, ${t("clockLeft", { len: durationText(ps.untilChange) })}` : ""}`;
  return `<div class="widget ring-view${lit(ps, issue)}" role="group" aria-label="${esc(spoken)}" title="${esc(spoken)}">
    <div class="ring-actions">${refreshButton()}${settingsButton()}</div>
    <div class="ring-head"><span class="place-label">${esc(place.label)}</span></div>
    ${old ? `<div class="dimmed">` : ""}${renderClock(shown, now.minutes, (m) => t("hours", { n: (m / 60).toLocaleString(getLang(), { maximumFractionDigits: 1 }) }))}${old ? "</div>" : ""}
    <div class="ring-foot"><b>${esc(head)}</b>${old ? `<div>${esc(t("scheduleBefore"))}</div><div class="dimmed">${lines.join("")}</div>` : lines.join("") || (issue ? "" : `<div>${esc(t("noChangesToday"))}</div>`)}</div>
    ${compactAlerts(place)}
  </div>`;
}

/** "4 год", "1 год 30 хв", "45 хв": a length without a dangling "0 хв". */
function lengthText(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return t("durationM", { m });
  return m ? t("durationHm", { h, m }) : t("hours", { n: h });
}

function detailRows(day: DayDetails): string {
  if (!day.rows.length) return `<div class="d-none muted">${esc(t("detNoOutages"))}</div>`;
  const tag = (time: string, state: string) =>
    time === "now" ? t("now") : time === "next" ? t("detNext") : time === "past" ? t("detPast") : state === "maybe" ? t("detMaybe") : "";
  return `<ul class="d-rows">${day.rows
    .map(
      (r) => `<li class="d-row d-${r.time} d-${r.state}">
        <span class="d-dot" aria-hidden="true"></span>
        <span class="d-time">${formatHm(r.start)}–${r.end >= 1440 ? "24:00" : formatHm(r.end)}</span>
        <span class="d-len">${esc(lengthText(r.end - r.start))}</span>
        <span class="d-tag">${esc(tag(r.time, r.state))}</span>
      </li>`,
    )
    .join("")}</ul>`;
}

function detailDay(label: string, day: DayDetails | null, now: number | null, segmentsOf: () => ReturnType<typeof placeStatus>["today"] | null): string {
  if (!day) return `<section class="d-day"><h3>${esc(label)}</h3><div class="d-none muted">${esc(t("detNotPublished"))}</div></section>`;
  const segs = segmentsOf();
  const summary = [
    t("detSummary", { off: lengthText(day.offMinutes + day.maybeMinutes), on: lengthText(day.onMinutes) }),
    day.longestOn ? t("detLongestOn", { len: lengthText(day.longestOn.end - day.longestOn.start) }) : "",
  ].filter(Boolean);
  return `<section class="d-day">
    <h3>${esc(label)}</h3>
    ${segs ? renderBar(segs, { nowMinutes: now, labels: true, compact: now == null }) : ""}
    <div class="d-summary muted small">${esc(summary.join(", "))}</div>
    ${detailRows(day)}
  </section>`;
}

function detailSources(regionId: string): string {
  const info = sourceSummary(data.regions[regionId]);
  if (!info) return "";
  const names: Record<string, StringKey> = { same: "detSame", different: "detDifferent", older: "detOlder", failed: "detFailed" };
  const main = t("detMain", { host: info.host || "—", time: info.updatedAt ?? "—" });
  const chips = info.checks.map((c) => `<li class="chip chip-${c.result}"><b>${esc(c.name)}</b> ${esc(t(names[c.result] ?? "detFailed"))}</li>`).join("");
  const verdict = info.checks.length ? t("detChecks", { n: info.agree, total: info.checks.length }) : t("detNoChecks");
  return `<section class="d-sources"><h3>${esc(t("detSources"))}</h3>
    <div class="small">${esc(main)}</div>
    <div class="small muted">${esc(verdict)}</div>
    ${chips ? `<ul class="chips">${chips}</ul>` : ""}
  </section>`;
}

function renderDetails(): string {
  const place = mainPlace();
  if (!place) return `<div class="widget details">${emptyState()}</div>`;
  const now = kyivNow();
  const issue = placeIssue(place);
  const region = data.regions[place.regionId];
  const old = issue ? beforeOf(place) : undefined;
  const shown = old ?? region;
  const hidden = issue && !old;
  const ps = placeStatus(shown, place.group, now);
  const today = hidden ? null : dayDetails(shown, place.group, now.date, now.minutes);
  const tomorrow = hidden ? null : dayDetails(shown, place.group, now.tomorrow, null);
  return `<div class="widget details">
    ${lamp(place)}
    ${emergencyBanner([place])}
    ${data.demo ? `<div class="demo-note">${esc(t("demoLong"))}</div>` : ""}
    ${region?.notice ? `<div class="d-notice">ℹ ${esc(region.notice)}</div>` : ""}
    ${old ? `<div class="dimmed">` : ""}
    ${hidden ? "" : detailDay(t("today"), today, now.minutes, () => ps.today)}
    ${hidden || !settings.showTomorrow ? "" : detailDay(t("tomorrow"), tomorrow, null, () => ps.tomorrow)}
    ${old ? "</div>" : ""}
    ${hidden ? "" : detailSources(place.regionId)}
    ${updateVersion ? `<button class="update-link" data-action="update">${esc(t("updateAvailable", { v: updateVersion }))}</button>` : ""}
    <div class="card-foot muted small">${statusFooter()}, ${esc(t("unofficial").toLowerCase())}</div>
  </div>`;
}

/** «Мінімал»: the smallest view, a dot and the countdown; the full sentence is in the tooltip. */
function renderMini(): string {
  const place = mainPlace();
  if (!place) return `<div class="widget mini">${emptyState()}</div>`;
  const now = kyivNow();
  const issue = placeIssue(place);
  const ps = placeStatus(data.regions[place.regionId], place.group, now);
  const tip = spokenStatus(place, ps, issue);
  const body = issue ? `<span class="mini-text">${esc(issue)}</span>` : ps.untilChange != null ? `<b class="count state-${ps.state}">${countdownHtml(ps.untilChange)}</b>` : `<span class="mini-text">${esc(stateLabel(ps.state))}</span>`;
  return `<div class="widget mini${lit(ps, issue)}" role="group" aria-label="${esc(tip)}" title="${esc(tip)}">
    ${markOf(ps, issue, now.minutes, 24)}${body}
  </div>`;
}

interface AgendaItem { start: number; end: number; state: PlaceStatus["state"]; current: boolean }

/** Today from now on and tomorrow as one list; a state that runs over midnight stays one stretch. */
function agendaItems(ps: PlaceStatus, now: number): AgendaItem[] {
  const raw: AgendaItem[] = [];
  for (const s of ps.today) {
    if (s.end <= now) continue;
    const current = s.start <= now;
    raw.push({ start: current ? now : s.start, end: s.end, state: s.state, current });
  }
  for (const s of ps.tomorrow ?? []) raw.push({ start: s.start + 1440, end: s.end + 1440, state: s.state, current: false });
  const out: AgendaItem[] = [];
  for (const i of raw) {
    const last = out[out.length - 1];
    if (last && last.state === i.state && last.end === i.start) last.end = i.end;
    else out.push({ ...i });
  }
  return out;
}

/** «Що далі»: the status, then every change still ahead today and tomorrow as a timeline. */
function renderAgenda(): string {
  const place = mainPlace();
  if (!place) return `<div class="widget agenda">${emptyState()}</div>`;
  const now = kyivNow();
  const issue = placeIssue(place);
  const old = issue ? beforeOf(place) : undefined;
  const hidden = issue && !old;
  const ps = placeStatus(old ?? data.regions[place.regionId], place.group, now);
  const hm = (m: number) => (m % 1440 === 0 && m > 0 ? "24:00" : formatHm(m % 1440));
  let rows = "";
  if (!hidden) {
    const items = agendaItems(ps, now.minutes);
    let tomorrowShown = false;
    rows = items
      .map((it) => {
        const head = it.start >= 1440 && !tomorrowShown ? ((tomorrowShown = true), `<li class="ag-day">${esc(t("tomorrow"))}</li>`) : "";
        const over = it.start < 1440 && it.end > 1440 ? `${t("tomorrow").toLowerCase()} ` : "";
        const until = t("untilTime", { time: over + hm(it.end) });
        const len = it.current ? "" : ` · ${durationText(it.end - it.start)}`;
        return `${head}<li class="ag-row">
          <span class="ag-time${it.current ? " now" : ""}">${it.current ? esc(t("now")) : hm(it.start)}</span>
          <i class="ag-line ag-${it.state}" aria-hidden="true"></i>
          <span class="ag-text"><b class="state-${it.state}">${esc(stateLabel(it.state))}</b><span class="muted">${esc(until + len)}</span></span>
        </li>`;
      })
      .join("");
    if (!items.length) rows = `<li class="muted small">${esc(t("agendaNone"))}</li>`;
    if (!ps.tomorrow) rows += `<li class="muted small ag-note">${esc(t("agendaNotPublished"))}</li>`;
  }
  return `<div class="widget card agenda">
    ${lamp(place)}
    ${emergencyBanner([place])}
    ${hidden ? "" : `<div class="${old ? "dimmed" : ""}"><div class="ag-title muted small">${esc(t("agendaTitle"))}</div><ul class="ag">${rows}</ul></div>`}
    <div class="card-foot muted small">${statusFooter()}, ${esc(t("unofficial").toLowerCase())}</div>
  </div>`;
}

const renderers: Record<WidgetView, () => string> = { strip: renderStrip, card: renderCard, ring: renderRingView, details: renderDetails, mini: renderMini, agenda: renderAgenda };

let lastSize = "";
let lastHtml = "";
async function fitWindow() {
  const el = root.firstElementChild as HTMLElement | null;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const w = Math.ceil(rect.width + MARGIN * 2);
  const h = Math.ceil(rect.height + MARGIN * 2);
  const key = `${w}x${h}`;
  if (key === lastSize) return;
  lastSize = key;
  await win.setSize(new LogicalSize(w, h));
}

function render() {
  if (!settings || !data) return;
  document.body.dataset.view = settings.view;
  document.body.classList.toggle("locked", settings.lockPosition);
  const html = renderers[settings.view]();
  // Skip identical frames so hover, focus and tooltips survive the minute tick.
  if (html === lastHtml) return;
  lastHtml = html;
  const focused = (document.activeElement as HTMLElement | null)?.dataset.action;
  root.innerHTML = html;
  if (focused) root.querySelector<HTMLElement>(`[data-action="${focused}"]`)?.focus();
  void fitWindow();
}

async function syncTray() {
  const sig = JSON.stringify([settings.lang, settings.view, settings.windowMode, settings.trayIcon]);
  if (sig === lastTraySig) return;
  lastTraySig = sig;
  try {
    await invoke("update_tray", { labels: trayLabels(), view: settings.view, mode: settings.windowMode, visible: settings.trayIcon });
  } catch (e) {
    console.error(e);
  }
}

async function applyWindowMode(mode: WindowMode) {
  if (mode === "top") {
    await win.setAlwaysOnBottom(false);
    await win.setAlwaysOnTop(true);
  } else {
    await win.setAlwaysOnTop(false);
    await win.setAlwaysOnBottom(true);
  }
}

async function doRefresh() {
  if (refreshing) return;
  refreshing = true;
  lastAttempt = Date.now();
  render();
  try {
    data = await refresh(data, regionIds());
    await emit("data-updated", data);
    await checkAfterRefresh(settings, data);
  } finally {
    refreshing = false;
    render();
  }
}

/**
 * Auto-refresh is checked on every tick instead of a fixed interval, so it
 * catches up right after the PC wakes from sleep. While offline it retries
 * every 2 minutes to recover quickly.
 */
function refreshDue(): boolean {
  if (settings.refreshMinutes <= 0) return false;
  const every = data.offline ? Math.min(2, settings.refreshMinutes) : settings.refreshMinutes;
  return Date.now() - lastAttempt >= every * 60_000;
}

async function applySettings(next: Settings, initial = false) {
  const prev = settings;
  settings = next;
  setLang(settings.lang);
  applyTheme(settings);
  if (initial || prev.windowMode !== settings.windowMode) await applyWindowMode(settings.windowMode);
  const newRegions = settings.places.filter((p) => !data.regions[p.regionId]).map((p) => p.regionId);
  if (newRegions.length) {
    if (data.demo) data = ensureDemoRegions(data, newRegions);
    else if (!initial) void doRefresh();
  }
  await syncTray();
  lastSize = "";
  render();
}

async function savePatch(patch: Partial<Settings>) {
  await saveSettings({ ...settings, ...patch });
}

let ctxMenu: Menu | null = null;

/** Right-click menu: the everyday actions without opening the tray. */
async function showContextMenu() {
  const check = (id: string, key: StringKey, checked: boolean, action: () => void) =>
    CheckMenuItem.new({ id, text: t(key), checked, action });
  const views: Array<[WidgetView, StringKey]> = [
    ["strip", "viewStrip"],
    ["card", "viewCard"],
    ["ring", "viewRing"],
    ["details", "viewDetails"],
    ["agenda", "viewAgenda"],
    ["mini", "viewMini"],
  ];
  const modes: Array<[WindowMode, StringKey]> = [
    ["top", "placementTop"],
    ["desktop", "placementDesktop"],
  ];
  const menu = await Menu.new({
    items: [
      await MenuItem.new({ id: "refresh", text: t("refreshNow"), action: () => void doRefresh() }),
      await PredefinedMenuItem.new({ item: "Separator" }),
      await Submenu.new({
        text: t("trayView"),
        items: await Promise.all(views.map(([v, k]) => check(`view-${v}`, k, settings.view === v, () => void savePatch({ view: v })))),
      }),
      await Submenu.new({
        text: t("trayMode"),
        items: await Promise.all(modes.map(([m, k]) => check(`mode-${m}`, k, settings.windowMode === m, () => void savePatch({ windowMode: m })))),
      }),
      await check("lock", "lockPosition", settings.lockPosition, () => void savePatch({ lockPosition: !settings.lockPosition })),
      await PredefinedMenuItem.new({ item: "Separator" }),
      await MenuItem.new({ id: "map", text: t("trayMap"), action: () => void invoke("open_settings", { section: "map" }) }),
      await MenuItem.new({ id: "settings", text: t("traySettings"), action: () => void invoke("open_settings") }),
      await MenuItem.new({ id: "hide", text: t("hideWidget"), action: () => void win.hide() }),
    ],
  });
  const previous = ctxMenu;
  ctxMenu = menu;
  void previous?.close().catch(() => undefined);
  await menu.popup();
}

async function restorePosition() {
  const pos = settings.position;
  if (!pos) return;
  try {
    const monitors = await availableMonitors();
    const visible = monitors.some((m) => {
      const { x, y } = m.position;
      const { width, height } = m.size;
      return pos.x >= x - 50 && pos.x < x + width - 50 && pos.y >= y - 10 && pos.y < y + height - 50;
    });
    if (visible) await win.setPosition(new PhysicalPosition(pos.x, pos.y));
  } catch (e) {
    console.warn(e);
  }
}

function wireInput() {
  root.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!btn) return;
    e.stopPropagation();
    if (btn.dataset.action === "refresh") void doRefresh();
    if (btn.dataset.action === "settings") void invoke("open_settings");
    if (btn.dataset.action === "update") void invoke("open_settings", { section: "about" });
  });
  root.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || settings.lockPosition) return;
    if ((e.target as HTMLElement).closest("button, a, select, input")) return;
    void win.startDragging();
  });
  window.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    showContextMenu().catch((err) => {
      console.warn("context menu failed", err);
      void invoke("open_settings");
    });
  });
  let moveTimer: number | undefined;
  void win.onMoved(({ payload }) => {
    clearTimeout(moveTimer);
    moveTimer = window.setTimeout(() => {
      if (settings.position?.x === payload.x && settings.position?.y === payload.y) return;
      void savePatch({ position: { x: payload.x, y: payload.y } });
    }, 600);
  });
}

async function onTrayAction(id: string) {
  if (id === "refresh") return doRefresh();
  if (id.startsWith("view-")) return savePatch({ view: id.slice(5) as WidgetView });
  if (id.startsWith("mode-")) return savePatch({ windowMode: id.slice(5) as WindowMode });
}

let lastDate = kyivNow().date;
function tick() {
  const today = kyivNow().date;
  if (today !== lastDate) {
    lastDate = today;
    if (data.demo) data = ensureDemoRegions(data, regionIds());
  }
  if (refreshDue()) void doRefresh();
  render();
  void checkUpcoming(settings, data);
}

/** Ticks right after each full minute, when every countdown changes. */
function scheduleTick() {
  const delay = 60_000 - (Date.now() % 60_000) + 250;
  window.setTimeout(() => {
    tick();
    scheduleTick();
  }, delay);
}

function logError(where: string, e: unknown) {
  console.error(where, e);
  void writeJson("last-error.json", { where, at: new Date().toISOString(), error: String((e as Error)?.stack ?? e) });
}

async function checkUpdates() {
  try {
    const u = await findUpdate();
    updateVersion = u?.version ?? null;
    render();
    // Not while the settings window is open: the update restarts the program under the user's hands.
    if (u && settings.autoUpdate) {
      const open = await (await WebviewWindow.getByLabel("settings"))?.isVisible();
      if (!open) await installAndRestart(u);
    }
  } catch (e) {
    console.warn("update check failed", e);
  }
}

async function main() {
  const firstRun = (await readJson("settings.json")) === null;
  settings = await loadSettings();
  data = await loadCachedState();
  if (data.demo) data = ensureDemoRegions(data, regionIds());
  try {
    await applySettings(settings, true);
    await restorePosition();
  } catch (e) {
    logError("startup", e);
  }
  wireInput();
  await win.show();
  // First launch: go straight to adding a place instead of an empty widget.
  if (firstRun && !settings.places.length) void invoke("open_settings", { section: "places" });

  await onSettingsChanged((s) => void applySettings(s));
  await listen<string>("tray-action", (e) => void onTrayAction(e.payload));
  await listen("refresh-request", () => void doRefresh());
  await listen("data-request", () => void emit("data-updated", data));
  onSystemThemeChange(() => {
    applyTheme(settings);
    render();
  });
  scheduleTick();
  window.addEventListener("online", () => void doRefresh());
  new ResizeObserver(() => void fitWindow()).observe(root);
  void doRefresh();
  window.setTimeout(checkUpdates, 30_000);
  window.setInterval(checkUpdates, 12 * 3600_000);
}

window.addEventListener("error", (e) => logError("window", e.error ?? e.message));
window.addEventListener("unhandledrejection", (e) => logError("promise", e.reason));
void main().catch((e) => logError("main", e));
