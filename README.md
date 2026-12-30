# Soirée jeux

Site pour préparer et animer des soirées jeux en famille : un écran TV, une télécommande sur téléphone et, bientôt, une interface de création.

## L'application : `app/`

Sans étape de build. Trois interfaces dans une page : création (`#creation`, `#soiree-<id>`), écran TV (`#tv`), télécommande (`#telecommande`).

- `jeux.js` : modèle, points, déroulé et `vueTv()`, qui décide de ce que la TV affiche. Aucune dépendance au navigateur.
- `plateforme.js` : stockage, temps réel, médias et génération. Seul fichier lié à l'hébergement (artefact Claude aujourd'hui, simulation locale en développement).
- `admin.js` : accueil, soirée express et soirées enregistrées.
- `studio.js` : création. Ma soirée à gauche, la banque à droite, chaque question se corrige directement sur le plateau.
- `video.js` : lecteur de « Devine la pub », fichier ou YouTube, avec le rideau et la coupure. YouTube est bloqué dans un artefact Claude (`youtubePossible`).
- `outils/lots.py` : images regroupées en lots, seulement pour l'artefact Claude.
- `banque.js` : pioche, tirage au hasard, questions déjà utilisées, lecture d'une liste collée.
- `plateau.js` : le décor à LED. `styles.js` : la couleur de chaque jeu, seule source.
- `telecommande.js`, `tv.js`, `carte.js`, `sons.js` : la partie.

## La banque : `app/donnees/banque.json`

Produite par `outils/banque.py`. Sources :

- famille en or, vrais sondages : 306 questions choisies et traduites de [ProtoQA](https://github.com/iesl/protoqa-data) (CC BY 4.0), dans `outils/sondages.py` ;
- au plus proche : écrites à la main dans `outils/proche.py`, avec l'article Wikipédia qui illustre chaque réponse ;
- pubs : `outils/pubs.json`, 113 liens YouTube. La coupure est fixée d'office 7 secondes avant la fin ;
- images : `app/images/`, prises sur Wikimedia Commons par `outils/images.py` (image principale de l'article sur Wikidata). Auteur et licence sont dans `app/donnees/images.json` et s'affichent sur l'image. `outils/images-choisies.json` permet d'en imposer une ;
- quiz : [OpenQuizzDB](https://www.openquizzdb.org) par Philippe Bresoux, licence CC BY-SA 4.0, copie [Zeuh/OpenQuizzDB](https://github.com/Zeuh/OpenQuizzDB) ;
- famille en or : panels de [matthieucrny](https://github.com/matthieucrny/famille-en-or-game), [AS0-69](https://github.com/AS0-69/famille-en-or) (points estimés) et [Baptiste44110](https://github.com/Baptiste44110/FamilleEnOr) (vrais votes), sans licence déclarée : usage privé uniquement ; vrais sondages américains adaptés de [speakacademyES](https://github.com/speakacademyES/family_feud) ;
- autres jeux : écrits pour ce projet dans `outils/contenus.py`.

Jeux : Au plus proche (classique, calories, poids), Culture générale, Le bon ordre, Une famille en or, Retrouve où c'est, La fausse réponse, Blind test, Devine la pub, Écran libre.

La carte est dessinée par `carte.js` à partir de `donnees/monde.json` : contours Natural Earth (domaine public), villes GeoNames (CC BY 4.0).

Les MP3 du blind test sont gardés dans le navigateur (IndexedDB) : l'écran TV doit être ouvert dans celui où ils ont été ajoutés. À remplacer par un stockage serveur dans `plateforme.js`.

Tests : `node test/regles.mjs`, `node test/app.mjs`, `node test/jeux.mjs` et `node test/images.mjs`.

## Prototype serveur : `src/` et `public/`

Page de test pour Cloudflare Workers : liaison par code, WebSocket, envoi et lecture de MP3 sur la TV. L'application n'y est pas encore branchée.

## Commandes

```
npm install
npm run dev      # site local sur http://localhost:8787
npm test         # test du prototype serveur, avec le site local lancé (demande Playwright)
npm run check    # types, et compatibilité ES5 de la page TV
npm run deploy   # mise en ligne
```
