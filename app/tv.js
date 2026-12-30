import { h, mettre } from "./dom.js";
import { urlMedia } from "./plateforme.js";
import { jouer, actif } from "./sons.js";
import { LETTRES } from "./jeux.js";
import { dessin, suspension, buffet } from "./decor.js";
const PAGE = "https://claude.ai/artifact/FdrBD5DgJ1Et9x5vXjzBPD";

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
  if (vue.media.genre === "video") {
    const v = h("video", { src, playsInline: true, muted: muet || !actif(), autoplay: !muet, preload: "metadata" });
    return h("figure.media", null, v);
  }
  const img = h("img", { src, alt: "" });
  const figure = h("figure.media." + vue.effet, null, img);
  if (vue.effet === "cases") {
    const ordre = Array.from({ length: 24 }, (_, i) => i).sort(() => Math.random() - 0.5);
    figure.append(h("div.grille", null, ordre.map((n) => h("i", { style: { "animation-delay": 1 + n * 0.85 + "s" } }))));
  }
  return figure;
}

const CONTENU = {
  attente: () => [h("div.cote", null, h("h1", null, "Soirée jeux"), h("p.sous", null, "Scanne le code avec ton téléphone et choisis ta soirée.")), codeQr()],
  accueil: (v) => [h("div.cote", null, h("h1." + taille(v.titre), null, v.titre), h("div.joueurs", null, v.joueurs.map((j) => pastille(j)))), codeQr()],
  intro: (v) => [h("div.centre", null, h("h1.g1", null, v.titre), h("p.sous", null, v.regle))],
  noir: () => [],
  scores: (v) => tableau(v, "Les scores"),
  fin: (v) => tableau(v, "Classement final"),
  question(v, muet) {
    const m = media(v, muet);
    return [m, h("div.centre", null,
      v.q && h("p.question." + taille(v.q), null, v.q),
      v.texte && h("p.sous", null, v.texte),
      v.cible && h("p.reponse", null, v.cible),
      v.choix && h("ol.choix", null, v.choix.map((c, i) => h("li", null, h("b", null, LETTRES[i]), h("span", null, c)))),
      v.elements && h("ol.choix", null, v.elements.map((e) => h("li", null, h("b", null, e.lettre), h("span", null, e.t)))))];
  },
  reponse(v, muet) {
    return [media(v, muet), h("div.centre", null,
      v.q && h("p.question.rappel", null, v.q),
      v.reponse && h("p.reponse." + taille(v.reponse), null, v.reponse),
      v.choix && h("ol.choix", null, v.choix.map((c, i) => h(i === v.bonne ? "li.bonne" : "li.fausse", null, h("b", null, LETTRES[i]), h("span", null, c)))),
      v.solution && h("ol.choix.suite", null, v.solution.map((e, i) => h("li", { style: { "animation-delay": i * 0.45 + "s" } }, h("b", null, e.lettre), h("span", null, e.t), e.v && h("em", null, e.v)))),
      v.lignes?.length ? h("ul.resultats", null, v.lignes.slice(0, 8).map((l) => h(l.points ? "li.gagne" : "li", { style: { "--j": l.couleur } }, h("span", null, l.nom), h("b", null, l.valeur), h("em", null, l.ecart), h("strong", null, l.points ? "+" + l.points : "")))) : null,
      v.note && h("p.note", null, v.note),
      v.gagnants?.length ? h("div.joueurs", null, v.gagnants.map((g) => pastille(g, "+" + g.points))) : null)];
  },
};
function tableau(v, titre) {
  const max = Math.max(1, ...v.lignes.map((l) => l.points));
  return [h("div.centre.large", null, h("h1.g2", null, titre), h("ul.scores", null, v.lignes.map((l) =>
    h(l.rang === 1 && l.points > 0 ? "li.premier" : "li", { style: { "--j": l.couleur, "--l": 8 + Math.max(0, l.points / max) * 92 + "%" } }, h("span", null, l.nom), h("div.piste", null, h("i")), h("b", null, String(l.points))))))];
}

/** Un écran TV dans `el`. `muet` : simple aperçu, sans son ni lecture automatique. */
export function creerTv(el, { muet = false } = {}) {
  let derniere = "", vue = null, minuteur;
  const scene = h("div.scene"), chrono = h("div.chrono", { hidden: true }), effets = h("div.effets");
  el.classList.add("tv");
  mettre(el, h("div.papier"), h("div.lumiere"), dessin("lampe", suspension), dessin("buffet", buffet), effets, scene, chrono);
  const son = (nom) => { if (!muet && vue?.sons !== false) jouer(nom); };
  function arreterChrono() { clearInterval(minuteur); chrono.hidden = true; }
  function confettis() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lot = Array.from({ length: 46 }, (_, i) => h("i", { style: { left: Math.random() * 100 + "%", background: ["#f3cf7a", "#e8a598", "#fff1dc", "#b5483a", "#9fb89a"][i % 5], "--t": 1.6 + Math.random() * 2.6 + "cqh", "animation-delay": Math.random() * 0.9 + "s", "animation-duration": 2 + Math.random() * 2 + "s" } }));
    effets.append(...lot);
    setTimeout(() => lot.forEach((e) => e.remove()), 5200);
  }
  return {
    montrer(v) {
      const texte = JSON.stringify(v);
      if (texte === derniere) return;
      const meme = vue && vue.type === v.type && vue.cle === v.cle;
      derniere = texte; vue = v;
      el.dataset.ambiance = v.ambiance ?? "plateau";
      el.dataset.type = v.type;
      scene.classList.toggle("anime", !meme);
      scene.classList.toggle("avecmedia", !!v.media);
      const contenu = CONTENU[v.type](v, muet).filter(Boolean);
      // Une correction de texte ou un ajout de points ne doit pas relancer une vidéo ou un effet en cours.
      const ancien = scene.querySelector(".media"), nouveau = contenu[0]?.classList.contains("media") ? contenu[0] : null;
      if (meme && ancien && nouveau && ancien.className === nouveau.className && ancien.firstChild.src === nouveau.firstChild.src) contenu[0] = ancien;
      if (contenu[0] === ancien && ancien) { while (ancien.nextSibling) ancien.nextSibling.remove(); scene.append(...contenu.slice(1)); }
      else mettre(scene, contenu);
      if (meme) return;
      arreterChrono();
      if (v.type === "reponse") { son("tada"); if (v.confettis) confettis(); }
      else if (v.type === "fin") { son("bravo"); if (v.confettis) confettis(); }
      else if (["intro", "question", "scores"].includes(v.type)) son("passage");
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
      if (c?.t === "video") {
        const v = scene.querySelector("video");
        if (v) { if (c.debut) v.currentTime = 0; v.muted = !actif(); if (v.paused || c.debut) v.play().catch(() => {}); else v.pause(); }
      }
    },
  };
}
