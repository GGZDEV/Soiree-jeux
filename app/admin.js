// Accueil de la création : modèles et soirées enregistrées.
import { h, mettre } from "./dom.js";
import * as P from "./plateforme.js";
import * as J from "./jeux.js";
import { creerTv } from "./tv.js";
import { icone } from "./icones.js";
import { resume } from "./telecommande.js";
import { SOIREES } from "./modeles.js";
import { NIVEAUX, ouvrirMenu } from "./studio.js";

const champ = (nom, controle) => h("label.champ", null, h("span", null, nom), controle);
const vierge = J.nouvellePartie();
/** Vignette d'une soirée : sa première vraie question, ou son accueil. */
function apercu(s, accueil) {
  const jeu = s.jeux.find((j) => j.type !== "libre") ?? s.jeux[0], d = h("div.mini");
  creerTv(d, { muet: true }).montrer(J.vueEtape(s, vierge, accueil || !jeu ? { type: "accueil" } : { type: "question", jeu, item: jeu.items[0], n: 0 }));
  return d;
}

export function creerListe(el, etat) {
  let generation = null, message = "", confirmer = "";
  function creer(s) { s.maj = Date.now(); etat.soirees = [...etat.soirees, s]; P.sauverSoiree(s); location.hash = "soiree-" + s.id; }
  const theme = h("input", { id: "themeSoiree", placeholder: "Par exemple : années 90, foot, nos vacances en Bretagne" }), niveau = h("select", { id: "niveauSoiree" }, NIVEAUX.map((n) => h("option", { selected: n === "familial" }, n)));
  const go = h("button.primaire", null, "Générer"), formulaire = h("form.generer", { hidden: true, onsubmit: async (ev) => {
    ev.preventDefault(); if (generation) return generation.abort();
    generation = new AbortController(); message = "Claude prépare 6 jeux. Cela peut prendre une à deux minutes."; go.textContent = "Arrêter"; dessiner();
    try {
      const s = J.lireSoiree(await P.generer(J.promptSoiree({ theme: theme.value.trim(), niveau: niveau.value }), generation.signal));
      if (!s.jeux.length) throw new Error("Aucune question exploitable. Relance la génération.");
      message = ""; formulaire.hidden = true; creer(s);
    } catch (e) { message = e.message; }
    generation = null; go.textContent = "Générer"; dessiner();
  } }, champ("Thème de la soirée", theme), champ("Niveau", niveau), go);
  const carteModele = (nom, detail, visuel, action, props = {}) => h("button.modelesoiree", { ...props, onclick: action }, visuel, h("strong", null, nom), h("small", null, detail));
  const claude = carteModele("Avec Claude", "Donne un thème, il écrit les questions", h("div.mini.vide", null, icone("claude")), () => { formulaire.hidden = !formulaire.hidden; dessiner(); if (!formulaire.hidden) theme.focus(); });
  const galerie = h("div.galerie", null, carteModele("Page blanche", "Choisis tes jeux un par un", h("div.mini.vide", null, icone("plus")), () => creer(J.nouvelleSoiree())), claude, SOIREES.map((m) => carteModele(m.nom, m.detail, apercu(m.creer()), () => creer(m.creer()))));
  const info = h("p", { role: "status" }), grille = h("div.soirees"), miennes = h("section", null, h("h2", null, "Mes soirées"), info, grille);
  mettre(el, h("div.tete", null, h("h1", null, "Soirée jeux"), h("div.ligne", null, h("a.bouton", { href: "#tv" }, icone("ecran"), "Écran TV"), h("a.bouton", { href: "#telecommande" }, icone("tele"), "Télécommande"))),
    h("section", null, h("h2", null, "Créer une soirée"), galerie, formulaire), miennes);
  let dernier = "";
  function dessiner() {
    claude.hidden = !P.services.sample; for (const b of galerie.children) b.disabled = !etat.charge;
    info.textContent = message || (!etat.charge ? "Chargement de tes soirées…" : !etat.soirees.length ? "Tes soirées apparaîtront ici. Pars d'un modèle pour commencer." : "");
    const sig = JSON.stringify([confirmer, etat.soirees.map((s) => [s.id, s.maj])]); if (sig === dernier) return; dernier = sig;
    mettre(grille, etat.soirees.toSorted((a, b) => b.maj - a.maj).map((s) => h("article.carte", null, h("a.couverture", { href: "#soiree-" + s.id, "aria-label": "Modifier " + s.titre }, apercu(s, true), h("span.invite", null, "Modifier")), h("h3", null, s.titre), h("p", null, resume(s)),
      confirmer === s.id
        ? h("div.ligne", null, h("button.danger", { onclick: async () => { confirmer = ""; try { await P.supprimerSoiree(s.id); } catch { message = "La suppression a échoué. Réessaie."; dessiner(); } } }, "Supprimer définitivement"), h("button", { onclick: () => { confirmer = ""; dessiner(); } }, "Annuler"))
        : h("div.ligne", null, h("button.primaire", { onclick: () => { P.lancer(s.id); location.hash = "telecommande"; } }, icone("jouer"), "Lancer"), h("button.rond", { "aria-label": "Actions pour " + s.titre, onclick: (ev) => ouvrirMenu(ev.currentTarget, [["Modifier", () => (location.hash = "soiree-" + s.id)], ["Dupliquer", () => { const c = J.dupliquer(s); c.maj = Date.now(); etat.soirees = [...etat.soirees, c]; P.sauverSoiree(c); dessiner(); }], ["Supprimer", () => { confirmer = s.id; dessiner(); }, "danger"]]) }, icone("points"))))));
  }
  return { maj: () => { if (!el.hidden) dessiner(); } };
}
