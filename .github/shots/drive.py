"""Walks the debug app on an emulator and saves screenshots (temporary helper for the 1.9.0 interface review)."""
import subprocess, time, re, sys, os, xml.etree.ElementTree as ET
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
PKG = 'io.github.vkardin.koly'
def sh(*a):
    return subprocess.run(['adb', *a], capture_output=True, text=True).stdout
def shot(name, wait=1.5):
    time.sleep(wait)
    with open(f'{OUT}/{name}.png', 'wb') as f:
        f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
    print('shot', name, flush=True)
def nodes():
    sh('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
    x = sh('shell', 'cat', '/sdcard/ui.xml')
    try:
        return list(ET.fromstring(x[x.index('<'):]).iter('node'))
    except Exception:
        return []
def tap_text(text, exact=False, tries=6):
    for _ in range(tries):
        for n in nodes():
            for p in ((n.get('text') or ''), (n.get('content-desc') or '')):
                if p and ((p == text) if exact else (text in p)):
                    b = list(map(int, re.findall(r'\d+', n.get('bounds'))))
                    sh('shell', 'input', 'tap', str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
                    print('tap', text, flush=True)
                    return True
        time.sleep(1.5)
    print('NOT FOUND', text, flush=True)
    return False
def find(text):
    for n in nodes():
        if (n.get('text') or '') == text:
            return list(map(int, re.findall(r'\d+', n.get('bounds'))))
    return None
def swipe_up():
    sh('shell', 'input', 'swipe', '540', '1800', '540', '700', '500')
def back():
    sh('shell', 'input', 'keyevent', '4')

theme = sys.argv[2] if len(sys.argv) > 2 else 'dark'
sh('shell', 'cmd', 'uimode', 'night', 'yes' if theme == 'dark' else 'no')
sh('shell', 'pm', 'clear', PKG)
sh('shell', 'cmd', 'locale', 'set-app-locales', PKG, '--locales', 'uk')
sh('shell', 'pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS')
sh('shell', 'pm', 'grant', PKG, 'android.permission.ACCESS_FINE_LOCATION')
sh('shell', 'pm', 'grant', PKG, 'android.permission.ACCESS_COARSE_LOCATION')
sh('shell', 'logcat', '-c')
sh('shell', 'monkey', '-p', PKG, '-c', 'android.intent.category.LAUNCHER', '1')
time.sleep(8)
shot('00-start')
def crashlog():
    with open(f'{OUT}/crash.txt', 'w') as f:
        f.write(sh('logcat', '-d', '-b', 'crash'))
        f.write(sh('logcat', '-d', '-s', 'AndroidRuntime:E'))
crashlog()
tap_text('Українська', exact=True)
time.sleep(3)
shot('01-welcome')
tap_text('Далі', exact=True)
shot('02-region', 5)
tap_text('Дніпропетровська')
tap_text('Далі', exact=True)
shot('03-group', 3)
tap_text('Не знаю свою чергу')
shot('04-picker', 15)
back(); time.sleep(2)
tap_text('4.1', exact=True)
shot('05-group-picked')
tap_text('Далі', exact=True)
shot('06-notify', 2)
tap_text('Почати', exact=True)
for i in range(4):
    shot(f'07-guide-{i+1}', 3)
    tap_text('Почати' if i == 3 else 'Далі', exact=True)
shot('08-home', 5)
swipe_up(); shot('09-home-scrolled', 2)
tap_text('Карта', exact=True)
shot('10-map-intro', 15)
tap_text('Зрозуміло', exact=True)
shot('11-map', 3)
tap_text('Налаштування', exact=True)
shot('12-settings', 3)
swipe_up(); shot('13-settings-2', 2)
# The "Що далі" home view: scroll the view picker sideways, pick it, look at home.
for _ in range(4):
    b = find('Кільце доби')
    if b: break
    swipe_up(); time.sleep(1)
if b:
    y = (b[1] + b[3]) // 2
    sh('shell', 'input', 'swipe', '900', str(y), '150', str(y), '400'); time.sleep(1)
    tap_text('Що далі', exact=True)
tap_text('Головна', exact=True)
shot('14-home-agenda', 3)
swipe_up(); shot('15-home-agenda-2', 2)
tap_text('Додати', exact=True)
shot('16-place-editor', 3)
crashlog()
