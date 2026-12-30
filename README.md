# Soirée jeux

Site privé pour préparer et animer des soirées jeux en famille : création sur ordinateur, écran TV façon plateau télé, télécommande sur téléphone.

## En ligne

Adresse prévue : https://jeux.ggz.ovh. Deployer construit l'image et suit `deploy/application.json` (port interne 3700, projet Compose `application-soireejeux`).

- `serveur/serveur.mjs` sert `app/`, garde les soirées, reçoit les images, vidéos et MP3, et relie la TV et le téléphone. Aucune dépendance npm.
- **Mot de passe** : un seul pour toute la famille, demandé une fois par appareil et valable un an. Il est créé au premier démarrage dans le volume, comme la clé de session ; aucun des deux n'est dans le dépôt.
  - Le lire : `docker exec application-soireejeux_web_1 cat /data/mot-de-passe`
  - Le changer : `docker exec -it application-soireejeux_web_1 sh -c 'read -r m && echo "$m" > /data/mot-de-passe'`, puis `docker restart application-soireejeux_web_1`. Tous les appareils sont alors déconnectés.
- **Données** : tout est dans le volume `application-soireejeux_donnees`, conservé d'une version à l'autre. Il n'est pas sauvegardé par l'application. Fichiers envoyés : 32 Mo chacun, 5 Go en tout.
- **En local** : `node serveur/serveur.mjs`, puis http://localhost:3000. Les données vont dans `donnees-serveur/`, hors dépôt. Avec `?simulation`, la page garde tout dans le navigateur, sans temps réel entre appareils.

Détails et choix techniques : [HEBERGEMENT.md](HEBERGEMENT.md).

## L'application : `app/`

Sans étape de build. Trois interfaces dans une page : création (`#creation`, `#soiree-<id>`), écran TV (`#tv`), télécommande (`#telecommande`).

- `jeux.js` : modèle, points, déroulé et `vueTv()`, qui décide de ce que la TV affiche. Aucune dépendance au navigateur.
- `plateforme.js` : stockage, temps réel, médias et génération. Seul fichier lié à l'hébergement (serveur du site, artefact Claude ou `?simulation`).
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

Tests (demandent Playwright et Chromium), tous d'un coup avec `npm test` : `node test/regles.mjs`, `node test/app.mjs`, `node test/jeux.mjs`, `node test/images.mjs` et `node test/serveur.mjs`. Les quatre premiers tournent en simulation, le dernier avec le vrai serveur.
