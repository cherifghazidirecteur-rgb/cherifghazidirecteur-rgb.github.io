import subprocess as S,re,time,os,sys
R=os.path.dirname(os.path.abspath(__file__));O=os.path.join(R,'sortie');os.makedirs(O,exist_ok=True);J=open(O+'/journal.txt','w');P='tn.cherifapps.soie';n=[0]
def dit(*a):print(*a,flush=True);print(*a,file=J,flush=True)
def adb(*a,t=60,b=False):
    try:r=S.run(['adb',*a],capture_output=True,timeout=t);return r.stdout if b else (r.stdout+r.stderr).decode(errors='replace')
    except S.TimeoutExpired:return b'' if b else 'DELAI'
def sh(c,t=60):return adb('shell',c,t=t)
def photo(k):n[0]+=1;d=adb('exec-out','screencap','-p',b=True);open(f'{O}/{n[0]:02d}-{k}.png','wb').write(d)
def arbre():
    for i in range(4):
        sh('uiautomator dump /sdcard/u.xml',40);x=adb('exec-out','cat','/sdcard/u.xml')
        if '<node' in x:return x
        time.sleep(1.5)
    return ''
def cherche(t):
    x=arbre()
    if "isn&apos;t responding" in x or "isn't responding" in x:
        dit('fenetre systeme fermee',re.findall(r'text="([^"]*respond[^"]*)',x));m=re.search(r'text="Wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]',x)
        if m:a=list(map(int,m.groups()));sh(f'input tap {(a[0]+a[2])//2} {(a[1]+a[3])//2}');time.sleep(2);x=arbre()
    if not x:dit('arbre vide',sh('uiautomator dump /sdcard/u.xml',40)[-200:])
    for m in re.finditer(r'<node [^>]*>',x):
        g=m[0];tx=[re.search(r' text="([^"]*)"',g)[1],re.search(r'content-desc="([^"]*)"',g)[1]]
        if any(z and re.search(t,z,re.I) for z in tx):
            b=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',g).groups()))
            if b[2]>b[0] and b[3]>b[1]:return (b[0]+b[2])//2,(b[1]+b[3])//2
def tape(t,w=2.5,e=12):
    f=time.time()+e
    while time.time()<f:
        p=cherche(t)
        if p:sh(f'input tap {p[0]} {p[1]}');time.sleep(w);return True
        time.sleep(1)
    dit('INTROUVABLE',t);return False
def vois(t,e=25):
    f=time.time()+e
    while time.time()<f:
        if cherche(t):return True
        time.sleep(1.5)
    return False
def ok(k,c):dit(('ok    ' if c else 'ECHEC ')+k)
dit(sh('getprop ro.build.version.release'),sh('dumpsys package com.google.android.webview | grep -m1 versionName'),sh('dumpsys package com.android.webview | grep -m1 versionName'),sh('wm size'))
adb('root');time.sleep(3);sh('settings put global hide_error_dialogs 1');time.sleep(45);sh('settings put global window_animation_scale 1');sh('cmd uimode night no');sh('mkdir -p /sdcard/Pictures/Screenshots')
for f in('capture facture.png','Screenshot_20261227-183012.png','arabe.png'):adb('push',f'{R}/tf/{f}','/sdcard/Pictures/Screenshots/'+f.replace(' ','_'))
sh('content call --uri content://media --method scan_volume --arg external_primary',90);time.sleep(4)
dit(adb('install','-r',R+'/Soie.apk',t=180).strip());adb('logcat','-c');sh(f'am start -W -n {P}/.Accueil',60);time.sleep(9);photo('depart')
ok('démarre',vois('^Commencer'));tape('^Commencer',4);photo('accueil');tape('Oui, les montrer',3);photo('permission');tape('Allow all|^Allow$|Tout autoriser|^Autoriser$',4);photo('captures')
ok('page des captures',vois(('Garder|Choisir des captures')));tape('Toutes',1.5);tape('Garder 3 captures',6);photo('ajout');time.sleep(45);photo('lues');x=arbre();ok('texte lu et classé','Facture internet' in x and 'Tajine malsouka' in x)
tape('le 11 janvier|janvier, 18',3);photo('rappel');tape('^Allow$|Autoriser',2.5);photo('apres-rappel');dit(sh(f"dumpsys alarm | grep -A3 '{P}' | head -12"));ok('alarme posée',P in sh(f"dumpsys alarm | grep '{P}'"))
tape('Terminé',4);photo('tissus');sh('input tap 300 420');time.sleep(3);photo('ouvert');sh('input swipe 700 900 150 920 160');time.sleep(2);photo('carte-suivante')
tape('Plus tard',3);photo('quand');tape('Dans une heure',3);photo('dans-une-heure');sh('input keyevent 3');time.sleep(2)
ms=int(sh('date +%s').strip().split()[-1])*1000+3660*1000;dit(sh(f'cmd alarm set-time {ms}'));time.sleep(8);no=sh('dumpsys notification --noredact',60);ok('le rappel sonne',f'pkg={P}' in no);sh('cmd statusbar expand-notifications');time.sleep(3);photo('notification')
tape('fait|Done|C.est fait',3);photo('apres-fait');sh('cmd statusbar collapse');time.sleep(1)
adb('push',f'{R}/tf/capture facture.png','/sdcard/Pictures/Screenshots/Screenshot_nouvelle.png');sh('content call --uri content://media --method scan_volume --arg external_primary',90);time.sleep(22);no=sh('dumpsys notification --noredact',60);ok('nouvelle capture proposée','captures' in no and 'garder' in no);sh('cmd statusbar expand-notifications');time.sleep(3);photo('nouvelle-capture');sh('cmd statusbar collapse')
sh(f"am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'https://exemple.tn/robe idee' -n {P}/.Accueil");time.sleep(5);photo('partage-recu');ok('partage reçu',vois('idee|exemple'));sh('input keyevent 4');time.sleep(2);sh('input keyevent 4');time.sleep(2);photo('retour')
sh(f'am force-stop {P}');sh(f'am start -W -n {P}/.Accueil');time.sleep(7);photo('relance');ok('tout est gardé',vois('Papiers') and not cherche('^Commencer'))
tape('Réglages',3);photo('reglages');tape('Sidi Bou',2.5);tape('^Tissus|Tissus',3);photo('sidibou');tape('Chercher',3);photo('chercher');sh('input tap 400 420');time.sleep(2);sh('input text semoule');time.sleep(3);photo('clavier');sh('input keyevent 4');time.sleep(1.5);photo('clavier-ferme')
sh('settings put system accelerometer_rotation 0');sh('settings put system user_rotation 1');time.sleep(3);photo('paysage');sh('settings put system user_rotation 0');time.sleep(3)
dit(sh(f'dumpsys gfxinfo {P} | grep -E "Total frames|Janky|percentile" | head -8'));dit('singe',sh(f'monkey -p {P} --pct-syskeys 0 --pct-appswitch 0 --throttle 45 -s 7 4000',400)[-300:]);time.sleep(3);photo('apres-singe');ok('vivante après 4000 gestes',P in sh(f'pidof {P} && echo {P}'))
lg=adb('logcat','-d',t=90);open(O+'/logcat.txt','w').write('\n'.join(l for l in lg.splitlines() if re.search(r'chromium|AndroidRuntime|cherifapps|FATAL|ANR',l))[-90000:]);ok('aucun plantage',f'Process: {P}' not in lg);dit('ERREURS JS',[l[-260:] for l in lg.splitlines() if 'CONSOLE' in l and 'cherif' not in l][:15])
