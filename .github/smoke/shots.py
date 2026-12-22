"""Opens the debug app on an emulator with two places set and takes a picture of every screen."""
import glob, json, os, subprocess, sys, time
apk, out = glob.glob(sys.argv[1] + "/*.apk")[0], sys.argv[2]
os.makedirs(out, exist_ok=True)
APP = "io.github.vkardin.koly"
def adb(*a, **k): return subprocess.run(["adb", *a], check=k.pop("check", False), **k)
def field(n, b): return bytes([n << 3 | 2]) + varint(len(b)) + b
def varint(n):
    r = b""
    while n > 127: r += bytes([n & 127 | 128]); n >>= 7
    return r + bytes([n])
def value(v): return bytes([1 << 3, int(v)]) if isinstance(v, bool) else field(5, v.encode())
def prefs(d): return b"".join(field(1, field(1, k.encode()) + field(2, value(v))) for k, v in d.items())
places = [{"id": "a", "label": "Дім", "regionId": "dnipropetrovsk", "group": "4.1"}, {"id": "b", "label": "Робота", "regionId": "kyiv-city", "group": "2.1"}]
def seed(view, theme, main="a"):
    adb("shell", "am", "force-stop", APP)
    open("s.pb", "wb").write(prefs({"onboarding_done": True, "guide_seen_1_9": True, "home_view": view, "theme": theme, "places": json.dumps(places, ensure_ascii=False), "main_place": main}))
    adb("push", "s.pb", "/data/local/tmp/s.pb")
    adb("shell", f"run-as {APP} mkdir -p files/datastore && run-as {APP} cp /data/local/tmp/s.pb files/datastore/settings.preferences_pb")
def shot(name): open(f"{out}/{name}.png", "wb").write(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)
adb("install", "-r", "-g", apk, check=True)
adb("shell", "cmd", "locale", "set-app-locales", APP, "--locales", "uk")
adb("shell", "chmod", "644", "/data/local/tmp/s.pb")
for view, theme in [("CARD", "DARK"), ("CARD", "LIGHT"), ("RING", "DARK"), ("LIST", "DARK"), ("DETAILS", "DARK"), ("AGENDA", "DARK")]:
    seed(view, theme)
    adb("shell", "am", "start", "-W", "-n", APP + "/.MainActivity")
    time.sleep(12)
    shot(f"{view}-{theme}".lower())
    if view == "CARD":
        size = subprocess.run(["adb", "shell", "wm", "size"], capture_output=True, text=True).stdout.split()[-1]
        w, h = map(int, size.split("x"))
        adb("shell", "input", "tap", str(w // 2), str(h // 2 - 1)) if False else None
        adb("shell", "input", "tap", str(w * 7 // 10), str(int(h * .245)))
        time.sleep(1)
        adb("shell", "input", "tap", str(w * 5 // 6), str(int(h * .93)))
        time.sleep(3)
        shot(f"settings-{theme}".lower())
for view, theme in (("CARD", "DARK"), ("CARD", "LIGHT"), ("RING", "DARK"), ("RING", "LIGHT")):
    places.reverse()
    seed(view, theme, "b")
    adb("shell", "am", "start", "-W", "-n", APP + "/.MainActivity")
    time.sleep(12)
    shot(f"other-{view}-{theme}".lower())
    places.reverse()
adb("shell", "appwidget", "grantbind", "--package", APP, "--user", "0")
for main, theme in (("a", "DARK"), ("b", "DARK")):
    for page in (0, 1):
        if main == "b": places.reverse()
        seed("CARD", theme, main)
        adb("shell", "am", "start", "-W", "-n", APP + "/.MainActivity")
        time.sleep(8)
        adb("shell", "am", "start", "-W", "-n", APP + "/.WidgetGallery", "--ei", "page", str(page))
        time.sleep(10)
        shot(f"widgets-{main}-{page}")
        if main == "b": places.reverse()
log = subprocess.run(["adb", "logcat", "-d", "-b", "crash"], capture_output=True, text=True).stdout
open(out + "/crash.txt", "w").write(log)
sys.exit(1 if APP in log else 0)
