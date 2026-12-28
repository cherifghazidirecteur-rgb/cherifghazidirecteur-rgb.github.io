import os,hashlib,urllib.request,json
from playwright.sync_api import sync_playwright
U='https://cherifghazidirecteur-rgb.github.io/soie/';O=os.path.dirname(os.path.abspath(__file__))+'/sortie';os.makedirs(O,exist_ok=True);J=open(O+'/enligne.txt','w')
def dit(*a):print(*a,flush=True);print(*a,file=J,flush=True)
r=urllib.request.urlopen(U+'soie.apk');d=r.read();dit('apk',r.status,r.headers.get('content-type'),len(d),hashlib.sha256(d).hexdigest())
with sync_playwright() as p:
    for n,dev in (('chromium','Pixel 7'),('webkit','iPhone 15')):
        b=getattr(p,n).launch();c=b.new_context(**p.devices[dev],locale='fr-FR');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]));g.on('requestfailed',lambda q:er.append('raté '+q.url))
        try:
            g.goto(U);g.wait_for_function('document.body.dataset.pret',timeout=60000);g.wait_for_timeout(2500);g.screenshot(path=f'{O}/{n}-installer.png');dit(n,'page',g.title(),g.evaluate("document.querySelector('h1').textContent"))
            g.get_by_role('button',name='Essayer ici').click();g.wait_for_timeout(900);g.get_by_role('button',name='Essayer avec des exemples').click();g.wait_for_timeout(9000);dit(n,'exemples',g.evaluate('__soie.L.length'))
            dit(n,'gardé hors ligne',g.evaluate("caches.keys().then(async k=>k.length?(await (await caches.open(k[0])).keys()).length:0)"));er2=list(er)
            c.set_offline(True)
            try:g.goto(U+'?app');g.wait_for_function('document.body.dataset.pret',timeout=20000);g.wait_for_timeout(2500);dit(n,'sans internet, captures',g.evaluate('__soie.L.length'));g.screenshot(path=f'{O}/{n}-hors-ligne.png')
            except Exception as e:dit(n,'hors ligne',str(e)[:200])
            dit(n,'erreurs',er2)
        except Exception as e:dit(n,'ECHEC',str(e)[:300])
        b.close()
