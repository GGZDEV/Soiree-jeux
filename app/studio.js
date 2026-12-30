import { h, mettre, pluriel } from "./dom.js";
import * as P from "./plateforme.js";
import * as J from "./jeux.js";
import * as B from "./banque.js";
import { creerTv } from "./tv.js";
import { creerCarte, creerRecherche } from "./carte.js";
import { extrait, couperExtrait } from "./sons.js";
import { glissable, triable } from "./glisser.js";
import { icone } from "./icones.js";
import { couleurDe } from "./styles.js";

const champ = (nom, controle, aide) => h("label.champ", null, h("span", null, nom), controle, aide && h("small", null, aide));
const bloc = (nom, ...contenu) => h("div.champ", null, h("span", null, nom), ...contenu);
const TYPES = ["famille", "quiz", "proche", "ordre", "carte", "fausse", "blind", "pub", "libre"];
const nomItem = (jeu, i, k) => i.titre || (jeu.type === "pub" && i.reponse) || i.q || i.lieu?.nom || `${J.MOTS[jeu.type] ?? "Question"} ${k + 1}`;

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
  let s = null, choisi = null, face = "question", onglet = "famille", outil = "", cat = "", filtre = "", combien = 40, banque = null, vues = new Set();
  let sale = false, delai, generation = null, pile = [], futur = [], releve;

  // --- Structure ---
  const etatEl = h("span.etat", { role: "status" }), titre = h("input.titre", { "aria-label": "Nom de la soirée", maxLength: 60 });
  const bAnnuler = h("button.rond", { "aria-label": "Annuler", title: "Annuler (Ctrl+Z)", onclick: () => voyager(pile, futur) }, icone("annuler")), bRetablir = h("button.rond", { "aria-label": "Rétablir", title: "Rétablir", onclick: () => voyager(futur, pile) }, icone("retablir"));
  const joueurs = h("div.equipes"), conducteur = h("div.conducteur", { "data-defile": "" }), trait = h("div.trait", { hidden: true }), duree = h("span.duree");
  const cadre = h("div.cadretv"), toile = h("div.toile", null, cadre), faces = h("div.faces"), info = h("p.info", { role: "status" });
  const banqueEl = h("section.banque"), edition = h("section.edition", { hidden: true }), panneau = h("div.panneauoutil"), droite = h("div.droite", null, banqueEl, edition);
  mettre(el, h("div.barrehaut", null, h("a.rond", { href: "#creation", "aria-label": "Mes soirées", title: "Mes soirées" }, icone("retour")), titre, etatEl, bAnnuler, bRetablir, h("button", { onclick: () => apercevoir() }, icone("jouer"), h("span", null, "Aperçu")), h("button.primaire", { onclick: () => { enregistrer(); P.lancer(s.id); location.hash = "telecommande"; } }, "Lancer")),
    h("div.atelier", null, h("section.masoiree", null, h("div.entetesoiree", null, h("h2", null, "Ma soirée"), duree), joueurs, conducteur), droite), info);
  const tv = creerTv(cadre, { muet: true });
  titre.oninput = () => { s.titre = titre.value; change(); };
  let message; function dire(t) { info.textContent = t; clearTimeout(message); if (t) message = setTimeout(() => (info.textContent = ""), 5000); }

  // --- Enregistrement et historique ---
  function enregistrer() { clearTimeout(delai); if (!sale) return; sale = false; s.maj = Date.now(); etat.soirees = etat.soirees.map((x) => (x.id === s.id ? structuredClone(s) : x)); P.sauverSoiree(s); }
  function noter() { clearTimeout(releve); releve = null; const j = JSON.stringify(s); if (j !== pile.at(-1)) { pile.push(j); if (pile.length > 60) pile.shift(); futur = []; } dessinerHistorique(); }
  /** `doux` : la frappe est en cours sur la page, on ne la redessine pas. */
  function change(doux) {
    sale = true; etatEl.textContent = "Enregistrement…"; clearTimeout(delai); delai = setTimeout(enregistrer, 600);
    clearTimeout(releve); releve = setTimeout(noter, 400);
    dessinerConducteur(); if (!doux) dessinerScene(); dessinerHistorique();
  }
  const refaire = () => { change(); dessinerPanneau(); };
  function voyager(de, vers) {
    if (releve) noter();
    if (de === pile ? pile.length < 2 : !futur.length) return;
    const j = de.pop(); vers.push(j); s = JSON.parse(de === pile ? pile.at(-1) : j);
    sale = true; clearTimeout(delai); delai = setTimeout(enregistrer, 600); etatEl.textContent = "Enregistrement…"; dessinerTout();
  }
  function dessinerHistorique() { bAnnuler.disabled = pile.length < 2 && !releve; bRetablir.disabled = !futur.length; }
  addEventListener("pagehide", enregistrer);
  document.addEventListener("visibilitychange", () => { if (document.hidden) enregistrer(); });
  document.addEventListener("keydown", (ev) => {
    if (el.hidden || !s || document.querySelector(".plein") || ev.target.closest?.("input,textarea,select,[contenteditable]")) return;
    const z = (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase();
    if (z === "z" && !ev.shiftKey) { ev.preventDefault(); voyager(pile, futur); } else if (z === "y" || (z === "z" && ev.shiftKey)) { ev.preventDefault(); voyager(futur, pile); }
    if (ev.key === "Escape" && choisi) fermerEdition();
  });

  // --- Sélection ---
  const jeuDe = () => s.jeux.find((j) => j.id === choisi?.jeu), itemDe = () => jeuDe()?.items.find((i) => i.id === choisi?.item);
  function ouvrir(jeu, item) { choisi = { jeu: jeu.id, item: item?.id }; face = "question"; outil = ""; dessinerTout(); if (matchMedia("(max-width: 900px)").matches) droite.scrollIntoView({ behavior: "smooth", block: "start" }); }
  function fermerEdition() { choisi = null; dessinerTout(); }

  // --- Ma soirée ---
  function dessinerJoueurs() {
    if (joueurs.contains(document.activeElement) && document.activeElement.value) return;
    const refocus = joueurs.contains(document.activeElement), nom = h("input", { placeholder: s.joueurs.length ? "Ajouter…" : "Ajoute les joueurs ou équipes", "aria-label": "Ajouter un joueur ou une équipe", maxLength: 30 });
    mettre(joueurs, s.joueurs.map((j) => h("button.equipe", { style: { "--j": j.couleur }, title: "Retirer " + j.nom, "aria-label": "Retirer " + j.nom, onclick: () => { s.joueurs = s.joueurs.filter((x) => x !== j); change(); dessinerJoueurs(); } }, j.nom, icone("croix"))),
      h("form", { onsubmit: (ev) => { ev.preventDefault(); const n = nom.value.trim(); if (!n) return; nom.value = ""; for (const x of n.split(/\s*,\s*/).filter(Boolean)) s.joueurs.push(J.nouveauJoueur(x, s.joueurs.length)); change(); dessinerJoueurs(); } }, nom));
    if (refocus) joueurs.querySelector("input").focus();
  }
  const vider = () => (s.jeux = s.jeux.filter((j) => j.items.length));
  let vise = null;
  function viser(y, selecteur, exclu) {
    const boite = conducteur.getBoundingClientRect(); trait.hidden = true; vise = null;
    let d = Infinity, mieux = null;
    for (const p of conducteur.querySelectorAll(selecteur)) { if (p === exclu) continue; const b = p.getBoundingClientRect(), e = Math.abs(y - b.top - b.height / 2); if (e < d) { d = e; mieux = [p, b]; } }
    if (!mieux) return;
    const [p, b] = mieux; vise = { el: p, avant: y < b.top + b.height / 2 }; trait.hidden = false; trait.style.top = (vise.avant ? b.top - 3 : b.bottom - 1) - boite.top + conducteur.scrollTop + "px";
  }
  function decaler(liste, x, d) { const i = liste.indexOf(x), j = i + d; if (j < 0 || j >= liste.length) return; [liste[i], liste[j]] = [liste[j], liste[i]]; change(); }
  function retirer(jeu, item) { jeu.items = jeu.items.filter((i) => i !== item); vider(); if (choisi?.item === item.id) choisi = null; change(); dessinerTout(); dire("Question retirée. Tu peux annuler."); }
  function dessinerConducteur() {
    const haut = conducteur.scrollTop, m = B.minutes(s);
    duree.textContent = s.jeux.length ? "environ " + (m < 60 ? m + " min" : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`) : "";
    mettre(conducteur, trait, !s.jeux.length && h("p.vide", null, "Clique sur une question de la banque : elle se range ici, dans le bon jeu."), s.jeux.map((jeu) => {
      const tete = h("div.titrejeu", null, h("button.nomjeu", { title: "Glisse pour déplacer le jeu", "aria-current": String(choisi?.jeu === jeu.id && !choisi.item), onclick: () => ouvrir(jeu) }, h("span", null, jeu.titre || J.TYPES[jeu.type].nom), h("b", null, String(jeu.items.length))),
        h("button.rond", { "aria-label": "Actions pour " + jeu.titre, onclick: (ev) => ouvrirMenu(ev.currentTarget, [["Titre, points et chrono", () => ouvrir(jeu)], ["Monter", () => decaler(s.jeux, jeu, -1)], ["Descendre", () => decaler(s.jeux, jeu, 1)], ["Retirer ce jeu", () => { s.jeux = s.jeux.filter((j) => j !== jeu); choisi = null; change(); dessinerTout(); dire("Jeu retiré. Tu peux annuler."); }, "danger"]]) }, icone("points")));
      const section = h("section.jeu", { "data-jeu": jeu.id, style: { "--c": couleurDe(jeu.type) } }, tete, h("ol", null, jeu.items.map((item, k) => {
        const souci = J.manque(jeu, item), nom = nomItem(jeu, item, k);
        const li = h("li.ligneq", { "data-item": item.id, "aria-current": String(choisi?.item === item.id) }, h("button.texteq", { onclick: () => ouvrir(jeu, item), onkeydown: (ev) => { if (ev.altKey && ["ArrowUp", "ArrowDown"].includes(ev.key)) { ev.preventDefault(); decaler(jeu.items, item, ev.key === "ArrowUp" ? -1 : 1); conducteur.querySelector(`[data-item="${item.id}"] .texteq`)?.focus(); } } }, h("span", null, nom), (souci || item.averifier) && h("small", null, souci || "À vérifier")), h("button.rond", { "aria-label": "Retirer " + nom, "data-sans-glisser": "", onclick: () => retirer(jeu, item) }, icone("croix")));
        glissable(li, { fantome: () => li.cloneNode(true), debut: () => li.classList.add("enlair"), bouge: (x, y) => viser(y, `[data-jeu="${jeu.id}"] .ligneq`, li), fin: (x, y, annule) => { li.classList.remove("enlair"); trait.hidden = true; const v = vise; if (annule || !v) return; const l = jeu.items.filter((i) => i !== item), n = l.findIndex((i) => i.id === v.el.dataset.item); l.splice(n + (v.avant ? 0 : 1), 0, item); jeu.items = l; change(); } });
        return li;
      })));
      glissable(tete.firstChild, { fantome: () => tete.cloneNode(true), debut: () => section.classList.add("enlair"), bouge: (x, y) => viser(y, "section.jeu", section), fin: (x, y, annule) => { section.classList.remove("enlair"); trait.hidden = true; const v = vise; if (annule || !v) return; const autre = s.jeux.find((j) => j.id === v.el.dataset.jeu); s.jeux = s.jeux.filter((j) => j !== jeu); s.jeux.splice(s.jeux.indexOf(autre) + (v.avant ? 0 : 1), 0, jeu); change(); } });
      return section;
    }));
    conducteur.scrollTop = haut;
  }

  // --- La banque ---
  /** Les questions écrites à la main dans les autres soirées, réutilisables d'un clic. */
  const miennes = (type) => { const vu = new Set(); return etat.soirees.filter((x) => x.id !== s.id).flatMap((x) => x.jeux.filter((j) => j.type === type).flatMap((j) => j.items.filter((i) => !i.bq && !J.manque(j, i)).map((item, k) => ({ id: "m" + item.id, c: "Les miennes", q: nomItem(j, item, k), mienne: { jeu: j, item } })))).filter((x) => !vu.has(x.q) && vu.add(x.q)); };
  const placees = () => new Map(s.jeux.flatMap((j) => j.items.filter((i) => i.bq).map((i) => [i.bq, { j, i }])));
  function ajouterBanque(x) {
    const p = placees().get(x.id);
    if (p) { p.j.items = p.j.items.filter((i) => i !== p.i); vider(); }
    else { const { jeu, item } = x.mienne ? { jeu: { ...structuredClone(x.mienne.jeu), items: [] }, item: { ...structuredClone(x.mienne.item), id: J.uid(), bq: x.id } } : B.convertir(onglet, x); B.ranger(s, jeu, item); }
    change();
  }
  function ajouterBruts(type, bruts, plus = {}) { for (const b of bruts) { const jeu = J.nouveauJeu(type); B.ranger(s, { ...jeu, items: [] }, b.id ? b : { ...J.nouvelElement(type, b), ...plus }); } change(); dessinerBanque(); }
  const listeEl = h("ul.questions"), compteur = h("p.compteur", { role: "status" });
  function dessinerListe() {
    if (!banque) return mettre(listeEl, h("li.vide", null, "Chargement de la banque…"));
    const mots = filtre.toLowerCase().split(/\s+/).filter(Boolean), p = placees();
    const tout = [...miennes(onglet), ...(banque[onglet] ?? [])].filter((x) => (!cat || (cat === "Vrais sondages" ? x.s === "sondage" : x.c === cat)) && mots.every((m) => (nomBanque(x) + " " + (x.mienne ? "" : B.reponseCourte(onglet, x))).toLowerCase().includes(m)));
    compteur.textContent = pluriel(tout.length, "question");
    mettre(listeEl, tout.slice(0, combien).map((x) => { const oui = p.has(x.id); return h("li", null, h("button.ajout", { "aria-pressed": String(oui), onclick: (ev) => { ajouterBanque(x); const n = [...listeEl.querySelectorAll(".ajout")].indexOf(ev.currentTarget); dessinerListe(); listeEl.querySelectorAll(".ajout")[n]?.focus({ preventScroll: true }); } }, h("i", null, icone(oui ? "coche" : "plus")), h("span", null, nomBanque(x), h("small", null, x.mienne ? "Écrite par toi" : B.reponseCourte(onglet, x))), vues.has(x.id) && h("em", null, "Déjà utilisée"))); }),
      tout.length > combien && h("li", null, h("button.plus", { onclick: () => { combien += 60; dessinerListe(); } }, "Voir plus")), !tout.length && h("li.vide", null, "Rien ne correspond. Écris la tienne ou colle une liste."));
  }
  const nomBanque = (x) => x.titre ?? x.q + (onglet === "proche" && x.t === "poids" ? " " + J.ecrire(x.v, x.u) : "");
  function dessinerBanque() {
    const cats = banque && banque[onglet] ? [...new Set([...(miennes(onglet).length ? ["Les miennes"] : []), ...(onglet === "famille" ? ["Vrais sondages"] : []), ...banque[onglet].map((x) => x.c)])] : [];
    const recherche = h("input", { type: "search", placeholder: "Chercher dans la banque", "aria-label": "Chercher dans la banque", value: filtre, oninput: (ev) => { filtre = ev.target.value; combien = 40; dessinerListe(); } });
    banqueEl.style.setProperty("--c", couleurDe(onglet));
    mettre(banqueEl, h("div.jeuxonglets", { role: "tablist", "aria-label": "Type de jeu" }, TYPES.map((t) => h("button", { role: "tab", "aria-selected": String(t === onglet), style: { "--c": couleurDe(t) }, onclick: () => { onglet = t; cat = ""; filtre = ""; combien = 40; outil = ""; dessinerBanque(); } }, J.TYPES[t].nom))),
      onglet === "libre"
        ? h("div.libres", null, h("p", null, "Une page à toi, entre deux jeux : règles, pause, photo, vidéo."), h("div.ligne", null, [["Page vide", {}], ["Les règles", { q: "Les règles", texte: "Un point par bonne réponse.\nLe présentateur a toujours raison." }], ["Pause", { q: "Pause !", texte: "On se retrouve dans dix minutes." }]].map(([n, b]) => h("button", { onclick: () => { const item = J.nouvelElement("libre", b); s.jeux.push({ ...J.nouveauJeu("libre"), titre: "Page libre", items: [item] }); change(); ouvrir(s.jeux.at(-1), item); } }, icone("plus"), n))))
        : [h("div.actions", null, h("button.primaire", { disabled: !banque, onclick: () => { const p = placees(), l = B.tirer(banque[onglet].filter((x) => !p.has(x.id) && (!cat || x.c === cat || (cat === "Vrais sondages" && x.s === "sondage"))), 5, vues); for (const x of l) { const { jeu, item } = B.convertir(onglet, x); B.ranger(s, jeu, item); } change(); dessinerListe(); dire(pluriel(l.length, "question") + " ajoutée" + (l.length > 1 ? "s" : "") + "."); } }, icone("de"), "5 au hasard"),
            h("button", { onclick: () => { const jeu = B.ranger(s, { ...J.nouveauJeu(onglet), items: [] }, J.nouvelElement(onglet)); change(); ouvrir(jeu, jeu.items.at(-1)); } }, icone("plus"), "Écrire la mienne"),
            onglet !== "carte" && h("button", { "aria-expanded": String(outil === "coller"), onclick: () => { outil = outil === "coller" ? "" : "coller"; dessinerBanque(); } }, "Coller une liste"),
            P.services.sample && h("button", { "aria-expanded": String(outil === "claude"), onclick: () => { outil = outil === "claude" ? "" : "claude"; dessinerBanque(); } }, icone("claude"), "Demander à Claude")),
          outil === "coller" ? panColler() : outil === "claude" ? panClaude() : null,
          recherche, h("div.puces", null, ["", ...cats].map((c) => h("button", { "aria-pressed": String(c === cat), onclick: () => { cat = c; combien = 40; dessinerBanque(); } }, c || "Tout"))), compteur, listeEl]);
    if (onglet !== "libre") dessinerListe();
  }
  const EXEMPLES = { famille: "Citez un animal qui fait peur\nLe serpent 30\nL'araignée 28\nLe requin 20", quiz: "Quelle est la capitale du Canada ? Ottawa ; Toronto ; Montréal ; Vancouver", proche: "Combien de pays sont membres de l'ONU ? 193", ordre: "Du plus petit au plus grand ; Souris ; Chat ; Lion ; Éléphant", fausse: "Que veut dire karaoké ? Orchestre vide", blind: "La Bohème ; Charles Aznavour", pub: "Orangina ; https://www.youtube.com/watch?v=…" };
  function panColler() {
    const zone = h("textarea", { rows: 7, placeholder: EXEMPLES[onglet], "aria-label": "Liste à coller" }), bilan = h("p", { role: "status" }, onglet === "quiz" ? "Une question par ligne, la bonne réponse en premier." : onglet === "famille" ? "Copie la page d'un site : une question, puis ses réponses avec leurs points." : "Une question par ligne."), go = h("button.primaire", { disabled: true }, "Ajouter");
    let lus = []; zone.oninput = () => { lus = B.lireListe(onglet, zone.value); bilan.textContent = zone.value.trim() ? (lus.length ? pluriel(lus.length, "question") + " reconnue" + (lus.length > 1 ? "s" : "") + ", dont : " + (lus[0].q ?? lus[0].titre ?? lus[0].reponse) : "Je ne reconnais pas encore de question. Regarde l'exemple.") : ""; go.disabled = !lus.length; };
    go.onclick = () => { const n = lus.length; outil = ""; ajouterBruts(onglet, lus); dire(pluriel(n, "question") + " ajoutée" + (n > 1 ? "s" : "") + "."); };
    return h("div.boite", null, zone, bilan, go);
  }
  function panClaude() {
    const theme = h("input", { placeholder: "Thème : années 90, foot, notre famille…", "aria-label": "Thème" }), go = h("button.primaire", null, "Écrire 5 questions"), statut = h("p", { role: "status" });
    return h("form.boite", { onsubmit: async (ev) => {
      ev.preventDefault(); if (generation) return generation.abort();
      generation = new AbortController(); go.textContent = "Arrêter"; statut.textContent = "Claude écrit les questions…";
      const type = onglet, cible = s.id, modele = s.jeux.find((j) => j.type === type) ?? J.nouveauJeu(type); let fin = "";
      try {
        const items = J.lireElements(type, await P.generer(J.promptQuestions(modele, { theme: theme.value.trim(), combien: 5, niveau: "familial" }), generation.signal));
        if (!items.length) throw new Error("Aucune question exploitable. Relance.");
        if (s?.id !== cible) return; outil = ""; ajouterBruts(type, items); dire(pluriel(items.length, "question") + " ajoutée" + (items.length > 1 ? "s" : "") + ". Vérifie les réponses.");
      } catch (e) { fin = e.message; } finally { generation = null; go.textContent = "Écrire 5 questions"; statut.textContent = fin; }
    } }, theme, go, statut);
  }

  // --- Une question, modifiable sur place ---
  const etape = () => { const jeu = jeuDe(), item = itemDe(); return item ? { type: face, jeu, item, n: jeu.items.indexOf(item) } : { type: "intro", jeu }; };
  const enNombre = (chemin) => /\.p$/.test(chemin) || (chemin === "reponse" && jeuDe()?.type === "proche");
  const porteur = () => itemDe() ?? jeuDe();
  function dessinerScene(force) {
    if (!jeuDe()) return;
    if (force) tv.oublier();
    tv.montrer(J.vueEdition(s, etape()));
    const item = itemDe(), jeu = jeuDe();
    mettre(faces, item && jeu.type !== "libre" && [["question", "Question"], ["reponse", "Réponse"]].map(([f, n]) => h("button", { "aria-pressed": String(face === f), onclick: () => { face = f; dessinerScene(); dessinerPanneau(); } }, n)));
    for (const c of cadre.querySelectorAll("[data-c]:not([contenteditable])")) { c.spellcheck = false; try { c.contentEditable = "plaintext-only"; } catch { c.contentEditable = "true"; } c.setAttribute("role", "textbox"); c.setAttribute("aria-label", c.dataset.ph); }
  }
  cadre.addEventListener("focusin", (ev) => { const c = ev.target.dataset?.c; if (c && enNombre(c)) { const v = c.split(".").reduce((o, k) => o?.[k], porteur()); ev.target.textContent = v == null ? "" : String(v).replace(".", ","); } });
  cadre.addEventListener("input", (ev) => {
    const n = ev.target, c = n.dataset.c, t = n.innerText.replace(/\u00a0/g, " ").replace(/\n$/, ""); if (!c) return;
    if (!t.trim()) n.textContent = "";
    const p = c.split("."), k = p.pop(), o = p.reduce((o, x) => o[x], porteur());
    o[k] = enNombre(c) ? J.nombre(t) : t.trim() ? t : ""; change(true);
  });
  cadre.addEventListener("keydown", (ev) => { if (!ev.target.isContentEditable) return; ev.stopPropagation(); if (ev.key === "Escape" || (ev.key === "Enter" && !ev.shiftKey && ev.target.dataset.c !== "texte")) { ev.preventDefault(); ev.target.blur(); } });
  cadre.addEventListener("focusout", (ev) => { if (ev.target.isContentEditable) setTimeout(() => { if (!s || !choisi || (cadre.contains(document.activeElement) && document.activeElement.isContentEditable)) return; dessinerScene(true); if (!panneau.contains(document.activeElement)) dessinerPanneau(); }); });
  cadre.addEventListener("click", (ev) => { const b = ev.target.closest("[data-bonne]"); if (b) { itemDe().bonne = +b.dataset.bonne; refaire(); } });

  // --- Images ---
  const fichier = h("input", { type: "file", accept: "image/*,video/mp4,video/webm", hidden: true, "aria-label": "Ajouter une image", onchange: () => { const f = fichier.files[0]; fichier.value = ""; if (f) poserFichier(f); } }); el.append(fichier);
  const poserFichier = (f) => poserImage(() => P.envoyerMedia(f));
  async function poserImage(obtenir) { const item = itemDe(), k = face === "reponse" ? "mediaR" : "media"; if (!item) return; dire("Envoi en cours…"); try { item[k] = await obtenir(); outil = ""; dire(""); refaire(); } catch (e) { dire(e.message); } }
  toile.ondragover = (ev) => { if ([...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); toile.classList.add("depot"); } };
  toile.ondragleave = (ev) => { if (!toile.contains(ev.relatedTarget)) toile.classList.remove("depot"); };
  toile.ondrop = (ev) => { ev.preventDefault(); toile.classList.remove("depot"); if (ev.dataTransfer.files[0]) poserFichier(ev.dataTransfer.files[0]); };
  document.addEventListener("paste", (ev) => { if (el.hidden || !s || !choisi) return; const f = [...(ev.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/")); if (f) { ev.preventDefault(); poserFichier(f); } });
  let cherche = "", trouvees = [], recherche = null;
  function panImage() {
    const champR = h("input", { type: "search", placeholder: "Tour Eiffel, chaton, guitare…", "aria-label": "Chercher une image", value: cherche, oninput: () => { cherche = champR.value; lier(); garder(); } });
    const statut = h("p", { role: "status" }), grille = h("div.trouvees"), liens = h("div.ligne"), dedans = h("div.trouvees"); let tourPhotos = 0;
    const garder = async () => { const moi = ++tourPhotos, l = await B.chercherPhotos(cherche); if (moi === tourPhotos) mettre(dedans, l.map((p) => h("button", { type: "button", title: p.titre, "aria-label": "Ajouter l'image " + p.titre, onclick: () => poserImage(async () => p.media) }, h("img", { src: p.media.src, alt: "", loading: "lazy" })))); };
    const montrer = () => mettre(grille, trouvees.map((i) => h("button", { title: [i.titre, i.credit].filter(Boolean).join(" · "), "aria-label": "Ajouter l'image " + i.titre, onclick: () => poserImage(() => P.importerImage(i)) }, h("img", { src: i.url, alt: "", loading: "lazy" }))));
    const lier = () => { const q = encodeURIComponent(cherche.trim()); mettre(liens, [["Google Images", "https://www.google.com/search?udm=2&q="], ["Wikimedia Commons", "https://commons.wikimedia.org/w/index.php?ns6=1&search="], ["Pexels", "https://www.pexels.com/fr-fr/chercher/"]].map(([n, u]) => (q ? h("a.bouton", { href: u + q, target: "_blank", rel: "noopener" }, n) : h("button", { type: "button", disabled: true }, n)))); };
    const ici = [h("form.rang", { onsubmit: async (ev) => {
      ev.preventDefault(); if (!cherche.trim()) return;
      recherche?.abort(); const moi = (recherche = new AbortController()); statut.textContent = "Recherche…"; trouvees = []; montrer();
      try { const r = await P.chercherImages(cherche.trim(), moi.signal); if (moi !== recherche) return; trouvees = r; montrer(); statut.textContent = r.length ? "Clique sur une image pour l'ajouter." : "Aucune image trouvée. Essaie d'autres mots."; }
      catch (e) { if (moi === recherche) statut.textContent = "La recherche a échoué. Vérifie ta connexion et réessaie."; }
    } }, champR, h("button.primaire", null, "Chercher")), dedans, statut, grille];
    const coller = h("div.coller", { contentEditable: "true", role: "textbox", "aria-label": "Colle une image ici", oninput: () => mettre(coller), onpaste: (ev) => { if (![...ev.clipboardData.files].some((f) => f.type.startsWith("image/"))) { ev.preventDefault(); dire("Il n'y a pas d'image à coller. Utilise « Copier l'image », pas « Copier le lien »."); } } });
    const ailleurs = [champR, dedans, liens, h("ol.etapes", null, ["Écris ce que tu cherches et ouvre un des sites.", "Sur l'image choisie, fais « Copier l'image » (clic droit, ou appui long au téléphone).", "Reviens ici et colle-la dans le cadre."].map((t) => h("li", null, t))), coller];
    lier(); garder(); if (P.rechercheImages) montrer();
    return [h("h2", null, "Chercher sur Internet"), P.rechercheImages ? ici : ailleurs, h("h2", null, "Depuis cet appareil"), h("button", { onclick: () => fichier.click() }, icone("image"), "Choisir un fichier")];
  }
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
  function pub(item) {
    const id = J.idYoutube(item.lien);
    return [champ("Marque ou produit", texte(item, "reponse", { max: 60 })),
      champ("Lien YouTube", texte(item, "lien", { ph: "https://www.youtube.com/watch?v=…", max: 300 }), P.youtubePossible ? "" : "Ici, YouTube ne peut pas s'afficher sur la TV : ce sera possible sur ton hébergement. En attendant, ajoute la vidéo en fichier."),
      h("div.ligne", null, h("button", { onclick: () => { face = "question"; fichier.click(); } }, item.media ? "Remplacer le fichier vidéo" : "Ajouter un fichier vidéo"), item.media && h("button", { onclick: () => { item.media = null; refaire(); } }, "Retirer le fichier"), id && h("a.bouton", { href: "https://youtu.be/" + id, target: "_blank", rel: "noopener" }, "Voir sur YouTube")),
      h("div.deux", null, champ("Début (secondes)", numerique(item, "debut", { vide: 0 })), champ("Couper avant la marque, à (secondes)", numerique(item, "coupe", { ph: "25" }))),
      (item.media || (id && P.youtubePossible)) && h("div.ligne", null, h("button", { onclick: () => { face = "question"; dessinerScene(); tv.commande({ t: "pub" }); } }, icone("jouer"), "Tester la question"), h("button", { onclick: () => { face = "reponse"; dessinerScene(); tv.commande({ t: "pubfin" }); } }, "Tester la réponse"))];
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
  function panImageItem(jeu, item) {
    const k = face === "reponse" ? "mediaR" : "media", m = item[k];
    return [h("div.ligne", null, h("button", { "aria-expanded": String(outil === "image"), onclick: () => { outil = outil === "image" ? "" : "image"; if (outil) cherche = jeu.type === "carte" ? item.lieu.nom : jeu.type === "proche" ? item.q : J.reponseTexte(jeu, item).replace(/^[A-F]\. /, ""); dessinerPanneau(); } }, icone("image"), m ? "Changer l'image" : "Ajouter une image"), m && h("button", { onclick: () => { item[k] = null; refaire(); } }, "Retirer l'image")),
      outil === "image" && h("div.boite", null, panImage()),
      item.media?.genre === "image" && jeu.type !== "libre" && bloc("L'image apparaît", segments({ aucun: "Normale", flou: "Floue", zoom: "Zoomée", cases: "En cases" }, item.effet, (v) => { item.effet = v; tv.oublier(); refaire(); }))];
  }
  function panItem(jeu, item) {
    const t = jeu.type, vf = item.mode === "qcm" && item.choix?.join() === "Vrai,Faux", souci = J.manque(jeu, item);
    return [
      item.averifier && h("div.alerte", null, h("span", null, t === "pub" && item.bq ? "La coupure est réglée d'office, 7 secondes avant la fin. Regarde la pub une fois pour l'ajuster." : "Écrit par Claude : vérifie la réponse."), h("button", { onclick: () => { delete item.averifier; refaire(); } }, "C'est vérifié")),
      !item.averifier && souci && h("p.manque", null, souci + "."),
      t === "quiz" && [bloc("Type de réponse", segments({ qcm: "Choix", vf: "Vrai ou faux", libre: "Libre" }, item.mode === "libre" ? "libre" : vf ? "vf" : "qcm", (v) => { item.mode = v === "libre" ? "libre" : "qcm"; if (v === "vf") item.choix = ["Vrai", "Faux"]; else if (v === "qcm" && vf) item.choix = ["", "", "", ""]; item.bonne = Math.min(item.bonne, item.choix.length - 1); refaire(); })),
        item.mode === "libre" ? champ("Bonne réponse", texte(item, "reponse")) : [bloc("Bonne réponse", segments(Object.fromEntries(item.choix.map((_, i) => [i, J.LETTRES[i]])), item.bonne, (v) => { item.bonne = +v; refaire(); }), h("small", null, "Tu peux aussi cliquer sur la lettre, dans la page.")),
          !vf && bloc("Nombre de choix", segments({ 2: "2", 3: "3", 4: "4" }, item.choix.length, (v) => { while (item.choix.length < +v) item.choix.push(""); item.choix.length = +v; item.bonne = Math.min(item.bonne, +v - 1); refaire(); }))]],
      t === "proche" && champ((jeu.variante === "poids" ? "Poids à rapporter" : "Bonne réponse") + (jeu.unite ? ` (${jeu.unite})` : ""), numerique(item, "reponse")),
      t === "fausse" && champ("Vraie réponse", texte(item, "reponse", { max: 80 })),
      t === "ordre" && bloc("Dans le bon ordre", h("small", null, "La TV les mélange. Glisse pour réordonner."), triable(h("div.pile", null, item.elements.map((e, i) => h("div.rang", null, poignee("l'élément"), texte(e, "t", { label: "Élément " + (i + 1), ph: "Élément", max: 60 }), h("div.valeur", null, texte(e, "v", { label: "Valeur " + (i + 1), ph: "Date…", max: 20 })), item.elements.length > 3 && h("button.rond", { "aria-label": "Retirer l'élément " + (i + 1), onclick: () => { item.elements.splice(i, 1); refaire(); } }, icone("croix"))))), trier(item.elements)), item.elements.length < 6 && h("button", { onclick: () => { item.elements.push({ t: "", v: "" }); refaire(); } }, icone("plus"), "Élément")),
      t === "famille" && bloc("Réponses du panel", triable(h("div.pile", null, item.reponses.map((r, i) => h("div.rang", null, poignee("la réponse"), texte(r, "t", { label: "Réponse " + (i + 1), ph: "Réponse", max: 40 }), h("div.valeur", null, numerique(r, "p", { ph: "Points", label: "Points " + (i + 1) })), item.reponses.length > 3 && h("button.rond", { "aria-label": "Retirer la réponse " + (i + 1), onclick: () => { item.reponses.splice(i, 1); refaire(); } }, icone("croix"))))), trier(item.reponses)), item.reponses.length < 8 && h("button", { onclick: () => { item.reponses.push({ t: "", p: null }); refaire(); } }, icone("plus"), "Réponse")),
      t === "carte" && lieu(item),
      t === "pub" && pub(item),
      t === "blind" && [h("div.deux", null, champ("Titre", texte(item, "titre", { max: 80 })), champ("Artiste", texte(item, "artiste", { max: 80 }))), musique(item)],
      t !== "libre" && h("details", { open: s === reglagesOuverts, ontoggle: (ev) => (reglagesOuverts = ev.target.open ? s : null) }, h("summary", null, "Points et chrono de tout le jeu"), reglagesJeu(jeu)),
    ];
  }
  let reglagesOuverts = null;
  function dessinerPanneau() {
    const jeu = jeuDe(), item = itemDe(); if (!jeu) return;
    const liste = s.jeux.flatMap((j) => j.items.map((i) => [j, i])), n = liste.findIndex(([, i]) => i === item);
    mettre(edition, h("div.actions", null, h("button", { onclick: fermerEdition }, icone("retour"), "Banque"), item && [h("button.rond", { "aria-label": "Question précédente", disabled: n <= 0, onclick: () => ouvrir(...liste[n - 1]) }, icone("retour")), h("button.rond.tourne", { "aria-label": "Question suivante", disabled: n >= liste.length - 1, onclick: () => ouvrir(...liste[n + 1]) }, icone("retour"))], faces), toile, panneau);
    mettre(panneau, item ? [panItem(jeu, item), !["famille", "pub"].includes(jeu.type) && !(jeu.type === "blind" && face === "question") && panImageItem(jeu, item)] : [champ("Titre du jeu", texte(jeu, "titre", { max: 40 })), reglagesJeu(jeu)]);
    edition.style.setProperty("--c", couleurDe(jeu.type));
  }
  function dessinerTout() {
    if (choisi && (!jeuDe() || (choisi.item && !itemDe()))) choisi = null;
    if (document.activeElement !== titre) titre.value = s.titre;
    banqueEl.hidden = !!choisi; edition.hidden = !choisi;
    dessinerJoueurs(); dessinerConducteur(); if (choisi) { dessinerPanneau(); dessinerScene(true); } else dessinerBanque(); dessinerHistorique();
  }

  // --- Aperçu plein écran ---
  function apercevoir() {
    const liste = J.etapes(s), partie = J.nouvellePartie(), ecran = h("div"), pos = h("span"); let i = Math.max(0, liste.findIndex((e) => e.cle === (choisi?.item ? choisi.item + (face === "reponse" ? "/r" : "/q") : choisi?.jeu ?? "accueil")));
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
      s = structuredClone(trouve); vues = B.dejaVues(etat.soirees, id); pile = [JSON.stringify(s)]; futur = []; clearTimeout(releve); releve = null; choisi = null; outil = ""; etatEl.textContent = "Enregistré"; dire(""); dessinerTout();
      if (!banque) B.charger().then((b) => { banque = b; if (s && !choisi) dessinerBanque(); }, () => mettre(listeEl, h("li.vide", null, "La banque n'a pas pu être chargée. Recharge la page.")));
      return true;
    },
    fermer() { enregistrer(); s = null; },
    // Une modification faite sur un autre appareil remplace la nôtre seulement si rien n'est en cours ici.
    maj() { if (!s || sale || P.occupe("soirees/" + s.id)) return; const d = etat.soirees.find((x) => x.id === s.id); if (d && d.maj > s.maj) { s = structuredClone(d); pile = [JSON.stringify(s)]; futur = []; dessinerTout(); } },
    services() { if (s && !choisi && !generation) dessinerBanque(); },
    etat(e) { if (e === "ok" && !sale) etatEl.textContent = "Enregistré"; if (e === "encours") etatEl.textContent = "Enregistrement…"; if (["erreur", "plein", "refuse"].includes(e)) etatEl.textContent = "Non enregistré"; },
  };
}
