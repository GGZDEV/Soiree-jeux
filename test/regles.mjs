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
assert.equal(J.nombre("1 234,5"), 1234.5); assert.equal(J.nombre("abc"), null);
console.log("OK, règles");
