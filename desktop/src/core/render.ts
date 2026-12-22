import { getLang, t } from "./i18n";
import { DAY_MINUTES, DIAL_MINUTES, countdownParts, formatHm, dialParts, type PlaceStatus, type Segment, type SegmentState } from "./schedule";

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * The countdown with its units, "2 год 14 хв": big digits, small units. "2:14" alone reads like a clock time.
 * Returns markup built only from numbers and the dictionary's own unit words.
 */
export function countdownHtml(minutes: number): string {
  const { h, m } = countdownParts(minutes);
  const part = (n: number, unit: string) => `<span class="cd-n">${n}</span><span class="cd-u">${esc(unit)}</span>`;
  if (h === 0) return `<span class="cd">${part(m, t("unitM"))}</span>`;
  return `<span class="cd">${part(h, t("unitH"))}${m ? " " + part(m, t("unitM")) : ""}</span>`;
}

export function describeSegments(segments: Segment[]): string {
  return segments
    .map((s) => {
      const key = s.state === "on" ? "barOn" : s.state === "off" ? "barOff" : "barMaybe";
      return t(key, { from: formatHm(s.start), to: s.end >= DAY_MINUTES ? "24:00" : formatHm(s.end) });
    })
    .join(", ");
}

interface BarOptions {
  nowMinutes?: number | null;
  labels?: boolean;
  durations?: boolean;
  compact?: boolean;
}

/**
 * Where the length of an outage is written on it, in percent of the stretch: the middle, or the middle
 * of its longer free part when the "now" marker stands there. Null when there is no room.
 */
export function durationAt(left: number, width: number, now: number | null, need = 12): number | null {
  if (width < need) return null;
  const mid = left + width / 2;
  if (now == null || Math.abs(now - mid) > need / 2 + 1) return 50;
  const before = now - left;
  const after = left + width - now;
  if (Math.max(before, after) < need) return null;
  return ((before > after ? before / 2 : before + after / 2) / width) * 100;
}

/** Day strip: segments, "now" marker and labels at the real moments of change. */
export function renderBar(segments: Segment[], opts: BarOptions = {}): string {
  const pct = (m: number) => (m / DAY_MINUTES) * 100;
  const segs = segments
    .map((s) => {
      const w = pct(s.end - s.start);
      const hours = (s.end - s.start) / 60;
      const at = durationAt(pct(s.start), w, opts.nowMinutes == null ? null : pct(opts.nowMinutes));
      const dur =
        opts.durations && at != null
          ? `<span class="seg-dur dur-${s.state}" style="left:${at}%">${esc(t("hours", { n: hours.toLocaleString(getLang(), { maximumFractionDigits: 1 }) }))}</span>`
          : "";
      return `<div class="seg seg-${s.state}" style="left:${pct(s.start)}%;width:${w}%">${dur}</div>`;
    })
    .join("");

  let marker = "";
  if (opts.nowMinutes != null) {
    const left = pct(opts.nowMinutes);
    const flag = opts.compact ? "" : `<span class="now-flag">${esc(t("now"))} ${formatHm(opts.nowMinutes)}</span>`;
    marker = `<div class="now-marker" style="left:${left}%">${flag}</div>`;
  }

  let labels = "";
  if (opts.labels) {
    // Labels at the real moments of change. Each is about 0.4rem a character wide; one that would
    // touch the previous label is dropped (its moment is still readable on the strip).
    const points = segments.slice(1).map((s) => s.start);
    const placed: Array<{ text: string; center: number }> = [];
    const charPct = 2.6;
    let right = -Infinity;
    for (const p of points) {
      const text = formatHm(p);
      const center = Math.min(94, Math.max(6, pct(p)));
      const half = (text.length * charPct) / 2;
      if (center - half < right + 1.5) continue;
      placed.push({ text, center });
      right = center + half;
    }
    labels = `<div class="bar-labels">${placed.map((l) => `<span class="lbl" style="left:${l.center}%">${l.text}</span>`).join("")}</div>`;
  }

  return `<div class="bar-wrap${opts.compact ? " compact" : ""}">
    <div class="bar" role="img" aria-label="${esc(describeSegments(segments))}">${segs}${marker}</div>${labels}
  </div>`;
}

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p = (a: number) => {
    const rad = ((a - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/**
 * An ordinary clock: the hands show the time in Kyiv, the ring around it the next twelve hours.
 * Where the hour hand meets a dark stretch the power goes off; the times stand outside the ring,
 * the length of every stretch inside it.
 */
export function renderClock(ps: PlaceStatus | null, now: number, lengthText: (minutes: number) => string): string {
  const cx = 180;
  const cy = 160;
  const R = 112;
  const at = (deg: number, r: number): [string, string] => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)];
  };
  const deg = (m: number) => (m / DIAL_MINUTES) * 360;
  const parts = ps ? dialParts(ps, now) : [];
  const arcs = parts.map((p) => `<path class="dial-arc dial-${p.state}" d="${arcPath(cx, cy, R, deg(p.from), Math.min(deg(p.to), deg(p.from) + 359.9))}"/>`).join("");
  const lengths = parts
    .map((p) => {
      const text = p.current || p.state === "maybe" || p.length == null ? "" : lengthText(p.length);
      const mid = deg((p.from + p.to) / 2) % 360;
      if (!text || ((p.to - p.from) / DIAL_MINUTES) * 2 * Math.PI * R < text.length * 7.6 + 10) return "";
      const [x, y] = at(mid, R);
      // Along the ring; on the lower half turned over, so that it is never upside down.
      return `<text class="dial-len dial-len-${p.state}" x="${x}" y="${y}" transform="rotate(${(mid > 90 && mid < 270 ? mid + 180 : mid).toFixed(1)} ${x} ${y})">${esc(text)}</text>`;
    })
    .join("");
  let last = -Infinity;
  const times = parts
    .filter((p) => !p.current)
    .map((p) => {
      if (p.from - last < 45) return "";
      last = p.from;
      const d = deg(p.from) % 360;
      const [x, y] = at(d, 133);
      const side = Math.sin((d * Math.PI) / 180);
      const [a, b] = at(d, 96);
      const [c, e] = at(d, 128);
      return `<path class="dial-cut" d="M${a} ${b}L${c} ${e}"/><text class="dial-time" x="${x}" y="${y}" text-anchor="${Math.abs(side) < 0.3 ? "middle" : side > 0 ? "start" : "end"}">${formatHm(p.from)}</text>`;
    })
    .join("");
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const [a, b] = at(i * 6, 92);
    const [c, e] = at(i * 6, i % 5 ? 89 : 85);
    return `<path class="dial-tick${i % 5 ? "" : " dial-hour"}" d="M${a} ${b}L${c} ${e}"/>`;
  }).join("");
  const numbers = Array.from({ length: 12 }, (_, i) => {
    const [x, y] = at((i + 1) * 30, 72);
    return `<text class="dial-num" x="${x}" y="${y}">${i + 1}</text>`;
  }).join("");
  const hand = (d: number, r: number, cls: string) => {
    const [x, y] = at(d, r);
    return `<path class="${cls}" d="M${cx} ${cy}L${x} ${y}"/>`;
  };
  const [n0, n1] = at(deg(now), 94);
  const [n2, n3] = at(deg(now), 130);
  const state = ps?.state ?? "none";
  const label = `${formatHm(Math.floor(now))}. ${ps ? describeSegments(ps.today) : ""}`;
  return `<svg class="dial dial-is-${state}" viewBox="0 14 360 292" role="img" aria-label="${esc(label)}">
    <circle class="dial-face" cx="${cx}" cy="${cy}" r="97"/><circle class="dial-track" cx="${cx}" cy="${cy}" r="${R}"/>
    ${arcs}${lengths}${times}<path class="dial-now" d="M${n0} ${n1}L${n2} ${n3}"/>${ticks}${numbers}
    ${hand(deg(now), 50, "hand-hour")}${hand((now % 60) * 6, 80, "hand-minute")}<circle class="hand-pin" cx="${cx}" cy="${cy}" r="6"/>
  </svg>`;
}

/**
 * The mark as a lamp: Є with its filament glowing inside. The nearer the outage the dimmer the halo;
 * without power the cold filament warms up to the moment it is back (see filamentShare).
 */
export function filamentSvg(state: SegmentState | "none", share: number): string {
  const bar = `d="M37 48H74"`;
  const dim = (from: number) => (from + (1 - from) * share).toFixed(2);
  const halo = state === "none" ? "" : `<ellipse class="fil-halo" cx="55" cy="48" rx="46" ry="34" opacity="${dim(state === "on" ? 0.35 : 0)}"/>`;
  const hot = state === "none" ? "" : `<path class="fil-hot" ${bar} opacity="${state === "on" ? 1 : dim(0.15)}"/><path class="fil-core" ${bar} opacity="${state === "on" ? 1 : dim(0)}"/>`;
  return `<svg class="fil fil-${state}" viewBox="0 0 110 96" aria-hidden="true">${halo}<path class="fil-arc" d="M81.7 19.2A36 36 0 1 0 81.7 76.8"/><path class="fil-wire" ${bar}/>${hot}</svg>`;
}

/** The "Нитка" mark: Є with a glowing amber filament as its middle bar. */
export function logoMark(size = 22, state?: SegmentState | "none", share = 1): string {
  if (state) {
    const hot = state === "none" ? "" : `<path class="mark-hot" d="M17 32H39" stroke-width="8" stroke-linecap="round" opacity="${state === "on" ? 1 : (0.15 + 0.85 * share).toFixed(2)}"/>`;
    return `<svg class="mark mark-${state}" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path class="mark-arc" d="M46 12.5A24 24 0 1 0 46 51.5" stroke-width="8" stroke-linecap="round"/><path class="mark-wire" d="M17 32H39" stroke-width="8" stroke-linecap="round" opacity="0.5"/>${hot}</svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M50 14.5A24 24 0 1 0 50 49.5" fill="none" stroke="#5B6B96" stroke-width="7" stroke-linecap="round"/>
    <path d="M17 32h22" stroke="#FFC24A" stroke-width="6" stroke-linecap="round"/>
    <path d="M17 32h22" stroke="#FFE3A3" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}
