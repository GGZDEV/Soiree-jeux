import { h, mettre, pluriel } from "./dom.js";
import { urlMedia, poserSource, lireAudio } from "./plateforme.js";
import { jouer, actif, extrait, couperExtrait } from "./sons.js";
import { creerCarte } from "./carte.js";
import { creerPlateau } from "./plateau.js";
import { LETTRES, ecrire, gains } from "./jeux.js";
import { creerPub } from "./video.js";
import { couleurDe, fondDe } from "./styles.js";
/** Adresse de cette page, pour le QR code. Dans un artefact Claude, la page ne connaît pas son lien public. */
const PAGE = window.claude ? "https://claude.ai/artifact/FdrBD5DgJ1Et9x5vXjzBPD" : location.origin + location.pathname;

/** Rend un texte modifiable sur place dans l'éditeur, sans effet ailleurs. */
const c = (v, chemin, vide) => (v.edition ? { "data-c": chemin, "data-ph": vide } : null);
const la = (v, x) => v.edition || !!x;
const taille = (t = "") => (t.length < 40 ? "g1" : t.length < 85 ? "g2" : t.length < 150 ? "g3" : "g4");
const joueur = (j, plus) => h("span.joueur", { style: { "--j": j.couleur } }, j.nom, plus ? h("b", null, plus) : null);
const gagnants = (v) => (v.gagnants?.length ? h("div.joueurs", null, v.gagnants.map((g) => joueur(g, "+" + g.points))) : null);
const question = (v, chemin = "q", vide = "Écris ta question") => la(v, v.q) && h("p.lame.question." + taille(v.q), null, h("span", c(v, chemin, vide), v.q));
const reponse = (v, chemin = "reponse") => (v.reponse || (v.edition && v.reponse != null)) && h("p.reponse." + taille(v.reponse), null, h("span", c(v, chemin, "Bonne réponse"), v.reponse));
const note = (v) => la(v, v.note) && h("p.note", c(v, "note", "Anecdote (facultatif)"), v.note);
const lettre = (v, i, t) => h("b", v.edition ? { "data-bonne": i, title: "Bonne réponse" } : null, t);

function codeQr() {
  const qr = qrcode(0, "M"); qr.addData(PAGE + "#telecommande"); qr.make();
  const boite = h("div.qr", { role: "img", "aria-label": "QR code de la télécommande" });
  boite.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
  return boite;
}
function media(v, muet) {
  if (!v.media) return null;
  if (v.media.genre === "video") { const src = urlMedia(v.media); return h("figure.media", null, h("div.cadre", null, h("video", { src, playsInline: true, muted: muet || !actif(), autoplay: !muet, preload: "metadata" }))); }
  const cadre = h("div.cadre", null, poserSource(h("img", { alt: "", "data-id": v.media.id, onerror: v.edition ? null : (e) => { e.target.closest(".scene")?.classList.remove("duo", "avecmedia"); e.target.closest("figure")?.remove(); } }), v.media), v.media.credit && h("small", null, v.media.credit));
  if (v.effet === "cases") {
    const ordre = Array.from({ length: 24 }, (_, i) => i).sort(() => Math.random() - 0.5);
    cadre.append(h("div.grille", null, ordre.map((n) => h("i", { style: { "animation-delay": 1 + n * 0.85 + "s" } }))));
  }
  return h("figure.media." + v.effet, null, cadre);
}
const equipes = (v) => h("div.manche", null, v.equipes.map((e) => h("div.camp" + (e.main ? ".main" : "") + (v.type === "question" && e.erreurs >= 3 ? ".out" : ""), null, h("span", null, e.nom),
  h("strong.croix", { "aria-label": e.erreurs + " erreurs" }, [0, 1, 2].map((i) => h(i < e.erreurs ? "i.oui" : "i", null, "✕"))), h("b", null, String(e.total)))));
const panneau = (v) => h("ol.panneau", { style: { "--n": Math.ceil(v.panneau.length / 2) }, "data-long": v.panneau.length > 4 ? "" : null }, v.panneau.map((r, i) =>
  h("li.lame" + (r ? (r.tard ? ".tard" : ".bonne") : ".fermee"), null, h("i", null, String(i + 1)), h("span", c(v, `reponses.${i}.t`, "Réponse " + (i + 1)), r?.t ?? ""), h("b", c(v, `reponses.${i}.p`, "0"), r ? String(r.p ?? "") : ""))));
function mappe(v) {
  const m = creerCarte();
  m.montrer([...v.carte.places, { lat: v.carte.lat, lng: v.carte.lng, vrai: true, couleur: "#0a0b1a", nom: v.reponse }], { relier: true, cadrer: true });
  return h("div.media.geante", null, h("div.cadre", null, m.el));
}
/** Les pupitres : une colonne par joueur, qui monte avec les points. */
function pupitres(v, titre) {
  const max = Math.max(1, ...v.lignes.map((l) => l.points));
  return [h("h2.bandeau", null, titre), h("ol.pupitres", { style: { "--n": v.lignes.length } }, v.lignes.map((l) => h(l.rang === 1 && l.points > 0 ? "li.premier" : "li", { style: { "--j": l.couleur, "--l": Math.max(0, l.points / max) } }, h("div.colonne", null, h("b", null, String(l.points))), h("span", null, l.nom))))];
}

const CONTENU = {
  attente: () => [h("div.accueil", null, h("div", null, h("h1.titre", null, "Soirée jeux"), h("p.regle", null, "Scanne le code et choisis ta soirée")), codeQr())],
  accueil: (v) => [h("div.accueil", null, h("div", null, h("h1.titre." + taille(v.titre), null, h("span", c(v, "titre", "Titre de la soirée"), v.titre)), h("div.joueurs", null, v.joueurs.map((j) => joueur(j)))), codeQr())],
  intro: (v) => [h("div.generique", null, h("h1.titre." + (v.titre.length > 20 ? "g2" : "g1"), null, h("span", c(v, "titre", "Titre du jeu"), v.titre)), h("p.regle", null, v.regle))],
  noir: () => [],
  scores: (v) => pupitres(v, "Les scores"),
  fin: (v) => pupitres(v, "Classement final"),
  vote: (v) => [question(v), h("ol.choix.props", { "data-n": v.props.length > 5 ? "" : null }, v.props.map((p) => h("li.lame", null, h("b", null, p.lettre), h("span", null, p.t))))],
  question(v, muet) {
    if (v.genre === "libre") return [media(v, muet), la(v, v.q) && h("h1.titre." + taille(v.q), null, h("span", c(v, "q", "Titre"), v.q)), la(v, v.texte) && h("p.regle", c(v, "texte", "Texte"), v.texte)];
    if (v.genre === "pub") return [question(v, "q", "Quelle est la marque ?")];
    if (v.ecoute) return [h("h1.titre", null, "Écoutez…"), h("div.ondes", { "aria-hidden": "true" }, Array.from({ length: 28 }, (_, i) => h("i", { style: { "animation-delay": -((i * 37) % 17) / 10 + "s", "animation-duration": 0.6 + ((i * 13) % 7) / 10 + "s" } })))];
    return [media(v, muet), question(v, "q", v.genre === "ordre" ? "Du plus ancien au plus récent" : undefined),
      v.cible != null && h("p.reponse", null, h("span", c(v, "reponse", "Poids"), v.cible)),
      v.choix && h("ol.choix", null, v.choix.map((t, i) => h("li.lame" + (v.marque === i ? ".marque" : ""), null, lettre(v, i, LETTRES[i]), h("span", c(v, "choix." + i, "Choix " + LETTRES[i]), t)))),
      v.elements && h("ol.choix", null, v.elements.map((e) => h("li.lame", null, h("b", null, e.lettre), h("span", c(v, `elements.${e.bon}.t`, "Élément"), e.t)))),
      v.panneau && panneau(v), v.equipes && !v.edition && equipes(v)];
  },
  reponse(v, muet) {
    if (v.genre === "pub") return [reponse(v), note(v), gagnants(v)];
    if (v.genre === "blind") return [media(v, muet), h("p.reponse." + taille(v.reponse), null, h("span", c(v, "titre", "Titre du morceau"), v.reponse)), la(v, v.artiste) && h("p.regle", c(v, "artiste", "Artiste"), v.artiste), note(v), gagnants(v)];
    return [v.carte ? mappe(v) : media(v, muet), question(v),
      reponse(v, v.genre === "carte" ? "lieu.nom" : "reponse"),
      v.panneau && panneau(v), v.equipes && !v.edition && equipes(v),
      v.props && h("ol.choix.props.verdict", { "data-n": v.props.length > 5 ? "" : null }, v.props.map((p) => h("li.lame" + (p.vrai ? ".bonne" : ""), null, h("b", null, p.lettre), h("span", null, p.t), h("em", null, p.vrai ? "la vraie" : p.auteur, p.votes.length ? h("small", null, "votes : " + p.votes.join(", ")) : null)))),
      v.choix && h("ol.choix", null, v.choix.map((t, i) => h("li.lame" + (i === v.bonne ? ".bonne" : ".fausse"), null, lettre(v, i, LETTRES[i]), h("span", c(v, "choix." + i, "Choix " + LETTRES[i]), t)))),
      v.solution && h("ol.choix.suite", null, v.solution.map((e, i) => h("li.lame", { style: { "animation-delay": 0.3 + i * 0.45 + "s" } }, h("b", null, e.lettre), h("span", c(v, `elements.${i}.t`, "Élément"), e.t), la(v, e.v) && h("em", c(v, `elements.${i}.v`, "Valeur"), e.v)))),
      v.lignes?.length ? h("ul.resultats", null, v.lignes.slice(0, 8).map((l) => h(l.points ? "li.gagne" : "li", { style: { "--j": l.couleur } }, h("span", null, l.nom), h("b", null, l.valeur), h("em", null, l.ecart ?? ""), h("strong", null, l.points ? "+" + l.points : "")))) : null,
      note(v), gagnants(v)];
  },
};
const MODES = { intro: "generique", reponse: "joie", fin: "joie", question: "suspense", vote: "suspense" };

/** Un écran TV dans `el`. `muet` : simple aperçu, sans son, sans animation du décor ni lecture automatique. */
export function creerTv(el, { muet = false, surAudio = () => {} } = {}) {
  const calme = muet || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let derniere = "", vue = null, minuteur, pub = null, clePub = "", compteur = 0, arrivee = 0, partieSuivie = null, connus = [], attente;
  const plateau = creerPlateau(!muet), scene = h("div.scene"), jeu = h("div.jeutv", { hidden: true }), chrono = h("div.chrono", { hidden: true }), effets = h("div.effets");
  el.classList.add("tv");
  mettre(el, plateau.el, effets, scene, jeu, chrono);
  const son = (nom) => { if (!muet && vue?.sons !== false) jouer(nom); };
  const etatAudio = (e) => { el.classList.toggle("enlecture", e === "lecture"); surAudio(e); };
  function arreterChrono() { clearInterval(minuteur); chrono.hidden = true; }
  /** Un passage de lumière entre deux écrans : large au changement de jeu, discret entre deux questions. */
  function volet(large) {
    if (calme) return;
    const n = h("div.volet" + (large ? ".large" : ""), { "aria-hidden": "true" }, h("i"), h("i"), h("i")); effets.append(n); setTimeout(() => n.remove(), 1500);
  }
  /** Fait défiler un nombre jusqu'à sa valeur. */
  function compter(el, vers, de, duree, ecrit, fini) {
    const moi = ++compteur, debut = performance.now(); let tic = 0;
    const pas = (t) => {
      if (!el.isConnected || moi !== compteur) return;
      const k = Math.min(1, Math.max(0, t - debut) / duree), doux = 1 - (1 - k) ** 3;
      el.textContent = ecrit(k === 1 ? vers : de + (vers - de) * doux);
      if (k === 1) return fini?.();
      if (t - tic > 90 + 160 * doux) { tic = t; if (fini) son("roule"); }
      requestAnimationFrame(pas);
    };
    el.textContent = ecrit(de); requestAnimationFrame(pas);
  }
  function confettis() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lot = Array.from({ length: 80 }, (_, i) => h("i", { style: { left: Math.random() * 100 + "%", background: ["#fff", couleurDe(vue?.genre), "#ffd75e"][i % 3], "animation-delay": Math.random() * 0.8 + "s", "animation-duration": 2 + Math.random() * 1.6 + "s", "--r": Math.random() * 900 + "deg" } }));
    effets.append(...lot); setTimeout(() => lot.forEach((e) => e.remove()), 4600);
  }
  function annoncerGains(liste) {
    el.querySelector(".gains")?.remove();
    const n = h("div.gains", { role: "status" }, h("ul", null, liste.map((g) => h("li", { style: { "--j": g.couleur } }, h("span", null, g.nom), " gagne ", h("b", null, pluriel(g.points, "point"))))));
    el.append(n); setTimeout(() => n.remove(), 2300); // 0,3 s d'entrée puis deux secondes pleines
  }
  return {
    /** Annonce au milieu de l'écran les points gagnés depuis le dernier appel. À l'ouverture d'une partie, on note les scores sans rien annoncer. */
    scores(partie, lignes) {
      clearTimeout(attente);
      if (partie !== partieSuivie) { partieSuivie = partie; connus = lignes; return; }
      const liste = gains(connus, lignes);
      if (!liste.length) { connus = lignes; return; }
      // Regroupe les appuis rapprochés, et laisse d'abord voir la réponse qui vient d'arriver (plus longtemps si un nombre défile).
      const delai = Math.max(400, arrivee + (vue?.type === "reponse" ? (vue.compte ? 3200 : 1500) : 0) - performance.now());
      attente = setTimeout(() => { if (vue?.type === "noir") return; connus = lignes; annoncerGains(liste); }, delai);
    },
    /** Oblige le prochain montrer() à tout redessiner. */
    oublier() { derniere = ""; },
    montrer(v) {
      const texte = JSON.stringify(v);
      if (texte === derniere) return;
      const meme = vue && vue.type === v.type && vue.cle === v.cle, avant = vue;
      derniere = texte; vue = v;
      if (!meme) arrivee = performance.now();
      el.dataset.type = v.type; el.dataset.genre = v.genre ?? "";
      el.style.setProperty("--c", couleurDe(v.genre));
      el.style.setProperty("--f", fondDe(v.genre));
      plateau.regler(couleurDe(v.genre), fondDe(v.genre), MODES[v.type] ?? "calme", !meme);
      scene.classList.toggle("anime", !meme && !muet);
      scene.classList.toggle("avecmedia", !!v.media || !!v.carte || !!v.pub);
      jeu.hidden = !v.jeu; mettre(jeu, v.jeu && [h("span", null, v.jeu), h("b", null, v.numero)]);
      let contenu = CONTENU[v.type](v, muet).filter(Boolean);
      if (!v.pub) { pub?.arreter(); pub = null; clePub = ""; }
      else { const cle = v.cle + JSON.stringify(v.pub); if (cle !== clePub) { pub?.arreter(); pub = creerPub(v.pub); clePub = cle; } contenu.unshift(pub.el); }
      // Réponse illustrée : l'image d'un côté, tout le reste de l'autre.
      if (v.type === "reponse" && v.props?.length > 5) contenu = contenu.filter((x) => !x.matches("figure.media")); // trop de texte pour garder l'image
      const cote = v.type === "reponse" && contenu[0]?.matches?.("figure.media") && !v.carte && contenu.length > 1;
      scene.classList.toggle("duo", cote);
      if (cote) contenu = [contenu[0], h("div.cote", null, contenu.slice(1))];
      // Une correction de texte ou un ajout de points ne doit pas relancer une vidéo ou un effet en cours.
      const src = (n) => { const m = n?.querySelector?.("img,video"); return m && (m.dataset.id ?? m.src); }, ancien = scene.querySelector("figure.media"), nouveau = contenu[0]?.matches?.("figure.media") ? contenu[0] : null;
      if (ancien && nouveau && (ancien === nouveau || (meme && ancien.className === nouveau.className && src(ancien) === src(nouveau)))) { while (ancien.nextSibling) ancien.nextSibling.remove(); scene.append(...contenu.slice(1)); }
      else mettre(scene, contenu);
      if (meme) {
        const fautif = v.equipes?.find((e, i) => e.erreurs > (avant.equipes?.[i]?.erreurs ?? 0));
        if (fautif) { son("buzzer"); plateau.faute(); const x = h("div.faute", { "aria-hidden": "true" }, "✕".repeat(fautif.erreurs)); el.append(x); setTimeout(() => x.remove(), 1300); }
        else if (v.panneau && avant.panneau && v.panneau.filter(Boolean).length > avant.panneau.filter(Boolean).length) son("ding");
        return;
      }
      arreterChrono();
      // Le morceau continue pendant la révélation, il s'arrête en changeant de question.
      if (!muet && !(v.cle && v.cle === avant?.cle)) couperExtrait(etatAudio);
      if (avant && v.type !== "noir" && avant.cle !== v.cle) volet(["intro", "scores", "fin"].includes(v.type));
      const nombre = v.compte && !calme && scene.querySelector(".reponse span");
      scene.classList.toggle("compte", !!nombre);
      if (nombre) {
        const { n, unite } = v.compte, dec = (String(n).split(".")[1] ?? "").length, annee = !unite && Number.isInteger(n) && n >= 1000 && n <= 2100;
        compter(nombre, n, annee ? n - 60 : 0, 1500, (x) => ecrire(Number(x.toFixed(dec)), unite), () => { son("tada"); if (v.confettis) confettis(); });
      } else if (v.type === "reponse") { if (v.genre === "pub") { if (!muet) pub?.reveler(); } else if (v.genre !== "blind") son("tada"); if (v.confettis) confettis(); }
      else if (v.type === "fin") { son("bravo"); confettis(); }
      else if (v.type === "intro") son("generique");
      else if (["question", "vote", "scores"].includes(v.type) && !v.ecoute) son("passage");
    },
    commande(x) {
      if (x?.t === "son") son(String(x.nom));
      if (x?.t === "confettis") confettis();
      if (x?.t === "chrono") {
        arreterChrono();
        const duree = Math.min(600, Math.max(1, Number(x.s) || 30)), fin = Date.now() + duree * 1000; let avant;
        const battre = () => {
          const reste = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
          chrono.style.setProperty("--k", Math.max(0, (fin - Date.now()) / duree / 1000));
          if (reste === avant) return;
          avant = reste; chrono.textContent = String(reste); chrono.classList.toggle("urgent", reste <= 5);
          if (reste === 0) { clearInterval(minuteur); son("buzzer"); setTimeout(() => { if (chrono.textContent === "0") chrono.hidden = true; }, 2500); }
          else if (reste <= 5) son("tic");
        };
        chrono.hidden = false; battre(); minuteur = setInterval(battre, 100);
      }
      if (x?.t === "stopchrono") arreterChrono();
      if (x?.t === "audio") extrait(() => lireAudio(String(x.id)), { debut: Math.max(0, Number(x.debut) || 0), duree: Math.min(600, Number(x.duree) || 20) }, etatAudio);
      if (x?.t === "stopaudio") couperExtrait(etatAudio);
      if (x?.t === "pub") pub?.lancer();
      if (x?.t === "pubfin") pub?.reveler();
      if (x?.t === "pubpause") pub?.pause();
      if (x?.t === "video") {
        const v = scene.querySelector("video");
        if (v) { if (x.debut) v.currentTime = 0; v.muted = !actif(); if (v.paused || x.debut) v.play().catch(() => {}); else v.pause(); }
      }
    },
  };
}
