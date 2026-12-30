// Glisser-déposer à la souris, au doigt et au stylet (le glisser natif du navigateur ignore les écrans tactiles).
import { h } from "./dom.js";
let actif = null;
document.addEventListener("touchmove", (e) => { if (actif?.parti) e.preventDefault(); }, { passive: false });
document.addEventListener("click", (e) => { if (actif?.avaler) { e.preventDefault(); e.stopPropagation(); } }, true);

/**
 * Rend `el` glissable. À la souris on part après 5 px, au doigt après un appui bref, pour laisser défiler la page.
 * `fantome` renvoie l'élément qui suit le pointeur ; bouge(x, y, xDépart, yDépart) et fin(x, y, annule) reçoivent des positions à l'écran.
 */
export function glissable(el, { fantome, debut = () => {}, bouge = () => {}, fin, immediat = false, peut = () => true }) {
  el.addEventListener("pointerdown", (ev) => {
    if (ev.button || actif || !peut(ev) || (!immediat && ev.target.closest("[data-sans-glisser]"))) return;
    const moi = (actif = { parti: false, avaler: false }), x0 = ev.clientX, y0 = ev.clientY, doigt = ev.pointerType === "touch" && !immediat;
    let image, dx = 0, dy = 0, x = x0, y = y0, defile, minuteur;
    const partir = () => {
      moi.parti = moi.avaler = true; document.body.classList.add("glisse");
      if (fantome) { const b = el.getBoundingClientRect(); image = h("div.fantome", null, fantome()); image.style.width = b.width + "px"; dx = x0 - b.left; dy = y0 - b.top; document.body.append(image); }
      debut(); suivre();
      defile = setInterval(() => { for (const z of document.querySelectorAll("[data-defile]")) { const b = z.getBoundingClientRect(); if (x < b.left || x > b.right || y < b.top || y > b.bottom) continue; if (z.scrollHeight > z.clientHeight + 4) z.scrollTop += y < b.top + 60 ? -12 : y > b.bottom - 60 ? 12 : 0; else z.scrollLeft += x < b.left + 50 ? -12 : x > b.right - 50 ? 12 : 0; } }, 16);
    };
    const suivre = () => { if (image) image.style.transform = `translate(${x - dx}px,${y - dy}px) rotate(-2deg)`; bouge(x, y, x0, y0); };
    const mvt = (e) => {
      if (e.pointerId !== ev.pointerId) return;
      x = e.clientX; y = e.clientY;
      if (!moi.parti) { const d = Math.hypot(x - x0, y - y0); if (doigt) { if (d > 9) finir(e, true); return; } if (d < (immediat ? 3 : 5)) return; partir(); }
      e.preventDefault(); suivre();
    };
    const finir = (e, annule) => {
      if (e.pointerId !== undefined && e.pointerId !== ev.pointerId) return;
      clearTimeout(minuteur); clearInterval(defile);
      removeEventListener("pointermove", mvt); removeEventListener("pointerup", haut); removeEventListener("pointercancel", perdu); removeEventListener("keydown", touche, true);
      image?.remove(); document.body.classList.remove("glisse");
      if (moi.parti) fin(x, y, annule);
      setTimeout(() => { if (actif === moi) actif = null; });
    };
    const haut = (e) => finir(e, false), perdu = (e) => finir(e, true), touche = (e) => { if (e.key === "Escape" && moi.parti) { e.stopPropagation(); finir({}, true); } };
    addEventListener("pointermove", mvt, { passive: false }); addEventListener("pointerup", haut); addEventListener("pointercancel", perdu); addEventListener("keydown", touche, true);
    if (doigt) minuteur = setTimeout(partir, 230);
  });
  el.addEventListener("dragstart", (e) => e.preventDefault());
}

/** Liste triable par sa poignée. `surTri(de, vers)` reçoit les positions. */
export function triable(liste, surTri) {
  [...liste.children].forEach((li, de) => {
    const poignee = li.querySelector(".poignee"); if (!poignee) return;
    let vers = de;
    glissable(poignee, { immediat: true, debut: () => li.classList.add("enlair"),
      bouge: (x, y) => { const autres = [...liste.children].filter((e) => e !== li); vers = autres.filter((e) => { const b = e.getBoundingClientRect(); return y > b.top + b.height / 2; }).length; const ref = autres[vers]; if (ref ? li.nextSibling !== ref : liste.lastChild !== li) liste.insertBefore(li, ref ?? null); },
      fin: (x, y, annule) => { li.classList.remove("enlair"); surTri(de, annule ? de : vers); } });
  });
  return liste;
}
