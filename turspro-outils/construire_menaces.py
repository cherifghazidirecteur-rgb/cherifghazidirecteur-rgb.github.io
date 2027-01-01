"""
Construit chaque jour les listes de menaces de TursPro à partir de sources publiques :
- logiciels espions : AssoEchap/stalkerware-indicators (CC BY 4.0) ;
- sites d'hameçonnage actifs : Phishing-Database/Phishing.Database (MIT).
Sorties dans turspro/menaces/v1/ : index.json, apps.tsv, sites.bin (préfixes SHA-256 de 5 octets, triés).
"""
import datetime, hashlib, json, os, sys, urllib.error, urllib.request
import yaml

OUT = sys.argv[1] if len(sys.argv) > 1 else "turspro/menaces/v1"
SPY = "https://raw.githubusercontent.com/AssoEchap/stalkerware-indicators/master/ioc.yaml"
# Depuis le 22/12/2026 la liste n'est plus un seul fichier sur GitHub : adresse officielle, puis les morceaux en secours.
PHISH = "https://phish.co.za/latest/phishing-domains-ACTIVE.txt"
EMPREINTE = "https://raw.githubusercontent.com/Phishing-Database/checksums/refs/heads/master/phishing-domains-ACTIVE.txt.sha256"
MORCEAUX = "https://raw.githubusercontent.com/Phishing-Database/Phishing.Database/master/phishing-domains-ACTIVE/phishing-domains-ACTIVE{}.txt"
PREFIX = 5

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "TursPro-menaces/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()

def liste_sites():
    try:
        brut = get(PHISH)
        attendu = get(EMPREINTE).decode("ascii", "ignore").split()[0].lower()
        if hashlib.sha256(brut).hexdigest() == attendu:
            return brut
        print("Empreinte différente à l'adresse officielle : passage aux morceaux GitHub.")
    except Exception as e:
        print("Adresse officielle indisponible :", e)
    morceaux = []
    for n in range(1, 30):
        try:
            morceaux.append(get(MORCEAUX.format(n)))
        except urllib.error.HTTPError as e:
            if e.code == 404 and n > 1:
                break
            raise
    return b"".join(morceaux)

def main():
    os.makedirs(OUT, exist_ok=True)
    lines = []
    families = 0
    for e in yaml.safe_load(get(SPY)) or []:
        name = (e.get("name") or "Logiciel espion").replace("\t", " ").strip()
        kind = e.get("type") or "stalkerware"
        if kind not in ("stalkerware", "watchware"):
            continue
        families += 1
        for p in e.get("packages") or []:
            lines.append(f"pkg\t{p.strip()}\t{name}")
        for c in e.get("certificates") or []:
            lines.append(f"sha1\t{c.strip().lower()}\t{name}")
    lines = sorted(set(lines))
    apps = "\n".join(lines) + "\n"

    domains = set()
    for raw in liste_sites().decode("utf-8", "ignore").splitlines():
        d = raw.strip().lower()
        if not d or d.startswith("#") or " " in d or "." not in d:
            continue
        if d.startswith("www."):
            d = d[4:]
        domains.add(d)
    prefixes = sorted({hashlib.sha256(d.encode()).digest()[:PREFIX] for d in domains})
    sites = b"".join(prefixes)

    old = {}
    idx_path = os.path.join(OUT, "index.json")
    if os.path.exists(idx_path):
        old = json.load(open(idx_path))
    # Une source abîmée ou vidée ne doit jamais remplacer une bonne liste.
    for nom, neuf, avant in (("sites", len(prefixes), old.get("phishingSites", 0)), ("logiciels espions", len(lines), old.get("spywareIndicators", 0))):
        if neuf < 0.6 * avant:
            sys.exit(f"Liste « {nom} » anormalement courte ({neuf} au lieu de {avant}) : ancienne version gardée.")
    apps_hash = hashlib.sha256(apps.encode()).hexdigest()
    sites_hash = hashlib.sha256(sites).hexdigest()
    if old.get("appsSha256") == apps_hash and old.get("sitesSha256") == sites_hash:
        print("Aucun changement.")
        return
    now = datetime.datetime.now(datetime.timezone.utc)
    index = {
        "format": 1,
        "version": int(now.strftime("%Y%m%d%H%M")),
        "date": now.strftime("%Y-%m-%d"),
        "spywareFamilies": families,
        "spywareIndicators": len(lines),
        "phishingSites": len(prefixes),
        "prefixBytes": PREFIX,
        "appsSha256": apps_hash,
        "sitesSha256": sites_hash,
        "sources": [
            {"name": "Echap – stalkerware-indicators", "license": "CC BY 4.0", "url": "https://github.com/AssoEchap/stalkerware-indicators"},
            {"name": "Phishing Database", "license": "MIT", "url": "https://github.com/Phishing-Database/Phishing.Database"}
        ]
    }
    open(os.path.join(OUT, "apps.tsv"), "w", encoding="utf-8").write(apps)
    open(os.path.join(OUT, "sites.bin"), "wb").write(sites)
    json.dump(index, open(idx_path, "w"), indent=1)
    print(json.dumps(index, indent=1), "taille sites.bin :", len(sites))

if __name__ == "__main__":
    main()
