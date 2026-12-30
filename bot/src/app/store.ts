import { useEffect, useState } from "preact/hooks";
import { kyivNow, beforeEmergency, placeStatus, type KyivNow, type PlaceStatus } from "../../../desktop/src/core/schedule";
import { langOf, tr, type Key } from "../shared/i18n";
import { cleanPrefs, defaultPrefs, MAX_PLACES, type IndexFile, type Notify, type Place, type Prefs, type Region } from "../shared/types";
import { buzz, tg, user } from "./tg";

export const DATA = "/koly/v1/";
const API = import.meta.env.VITE_API ?? "https://koly-bot.skirchak-vlad.workers.dev";
const PREFS = `koly-tg-prefs-${user?.id ?? "web"}`;
const CACHE = "koly-tg-data";

export interface State {
  prefs: Prefs;
  /** False until the saved settings are known, so a returning person never sees the setup flash by. */
  ready: boolean;
  index: IndexFile | null;
  regions: Record<string, Region>;
  checkedAt: number | null;
  offline: boolean;
  refreshing: boolean;
  selected: string | null;
  now: KyivNow;
  /** The bot may write to this person. */
  canWrite: boolean;
  synced: boolean;
  toast: string | null;
  /** The bot's username, for sharing. */
  bot: string | null;
}

const read = <T,>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; } };
const write = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: lives until closed */ } };

const saved = cleanPrefs(read(PREFS));
const cache = read<Pick<State, "index" | "regions" | "checkedAt">>(CACHE);
export let state: State = {
  prefs: saved ?? defaultPrefs(langOf(user?.language_code ?? navigator.language)),
  ready: !!saved?.onboarded || !tg,
  index: cache?.index ?? null, regions: cache?.regions ?? {}, checkedAt: cache?.checkedAt ?? null,
  offline: false, refreshing: false, selected: null, now: kyivNow(),
  canWrite: !!user?.allows_write_to_pm, synced: true, toast: null, bot: null,
};

const subs = new Set<() => void>();
export function set(part: Partial<State>) { state = { ...state, ...part }; subs.forEach((f) => f()); }
export function useStore(): State {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump((n) => n + 1); subs.add(f); f(); return () => { subs.delete(f); }; }, []);
  return state;
}
export const t = (key: Key, ...args: Array<string | number>) => tr(state.prefs.lang, key, ...args);

let toastTimer = 0;
export function toast(text: string) {
  clearTimeout(toastTimer);
  set({ toast: text });
  toastTimer = window.setTimeout(() => set({ toast: null }), 3500);
}

// ---- the server: only for notifications, the app works without it ----

async function api(path: string, body: Record<string, unknown> = {}): Promise<{ ok: boolean; prefs?: unknown; active?: boolean; bot?: string | null } | null> {
  if (!tg) return null;
  try {
    const r = await fetch(`${API}/api/${path}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ initData: tg.initData, ...body }), signal: AbortSignal.timeout(12_000),
    });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

let saveTimer = 0, activate = false;
function push(delay = 500) {
  clearTimeout(saveTimer);
  if (!tg) return;
  saveTimer = window.setTimeout(async () => {
    const sent = state.prefs.updatedAt, on = activate;
    const r = await api("save", { prefs: state.prefs, activate: on });
    if (r && on) activate = false;
    set({ synced: !!r });
    if (r && state.prefs.updatedAt !== sent) push();
  }, delay);
}

export async function startSync() {
  if (!tg) return;
  // A slow or silent server must not hold the app back.
  setTimeout(() => { if (!state.ready) set({ ready: true }); }, 2500);
  const r = await api("load");
  const theirs = r ? cleanPrefs(r.prefs) : null;
  if (r) set({ canWrite: state.canWrite && r.active !== false, bot: r.bot ?? null });
  if (theirs && theirs.updatedAt > state.prefs.updatedAt) {
    write(PREFS, theirs);
    set({ prefs: theirs });
    void refresh();
  } else if (state.prefs.updatedAt && (!theirs || theirs.updatedAt < state.prefs.updatedAt)) push(0);
  set({ ready: true, synced: !!r || !state.prefs.updatedAt });
}
export const retrySync = () => { if (!state.synced) push(0); };

export function change(part: Partial<Prefs>) {
  const prefs = { ...state.prefs, ...part, updatedAt: Date.now() };
  write(PREFS, prefs);
  set({ prefs });
  push();
}
export const changeNotify = (part: Partial<Notify>) => change({ notify: { ...state.prefs.notify, ...part } });

export function askToWrite(): Promise<boolean> {
  return new Promise((done) => {
    const app = tg;
    if (!app?.requestWriteAccess || !app.isVersionAtLeast("6.9")) { done(false); return; }
    app.requestWriteAccess((ok) => {
      if (ok) { activate = true; push(0); }
      set({ canWrite: ok });
      done(ok);
    });
  });
}
export async function sendTest() {
  const r = await api("test");
  buzz(r?.ok ? "success" : "error");
  toast(t(r?.ok ? "test_sent" : "test_failed"));
}
export async function resetAll() {
  if (tg) {
    clearTimeout(saveTimer);
    if (!(await api("reset"))) { toast(t("test_failed")); return; }
  }
  try { localStorage.removeItem(PREFS); } catch { /* nothing kept */ }
  set({ prefs: defaultPrefs(state.prefs.lang), selected: null, synced: true });
}

// ---- places ----

export const mainPlace = (p: Prefs) => p.places.find((x) => x.id === p.mainPlaceId) ?? p.places[0] ?? null;
export function savePlace(id: string | null, label: string, regionId: string, group: string): boolean {
  const { places } = state.prefs;
  const place: Place = { id: id ?? Math.random().toString(36).slice(2, 10), label: label.trim().slice(0, 30), regionId, group };
  if (id) change({ places: places.map((p) => (p.id === id ? place : p)) });
  else {
    if (places.length >= MAX_PLACES) return false;
    change({ places: [...places, place], mainPlaceId: state.prefs.mainPlaceId ?? place.id });
  }
  void refresh();
  return true;
}
export function removePlace(id: string) {
  const places = state.prefs.places.filter((p) => p.id !== id);
  change({ places, mainPlaceId: state.prefs.mainPlaceId === id ? places[0]?.id ?? null : state.prefs.mainPlaceId });
}
export function movePlace(id: string, by: number) {
  const places = [...state.prefs.places], i = places.findIndex((p) => p.id === id), j = i + by;
  if (j < 0 || j >= places.length) return;
  [places[i], places[j]] = [places[j], places[i]];
  change({ places });
}

// ---- schedules ----

async function get<T>(path: string): Promise<T> {
  const r = await fetch(DATA + path, { cache: "no-cache", signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

let running: Promise<void> | null = null, again = false;
export function refresh(byHand = false): Promise<void> {
  if (running) { again = true; return running; }
  running = (async () => {
    set({ refreshing: byHand });
    try {
      const index = await get<IndexFile>("index.json");
      if (index?.schemaVersion !== 1 || !index.regions?.length) throw new Error("not an index");
      const regions = { ...state.regions };
      let failed = 0;
      const ids = [...new Set(state.prefs.places.map((p) => p.regionId))];
      await Promise.all(ids.map(async (id) => {
        try { const r = await get<Region>(`regions/${id}.json`); if (r.id === id && Array.isArray(r.days)) regions[id] = r; } catch { failed++; }
      }));
      if (failed && failed === ids.length) throw new Error("no region file");
      set({ index, regions, checkedAt: Date.now(), offline: false });
      write(CACHE, { index, regions, checkedAt: state.checkedAt });
    } catch {
      set({ offline: true });
      if (byHand) toast(t("refresh_failed"));
    }
    set({ refreshing: false });
  })().finally(() => { running = null; if (again) { again = false; void refresh(); } });
  return running;
}

/** One region's file on demand, for the link to its operator's site. */
export async function regionFile(id: string): Promise<Region | null> {
  if (state.regions[id]) return state.regions[id];
  try { return await get<Region>(`regions/${id}.json`); } catch { return null; }
}

export interface PlaceView {
  place: Place; regionName: string; region: Region | null; status: PlaceStatus;
  noSchedules: boolean; emergency: boolean; groupGone: boolean; hasData: boolean; stale: boolean;
  /** What to draw: the schedule in effect, or the one from before an emergency (then `dimmed`). */
  shown: PlaceStatus | null; dimmed: boolean;
}
const STALE_MS = 3 * 3600_000;
export function viewOf(place: Place, s: State): PlaceView {
  const region = s.regions[place.regionId] ?? null;
  const entry = s.index?.regions.find((r) => r.id === place.regionId);
  const kind = region?.status ?? entry?.status ?? "error";
  const status = placeStatus((region ?? undefined) as never, place.group, s.now);
  const noSchedules = kind === "no_schedules";
  // The operator renumbered its groups: the schedule would wrongly read "power all day".
  const groupGone = !!entry && entry.groups.length > 0 && !entry.groups.includes(place.group);
  const old = (at: number | null) => at != null && Number.isFinite(at) && Date.now() - at > STALE_MS;
  const hasData = !!region && status.hasToday && !noSchedules && !groupGone;
  const earlier = groupGone ? undefined : beforeEmergency((region ?? undefined) as never, s.now.date);
  const before = earlier ? placeStatus(earlier, place.group, s.now) : null;
  return {
    shown: hasData ? status : before, dimmed: !hasData && !!before,
    place, region, status, noSchedules, groupGone,
    regionName: entry?.name[s.prefs.lang] || entry?.name.uk || place.regionId,
    emergency: !!region?.emergency?.active,
    hasData,
    stale: kind === "stale" || old(region ? Date.parse(region.fetchedAt) : null) || old(s.checkedAt),
  };
}
