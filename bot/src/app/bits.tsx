import type { ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import icons from "../shared/icons.gen.json";
import { DAY_MINUTES, countdownParts, formatHm, type Segment, type SegmentState } from "../../../desktop/src/core/schedule";
import { filamentSvg } from "../../../desktop/src/core/render";
import { endHm, hours, stateLabel } from "../shared/text";
import { state, t } from "./store";
import { pushBack, tick } from "./tg";

export function Icon({ name, size = 24 }: { name: keyof typeof icons; size?: number }) {
  return <svg class="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{icons[name].map((d) => <path d={d} fill="currentColor" />)}</svg>;
}

export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <path d="M45.8 12.3A24 24 0 1 0 45.8 51.7" fill="none" stroke="var(--mark)" stroke-width="7" stroke-linecap="round" />
      <path d="M17 32H39" stroke="#ffc24a" stroke-opacity=".35" stroke-width="10" stroke-linecap="round" />
      <path d="M17 32H39" stroke="#ffc24a" stroke-width="6" stroke-linecap="round" />
      <path d="M17 32H39" stroke="#ffe3a3" stroke-width="2" stroke-linecap="round" />
    </svg>
  );
}
export function Wordmark() {
  const name = t("app_name"), i = name.lastIndexOf(name.includes("Є") ? "Є" : "Ye");
  return <h1 class="wordmark"><Logo /><span>{name.slice(0, i)}<b>{name.slice(i)}</b></span></h1>;
}

export const Card = ({ children, class: c = "", title }: { children: ComponentChildren; class?: string; title?: string }) =>
  <section class={`card ${c}`}>{title && <h2 class="card-title">{title}</h2>}{children}</section>;
export const Dot = ({ s, size = 12 }: { s: SegmentState | "none"; size?: number }) => <i class={`dot ${s}`} style={{ width: size, height: size }} />;
/** The letter with its filament; the words given stand in its open side, above and below the wire. */
export const Filament = ({ s, share, children }: { s: SegmentState | "none"; share: number; children?: ComponentChildren }) =>
  <div class="scene"><div class="fil-box" dangerouslySetInnerHTML={{ __html: filamentSvg(s, share) }} />{children}</div>;
export const StatusLabel = ({ s }: { s: SegmentState }) =>
  <p class={`status ${s}`}><Icon name={s === "on" ? "power_on" : s === "off" ? "power_off" : "power_maybe"} size={18} />{stateLabel(state.prefs.lang, s)}</p>;

export function Countdown({ minutes, small }: { minutes: number; small?: boolean }) {
  const { h, m } = countdownParts(minutes);
  return (
    <p class={`count ${small ? "small" : ""}`} role="timer">
      {h > 0 && <span>{h}<small>{t("unit_h")}</small></span>}
      {(m > 0 || h === 0) && <span>{m}<small>{t("unit_m")}</small></span>}
    </p>
  );
}

const describe = (segments: Segment[]) => segments.map((s) =>
  t(s.state === "on" ? "bar_on" : s.state === "off" ? "bar_off" : "bar_maybe", formatHm(s.start), endHm(s.end))).join(", ");
const pct = (m: number) => `${(m / DAY_MINUTES) * 100}%`;

/** Changes closer than two and a half hours share one label, so the hours under the strip never collide. */
function labels(segments: Segment[]): Array<{ at: number; text: string }> {
  const groups: number[][] = [];
  for (const { start } of segments.slice(1)) {
    const g = groups[groups.length - 1];
    if (g && start - g[g.length - 1] < 150) g.push(start); else groups.push([start]);
  }
  return groups.map((g) => ({ at: (g[0] + g[g.length - 1]) / 2, text: g.length > 1 ? `${formatHm(g[0])}–${formatHm(g[g.length - 1])}` : formatHm(g[0]) }));
}

/** Labels at their own place on the scale, kept inside it; one that would touch the previous is left out. */
function Scale({ items, class: c }: { items: Array<{ at: number; text: string }>; class: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const lay = () => {
      const w = box.clientWidth;
      let right = -Infinity;
      for (const el of box.children as unknown as HTMLElement[]) {
        const own = el.offsetWidth, x = Math.max(0, Math.min(w - own, (w * Number(el.dataset.at)) / DAY_MINUTES - own / 2));
        const fits = x >= right + 4;
        el.style.transform = `translateX(${x}px)`;
        el.style.visibility = fits ? "visible" : "hidden";
        if (fits) right = x + own;
      }
    };
    lay();
    const seen = new ResizeObserver(lay);
    seen.observe(box);
    return () => seen.disconnect();
  });
  return <div class={`scale ${c}`} ref={ref} aria-hidden="true">{items.map((i) => <span data-at={i.at}>{i.text}</span>)}</div>;
}

/** The hours inside an outage: moved off the "now" marker, or left out where they do not fit. */
function place(s: Segment, now: number | null): { left: string; width: string } | null {
  let from = s.start, to = s.end;
  if (now != null && now > from && now < to) { if (now - from > to - now) to = now - 15; else from = now + 15; }
  return to - from >= 165 ? { left: pct(from), width: pct(to - from) } : null;
}

export function DayBar({ segments, now = null, plain }: { segments: Segment[]; now?: number | null; plain?: boolean }) {
  return (
    <div class={`day ${plain ? "plain" : ""}`} role="img" aria-label={describe(segments)}>
      {now != null && !plain && <Scale class="now-at" items={[{ at: now, text: t("now_at", formatHm(Math.floor(now))) }]} />}
      <div class="bar">
        <div class="segs">{segments.map((s) => <i class={s.state} style={{ left: pct(s.start), width: pct(s.end - s.start) }} />)}</div>
        {!plain && segments.map((s) => { const at = s.state === "off" ? place(s, now) : null; return at && <span class="len" style={at}>{t("hours_short", hours(state.prefs.lang, s.end - s.start))}</span>; })}
        {now != null && <i class="marker" style={{ left: pct(now) }} />}
      </div>
      {!plain && <Scale class="marks" items={[{ at: 0, text: "00:00" }, ...labels(segments)]} />}
    </div>
  );
}

export function Legend({ days }: { days: Array<Segment[] | null> }) {
  const present = new Set(days.flatMap((d) => d ?? []).map((s) => s.state));
  const items = (["on", "off", "maybe"] as const).filter((s) => present.has(s));
  if (items.length < 2) return null;
  return <p class="legend">{items.map((s) => <span><i class={`sw ${s}`} />{t(s === "on" ? "legend_on" : s === "off" ? "legend_off" : "legend_maybe")}</span>)}</p>;
}

/** 24-hour ring with midnight at the top. */
export function DayRing({ segments, now, children }: { segments: Segment[]; now: number; children: ComponentChildren }) {
  const R = 86, len = 2 * Math.PI * R;
  const at = (m: number, r: number) => { const a = (m / DAY_MINUTES) * 2 * Math.PI; return [100 + r * Math.sin(a), 100 - r * Math.cos(a)]; };
  const arc = (s: Segment, stroke: string) =>
    <circle cx="100" cy="100" r={R} fill="none" stroke={stroke} stroke-width="13" stroke-dasharray={`${((s.end - s.start) / DAY_MINUTES) * len} ${len}`} stroke-dashoffset={-(s.start / DAY_MINUTES) * len} transform="rotate(-90 100 100)" />;
  const [x, y] = at(now, R);
  return (
    <div class="ring">
      <svg viewBox="0 0 200 200" role="img" aria-label={describe(segments)}>
        {segments.map((s) => arc(s, s.state === "on" ? "var(--on)" : s.state === "off" ? "var(--off)" : "var(--maybe-base)"))}
        {segments.filter((s) => s.state === "maybe").flatMap((s) => {
          const out = [];
          for (let m = s.start; m < s.end; m += 18) out.push(arc({ ...s, start: m, end: Math.min(m + 9, s.end) }, "var(--maybe-stripe)"));
          return out;
        })}
        {Array.from({ length: 24 }, (_, h) => {
          const big = h % 6 === 0, [a, b] = at(h * 60, 77), [c, d] = at(h * 60, big ? 72.5 : 75);
          return <line x1={a} y1={b} x2={c} y2={d} stroke="var(--muted)" stroke-opacity={big ? 0.8 : 0.35} stroke-width="1" stroke-linecap="round" />;
        })}
        <circle cx={x} cy={y} r="8.5" fill="var(--bg)" /><circle cx={x} cy={y} r="6" fill="var(--text)" />
      </svg>
      <div class="ring-in">{children}</div>
    </div>
  );
}

// ---- controls ----

export function Switch({ label, hint, on, set }: { label: string; hint?: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label class="switch"><span>{label}{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => { tick(); set(e.currentTarget.checked); }} /><i aria-hidden="true" /></label>
  );
}
export function Chips<T extends string | number>({ options, value, set, label, wrap }: { options: Array<[T, string]>; value: T | null; set: (v: T) => void; label: string; wrap?: boolean }) {
  return (
    <div class={`chips ${wrap ? "wrap" : ""}`} role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => <button type="button" role="radio" aria-checked={v === value} class="chip" onClick={() => { tick(); set(v); }}>{text}</button>)}
    </div>
  );
}

/** A full-screen layer; Telegram's back button closes it. */
export function Layer({ title, close, children, action, class: c = "" }: { title: string; close: () => void; children: ComponentChildren; action?: ComponentChildren; class?: string }) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => pushBack(() => latest.current()), []);
  return (
    <div class={`layer ${c}`} role="dialog" aria-modal="true" aria-label={title}>
      <header class="bar-top"><button type="button" class="icon-btn" aria-label={t("back")} onClick={close}><Icon name="arrow_back" /></button><h1>{title}</h1>{action}</header>
      {children}
    </div>
  );
}

export function Confirm({ text, yes, no, act, danger }: { text: string; yes: string; no: () => void; act: () => void; danger?: boolean }) {
  useEffect(() => pushBack(no), []);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <div class="veil" onClick={(e) => { if (e.target === e.currentTarget) no(); }}>
      <div class="dialog" role="alertdialog" aria-label={text}><p>{text}</p>
        <div class="row end"><button type="button" class="text-btn" ref={first} onClick={no}>{t("cancel")}</button><button type="button" class={`text-btn ${danger ? "danger" : ""}`} onClick={act}>{yes}</button></div>
      </div>
    </div>
  );
}

export function Fold({ title, children }: { title: string; children: ComponentChildren }) {
  const [open, set] = useState(false);
  return <div class="fold"><button type="button" aria-expanded={open} onClick={() => set(!open)}>{title}<Icon name="arrow_down" size={16} /></button>{open && children}</div>;
}
