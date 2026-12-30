import { h, mettre, pluriel } from "./dom.js";
import * as P from "./plateforme.js";
import { creerTv } from "./tv.js";
import { resume } from "./telecommande.js";
import * as J from "./jeux.js";
import { creerCarte, creerRecherche } from "./carte.js";
import { extrait, couperExtrait } from "./sons.js";

const champ = (nom, controle, aide) => h("label.champ", null, h("span", null, nom), controle, aide && h("small", null, aide));
const NIVEAUX = ["facile, avec des enfants", "familial", "difficile"];

// --- Liste des soirées ---
export function creerListe(el, etat) {
  let confirmer = "", generation = null, message = "";
  function creer(s) { etat.soirees = [...etat.soirees, s]; P.sauverSoiree(s); location.hash = "soiree-" + s.id; }
  const theme = h("input", { id: "themeSoiree", placeholder: "Par exemple : années 90, cinéma, Noël" });
  const niveau = h("select", { id: "niveauSoiree" }, NIVEAUX.map((n) => h("option", { selected: n === "familial" }, n)));
  const formulaire = h("form.generer", { hidden: true, onsubmit: async (ev) => {
    ev.preventDefault();
    generation = new AbortController(); message = "Claude prépare 6 jeux. Cela peut prendre une à deux minutes."; dessiner();
    try {
      const s = J.lireSoiree(await P.generer(J.promptSoiree({ theme: theme.value.trim(), niveau: niveau.value }), generation.signal));
      if (!s.jeux.length) throw new Error("Aucune question exploitable. Relance la génération.");
      message = ""; formulaire.hidden = true; creer(s);
    } catch (e) { message = e.message; }
    generation = null; dessiner();
  } });
  const actions = h("div.ligne"), grille = h("div.cartes"), info = h("p", { role: "status" });
  mettre(el, h("div.tete", null, h("h1", null, "Mes soirées"), h("div.ligne", null, h("a.bouton", { href: "#tv" }, "Ouvrir l'écran TV"), h("a.bouton", { href: "#telecommande" }, "Télécommande"))), actions, formulaire, info, grille);

  function dessiner() {
    mettre(actions, h("button.primaire", { disabled: !etat.charge, onclick: () => creer(J.nouvelleSoiree()) }, "Nouvelle soirée"),
      P.services.sample && h("button", { disabled: !etat.charge, "aria-expanded": String(!formulaire.hidden), onclick: () => { formulaire.hidden = !formulaire.hidden; dessiner(); if (!formulaire.hidden) theme.focus(); } }, "Générer une soirée"),
      h("button", { disabled: !etat.charge, onclick: () => creer(J.exemple()) }, "Partir d'un exemple"));
    if (!formulaire.contains(document.activeElement) || generation || message) mettre(formulaire, champ("Thème", theme), champ("Niveau", niveau),
      generation ? h("button", { type: "button", onclick: () => generation.abort() }, "Arrêter") : h("button.primaire", null, "Générer"));
    info.textContent = message || (!etat.charge ? "Chargement de tes soirées…" : !etat.soirees.length ? "Aucune soirée pour l'instant. Crée la première, ou pars d'un exemple pour découvrir." : "");
    mettre(grille, etat.soirees.toSorted((a, b) => b.maj - a.maj).map((s) => h("article.carte", null, h("div.bandes", { "aria-hidden": "true" }, s.jeux.map((j) => h("i", { "data-genre": j.type, style: { "flex-grow": j.items.length + 1 } }))), h("div.etiquette", null, h("h2", null, h("a", { href: "#soiree-" + s.id }, s.titre)), h("p", null, resume(s)),
      confirmer === s.id
        ? h("div.ligne", null, h("span", null, "Supprimer définitivement ?"), h("button.danger", { onclick: async () => { confirmer = ""; try { await P.supprimerSoiree(s.id); } catch { message = "La suppression a échoué. Réessaie."; dessiner(); } } }, "Supprimer"), h("button", { onclick: () => { confirmer = ""; dessiner(); } }, "Annuler"))
        : h("div.ligne", null, h("a.bouton.primaire", { href: "#soiree-" + s.id }, "Modifier"), h("button", { onclick: () => { P.lancer(s.id); location.hash = "telecommande"; } }, "Lancer"), h("button", { onclick: () => { const c = J.dupliquer(s); c.maj = Date.now(); etat.soirees = [...etat.soirees, c]; P.sauverSoiree(c); dessiner(); } }, "Dupliquer"), h("button", { onclick: () => { confirmer = s.id; dessiner(); } }, "Supprimer"))))));
  }
  return { maj: () => { if (!el.hidden) dessiner(); } };
}

// --- Éditeur ---
export function creerEditeur(el, etat) {
  let s = null, choisi = { quoi: "reglages" }, montrerReponse = false, delai, sale = false, ajout = false, generation = null, confirmation = null;
  const etatEl = h("span.etat", { role: "status" }), titre = h("input.titre", { "aria-label": "Nom de la soirée", maxLength: 60 });
  const plan = h("nav.plan", { "aria-label": "Déroulé de la soirée" }), form = h("div.form"), cadre = h("div"), bascule = h("div.ligne");
  mettre(el, h("div.tete", null, h("a.bouton", { href: "#creation" }, "Mes soirées"), titre, etatEl, h("button.primaire", { onclick: () => { enregistrer(); P.lancer(s.id); location.hash = "telecommande"; } }, "Lancer la soirée")),
    h("div.colonnes", null, plan, form, h("aside", null, h("h2", null, "Aperçu TV"), cadre, bascule)));
  const tv = creerTv(cadre, { muet: true });
  titre.oninput = () => { s.titre = titre.value; change(); };

  function enregistrer() { clearTimeout(delai); if (!sale) return; sale = false; s.maj = Date.now(); etat.soirees = etat.soirees.map((x) => (x.id === s.id ? structuredClone(s) : x)); P.sauverSoiree(s); }
  function change() { sale = true; etatEl.textContent = "Enregistrement…"; clearTimeout(delai); delai = setTimeout(enregistrer, 600); dessinerPlan(); dessinerApercu(); }
  const refaire = () => { change(); dessinerForm(); };
  addEventListener("pagehide", enregistrer);
  document.addEventListener("visibilitychange", () => { if (document.hidden) enregistrer(); });

  const jeuDe = () => s.jeux.find((j) => j.id === choisi.jeu);
  const itemDe = () => jeuDe()?.items.find((i) => i.id === choisi.item);
  function choisir(c) {
    choisi = c; montrerReponse = false; ajout = false; confirmation = null;
    dessinerTout();
    if (matchMedia("(max-width: 900px)").matches) form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const deplacer = (liste, x, d) => { const i = liste.indexOf(x), j = i + d; if (j < 0 || j >= liste.length) return; [liste[i], liste[j]] = [liste[j], liste[i]]; refaire(); };
  const fleches = (liste, x, nom) => [h("button.petit", { "aria-label": "Monter " + nom, disabled: liste[0] === x, onclick: () => deplacer(liste, x, -1) }, "↑"), h("button.petit", { "aria-label": "Descendre " + nom, disabled: liste.at(-1) === x, onclick: () => deplacer(liste, x, 1) }, "↓")];

  function dessinerPlan() {
    const ligne = (c, texte, detail, classe = "") => h("button.noeud" + classe, { "aria-current": String(choisi.quoi === c.quoi && choisi.jeu === c.jeu && choisi.item === c.item), onclick: () => choisir(c) }, h("span", null, texte), detail && h("small", null, detail));
    mettre(plan, ligne({ quoi: "reglages" }, "Réglages et joueurs", s.joueurs.length ? pluriel(s.joueurs.length, "joueur") : "Aucun joueur"),
      s.jeux.map((j, n) => [ligne({ quoi: "jeu", jeu: j.id }, `${n + 1}. ${j.titre || J.TYPES[j.type].nom}`, "", ".jeu.g-" + j.type),
        j.items.map((i, k) => ligne({ quoi: "item", jeu: j.id, item: i.id }, i.titre || i.lieu?.nom || i.q || (J.MOTS[j.type] ?? "Question") + " " + (k + 1), J.manque(j, i) || (i.averifier ? "À vérifier" : ""), ".item"))]),
      ajout
        ? h("div.ajout", null, h("strong", null, "Quel jeu ?"), Object.entries(J.TYPES).flatMap(([type, t]) => type === "proche" ? Object.entries(J.VARIANTES).map(([v, x]) => [type, v, v === "classique" ? t.nom : x.nom, v === "classique" ? t.aide : v === "calories" ? "Deviner les kcal d'un aliment." : "Rapporter un objet du bon poids."]) : [[type, undefined, t.nom, t.aide]])
          .map(([type, v, nom, aide]) => h("button", { onclick: () => { const j = J.nouveauJeu(type, v); s.jeux.push(j); change(); choisir({ quoi: "jeu", jeu: j.id }); } }, h("b", null, nom), h("small", null, aide))), h("button", { onclick: () => { ajout = false; dessinerPlan(); } }, "Annuler"))
        : h("button.primaire", { onclick: () => { ajout = true; dessinerPlan(); } }, "Ajouter un jeu"));
  }

  const texte = (o, k, props = {}) => h(props.long ? "textarea" : "input", { value: o[k] ?? "", rows: props.long, placeholder: props.ph, maxLength: props.max ?? 300, "aria-label": props.label, oninput: (ev) => { o[k] = ev.target.value; change(); } });
  const numerique = (o, k, props = {}) => h("input", { value: o[k] == null ? "" : String(o[k]).replace(".", ","), inputMode: "decimal", placeholder: props.ph, oninput: (ev) => { const v = J.nombre(ev.target.value); ev.target.setAttribute("aria-invalid", String(v == null && ev.target.value !== "")); o[k] = v ?? (props.vide ?? null); change(); } });
  const liste = (o, k, options, apres = change) => h("select", { onchange: (ev) => { o[k] = ev.target.value; apres(); } }, Object.entries(options).map(([v, n]) => h("option", { value: v, selected: String(o[k]) === v }, n)));
  const coche = (o, k, nom) => h("label.coche", null, h("input", { type: "checkbox", checked: !!o[k], onchange: (ev) => { o[k] = ev.target.checked; refaire(); } }), nom);
  function supprimer(nom, action) {
    if (confirmation !== nom) return h("button", { onclick: () => { confirmation = nom; dessinerForm(); } }, nom);
    return h("div.ligne", null, h("button.danger", { onclick: () => { confirmation = null; action(); } }, "Confirmer la suppression"), h("button", { onclick: () => { confirmation = null; dessinerForm(); } }, "Annuler"));
  }
  function media(o, k, nom, aide) {
    const statut = h("small", { role: "status" }, aide);
    const m = o[k];
    const entree = h("input", { type: "file", accept: "image/*,video/mp4,video/webm", "aria-label": nom, onchange: async () => {
      const f = entree.files[0]; if (!f) return;
      statut.textContent = "Envoi en cours…"; entree.disabled = true;
      try { o[k] = await P.envoyerMedia(f); refaire(); } catch (e) { statut.textContent = e.message; entree.disabled = false; entree.value = ""; }
    } });
    return h("div.champ", null, h("span", null, nom), m && h("div.vignette", null, m.genre === "video" ? h("video", { src: P.urlMedia(m), controls: true, preload: "metadata" }) : h("img", { src: P.urlMedia(m), alt: "" }), h("button", { onclick: () => { o[k] = null; refaire(); } }, "Retirer")), h("label.fichier", null, m ? "Remplacer" : "Ajouter une image ou une vidéo", entree), statut);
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
  function lieu(item) {
    const c = creerCarte({ surPlace: (p) => placer(p) });
    const voir = () => c.montrer(item.lieu.lat == null ? [] : [{ ...item.lieu, vrai: true, couleur: "#1f1712" }]);
    const nom = texte(item.lieu, "nom", { ph: "Tour de Pise, Italie", max: 80 });
    const placer = (p) => { item.lieu.lat = Math.round(p.lat * 1e4) / 1e4; item.lieu.lng = Math.round(p.lng * 1e4) / 1e4; voir(); change(); };
    voir(); if (item.lieu.lat != null) c.centrer(item.lieu.lat, item.lieu.lng);
    return [champ("Nom du lieu", nom), h("div.champ", null, h("span", null, "Emplacement"), creerRecherche((v) => { c.centrer(v.lat, v.lng); placer(v); if (!item.lieu.nom) { item.lieu.nom = nom.value = v.nom; change(); } }), c.el, h("small", null, "Cherche une ville, puis touche la carte pour ajuster."))];
  }

  function formReglages() {
    const nom = h("input", { placeholder: "Prénom ou nom d'équipe", "aria-label": "Prénom ou nom d'équipe", maxLength: 30 });
    return [h("h2", null, "Joueurs ou équipes"),
      s.joueurs.map((j) => h("div.rang", null, h("input.couleur", { type: "color", value: j.couleur, "aria-label": "Couleur de " + j.nom, oninput: (ev) => { j.couleur = ev.target.value; change(); } }), texte(j, "nom", { label: "Nom du joueur", max: 30 }), h("button.petit", { "aria-label": "Retirer " + j.nom, onclick: () => { s.joueurs = s.joueurs.filter((x) => x !== j); refaire(); } }, "×"))),
      h("form.rang", { onsubmit: (ev) => { ev.preventDefault(); if (!nom.value.trim()) return; s.joueurs.push(J.nouveauJoueur(nom.value.trim(), s.joueurs.length)); refaire(); form.querySelector("form.rang input").focus(); } }, nom, h("button", null, "Ajouter")),
      h("h2", null, "Ambiance"), champ("Couleurs de la TV", liste(s, "ambiance", J.AMBIANCES)), coche(s, "sons", "Sons au passage des écrans et aux révélations"), coche(s, "confettis", "Confettis à chaque réponse")];
  }
  function formGenerer(jeu) {
    if (!P.services.sample) return null;
    const theme = h("input", { placeholder: "Par exemple : animaux, cuisine, foot" }), combien = h("select", null, [3, 5, 8, 10, 15].map((n) => h("option", { selected: n === 5 }, String(n)))), niveau = h("select", null, NIVEAUX.map((n) => h("option", { selected: n === "familial" }, n)));
    const info = h("p", { role: "status" }), bouton = h("button.primaire", null, "Générer");
    return h("form.generer", { onsubmit: async (ev) => {
      ev.preventDefault();
      if (generation) { generation.abort(); return; }
      generation = new AbortController(); bouton.textContent = "Arrêter"; info.textContent = "Claude écrit les questions…";
      const cible = s; let texteFin = "";
      try {
        const items = J.lireElements(jeu.type, await P.generer(J.promptQuestions(jeu, { theme: theme.value.trim(), combien: +combien.value, niveau: niveau.value }), generation.signal));
        if (!items.length) throw new Error("Aucune question exploitable. Relance la génération.");
        if (s !== cible || !s.jeux.includes(jeu)) return;
        jeu.items = jeu.items.filter((i) => i.q || i.titre || i.media || i.reponse || i.lieu?.nom).concat(items);
        change(); if (choisi.jeu === jeu.id && choisi.quoi === "jeu") dessinerForm();
        texteFin = `${pluriel(items.length, "élément")} ajouté${items.length > 1 ? "s" : ""}. À vérifier avant de jouer.${{ carte: " Il reste à ajouter les photos.", blind: " Il reste à ajouter les musiques." }[jeu.type] ?? ""}`;
      } catch (e) { texteFin = e.message; }
      finally { generation = null; bouton.textContent = "Générer"; }
      info.textContent = texteFin;
      const neuf = form.querySelector(".generer p"); if (neuf) neuf.textContent = texteFin;
    } }, h("h2", null, "Générer avec Claude"), champ("Thème", theme), h("div.deux", null, champ("Nombre", combien), champ("Niveau", niveau)), bouton, info);
  }
  function formJeu(jeu) {
    const ajouter = () => { const i = J.nouvelElement(jeu.type); jeu.items.push(i); change(); choisir({ quoi: "item", jeu: jeu.id, item: i.id }); };
    const mot = (J.MOTS[jeu.type] ?? "Question").toLowerCase(), un = { écran: "un écran", morceau: "un morceau" }[mot] ?? "une " + mot;
    return [h("div.ligne", null, h("h2", null, J.TYPES[jeu.type].nom), fleches(s.jeux, jeu, "ce jeu")), champ("Titre affiché", texte(jeu, "titre", { max: 60 })),
      jeu.type === "proche" && h("div.deux", null, champ("Variante", liste(jeu, "variante", Object.fromEntries(Object.entries(J.VARIANTES).map(([k, v]) => [k, v.nom])), () => { jeu.unite = J.VARIANTES[jeu.variante].unite; refaire(); })), champ("Unité", texte(jeu, "unite", { ph: "kg, km, €…", max: 12 }))),
      jeu.type !== "libre" && h("div.deux", null, champ({ ordre: "Points par élément", famille: "Points de la manche", carte: "Multiplicateur", fausse: "Trouver la vraie", blind: "Points pour le titre" }[jeu.type] ?? "Points", numerique(jeu, "points", { vide: 0 })), !["quiz", "famille"].includes(jeu.type) && champ({ ordre: "Bonus si tout est juste", carte: "Bonus au plus proche", fausse: "Par joueur piégé", blind: "Points pour l'artiste" }[jeu.type] ?? "Bonus si réponse exacte", numerique(jeu, "bonus", { vide: 0 })), champ("Chrono (secondes)", numerique(jeu, "chrono", { vide: 0 }), "30 s si vide ou 0")),
      jeu.type === "famille" && champ("Comptage", liste(jeu, "bareme", { fixe: "Un nombre fixe par manche", panel: "Les points du panel" }), "Les points du panel montent vite à 80 ou 100 : ils écrasent les autres jeux."),
      jeu.type === "carte" && h("div.deux", null, champ("3 points jusqu'à (km)", numerique(jeu, "d3", { vide: 0 })), champ("2 points jusqu'à (km)", numerique(jeu, "d2", { vide: 0 })), champ("1 point jusqu'à (km)", numerique(jeu, "d1", { vide: 0 }))),
      h("h2", null, { écran: "Écrans", morceau: "Morceaux", manche: "Manches", photo: "Photos" }[mot] ?? "Questions"),
      h("ul.liste", null, jeu.items.map((i, k) => h("li", null, h("button.lien", { onclick: () => choisir({ quoi: "item", jeu: jeu.id, item: i.id }) }, i.titre || i.lieu?.nom || i.q || `${mot[0].toUpperCase() + mot.slice(1)} ${k + 1}`), fleches(jeu.items, i, un)))),
      h("button", { onclick: ajouter }, "Ajouter " + un), formGenerer(jeu),
      h("div.bas", null, supprimer("Supprimer ce jeu", () => { s.jeux = s.jeux.filter((x) => x !== jeu); change(); choisir({ quoi: "reglages" }); }))];
  }
  function formItem(jeu, item) {
    const k = jeu.items.indexOf(item), t = jeu.type;
    const suivante = () => { const i = J.nouvelElement(t, t === "quiz" ? { mode: item.mode } : {}); jeu.items.splice(k + 1, 0, i); change(); choisir({ quoi: "item", jeu: jeu.id, item: i.id }); };
    return [h("div.ligne", null, h("button.lien", { onclick: () => choisir({ quoi: "jeu", jeu: jeu.id }) }, jeu.titre), h("span", null, `${k + 1} sur ${jeu.items.length}`), fleches(jeu.items, item, "cette question")),
      item.averifier && h("div.alerte", null, h("span", null, "Généré par Claude : vérifie la réponse."), h("button", { onclick: () => { delete item.averifier; refaire(); } }, "C'est vérifié")),
      t === "blind" && [h("div.deux", null, champ("Titre", texte(item, "titre", { max: 80 })), champ("Artiste", texte(item, "artiste", { max: 80 }))), musique(item)],
      t !== "blind" && champ(t === "libre" ? "Titre" : t === "ordre" ? "Consigne" : "Question", texte(item, "q", { long: 2, ph: t === "ordre" ? "Du plus ancien au plus récent" : "" })),
      t === "famille" && h("fieldset", null, h("legend", null, "Réponses du panel, de la plus à la moins donnée"), item.reponses.map((r, i) => h("div.rang", null, h("b", null, String(i + 1)), texte(r, "t", { label: "Réponse " + (i + 1), ph: "Réponse", max: 40 }), h("div.valeur", null, numerique(r, "p", { ph: "Points" })), fleches(item.reponses, r, "la réponse"), item.reponses.length > 3 && h("button.petit", { "aria-label": "Retirer la réponse " + (i + 1), onclick: () => { item.reponses.splice(i, 1); refaire(); } }, "×"))), item.reponses.length < 8 && h("button", { onclick: () => { item.reponses.push({ t: "", p: null }); refaire(); } }, "Ajouter une réponse")),
      t === "carte" && lieu(item),
      t === "fausse" && champ("Vraie réponse", texte(item, "reponse", { max: 80 })),
      t === "libre" && champ("Texte", texte(item, "texte", { long: 4, max: 600 })),
      t === "proche" && champ((jeu.variante === "poids" ? "Poids à rapporter" : "Bonne réponse") + (jeu.unite ? ` (${jeu.unite})` : ""), numerique(item, "reponse")),
      t === "quiz" && [champ("Type de réponse", liste(item, "mode", { qcm: "Choix multiples", libre: "Réponse libre" }, refaire)),
        item.mode === "libre" ? champ("Bonne réponse", texte(item, "reponse")) : h("fieldset", null, h("legend", null, "Choix, coche le bon"), item.choix.map((_, i) => h("div.rang", null, h("input", { type: "radio", name: "bonne", checked: item.bonne === i, "aria-label": "Bon choix : " + J.LETTRES[i], onchange: () => { item.bonne = i; change(); } }), texte(item.choix, i, { label: "Choix " + J.LETTRES[i], ph: "Choix " + J.LETTRES[i], max: 90 }), item.choix.length > 2 && h("button.petit", { "aria-label": "Retirer le choix " + J.LETTRES[i], onclick: () => { item.choix.splice(i, 1); if (item.bonne > i) item.bonne--; item.bonne = Math.min(item.bonne, item.choix.length - 1); refaire(); } }, "×"))), item.choix.length < 4 && h("button", { onclick: () => { item.choix.push(""); refaire(); } }, "Ajouter un choix"))],
      t === "ordre" && h("fieldset", null, h("legend", null, "Éléments dans le bon ordre, la TV les mélange"), item.elements.map((e, i) => h("div.rang", null, h("b", null, String(i + 1)), texte(e, "t", { label: "Élément " + (i + 1), ph: "Élément", max: 60 }), h("div.valeur", null, texte(e, "v", { label: "Valeur " + (i + 1), ph: "Date, prix…", max: 20 })), fleches(item.elements, e, "l'élément"), item.elements.length > 4 && h("button.petit", { "aria-label": "Retirer l'élément " + (i + 1), onclick: () => { item.elements.splice(i, 1); refaire(); } }, "×"))), item.elements.length < 6 && h("button", { onclick: () => { item.elements.push({ t: "", v: "" }); refaire(); } }, "Ajouter un élément")),
      !["blind", "famille"].includes(t) && media(item, "media", t === "libre" ? "Image ou vidéo" : "Image ou vidéo de la question", "Vidéo : MP4 ou WebM, 32 Mo maximum."),
      item.media?.genre === "image" && t !== "libre" && champ("Effet sur l'image", liste(item, "effet", J.EFFETS), "L'image se dévoile en 20 secondes environ."),
      t !== "libre" && [!["carte", "famille"].includes(t) && media(item, "mediaR", "Image ou vidéo de la réponse", "Facultatif, affiché à la révélation."), champ("Anecdote affichée avec la réponse", texte(item, "note", { long: 2 }))],
      h("div.ligne.bas", null, h("button.primaire", { onclick: suivante }, { libre: "Écran suivant", famille: "Nouvelle manche", carte: "Nouvelle photo", blind: "Nouveau morceau" }[t] ?? "Nouvelle question"), h("button", { onclick: () => { const c = { ...structuredClone(item), id: J.uid() }; jeu.items.splice(k + 1, 0, c); change(); choisir({ quoi: "item", jeu: jeu.id, item: c.id }); } }, "Dupliquer"), supprimer("Supprimer", () => { jeu.items.splice(k, 1); change(); choisir({ quoi: "jeu", jeu: jeu.id }); }))];
  }
  function dessinerForm() {
    const jeu = jeuDe(), item = itemDe();
    if (choisi.quoi !== "reglages" && !jeu || choisi.quoi === "item" && !item) choisi = { quoi: "reglages" };
    mettre(form, choisi.quoi === "reglages" ? formReglages() : choisi.quoi === "jeu" ? formJeu(jeu) : formItem(jeu, item));
  }
  function dessinerApercu() {
    const liste = J.etapes(s), jeu = jeuDe(), item = itemDe();
    const cle = item ? item.id + (montrerReponse && jeu.type !== "libre" ? "/r" : "/q") : jeu?.type === "libre" ? jeu.items[0]?.id + "/q" : jeu ? jeu.id : "accueil";
    tv.montrer(J.vueEtape(s, J.nouvellePartie(), liste.find((e) => e.cle === cle) ?? liste[0]));
    mettre(bascule, item && jeu.type !== "libre" && [["Question", false], ["Réponse", true]].map(([n, v]) => h("button", { "aria-pressed": String(montrerReponse === v), onclick: () => { montrerReponse = v; dessinerApercu(); } }, n)));
  }
  function dessinerTout() { if (document.activeElement !== titre) titre.value = s.titre; dessinerPlan(); dessinerForm(); dessinerApercu(); }

  return {
    ouvrir(id) {
      if (s?.id === id) return true;
      enregistrer();
      const trouve = etat.soirees.find((x) => x.id === id);
      if (!trouve) { s = null; return false; }
      s = structuredClone(trouve); choisi = { quoi: "reglages" }; ajout = false; etatEl.textContent = "Enregistré"; dessinerTout();
      return true;
    },
    fermer() { enregistrer(); s = null; },
    // Une modification faite sur un autre appareil remplace la nôtre seulement si rien n'est en cours ici.
    maj() { if (!s || sale || P.occupe("soirees/" + s.id)) return; const d = etat.soirees.find((x) => x.id === s.id); if (d && d.maj > s.maj) { s = structuredClone(d); dessinerTout(); } },
    services() { if (s && choisi.quoi === "jeu") dessinerForm(); },
    etat(e) { if (e === "ok" && !sale) etatEl.textContent = "Enregistré"; if (e === "encours") etatEl.textContent = "Enregistrement…"; if (["erreur", "plein", "refuse"].includes(e)) etatEl.textContent = "Non enregistré"; },
  };
}
