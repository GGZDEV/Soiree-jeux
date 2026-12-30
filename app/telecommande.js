import { h, mettre, pluriel } from "./dom.js";
import * as P from "./plateforme.js";
import { creerTv } from "./tv.js";
import { etapes, position, nouvellePartie, classement, reponseTexte, vueTv, nombre, pointsItem, nouveauJoueur, camps, nomCamp, manche, jouerManche, gagnantsManche, CAMPS, ERREURS_MAX, propositions, MAITRE, distance, ecrireKm } from "./jeux.js";
import { creerCarte, creerRecherche } from "./carte.js";
import { couleurDe } from "./styles.js";

export function creerTelecommande(el, etat) {
  let partie = null, id = null, tv = null, quitter = () => {}, signature = "", choixForce = false, aConfirmer = "", carte = null, pointe = null, fauxJoueurs = false;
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
    quitter(); id = nouvelId; partie = null; signature = ""; aConfirmer = "";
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
    partie.etape = cle; partie.ecran = ""; aConfirmer = "";
    if (cle.endsWith("/r") && !partie.reveles.includes(cle.slice(0, -2))) partie.reveles.push(cle.slice(0, -2));
    sauver(); scrollTo(0, 0);
  }

  function terminer() {
    P.terminer(id); etat.live = null; choixForce = false;
    ouvrir(null); dessiner(); scrollTo(0, 0);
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
    const sig = JSON.stringify([e.cle, s.joueurs, e.jeu?.type, e.item?.elements?.length]), actif = document.activeElement;
    if (sig === signature && saisie.contains(actif) && ["INPUT", "SELECT"].includes(actif.tagName)) return;
    signature = sig;
    saisie.hidden = !(e.item && e.jeu.type !== "libre");
    if (saisie.hidden) return;
    const { jeu, item } = e, s0 = partie.saisies[item.id] ?? {};
    const poser = (jid, v) => { const m = (partie.saisies[item.id] ??= {}); if (v == null || v === false) delete m[jid]; else m[jid] = v; sauver(); };
    if (SAISIES[jeu.type]) return SAISIES[jeu.type](s, e);
    const titres = { proche: jeu.variante === "poids" ? "Poids pesés" : "Réponses de chacun", quiz: "Qui a trouvé ?", pub: "Qui a trouvé ?", ordre: "Combien de bien placés ?" };
    mettre(saisie, h("h2", null, titres[jeu.type]), besoin(s),
      ["quiz", "pub"].includes(jeu.type)
        ? h("div.touches", null, s.joueurs.map((j) => h("button.joueurbtn", { style: { "--j": j.couleur }, "aria-pressed": String(!!s0[j.id]), onclick: (ev) => { const v = ev.currentTarget.getAttribute("aria-pressed") !== "true"; ev.currentTarget.setAttribute("aria-pressed", String(v)); poser(j.id, v); } }, j.nom)))
        : s.joueurs.map((j) => h("label.saisie", { style: { "--j": j.couleur } }, h("span", null, j.nom),
          jeu.type === "proche"
            ? h("input", { inputMode: "decimal", autocomplete: "off", value: s0[j.id] == null ? "" : String(s0[j.id]).replace(".", ","), placeholder: jeu.unite, oninput: (ev) => { const v = nombre(ev.target.value); ev.target.setAttribute("aria-invalid", String(v == null && ev.target.value !== "")); poser(j.id, v); } })
            : h("select", { onchange: (ev) => poser(j.id, ev.target.value === "" ? null : +ev.target.value) }, h("option", { value: "" }, "–"), item.elements.map((_, n) => n).concat(item.elements.length).map((n) => h("option", { value: n, selected: s0[j.id] === n }, String(n)))))));
  }

  const besoin = (s) => !s.joueurs.length && h("p", null, "Aucun joueur dans cette partie. Ils s'ajoutent sur l'accueil, avant le premier jeu.");
  const donnees = (item) => (partie.saisies[item.id] ??= {});
  const SAISIES = {
    famille(s, { jeu, item, type }) {
      const d = partie.saisies[item.id] ?? {}, m = manche(item, d), nom = (k) => nomCamp(s, partie, jeu, k), enJeu = type === "question";
      const compter = () => Object.assign(donnees(item), { gagnants: gagnantsManche(s, partie, jeu, item), total: null });
      const jouer = (coup) => { partie.saisies[item.id] = jouerManche(item, partie.saisies[item.id], coup); compter(); sauver(); };
      const tete = m.a.total === m.b.total ? "" : m.a.total > m.b.total ? "a" : "b", points = pluriel(jeu.points, "point");
      const bilan = tete ? `${nom(tete)} ${m.finie || !enJeu ? "gagne la manche" : "est en tête"} : ${points}.` : m.a.total ? `Égalité : ${points} pour chaque équipe.` : "Aucun point du panel pour l'instant.";
      mettre(saisie, besoin(s),
        h("h2", null, enJeu ? "Qui a la main ?" : "Points du panel"),
        h("div.touches.campsbtn", { role: "group", "aria-label": "Qui a la main ?" }, CAMPS.map((k) => h("button", { disabled: !enJeu || m[k].erreurs >= ERREURS_MAX, "aria-pressed": String(enJeu && m.main === k), onclick: () => jouer({ main: k }) },
          h("span", null, nom(k)), h("b", null, String(m[k].total)), h("small", null, m[k].erreurs >= ERREURS_MAX ? "Éliminée, 3 erreurs" : `${pluriel(m[k].erreurs, "erreur")} sur ${ERREURS_MAX}`)))),
        h("p.fil", { role: "status" }, enJeu && !m.main && !m.elimines ? "Choisis l'équipe qui commence." : enJeu && m.elimines ? `Les deux équipes sont éliminées. ${bilan}` : bilan),
        enJeu && h("div.ligne.fautes", null, h("button.danger", { disabled: !m.main || m.finie, onclick: () => jouer({ erreur: true }) }, "Erreur"), h("button", { disabled: !d.fautes?.length, onclick: () => jouer({ annuler: true }) }, "Annuler la dernière erreur")),
        h("h2", null, "Réponses du panel"), h("ol.cachees", null, item.reponses.map((r, i) => { const ouverte = d.ouvertes?.includes(i), qui = ouverte && d.trouvees?.[i]; return h("li", null, h("button", { disabled: !enJeu || (!m.main && !m.elimines), "aria-pressed": String(!!ouverte), onclick: () => jouer({ reponse: i }) }, h("span", null, r.t, qui && h("small", null, nom(qui))), h("b", null, String(r.p ?? "")))); })));
    },
    carte(s, { item }) {
      if (carte?.item !== item.id) {
        const c = creerCarte({ surPlace: (p) => carte.placer(p) });
        const placer = (p) => {
          if (!pointe) return;
          donnees(item)[pointe] = { lat: Math.round(p.lat * 1e4) / 1e4, lng: Math.round(p.lng * 1e4) / 1e4 };
          const s2 = soiree(), libre = s2.joueurs.find((j) => partie.saisies[item.id][j.id]?.lat == null);
          if (libre) pointe = libre.id;
          sauver();
        };
        carte = { item: item.id, c, placer, recherche: creerRecherche((v) => { c.centrer(v.lat, v.lng); placer(v); }) };
        pointe = null;
      }
      const d = partie.saisies[item.id] ?? {};
      if (!s.joueurs.some((j) => j.id === pointe)) pointe = (s.joueurs.find((j) => d[j.id]?.lat == null) ?? s.joueurs[0])?.id ?? null;
      const nom = s.joueurs.find((j) => j.id === pointe)?.nom;
      carte.c.montrer([...s.joueurs.filter((j) => d[j.id]?.lat != null).map((j) => ({ ...d[j.id], nom: j.nom, couleur: j.couleur })), ...(item.lieu.lat != null ? [{ ...item.lieu, vrai: true, couleur: "#1f1712" }] : [])]);
      mettre(saisie, h("h2", null, "Réponses de chacun"), besoin(s), h("div.touches", null, s.joueurs.map((j) => h("button.joueurbtn", { style: { "--j": j.couleur }, "aria-pressed": String(j.id === pointe), onclick: () => { pointe = j.id; dessiner(); } }, j.nom, d[j.id]?.lat != null && item.lieu.lat != null ? h("small", null, ecrireKm(distance(d[j.id], item.lieu))) : null))),
        nom && h("p", null, `Touche la carte pour placer ${nom}, ou cherche une ville. Le point noir est la réponse.`), carte.recherche, carte.c.el,
        d[pointe]?.lat != null && h("button", { onclick: () => { delete donnees(item)[pointe]; sauver(); } }, `Retirer le point de ${nom}`));
    },
    fausse(s, { item, type }) {
      const d = partie.saisies[item.id] ?? {};
      const champ = (cle, nom, couleur) => h("label.saisie.haute", { style: { "--j": couleur } }, h("span", null, nom), h("input", { value: d.faux?.[cle] ?? "", autocomplete: "off", maxLength: 80, oninput: (ev) => { (donnees(item).faux ??= {})[cle] = ev.target.value; sauver(); } }));
      if (type === "question") return mettre(saisie, h("h2", null, "Fausses réponses"), h("p", null, "Écris jusqu'à trois fausses réponses. Elles s'affichent au vote, mélangées à la vraie."),
        MAITRE.map((cle, i) => champ(cle, `Fausse réponse ${i + 1}`, couleurDe("fausse"))),
        s.joueurs.length > 0 && h("details", { open: fauxJoueurs || s.joueurs.some((j) => d.faux?.[j.id]?.trim()), ontoggle: (ev) => { fauxJoueurs = ev.target.open; } }, h("summary", null, "Réponses inventées par les joueurs"), s.joueurs.map((j) => champ(j.id, j.nom, j.couleur))));
      const props = propositions(item, d);
      mettre(saisie, h("h2", null, "Qui vote quoi ?"), h("ol.legende", null, props.map((p) => h("li", null, h("b", null, p.lettre + ". "), p.t, h("small", null, p.cle === "vrai" ? " la vraie" : " " + (s.joueurs.find((j) => j.id === p.cle)?.nom ?? ""))))),
        s.joueurs.map((j) => h("div.vote", { style: { "--j": j.couleur } }, h("span", null, j.nom), h("div.lettres", null, props.map((p) => h("button", { disabled: p.cle === j.id, "aria-label": `${j.nom} vote ${p.lettre}`, "aria-pressed": String(d.votes?.[j.id] === p.cle), onclick: () => { const v = (donnees(item).votes ??= {}); if (v[j.id] === p.cle) delete v[j.id]; else v[j.id] = p.cle; sauver(); } }, p.lettre))))));
    },
    blind(s, { item }) {
      const d = partie.saisies[item.id] ?? {};
      const basculer = (id, k) => { const m = (donnees(item)[id] ??= {}); m[k] = !m[k]; sauver(); };
      const textes = { chargement: "Chargement du morceau…", lecture: "Le morceau passe sur la TV.", absent: "Ce morceau est introuvable. Ajoute-le de nouveau dans la soirée.", bloque: "Le son est bloqué : clique une fois sur l'écran TV.", illisible: "Ce fichier est illisible.", depasse: "Le début dépasse la fin du morceau." };
      const lien = /^https:\/\//.test(item.lien) ? item.lien : null;
      mettre(saisie, h("h2", null, "Musique"),
        item.audio && [h("div.ligne", null, h("button.primaire", { disabled: !tv, onclick: () => commander({ t: "audio", id: item.audio.id, debut: item.debut, duree: item.duree }) }, "Lancer l'extrait"), h("button", { disabled: !tv, onclick: () => commander({ t: "audio", id: item.audio.id, debut: item.debut, duree: 600 }) }, "Sans limite"), h("button", { disabled: !tv, onclick: () => commander({ t: "stopaudio" }) }, "Arrêter")), h("p", { role: "status" }, !tv ? "Ouvre l'écran TV pour lancer la musique." : textes[tv.audio] ?? (tv.son ? "Prêt." : textes.bloque))],
        lien && h("a.bouton", { href: lien, target: "_blank", rel: "noopener" }, "Ouvrir le lien sur ce téléphone"),
        !item.audio && !lien && h("p", null, "Aucune musique ajoutée pour ce morceau."),
        h("h2", null, "Qui a trouvé ?"), besoin(s), s.joueurs.map((j) => h("div.vote", { style: { "--j": j.couleur } }, h("span", null, j.nom), h("div.lettres", null, [["t", "Titre"], ["a", "Artiste"]].map(([k, n]) => h("button", { "aria-label": `${n} trouvé par ${j.nom}`, "aria-pressed": String(!!d[j.id]?.[k]), onclick: () => basculer(j.id, k) }, n))))));
    },
  };

  /** Qui joue avec qui dans une famille en or : se règle sur l'accueil, avant de commencer. */
  function choixCamps(s, jeu) {
    const c = camps(s, partie, jeu);
    const changer = (j, camp) => {
      ((partie.camps ??= {})[jeu.id] ??= {})[j.id] = camp;
      // Revenu à l'accueil après des manches jouées : leurs gagnants suivent les nouveaux camps.
      for (const item of jeu.items) if (partie.saisies[item.id]?.trouvees) partie.saisies[item.id].gagnants = gagnantsManche(s, partie, jeu, item);
      sauver();
    };
    return h("details", { open: true }, h("summary", null, "Les deux équipes, " + jeu.titre), s.joueurs.map((j) => h("div.saisie", { style: { "--j": j.couleur } }, h("span", null, j.nom),
      h("select", { "aria-label": "Camp de " + j.nom, onchange: (ev) => { ev.target.blur(); changer(j, ev.target.value); } }, [["a", "Camp 1"], ["b", "Camp 2"]].map(([v, n]) => h("option", { value: v, selected: c[j.id] === v }, n))))));
  }

  function dessiner() {
    const s = soiree(), choisir = choixForce || !s || !partie;
    lien.textContent = tv ? (tv.son ? "TV reliée" : "TV sans son") : "TV absente";
    lien.className = "lien" + (tv ? " ok" : "");
    titre.textContent = choisir ? "Télécommande" : s.titre;
    choix.hidden = !choisir; corps.hidden = barre.hidden = choisir;
    if (choisir) return dessinerChoix();

    const liste = etapes(s), i = position(liste, partie), e = liste[i], suite = liste[i + 1], avant = liste[i - 1], commencee = e.type !== "accueil"; // une fois partie, la fiche ne garde que ce qui sert à animer
    if (apercu.open) miniTv.montrer(vueTv(s, partie));
    const rang = e.jeu ? s.jeux.indexOf(e.jeu) + 1 : 0;
    const nomEtape = { accueil: "Accueil", intro: "Présentation du jeu", scores: "Scores", fin: "Classement final" }[e.type];
    const rep = e.item ? reponseTexte(e.jeu, e.item) : "";
    mettre(actuel, h("p.fil", null, e.jeu ? `Jeu ${rang} sur ${s.jeux.length}, ${e.jeu.titre}` : "Soirée"), !e.item && h("h2", null, nomEtape),
      partie.ecran && h("div.ligne.alerte", null, h("span", null, partie.ecran === "noir" ? "La TV affiche un écran noir." : "La TV affiche les scores."), h("button", { onclick: () => { partie.ecran = ""; sauver(); } }, "Reprendre")),
      rep && h("p.secret", null, e.type !== "reponse" ? "Réponse, visible par toi seul : " : "Réponse : ", h("b", null, rep)),
      e.type === "question" && e.item.note && h("p.fil", null, e.item.note),
      e.jeu?.type === "pub" && h("div.ligne", null, e.type === "question" && h("button.primaire", { disabled: !tv, onclick: () => commander({ t: "pub" }) }, "Lancer la pub"), e.type === "reponse" && h("button", { disabled: !tv, onclick: () => commander({ t: "pubfin" }) }, "Revoir la fin"), h("button", { disabled: !tv, onclick: () => commander({ t: "pubpause" }) }, "Pause")),
      e.jeu?.type !== "pub" && e.item?.media?.genre === "video" && e.type === "question" && h("div.ligne", null, h("button", { disabled: !tv, onclick: () => commander({ t: "video" }) }, "Lecture / pause"), h("button", { disabled: !tv, onclick: () => commander({ t: "video", debut: true }) }, "Depuis le début")),
      e.type === "question" && e.jeu.type !== "libre" && h("div.ligne", null, h("button", { disabled: !tv, onclick: () => commander({ t: "chrono", s: e.jeu.chrono || 30 }) }, `Chrono ${e.jeu.chrono || 30} s`), h("button", { disabled: !tv, onclick: () => commander({ t: "stopchrono" }) }, "Arrêter le chrono")));
    el.style.setProperty("--c", couleurDe(e.jeu?.type));
    dessinerSaisie(s, e);

    const gagnes = e.item && e.jeu.type !== "libre" ? pointsItem(e.jeu, e.item, partie.saisies[e.item.id]) : {};
    const ajuster = (jid, d) => { partie.ajust[jid] = (Number(partie.ajust[jid]) || 0) + d; sauver(); };
    if (commencee || !scores.contains(document.activeElement) || !["INPUT", "SELECT"].includes(document.activeElement.tagName)) {
      const champ = h("input", { placeholder: "Nom du joueur ou de l'équipe", "aria-label": "Nom du joueur ou de l'équipe", maxLength: 30 });
      mettre(scores, h("h2", null, "Scores"), classement(s, partie).map((l) => h("div.score", { style: { "--j": l.couleur } }, h("span", null, l.nom, gagnes[l.id] ? h("em", null, ` +${gagnes[l.id]} ${partie.reveles.includes(e.item.id) ? "sur cette question" : "à la révélation"}`) : null), h("button", { "aria-label": "Retirer un point à " + l.nom, onclick: () => ajuster(l.id, -1) }, "−"), h("b", null, String(l.points)), h("button", { "aria-label": "Ajouter un point à " + l.nom, onclick: () => ajuster(l.id, 1) }, "+"))),
        !commencee && h("form.ligne", { onsubmit: (ev) => { ev.preventDefault(); const nom = champ.value.trim(); if (!nom) return; champ.blur(); const maj = structuredClone(s); maj.joueurs.push(nouveauJoueur(nom, maj.joueurs.length)); maj.maj = Date.now(); etat.soirees = etat.soirees.map((x) => (x.id === s.id ? maj : x)); P.sauverSoiree(maj); dessiner(); } }, champ, h("button", null, "Ajouter")),
        !commencee && s.joueurs.length > 0 && s.jeux.filter((j) => j.type === "famille").map((jeu) => choixCamps(s, jeu)));
    }
    const basculer = (v) => () => { partie.ecran = partie.ecran === v ? "" : v; sauver(); };
    mettre(effets, h("h2", null, "Effets"), tv && !tv.son && h("p", null, "Pour entendre les sons, clique une fois sur l'écran TV."),
      h("div.touches", null, [["Tambour", "tambour"], ["Ta-da", "tada"], ["Buzzer", "buzzer"], ["Bravo", "bravo"]].map(([n, nom]) => h("button", { disabled: !tv, onclick: () => commander({ t: "son", nom }) }, n)),
        h("button", { disabled: !tv, onclick: () => commander({ t: "confettis" }) }, "Confettis"), h("button", { "aria-pressed": String(partie.ecran === "scores"), onclick: basculer("scores") }, "Scores à l'écran"), h("button", { "aria-pressed": String(partie.ecran === "noir"), onclick: basculer("noir") }, "Écran noir")));
    if (!plan.contains(document.activeElement)) mettre(plan, !commencee && h("h2", null, "Aller à"), !commencee && h("select", { "aria-label": "Aller à une étape", onchange: (ev) => { ev.target.blur(); aller(ev.target.value); } },
      liste.map((x) => h("option", { value: x.cle, selected: x === e }, x.type === "intro" || !x.jeu || x.jeu.type === "libre" ? x.nom : "\u2003" + x.nom + (x.item?.q ? " : " + x.item.q.slice(0, 45) : "")))),
      h("div.ligne", null, h("button", { onclick: () => { choixForce = true; dessiner(); scrollTo(0, 0); } }, "Changer de soirée"), h("a.bouton", { href: "#soiree-" + s.id }, "Modifier la soirée")));

    if (!suite) {
      const demander = (v) => () => { aConfirmer = v; dessiner(); };
      return aConfirmer === "fin"
        ? mettre(barre, h("button", { onclick: demander("") }, "Annuler"), h("button.primaire", { onclick: terminer }, "Effacer les scores"))
        : mettre(barre, h("button", { disabled: !avant, onclick: () => aller(avant.cle) }, "Retour"), h("button.primaire", { onclick: demander("fin") }, "Revenir au début"));
    }
    const texteSuite = suite.type === "vote" ? "Passer au vote" : suite.type === "reponse" ? "Révéler la réponse" : suite.type === "scores" ? "Voir les scores" : suite.type === "fin" ? "Classement final" : suite.type === "intro" ? "Jeu suivant" : e.type === "intro" ? "Première question" : suite.jeu.type === "libre" ? "Écran suivant" : "Question suivante";
    mettre(barre, h("button", { disabled: !avant, onclick: () => aller(avant.cle) }, "Retour"), h("button.primaire", { onclick: () => aller(suite.cle) }, texteSuite));
  }
  apercu.ontoggle = () => { if (partie) dessiner(); };
  return {
    maj() { if (etat.live !== undefined) ouvrir(etat.live); if (!el.hidden) dessiner(); },
    surTv(t) { tv = t; if (!el.hidden) dessiner(); },
  };
}
export const resume = (s) => `${pluriel(s.jeux.filter((j) => j.type !== "libre").length, "jeu").replace("jeus", "jeux")}, ${pluriel(s.jeux.reduce((n, j) => n + (j.type === "libre" ? 0 : j.items.length), 0), "question")}, ${pluriel(s.joueurs.length, "joueur")}`;
