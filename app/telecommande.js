import { h, mettre, pluriel } from "./dom.js";
import * as P from "./plateforme.js";
import { creerTv } from "./tv.js";
import { etapes, position, nouvellePartie, classement, reponseTexte, vueTv, nombre, pointsItem, nouveauJoueur, TYPES } from "./jeux.js";

export function creerTelecommande(el, etat) {
  let partie = null, id = null, tv = null, quitter = () => {}, signature = "", choixForce = false, aConfirmer = "";
  const erreur = h("p.erreur", { role: "alert" });
  const lien = h("span.lien"), titre = h("strong"), ecran = h("div"), apercu = h("details.apercu", null, h("summary", null, "Voir l'écran TV ici"), ecran);
  const actuel = h("section"), saisie = h("section"), scores = h("section"), effets = h("section"), plan = h("section"), choix = h("section"), barre = h("nav.barre");
  const corps = h("div", null, apercu, actuel, saisie, scores, effets, plan);
  mettre(el, h("header", null, titre, lien), erreur, choix, corps, barre);
  const miniTv = creerTv(ecran, { muet: true });

  const soiree = () => etat.soirees.find((s) => s.id === id);
  const commander = (c) => P.commander(c).then(() => (erreur.textContent = ""), () => (erreur.textContent = "La TV n'a pas reçu la commande. Réessaie."));
  function sauver() { P.sauverPartie(id, partie); dessiner(); }

  function ouvrir(nouvelId) {
    if (nouvelId === id) return;
    quitter(); id = nouvelId; partie = null; signature = "";
    quitter = id && P.services.db ? P.ecouterPartie(id, (p) => { partie = p ? { ...nouvellePartie(), ...structuredClone(p) } : nouvellePartie(); dessiner(); }) : () => {};
  }
  function lancer(s, zero) {
    if (zero) P.sauverPartie(s.id, nouvellePartie());
    P.lancer(s.id);
    etat.live = s.id; choixForce = false; aConfirmer = "";
    ouvrir(s.id);
    if (zero) partie = nouvellePartie();
    dessiner(); scrollTo(0, 0);
  }
  function aller(cle) {
    partie.etape = cle; partie.ecran = "";
    if (cle.endsWith("/r") && !partie.reveles.includes(cle.slice(0, -2))) partie.reveles.push(cle.slice(0, -2));
    sauver(); scrollTo(0, 0);
  }

  function dessinerChoix() {
    mettre(choix, h("h2", null, "Choisis ta soirée"),
      !etat.soirees.length && h("p", null, etat.charge ? "Aucune soirée enregistrée. Crée la première dans l'espace création." : "Chargement…"),
      etat.soirees.map((s) => h("div.carte", null, h("strong", null, s.titre), h("p", null, resume(s)),
        aConfirmer === s.id
          ? h("div.ligne", null, h("p", null, "Remettre les scores à zéro ?"), h("button.danger", { onclick: () => lancer(s, true) }, "Oui, recommencer"), h("button", { onclick: () => { aConfirmer = ""; dessiner(); } }, "Annuler"))
          : h("div.ligne", null, h("button.primaire", { onclick: () => lancer(s, false) }, "Ouvrir"), h("button", { onclick: () => { aConfirmer = s.id; dessiner(); } }, "Recommencer à zéro")))),
      h("a.bouton", { href: "#creation" }, "Espace création"));
  }

  function dessinerSaisie(s, e) {
    // On ne reconstruit pas les champs pendant la frappe.
    const sig = JSON.stringify([e.cle.slice(0, -2), s.joueurs, e.jeu?.type, e.item?.elements?.length]);
    if (sig === signature && saisie.contains(document.activeElement)) return;
    signature = sig;
    saisie.hidden = !(e.item && e.jeu.type !== "libre");
    if (saisie.hidden) return;
    const { jeu, item } = e, s0 = partie.saisies[item.id] ?? {};
    const poser = (jid, v) => { const m = (partie.saisies[item.id] ??= {}); if (v == null || v === false) delete m[jid]; else m[jid] = v; sauver(); };
    const titres = { proche: jeu.variante === "poids" ? "Poids pesés" : "Réponses de chacun", quiz: "Qui a trouvé ?", ordre: "Combien de bien placés ?" };
    mettre(saisie, h("h2", null, titres[jeu.type]), !s.joueurs.length && h("p", null, "Ajoute des joueurs plus bas pour compter les points."),
      jeu.type === "quiz"
        ? h("div.touches", null, s.joueurs.map((j) => h("button.joueurbtn", { style: { "--j": j.couleur }, "aria-pressed": String(!!s0[j.id]), onclick: (ev) => { const v = ev.currentTarget.getAttribute("aria-pressed") !== "true"; ev.currentTarget.setAttribute("aria-pressed", String(v)); poser(j.id, v); } }, j.nom)))
        : s.joueurs.map((j) => h("label.saisie", { style: { "--j": j.couleur } }, h("span", null, j.nom),
          jeu.type === "proche"
            ? h("input", { inputMode: "decimal", autocomplete: "off", value: s0[j.id] == null ? "" : String(s0[j.id]).replace(".", ","), placeholder: jeu.unite, oninput: (ev) => { const v = nombre(ev.target.value); ev.target.setAttribute("aria-invalid", String(v == null && ev.target.value !== "")); poser(j.id, v); } })
            : h("select", { onchange: (ev) => poser(j.id, ev.target.value === "" ? null : +ev.target.value) }, h("option", { value: "" }, "–"), item.elements.map((_, n) => n).concat(item.elements.length).map((n) => h("option", { value: n, selected: s0[j.id] === n }, String(n)))))));
  }

  function dessiner() {
    const s = soiree(), choisir = choixForce || !s || !partie;
    el.dataset.ambiance = s?.ambiance ?? "plateau";
    lien.textContent = tv ? (tv.son ? "TV reliée" : "TV sans son") : "TV absente";
    lien.className = "lien" + (tv ? " ok" : "");
    titre.textContent = choisir ? "Télécommande" : s.titre;
    choix.hidden = !choisir; corps.hidden = barre.hidden = choisir;
    if (choisir) return dessinerChoix();

    const liste = etapes(s), i = position(liste, partie), e = liste[i], suite = liste[i + 1], avant = liste[i - 1];
    if (apercu.open) miniTv.montrer(vueTv(s, partie));
    const rang = e.jeu ? s.jeux.indexOf(e.jeu) + 1 : 0;
    const nomEtape = { accueil: "Accueil", intro: "Présentation du jeu", scores: "Scores", fin: "Classement final", question: e.nom, reponse: e.nom }[e.type];
    const rep = e.item ? reponseTexte(e.jeu, e.item) : "";
    mettre(actuel, h("p.fil", null, e.jeu ? `Jeu ${rang} sur ${s.jeux.length}, ${e.jeu.titre}` : "Soirée"), h("h2", null, nomEtape),
      partie.ecran && h("div.ligne.alerte", null, h("span", null, partie.ecran === "noir" ? "La TV affiche un écran noir." : "La TV affiche les scores."), h("button", { onclick: () => { partie.ecran = ""; sauver(); } }, "Reprendre")),
      e.item?.q && h("p.q", null, e.item.q),
      rep && h("p.secret", null, e.type === "question" ? "Réponse, visible par toi seul : " : "Réponse : ", h("b", null, rep)),
      e.type === "question" && e.item.note && h("p.fil", null, e.item.note),
      e.item?.media?.genre === "video" && e.type === "question" && h("div.ligne", null, h("button", { disabled: !tv, onclick: () => commander({ t: "video" }) }, "Lecture / pause"), h("button", { disabled: !tv, onclick: () => commander({ t: "video", debut: true }) }, "Depuis le début")),
      e.type === "question" && e.jeu.type !== "libre" && h("div.ligne", null, h("button", { disabled: !tv, onclick: () => commander({ t: "chrono", s: e.jeu.chrono || 30 }) }, `Chrono ${e.jeu.chrono || 30} s`), h("button", { disabled: !tv, onclick: () => commander({ t: "stopchrono" }) }, "Arrêter le chrono")));
    dessinerSaisie(s, e);

    const gagnes = e.item && e.jeu.type !== "libre" ? pointsItem(e.jeu, e.item, partie.saisies[e.item.id]) : {};
    const ajuster = (jid, d) => { partie.ajust[jid] = (Number(partie.ajust[jid]) || 0) + d; sauver(); };
    if (!scores.contains(document.activeElement) || document.activeElement.tagName !== "INPUT") {
      const champ = h("input", { placeholder: "Nom du joueur ou de l'équipe", "aria-label": "Nom du joueur ou de l'équipe", maxLength: 30 });
      mettre(scores, h("h2", null, "Scores"), classement(s, partie).map((l) => h("div.score", { style: { "--j": l.couleur } }, h("span", null, l.nom, gagnes[l.id] ? h("em", null, ` +${gagnes[l.id]} ${partie.reveles.includes(e.item.id) ? "sur cette question" : "à la révélation"}`) : null), h("button", { "aria-label": "Retirer un point à " + l.nom, onclick: () => ajuster(l.id, -1) }, "−"), h("b", null, String(l.points)), h("button", { "aria-label": "Ajouter un point à " + l.nom, onclick: () => ajuster(l.id, 1) }, "+"))),
        h("form.ligne", { onsubmit: (ev) => { ev.preventDefault(); const nom = champ.value.trim(); if (!nom) return; champ.blur(); const maj = structuredClone(s); maj.joueurs.push(nouveauJoueur(nom, maj.joueurs.length)); maj.maj = Date.now(); etat.soirees = etat.soirees.map((x) => (x.id === s.id ? maj : x)); P.sauverSoiree(maj); dessiner(); } }, champ, h("button", null, "Ajouter")));
    }
    const basculer = (v) => () => { partie.ecran = partie.ecran === v ? "" : v; sauver(); };
    mettre(effets, h("h2", null, "Effets"), tv && !tv.son && h("p", null, "Pour entendre les sons, clique une fois sur l'écran TV."),
      h("div.touches", null, [["Tambour", "tambour"], ["Ta-da", "tada"], ["Buzzer", "buzzer"], ["Bravo", "bravo"]].map(([n, nom]) => h("button", { disabled: !tv, onclick: () => commander({ t: "son", nom }) }, n)),
        h("button", { disabled: !tv, onclick: () => commander({ t: "confettis" }) }, "Confettis"), h("button", { "aria-pressed": String(partie.ecran === "scores"), onclick: basculer("scores") }, "Scores à l'écran"), h("button", { "aria-pressed": String(partie.ecran === "noir"), onclick: basculer("noir") }, "Écran noir")));
    if (!plan.contains(document.activeElement)) mettre(plan, h("h2", null, "Aller à"), h("select", { "aria-label": "Aller à une étape", onchange: (ev) => { ev.target.blur(); aller(ev.target.value); } },
      liste.map((x) => h("option", { value: x.cle, selected: x === e }, x.type === "intro" || !x.jeu || x.jeu.type === "libre" ? x.nom : "\u2003" + x.nom + (x.item?.q ? " : " + x.item.q.slice(0, 45) : "")))),
      h("div.ligne", null, h("button", { onclick: () => { choixForce = true; dessiner(); scrollTo(0, 0); } }, "Changer de soirée"), h("a.bouton", { href: "#soiree-" + s.id }, "Modifier la soirée")));

    const texteSuite = !suite ? "Terminé" : suite.type === "reponse" ? "Révéler la réponse" : suite.type === "scores" ? "Voir les scores" : suite.type === "fin" ? "Classement final" : suite.type === "intro" ? "Jeu suivant" : e.type === "intro" ? "Première question" : suite.jeu.type === "libre" ? "Écran suivant" : "Question suivante";
    mettre(barre, h("button", { disabled: !avant, onclick: () => aller(avant.cle) }, "Retour"), h("button.primaire", { disabled: !suite, onclick: () => aller(suite.cle) }, texteSuite));
  }
  apercu.ontoggle = () => { if (partie) dessiner(); };
  return {
    maj() { if (etat.live !== undefined) ouvrir(etat.live); if (!el.hidden) dessiner(); },
    surTv(t) { tv = t; if (!el.hidden) dessiner(); },
  };
}
export const resume = (s) => `${pluriel(s.jeux.filter((j) => j.type !== "libre").length, "jeu").replace("jeus", "jeux")}, ${pluriel(s.jeux.reduce((n, j) => n + (j.type === "libre" ? 0 : j.items.length), 0), "question")}, ${pluriel(s.joueurs.length, "joueur")}`;
