# Soirée jeux

Site pour préparer et animer des soirées jeux en famille : un écran TV, une télécommande sur téléphone et, bientôt, une interface de création.

## L'application : `app/`

Sans étape de build. Trois interfaces dans une page : création (`#creation`, `#soiree-<id>`), écran TV (`#tv`), télécommande (`#telecommande`).

- `jeux.js` : modèle, points, déroulé et `vueTv()`, qui décide de ce que la TV affiche. Aucune dépendance au navigateur.
- `plateforme.js` : stockage, temps réel, médias et génération. Seul fichier lié à l'hébergement (artefact Claude aujourd'hui, simulation locale en développement).
- `admin.js`, `telecommande.js`, `tv.js`, `sons.js` : les interfaces.

Jeux : Au plus proche (classique, calories, poids), Culture générale, Le bon ordre, Une famille en or, Retrouve où c'est, La fausse réponse, Blind test, Écran libre.

La carte est dessinée par `carte.js` à partir de `donnees/monde.json` : contours Natural Earth (domaine public), villes GeoNames (CC BY 4.0).

Les MP3 du blind test sont gardés dans le navigateur (IndexedDB) : l'écran TV doit être ouvert dans celui où ils ont été ajoutés. À remplacer par un stockage serveur dans `plateforme.js`.

Tests : `node test/regles.mjs`, `node test/app.mjs` et `node test/jeux.mjs`.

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
