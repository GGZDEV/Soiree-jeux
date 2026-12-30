"""Regroupe app/images en lots de 12 pour l'artefact Claude (publier 800 fichiers un par un serait trop long).
Usage : python3 -I outils/lots.py   Écrit lots/ (hors dépôt), à publier sous images/. Inutile sur un hébergement classique."""
import base64, json, os
ici = os.path.dirname(os.path.abspath(__file__)); src, dest = ici + "/../app/images/", ici + "/../lots/"; os.makedirs(dest, exist_ok=True)
noms = sorted(os.listdir(src)); json.dump({n: k // 12 for k, n in enumerate(noms)}, open(dest + "lots.json", "w"))
for k in range(0, len(noms), 12): json.dump({n: base64.b64encode(open(src + n, "rb").read()).decode() for n in noms[k:k + 12]}, open(f"{dest}lot-{k // 12}.json", "w"))
print(len(noms), "images,", (len(noms) + 11) // 12, "lots")
