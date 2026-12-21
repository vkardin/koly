from playwright.sync_api import sync_playwright
import os
os.makedirs('out',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def view(name,lon,lat,z,lang='ru',click=False,w=412,h=860,q=None):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5); 
        c.add_init_script("localStorage.setItem('koly-map-intro','1');localStorage.setItem('koly-map-view',JSON.stringify({c:[%s,%s],z:%s}))"%(lon,lat,z))
        g=c.new_page(); g.on('pageerror',lambda e:print('PAGEERROR',e)); g.on('console',lambda m:print('CON',m.text[:200]) if m.type=='error' else None)
        g.goto('https://vkardin.github.io/koly/'+(lang+'/' if lang!='en' else '')); g.wait_for_timeout(5000); g.click('.pm-fs'); g.wait_for_timeout(9000)
        if q: g.fill('.pm-search input',q); g.wait_for_timeout(4000); print(q,'->',g.inner_text('.pm-results')); g.keyboard.press('Enter'); g.wait_for_timeout(6000)
        if click: g.mouse.click(w/2,h/2); g.wait_for_timeout(1500)
        g.screenshot(path=f'out/{name}.png'); c.close()
    view('1',33.4,48.2,7.4); view('2',30.10,49.80,14.8); view('3',22.29,48.62,15.3); view('4',33.39,47.91,15.4,q='кривой рог юбилейный 12'); view('5',24.71,48.92,15.2,'uk')
    b.close()
