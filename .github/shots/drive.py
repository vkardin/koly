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
def tap_text(text, exact=False, tries=3):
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
crashlog_early=1
sh('emu','geo','fix','33.3876','47.9093')
shot('00-start')
def crashlog():
    with open(f'{OUT}/crash.txt', 'w') as f:
        f.write(sh('logcat', '-d', '-b', 'crash'))
        f.write(sh('logcat', '-d', '-s', 'AndroidRuntime:E'))
crashlog()
crashlog()
log=sh('logcat','-d','-b','crash')
if 'FATAL' in log:
    print(log[:6000], flush=True); sys.exit(1)
tap_text('Українська', exact=True); time.sleep(3)
tap_text('Далі', exact=True); time.sleep(5)
tap_text('Дніпропетровська'); tap_text('Далі', exact=True); time.sleep(3)
tap_text('4.1', exact=True); tap_text('Далі', exact=True); time.sleep(2)
tap_text('Почати', exact=True)
for i in range(4):
    if i == 1: shot('01-guide-day', 2)
    time.sleep(1); tap_text('Почати' if i == 3 else 'Далі', exact=True)
shot('02-home', 5)
def view(name, file):
    tap_text('Налаштування', exact=True); time.sleep(2)
    for _ in range(5):
        sh('shell', 'input', 'swipe', '540', '900', '540', '1700', '300')
    for _ in range(5):
        if find(name): break
        b = find('Картка і смуга') or find('Кільце доби') or find('Усі місця списком') or find('Докладно') or find('Що далі')
        if b:
            y = (b[1] + b[3]) // 2
            sh('shell', 'input', 'swipe', '900', str(y), '250', str(y), '400')
        else:
            sh('shell', 'input', 'swipe', '540', '1500', '540', '1100', '400')
        time.sleep(1)
    tap_text(name, exact=True)
    if file == '03-details': shot('03a-settings', 1)
    tap_text('Головна', exact=True); shot(file, 3)
view('Докладно', '03-details'); swipe_up(); shot('04-details-2', 1)
view('Кільце доби', '05-ring'); view('Що далі', '06-agenda'); view('Усі місця списком', '07-list')
tap_text('Карта', exact=True); time.sleep(25)
shot('08-map-intro')
tap_text('Зрозуміло', exact=True); shot('09-map', 4)
tap_text('Показати інший час'); shot('10-map-time', 3)
sh('shell', 'input', 'tap', '888', '981'); shot('11-map-card', 3)
crashlog()
