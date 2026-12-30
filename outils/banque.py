"""Assemble app/donnees/banque.json. Usage : python3 -I outils/banque.py <dossier des sources téléchargées>
Sources attendues : matthieucrny_famille-en-or-game, AS0-69_famille-en-or, Baptiste44110_FamilleEnOr, oq (Zeuh/OpenQuizzDB)."""
import urllib.parse, json, re, glob, hashlib, sys, os, importlib.util
ici = os.path.dirname(os.path.abspath(__file__)); src = sys.argv[1]
sp = importlib.util.spec_from_file_location("contenus", ici + "/contenus.py"); C = importlib.util.module_from_spec(sp); sp.loader.exec_module(C)
def module(n):
    sp = importlib.util.spec_from_file_location(n, f"{ici}/{n}.py"); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
SOND, PLUS, ILLU = module("sondages").SONDAGES, module("proche").PROCHE, module("illustrations")
B = {k: [] for k in ("famille", "quiz", "proche", "ordre", "fausse", "carte", "blind", "pub")}; vus = set()
norm = lambda t: re.sub(r"[^a-z0-9]+", " ", t.lower().translate(str.maketrans("éèêëàâäîïôöùûüçœ", "eeeeaaaiioouuuco"))).strip()
def ajoute(jeu, cat, d, cle=None):
    k = jeu + norm(cle or d.get("q") or d["titre"])
    if k in vus: return
    vus.add(k); B[jeu].append({"id": jeu[0] + hashlib.sha1(k.encode()).hexdigest()[:7], "c": cat, **d})
maj = lambda t: t[:1].upper() + t[1:]
def fam(cat, q, r, s): ajoute("famille", cat, {"q": maj(q.strip().rstrip(".")), "r": [[maj(t), p] for t, p in r[:7]], "s": s})

for cat, t in [*C.US.items(), *SOND.items()]:
    for l in C.lignes(t):
        q, r = l.split(" | "); fam(cat, q, [(m[1], int(m[2])) for m in re.finditer(r"(.+?) (\d+)(?:, |$)", r)], "sondage")
s = open(src + "/Baptiste44110_FamilleEnOr/data.js").read()
for m in re.finditer(r'question: "([^"]+)",\s*answers: \[(.*?)\]', s, re.S):
    if "gros mot" in m[1]: continue
    r = [(a[1], int(a[2])) for a in re.finditer(r'text: "([^"]+)", votes: (\d+)', m[2])]; r = [x for x in r if x[1] > 1][:6]
    if len(r) >= 4: fam("Quotidien", m[1], r, "sondage")
T = {"Vie quotidienne": "Quotidien", "Cuisine & gourmandise": "Cuisine", "Cinéma & séries": "Cinéma et musique", "Musique": "Cinéma et musique", "Sport": "Loisirs", "Voyages & vacances": "Loisirs", "Amour & couple": "Amour", "Enfance & école": "Enfance", "Animaux": "Animaux", "Travail & bureau": "Travail", "Soirées & fêtes": "Fêtes", "High-tech & réseaux": "Quotidien"}
s = open(src + "/matthieucrny_famille-en-or-game/index.html").read(); i = s.index("const THEMES = ["); s = s[i:s.index("\n];", i)]
for m in re.finditer(r'\{ nom: "([^"]+)"|\{ q: "((?:[^"\\]|\\.)*)",\s*r: (\[\[.*?\]\])', s, re.S):
    if m[1]: th = T[m[1]]
    else: fam(th, m[2], json.loads(m[3]), "estimé")
T = {"general": "Quotidien", "alimentation": "Cuisine", "travail": "Travail", "loisirs": "Loisirs", "famille": "Quotidien", "voyages": "Loisirs", "technologie": "Quotidien", "animaux": "Animaux", "ecole": "Enfance"}
for q in json.load(open(src + "/AS0-69_famille-en-or/content/famille-en-or.json"))["questions"]:
    if q["category"] in T and not re.search(r"Aïd|ramadan|halal|mosqu|prière|islam|coran|animal de compagnie|thé|hijab|voile|Mecque", json.dumps(q, ensure_ascii=False), re.I) and len(q["answers"]) >= 5:
        fam(T[q["category"]], q["prompt"], [(a["text"], a["points"]) for a in q["answers"]], "estimé")

THEMES = {
 "Culture générale": "Culture générale|Culture en vrac|Culture internationale|Culture et personnalités|Culture jeune|Incollable|Questions de nombres|Trouvez le nombre|Expressions connues|Couleurs|Haut en couleur|Prénoms célèbres|Inventions|Objets et instruments|Unités de mesure|Mystères du monde|Orthoquizz|Les cheveux|Les mamans|Personnages imaginaires|Joyeux Noël|Mots croisés",
 "Animaux et nature": "Animaux|Nos amis les chats|Chevaux|Oiseaux|Abeilles|Fourmis|Faune et flore|Volcans|Autour de la neige|Cactus",
 "Cinéma et télé": "Comédies|Petits secrets du cinéma|Le Roi Lion|Star Wars|Héros de Star Wars|Harry Potter|Les Visiteurs|Toy Story|Jurassic Park|Jeunesse et dessins|Fiction pour tous|Tintin|Bob l'éponge|Game of Thrones|Breaking Bad|La Casa|Animateurs télé|Le Grand Bleu|Cérémonie des César|Le Cinquième|Pokemon",
 "Musique": "Variété française|Chanteurs internationaux|Tubes disco|Groupes eighties|Johnny Hallyday|France Gall|Instruments de musique|Britney",
 "Géographie": "Géo pour tous|Villes du monde|Surnoms des villes|Monuments du monde|Sites touristiques|Bretagne|Italie|Canada|Belgique|Royaume-Uni|Méditerranée|Mont Saint-Michel|Musée du Louvre|Rome|Nice|Périgord",
 "Histoire": "Histoire de France|Histoire politique|Grandes dates|Égypte ancienne|Gladiateurs|Guerres et batailles|Châteaux",
 "Cuisine": "Gastronomie|Fromages de France|Déjeuner du matin|Boissons sans alcool|Garçon un café|Herbes et épices|Pomme de terre|Pommes|Coca-Cola|Eaux minérales",
 "Sport": "Sports|Jeux olympiques|Tennis|Sur le court|Foot 1990|Foot 2000|Foot 2010",
}
TROP = re.compile(r"porno|sexe|nue?s?\b|viol|suicid|playboy|drogue|cocaïne|actuel(lement)?|cette année|récemment|en 20(18|19|2\d)", re.I)
for f in sorted(glob.glob(src + "/oq/data/*.json")):
    try: d = json.loads(open(f, encoding="utf-8").read(), strict=False)
    except Exception: continue
    cat = next((c for c, p in THEMES.items() if re.match(p, d["thème"])), None)
    if not cat or not isinstance(d["quizz"], dict): continue
    facile = int(str(d.get("difficulté", 3))[0]) <= 3
    for niveau, n in (("débutant", 1), ("confirmé", 2)):
        for q in d["quizz"].get(niveau, []):
            t, p, r = re.sub(r"(?<![\w'])'([^']+(?:'[a-zà-ÿ][^']*)*)'(?![\w])", r"« \1 »", q["question"].strip()), [str(x).strip() for x in q["propositions"]], str(q["réponse"]).strip()
            if r not in p or len(set(p)) != 4 or len(t) > 105 or max(map(len, p)) > 30 or TROP.search(t + r): continue
            a = q.get("anecdote", "").strip()
            ajoute("quiz", cat, {"q": t, "r": [r] + [x for x in p if x != r], "n": n if facile else 2, **({"a": a} if 0 < len(a) <= 150 else {})})

nb = lambda v: float(v.replace(",", ".")) if "," in v else int(v)
for k, t in C.PROCHE.items():
    cat, u = k.split("|")
    for l in C.lignes(t):
        q, v = l.rsplit("|", 1)
        if cat == "Calories": ajoute("proche", cat, {"q": "Combien de kcal ? " + q, "v": nb(v), "u": u, "t": "calories"})
        elif u == "kg": ajoute("proche", cat, {"q": q, "v": nb(v), "u": u, "t": "poids"}, q + v)
        else: ajoute("proche", cat, {"q": ("En quelle année ? " if "année" in cat else "") + q, "v": nb(v), "u": ""})
for cat, t in PLUS.items():
    for l in C.lignes(t):
        q, v, w, a = l.split("|"); cal = cat == "Calories"
        ajoute("proche", cat, {"q": ("En quelle année ? " if "année" in cat else "Combien de kcal ? " if cal else "") + q, "v": nb(v), "u": "kcal" if cal else "", **({"t": "calories"} if cal else {}), **({"a": a} if a else {}), **({"w": w} if w else {})})
for cat, t in C.ORDRE.items():
    for l in C.lignes(t):
        q, e = l.split(" | "); ajoute("ordre", cat, {"q": q, "e": [(x.split("=") + [""])[:2] for x in re.split(r", (?=[A-ZÉÀL])", e)]}, l)
for cat, t in C.FAUSSE.items():
    for l in C.lignes(t): q, r = l.split("|"); ajoute("fausse", cat, {"q": q, "v": r})
for cat, t in C.CARTE.items():
    for l in C.lignes(t): q, n, la, lo = l.split("|"); ajoute("carte", cat, {"q": "Où se trouve" + ("nt " if q.startswith(("les ",)) else " ") + q + " ?", "l": [n, float(la), float(lo)]})
for cat, t in C.BLIND.items():
    for l in C.lignes(t): ti, a = l.split("|"); ajoute("blind", cat, {"titre": ti, "artiste": a}, l)
if os.path.exists(ici + "/pubs.json"):
    for p in json.load(open(ici + "/pubs.json")): ajoute("pub", p["c"], {k: p[k] for k in ("titre", "yt", "d", "x", "a") if p.get(k) not in (None, "")}, p["titre"] + p["yt"])
# Illustrations : l'article Wikipédia de chaque réponse, puis l'image déjà téléchargée par outils/images.py
for jeu, l in B.items():
    for x in l:
        w = x.pop("w", None) or ILLU.titre(jeu, x)
        if w: x["w"] = w
json.dump({x["id"]: x["w"] for l in B.values() for x in l if "w" in x}, open(ici + "/titres.json", "w"), ensure_ascii=False, indent=0)
lire = lambda n: json.load(open(f"{ici}/{n}.json")) if os.path.exists(f"{ici}/{n}.json") else {}
images, commons, choisies = lire("images"), lire("commons") or {"fichiers": {}, "credits": {}}, lire("images-choisies")
def illustration(t):
    """[fichier livré avec le site ou "", crédit, chemin Wikimedia]. Sans fichier livré, l'image vient de Wikimedia quand l'hébergement le permet."""
    n = choisies.get(t, commons["fichiers"].get(t, "")).replace("_", " ")
    if not n or re.search(r"\.(tiff?|pdf|djvu|webm|ogv)$", n, re.I): return None
    u = n.replace(" ", "_"); h = hashlib.md5(u.encode()).hexdigest(); q = urllib.parse.quote(u)
    f = images[t]["f"] if t in images and images[t]["s"] == n else ""
    return [f, re.sub("Public domain", "domaine public", re.sub(r"(?:Unknown author)+", "Auteur inconnu", commons["credits"].get(n, "Wikimedia Commons"))), *([] if f else [f"{h[0]}/{h[:2]}/{q}/960px-{q}" + (".png" if u.lower().endswith(".svg") else "")])]
index = {}
for l in B.values():
    for x in l:
        t = x.pop("w", None); i = t and illustration(t)
        if i: x["i"] = i; index[t] = [t, *i]
json.dump(sorted(index.values()), open(ici + "/../app/donnees/images.json", "w"), ensure_ascii=False, separators=(",", ":"))
def propre(v):  # la source du quiz a perdu ses « œ » dans un mauvais encodage
    if isinstance(v, str): return re.sub(r"[\x80-\x9f]", lambda m: bytes([ord(m[0])]).decode("cp1252", "ignore"), v)
    return [propre(x) for x in v] if isinstance(v, list) else {k: propre(x) for k, x in v.items()} if isinstance(v, dict) else v
B = propre(B)
with open(ici + "/../app/donnees/banque.json", "w") as f:
    f.write("{\n" + ",\n".join(json.dumps(k) + ":[\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in v) + "\n]" for k, v in B.items()) + "\n}\n")
print("illustrées (dont livrées) :", {k: (sum("i" in x for x in v), sum(bool(x.get("i", [""])[0]) for x in v)) for k, v in B.items()})
from collections import Counter
for k, v in B.items(): print(k, len(v), dict(Counter(x["c"] for x in v)))
print("vrais sondages :", sum(x["s"] == "sondage" for x in B["famille"]))
