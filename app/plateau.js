// Le décor : un mur de LED incurvé, son reflet au sol et des projecteurs. Il réagit à ce qui se passe dans le jeu.
const W = 480, H = 270, SOL = H * 0.63, N = 46;
const rvb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mele = (a, b, k) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join()})`;
const NOIR = [5, 6, 15], BLANC = [255, 255, 255], ROUGE = [255, 30, 30];
/** Luminosité d'une barre selon sa place u (de -1 à 1) et le temps. */
const ONDES = {
  calme: (u, t) => 0.14 + 0.5 * (0.5 + 0.5 * Math.sin(u * 5 - t * 1.1)) ** 3,
  suspense: (u, t) => 0.1 + 0.6 * (0.5 + 0.5 * Math.sin(Math.abs(u) * 9 + t * 2.6)) ** 6,
  joie: (u, t) => 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(Math.abs(u) * 8 - t * 6)) ** 2,
  generique: (u, t) => 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(u * 12 + t * 8)) ** 4,
};
export function creerPlateau(anime) {
  const toile = document.createElement("canvas"); toile.className = "plateautv"; toile.width = W; toile.height = H; toile.setAttribute("aria-hidden", "true");
  const c = toile.getContext("2d"), fixe = !anime || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let teinte = rvb("#2b5bff"), cible = teinte, ombre = teinte, mode = "calme", debut = 0, faute = -9, boucle = 0, dernier = 0;
  const grains = Array.from({ length: 26 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, r: 0.7 + ((i * 7) % 5) * 0.45, v: 2.2 + ((i * 13) % 6), p: i * 1.9 }));
  function dessiner(ms) {
    const t = ms / 1000, age = t - debut, rouge = Math.max(0, 1 - (t - faute) / 1.1);
    teinte = fixe ? cible : teinte.map((x, i) => x + (cible[i] - x) * 0.12);
    const col = teinte.map((x, i) => x + (ROUGE[i] - x) * rouge);
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    const fond = c.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H * 0.4, W * 0.62);
    fond.addColorStop(0, mele(NOIR, rouge ? col : ombre, 0.34)); fond.addColorStop(1, mele(NOIR, ombre, 0.07)); c.fillStyle = fond; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    const onde = ONDES[mode] ?? ONDES.calme, entree = Math.min(1, age / 0.7);
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * 2 - 1, a = Math.abs(u), h = H * (0.3 + 0.36 * u * u), x = W / 2 + u * W * 0.55, l = (W / N) * (0.28 + 0.34 * a);
      const vague = fixe ? 0 : Math.max(0, 1 - Math.abs(a - age * 1.7) * 5) * (age < 1 ? 0.8 : 0); // la lumière part du centre à chaque changement
      const b = Math.min(1, (onde(u, fixe ? 1.3 : t) * (0.4 + 0.6 * a) + vague + rouge * 0.7) * (fixe ? 1 : 0.35 + 0.65 * entree));
      const g = c.createLinearGradient(0, SOL - h, 0, SOL); g.addColorStop(0, mele(NOIR, ombre, 0.6)); g.addColorStop(0.75, mele(NOIR, col, 1)); g.addColorStop(1, mele(col, BLANC, 0.55));
      c.fillStyle = g; c.globalAlpha = b; c.fillRect(x - l / 2, SOL - h, l, h);
      const r = c.createLinearGradient(0, SOL, 0, SOL + h * 0.6); r.addColorStop(0, mele(NOIR, ombre, 0.9)); r.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = r; c.globalAlpha = b * 0.38; c.fillRect(x - l * 0.6, SOL + 1, l * 1.2, h * 0.6);
    }
    for (const [k, w] of [[1, 2], [0.72, 1]]) { c.globalAlpha = 0.5 * k; c.strokeStyle = mele(col, BLANC, 0.35); c.lineWidth = w; c.beginPath(); c.ellipse(W / 2, H * 0.9, W * 0.45 * k, H * 0.15 * k, 0, 0, 7); c.stroke(); }
    for (const g of grains) { // poussières de lumière qui montent lentement
      const y = H - ((g.y + (fixe ? 0 : t * g.v)) % H), x = g.x + Math.sin((fixe ? 0 : t * 0.35) + g.p) * 9;
      c.globalAlpha = (0.16 + 0.2 * (0.5 + 0.5 * Math.sin((fixe ? 0 : t * 0.9) + g.p))) * Math.min(1, y / 60); c.fillStyle = mele(col, BLANC, 0.6); c.beginPath(); c.arc(x, y, g.r, 0, 7); c.fill();
    }
    const fort = mode === "joie" || mode === "generique" ? 1 : 0.35;
    for (let i = 0; i < 6; i++) {
      const x = (W * (i + 0.5)) / 6, inc = Math.sin((fixe ? 1 : t) * (0.35 + 0.5 * fort) + i * 1.7) * 90, g = c.createLinearGradient(0, 0, 0, H * 0.85);
      g.addColorStop(0, mele(col, BLANC, 0.5)); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.globalAlpha = 0.17 * fort;
      c.beginPath(); c.moveTo(x - 2, 0); c.lineTo(x + 2, 0); c.lineTo(x + inc + 34, H * 0.85); c.lineTo(x + inc - 34, H * 0.85); c.fill();
    }
  }
  function tourner(ms) { boucle = 0; if (!toile.isConnected) return; if (ms - dernier > 31) { dernier = ms; dessiner(ms); } boucle = requestAnimationFrame(tourner); }
  const relancer = () => { if (fixe) dessiner(1300); else if (!boucle) boucle = requestAnimationFrame(tourner); };
  return {
    el: toile,
    regler(couleur, fonce, m, nouveau) { cible = rvb(couleur); ombre = rvb(fonce); mode = m; if (nouveau) debut = performance.now() / 1000; relancer(); },
    faute() { faute = performance.now() / 1000; },
  };
}
