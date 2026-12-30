"""Télécharge l'image principale (Wikidata P18, fichier Wikimedia Commons) de chaque article de outils/titres.json.
Usage : python3 outils/images.py   Reprend où il s'était arrêté. Relancer ensuite outils/banque.py."""
import json, os, re, sys, time, hashlib, html, io, urllib.parse, urllib.request
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = None
ici = os.path.dirname(os.path.abspath(__file__)); dest = ici + "/../app/images"; os.makedirs(dest, exist_ok=True)
AGENT = {"User-Agent": "SoireeJeuxFamille/1.0 (usage prive, telechargement unique)"}
def lire(url, essais=25):
    for essai in range(essais):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503) or (essai == essais - 1 and essais < 9): raise
            att = min(60, float(e.headers.get("Retry-After") or 15)) + 1; print(f"  {e.code}, attente {att:.0f} s", flush=True); time.sleep(att)
    raise RuntimeError("abandon " + url)
def api(hote, **p): return json.loads(lire(f"https://{hote}/w/api.php?" + urllib.parse.urlencode({"format": "json", "formatversion": 2, **p})))
propre = lambda v: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", v or ""))).strip()[:60]
def charger(n): return json.load(open(f"{ici}/{n}.json")) if os.path.exists(f"{ici}/{n}.json") else {}
def garder(n, d): json.dump(d, open(f"{ici}/{n}.json", "w"), ensure_ascii=False, indent=0, sort_keys=True)
titres = sorted({*json.load(open(ici + "/titres.json")).values()}); choisies = charger("images-choisies")  # titre -> fichier Commons imposé, "" = aucune image
# 1. Article -> fichier (gardé dans commons.json), 2. crédits, 3. téléchargement. Chaque étape reprend où elle s'était arrêtée.
C = charger("commons"); C.setdefault("fichiers", {}); C.setdefault("credits", {})
reste = [t for t in titres if t not in C["fichiers"] and t not in choisies]
for i in range(0, len(reste), 50):
    lot = reste[i:i + 50]; r = api("www.wikidata.org", action="wbgetentities", sites="frwiki", titles="|".join(lot), props="claims|sitelinks", sitefilter="frwiki"); C["fichiers"].update({t: "" for t in lot})
    for e in r["entities"].values() if isinstance(r["entities"], dict) else r["entities"]:
        t = e.get("sitelinks", {}).get("frwiki", {}).get("title"); c = e.get("claims", {}); c = c.get("P18", []) if isinstance(c, dict) else []
        c = [x for x in sorted(c, key=lambda x: x["rank"] != "preferred") if "datavalue" in x["mainsnak"]]
        if t and c: C["fichiers"][t] = c[0]["mainsnak"]["datavalue"]["value"]
    garder("commons", C); print("articles", i + len(lot), "/", len(reste), flush=True); time.sleep(1.5)
# Articles introuvables sous leur titre français : même recherche avec le titre anglais de alias.json.
alias = {t: a for t, a in charger("alias").items() if t in titres and not C["fichiers"].get(t) and t not in choisies and t not in C.get("essayes", [])}
for i in range(0, len(alias), 50):
    lot = sorted(set(alias.values()))[i:i + 50]
    if not lot: break
    r = api("www.wikidata.org", action="wbgetentities", sites="enwiki", titles="|".join(lot), props="claims|sitelinks", sitefilter="enwiki")
    for e in r["entities"].values() if isinstance(r["entities"], dict) else r["entities"]:
        a = e.get("sitelinks", {}).get("enwiki", {}).get("title"); c = e.get("claims", {}); c = c.get("P18", []) if isinstance(c, dict) else []
        for t in [t for t, x in alias.items() if x == a and c]: C["fichiers"][t] = c[0]["mainsnak"]["datavalue"]["value"]
    garder("commons", C); print("alias", i + len(lot), flush=True); time.sleep(1.5)
C["essayes"] = sorted({*C.get("essayes", []), *alias}); garder("commons", C)
F = {t: choisies.get(t, C["fichiers"].get(t, "")) for t in titres}
noms = sorted({f.replace("_", " ") for f in F.values() if f} - set(C["credits"]))
for i in range(0, len(noms), 50):
    lot = noms[i:i + 50]; r = api("commons.wikimedia.org", action="query", titles="|".join("File:" + n for n in lot), prop="imageinfo", iiprop="extmetadata", iiextmetadatafilter="Artist|LicenseShortName")
    for p in r["query"]["pages"]:
        m = (p.get("imageinfo") or [{}])[0].get("extmetadata", {}); C["credits"][p["title"].split(":", 1)[1]] = ", ".join(x for x in (propre(m.get("Artist", {}).get("value")), propre(m.get("LicenseShortName", {}).get("value"))) if x)
    garder("commons", C); print("crédits", i + len(lot), "/", len(noms), flush=True); time.sleep(1.5)
# Wikimedia limite les robots : on suit la cadence demandée, les jeux les plus illustrés d'abord.
ordre = {t: k for k, t in reversed(list(enumerate(json.load(open(ici + "/titres.json")).values())))}
rang = json.load(open(ici + "/titres.json")); prio = {}
for i, t in rang.items(): prio[t] = min(prio.get(t, 9), {"c": 0, "p": 1, "f": 2, "b": 3}.get(i[0], 4))
for tour in range(2):  # plusieurs passages : une image refusée une fois passe souvent au suivant
    fait, manque = {}, []
    for k, (t, n) in enumerate(sorted(F.items(), key=lambda x: (prio[x[0]], ordre[x[0]]))):
        if not n: manque.append(t); continue
        n = n.replace("_", " "); u = n.replace(" ", "_"); m = hashlib.md5(u.encode()).hexdigest(); f = hashlib.sha1(n.encode()).hexdigest()[:10] + ".webp"; q = urllib.parse.quote(u); racine = "https://thumb.wikimedia.org/wikipedia/commons/thumb/"
        if not os.path.exists(f"{dest}/{f}"):
            suf = ".png" if u.lower().endswith(".svg") else ".jpg" if u.lower().endswith((".tif", ".tiff")) else ""
            try:
                d = None
                for taille in (960, 500, 330):  # un original plus petit que la vignette demandée est refusé
                    try: d = lire(f"{racine}{m[0]}/{m[:2]}/{q}/{'lossy-page1-' if suf == '.jpg' else ''}{taille}px-{q}{suf}", 3); break
                    except urllib.error.HTTPError as e:
                        if e.code == 429 or taille == 330: raise
                im = ImageOps.exif_transpose(Image.open(io.BytesIO(d))).convert("RGBA"); fond = Image.new("RGB", im.size, "white"); fond.paste(im, mask=im.split()[3])
                fond.thumbnail((960, 800)); fond.save(f"{dest}/{f}", "WEBP", quality=74, method=4); time.sleep(0.3)
            except Exception as x: manque.append(f"{t} : {n} ({x})"); continue
        fait[t] = {"f": f, "c": C["credits"].get(n, "Wikimedia Commons"), "s": n}
        garder("images", fait)
        if k % 20 == 0: print("images", k, "/", len(F), "gardées", len(fait), flush=True)
    if len(manque) == sum(not n for n in F.values()): break
garder("images", fait); print(len(fait), "images. SANS IMAGE :", manque)
