import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import "./fonts.css";
import "./style.css";
import { kyivNow } from "../../../desktop/src/core/schedule";
import { Icon } from "./bits";
import { Home } from "./home";
import { PowerMap } from "./map";
import { PlacesScreen } from "./places";
import { Settings } from "./settings";
import { Guide, Onboarding } from "./start";
import { change, refresh, retrySync, set, startSync, state, t, useStore } from "./store";
import { atLeast, startTelegram, tg, tick } from "./tg";

type Tab = "home" | "map" | "settings";

/** Light or dark, and Telegram's own colours when the person asked for them. */
function useTheme(): boolean {
  const s = useStore();
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const system = () => (tg ? tg.colorScheme === "dark" : media.matches);
  const [dark, setDark] = useState(system), [, bump] = useState(0);
  useEffect(() => { const f = () => { setDark(system()); bump((n) => n + 1); }; tg?.onEvent("themeChanged", f); media.addEventListener("change", f); }, []);
  const now = s.prefs.theme === "system" ? dark : s.prefs.theme === "dark";
  useEffect(() => {
    const root = document.documentElement, p = tg?.themeParams;
    root.dataset.theme = now ? "dark" : "light";
    root.lang = s.prefs.lang;
    const own = s.prefs.theme === "system" && s.prefs.tgColors && p?.bg_color ? { "--bg": p.secondary_bg_color ?? p.bg_color, "--card": p.section_bg_color ?? p.bg_color, "--text": p.text_color, "--muted": p.subtitle_text_color ?? p.hint_color } : {};
    for (const k of ["--bg", "--card", "--text", "--muted"]) { const v = (own as Record<string, string | undefined>)[k]; if (v) root.style.setProperty(k, v); else root.style.removeProperty(k); }
    const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (atLeast("6.9")) tg!.setHeaderColor?.(bg);
    if (atLeast("6.1")) tg!.setBackgroundColor?.(bg);
    if (atLeast("7.10")) tg!.setBottomBarColor?.(getComputedStyle(root).getPropertyValue("--card").trim());
  });
  return now;
}

function App() {
  const s = useStore(), dark = useTheme();
  const [tab, setTab] = useState<Tab>(tg?.initDataUnsafe.start_param === "map" ? "map" : "home");
  const [mapSeen, setMapSeen] = useState(tab === "map");
  const [places, setPlaces] = useState<"list" | "add" | null>(null);
  const [guide, setGuide] = useState(false);
  if (!s.ready) return <div class="wait" role="status" aria-label={t("loading")}><i /></div>;
  if (!s.prefs.onboarded) return <><Onboarding dark={dark} /><Toast text={s.toast} /></>;
  const open = (next: Tab) => { tick(); if (next === "map") setMapSeen(true); setTab(next); if (next !== "map") document.querySelector(".body")?.scrollTo(0, 0); };
  return <>
    <div class="body" hidden={tab === "map"}>{tab === "home" ? <Home add={() => setPlaces("add")} /> : tab === "settings" && <Settings openPlaces={() => setPlaces("list")} openGuide={() => setGuide(true)} />}</div>
    {mapSeen && <PowerMap shown={tab === "map"} dark={dark} />}
    <nav class="tabs">{([["home", "home", "nav_home"], ["map", "map", "nav_map"], ["settings", "settings", "nav_settings"]] as const).map(([id, icon, key]) =>
      <button type="button" aria-current={tab === id ? "page" : undefined} onClick={() => open(id)}><i><Icon name={icon} /></i>{t(key)}</button>)}</nav>
    {places && <PlacesScreen close={() => setPlaces(null)} dark={dark} adding={places === "add"} />}
    {(guide || !s.prefs.guideSeen) && <Guide close={() => { setGuide(false); if (!state.prefs.guideSeen) change({ guideSeen: true }); }} />}
    <Toast text={s.toast} />
  </>;
}
const Toast = ({ text }: { text: string | null }) => <div class={`toast ${text ? "on" : ""}`} role="status">{text}</div>;

startTelegram();
render(<App />, document.getElementById("app")!);
void refresh();
void startSync();

// The clock ticks on whole minutes; schedules are looked at every five while the app is open.
let last = Date.now();
const beat = () => {
  set({ now: kyivNow() });
  if (Date.now() - last > 5 * 60_000 || state.offline) { last = Date.now(); void refresh(); }
  setTimeout(beat, 60_200 - (Date.now() % 60_000));
};
setTimeout(beat, 60_200 - (Date.now() % 60_000));
document.addEventListener("visibilitychange", () => { if (!document.hidden) { last = Date.now(); set({ now: kyivNow() }); void refresh(); retrySync(); } });
window.addEventListener("online", () => { void refresh(); retrySync(); });
