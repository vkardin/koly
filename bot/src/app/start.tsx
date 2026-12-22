import { useEffect, useRef, useState } from "preact/hooks";
import { langOf } from "../shared/i18n";
import type { HomeView, Lang } from "../shared/types";
import { HOME_VIEWS } from "../shared/types";
import { Card, Chips, Countdown, DayBar, Icon, Legend, Logo, StatusLabel } from "./bits";
import { AddressPicker, HowToFindGroup, NoRegions, sortedRegions } from "./places";
import { askToWrite, change, savePlace, state, t, useStore } from "./store";
import { pushBack, tg, tick } from "./tg";

export const LANGS: Array<[Lang, string]> = [["uk", "Українська"], ["en", "English"], ["ru", "Русский"]];

export function Onboarding({ dark }: { dark: boolean }) {
  const s = useStore();
  const [step, setStep] = useState(0);
  const [region, setRegion] = useState<string | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const steps = tg ? 5 : 4;
  const entry = s.index?.regions.find((r) => r.id === region);
  const can = step === 1 ? !!entry : step === 2 ? !!entry && !!group && entry.groups.includes(group) : true;
  useEffect(() => (step ? pushBack(() => setStep(step - 1)) : undefined), [step]);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.scrollTo(0, 0); }, [step]);
  const finish = () => {
    if (!state.prefs.places.length) savePlace(null, address ?? t("default_place_label"), region!, group!);
    change({ onboarded: true });
  };
  return (
    <div class="setup">
      <div class="steps" role="img" aria-label={t("onb_step", step + 1, steps)}>{Array.from({ length: steps }, (_, i) => <i class={i <= step ? "on" : ""} />)}</div>
      <div class="scroll page" ref={top}>
        {step === 0 && <div class="hello"><Logo size={64} /><h1>{t("app_name")}</h1><p>{t("onb_welcome_body")}</p>
          <p class="card-title">{t("onb_change_language")}</p><Chips label={t("language")} options={LANGS} value={s.prefs.lang} set={(lang) => change({ lang: langOf(lang) })} />
          <p class="small muted note">{t("onb_note")}</p></div>}
        {step === 1 && <><h1 class="big">{t("onb_region_title")}</h1>{s.index ? <div class="radios" role="radiogroup" aria-label={t("onb_region_title")}>
          {sortedRegions(s.index.regions, s.prefs.lang).map((r) => <button type="button" role="radio" aria-checked={r.id === region} onClick={() => { tick(); if (r.id !== region) { setGroup(null); setAddress(null); } setRegion(r.id); }}><i />{r.name[s.prefs.lang] || r.name.uk}{r.status === "no_schedules" && <span class="tag">{t("region_no_schedules_badge")}</span>}</button>)}</div> : <NoRegions />}</>}
        {step === 2 && entry && <><h1 class="big">{t("onb_group_title")}</h1><p class="muted">{entry.name[s.prefs.lang]}</p><p class="muted">{t("onb_group_hint")}</p>
          <button type="button" class="btn wide" onClick={() => setPicking(true)}><Icon name="map" size={20} />{t("find_by_address")}</button>
          {address && group && <p class="picked"><Icon name="check" size={18} />{t("picked_from_map", address, group)}</p>}
          <Chips wrap label={t("group")} options={entry.groups.map((g) => [g, g])} value={group} set={(g) => { setGroup(g); setAddress(null); }} /><HowToFindGroup region={entry.id} /></>}
        {step === 3 && <><h1 class="big">{t("onb_view_title")}</h1><p class="muted">{t("change_anytime")}</p><ViewPicker value={s.prefs.homeView} set={(homeView) => change({ homeView })} wrap /></>}
        {step === 4 && <><h1 class="big">{t("onb_notify_title")}</h1><p>{t("onb_notify_body")}</p><AlertSample />
          {s.canWrite ? <p class="picked"><Icon name="check" size={18} />{t("onb_notify_granted")}</p> : <button type="button" class="btn wide" onClick={() => void askToWrite()}><Icon name="bell" size={20} />{t("onb_notify_allow")}</button>}</>}
      </div>
      <footer class="row between">{step > 0 ? <button type="button" class="text-btn" onClick={() => setStep(step - 1)}>{t("back")}</button> : <span />}
        <button type="button" class="btn" disabled={!can} onClick={() => { tick(); if (step < steps - 1) setStep(step + 1); else finish(); }}>{t(step < steps - 1 ? "next" : "guide_start")}</button></footer>
      {picking && <AddressPicker region={region} dark={dark} close={() => setPicking(false)} pick={(r, g, a) => { setRegion(r); setGroup(g); setAddress(a); setPicking(false); }} />}
    </div>
  );
}

const VIEW_NAME = { card: "view_a", ring: "view_b", list: "view_c", details: "view_d", agenda: "view_e" } as const;
export function ViewPicker({ value, set, wrap }: { value: HomeView; set: (v: HomeView) => void; wrap?: boolean }) {
  return <div class={`views ${wrap ? "wrap" : ""}`} role="radiogroup" aria-label={t("home_view")}>{HOME_VIEWS.map((v) =>
    <button type="button" role="radio" aria-checked={v === value} onClick={() => { tick(); set(v); }}><Mini v={v} /><b>{t(VIEW_NAME[v])}</b>{v === "card" && <small>{t("recommended")}</small>}</button>)}</div>;
}
function Mini({ v }: { v: HomeView }) {
  const r = (x: number, y: number, w: number, h: number, c: string) => <rect x={x} y={y} width={w} height={h} rx="2.5" fill={`var(--${c})`} />;
  const bar = (y: number, a: number) => <>{r(0, y, 56 * a, 6, "on")}{r(56 * a, y, 56 * (1 - a), 6, "off")}</>;
  return <svg viewBox="0 0 56 64" width="56" height="64" aria-hidden="true">
    {v === "card" && <>{r(0, 0, 56, 27, "on")}{r(6, 14, 28, 7, "ink")}{bar(36, 0.6)}{bar(49, 0.35)}</>}
    {v === "ring" && <><circle cx="28" cy="30" r="22" fill="none" stroke="var(--off)" stroke-width="7" /><circle cx="28" cy="30" r="22" fill="none" stroke="var(--on)" stroke-width="7" stroke-dasharray="94 200" transform="rotate(-90 28 30)" />{r(19, 27, 18, 6, "muted")}</>}
    {v === "list" && [0, 22, 44].map((y, i) => <>{r(0, y, 56, 17, "track")}<circle cx="7" cy={y + 6} r="3" fill={`var(--${i === 1 ? "off" : "on"})`} />{r(4, y + 11, 30, 3, "on")}{r(34, y + 11, 16, 3, "off")}</>)}
    {v === "details" && <>{bar(2, 0.5)}{[16, 26, 36].map((y) => <><circle cx="4" cy={y + 2.5} r="3" fill="var(--off)" />{r(11, y, 26, 5, "muted")}{r(44, y, 12, 5, "track")}</>)}{r(0, 50, 34, 5, "on")}</>}
    {v === "agenda" && [0, 17, 34, 51].map((y, i) => <>{r(0, y + 3, 13, 5, "track")}{r(18, y, 4, 13, i % 2 ? "off" : "on")}{r(28, y + 1, 26, 5, "muted")}{r(28, y + 8, 17, 3, "track")}</>)}
  </svg>;
}

// ---- the short guide: working pieces of the real interface with typical numbers ----

const DAY = ([[0, 360, "on"], [360, 540, "off"], [540, 900, "on"], [900, 990, "maybe"], [990, 1080, "on"], [1080, 1320, "off"], [1320, 1440, "on"]] as const).map(([start, end, state]) => ({ start, end, state }));
const AlertSample = () => <Card class="alert"><span class="bell"><Icon name="bell" size={20} /></span><div><b>{t("n_off_title", t("default_place_label"), 15)}</b><p class="muted">{t("n_off_body", "18:00", "22:00")}</p></div></Card>;
const HOUSES = [[6, 10, 1], [24, 12, 1], [40, 8, 0], [66, 10, 1], [82, 14, 0], [6, 62, 0], [24, 64, 1], [40, 60, 1], [66, 62, 0], [82, 60, 1]];

export function Guide({ close }: { close: () => void }) {
  const [i, setI] = useState(0), box = useRef<HTMLDivElement>(null);
  useEffect(() => pushBack(close), []);
  const go = (n: number) => box.current?.scrollTo({ left: n * box.current.clientWidth, behavior: "smooth" });
  const pages = [
    <section class="card lamp lit"><p class="small muted">{t("widget_preview_place")}</p><StatusLabel s="on" /><p class="muted cap">{t("cd_until_off")}</p><Countdown minutes={134} /><p class="change">{t("widget_preview_change")}</p></section>,
    <Card title={t("today")}><DayBar segments={DAY} now={850} /><Legend days={[DAY]} /></Card>,
    <div><div class="chips"><span class="chip" aria-checked="true">{t("default_place_label")}</span><span class="chip">{t("guide_sample_work")}</span></div>
      <svg class="houses" viewBox="0 0 320 130" aria-hidden="true"><rect width="320" height="130" rx="18" fill="var(--card)" />{HOUSES.map(([x, y, on], n) => <rect x={x * 3.2} y={y * 1.3} width="38" height="35" rx="4" fill={`var(--${on ? "on" : "off"})`} stroke={n === 7 ? "var(--text)" : "none"} stroke-width="3" />)}</svg></div>,
    <AlertSample />,
  ];
  const last = i === pages.length - 1;
  const title = (n: number) => t(`guide_${n + 1}_title` as "guide_1_title"), body = (n: number) => t(`guide_${n + 1}_body` as "guide_1_body");
  return (
    <div class="layer guide" role="dialog" aria-modal="true" aria-label={t("guide_title")}>
      <header class="bar-top"><h1>{t("guide_title")}</h1>{!last && <button type="button" class="text-btn" onClick={close}>{t("guide_skip")}</button>}</header>
      <div class="pager" ref={box} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {pages.map((p, n) => <section aria-hidden={n !== i}><div class="sample">{p}</div><h2 class="big">{title(n)}</h2><p class="muted">{body(n)}</p></section>)}</div>
      <footer class="row between"><div class="pips" role="img" aria-label={t("guide_step", i + 1, pages.length)}>{pages.map((_, n) => <i class={n === i ? "on" : ""} />)}</div>
        <button type="button" class="btn" onClick={() => { tick(); if (last) close(); else go(i + 1); }}>{t(last ? "guide_start" : "next")}</button></footer>
    </div>
  );
}
