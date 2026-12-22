import type { DaySchedule, IndexFile, Lang, Place, RegionFile, RegionIndexEntry, SourceCheck } from "../../../desktop/src/core/types";

export type { DaySchedule, IndexFile, Lang, Place, RegionIndexEntry };

/** The published region file with the fields the widget's types leave out. */
export interface Region extends Omit<RegionFile, "checks"> {
  checks?: Array<SourceCheck & { days?: DaySchedule[] }>;
  /** The operator's weekly "possible outages" for the same dates. */
  possible?: DaySchedule[];
}

export type HomeView = "card" | "ring" | "list" | "details" | "agenda";
export type ThemeMode = "system" | "light" | "dark";

export interface Notify {
  beforeOff: boolean;
  beforeOn: boolean;
  scheduleChanged: boolean;
  tomorrowPublished: boolean;
  leadMinutes: number;
  scope: "main" | "all";
  quietNight: boolean;
}

export interface Prefs {
  lang: Lang;
  homeView: HomeView;
  theme: ThemeMode;
  tgColors: boolean;
  onboarded: boolean;
  guideSeen: boolean;
  places: Place[];
  mainPlaceId: string | null;
  notify: Notify;
  /** Epoch ms of the last change by the user; the newer copy wins between devices. */
  updatedAt: number;
}

export const MAX_PLACES = 10;
export const LEADS = [5, 10, 15, 30, 60];
export const HOME_VIEWS: HomeView[] = ["card", "ring", "list", "details", "agenda"];

export function defaultPrefs(lang: Lang = "uk"): Prefs {
  return {
    lang, homeView: "card", theme: "system", tgColors: false, onboarded: false, guideSeen: false,
    places: [], mainPlaceId: null,
    notify: { beforeOff: true, beforeOn: true, scheduleChanged: true, tomorrowPublished: true, leadMinutes: 15, scope: "main", quietNight: true },
    updatedAt: 0,
  };
}

/** Whatever arrives from storage or the network becomes valid settings, or null when it is not settings at all. */
export function cleanPrefs(x: unknown): Prefs | null {
  if (!x || typeof x !== "object") return null;
  const v = x as Partial<Prefs>;
  const d = defaultPrefs();
  const one = <T,>(value: unknown, all: readonly T[], fallback: T): T => (all.includes(value as T) ? (value as T) : fallback);
  const flag = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
  const places: Place[] = [];
  for (const p of Array.isArray(v.places) ? v.places : []) {
    if (places.length >= MAX_PLACES || !p || typeof p !== "object") break;
    const id = String(p.id ?? ""), regionId = String(p.regionId ?? ""), group = String(p.group ?? "");
    // eslint-disable-next-line no-control-regex
    const label = String(p.label ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 30);
    if (!/^[\w-]{1,40}$/.test(id) || !/^[a-z-]{2,40}$/.test(regionId) || !/^[\p{L}\d.\-_ ]{1,12}$/u.test(group) || !label) continue;
    if (places.some((q) => q.id === id)) continue;
    places.push({ id, label, regionId, group });
  }
  const n: Partial<Notify> = v.notify && typeof v.notify === "object" ? v.notify : {};
  return {
    lang: one(v.lang, ["uk", "en", "ru"] as const, d.lang),
    homeView: one(v.homeView, HOME_VIEWS, d.homeView),
    theme: one(v.theme, ["system", "light", "dark"] as const, d.theme),
    tgColors: flag(v.tgColors, false),
    onboarded: flag(v.onboarded, false),
    guideSeen: flag(v.guideSeen, false),
    places,
    mainPlaceId: places.some((p) => p.id === v.mainPlaceId) ? v.mainPlaceId! : places[0]?.id ?? null,
    notify: {
      beforeOff: flag(n.beforeOff, true), beforeOn: flag(n.beforeOn, true),
      scheduleChanged: flag(n.scheduleChanged, true), tomorrowPublished: flag(n.tomorrowPublished, true),
      leadMinutes: one(n.leadMinutes, LEADS, 15), scope: one(n.scope, ["main", "all"] as const, "main"),
      quietNight: flag(n.quietNight, true),
    },
    updatedAt: Number.isFinite(v.updatedAt) ? Math.min(Number(v.updatedAt), Date.now() + 60_000) : 0,
  };
}
