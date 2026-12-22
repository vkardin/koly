import { getLang, t } from "./i18n";
import { DAY_MINUTES, countdownParts, formatHm, type Segment, type SegmentState } from "./schedule";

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

/** The same for the ring, as SVG text spans. */
export function countdownSvg(minutes: number): string {
  const { h, m } = countdownParts(minutes);
  const part = (n: number, unit: string) => `<tspan>${n}</tspan><tspan class="cd-u" dx="2">${esc(unit)}</tspan>`;
  if (h === 0) return part(m, t("unitM"));
  return part(h, t("unitH")) + (m ? `<tspan dx="6">${m}</tspan><tspan class="cd-u" dx="2">${esc(t("unitM"))}</tspan>` : "");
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
        opts.durations && s.state !== "on" && at != null
          ? `<span class="seg-dur" style="left:${at}%">${esc(t("hours", { n: hours.toLocaleString(getLang(), { maximumFractionDigits: 1 }) }))}</span>`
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

/** 24-hour ring with the current-time marker. Midnight is at the top. */
export function renderRing(segments: Segment[], nowMinutes: number, center: string, sub: string, state: SegmentState | "none"): string {
  const size = 200;
  const c = size / 2;
  const r = 80;
  const arcs = segments
    .map((s) => {
      const a0 = (s.start / DAY_MINUTES) * 360;
      const a1 = (s.end / DAY_MINUTES) * 360 - (s.end - s.start === DAY_MINUTES ? 0.01 : 0);
      return `<path class="ring-seg ring-${s.state}" d="${arcPath(c, c, r, a0, a1)}"/>`;
    })
    .join("");
  const na = ((nowMinutes / DAY_MINUTES) * 360 - 90) * (Math.PI / 180);
  const mx = c + r * Math.cos(na);
  const my = c + r * Math.sin(na);
  // Only midnight and noon: the numbers at the sides ran into the countdown in the middle.
  const ticks = [0, 12]
    .map((h) => {
      const a = ((h * 15 - 90) * Math.PI) / 180;
      const tx = c + (r - 26) * Math.cos(a);
      const ty = c + (r - 26) * Math.sin(a) + 4;
      return `<text class="ring-tick" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle">${String(h).padStart(2, "0")}</text>`;
    })
    .join("");
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(segments.length ? describeSegments(segments) : sub)}">
    <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="6" height="6" class="hatch-bg"/><rect width="3" height="6" class="hatch-fg"/></pattern></defs>
    <circle cx="${c}" cy="${c}" r="${r}" class="ring-track"/>
    ${arcs}${ticks}
    <circle cx="${mx.toFixed(2)}" cy="${my.toFixed(2)}" r="7" class="ring-now"/>
    <text x="${c}" y="${c + 4}" text-anchor="middle" class="ring-count state-${state}">${center}</text>
    <text x="${c}" y="${c + 28}" text-anchor="middle" class="ring-sub">${esc(sub)}</text>
  </svg>`;
}

/** The mark drawn large: Є whose middle bar runs across the card and shows the time left (see filamentShare). */
export function filamentSvg(state: SegmentState | "none", share: number): string {
  const from = 38;
  const to = 340;
  const tip = (from + (to - from) * share).toFixed(1);
  const hot = state === "none" || share <= 0 ? "" : `<path class="fil-glow" d="M${from} 52H${tip}"/><path class="fil-hot" d="M${from} 52H${tip}"/><path class="fil-core" d="M${from} 52H${tip}"/>`;
  return `<svg class="fil fil-${state}" viewBox="0 0 360 104" aria-hidden="true"><path class="fil-arc" d="M81.7 23.2A36 36 0 1 0 81.7 80.8"/><path class="fil-wire" d="M${from} 52H${to}"/>${hot}</svg>`;
}

/** The "Нитка" mark: Є with a glowing amber filament as its middle bar. */
export function logoMark(size = 22, state: SegmentState | "none" = "on", share = 1): string {
  if (state === "none" || state === "off" || share < 1) {
    const tip = (17 + 40 * share).toFixed(1);
    const hot = state === "none" || share <= 0 ? "" : `<path class="mark-hot" d="M17 32H${tip}" stroke-width="8" stroke-linecap="round"/>`;
    return `<svg class="mark mark-${state}" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path class="mark-arc" d="M46 12.5A24 24 0 1 0 46 51.5" stroke-width="8" stroke-linecap="round"/><path class="mark-wire" d="M17 32H57" stroke-width="2.5" stroke-linecap="round"/>${hot}</svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M50 14.5A24 24 0 1 0 50 49.5" fill="none" stroke="#5B6B96" stroke-width="7" stroke-linecap="round"/>
    <path d="M17 32h22" stroke="#FFC24A" stroke-width="6" stroke-linecap="round"/>
    <path d="M17 32h22" stroke="#FFE3A3" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}
