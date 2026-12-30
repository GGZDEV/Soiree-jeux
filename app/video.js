// Le lecteur de « Devine la pub » : une vidéo YouTube ou un fichier, cachée par un rideau avant et après la coupure.
import { h } from "./dom.js";
import { urlMedia, youtubePossible } from "./plateforme.js";

let api;
const chargerApi = () => (api ??= new Promise((ok, ko) => {
  if (window.YT?.Player) return ok(window.YT);
  window.onYouTubeIframeAPIReady = () => ok(window.YT);
  const s = h("script", { src: "https://www.youtube.com/iframe_api" }); s.onerror = () => { api = null; ko(new Error("YouTube ne répond pas.")); }; document.head.append(s);
}));

/** Même mode d'emploi pour un fichier et pour YouTube. */
function lecteurFichier(media) {
  const v = h("video", { src: urlMedia(media), playsInline: true, preload: "auto" });
  return { el: v, pret: Promise.resolve(), jouer: () => v.play(), pause: () => v.pause(), aller: (t) => (v.currentTime = t), temps: () => v.currentTime, enPause: () => v.paused, fini: () => v.ended };
}
function lecteurYoutube(id, dire) {
  const place = h("div"), el = h("div.yt", null, place); let p;
  const pret = chargerApi().then((YT) => new Promise((ok, ko) => {
    p = new YT.Player(place, { videoId: id, host: "https://www.youtube-nocookie.com", playerVars: { controls: 0, rel: 0, playsinline: 1, iv_load_policy: 3, disablekb: 1, fs: 0, origin: location.origin },
      events: { onReady: () => ok(), onError: (e) => { dire([101, 150, 153].includes(e.data) ? "Cette vidéo refuse d'être lue hors de YouTube." : "Vidéo introuvable."); ko(new Error("vidéo")); } } });
  }));
  return { el, pret, jouer: () => p.playVideo(), pause: () => p.pauseVideo(), aller: (t) => p.seekTo(t, true), temps: () => p.getCurrentTime(), enPause: () => p.getPlayerState() !== 1, fini: () => p.getPlayerState() === 0 };
}

/** `pub` : { yt, media, debut, coupe }. Le rideau reste fermé tant que rien n'est lancé. */
export function creerPub(pub) {
  const texte = h("span", null, "Pub !"), rideau = h("div.rideau", null, texte), cadre = h("div.cadre", null);
  const el = h("figure.media.pub", null, cadre);
  const fermer = (t) => { texte.textContent = t; el.classList.remove("ouvert"); }, ouvrir = () => el.classList.add("ouvert");
  let lecteur = null, veille, fin = Infinity;
  if (pub.media) lecteur = lecteurFichier(pub.media); else if (pub.yt && youtubePossible) lecteur = lecteurYoutube(pub.yt, fermer);
  else if (pub.yt) texte.textContent = "Vidéo YouTube : indisponible ici";
  cadre.append(...(lecteur ? [lecteur.el] : []), rideau);
  lecteur?.pret.catch(() => {});
  function surveiller() {
    clearInterval(veille);
    veille = setInterval(() => {
      if (!el.isConnected) return arreter();
      if (lecteur.fini() || lecteur.temps() >= fin) { clearInterval(veille); lecteur.pause(); fermer(fin === Infinity ? "Fin de la pub" : "Quelle marque ?"); }
    }, 100);
  }
  function arreter() { clearInterval(veille); try { lecteur?.pause(); } catch { /* lecteur pas encore prêt */ } }
  async function lire(de, jusqua) {
    if (!lecteur) return;
    try { await lecteur.pret; if (!el.isConnected) return; fin = jusqua || Infinity; lecteur.aller(de); await lecteur.jouer(); ouvrir(); surveiller(); } catch (e) { if (e.name === "NotAllowedError") fermer("Clique sur l'écran, puis relance"); }
  }
  return {
    el,
    lancer: () => lire(pub.debut || 0, pub.coupe),
    reveler: () => lire(pub.coupe || pub.debut || 0, 0),
    pause() { if (!lecteur) return; if (lecteur.enPause()) { lecteur.jouer(); ouvrir(); surveiller(); } else arreter(); },
    arreter,
  };
}
