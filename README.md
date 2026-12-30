# Soirée jeux

Site pour préparer et animer des soirées jeux en famille : un écran TV, une télécommande sur téléphone et, bientôt, une interface de création.

État actuel : étape 1, page de test (liaison TV et téléphone, synchronisation, son MP3).

## Pages

- `/tv` : écran des joueurs. Écrit en ES5 pour les navigateurs de TV anciens.
- `/remote` : télécommande du maître du jeu.

## Fonctionnement

Un Worker Cloudflare sert le site. Chaque partie est un Durable Object (`src/room.ts`) qui garde l'état et le diffuse par WebSocket. `viewFor()` décide de ce que chaque écran reçoit : la TV n'a la réponse qu'à la révélation. Une partie de test est effacée après 7 jours sans activité.

## Commandes

```
npm install
npm run dev      # site local sur http://localhost:8787
npm test         # test complet, avec le site local lancé (demande Playwright)
npm run check    # types, et compatibilité ES5 de la page TV
npm run deploy   # mise en ligne
```
