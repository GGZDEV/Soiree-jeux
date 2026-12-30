# Héberger Soirée jeux

Ce document s'adresse à l'application ou à la personne qui met le site en ligne. Tout ce qui est décrit comme « fait » est dans le dépôt et testé en simulation. Le serveur est **à écrire**.

## En bref

- **Fait** : toute l'interface, dans `app/`. Fichiers statiques, modules JavaScript, aucune compilation, aucune dépendance.
- **À faire** : un petit serveur qui sert `app/`, garde les soirées, relie la TV et le téléphone en temps réel, et stocke images, vidéos et MP3.
- **À modifier côté page** : seulement `app/plateforme.js`. Aucun autre fichier ne connaît l'hébergement.
- Langage et base de données libres. Une seule famille l'utilise : SQLite ou des fichiers JSON suffisent.

> **Piège** : servi tel quel, le site a l'air de marcher. Il passe en mode simulation, qui garde tout dans un seul navigateur : le téléphone ne pilotera pas la TV. Il faut remplacer `simulation()`.

## Ce que le propriétaire attend

1. Il prépare une soirée sur son ordinateur (`#creation`).
2. La TV affiche `#tv`. Elle ne montre jamais une réponse avant la révélation.
3. Il pilote tout depuis son iPhone (`#telecommande`), ouvert avec le QR code affiché sur la TV.
4. Les vidéos YouTube et les MP3 **se jouent sur la TV**, jamais sur le téléphone.
5. Une partie se reprend là où elle s'est arrêtée, même après un redémarrage du serveur.
6. Le site est privé.

## 1. Servir `app/`

- Servir le contenu de `app/` à une adresse en HTTPS, `index.html` à la racine. Les chemins sont relatifs : un sous-dossier marche s'il se termine par `/`.
- Types MIME : `.js` en `text/javascript`, `.webp` en `image/webp`, `.woff2` en `font/woff2`, `.json` en `application/json`.
- Mettre `Cache-Control: no-cache` sur le HTML, le JS, le CSS et `donnees/` : les noms de fichiers ne changent pas d'une version à l'autre. `images/` et `polices/` peuvent être gardés longtemps.
- Ne publier que `app/`. `outils/`, `test/` et les documents ne servent pas en ligne.
- `outils/lots.py` et le dossier `lots/` ne concernent que Claude : les ignorer.

### En-têtes à respecter

- `Referrer-Policy: strict-origin-when-cross-origin`. **Avec `no-referrer`, YouTube refuse la lecture (erreur 153).**
- Pas de `Cross-Origin-Embedder-Policy`.
- Si une politique CSP est posée, elle doit permettre :

| Directive | Valeurs en plus de `'self'` | Pour |
|---|---|---|
| `script-src` | `https://www.youtube.com` `https://s.ytimg.com` | lecteur YouTube |
| `frame-src` | `https://www.youtube-nocookie.com` `https://www.youtube.com` | lecteur YouTube |
| `img-src` | `blob:` `data:` `https://upload.wikimedia.org` | images |
| `media-src` | `blob:` | MP3 |
| `connect-src` | `https://commons.wikimedia.org` `https://upload.wikimedia.org`, et le WebSocket du site | recherche et import d'images |
| `style-src` | `'unsafe-inline'` | styles posés par le code |

## 2. Remplacer `simulation()` dans `app/plateforme.js`

`demarrer()` contient `const claude = window.claude ?? simulation();`. Remplacer `simulation()` par un client du serveur qui a **la même forme**. La fonction `simulation()`, en bas du fichier, est l'implémentation de référence : la garder pour les tests, par exemple derrière `?simulation`.

L'objet renvoyé a une méthode `use(nom)`, asynchrone, qui donne `db`, `room`, `assets` ou `sample`, ou `null` si le service n'existe pas.

### `db` : des documents JSON

```js
db.doc(chemin).set(valeur)            // Promise. Remplace tout le document, pas de fusion
db.doc(chemin).delete()               // Promise. Sans erreur si le document n'existe pas
db.doc(chemin).onSnapshot(f, erreur)  // f({ exists, data() }) ; renvoie une fonction de désabonnement
db.collection("soirees").onSnapshot(f, erreur) // f({ metadata: { fromCache: false }, docs: [{ id, exists, data() }] })
```

- `onSnapshot` appelle `f` une première fois avec l'état actuel, **même si le document n'existe pas ou si la collection est vide**, puis à chaque changement, y compris ceux de la page elle-même.
- Après une coupure réseau, se reconnecter seul et renvoyer l'état actuel. N'appeler `erreur` que si la synchronisation est définitivement perdue.
- En cas d'échec, `set` rejette avec une erreur. Un champ `code` affine le message : `quota_exceeded` (disque plein) ou `invalid_argument` (document trop gros).
- Accepter au moins 2 Mo par document.

| Chemin | Contenu |
|---|---|
| `soirees/<id>` | une soirée : titre, joueurs, jeux et questions (modèle dans `jeux.js`, `nouvelleSoiree`) |
| `parties/<id>` | la partie en cours de cette soirée : étape, réponses saisies, points (`nouvellePartie`) |
| `live/etat` | `{ soireeId }` : la soirée affichée sur la TV |

Les `<id>` contiennent des lettres minuscules et des chiffres. Côté serveur, n'accepter que ces trois formes de chemin.

### `room` : messages instantanés et présence

```js
room.emit("cmd", commande)   // Promise. Envoyé aux AUTRES pages ouvertes, pas gardé
room.on("cmd", (m) => …)     // m = { data: commande, sameTab: false }
room.presence(objet)         // Promise. Fusionne avec la présence déjà annoncée par cette page
room.onPeers(f, perdu)       // f({ peers: [{ presence }] }), tout de suite puis à chaque changement
```

- Une présence disparaît quand sa page se ferme ou ne répond plus. Prévoir un battement toutes les 20 à 30 secondes, qui empêche aussi un proxy de couper la connexion.
- La TV annonce `{ role: "tv", depuis, son, audio }`. Le téléphone s'en sert pour afficher « TV reliée ». Après une reconnexion, réannoncer la dernière présence.
- `emit` rejette si la connexion est coupée. Ne pas mettre les commandes en attente : un buzzer en retard n'a pas de sens.
- Commandes existantes, dans le champ `t` : `son`, `confettis`, `chrono`, `stopchrono`, `audio`, `stopaudio`, `video`, `pub`, `pubfin`, `pubpause`. Le serveur les relaie sans les interpréter.

Un WebSocket unique pour `db` et `room` est le plus simple. Le proxy devant le serveur doit laisser passer les WebSockets.

### `assets` : images et vidéos envoyées

```js
assets.upload(blob)   // Promise<{ id }>
```

- Images (JPEG, PNG, WebP, GIF) et vidéos (MP4, WebM), 32 Mo maximum. La page réduit déjà les images.
- Échec : rejeter avec `code: "quota_or_state"` (plus de place) ou `code: "unsupported_type"` et un `message` lisible.
- La page lit ensuite le fichier à l'adresse donnée par `urlMedia(m)`. Adapter cette fonction, par exemple `"media/" + m.id`, **en gardant la première branche `m.src`**, qui sert les images de la banque.
- Répondre aux requêtes `Range` (`206 Partial Content`), indispensable pour les vidéos sur iPhone et pour avancer dans un fichier.
- Vérifier le type réel du fichier, choisir l'identifiant côté serveur, et envoyer `X-Content-Type-Options: nosniff`. Refuser le SVG ou le servir avec `Content-Security-Policy: sandbox`.

### MP3 du blind test

Aujourd'hui `garderAudio` et `lireAudio` les gardent dans le navigateur (IndexedDB), donc sur un seul appareil. Les remplacer :

- `garderAudio(fichier)` envoie le fichier au serveur et renvoie `{ id, nom }`. Prévoir 30 Mo. Formats : MP3, M4A, WAV, OGG, AAC, FLAC.
- `lireAudio(id)` renvoie une `Promise<Blob>`, ou `undefined` si le fichier n'existe pas.
- Supprimer ensuite le texte « Le fichier reste dans ce navigateur… » dans `studio.js`, fonction `musique`.

### `sample` : questions écrites par une IA (facultatif)

`sample.json(prompt, { signal })` renvoie la réponse déjà lue comme du JSON. Si `use("sample")` donne `null`, le bouton « Demander à Claude » disparaît et tout le reste marche. S'il est ajouté, la clé d'API reste côté serveur.

### Réglages à changer dans `plateforme.js`

- `services.local` vaut `!window.claude`. Il doit devenir `false` avec le vrai serveur, sinon `urlMedia` cherche les images dans le navigateur.
- `youtubePossible` et `rechercheImages` valent déjà `true` hors de Claude : rien à faire.
- Le QR code utilise déjà l'adresse de la page.
- Dans `main.js`, le texte `absent` parle du compte Claude : le remplacer.

## 3. Accès et sauvegarde

- Protéger **tout** : pages, WebSocket, fichiers envoyés. Un mot de passe commun, dans une variable d'environnement, avec un cookie `HttpOnly`, `Secure`, `SameSite=Lax` valable un an. Taper sur une TV est pénible : une seule fois doit suffire. Si l'application hôte a déjà une connexion, l'utiliser.
- Vérifier l'en-tête `Origin` à l'ouverture du WebSocket et limiter les essais de mot de passe.
- Ajouter `X-Robots-Tag: noindex`. Des panels de la banque n'ont pas de licence déclarée : le site et le dépôt doivent rester privés (sources dans le README).
- Garder la base et les fichiers envoyés dans un volume **qui survit aux mises à jour**, et le sauvegarder.
- Les soirées déjà créées dans la version Claude ne sont pas dans ce dépôt : la base démarre vide.

## 4. La TV

Le propriétaire a une TV LG, modèle inconnu. Le plateau utilise des fonctions CSS récentes (`cqh`, `:has()`, `color-mix()`) : il faut **Chromium 111 ou plus**.

| TV LG | Navigateur intégré | Plateau |
|---|---|---|
| 2025 (webOS 25) | Chromium 120 | devrait marcher |
| 2024 (webOS 24) | Chromium 108 | couleurs manquantes (`color-mix`) |
| 2023 et avant | Chromium 94 ou moins | mise en page cassée |

Versions d'après la [documentation LG](https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine). Une TV mise à jour peut avoir une version plus récente que son année. **Rien n'a été essayé sur une vraie LG.**

Si la TV est trop ancienne, le plus sûr est d'ouvrir `#tv` dans Chrome sur un ordinateur relié en HDMI. Sinon, adapter `app/style.css` : des couleurs calculées par `app/styles.js` à la place de `color-mix()`, et une variable de hauteur à la place de `cqh`.

Il faut cliquer une fois sur l'écran TV au début de la soirée : les navigateurs interdisent le son avant un premier clic. Le bouton est déjà là.

## 5. Vérifier avant de livrer

Avec deux appareils différents, pas deux onglets :

- [ ] Créer une soirée « 1 heure » sur l'ordinateur ; elle apparaît sur le téléphone sans recharger.
- [ ] Le QR code de la TV ouvre la télécommande de **ce** site.
- [ ] Le téléphone affiche « TV reliée », puis « TV absente » quand on ferme la page TV.
- [ ] « Révéler la réponse » change la TV en moins d'une seconde, avec la photo.
- [ ] **Devine la pub** : « Lancer la pub » joue la vidéo YouTube **sur la TV, avec le son**, elle se coupe, et la fin se joue à la révélation. Ce point n'a jamais pu être testé en entier.
- [ ] Un MP3 ajouté sur l'ordinateur se joue sur la TV.
- [ ] Une image et une vidéo MP4 envoyées s'affichent sur la TV.
- [ ] Couper puis remettre le Wi-Fi du téléphone : tout repart sans recharger.
- [ ] Redémarrer le serveur en pleine partie : l'étape et les scores sont intacts.
- [ ] Sans mot de passe, ni la page ni un fichier envoyé ne s'ouvrent.

`npm test` vérifie les règles et les trois interfaces en simulation (Node 22, Playwright et Chromium). Il ne teste pas le serveur.

## Prévu plus tard, à ne pas développer

Les joueurs répondront un jour depuis leur téléphone. Il faudra alors que le serveur calcule lui-même `vueTv()` (`app/jeux.js`, qui ne dépend pas du navigateur), pour que les réponses ne partent jamais vers les joueurs. Aujourd'hui la page TV reçoit la soirée complète et ne montre que ce qui est permis.
