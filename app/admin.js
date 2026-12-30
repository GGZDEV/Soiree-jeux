// Accueil de la création : soirée vide ou express, et soirées enregistrées.
import { h, mettre } from "./dom.js";
import * as P from "./plateforme.js";
import * as J from "./jeux.js";
import * as B from "./banque.js";
import { icone } from "./icones.js";
import { couleurDe } from "./styles.js";
import { resume } from "./telecommande.js";
import { ouvrirMenu } from "./studio.js";

export function creerListe(el, etat) {
  let message = "", confirmer = "", dernier = "";
  function creer(s) { s.maj = Date.now(); etat.soirees = [...etat.soirees, s]; P.sauverSoiree(s); location.hash = "soiree-" + s.id; }
  async function express(d) { message = "Tirage des questions…"; dessiner(); try { const s = await B.express(d, B.dejaVues(etat.soirees)); message = ""; creer(s); } catch { message = "La banque n'a pas pu être chargée. Recharge la page."; dessiner(); } }
  const boutons = h("div.demarrer", null, [[30, "30 min", "Un petit tour de jeu"], [60, "1 heure", "Six jeux différents"], [90, "1 h 30", "La grande émission"]].map(([d, n, t]) => h("button.express", { onclick: () => express(d) }, h("strong", null, n), h("span", null, t))), h("button.express.vierge", { onclick: () => creer(J.nouvelleSoiree()) }, h("strong", null, "Vide"), h("span", null, "Je choisis tout")));
  const info = h("p", { role: "status" }), grille = h("div.soirees");
  mettre(el, h("div.tete", null, h("h1", null, "Soirée jeux"), h("div.ligne", null, h("a.bouton", { href: "#tv" }, icone("ecran"), "Écran TV"), h("a.bouton", { href: "#telecommande" }, icone("tele"), "Télécommande"))),
    h("section.lancement", null, h("h2", null, "Nouvelle soirée"), h("p", null, "Choisis une durée : les questions sont tirées de la banque, tu changes ce que tu veux ensuite."), boutons), h("section", null, h("h2", null, "Mes soirées"), info, grille));
  function dessiner() {
    for (const b of boutons.children) b.disabled = !etat.charge;
    info.textContent = message || (!etat.charge ? "Chargement de tes soirées…" : !etat.soirees.length ? "Tes soirées apparaîtront ici." : "");
    const sig = JSON.stringify([confirmer, etat.soirees.map((s) => [s.id, s.maj])]); if (sig === dernier) return; dernier = sig;
    mettre(grille, etat.soirees.toSorted((a, b) => b.maj - a.maj).map((s) => h("article.carte", null,
      h("a.lienSoiree", { href: "#soiree-" + s.id, "aria-label": "Modifier " + s.titre }, h("div.bandes", { "aria-hidden": "true" }, s.jeux.map((j) => h("i", { style: { background: couleurDe(j.type), "flex-grow": j.items.length } }))), h("h3", null, s.titre), h("p", null, resume(s), s.jeux.length ? `, environ ${B.minutes(s)} min` : "")),
      confirmer === s.id
        ? h("div.ligne", null, h("button.danger", { onclick: async () => { confirmer = ""; try { await P.supprimerSoiree(s.id); } catch { message = "La suppression a échoué. Réessaie."; dessiner(); } } }, "Supprimer définitivement"), h("button", { onclick: () => { confirmer = ""; dessiner(); } }, "Annuler"))
        : h("div.ligne", null, h("button.primaire", { onclick: () => { P.lancer(s.id); location.hash = "telecommande"; } }, icone("jouer"), "Lancer"), h("button.rond", { "aria-label": "Actions pour " + s.titre, onclick: (ev) => ouvrirMenu(ev.currentTarget, [["Modifier", () => (location.hash = "soiree-" + s.id)], ["Dupliquer", () => { const c = J.dupliquer(s); c.maj = Date.now(); etat.soirees = [...etat.soirees, c]; P.sauverSoiree(c); dessiner(); }], ["Supprimer", () => { confirmer = s.id; dessiner(); }, "danger"]]) }, icone("points"))))));
  }
  return { maj: () => { if (!el.hidden) dessiner(); } };
}
