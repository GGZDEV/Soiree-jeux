import { h, mettre, pluriel } from "./dom.js";
import * as P from "./plateforme.js";
import * as J from "./jeux.js";
import { creerTv } from "./tv.js";
import { creerCarte, creerRecherche } from "./carte.js";
import { extrait, couperExtrait } from "./sons.js";
import { glissable, triable } from "./glisser.js";
import { icone } from "./icones.js";
import { PAGES, creerPage } from "./modeles.js";
import { COULEURS, THEMES, MOTIFS, DISPOSITIONS, STICKERS, couleurId, habillage } from "./styles.js";

export const NIVEAUX = ["facile, avec des enfants", "familial", "difficile"];
const champ = (nom, controle, aide) => h("label.champ", null, h("span", null, nom), controle, aide && h("small", null, aide));
const bloc = (nom, ...contenu) => h("div.champ", null, h("span", null, nom), ...contenu);
const bouton = (ic, nom, props) => h("button.outil", props, icone(ic), h("span", null, nom));

/** Petit menu sous un bouton. `actions` : [nom, fonction, classe]. */
export function ouvrirMenu(ancre, actions) {
  document.querySelector(".menu")?.remove();
  const m = h("div.menu", { role: "menu" }, actions.filter(Boolean).map(([nom, f, classe]) => h("button" + (classe ? "." + classe : ""), { role: "menuitem", onclick: (e) => { e.stopPropagation(); fermer(); f(); } }, nom)));
  document.body.append(m);
  const b = ancre.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, b.right - m.offsetWidth)) + "px";
  m.style.top = (b.bottom + m.offsetHeight + 8 > innerHeight ? Math.max(8, b.top - m.offsetHeight - 4) : b.bottom + 4) + "px";
  const dehors = (e) => { if (!m.contains(e.target)) fermer(); }, touche = (e) => { if (e.key === "Escape") { fermer(); ancre.focus(); } };
  function fermer() { m.remove(); removeEventListener("pointerdown", dehors, true); removeEventListener("keydown", touche); }
  addEventListener("pointerdown", dehors, true); addEventListener("keydown", touche);
  m.querySelector("button").focus();
}

export function creerEditeur(el, etat) {
  let s = null, choisi = { quoi: "accueil" }, face = "question", onglet = "contenu", libre = null, portee = "page";
  let sale = false, delai, generation = null, pile = [], futur = [], releve, vierge = J.nouvellePartie();
  const minis = new Map();

  // --- Structure ---
  const etatEl = h("span.etat", { role: "status" }), titre = h("input.titre", { "aria-label": "Nom de la soirée", maxLength: 60 });
  const bAnnuler = h("button.rond", { "aria-label": "Annuler", title: "Annuler (Ctrl+Z)", onclick: () => voyager(pile, futur) }, icone("annuler")), bRetablir = h("button.rond", { "aria-label": "Rétablir", title: "Rétablir", onclick: () => voyager(futur, pile) }, icone("retablir"));
  const pages = h("nav.pages", { "aria-label": "Pages de la soirée", "data-defile": "" }), trait = h("div.trait", { hidden: true });
  const cadre = h("div.cadretv"), toile = h("div.toile", null, cadre, h("div.guide.v"), h("div.guide.h")), faces = h("div.faces"), info = h("p.info", { role: "status" });
  const fichier = h("input", { type: "file", accept: "image/*,video/mp4,video/webm", hidden: true, "aria-label": "Ajouter une image", onchange: () => { const f = fichier.files[0]; fichier.value = ""; if (f) poserFichier(f); } });
  const outils = h("div.outils", { role: "toolbar", "aria-label": "Ajouter sur la page" },
    bouton("plus", "Page", { onclick: () => ouvrirOnglet("ajouter") }), bouton("image", "Image", { onclick: () => ouvrirOnglet("image") }), bouton("texte", "Texte", { onclick: () => ajouterLibre({ genre: "texte", t: "Ton texte", taille: 7, couleur: "e" }) }),
    bouton("sticker", "Sticker", { onclick: () => ouvrirOnglet("stickers") }), bouton("palette", "Style", { onclick: () => ouvrirOnglet("style") }), bouton("claude", "Claude", { onclick: () => ouvrirOnglet("claude") }), fichier);
  const onglets = h("div.onglets", { role: "tablist" }), panneau = h("div.panneauoutil", { "data-defile": "" });
  mettre(el, h("div.barrehaut", null, h("a.rond", { href: "#creation", "aria-label": "Mes soirées", title: "Mes soirées" }, icone("retour")), titre, etatEl, bAnnuler, bRetablir, h("button", { onclick: () => apercevoir() }, icone("jouer"), h("span", null, "Aperçu")), h("button.primaire", { onclick: () => { enregistrer(); P.lancer(s.id); location.hash = "telecommande"; } }, "Lancer")),
    h("div.atelier", null, pages, h("div.plateau", null, outils, toile, faces, info), h("aside.reglages", null, onglets, panneau)));
  const tv = creerTv(cadre, { muet: true });
  titre.oninput = () => { s.titre = titre.value; change(); };

  // --- Enregistrement et historique ---
  function enregistrer() { clearTimeout(delai); if (!sale) return; sale = false; s.maj = Date.now(); etat.soirees = etat.soirees.map((x) => (x.id === s.id ? structuredClone(s) : x)); P.sauverSoiree(s); }
  function noter() { clearTimeout(releve); releve = null; const j = JSON.stringify(s); if (j !== pile.at(-1)) { pile.push(j); if (pile.length > 60) pile.shift(); futur = []; } dessinerHistorique(); }
  /** `doux` : la frappe est en cours sur la page, on ne la redessine pas. */
  function change(doux) {
    sale = true; etatEl.textContent = "Enregistrement…"; clearTimeout(delai); delai = setTimeout(enregistrer, 600);
    clearTimeout(releve); releve = setTimeout(noter, 500);
    dessinerPages(); if (!doux) dessinerScene(); dessinerHistorique();
  }
  const refaire = () => { change(); dessinerPanneau(); };
  function voyager(de, vers) {
    if (releve) noter();
    if (de === pile ? pile.length < 2 : !futur.length) return;
    const j = de.pop(); vers.push(j);
    s = JSON.parse(de === pile ? pile.at(-1) : j);
    libre = null; sale = true; clearTimeout(delai); delai = setTimeout(enregistrer, 600); etatEl.textContent = "Enregistrement…";
    dessinerTout();
  }
  function dessinerHistorique() { bAnnuler.disabled = pile.length < 2 && !releve; bRetablir.disabled = !futur.length; }
  addEventListener("pagehide", enregistrer);
  document.addEventListener("visibilitychange", () => { if (document.hidden) enregistrer(); });

  // --- Sélection ---
  const jeuDe = () => s.jeux.find((j) => j.id === choisi.jeu), itemDe = () => jeuDe()?.items.find((i) => i.id === choisi.item);
  const porteur = () => itemDe() ?? jeuDe() ?? s;
  const libreDe = () => porteur().libres?.find((l) => l.id === libre);
  function etape() { const jeu = jeuDe(), item = itemDe(); return item ? { type: face, jeu, item, n: jeu.items.indexOf(item) } : jeu ? { type: "intro", jeu } : { type: "accueil" }; }
  function choisir(c, garder) {
    choisi = c; libre = null; face = "question"; portee = "page";
    if (!garder) onglet = "contenu";
    dessinerTout();
    pages.querySelector("[aria-current=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function ouvrirOnglet(o) { onglet = o; if (o !== "element") libre = null; dessinerScene(); dessinerPanneau(); if (matchMedia("(max-width: 900px)").matches) panneau.scrollIntoView({ behavior: "smooth", block: "nearest" }); }

  // --- Vignettes ---
  function mini(cle, e) {
    let m = minis.get(cle);
    if (!m) { const d = h("div.mini"); m = { el: d, tv: creerTv(d, { muet: true }) }; minis.set(cle, m); }
    m.tv.montrer(J.vueEtape(s, vierge, e));
    return m.el;
  }
  const memeJeu = (a, b) => a.type === b.type && a.variante === b.variante;
  /** Place une page à l'endroit visé, dans le jeu voisin s'il est du même type, sinon dans un nouveau jeu. */
  function inserer(item, modele, cible) {
    const neuf = () => ({ ...structuredClone(modele), id: J.uid(), items: [item] });
    if (!cible) { const n = neuf(); s.jeux.push(n); return n; }
    const { jeu, k } = cible, i = s.jeux.indexOf(jeu);
    if (memeJeu(jeu, modele)) { jeu.items.splice(k, 0, item); return jeu; }
    const avant = k <= (jeu.items.length - 1) / 2, voisin = s.jeux[avant ? i - 1 : i + 1];
    if (voisin && memeJeu(voisin, modele)) { if (avant) voisin.items.push(item); else voisin.items.unshift(item); return voisin; }
    const n = neuf(); s.jeux.splice(avant ? i : i + 1, 0, n); return n;
  }
  const vider = () => (s.jeux = s.jeux.filter((j) => j.items.length));
  let vise = null;
  function viser(x, y, selecteur, exclu) {
    const boite = pages.getBoundingClientRect(), couche = getComputedStyle(pages).flexDirection === "row";
    trait.hidden = true; vise = null;
    if (x < boite.left - 30 || x > boite.right + 30 || y < boite.top - 30 || y > boite.bottom + 30) return;
    let mieux = null, d = Infinity;
    for (const p of pages.querySelectorAll(selecteur)) { if (p === exclu) continue; const b = p.getBoundingClientRect(), e = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom)) + (couche ? Math.abs(x - b.left - b.width / 2) : Math.abs(y - b.top - b.height / 2)) / 1e3; if (e < d) { d = e; mieux = [p, b]; } }
    vise = { el: mieux?.[0] ?? null, avant: false };
    if (!mieux) return;
    const b = mieux[1]; vise.avant = couche ? x < b.left + b.width / 2 : y < b.top + b.height / 2;
    trait.hidden = false; trait.className = "trait" + (couche ? " debout" : "");
    Object.assign(trait.style, couche ? { left: (vise.avant ? b.left - 6 : b.right + 2) - boite.left + pages.scrollLeft + "px", top: b.top - boite.top + "px", height: b.height + "px", width: "" } : { top: (vise.avant ? b.top - 6 : b.bottom + 2) - boite.top + pages.scrollTop + "px", left: b.left - boite.left + "px", width: b.width + "px", height: "" });
  }
  function cibleVisee() {
    const id = vise?.el?.dataset.item, jeu = id && s.jeux.find((j) => j.items.some((i) => i.id === id));
    return jeu ? { jeu, k: jeu.items.findIndex((i) => i.id === id) + (vise.avant ? 0 : 1) } : null;
  }
  const finVisee = () => { trait.hidden = true; };

  function dupliquerPage(jeu, item) { const c = { ...structuredClone(item), id: J.uid() }; jeu.items.splice(jeu.items.indexOf(item) + 1, 0, c); change(); choisir({ quoi: "item", jeu: jeu.id, item: c.id }); }
  function supprimerPage(jeu, item) {
    const liste = s.jeux.flatMap((j) => j.items.map((i) => ({ j, i }))), n = liste.findIndex((x) => x.i === item);
    jeu.items = jeu.items.filter((i) => i !== item); vider(); change();
    const v = liste[n + 1] ?? liste[n - 1]; choisir(v ? { quoi: "item", jeu: v.j.id, item: v.i.id } : { quoi: "accueil" }); dire("Page supprimée. Tu peux annuler.");
  }
  function supprimerJeu(jeu) { s.jeux = s.jeux.filter((j) => j !== jeu); change(); choisir({ quoi: "accueil" }); dire("Jeu supprimé. Tu peux annuler."); }
  function decaler(liste, x, d) { const i = liste.indexOf(x), j = i + d; if (j < 0 || j >= liste.length) return; [liste[i], liste[j]] = [liste[j], liste[i]]; refaire(); }
  function ajouterVide(jeu) { const modele = jeu.items.at(-1), i = J.nouvelElement(jeu.type, jeu.type === "quiz" && modele ? { mode: modele.mode, choix: modele.mode === "qcm" ? (modele.choix.join() === "Vrai,Faux" ? ["Vrai", "Faux"] : modele.choix.map(() => "")) : undefined } : {}); jeu.items.push(i); change(); choisir({ quoi: "item", jeu: jeu.id, item: i.id }); }

  function dessinerPages() {
    const actif = document.activeElement?.closest?.(".pages .page")?.dataset.cle, haut = pages.scrollTop, gauche = pages.scrollLeft;
    const page = (cle, nom, e, c, props, ...plus) => {
      const p = h("div.page", { role: "button", tabIndex: 0, "aria-label": nom, "data-cle": cle, "aria-current": String(choisi.quoi === c.quoi && choisi.jeu === c.jeu && choisi.item === c.item), ...props,
        onclick: (ev) => { if (!ev.target.closest("button")) choisir(c); },
        onkeydown: (ev) => { if (ev.target !== p) return; if (["Enter", " "].includes(ev.key)) { ev.preventDefault(); choisir(c); } const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key]; if (d) { ev.preventDefault(); const t = [...pages.querySelectorAll(".page")]; t[t.indexOf(p) + d]?.focus(); } if (ev.key === "Delete" && e.item) supprimerPage(e.jeu, e.item); } }, mini(cle, e), ...plus);
      return p;
    };
    let n = 0;
    mettre(pages, trait, page("accueil", "Accueil", { type: "accueil" }, { quoi: "accueil" }),
      s.jeux.map((jeu) => {
        const poignee = h("button.titrejeu", { "aria-current": String(choisi.quoi === "jeu" && choisi.jeu === jeu.id), title: "Glisse pour déplacer le jeu", onclick: () => choisir({ quoi: "jeu", jeu: jeu.id }) }, h("i", { style: { background: COULEURS[couleurId(s, "intro", jeu)]?.f } }), h("span", null, jeu.titre || J.TYPES[jeu.type].nom));
        const section = h("section.jeu", { "data-jeu": jeu.id }, h("div.enjeu", null, poignee, h("button.mini-menu", { "aria-label": "Actions pour " + jeu.titre, onclick: (ev) => ouvrirMenu(ev.currentTarget, [["Ajouter une page", () => ajouterVide(jeu)], ["Monter le jeu", () => decaler(s.jeux, jeu, -1)], ["Descendre le jeu", () => decaler(s.jeux, jeu, 1)], ["Supprimer le jeu", () => supprimerJeu(jeu), "danger"]]) }, icone("points"))),
          jeu.items.map((item, k) => {
            const souci = J.manque(jeu, item), nom = item.titre || item.lieu?.nom || item.q || (J.MOTS[jeu.type] ?? "Question") + " " + (k + 1);
            const p = page(item.id, nom, { type: "question", jeu, item, n: k }, { quoi: "item", jeu: jeu.id, item: item.id }, { "data-item": item.id }, h("span.num", null, String(++n)), (souci || item.averifier) && h("span.souci", { title: souci || "À vérifier" }, souci ? "!" : "?"),
              h("button.mini-menu", { "aria-label": "Actions pour " + nom, "data-sans-glisser": "", onclick: (ev) => ouvrirMenu(ev.currentTarget, [["Dupliquer", () => dupliquerPage(jeu, item)], ["Monter", () => decaler(jeu.items, item, -1)], ["Descendre", () => decaler(jeu.items, item, 1)], ["Supprimer", () => supprimerPage(jeu, item), "danger"]]) }, icone("points")));
            glissable(p, { fantome: () => p.querySelector(".mini").cloneNode(true), debut: () => p.classList.add("enlair"), bouge: (x, y) => viser(x, y, ".page[data-item]", p), fin: (x, y, annule) => {
              p.classList.remove("enlair"); const c = !annule && cibleVisee(); finVisee(); if (!c) return;
              const de = jeu.items.indexOf(item); jeu.items.splice(de, 1); if (c.jeu === jeu && de < c.k) c.k--;
              const j = inserer(item, { ...jeu, items: [] }, c); vider(); change(); choisir({ quoi: "item", jeu: j.id, item: item.id });
            } });
            return p;
          }), h("button.plus", { "aria-label": "Ajouter une page à " + jeu.titre, title: "Ajouter une page à ce jeu", onclick: () => ajouterVide(jeu) }, icone("plus")));
        glissable(poignee, { fantome: () => poignee.cloneNode(true), debut: () => section.classList.add("enlair"), bouge: (x, y) => viser(x, y, "section.jeu", section), fin: (x, y, annule) => {
          section.classList.remove("enlair"); const v = vise; finVisee(); if (annule || !v?.el) return;
          const autre = s.jeux.find((j) => j.id === v.el.dataset.jeu); s.jeux = s.jeux.filter((j) => j !== jeu); s.jeux.splice(s.jeux.indexOf(autre) + (v.avant ? 0 : 1), 0, jeu); change(); choisir({ quoi: "jeu", jeu: jeu.id });
        } });
        return section;
      }), h("button.ajouterpage", { onclick: () => ouvrirOnglet("ajouter") }, icone("plus"), "Ajouter"));
    const vivants = new Set(["accueil", ...s.jeux.flatMap((j) => j.items.map((i) => i.id))]);
    for (const c of minis.keys()) if (!vivants.has(c)) minis.delete(c);
    pages.scrollTop = haut; pages.scrollLeft = gauche;
    if (actif) pages.querySelector(`[data-cle="${actif}"]`)?.focus({ preventScroll: true });
  }

  // --- La page, modifiable sur place ---
  let message; function dire(t) { info.textContent = t; clearTimeout(message); if (t) message = setTimeout(() => (info.textContent = ""), 6000); }
  const enNombre = (chemin) => /\.p$/.test(chemin) || (chemin === "reponse" && jeuDe()?.type === "proche");
  const lire = (chemin) => chemin.split(".").reduce((o, k) => o?.[k], porteur());
  function dessinerScene(force) {
    if (force) tv.oublier();
    tv.montrer(J.vueEdition(s, etape()));
    const item = itemDe(), jeu = jeuDe();
    mettre(faces, item && jeu.type !== "libre" && [["question", "Question"], ["reponse", "Réponse"]].map(([f, n]) => h("button", { "aria-pressed": String(face === f), onclick: () => { face = f; libre = null; dessinerScene(); if (onglet === "element") onglet = "contenu"; dessinerPanneau(); } }, n)));
    for (const c of cadre.querySelectorAll("[data-c]:not([contenteditable])")) { c.spellcheck = false; try { c.contentEditable = "plaintext-only"; } catch { c.contentEditable = "true"; } c.setAttribute("role", "textbox"); c.setAttribute("aria-label", c.dataset.ph); }
    for (const n of cadre.querySelectorAll(".libre:not([data-pret])")) brancherLibre(n);
    for (const n of cadre.querySelectorAll(".libre")) { const oui = n.dataset.libre === libre; n.classList.toggle("choisi", oui); if (!oui) n.querySelector(".coin")?.remove(); else if (!n.querySelector(".coin")) poserCoin(n); }
    const f = cadre.querySelector("figure.media:not([data-pret])");
    if (f) {
      f.dataset.pret = ""; f.title = "Glisse l'image à gauche ou à droite";
      f.append(h("div.surimage", null, h("button", { onclick: () => fichierPour(item, face === "reponse" && item.mediaR ? "mediaR" : "media") }, "Changer"), h("button", { onclick: () => { item[face === "reponse" && item.mediaR ? "mediaR" : "media"] = null; refaire(); } }, "Retirer")));
      glissable(f, { immediat: true, peut: (e) => !e.target.closest("button"), bouge: (x, y, x0) => { f.style.translate = x - x0 + "px 0"; }, fin: (x, y, annule) => { f.style.translate = ""; if (annule) return; const b = cadre.getBoundingClientRect(); item.disposition = x > b.left + b.width / 2 ? "droite" : "gauche"; refaire(); } });
    }
  }
  function fichierPour(o, k) { const e = h("input", { type: "file", accept: "image/*,video/mp4,video/webm", onchange: async () => { const f = e.files[0]; if (!f) return; dire("Envoi en cours…"); try { o[k] = await P.envoyerMedia(f); dire(""); refaire(); } catch (x) { dire(x.message); } } }); e.click(); }
  cadre.addEventListener("focusin", (ev) => { const c = ev.target.dataset?.c; if (c && enNombre(c)) { const v = lire(c); ev.target.textContent = v == null ? "" : String(v).replace(".", ","); } });
  cadre.addEventListener("input", (ev) => {
    const n = ev.target, c = n.dataset.c, t = n.innerText.replace(/\u00a0/g, " ").replace(/\n$/, "");
    if (!t.trim()) n.textContent = "";
    if (n.dataset.libre) { libreDe().t = t; return change(true); }
    if (!c) return;
    const p = c.split("."), k = p.pop(), o = p.reduce((o, x) => o[x], porteur());
    o[k] = enNombre(c) ? J.nombre(t) : t.trim() ? t : "";
    if (porteur() === s) titre.value = s.titre;
    change(true);
  });
  cadre.addEventListener("keydown", (ev) => {
    if (!ev.target.isContentEditable) return;
    ev.stopPropagation();
    if (ev.key === "Escape" || (ev.key === "Enter" && !ev.shiftKey && ev.target.dataset.c !== "texte" && !ev.target.dataset.libre)) { ev.preventDefault(); ev.target.blur(); }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z") { ev.preventDefault(); ev.target.blur(); voyager(pile, futur); }
  });
  cadre.addEventListener("focusout", (ev) => { if (ev.target.isContentEditable) setTimeout(() => { if (!s || (cadre.contains(document.activeElement) && document.activeElement.isContentEditable)) return; dessinerScene(true); if (!panneau.contains(document.activeElement)) dessinerPanneau(); }); });
  cadre.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-bonne]"); if (b) { itemDe().bonne = +b.dataset.bonne; return refaire(); }
    if (libre && !ev.target.closest(".libre")) { libre = null; if (onglet === "element") onglet = "contenu"; dessinerScene(); dessinerPanneau(); }
  });

  // --- Éléments libres ---
  function ajouterLibre(l, x = 50, y = 50) { const n = { id: J.uid(), x, y, quand: "toujours", ...l }; (porteur().libres ??= []).push(n); libre = n.id; onglet = "element"; refaire(); }
  function retirerLibre() { const o = porteur(); o.libres = o.libres.filter((l) => l.id !== libre); libre = null; onglet = "contenu"; refaire(); }
  const guides = (v, hz) => { toile.classList.toggle("gv", v); toile.classList.toggle("gh", hz); };
  function brancherLibre(n) {
    n.dataset.pret = ""; let d = null;
    const l = () => porteur().libres.find((x) => x.id === n.dataset.libre);
    n.addEventListener("pointerdown", (ev) => { if (ev.target.closest(".coin") || n.isContentEditable) return; n.dataset.deja = libre === n.dataset.libre ? "1" : ""; if (libre !== n.dataset.libre) { libre = n.dataset.libre; onglet = "element"; dessinerScene(); dessinerPanneau(); } });
    n.addEventListener("click", () => { if (l().genre === "texte" && n.dataset.deja && !n.isContentEditable) { n.querySelector(".coin")?.remove(); try { n.contentEditable = "plaintext-only"; } catch { n.contentEditable = "true"; } n.focus(); getSelection().selectAllChildren(n); } });
    glissable(n, { immediat: true, peut: (e) => !n.isContentEditable && !e.target.closest(".coin"), bouge: (x, y, dx, dy) => {
      const b = cadre.getBoundingClientRect(); d ??= { x: dx, y: dy, x0: l().x, y0: l().y };
      let nx = d.x0 + ((x - d.x) / b.width) * 100, ny = d.y0 + ((y - d.y) / b.height) * 100;
      const cv = Math.abs(nx - 50) < 1.2, ch = Math.abs(ny - 50) < 1.8; if (cv) nx = 50; if (ch) ny = 50; guides(cv, ch);
      d.nx = Math.max(0, Math.min(100, nx)); d.ny = Math.max(0, Math.min(100, ny)); n.style.left = d.nx + "%"; n.style.top = d.ny + "%";
    }, fin: (x, y, annule) => { guides(false, false); if (d && !annule) Object.assign(l(), { x: Math.round(d.nx * 10) / 10, y: Math.round(d.ny * 10) / 10 }); d = null; tv.oublier(); refaire(); } });
  }
  function poserCoin(n) {
    const coin = h("span.coin", { title: "Agrandir ou réduire" }); let d = null; n.append(coin);
    const l = libreDe(), max = l.genre === "image" ? 100 : 80;
    glissable(coin, { immediat: true, bouge: (x, y, dx, dy) => {
      const b = cadre.getBoundingClientRect(), cx = b.left + (l.x / 100) * b.width, cy = b.top + (l.y / 100) * b.height, r = Math.hypot(x - cx, y - cy); d ??= { r: Math.hypot(dx - cx, dy - cy), t: l.taille };
      d.n = Math.round(Math.max(3, Math.min(max, (d.t * r) / Math.max(4, d.r))) * 10) / 10; if (l.genre === "image") n.style.width = d.n + "%"; else n.style.fontSize = d.n + "cqh";
    }, fin: (x, y, annule) => { if (d?.n && !annule) l.taille = d.n; d = null; tv.oublier(); refaire(); } });
  }

  // --- Images déposées ou collées ---
  const poserFichier = (f, x, y) => poserImage(() => P.envoyerMedia(f), x, y);
  async function poserImage(obtenir, x = 50, y = 50) {
    dire("Envoi en cours…");
    const cible = porteur(), jeu = jeuDe(), item = itemDe();
    try {
      const m = await obtenir(); dire("");
      if (item && !["blind", "famille"].includes(jeu.type) && !item.media) { item.media = m; if (cible === porteur()) onglet = "style"; return refaire(); }
      if (m.genre === "video") return dire("Une vidéo se pose sur une question ou une page libre qui n'a pas encore d'image.");
      if (cible === porteur()) ajouterLibre({ genre: "image", media: m, taille: 30 }, x, y);
      else { (cible.libres ??= []).push({ id: J.uid(), genre: "image", media: m, taille: 30, x, y, quand: "toujours" }); change(); }
    } catch (e) { dire(e.message); }
  }
  toile.ondragover = (ev) => { if ([...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); toile.classList.add("depot"); } };
  toile.ondragleave = (ev) => { if (!toile.contains(ev.relatedTarget)) toile.classList.remove("depot"); };
  toile.ondrop = (ev) => { ev.preventDefault(); toile.classList.remove("depot"); const f = ev.dataTransfer.files[0], b = cadre.getBoundingClientRect(); if (f) poserFichier(f, ((ev.clientX - b.left) / b.width) * 100, ((ev.clientY - b.top) / b.height) * 100); };
  document.addEventListener("paste", (ev) => { if (el.hidden || !s) return; const f = [...(ev.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/")); if (f) { ev.preventDefault(); poserFichier(f); } });
  document.addEventListener("keydown", (ev) => {
    if (el.hidden || !s || document.querySelector(".plein") || ev.target.closest?.("input,textarea,select,[contenteditable]")) return;
    const z = (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase();
    if (z === "z" && !ev.shiftKey) { ev.preventDefault(); voyager(pile, futur); } else if (z === "y" || (z === "z" && ev.shiftKey)) { ev.preventDefault(); voyager(futur, pile); }
    if (["Delete", "Backspace"].includes(ev.key) && libre) { ev.preventDefault(); retirerLibre(); }
  });

  function musique(item) {
    const info = h("small", { role: "status" }, "Le fichier reste dans ce navigateur : ouvre l'écran TV sur ce même ordinateur.");
    const dire = (e) => { info.textContent = { chargement: "Chargement…", lecture: "Extrait en cours.", absent: "Ce fichier est sur un autre appareil. Ajoute-le de nouveau ici pour l'écouter.", bloque: "Le navigateur bloque le son. Réessaie.", illisible: "Ce fichier est illisible.", depasse: "Le début dépasse la fin du morceau." }[e] ?? ""; };
    const entree = h("input", { type: "file", accept: "audio/*,.mp3,.m4a", "aria-label": "Fichier audio", onchange: async () => {
      const f = entree.files[0]; if (!f) return;
      info.textContent = "Ajout en cours…";
      try { item.audio = await P.garderAudio(f); refaire(); } catch (e) { info.textContent = e.message; entree.value = ""; }
    } });
    return [h("div.champ", null, h("span", null, "Fichier audio"), item.audio && h("div.ligne", null, h("span", null, item.audio.nom), h("button", { onclick: () => extrait(() => P.lireAudio(item.audio.id), item, dire) }, "Écouter l'extrait"), h("button", { onclick: () => couperExtrait(dire) }, "Arrêter"), h("button", { onclick: () => { couperExtrait(dire); item.audio = null; refaire(); } }, "Retirer")), h("label.fichier", null, item.audio ? "Remplacer" : "Ajouter un MP3", entree), info),
      h("div.deux", null, champ("Début (secondes)", numerique(item, "debut", { vide: 0 })), champ("Durée (secondes)", numerique(item, "duree", { vide: 20 }))),
      champ("Lien YouTube ou Spotify", texte(item, "lien", { ph: "https://", max: 500 }), "Si tu n'as pas le fichier : le lien s'ouvre sur ton téléphone, le son sort de là.")];
  }
  function lieu(item) {
    const c = creerCarte({ surPlace: (p) => placer(p) });
    const voir = () => c.montrer(item.lieu.lat == null ? [] : [{ ...item.lieu, vrai: true, couleur: "#1f1712" }]);
    const nom = texte(item.lieu, "nom", { ph: "Tour de Pise, Italie", max: 80 });
    const placer = (p) => { item.lieu.lat = Math.round(p.lat * 1e4) / 1e4; item.lieu.lng = Math.round(p.lng * 1e4) / 1e4; voir(); change(); };
    voir(); if (item.lieu.lat != null) c.centrer(item.lieu.lat, item.lieu.lng);
    return [champ("Nom du lieu", nom), h("div.champ", null, h("span", null, "Emplacement"), creerRecherche((v) => { c.centrer(v.lat, v.lng); placer(v); if (!item.lieu.nom) { item.lieu.nom = nom.value = v.nom; change(); } }), c.el, h("small", null, "Cherche une ville, puis touche la carte pour ajuster."))];
  }

  // --- Champs du panneau ---
  const texte = (o, k, props = {}) => h(props.long ? "textarea" : "input", { value: o[k] ?? "", rows: props.long, placeholder: props.ph, maxLength: props.max ?? 300, "aria-label": props.label, oninput: (ev) => { o[k] = ev.target.value; change(); } });
  const numerique = (o, k, props = {}) => h("input", { value: o[k] == null ? "" : String(o[k]).replace(".", ","), inputMode: "decimal", placeholder: props.ph, "aria-label": props.label, oninput: (ev) => { const v = J.nombre(ev.target.value); ev.target.setAttribute("aria-invalid", String(v == null && ev.target.value !== "")); o[k] = v ?? (props.vide ?? null); change(); } });
  const segments = (options, valeur, action) => h("div.segments", { role: "group" }, Object.entries(options).map(([v, n]) => h("button", { "aria-pressed": String(String(valeur) === v), onclick: () => action(v) }, n)));
  const coche = (o, k, nom) => h("label.coche", null, h("input", { type: "checkbox", checked: !!o[k], onchange: (ev) => { o[k] = ev.target.checked; refaire(); } }), nom);
  const poignee = (nom) => h("span.poignee", { title: "Glisse pour déplacer", "aria-label": "Déplacer " + nom }, icone("poignee"));
  const trier = (liste) => (de, vers) => { if (de !== vers) liste.splice(vers, 0, liste.splice(de, 1)[0]); refaire(); };

  const reglagesJeu = (jeu) => [
    jeu.type === "proche" && h("div.deux", null, bloc("Variante", segments(Object.fromEntries(Object.entries(J.VARIANTES).map(([k, v]) => [k, { classique: "Libre", calories: "Calories", poids: "Poids" }[k]])), jeu.variante, (v) => { jeu.variante = v; jeu.unite = J.VARIANTES[v].unite; refaire(); })), champ("Unité", texte(jeu, "unite", { ph: "kg, km, €…", max: 12 }))),
    jeu.type !== "libre" && h("div.deux", null, champ({ ordre: "Points par élément", famille: "Points de la manche", carte: "Multiplicateur", fausse: "Trouver la vraie", blind: "Pour le titre" }[jeu.type] ?? "Points", numerique(jeu, "points", { vide: 0 })), !["quiz", "famille"].includes(jeu.type) && champ({ ordre: "Bonus sans faute", carte: "Bonus au plus proche", fausse: "Par joueur piégé", blind: "Pour l'artiste" }[jeu.type] ?? "Bonus si exact", numerique(jeu, "bonus", { vide: 0 })), champ("Chrono (s)", numerique(jeu, "chrono", { vide: 0, ph: "30" }))),
    jeu.type === "famille" && bloc("Comptage", segments({ fixe: "Points fixes", panel: "Points du panel" }, jeu.bareme, (v) => { jeu.bareme = v; refaire(); }), h("small", null, "Les points du panel montent vite à 80 ou 100.")),
    jeu.type === "carte" && h("div.deux", null, champ("3 points (km)", numerique(jeu, "d3", { vide: 0 })), champ("2 points (km)", numerique(jeu, "d2", { vide: 0 })), champ("1 point (km)", numerique(jeu, "d1", { vide: 0 }))),
  ];
  function panAccueil() {
    const nom = h("input", { placeholder: "Prénom ou équipe", "aria-label": "Prénom ou nom d'équipe", maxLength: 30 });
    return [h("h2", null, "Joueurs ou équipes"),
      h("div.pile", null, s.joueurs.map((j) => h("div.rang", null, h("input.couleur", { type: "color", value: j.couleur, "aria-label": "Couleur de " + j.nom, oninput: (ev) => { j.couleur = ev.target.value; change(); } }), texte(j, "nom", { label: "Nom du joueur", max: 30 }), h("button.rond", { "aria-label": "Retirer " + j.nom, onclick: () => { s.joueurs = s.joueurs.filter((x) => x !== j); refaire(); } }, icone("croix"))))),
      h("form.rang", { onsubmit: (ev) => { ev.preventDefault(); if (!nom.value.trim()) return; s.joueurs.push(J.nouveauJoueur(nom.value.trim(), s.joueurs.length)); refaire(); panneau.querySelector("form.rang input")?.focus(); } }, nom, h("button.primaire", null, "Ajouter")),
      h("h2", null, "Pendant la partie"), coche(s, "sons", "Sons aux changements de page"), coche(s, "confettis", "Confettis à chaque réponse")];
  }
  function panJeu(jeu) {
    return [h("p", null, "C'est l'écran de présentation du jeu. Clique sur son titre pour le changer."), h("h2", null, "Règles du jeu"), reglagesJeu(jeu), h("div.ligne", null, h("button.primaire", { onclick: () => ajouterVide(jeu) }, icone("plus"), "Ajouter une page"), h("button", { onclick: () => supprimerJeu(jeu) }, icone("corbeille"), "Supprimer le jeu"))];
  }
  function panItem(jeu, item) {
    const t = jeu.type, vf = item.mode === "qcm" && item.choix?.join() === "Vrai,Faux", souci = J.manque(jeu, item);
    return [
      h("p", null, { blind: "Remplis le titre et l'artiste, puis ajoute la musique.", carte: "Écris la question dans la page, puis place le lieu sur la carte.", libre: "Clique sur un texte de la page pour l'écrire. Ajoute des images, du texte et des stickers avec la barre du haut." }[t] ?? "Clique sur un texte de la page pour l'écrire. Dépose une image dessus pour l'ajouter."),
      item.averifier && h("div.alerte", null, h("span", null, "Écrit par Claude : vérifie la réponse."), h("button", { onclick: () => { delete item.averifier; refaire(); } }, "C'est vérifié")),
      !item.averifier && souci && h("p.manque", null, souci + "."),
      t === "quiz" && [bloc("Type de réponse", segments({ qcm: "Choix", vf: "Vrai ou faux", libre: "Libre" }, item.mode === "libre" ? "libre" : vf ? "vf" : "qcm", (v) => { item.mode = v === "libre" ? "libre" : "qcm"; if (v === "vf") item.choix = ["Vrai", "Faux"]; else if (v === "qcm" && vf) item.choix = ["", "", "", ""]; item.bonne = Math.min(item.bonne, item.choix.length - 1); refaire(); })),
        item.mode === "libre" ? champ("Bonne réponse", texte(item, "reponse")) : [bloc("Bonne réponse", segments(Object.fromEntries(item.choix.map((_, i) => [i, J.LETTRES[i]])), item.bonne, (v) => { item.bonne = +v; refaire(); }), h("small", null, "Tu peux aussi cliquer sur la lettre, dans la page.")),
          !vf && bloc("Nombre de choix", segments({ 2: "2", 3: "3", 4: "4" }, item.choix.length, (v) => { while (item.choix.length < +v) item.choix.push(""); item.choix.length = +v; item.bonne = Math.min(item.bonne, +v - 1); refaire(); }))]],
      t === "proche" && champ((jeu.variante === "poids" ? "Poids à rapporter" : "Bonne réponse") + (jeu.unite ? ` (${jeu.unite})` : ""), numerique(item, "reponse")),
      t === "fausse" && champ("Vraie réponse", texte(item, "reponse", { max: 80 })),
      t === "ordre" && bloc("Dans le bon ordre", h("small", null, "La TV les mélange. Glisse pour réordonner."), triable(h("div.pile", null, item.elements.map((e, i) => h("div.rang", null, poignee("l'élément"), texte(e, "t", { label: "Élément " + (i + 1), ph: "Élément", max: 60 }), h("div.valeur", null, texte(e, "v", { label: "Valeur " + (i + 1), ph: "Date…", max: 20 })), item.elements.length > 3 && h("button.rond", { "aria-label": "Retirer l'élément " + (i + 1), onclick: () => { item.elements.splice(i, 1); refaire(); } }, icone("croix"))))), trier(item.elements)), item.elements.length < 6 && h("button", { onclick: () => { item.elements.push({ t: "", v: "" }); refaire(); } }, icone("plus"), "Élément")),
      t === "famille" && bloc("Réponses du panel", triable(h("div.pile", null, item.reponses.map((r, i) => h("div.rang", null, poignee("la réponse"), texte(r, "t", { label: "Réponse " + (i + 1), ph: "Réponse", max: 40 }), h("div.valeur", null, numerique(r, "p", { ph: "Points", label: "Points " + (i + 1) })), item.reponses.length > 3 && h("button.rond", { "aria-label": "Retirer la réponse " + (i + 1), onclick: () => { item.reponses.splice(i, 1); refaire(); } }, icone("croix"))))), trier(item.reponses)), item.reponses.length < 8 && h("button", { onclick: () => { item.reponses.push({ t: "", p: null }); refaire(); } }, icone("plus"), "Réponse")),
      t === "carte" && lieu(item),
      t === "blind" && [h("div.deux", null, champ("Titre", texte(item, "titre", { max: 80 })), champ("Artiste", texte(item, "artiste", { max: 80 }))), musique(item)],
      !["blind", "famille", "libre", "carte"].includes(t) && bloc("Image de la réponse", item.mediaR ? h("div.vignette", null, item.mediaR.genre === "video" ? h("video", { src: P.urlMedia(item.mediaR), preload: "metadata" }) : h("img", { src: P.urlMedia(item.mediaR), alt: "" }), h("button", { onclick: () => { item.mediaR = null; refaire(); } }, "Retirer")) : h("button", { onclick: () => fichierPour(item, "mediaR") }, icone("image"), "Ajouter"), h("small", null, "Remplace l'image de la question à la révélation.")),
      t !== "libre" && h("details", { open: s === reglagesOuverts, ontoggle: (ev) => (reglagesOuverts = ev.target.open ? s : null) }, h("summary", null, "Points et chrono de tout le jeu"), reglagesJeu(jeu)),
    ];
  }
  let reglagesOuverts = null;
  function panStyle() {
    const jeu = jeuDe(), item = itemDe(), tous = () => s.jeux.flatMap((j) => [j, ...j.items]);
    const choix = item ? { page: "Cette page", jeu: "Ce jeu", soiree: "Toute la soirée" } : { page: jeu ? "Ce jeu" : "L'accueil", soiree: "Toute la soirée" };
    if (!(portee in choix)) portee = "page";
    /** Applique un réglage à la portée choisie ; `null` revient au thème. */
    const poser = (k, v) => { const c = portee === "soiree" ? [s, ...tous()] : portee === "jeu" || (jeu && !item) ? [jeu, ...jeu.items] : [item ?? s]; for (const o of c) if (v == null) delete o[k]; else o[k] = v; refaire(); };
    const actuel = couleurId(s, etape().type, jeu, item), hab = habillage(s, etape().type, jeu, item);
    const { f, e, x } = hab.couleurs;
    return [
      item?.media?.credit && h("small", null, "Image : " + item.media.credit),
      item?.media && [bloc("Place de l'image", h("div.cartesmini", null, Object.entries(DISPOSITIONS).map(([d, n]) => h("button.dispo", { "data-d": d, "aria-label": n, title: n, "aria-pressed": String((item.disposition ?? "gauche") === d), onclick: () => { item.disposition = d; refaire(); } }, h("i"), h("b"))))),
        item.media.genre === "image" && jeu.type !== "libre" && bloc("Apparition de l'image", segments({ aucun: "Normale", flou: "Floue", zoom: "Zoomée", cases: "En cases" }, item.effet, (v) => { item.effet = v; tv.oublier(); refaire(); }), h("small", null, "Elle se dévoile en 20 secondes."))],
      bloc("Appliquer à", segments(choix, portee, (v) => { portee = v; dessinerPanneau(); })),
      bloc("Couleur", h("div.couleurs", null, Object.entries(COULEURS).map(([id, c]) => h("button.goutte", { "aria-label": c.nom, title: c.nom, "aria-pressed": String(actuel === id), style: { background: c.f, color: c.e }, onclick: () => poser("couleur", id) }, "Aa"))), h("button", { onclick: () => poser("couleur", null) }, "Couleur du thème")),
      bloc("Motif", h("div.cartesmini", null, Object.entries(MOTIFS).map(([id, n]) => h("button.motif", { "aria-pressed": String(hab.motif === id), onclick: () => poser("motif", id) }, h("div.mini.tv", { "data-motif": id, style: { "--f": f, "--e": e, "--x": x } }), n)))),
      bloc("Thème de la soirée", h("div.cartesmini.themes", null, Object.entries(THEMES).map(([id, t]) => h("button.theme", { "aria-pressed": String((s.theme ?? "chaleureux") === id), onclick: () => { s.theme = id; for (const o of [s, ...tous()]) delete o.couleur; refaire(); } }, h("div", null, ["accueil", "quiz", "proche", "carte", "fausse", "famille"].map((k) => h("i", { style: { background: COULEURS[t[k]].f } }))), t.nom)))),
    ];
  }
  function ajouterModele(p, cible) {
    const j = creerPage(p), item = j.items[0], jeu = jeuDe(), i = itemDe();
    const c = cible ?? (jeu ? { jeu, k: i ? jeu.items.indexOf(i) + 1 : jeu.items.length } : null);
    const ou = inserer(item, j, c); change(); choisir({ quoi: "item", jeu: ou.id, item: item.id });
  }
  function panAjouter() {
    const groupes = Map.groupBy ? Map.groupBy(PAGES, (p) => p.groupe) : PAGES.reduce((m, p) => m.set(p.groupe, [...(m.get(p.groupe) ?? []), p]), new Map());
    return [h("p", null, "Clique sur un modèle, ou glisse-le parmi tes pages."), [...groupes].map(([g, liste]) => [h("h2", null, g), h("div.modeles", null, liste.map((p) => {
      const j = creerPage(p), d = h("div.mini"); creerTv(d, { muet: true }).montrer(J.vueEtape({ ...s, jeux: [j] }, vierge, { type: "question", jeu: j, item: j.items[0], n: 0 }));
      const b = h("button.modele", { onclick: () => ajouterModele(p) }, d, h("span", null, p.nom));
      glissable(b, { fantome: () => d.cloneNode(true), bouge: (x, y) => viser(x, y, ".page[data-item]"), fin: (x, y, annule) => { const v = vise, c = cibleVisee(); finVisee(); if (!annule && v) ajouterModele(p, c ?? undefined); } });
      return b;
    }))])];
  }
  let cherche = "", trouvees = [], recherche = null;
  function panImage() {
    const champR = h("input", { type: "search", placeholder: "Tour Eiffel, chaton, guitare…", "aria-label": "Chercher une image", value: cherche, oninput: () => { cherche = champR.value; lier(); } });
    const statut = h("p", { role: "status" }), grille = h("div.trouvees"), liens = h("div.ligne");
    const montrer = () => mettre(grille, trouvees.map((i) => h("button", { title: [i.titre, i.credit].filter(Boolean).join(" · "), "aria-label": "Ajouter l'image " + i.titre, onclick: () => poserImage(() => P.importerImage(i)) }, h("img", { src: i.url, alt: "", loading: "lazy" }))));
    const lier = () => { const q = encodeURIComponent(cherche.trim()); mettre(liens, [["Google Images", "https://www.google.com/search?udm=2&q="], ["Wikimedia Commons", "https://commons.wikimedia.org/w/index.php?ns6=1&search="], ["Pexels", "https://www.pexels.com/fr-fr/chercher/"]].map(([n, u]) => (q ? h("a.bouton", { href: u + q, target: "_blank", rel: "noopener" }, n) : h("button", { type: "button", disabled: true }, n)))); };
    const ici = [h("form.rang", { onsubmit: async (ev) => {
      ev.preventDefault(); if (!cherche.trim()) return;
      recherche?.abort(); const moi = (recherche = new AbortController()); statut.textContent = "Recherche…"; trouvees = []; montrer();
      try { const r = await P.chercherImages(cherche.trim(), moi.signal); if (moi !== recherche) return; trouvees = r; montrer(); statut.textContent = r.length ? "Clique sur une image pour l'ajouter." : "Aucune image trouvée. Essaie d'autres mots."; }
      catch (e) { if (moi === recherche) statut.textContent = "La recherche a échoué. Vérifie ta connexion et réessaie."; }
    } }, champR, h("button.primaire", null, "Chercher")), statut, grille];
    const coller = h("div.coller", { contentEditable: "true", role: "textbox", "aria-label": "Colle une image ici", oninput: () => mettre(coller), onpaste: (ev) => { if (![...ev.clipboardData.files].some((f) => f.type.startsWith("image/"))) { ev.preventDefault(); dire("Il n'y a pas d'image à coller. Utilise « Copier l'image », pas « Copier le lien »."); } } });
    const ailleurs = [champR, liens, h("ol.etapes", null, ["Écris ce que tu cherches et ouvre un des sites.", "Sur l'image choisie, fais « Copier l'image » (clic droit, ou appui long au téléphone).", "Reviens ici et colle-la dans le cadre."].map((t) => h("li", null, t))), coller];
    lier(); if (P.rechercheImages) montrer();
    return [h("h2", null, "Chercher sur Internet"), P.rechercheImages ? ici : ailleurs, h("h2", null, "Depuis cet appareil"), h("button", { onclick: () => fichier.click() }, icone("image"), "Choisir un fichier")];
  }
  function panStickers() { return [h("p", null, "Clique pour poser le sticker, puis glisse-le où tu veux."), h("div.stickers", null, STICKERS.map((t) => h("button", { "aria-label": "Sticker " + t, onclick: () => ajouterLibre({ genre: "emoji", t, taille: 24 }, 82, 24) }, t)))]; }
  function panElement() {
    const l = libreDe(); if (!l) return null;
    const borne = (k, nom, min, max) => champ(nom, h("input", { type: "range", min, max, step: 1, value: l[k] ?? 0, oninput: (ev) => { l[k] = +ev.target.value; change(); } })), liste = porteur().libres;
    return [h("h2", null, { texte: "Texte", emoji: "Sticker", image: "Image" }[l.genre]), l.genre === "texte" && [h("p", null, "Clique une seconde fois sur le texte pour l'écrire."), champ("Texte", texte(l, "t", { long: 2 })), bloc("Couleur", segments({ e: "Texte", x: "Accent", f: "Fond" }, l.couleur, (v) => { l.couleur = v; refaire(); }))],
      borne("taille", "Taille", 3, l.genre === "image" ? 100 : 80), borne("angle", "Inclinaison", -45, 45),
      itemDe() && jeuDe().type !== "libre" && bloc("Visible", segments({ toujours: "Toujours", question: "Question", reponse: "Réponse" }, l.quand, (v) => { l.quand = v; refaire(); })),
      h("div.ligne", null, h("button", { onclick: () => { liste.push(liste.splice(liste.indexOf(l), 1)[0]); refaire(); } }, "Premier plan"), h("button", { onclick: () => ajouterLibre({ ...structuredClone(l), id: J.uid() }, Math.min(95, l.x + 4), Math.min(95, l.y + 5)) }, "Dupliquer"), h("button", { onclick: retirerLibre }, icone("corbeille"), "Supprimer"))];
  }
  function panClaude() {
    if (!P.services.sample) return h("p", null, "La génération n'est pas disponible ici.");
    const jeu0 = jeuDe(), type = h("select", null, Object.entries(J.TYPES).filter(([t]) => t !== "libre").map(([t, d]) => h("option", { value: t, selected: t === (jeu0?.type === "libre" ? "quiz" : jeu0?.type) }, d.nom)));
    const theme = h("input", { placeholder: "Animaux, cuisine, années 90…" }), combien = h("select", null, [3, 5, 8, 10, 15].map((n) => h("option", { selected: n === 5 }, String(n)))), niveau = h("select", null, NIVEAUX.map((n) => h("option", { selected: n === "familial" }, n)));
    const statut = h("p", { role: "status" }), go = h("button.primaire", null, icone("claude"), "Générer");
    return h("form.generer", { onsubmit: async (ev) => {
      ev.preventDefault(); if (generation) return generation.abort();
      generation = new AbortController(); go.textContent = "Arrêter"; statut.textContent = "Claude écrit les questions…";
      const cible = s.id, jeu = jeu0?.type === type.value ? jeu0 : J.nouveauJeu(type.value); let fin = "";
      try {
        const items = J.lireElements(jeu.type, await P.generer(J.promptQuestions(jeu, { theme: theme.value.trim(), combien: +combien.value, niveau: niveau.value }), generation.signal));
        if (!items.length) throw new Error("Aucune question exploitable. Relance la génération.");
        if (s?.id !== cible) return;
        const vif = s.jeux.find((j) => j.id === jeu.id);
        if (vif) vif.items = vif.items.filter((i) => i.q || i.titre || i.media || i.reponse || i.lieu?.nom).concat(items); else { jeu.items = items; s.jeux.push(jeu); }
        change(); choisir({ quoi: "item", jeu: jeu.id, item: items[0].id });
        dire(`${pluriel(items.length, "page")} ajoutée${items.length > 1 ? "s" : ""}. Vérifie les réponses avant de jouer.`);
      } catch (e) { fin = e.message; }
      finally { generation = null; mettre(go, icone("claude"), "Générer"); statut.textContent = fin; }
    } }, h("h2", null, "Des questions par Claude"), champ("Jeu", type), champ("Thème", theme), h("div.deux", null, champ("Nombre", combien), champ("Niveau", niveau)), go, statut);
  }

  function dessinerPanneau() {
    if (onglet === "element" && !libreDe()) onglet = "contenu";
    const jeu = jeuDe(), item = itemDe(), haut = panneau.scrollTop, meme = panneau.dataset.o === onglet + choisi.jeu + choisi.item;
    mettre(onglets, [onglet === "element" && ["element", "Élément"], ["contenu", !jeu ? "Soirée" : "Contenu"], ["style", "Style"], ["ajouter", "Ajouter"], ["claude", "Claude"]].filter(Boolean).map(([o, n]) => h("button", { role: "tab", "aria-selected": String(onglet === o || (o === "ajouter" && ["stickers", "image"].includes(onglet))), onclick: () => ouvrirOnglet(o) }, n)));
    mettre(panneau, [{ contenu: () => (item ? panItem(jeu, item) : jeu ? panJeu(jeu) : panAccueil()), style: panStyle, ajouter: panAjouter, stickers: panStickers, image: panImage, element: panElement, claude: panClaude }[onglet]()]);
    panneau.dataset.o = onglet + choisi.jeu + choisi.item; panneau.scrollTop = meme ? haut : 0;
  }
  function dessinerTout() {
    const jeu = jeuDe(); if ((choisi.jeu && !jeu) || (choisi.item && !itemDe())) choisi = { quoi: "accueil" };
    if (document.activeElement !== titre) titre.value = s.titre;
    dessinerPages(); dessinerScene(true); dessinerPanneau(); dessinerHistorique();
  }

  // --- Aperçu plein écran ---
  function apercevoir() {
    const liste = J.etapes(s), partie = J.nouvellePartie(), ecran = h("div"), pos = h("span"); let i = Math.max(0, liste.findIndex((e) => e.cle === (choisi.item ? choisi.item + (face === "reponse" ? "/r" : "/q") : choisi.jeu ?? "accueil")));
    const aller = (d) => { i = Math.max(0, Math.min(liste.length - 1, i + d)); partie.etape = liste[i].cle; partie.reveles = liste.slice(0, i + 1).filter((e) => e.type === "reponse").map((e) => e.item.id); t.montrer(J.vueTv(s, partie)); pos.textContent = `${i + 1} sur ${liste.length}`; av.disabled = !i; ap.disabled = i === liste.length - 1; };
    const av = h("button", { onclick: () => aller(-1) }, "Retour"), ap = h("button.primaire", { onclick: () => aller(1) }, "Suivant");
    const boite = h("div.plein", { role: "dialog", "aria-modal": "true", "aria-label": "Aperçu de la soirée" }, ecran, h("div.ligne", null, av, ap, pos, h("button", { onclick: () => fermer() }, icone("croix"), "Fermer"))), t = creerTv(ecran, { muet: true }), avant = document.activeElement;
    const touche = (e) => { if (e.key === "Escape") fermer(); if (["ArrowRight", "PageDown"].includes(e.key)) aller(1); if (["ArrowLeft", "PageUp"].includes(e.key)) aller(-1); };
    function fermer() { boite.remove(); removeEventListener("keydown", touche); removeEventListener("hashchange", fermer); avant?.focus?.(); }
    addEventListener("keydown", touche); addEventListener("hashchange", fermer); document.body.append(boite); aller(0); ap.focus();
  }

  return {
    ouvrir(id) {
      if (s?.id === id) return true;
      enregistrer();
      const trouve = etat.soirees.find((x) => x.id === id);
      if (!trouve) { s = null; return false; }
      s = structuredClone(trouve); minis.clear(); pile = [JSON.stringify(s)]; futur = []; clearTimeout(releve); releve = null; libre = null; face = "question"; etatEl.textContent = "Enregistré"; dire("");
      const j = s.jeux[0]; choisi = j ? { quoi: "item", jeu: j.id, item: j.items[0].id } : { quoi: "accueil" }; onglet = j ? "contenu" : "ajouter"; dessinerTout();
      return true;
    },
    fermer() { enregistrer(); s = null; },
    // Une modification faite sur un autre appareil remplace la nôtre seulement si rien n'est en cours ici.
    maj() { if (!s || sale || P.occupe("soirees/" + s.id)) return; const d = etat.soirees.find((x) => x.id === s.id); if (d && d.maj > s.maj) { s = structuredClone(d); pile = [JSON.stringify(s)]; futur = []; dessinerTout(); } },
    services() { if (s && onglet === "claude" && !generation) dessinerPanneau(); },
    etat(e) { if (e === "ok" && !sale) etatEl.textContent = "Enregistré"; if (e === "encours") etatEl.textContent = "Enregistrement…"; if (["erreur", "plein", "refuse"].includes(e)) etatEl.textContent = "Non enregistré"; },
  };
}
