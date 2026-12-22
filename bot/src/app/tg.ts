// The parts of Telegram's own interface the app uses. Outside Telegram everything still works, without them.
interface LocationManager {
  isInited: boolean; isLocationAvailable: boolean; isAccessRequested: boolean; isAccessGranted: boolean;
  init(cb?: () => void): void;
  getLocation(cb: (loc: { latitude: number; longitude: number; horizontal_accuracy?: number | null } | null) => void): void;
}
interface WebApp {
  initData: string;
  initDataUnsafe: { user?: { id: number; language_code?: string; allows_write_to_pm?: boolean }; start_param?: string };
  version: string; platform: string; colorScheme: "light" | "dark";
  themeParams: Record<string, string | undefined>;
  isVersionAtLeast(v: string): boolean;
  ready(): void; expand(): void;
  onEvent(name: string, cb: (e?: { status?: string }) => void): void;
  disableVerticalSwipes?(): void;
  setHeaderColor?(c: string): void; setBackgroundColor?(c: string): void; setBottomBarColor?(c: string): void;
  openLink(url: string): void; openTelegramLink(url: string): void;
  requestWriteAccess?(cb: (ok: boolean) => void): void;
  addToHomeScreen?(): void; checkHomeScreenStatus?(cb: (s: string) => void): void;
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void };
  HapticFeedback: { selectionChanged(): void; notificationOccurred(t: "success" | "warning" | "error"): void };
  LocationManager?: LocationManager;
}

const raw = (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;
/** The object exists on any page that loads Telegram's script; signed data only inside Telegram. */
export const tg = raw?.initData ? raw : null;
export const atLeast = (v: string) => !!tg?.isVersionAtLeast(v);
export const user = tg?.initDataUnsafe.user ?? null;

export const tick = () => { if (atLeast("6.1")) tg!.HapticFeedback.selectionChanged(); };
export const buzz = (t: "success" | "error") => { if (atLeast("6.1")) tg!.HapticFeedback.notificationOccurred(t); };
export function openUrl(url: string) { if (tg) tg.openLink(url); else window.open(url, "_blank", "noopener"); }

export function startTelegram() {
  if (!tg) return;
  tg.ready();
  tg.expand();
  // The map and the lists are dragged up and down; that must not close the app.
  if (atLeast("7.7")) tg.disableVerticalSwipes?.();
  phoneLocation();
}

/** One stack for Telegram's back button: the newest open layer closes first. */
const layers: Array<() => void> = [];
let wired = false;
export function pushBack(close: () => void): () => void {
  layers.push(close);
  if (atLeast("6.1")) {
    if (!wired) { tg!.BackButton.onClick(() => layers[layers.length - 1]?.()); wired = true; }
    tg!.BackButton.show();
  }
  return () => {
    const i = layers.lastIndexOf(close);
    if (i >= 0) layers.splice(i, 1);
    if (!layers.length && atLeast("6.1")) tg!.BackButton.hide();
  };
}

/**
 * On phones the page inside Telegram often may not ask for the location itself, but Telegram can.
 * The map keeps using the standard browser call; here it is answered through Telegram.
 */
function phoneLocation() {
  const lm = tg!.LocationManager;
  if (!lm || !atLeast("8.0") || !/^(ios|android)/.test(tg!.platform)) return;
  const own = navigator.geolocation;
  const stopped = new Set<number>();
  const theirs = new Map<number, number>();
  let last = 0;
  const watchPosition: Geolocation["watchPosition"] = (ok, fail, options) => {
    const id = ++last;
    const failed = () => fail?.({ code: 1, message: "denied", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
    const ask = () => {
      if (stopped.has(id)) return;
      if (!lm.isLocationAvailable) {
        if (own) theirs.set(id, own.watchPosition(ok, fail, options)); else failed();
        return;
      }
      lm.getLocation((loc) => {
        if (stopped.has(id)) return;
        if (!loc) { failed(); return; }
        ok({ coords: { latitude: loc.latitude, longitude: loc.longitude, accuracy: loc.horizontal_accuracy ?? 60 }, timestamp: Date.now() } as GeolocationPosition);
        setTimeout(ask, 3000);
      });
    };
    if (lm.isInited) ask(); else lm.init(ask);
    return id;
  };
  const clearWatch = (id: number) => { stopped.add(id); const t = theirs.get(id); if (t != null) own?.clearWatch(t); };
  const value = { watchPosition, clearWatch, getCurrentPosition: (ok: PositionCallback, fail?: PositionErrorCallback | null) => { const id = watchPosition((p) => { clearWatch(id); ok(p); }, fail); } };
  try { Object.defineProperty(navigator, "geolocation", { configurable: true, value }); } catch { /* the browser's own stays */ }
}
