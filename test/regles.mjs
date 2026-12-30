import assert from "node:assert/strict";
import * as J from "../app/jeux.js";
const s = J.exemple(), [a, b, c] = s.joueurs.map((j) => j.id), p = J.nouvellePartie();
const [quiz, cal, poids, ordre] = s.jeux;
// Au plus proche : écart, égalité, bonus exact
assert.deepEqual(J.pointsItem(cal, cal.items[0], { [a]: 230, [b]: 250, [c]: 300 }), { [a]: 1, [b]: 1 });
assert.deepEqual(J.pointsItem(cal, cal.items[0], { [a]: 240, [b]: 241 }), { [a]: 2 });
assert.deepEqual(J.pointsItem(poids, poids.items[0], { [a]: 2.2, [b]: 2.4 }), { [a]: 1, [b]: 1 });
assert.deepEqual(J.pointsItem(cal, cal.items[0], {}), {});
// Bon ordre : 1 par élément, bonus si tout est juste
assert.deepEqual(J.pointsItem(ordre, ordre.items[0], { [a]: 4, [b]: 2, [c]: 0 }), { [a]: 6, [b]: 2 });
for (let i = 0; i < 500; i++) { const m = J.melange(J.nouvelElement("ordre")); assert(!m.every((v, k) => v === k)); assert.equal(new Set(m).size, 4); }
// Aucune réponse sur la TV avant la révélation
for (const e of J.etapes(s).filter((x) => x.type === "question" && x.jeu.variante !== "poids")) {
  const vue = JSON.stringify(J.vueEtape(s, p, e));
  for (const cle of ["reponse\":", "bonne", "solution", "note"]) assert(!vue.includes(cle), cle);
  if (e.jeu === cal) assert(!vue.includes(J.ecrire(e.item.reponse)));
}
// Les points ne comptent qu'une fois révélés
p.saisies[quiz.items[0].id] = { [a]: true };
assert.equal(J.classement(s, p)[0].points, 0);
p.reveles.push(quiz.items[0].id); p.ajust[b] = -1;
assert.deepEqual(J.classement(s, p).map((l) => [l.id, l.points]), [[a, 1], [c, 0], [b, -1]]);
// Annonce des gains : le total gagné, jamais un retrait
const pts = (x, y) => [{ id: a, nom: "A", couleur: "#00f", points: x }, { id: b, nom: "B", couleur: "#f00", points: y }];
assert.deepEqual(J.gains(pts(1, 2), pts(4, 1)), [{ nom: "A", couleur: "#00f", points: 3 }]);
assert.deepEqual(J.gains(pts(1, 2), pts(1, 2)), []);
assert.equal(J.nombre("1 234,5"), 1234.5); assert.equal(J.nombre("abc"), null);
console.log("OK, règles");
// --- Les quatre jeux suivants ---
const [famille, carte, fausse, blind] = s.jeux.slice(4);
assert.deepEqual(J.pointsItem(famille, famille.items[0], { gagnants: [a, c], total: 61 }), { [a]: 3, [c]: 3 });
assert.deepEqual(J.pointsItem({ ...famille, bareme: "panel" }, famille.items[0], { gagnants: [b], total: 61 }), { [b]: 61 });
// Famille en or : la main change à chaque erreur, sauf si l'autre équipe est éliminée
{
  const it = famille.items[0], partie = J.nouvellePartie(), coups = (...l) => l.reduce((d, x) => J.jouerManche(it, d, x), {}), err = { erreur: true };
  const gagne = (d) => { partie.saisies[it.id] = d; return J.gagnantsManche(s, partie, famille, it); };
  let d = coups({ main: "a" }, { reponse: 0 }, err, { reponse: 1 }, { reponse: 2 }), m = J.manche(it, d);
  assert.deepEqual([m.a, m.b, m.main], [{ total: 34, erreurs: 1 }, { total: 42, erreurs: 0 }, "b"]); assert.deepEqual(gagne(d), [b]);
  assert.equal(J.manche(it, coups({ main: "a" }, err, err, err, err, err)).main, "b"); // a éliminée : b garde la main
  d = coups({ main: "a" }, err, err, err, err, err, err); m = J.manche(it, d); // b fait sa deuxième puis sa troisième erreur seule
  assert.deepEqual([m.a.erreurs, m.b.erreurs, m.main, m.finie], [3, 3, "", true]);
  assert.deepEqual(J.jouerManche(it, d, err), d); assert.deepEqual(gagne(J.jouerManche(it, d, { reponse: 0 })), []); // personne ne marque après
  assert.equal(J.manche(it, J.jouerManche(it, d, { annuler: true })).main, "b");
  assert.equal(J.jouerManche(it, coups({ main: "a" }, err, err, err, err, err), { main: "a" }).main, "b"); // une éliminée ne reprend pas la main
  assert.deepEqual(J.manche(it, coups({ main: "a" }, { reponse: 0 }, { reponse: 0 })).a.total, 0);
  const egal = { ...it, reponses: [{ t: "x", p: 5 }, { t: "y", p: 5 }] }; partie.saisies[it.id] = { main: "a", ouvertes: [0, 1], trouvees: { 0: "a", 1: "b" } };
  assert.deepEqual(J.gagnantsManche(s, partie, famille, egal).sort(), [a, b, c].sort());
}
const paris = { lat: 48.853, lng: 2.349 }, ny = { lat: 40.713, lng: -74.006 };
assert(Math.abs(J.distance(paris, ny) - 5837) < 15);
assert.deepEqual(J.pointsItem(carte, carte.items[0], { [a]: ny, [b]: paris }), { [a]: 4 });
const f = fausse.items[0], sf = { faux: { [a]: "Le chardon", [b]: "Le loup", [c]: " " }, votes: { [a]: "vrai", [b]: a, [c]: a } };
assert.equal(J.propositions(f, sf).length, 3);
assert.deepEqual(J.pointsItem(fausse, f, sf), { [a]: 4 });
assert.deepEqual(J.pointsItem(fausse, f, { ...sf, votes: { [a]: a } }), {}); // pas de vote pour soi
{ // Les trois fausses réponses du maître du jeu : proposées au vote, sans auteur ni points
  const sm = { faux: { maitre1: "Le cerf", maitre2: "Le loup", maitre3: "L'aigle" }, votes: { [a]: "vrai", [b]: "maitre1" } };
  assert.equal(J.propositions(f, sm).length, 4); assert.deepEqual(J.pointsItem(fausse, f, sm), { [a]: 2 });
}
assert.deepEqual(J.pointsItem(blind, blind.items[0], { [a]: { t: true, a: true }, [b]: { a: true }, [c]: {} }), { [a]: 2, [b]: 1 });
// La TV ne doit rien savoir avant la révélation
const p2 = { ...J.nouvellePartie(), saisies: { [f.id]: sf, [famille.items[0].id]: { ouvertes: [0], main: "a" }, [carte.items[0].id]: { [a]: ny } } };
const vue = (jeu, type) => JSON.stringify(J.vueEtape(s, p2, J.etapes(s).find((e) => e.jeu === jeu && e.type === type)));
assert(!vue(fausse, "question").includes("licorne") && !vue(fausse, "question").includes("chardon"));
assert(vue(fausse, "vote").includes("licorne") && !/vrai|auteur|votes/.test(vue(fausse, "vote")));
assert(vue(famille, "question").includes("serviette") && !vue(famille, "question").includes("parasol"));
assert(!/York|40\.|-74/.test(vue(carte, "question")));
assert(!/remplacer|Artiste/.test(vue(blind, "question")));
for (const j of s.jeux) for (const type of Object.keys(J.TYPES)) assert.equal(J.nouveauJeu(type).items.length, 1);
console.log("OK, nouveaux jeux");
// --- Banque ---
import { readFileSync } from "node:fs";
import * as B from "../app/banque.js";
const banque = JSON.parse(readFileSync(new URL("../app/donnees/banque.json", import.meta.url))), ids = new Set();
for (const [type, l] of Object.entries(banque)) for (const x of l) {
  assert(!ids.has(x.id), x.id); ids.add(x.id);
  const { jeu, item } = B.convertir(type, x), souci = J.manque(jeu, item);
  assert(!souci || (type === "blind" && souci === "Musique à ajouter"), `${type} ${x.q} ${souci}`);
  if (type === "quiz") assert.equal(item.choix[item.bonne], x.r[0]);
}
const lus = B.lireListe("famille", "Question 1 : Citez un truc\nA 40 pts\nB - 20%\nC\nCitez autre chose :\nX\nY\nZ");
assert.deepEqual(lus.map((l) => [l.q, l.reponses.length]), [["Question 1 : Citez un truc", 3], ["Citez autre chose", 3]]);
assert.deepEqual(B.lireListe("quiz", "Capitale du Canada ? Ottawa ; Toronto ; Montréal"), [{ mode: "qcm", q: "Capitale du Canada ?", choix: ["Ottawa", "Toronto", "Montréal"], bonne: 0 }]);
assert.deepEqual(B.lireListe("proche", "1. Combien d'os ? 206 os"), [{ q: "Combien d'os ?", reponse: "206" }]);
assert.equal(J.ecrire(1969), "1969");
// Images et pubs
import { existsSync } from "node:fs";
for (const [type, l] of Object.entries(banque)) for (const x of l) if (x.i?.[0]) {
  assert(existsSync(new URL("../app/images/" + x.i[0], import.meta.url)), x.i[0]);
  const { jeu, item } = B.convertir(type, x), so = { ...J.nouvelleSoiree(), jeux: [{ ...jeu, items: [item] }] };
  const et = J.etapes(so), q = J.vueEtape(so, J.nouvellePartie(), et.find((e) => e.type === "question")), r = J.vueEtape(so, J.nouvellePartie(), et.find((e) => e.type === "reponse"));
  assert.equal(!!q.media, type === "carte"); assert.equal(!!r.media, type !== "carte");
}
assert.equal(J.idYoutube("https://www.youtube.com/watch?feature=x&v=dQw4w9WgXcQ&t=3"), "dQw4w9WgXcQ"); assert.equal(J.idYoutube("https://youtu.be/dQw4w9WgXcQ?si=a"), "dQw4w9WgXcQ"); assert.equal(J.idYoutube("https://exemple.fr/dQw4w9WgXcQ"), null);
const lp = { ...J.nouveauJeu("pub"), items: [J.nouvelElement("pub", { reponse: "Orangina", lien: "https://youtu.be/dQw4w9WgXcQ", coupe: 20, note: "Secouez-moi" })] }, sp = { ...J.nouvelleSoiree(), joueurs: s.joueurs, jeux: [lp] };
assert(!/Orangina|Secouez/.test(JSON.stringify(J.vueEtape(sp, J.nouvellePartie(), J.etapes(sp).find((e) => e.type === "question")))));
assert.deepEqual(J.pointsItem(lp, lp.items[0], { [a]: true, [b]: false }), { [a]: 1 });
console.log("OK, banque de " + ids.size + " questions");
