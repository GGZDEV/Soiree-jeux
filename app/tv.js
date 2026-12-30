import { h, mettre } from "./dom.js";
import { urlMedia, lireAudio } from "./plateforme.js";
import { jouer, actif, extrait, couperExtrait } from "./sons.js";
import { creerCarte } from "./carte.js";
import { LETTRES } from "./jeux.js";
import { batons } from "./decor.js";
const PAGE = "https://claude.ai/artifact/FdrBD5DgJ1Et9x5vXjzBPD";

/** Rend un texte modifiable sur place dans l'éditeur, sans effet ailleurs. */
const c = (v, chemin, vide) => (v.edition ? { "data-c": chemin, "data-ph": vide } : null);
const la = (v, x) => v.edition || !!x;
const taille = (t = "") => (t.length < 45 ? "g1" : t.length < 100 ? "g2" : t.length < 180 ? "g3" : "g4");
const pastille = (j, plus) => h("span.joueur", { style: { "--j": j.couleur } }, j.nom, plus ? h("b", null, plus) : null);

function codeQr() {
  const qr = qrcode(0, "M");
  qr.addData(PAGE + "#telecommande"); qr.make();
  const boite = h("div.qr", { role: "img", "aria-label": "QR code de la télécommande" });
  boite.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
  return boite;
}
function media(vue, muet) {
  if (!vue.media) return null;
  const src = urlMedia(vue.media);
  if (vue.media.genre === "video") return h("figure.media", null, h("div.cadre", null, h("video", { src, playsInline: true, muted: muet || !actif(), autoplay: !muet, preload: "metadata" })));
  const cadre = h("div.cadre", null, h("img", { src, alt: "" }));
  if (vue.effet === "cases") {
    const ordre = Array.from({ length: 24 }, (_, i) => i).sort(() => Math.random() - 0.5);
    cadre.append(h("div.grille", null, ordre.map((n) => h("i", { style: { "animation-delay": 1 + n * 0.85 + "s" } }))));
  }
  return h("figure.media." + vue.effet, null, cadre);
}
function fiche(v, ...contenu) {
  return h("div.fiche", null, v.jeu && h("div.entete", null, h("span", null, v.jeu), h("span", null, v.numero)), ...contenu);
}

const panneau = (v) => h("ol.panneau", { style: { "--n": Math.ceil(v.panneau.length / 2) }, "data-long": v.panneau.length > 4 ? "" : null }, v.panneau.map((r, i) =>
  h(r ? (r.tard ? "li.tard" : "li.ouverte") : "li", null, h("i", null, String(i + 1)), h("span", c(v, `reponses.${i}.t`, "Réponse " + (i + 1)), r?.t ?? ""), h("b", c(v, `reponses.${i}.p`, "0"), r ? String(r.p ?? "") : ""))));
function mappe(v) {
  const c = creerCarte();
  c.montrer([...v.carte.places, { lat: v.carte.lat, lng: v.carte.lng, vrai: true, couleur: "#1f1712", nom: v.reponse }], { relier: true, cadrer: true });
  return c.el;
}

const CONTENU = {
  vote: (v) => [fiche(v, h("p.question." + (v.q.length < 60 ? "g2" : "g3"), null, v.q), h("ol.choix.props", { "data-n": v.props.length > 5 ? "" : null }, v.props.map((p) => h("li", null, h("b", null, p.lettre), h("span", null, p.t)))))],
  attente: (v) => [fiche(v, h("h1", null, "Soirée jeux"), h("p.sous", null, "Scanne le code avec ton téléphone et choisis ta soirée.")), codeQr()],
  accueil: (v) => [fiche(v, h("h1." + taille(v.titre), c(v, "titre", "Titre de la soirée"), v.titre), h("div.joueurs", null, v.joueurs.map((j) => pastille(j)))), codeQr()],
  intro: (v) => [fiche(v, h("h1." + (v.titre.length > 22 ? "g2" : "g1"), c(v, "titre", "Titre du jeu"), v.titre), h("p.sous", null, v.regle))],
  noir: () => [],
  scores: (v) => tableau(v, "Les scores"),
  fin: (v) => tableau(v, "Classement final"),
  question(v, muet) {
    const vide = !v.edition && !v.q && !v.texte && !v.ecoute, qvide = v.genre === "libre" ? "Titre" : v.genre === "ordre" ? "Consigne, par exemple : du plus ancien au plus récent" : "Écris ta question";
    return [media(v, muet), vide && v.media ? null : fiche(v,
      !v.ecoute && la(v, v.q) && h("p.question." + taille(v.q), c(v, "q", qvide), v.q),
      (v.texte || (v.edition && v.genre === "libre")) && h("p.sous", c(v, "texte", "Texte"), v.texte),
      v.ecoute && h("div.ecoute", null, h("p.question.g1", null, "Écoute…"), h("div.ondes", { "aria-hidden": "true" }, Array.from({ length: 24 }, (_, i) => h("i", { style: { "animation-delay": -((i * 37) % 17) / 10 + "s", "animation-duration": 0.7 + ((i * 13) % 7) / 10 + "s" } })))),
      v.panneau && panneau(v),
      v.panneau && !v.edition && h("div.manche", null, h("span", null, v.vol ? "Vol possible !" : v.main ? "La main à " + v.main : ""), h("strong.croix", { "aria-label": v.erreurs + " erreurs" }, "✕".repeat(v.erreurs)), h("b", null, v.total + " points")),
      v.cible != null && h("p.reponse", c(v, "reponse", "Poids"), v.cible),
      v.choix && h("ol.choix", null, v.choix.map((t, i) => h(v.marque === i ? "li.marque" : "li", null, h("b", v.edition ? { "data-bonne": i, title: "Bonne réponse" } : null, LETTRES[i]), h("span", c(v, "choix." + i, "Choix " + LETTRES[i]), t)))),
      v.elements && h("ol.choix", null, v.elements.map((e) => h("li", null, h("b", null, e.lettre), h("span", c(v, `elements.${e.bon}.t`, "Élément"), e.t)))))];
  },
  reponse(v, muet) {
    return [v.carte ? mappe(v) : media(v, muet), fiche(v,
      (v.edition ? v.genre !== "blind" : v.q) && h("p.question.rappel", c(v, "q", "Question"), v.q),
      (v.reponse || (v.edition && v.reponse != null)) && h("p.reponse." + taille(v.reponse), c(v, { carte: "lieu.nom", blind: "titre" }[v.genre] ?? "reponse", "Bonne réponse"), v.reponse),
      (v.artiste || (v.edition && v.genre === "blind")) && h("p.sous", c(v, "artiste", "Artiste"), v.artiste),
      v.panneau && panneau(v),
      v.props && h("ol.choix.props.verdict", { "data-n": v.props.length > 5 ? "" : null }, v.props.map((p) => h(p.vrai ? "li.bonne" : "li", null, h("b", null, p.lettre), h("span", null, p.t), h("em", null, p.vrai ? "la vraie" : p.auteur, p.votes.length ? h("small", null, "votes : " + p.votes.join(", ")) : null)))),
      v.choix && h("ol.choix", null, v.choix.map((t, i) => h(i === v.bonne ? "li.bonne" : "li.fausse", null, h("b", v.edition ? { "data-bonne": i, title: "Bonne réponse" } : null, LETTRES[i]), h("span", c(v, "choix." + i, "Choix " + LETTRES[i]), t)))),
      v.solution && h("ol.choix.suite", null, v.solution.map((e, i) => h("li", { style: { "animation-delay": 0.4 + i * 0.45 + "s" } }, h("b", null, e.lettre), h("span", c(v, `elements.${i}.t`, "Élément"), e.t), la(v, e.v) && h("em", c(v, `elements.${i}.v`, "Valeur"), e.v)))),
      v.lignes?.length ? h("ul.resultats", null, v.lignes.slice(0, 8).map((l) => h(l.points ? "li.gagne" : "li", { style: { "--j": l.couleur } }, h("span", null, l.nom), h("b", null, l.valeur), h("em", null, l.ecart ?? ""), h("strong", null, l.points ? "+" + l.points : "")))) : null,
      la(v, v.note) && h("p.note", c(v, "note", "Ajoute une anecdote"), v.note),
      v.gagnants?.length ? h("div.joueurs", null, v.gagnants.map((g) => pastille(g, "+" + g.points))) : null)];
  },
};
const tableau = (v, titre) => [fiche({ ...v, jeu: titre, numero: "" }, h("ul.scores", null, v.lignes.map((l) =>
  h("li", { style: { "--j": l.couleur } }, h("span", null, l.nom), h("div", null, batons(l.points)), h("b", null, String(l.points))))))];

/** Éléments posés librement sur la page : texte, image, sticker. Position en % de la page. */
const LIBRES = {
  texte: (l) => h("div.libre.texte", { style: { "font-size": l.taille + "cqh", color: `var(--${l.couleur ?? "e"})` } }, l.t),
  emoji: (l) => h("div.libre.emoji", { style: { "font-size": l.taille + "cqh" } }, l.t),
  image: (l) => h("div.libre.image", { style: { width: l.taille + "%" } }, h("img", { src: urlMedia(l.media), alt: "", draggable: false })),
};
export function poserLibre(l) {
  const e = LIBRES[l.genre]?.(l); if (!e) return null;
  e.dataset.libre = l.id; e.classList.toggle("pale", !!l.pale);
  e.style.left = l.x + "%"; e.style.top = l.y + "%"; e.style.rotate = (l.angle ?? 0) + "deg";
  return e;
}

/** Un écran TV dans `el`. `muet` : simple aperçu, sans son ni lecture automatique. */
export function creerTv(el, { muet = false, surAudio = () => {} } = {}) {
  let derniere = "", vue = null, minuteur;
  const libres = h("div.libres"), scene = h("div.scene"), chrono = h("div.chrono", { hidden: true }), effets = h("div.effets");
  el.classList.add("tv");
  mettre(el, effets, scene, libres, chrono);
  const son = (nom) => { if (!muet && vue?.sons !== false) jouer(nom); };
  const etatAudio = (e) => { el.classList.toggle("enlecture", e === "lecture"); surAudio(e); };
  function arreterChrono() { clearInterval(minuteur); chrono.hidden = true; }
  function confettis() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lot = Array.from({ length: 50 }, (_, i) => h("i", { style: { left: Math.random() * 100 + "%", background: ["#fdebd6", "#e8b04a", "#e2674f", "#a9c0cc", "#e8a48c"][i % 5], "--t": 1.2 + Math.random() * 0.7 + "cqh", "animation-delay": Math.random() * 0.9 + "s", "animation-duration": 2 + Math.random() * 2 + "s" } }));
    effets.append(...lot);
    setTimeout(() => lot.forEach((e) => e.remove()), 5200);
  }
  return {
    /** Oblige le prochain montrer() à tout redessiner. */
    oublier() { derniere = ""; },
    montrer(v) {
      const texte = JSON.stringify(v);
      if (texte === derniere) return;
      const meme = vue && vue.type === v.type && vue.cle === v.cle, avant = vue;
      derniere = texte; vue = v;
      for (const [k, x] of Object.entries(v.couleurs ?? {})) el.style.setProperty("--" + k, x);
      el.dataset.motif = v.motif ?? "uni";
      scene.dataset.disposition = v.media ? v.disposition ?? "gauche" : "";
      mettre(libres, (v.libres ?? []).map(poserLibre));
      el.dataset.type = v.type;
      el.dataset.genre = v.genre ?? "";
      scene.classList.toggle("anime", !meme);
      scene.classList.toggle("avecmedia", !!v.media || !!v.carte);
      const contenu = CONTENU[v.type](v, muet).filter(Boolean);
      // Une correction de texte ou un ajout de points ne doit pas relancer une vidéo ou un effet en cours.
      const ancien = scene.querySelector(".media"), nouveau = contenu[0]?.classList.contains("media") ? contenu[0] : null;
      if (meme && ancien && nouveau && ancien.className === nouveau.className && ancien.querySelector("img,video").src === nouveau.querySelector("img,video").src) contenu[0] = ancien;
      if (contenu[0] === ancien && ancien) { while (ancien.nextSibling) ancien.nextSibling.remove(); scene.append(...contenu.slice(1)); }
      else mettre(scene, contenu);
      if (meme) {
        if (v.erreurs > avant.erreurs) { son("buzzer"); const x = h("div.faute", { "aria-hidden": "true" }, "✕"); el.append(x); setTimeout(() => x.remove(), 1100); }
        else if (v.panneau && v.panneau.filter(Boolean).length > avant.panneau.filter(Boolean).length) son("ding");
        return;
      }
      arreterChrono();
      // Le morceau continue pendant la révélation, il s'arrête en changeant de question.
      if (!muet && !(v.cle && v.cle === avant?.cle)) couperExtrait(etatAudio);
      if (v.type === "reponse") { if (v.genre !== "blind") son("tada"); if (v.confettis) confettis(); }
      else if (v.type === "fin") { son("bravo"); if (v.confettis) confettis(); }
      else if (["intro", "question", "vote", "scores"].includes(v.type) && !v.ecoute) son("passage");
    },
    commande(c) {
      if (c?.t === "son") son(String(c.nom));
      if (c?.t === "confettis") confettis();
      if (c?.t === "chrono") {
        arreterChrono();
        const fin = Date.now() + Math.min(600, Math.max(1, Number(c.s) || 30)) * 1000;
        let avant;
        const battre = () => {
          const reste = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
          if (reste === avant) return;
          avant = reste;
          chrono.textContent = String(reste);
          chrono.classList.toggle("urgent", reste <= 5);
          if (reste === 0) { clearInterval(minuteur); son("buzzer"); setTimeout(() => { if (chrono.textContent === "0") chrono.hidden = true; }, 2500); }
          else if (reste <= 5) son("tic");
        };
        chrono.hidden = false; battre(); minuteur = setInterval(battre, 200);
      }
      if (c?.t === "stopchrono") arreterChrono();
      if (c?.t === "audio") extrait(() => lireAudio(String(c.id)), { debut: Math.max(0, Number(c.debut) || 0), duree: Math.min(600, Number(c.duree) || 20) }, etatAudio);
      if (c?.t === "stopaudio") couperExtrait(etatAudio);
      if (c?.t === "video") {
        const v = scene.querySelector("video");
        if (v) { if (c.debut) v.currentTime = 0; v.muted = !actif(); if (v.paused || c.debut) v.play().catch(() => {}); else v.pause(); }
      }
    },
  };
}
