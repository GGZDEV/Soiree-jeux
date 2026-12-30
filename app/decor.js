// Traits de crayon. Contenu fixe : jamais de texte saisi ici.
const NS = "http://www.w3.org/2000/svg";
function trait(classe, vue, d, etire) {
  const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
  s.setAttribute("class", classe); s.setAttribute("viewBox", vue); s.setAttribute("aria-hidden", "true");
  if (etire) s.setAttribute("preserveAspectRatio", "none");
  p.setAttribute("d", d); s.append(p);
  return s;
}
/** Entoure son parent, comme on entoure la bonne réponse sur une feuille. */
export const cercle = () => trait("cercle", "0 0 200 60", "M46 8C96 0 176 2 193 22c12 18-44 34-104 34C36 56 2 46 6 28 10 10 74 3 132 7", true);
export const souligne = () => trait("souligne", "0 0 200 12", "M3 7C50 3 120 4 197 5 150 6 90 8 40 10", true);
/** Les points en bâtons, par paquets de cinq. */
export function batons(n) {
  if (n < 1 || n > 45) return null;
  let d = "", x = 4;
  const bouge = (k) => ((k * 7919) % 5) - 2; // petites irrégularités, toujours les mêmes
  for (let i = 1; i <= n; i++) {
    if (i % 5 === 0) { d += `M${x - 47} ${31 + bouge(i)}L${x + 1} ${9 + bouge(i + 3)}`; x += 14; }
    else { d += `M${x + bouge(i) * 0.7} ${4 + bouge(i + 1)}L${x + bouge(i + 2) * 0.7} ${36 + bouge(i + 4)}`; x += 11; }
  }
  return trait("batons", `-4 0 ${x + 6} 40`, d);
}
