import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { beforeIsYesterdays, DAY_MINUTES, dialParts, filamentShare, formatHm, type Segment } from "../../../desktop/src/core/schedule";
import { plural } from "../shared/i18n";
import { changeLine, duration, endHm, hours, offMinutes, stateLabel, untilCaption } from "../shared/text";
import { MAX_PLACES } from "../shared/types";
import { Card, Clock, Countdown, DayBar, Dot, Filament, Fold, Icon, Legend, StatusLabel, Wordmark } from "./bits";
import { mainPlace, refresh, set, t, useStore, viewOf, type PlaceView, type State } from "./store";
import { tick } from "./tg";

export function Home({ add }: { add: () => void }) {
  const s = useStore();
  const views = s.prefs.places.map((p) => viewOf(p, s));
  const id = s.selected ?? mainPlace(s.prefs)?.id;
  const cur = views.find((v) => v.place.id === id) ?? views[0];
  const list = s.prefs.homeView === "list";
  const alarm = (list ? views : cur ? [cur] : []).find((v) => v.emergency);
  return (
    <main class="page">
      <header class="top"><Wordmark />
        <button type="button" class={`icon-btn ${s.refreshing ? "spin" : ""}`} aria-label={t("refresh")} disabled={s.refreshing} onClick={() => { tick(); void refresh(true); }}><Icon name="refresh" /></button>
      </header>
      {!cur ? <div class="empty"><p>{t("no_places")}</p><button type="button" class="btn" onClick={add}>{t("add_place")}</button></div> : <>
        {alarm && <div class="alarm" role="status"><Icon name="warning" /><div><b>{t("emergency_title")} · {alarm.regionName}</b><p>{alarm.region?.emergency.note?.trim() || t("emergency_body")}</p></div></div>}
        {!list && <PlaceChips views={views} cur={cur} add={add} />}
        {s.prefs.homeView === "card" && <CardView v={cur} s={s} />}
        {s.prefs.homeView === "ring" && <RingView v={cur} s={s} />}
        {list && <ListView views={views} s={s} />}
        {s.prefs.homeView === "details" && <DetailsView v={cur} s={s} />}
        {s.prefs.homeView === "agenda" && <AgendaView v={cur} s={s} />}
        <Freshness s={s} stale={cur.stale} />
        {!list && agreeing(cur).length > 0 && <Fold title={t("sources_title")}><p class="small">{t("sources_agree", agreeing(cur).join(", "))}</p></Fold>}
      </>}
    </main>
  );
}

function PlaceChips({ views, cur, add }: { views: PlaceView[]; cur: PlaceView; add: () => void }) {
  return (
    <div class="chips places" role="radiogroup" aria-label={t("choose_place")}>
      {views.map((v) => <button type="button" role="radio" class="chip" aria-checked={v === cur} onClick={() => { tick(); set({ selected: v.place.id }); }}>{v.place.label}</button>)}
      {views.length < MAX_PLACES && <button type="button" class="chip" onClick={add}><Icon name="add" size={18} />{t("add")}</button>}
    </div>
  );
}

const agreeing = (v: PlaceView) => [...new Set((v.region?.checks ?? []).filter((c) => c.result === "same").map((c) => c.name))];
const kyivHm = (iso?: string | null) => {
  const at = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(at) ? new Intl.DateTimeFormat("uk", { timeZone: "Europe/Kyiv", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at) : null;
};

/** Another source showing other hours matters; agreement is folded away below. */
function Disagreement({ v, date }: { v: PlaceView; date: string }) {
  const mine = JSON.stringify(v.region?.days.find((d) => d.date === date)?.groups[v.place.group] ?? null);
  return <>{(v.region?.checks ?? []).filter((c) => c.result === "different").map((c) => {
    const theirs = c.days?.find((d) => d.date === date)?.groups[v.place.group];
    if (!theirs || JSON.stringify(theirs) === mine) return null;
    const list = theirs.length ? theirs.map((i) => `${i.from}–${i.to}${i.type === "maybe" ? "?" : ""}`).join(", ") : t("source_no_outages");
    const at = kyivHm(c.updatedAt);
    return <p class="small warn">{at ? t("source_differs", c.name, at, list) : t("source_differs_no_time", c.name, list)}</p>;
  })}</>;
}

function OperatorNotes({ v, date }: { v: PlaceView; date: string }) {
  const [open, setOpen] = useState(false);
  const possible = v.region?.possible?.find((d) => d.date === date)?.groups[v.place.group] ?? [];
  const notice = v.region?.notice?.trim();
  return <>
    {possible.length > 0 && v.status.today.every((x) => x.state === "on") && <p class="small muted">{t("possible_outages", possible.map((i) => `${i.from}–${i.to}`).join(", "))}</p>}
    {notice && <button type="button" class={`notice ${open ? "open" : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}><b>{t("operator_notice")}</b><span>{notice}</span></button>}
  </>;
}

const dim = (v: PlaceView) => v.dimmed ? "dimmed" : "";

const problem = (v: PlaceView) => v.groupGone ? t("group_gone_short") : v.noSchedules && v.emergency ? t("emergency_title") : v.noSchedules ? t("no_schedules") : !v.region ? t("region_unavailable") : t("no_data_today");

/** The status card is a lamp: lit while there is power, so the answer is seen before it is read. */
export function StatusCard({ v, s }: { v: PlaceView; s: State }) {
  const lang = s.prefs.lang, st = v.status, date = s.now.date;
  let body: ComponentChildren;
  if (v.groupGone) body = <><h2 class="big">{t("group_gone", v.place.group)}</h2><p class="muted">{t("group_gone_hint")}</p></>;
  else if (v.noSchedules && v.emergency) body = <><h2 class="big">{t("emergency_title")}</h2><p class="muted">{t(!v.dimmed ? "emergency_body" : beforeIsYesterdays(v.region as never, date) ? "yesterday_below" : "emergency_below")}</p></>;
  else if (v.noSchedules) body = <><StatusLabel s="on" /><h2 class="big">{t("no_schedules")}</h2><p class="muted">{t("no_schedules_hint")}</p></>;
  else if (!v.region && !s.checkedAt && !s.offline) body = <h2 class="big">{t("loading")}</h2>;
  else if (!v.hasData) body = <h2 class="big">{problem(v)}</h2>;
  else body = <>
    {st.untilChange != null && <Countdown minutes={st.untilChange} />}
    <p class="change">{changeLine(lang, st)}</p>
    {v.stale && <p class="small warn">{t("region_stale")}</p>}
    <Disagreement v={v} date={date} />
    <OperatorNotes v={v} date={date} />
  </>;
  return <section class={`card lamp ${v.hasData && st.state === "on" ? "lit" : ""}`}><Filament s={v.hasData ? st.state : "none"} share={v.hasData ? filamentShare(st, s.now.minutes) : 0}>{v.hasData && <><StatusLabel s={st.state} />{st.untilChange != null && <p class="muted cap">{untilCaption(lang, st.nextState)}</p>}</>}</Filament>{body}<p class="small muted where">{v.regionName}, {t("group_value", v.place.group)}</p></section>;
}

function CardView({ v, s }: { v: PlaceView; s: State }) {
  return <>
    <StatusCard v={v} s={s} />
    {v.shown && <div class={dim(v)}>
      <Card title={t("today")}><DayBar segments={v.shown.today} now={s.now.minutes} /><Legend days={[v.shown.today, v.shown.tomorrow]} /></Card>
      <Card title={t("tomorrow")}>{v.shown.tomorrow ? <DayBar segments={v.shown.tomorrow} /> : <p class="muted">{t("tomorrow_not_published")}</p>}</Card>
    </div>}
  </>;
}

function RingView({ v, s }: { v: PlaceView; s: State }) {
  if (!v.shown) return <StatusCard v={v} s={s} />;
  // In an emergency the clock keeps the hours from before it, dimmed; its face is never lit.
  const st = v.dimmed ? { ...v.shown, state: "maybe" as const } : v.shown, lang = s.prefs.lang;
  const ahead = dialParts(st, s.now.minutes).filter((x) => !x.current).slice(0, 2);
  return <>
    {v.dimmed && <StatusCard v={v} s={s} />}
    <div class={dim(v)}>
    <section class={`card lamp dial-card ${st.state === "on" ? "lit" : ""}`}>
      <Clock ps={st} now={s.now.minutes} />
      {!v.dimmed && <div class="dial-line"><StatusLabel s={st.state} />{st.untilChange != null ? <p>{t(st.state === "on" ? "still_on" : st.state === "off" ? "still_off" : "still_maybe", duration(lang, st.untilChange))}</p> : <p>{t("no_changes_today")}</p>}</div>}
    </section>
    {ahead.length > 0 && <div class="tiles">{ahead.map((x) =>
      <Card><b>{t(x.state === "off" ? "clock_off" : x.state === "on" ? "clock_on" : "clock_maybe", endHm(x.from))}</b><p class="muted">{x.length != null ? t("clock_for", duration(lang, x.length)) : t("clock_at_least")}</p></Card>)}</div>}
    <p class="line">{!st.hasTomorrow ? t("tomorrow_not_published") : st.offCountTomorrow === 0 ? t("tomorrow_no_outages") : plural(s.prefs.lang, "tomorrow_outages", st.offCountTomorrow)}</p>
    </div>
  </>;
}

function ListView({ views, s }: { views: PlaceView[]; s: State }) {
  const events = views.flatMap((v) => (v.shown?.today ?? []).slice(1).filter((x) => x.start > s.now.minutes).map((x) => ({ at: x.start, v, state: x.state }))).sort((a, b) => a.at - b.at);
  return <>
    {views.map((v) => {
      const st = v.status;
      const text = !v.hasData ? problem(v) : st.untilChange == null ? stateLabel(s.prefs.lang, st.state)
        : t(st.state === "on" ? "still_on" : st.state === "off" ? "still_off" : "still_maybe", duration(s.prefs.lang, st.untilChange)).replace(/ /g, "\u00a0");
      return (
        <Card class="place-row">
          <div class="row"><Dot s={v.hasData ? st.state : v.noSchedules && !v.emergency ? "on" : "none"} />
            <div class="grow"><b class="cut">{v.place.label}</b><p class="small muted">{v.regionName}, {t("group_value", v.place.group)}</p></div>
            <b class={v.hasData ? `state-${st.state} still` : "muted still"}>{text}</b></div>
          {v.shown && <div class={dim(v)}><DayBar segments={v.shown.today} now={s.now.minutes} plain /></div>}
        </Card>
      );
    })}
    <h2 class="card-title next">{t("next_today")}</h2>
    {!events.length && <p class="muted">{t("nothing_more_today")}</p>}
    <ul class="feed">{events.slice(0, 12).map((e) => <li class={dim(e.v)}><b>{formatHm(e.at)}</b><Dot s={e.state} size={10} /><span class="grow cut">{e.v.place.label}</span><span class="muted small">{t(e.state === "off" ? "event_off" : e.state === "on" ? "event_on" : "event_maybe")}</span></li>)}</ul>
  </>;
}

function DetailsView({ v, s }: { v: PlaceView; s: State }) {
  return <>
    <StatusCard v={v} s={s} />
    {v.shown && <>
      <div class={dim(v)}>
      <DaySection title={t("today")} segments={v.shown.today} now={s.now.minutes} s={s} />
      {v.shown.tomorrow ? <DaySection title={t("tomorrow")} segments={v.shown.tomorrow} now={null} s={s} /> : <Card title={t("tomorrow")}><p class="muted">{t("tomorrow_not_published")}</p></Card>}
      </div>
      <Sources v={v} />
    </>}
  </>;
}

function DaySection({ title, segments, now, s }: { title: string; segments: Segment[]; now: number | null; s: State }) {
  const len = (m: number) => t("d_hours_unit", hours(s.prefs.lang, m));
  const total = (st: Segment["state"]) => segments.filter((x) => x.state === st).reduce((a, x) => a + x.end - x.start, 0);
  const rows = segments.filter((x) => x.state !== "on");
  const next = now == null ? undefined : rows.find((x) => x.start > now);
  const longest = segments.filter((x) => x.state === "on").reduce<Segment | null>((a, x) => (!a || x.end - x.start > a.end - a.start ? x : a), null);
  return (
    <Card title={title}>
      <DayBar segments={segments} now={now} />
      {!rows.length && <p class="state-on">{t("d_none")}</p>}
      <ul class="outages">{rows.map((x) => {
        const when = now == null ? "later" : x.end <= now ? "past" : x.start <= now ? "now" : x === next ? "next" : "later";
        return <li class={when}><Dot s={x.state} size={10} /><b class={`grow state-${x.state}`}>{formatHm(x.start)}–{endHm(x.end)}</b><span class="muted">{len(x.end - x.start)}</span><small>{t(`d_${when}`)}</small></li>;
      })}</ul>
      <p class="totals">{offMinutes(segments) > 0 && <span class="state-off">{t("d_off_total", len(offMinutes(segments)))}</span>}
        {total("maybe") > 0 && <span class="state-maybe">{t("d_maybe_total", len(total("maybe")))}</span>}<span class="state-on">{t("d_on_total", len(total("on")))}</span></p>
      {rows.length > 0 && longest && <p class="small muted">{t("d_longest_on", formatHm(longest.start), endHm(longest.end))}</p>}
    </Card>
  );
}

function Sources({ v }: { v: PlaceView }) {
  let host = "";
  try { host = new URL(v.region!.sourceUrl).hostname.replace(/^www\./, ""); } catch { /* no address */ }
  const checks = v.region?.checks ?? [], at = kyivHm(v.region?.updatedAt);
  if (!host && !checks.length) return null;
  return (
    <Card title={t("d_sources")}>
      {host && <p>{at ? t("d_main_source_time", host, at) : t("d_main_source", host)}</p>}
      {checks.length > 0 && <><p class="small muted">{t("d_agree", checks.filter((c) => c.result === "same").length, checks.length)}</p>
        <ul class="checks">{checks.map((c) => <li><span class="grow">{c.name}</span><span class={c.result === "same" ? "state-on" : "warn"}>{t(`d_${c.result}`)}</span></li>)}</ul></>}
    </Card>
  );
}

/** Every change still ahead, today and tomorrow, as one timeline. */
function AgendaView({ v, s }: { v: PlaceView; s: State }) {
  if (!v.shown) return <StatusCard v={v} s={s} />;
  const now = s.now.minutes, items: Array<Segment & { current: boolean }> = [];
  for (const x of [...v.shown.today, ...(v.shown.tomorrow ?? []).map((q) => ({ ...q, start: q.start + DAY_MINUTES, end: q.end + DAY_MINUTES }))]) {
    if (x.end <= now) continue;
    const last = items[items.length - 1];
    if (last && last.state === x.state && last.end === x.start) last.end = x.end;
    else items.push({ ...x, start: Math.max(x.start, Math.floor(now)), current: x.start <= now });
  }
  const firstTomorrow = items.find((x) => x.start >= DAY_MINUTES);
  return <>
    <StatusCard v={v} s={s} />
    <div class={dim(v)}><Card title={t("two_days_next")}>
      <ul class="agenda">{items.map((x) => <>
        {x === firstTomorrow && <li class="day-name">{t("tomorrow")}</li>}
        <li><time>{x.current ? t("d_now") : formatHm(x.start)}</time><i class={`rail ${x.state}`} />
          <div><b class={`state-${x.state}`}>{stateLabel(s.prefs.lang, x.state)}</b>
            <p class="small muted">{t("until_time", (x.start < DAY_MINUTES && x.end > DAY_MINUTES ? `${t("tomorrow").toLowerCase()} ` : "") + endHm(x.end))}{!x.current && ` · ${duration(s.prefs.lang, x.end - x.start)}`}</p></div></li>
      </>)}</ul>
      {!v.shown.tomorrow && <p class="small muted">{t("tomorrow_not_published")}</p>}
    </Card></div>
  </>;
}

export function ago(at: number | null): string {
  if (at == null) return t("never_updated");
  const min = Math.max(0, Math.floor((Date.now() - at) / 60_000));
  return min < 1 ? t("just_now") : min < 60 ? t("min_ago", min) : min < 2880 ? t("hours_ago", Math.floor(min / 60)) : t("days_ago", Math.floor(min / 1440));
}
function Freshness({ s, stale }: { s: State; stale: boolean }) {
  const parts = [s.checkedAt == null ? t("never_updated") : t("updated_ago", ago(s.checkedAt)), s.offline && t("offline"), stale && t("data_stale"), t("unofficial_app")].filter(Boolean);
  return <p class={`fresh small ${s.offline || stale ? "warn" : "muted"}`}>{parts.join(", ")}</p>;
}
