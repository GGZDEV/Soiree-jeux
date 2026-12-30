const NS = "http://www.w3.org/2000/svg";
function trait(classe, vue, d) {
  const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
  s.setAttribute("class", classe); s.setAttribute("viewBox", vue); s.setAttribute("aria-hidden", "true");
  p.setAttribute("d", d); s.append(p);
  return s;
}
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
