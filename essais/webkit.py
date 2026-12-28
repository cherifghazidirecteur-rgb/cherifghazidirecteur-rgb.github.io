import os,json,time
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.abspath(__file__));O=R+'/sortie';os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
    b=p.webkit.launch();d={**p.devices['iPhone 15'],'locale':'fr-FR','timezone_id':'Africa/Tunis'};c=b.new_context(**d);g=c.new_page();lg=open(O+'/console.txt','w');g.on('console',lambda m:print(m.type,m.text[:400],file=lg,flush=True));g.on('pageerror',lambda e:print('PAGE',str(e)[:500],file=lg,flush=True))
    g.goto('http://127.0.0.1:8123/');g.wait_for_timeout(2500);g.screenshot(path=O+'/00-installer.png');g.goto('http://127.0.0.1:8123/?app&auto');vu=0;t=time.time()
    while time.time()-t<240:
        l=[json.loads(x) for x in open(R+'/rapport.jsonl')] if os.path.exists(R+'/rapport.jsonl') else [];e=[x for x in l if x['n'].startswith('etape:')]
        if len(e)>vu:g.wait_for_timeout(1200);g.screenshot(path=f'{O}/{len(e):02d}-{e[-1]["n"][6:]}.png');vu=len(e)
        if any(x['n']=='FIN' for x in l):break
        g.wait_for_timeout(250)
    b.close()
