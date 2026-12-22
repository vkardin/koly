import { useEffect, useRef, useState } from "preact/hooks";
import { APP_VERSION } from "./version";
import { DATA, mainPlace, savePlace, state, t, toast } from "./store";
import { buzz } from "./tg";

// The map is the website's own module (web/powermap.js); the drawing library loads the first time it is opened.
const LIB = "/koly/vendor/maplibre-gl-5.24.1";
let parts: Promise<{ make: typeof import("@web/powermap.js"); regions: unknown }> | null = null;
function load() {
  parts ??= (async () => {
    const css = document.createElement("link");
    css.rel = "stylesheet"; css.href = `${LIB}.css`;
    document.head.append(css);
    const lib = new Promise<void>((ok, fail) => {
      const js = document.createElement("script");
      js.src = `${LIB}.js`; js.onload = () => ok(); js.onerror = () => fail(new Error("map library"));
      document.head.append(js);
    });
    const [make, regions] = await Promise.all([
      import("@web/powermap.js"),
      fetch("/koly/ua-regions.json").then((r) => { if (!r.ok) throw new Error("regions"); return r.json(); }),
      import("@web/powermap.css"), lib,
    ]);
    return { make, regions };
  })().catch((e) => { parts = null; throw e; });
  return parts;
}

export type Picked = (regionId: string, group: string, label: string) => void;

export function PowerMap({ shown, dark, focus, pick }: { shown: boolean; dark: boolean; focus?: string | null; pick?: Picked }) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<import("@web/powermap.js").PowerMap | null>(null);
  const onPick = useRef(pick);
  onPick.current = pick;
  const [status, setStatus] = useState<"loading" | "ok" | "offline" | "failed">("loading");
  const [attempt, retry] = useState(0);
  const lang = state.prefs.lang;

  useEffect(() => {
    let live = true, timer = 0, again: (() => void) | null = null;
    setStatus("loading");
    void (async () => {
      try {
        const { make, regions } = await load();
        if (!live || !host.current) return;
        const m = make.createPowerMap({
          regions, lang, theme: dark ? "dark" : "light", layout: "full", locateOnStart: true, appName: `telegram ${APP_VERSION}`,
          housesBase: `${DATA}houses/`, home: focus ?? mainPlace(state.prefs)?.regionId ?? null,
          addLabel: onPick.current ? t("map_pick_button") : null,
          onAddPlace: (p: { regionId: string; group: string; label: string }) => {
            if (onPick.current) { onPick.current(p.regionId, p.group, p.label); return true; }
            const ok = savePlace(null, p.label, p.regionId, p.group);
            buzz(ok ? "success" : "error");
            if (!ok) toast(t("limit_reached"));
            return ok;
          },
        });
        map.current = m;
        host.current.replaceChildren(m.root);
        m.resize();
        const refresh = async () => {
          try { const { index, files } = await make.loadAll(DATA); if (live) { m.update(index, files); setStatus("ok"); } }
          catch { if (live) setStatus("offline"); }
        };
        await refresh();
        timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 5 * 60_000);
        again = () => void refresh();
        window.addEventListener("online", again);
      } catch { if (live) setStatus("failed"); }
    })();
    return () => { live = false; clearInterval(timer); if (again) window.removeEventListener("online", again); map.current?.destroy(); map.current = null; };
  }, [dark, lang, attempt]);
  useEffect(() => { if (shown) requestAnimationFrame(() => map.current?.resize()); }, [shown]);

  return (
    <div class="map" hidden={!shown}>
      <div class="map-host" ref={host} />
      {status === "loading" && <p class="map-note">{t("loading")}</p>}
      {status === "offline" && <p class="map-note top-note">{t("map_offline")}</p>}
      {status === "failed" && <div class="map-note"><p>{t("map_offline")}</p><button type="button" class="btn quiet" onClick={() => retry(attempt + 1)}>{t("retry")}</button></div>}
    </div>
  );
}
