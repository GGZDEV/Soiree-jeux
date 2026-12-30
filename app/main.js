import * as P from "./plateforme.js";
import { creerTv } from "./tv.js";
import { creerTelecommande } from "./telecommande.js";
import { creerListe } from "./admin.js";
import { creerEditeur } from "./studio.js";
import { vueTv, nouvellePartie, classement } from "./jeux.js";
import { activer, actif, jouer } from "./sons.js";

const $ = (id) => document.getElementById(id);
const etat = { soirees: [], charge: false, live: undefined };
const pages = { creation: $("liste"), soiree: $("editeur"), tv: $("tv"), telecommande: $("telecommande") };
const depuis = Date.now();
let audio = "", page = "", quitter = () => {}, partieId = null, partie = null, etapeVue;

const liste = creerListe($("liste"), etat), editeur = creerEditeur($("editeur"), etat), tele = creerTelecommande($("telecommande"), etat), tv = creerTv($("ecran"), { surAudio: (e) => { audio = e; annoncer(); } });

function annoncer() { P.presence(page === "tv" ? { role: "tv", depuis, son: actif(), audio } : { role: null }); }
function dessinerTv() {
  if (page !== "tv") return;
  if (etat.live !== partieId) {
    quitter(); partieId = etat.live; partie = null;
    quitter = partieId && P.services.db ? P.ecouterPartie(partieId, (p) => { partie = { ...nouvellePartie(), ...p }; dessinerTv(); }) : () => {};
  }
  const s = etat.soirees.find((x) => x.id === partieId);
  tv.montrer(vueTv(partie && s, partie));
  if (partie && s) tv.scores(partieId, classement(s, partie));
  if (partie?.etape !== etapeVue) { etapeVue = partie?.etape; const [id, face] = (etapeVue ?? "").split("/"); if (face === "q") P.precharger(s?.jeux.flatMap((j) => j.items).find((i) => i.id === id)?.mediaR); }
  $("activer").hidden = actif();
  const fini = !!s && partie?.etape === "fin" && partie.ecran !== "noir";
  if (!fini || $("recommencer").hidden) confirmer(false);
  $("recommencer").hidden = !fini;
}
/** Le bouton de fin sur la TV demande un second appui, et l'oublie après quelques secondes. */
let oubli;
function confirmer(oui) {
  const b = $("recommencer"); clearTimeout(oubli);
  b.classList.toggle("danger", oui); b.textContent = oui ? "Effacer les scores ? Appuie encore pour confirmer" : "Revenir au début";
  if (oui) oubli = setTimeout(confirmer, 6000, false);
}
function route() {
  const nom = location.hash.slice(1);
  const id = nom.startsWith("soiree-") ? nom.slice(7) : null;
  page = id ? "soiree" : ["tv", "telecommande"].includes(nom) ? nom : "creation";
  if (page === "soiree") { if (!editeur.ouvrir(id)) { if (etat.charge) location.hash = "creation"; else page = "creation"; } } else editeur.fermer();
  for (const [k, el] of Object.entries(pages)) el.hidden = k !== page;
  document.body.dataset.page = page;
  annoncer(); tout();
}
function tout() { liste.maj(); editeur.maj(); tele.maj(); dessinerTv(); }

const TEXTES = { erreur: "Enregistrement impossible pour l'instant.", plein: "L'espace de stockage est plein. Supprime une soirée.", refuse: "Cette soirée est trop grande pour être enregistrée. Coupe-la en deux.", lent: "Tes données tardent à arriver. Vérifie ta connexion.", coupe: "La synchronisation s'est arrêtée. Recharge la page.", absent: "Impossible d'accéder à tes soirées. Recharge la page." };
P.sur("etat", (e) => { $("alerte").hidden = !TEXTES[e]; $("texteAlerte").textContent = TEXTES[e] ?? ""; $("reessayer").hidden = !["erreur", "plein"].includes(e); editeur.etat(e); });
P.sur("soirees", (s) => {
  // Garde la version locale tant que son écriture n'est pas partie.
  etat.soirees = s.map((d) => (P.occupe("soirees/" + d.id) && etat.soirees.find((x) => x.id === d.id)) || d).concat(etat.soirees.filter((x) => P.occupe("soirees/" + x.id) && !s.some((d) => d.id === x.id)));
  const premiere = !etat.charge; etat.charge = true;
  if (premiere) route(); else tout();
});
P.sur("live", (id) => { etat.live = id; tout(); });
P.sur("tv", (t) => tele.surTv(t));
P.sur("cmd", (c) => { if (page === "tv") tv.commande(c); });
P.sur("pret", () => { annoncer(); editeur.services(); tout(); });
$("reessayer").onclick = P.reessayer;
$("recommencer").onclick = (ev) => {
  ev.stopPropagation(); // pas de plein écran ici
  if (!ev.currentTarget.classList.contains("danger")) return confirmer(true);
  P.terminer(partieId);
};
$("tv").onclick = async () => {
  if (page !== "tv") return;
  const premier = !actif();
  document.documentElement.requestFullscreen?.().catch(() => {});
  await activer().catch(() => {});
  $("activer").hidden = actif();
  if (premier) jouer("tada");
  annoncer();
};
addEventListener("hashchange", route);
route();
P.demarrer();
