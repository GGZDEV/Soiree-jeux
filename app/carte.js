// Carte du monde dessinée ici, sans service extérieur. Données : Natural Earth (domaine public) et GeoNames (CC BY 4.0).
import { h, mettre } from "./dom.js";
let donnees;
export const charger = () => (donnees ??= fetch("donnees/monde.json").then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(({ terres, villes }) => {
  const trace = new Path2D();
  // Un contour qui franchit l'antiméridien est déroulé au-delà de 180° au lieu de traverser la carte.
  for (const r of terres) { let avant = r[0]; for (let i = 0; i < r.length; i += 2) { let l = r[i]; while (l - avant > 18000) l -= 36000; while (l - avant < -18000) l += 36000; avant = l; const [x, y] = plan(r[i + 1] / 100, l / 100); i ? trace.lineTo(x, y) : trace.moveTo(x, y); } trace.closePath(); }
  return { trace, villes: villes.map(([nom, pays, lat, lng, pop]) => ({ nom, pays, lat: lat / 1000, lng: lng / 1000, pop, cle: simple(nom) })) };
}).catch((e) => { donnees = undefined; throw e; }));
const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Mercator, le monde entre 0 et 1. */
const plan = (lat, lng) => { const s = Math.sin((Math.max(-84, Math.min(84, lat)) * Math.PI) / 180); return [lng / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; };
const inverse = (x, y) => ({ lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI, lng: (((x - 0.5) * 360 + 540) % 360) - 180 });

/** `surPlace` reçoit { lat, lng } à chaque toucher ; sans lui, la carte est un simple affichage. */
export function creerCarte({ surPlace = null, noms = true } = {}) {
  const toile = h("canvas", { "aria-label": "Carte du monde" }), etat = h("p.carteetat", { role: "status" }, "Chargement de la carte…");
  const boite = h("div.monde", null, toile, etat);
  let vue = { x: 0.5, y: 0.37, e: 1 }, points = [], traits = false, d = null, cadre = null, prevu = false, L = 0, H = 0;
  const min = () => Math.max(L, H * 0.8) || 1;
  const redessiner = () => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; dessiner(); }); } };
  const ecran = (lat, lng) => { const [x, y] = plan(lat, lng); return [(x - vue.x) * vue.e + L / 2, (y - vue.y) * vue.e + H / 2]; };
  function borner() { vue.e = Math.max(min(), Math.min(min() * 900, vue.e)); vue.x = Math.max(0, Math.min(1, vue.x)); vue.y = Math.max(0.05, Math.min(0.95, vue.y)); }
  function cadrer() {
    if (!cadre?.length || !L) return;
    const p = cadre.map((c) => plan(c.lat, c.lng)), xs = p.map((c) => c[0]), ys = p.map((c) => c[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    vue = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, e: Math.min((L * 0.66) / Math.max(x1 - x0, 0.004), (H * 0.62) / Math.max(y1 - y0, 0.004)) };
    borner();
  }
  function dessiner() {
    if (!L || !d) return;
    const r = Math.min(2, devicePixelRatio || 1), c = toile.getContext("2d"), st = getComputedStyle(boite), coul = (n) => st.getPropertyValue(n).trim(), u = Math.max(12, H * (surPlace ? 0.03 : 0.058));
    c.setTransform(r, 0, 0, r, 0, 0); c.fillStyle = coul("--mer"); c.fillRect(0, 0, L, H);
    c.save(); c.translate(L / 2 - vue.x * vue.e, H / 2 - vue.y * vue.e); c.scale(vue.e, vue.e);
    c.fillStyle = coul("--terre"); c.lineWidth = 1 / vue.e; c.strokeStyle = coul("--cote");
    const x0 = vue.x - L / 2 / vue.e, x1 = vue.x + L / 2 / vue.e;
    for (const t of [-1, 0, 1]) if (x1 > t - 0.06 && x0 < t + 1.06) { c.save(); c.translate(t, 0); c.fill(d.trace); c.stroke(d.trace); c.restore(); }
    c.restore();
    c.font = `400 ${u}px Kanit, sans-serif`; c.textBaseline = "middle";
    const pris = [];
    const place = (x, y, l) => { const b = [x - 6, y - u * 0.8, x + l + 8, y + u * 0.8]; if (b[0] < 0 || b[2] > L || b[1] < 0 || b[3] > H || pris.some((p) => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1])) return false; pris.push(b); return true; };
    // Les repères d'abord : les noms de villes s'écartent d'eux.
    const vrai = points.find((p) => p.vrai);
    if (traits && vrai) for (const p of points) if (p !== vrai) { const [a, b] = ecran(p.lat, p.lng), [x, y] = ecran(vrai.lat, vrai.lng); c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.setLineDash([u * 0.4, u * 0.35]); c.lineWidth = u * 0.12; c.strokeStyle = p.couleur; c.stroke(); c.setLineDash([]); }
    for (const p of points) { const [x, y] = ecran(p.lat, p.lng); pris.push([x - u * 0.6, y - u * 0.6, x + u * 0.6, y + u * 0.6]); }
    // Chaque nom de joueur prend la première place libre autour de son repère.
    c.font = `700 ${u * 1.15}px Kanit, sans-serif`;
    for (const p of points) {
      p.pos = null; if (!p.nom) continue;
      const [x, y] = ecran(p.lat, p.lng), l = c.measureText(p.nom).width;
      for (const [tx, ty] of [[x + u * 0.95, y], [x - u * 0.95 - l, y], [x - l / 2, y - u * 1.6], [x - l / 2, y + u * 1.6], [x + u, y - u * 1.6], [x + u, y + u * 1.6], [x - u - l, y + u * 1.6], [x - u - l, y - u * 1.6], [x - l / 2, y + u * 3]]) {
        const b = [tx, ty - u * 0.65, tx + l, ty + u * 0.65];
        if (b[0] < 2 || b[2] > L - 2 || b[1] < 0 || b[3] > H || pris.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue;
        pris.push(b); p.pos = [tx, ty]; break;
      }
    }
    c.font = `400 ${u}px Kanit, sans-serif`;
    if (noms) { let n = 0; for (const v of d.villes) { const [x, y] = ecran(v.lat, v.lng); if (x < 0 || y < 0 || x > L || y > H) continue; const l = c.measureText(v.nom).width; if (!place(x, y, l + 6)) continue; c.fillStyle = coul("--nomville"); c.beginPath(); c.arc(x, y, u * 0.13, 0, 7); c.fill(); c.lineJoin = "round"; c.lineWidth = u * 0.28; c.strokeStyle = coul("--terre"); c.strokeText(v.nom, x + u * 0.4, y); c.fillText(v.nom, x + u * 0.4, y); if (++n >= (surPlace ? 22 : 12)) break; } }
    c.font = `700 ${u * 1.15}px Kanit, sans-serif`;
    for (const p of [...points].sort((a, b) => (a.vrai ? 1 : 0) - (b.vrai ? 1 : 0))) {
      const [x, y] = ecran(p.lat, p.lng);
      c.beginPath(); c.arc(x, y, u * (p.vrai ? 0.62 : 0.48), 0, 7); c.fillStyle = p.couleur; c.fill(); c.lineWidth = u * 0.17; c.strokeStyle = "#fff"; c.stroke();
      if (p.pos) { c.lineJoin = "round"; c.lineWidth = u * 0.35; c.strokeStyle = coul("--terre"); c.strokeText(p.nom, ...p.pos); c.fillStyle = coul("--nomville"); c.fillText(p.nom, ...p.pos); }
    }
  }
  function zoomer(k, x = L / 2, y = H / 2) { const e0 = vue.e; cadre = null; vue.e *= k; borner(); const r = vue.e / e0; vue.x += ((x - L / 2) / e0) * (1 - 1 / r); vue.y += ((y - H / 2) / e0) * (1 - 1 / r); borner(); redessiner(); }

  if (surPlace) {
    const doigts = new Map(); let bouge = 0;
    const pos = (ev) => { const b = toile.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
    toile.onpointerdown = (ev) => { toile.setPointerCapture(ev.pointerId); if (!doigts.size) bouge = 0; doigts.set(ev.pointerId, pos(ev)); if (doigts.size > 1) bouge = 99; };
    toile.onpointermove = (ev) => {
      const a = doigts.get(ev.pointerId); if (!a) return;
      const b = pos(ev);
      if (doigts.size === 1) { bouge += Math.hypot(b[0] - a[0], b[1] - a[1]); if (bouge > 8) { cadre = null; vue.x -= (b[0] - a[0]) / vue.e; vue.y -= (b[1] - a[1]) / vue.e; borner(); redessiner(); } }
      else { const o = [...doigts].find(([k]) => k !== ev.pointerId)[1]; zoomer(Math.hypot(b[0] - o[0], b[1] - o[1]) / Math.max(1, Math.hypot(a[0] - o[0], a[1] - o[1])), (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); }
      doigts.set(ev.pointerId, b);
    };
    toile.onpointerup = (ev) => { const b = doigts.get(ev.pointerId); doigts.delete(ev.pointerId); if (b && bouge <= 8 && d) surPlace(inverse((b[0] - L / 2) / vue.e + vue.x, (b[1] - H / 2) / vue.e + vue.y)); };
    toile.onpointercancel = (ev) => doigts.delete(ev.pointerId);
    toile.addEventListener("wheel", (ev) => { ev.preventDefault(); const [x, y] = pos(ev); zoomer(Math.exp(-ev.deltaY * 0.0018), x, y); }, { passive: false });
    boite.append(h("div.zoom", null, h("button", { type: "button", "aria-label": "Zoomer", onclick: () => zoomer(2) }, "+"), h("button", { type: "button", "aria-label": "Dézoomer", onclick: () => zoomer(0.5) }, "−")));
  }
  new ResizeObserver(([o]) => {
    const { width, height } = o.contentRect; if (!width || !height) return;
    const premier = !L, k = premier ? 1 : width / L; L = width; H = height;
    const r = Math.min(2, devicePixelRatio || 1); toile.width = L * r; toile.height = H * r;
    if (premier) vue.e = min(); else vue.e *= k;
    borner(); cadrer(); redessiner();
  }).observe(boite);
  charger().then((x) => { d = x; etat.remove(); document.fonts?.ready.then(redessiner); redessiner(); }, () => (etat.textContent = "La carte n'a pas pu être chargée. Recharge la page."));
  return {
    el: boite,
    montrer(liste, { relier = false, cadrer: auto = false } = {}) { points = liste.map((p) => ({ ...p })); traits = relier; if (auto) { cadre = liste; cadrer(); } redessiner(); },
    centrer(lat, lng) { const [x, y] = plan(lat, lng); cadre = null; vue = { x, y, e: min() * 60 }; borner(); redessiner(); },
  };
}

/** Champ de recherche de ville. `surChoix` reçoit la ville choisie. */
export function creerRecherche(surChoix) {
  const liste = h("ul.villes"), champ = h("input", { type: "search", placeholder: "Chercher une ville", "aria-label": "Chercher une ville", autocomplete: "off", oninput: async () => {
    const t = simple(champ.value);
    if (t.length < 2) return mettre(liste);
    let villes; try { ({ villes } = await charger()); } catch { return; }
    if (t !== simple(champ.value)) return;
    const debut = villes.filter((v) => v.cle.startsWith(t)), trouve = debut.concat(villes.filter((v) => !v.cle.startsWith(t) && v.cle.includes(" " + t))).slice(0, 6);
    mettre(liste, trouve.length ? trouve.map((v) => h("li", null, h("button", { type: "button", onclick: () => { champ.value = ""; mettre(liste); surChoix(v); } }, `${v.nom} (${v.pays})`))) : h("li", null, "Aucune ville trouvée. Touche la carte."));
  } });
  return h("div.recherche", null, champ, liste);
}
