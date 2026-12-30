// La banque de questions : chargement, conversion en page jouable, soirée express et lecture d'une liste collée.
import * as J from "./jeux.js";
let donnees;
export const charger = () => (donnees ??= fetch("donnees/banque.json").then((r) => { if (!r.ok) throw new Error(); return r.json(); }).catch((e) => { donnees = undefined; throw e; }));

export const melanger = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** Réponse courte affichée dans la liste. */
export function reponseCourte(type, x) {
  if (type === "famille") return x.r.map(([t, p]) => `${t} ${p}`).join(", ");
  if (type === "quiz") return x.r[0];
  if (type === "proche") return J.ecrire(x.v, x.u);
  if (type === "ordre") return x.e.map(([t]) => t).join(", ");
  if (type === "fausse") return x.v;
  if (type === "carte") return x.l[0];
  if (type === "pub") return x.a ?? "";
  return x.artiste;
}
const distantes = typeof window !== "undefined" && !window.claude;
/** Image livrée avec le site, sinon prise sur Wikimedia là où l'hébergement le permet, sinon rien. */
const image = ([f, credit, distante]) => f ? { id: f, src: "images/" + f, genre: "image", credit } : distante && distantes ? { id: distante, src: "https://upload.wikimedia.org/wikipedia/commons/thumb/" + distante, genre: "image", credit } : null;
let photos;
/** Les images livrées avec la banque dont le nom contient tous les mots cherchés. */
export async function chercherPhotos(texte) {
  photos ??= fetch("donnees/images.json").then((r) => (r.ok ? r.json() : []), () => []);
  const simple = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), mots = simple(texte).split(/[^a-z0-9]+/).filter((m) => m.length > 2);
  if (!mots.length) return [];
  return (await photos).map(([titre, ...i]) => ({ titre, n: mots.filter((m) => simple(titre).includes(m)).length, media: image(i) })).filter((x) => x.n && x.media).sort((a, b) => b.n - a.n).slice(0, 12);
}
/** Transforme une entrée de la banque en { jeu modèle, item }. */
export function convertir(type, x) {
  const variante = type === "proche" ? x.t ?? "classique" : undefined, jeu = J.nouveauJeu(type, variante);
  let brut = { q: x.q, note: x.a };
  if (type === "famille") brut.reponses = x.r.map(([t, p]) => ({ t, p }));
  if (type === "quiz") { const choix = melanger(x.r); Object.assign(brut, { choix, bonne: choix.indexOf(x.r[0]) }); }
  if (type === "proche") { brut.reponse = x.v; if (variante === "calories") jeu.titre = "Combien de calories ?"; }
  if (type === "ordre") brut.elements = x.e.map(([t, v]) => ({ t, v }));
  if (type === "fausse") brut.reponse = x.v;
  if (type === "carte") brut.lieu = { nom: x.l[0], lat: x.l[1], lng: x.l[2] };
  if (type === "blind") brut = x;
  if (type === "pub") brut = { reponse: x.titre, lien: "https://youtu.be/" + x.yt, debut: x.d, coupe: x.x, note: x.a };
  const item = { ...J.nouvelElement(type, brut), bq: x.id };
  if (type === "pub") item.averifier = true;
  if (x.i) item[type === "carte" ? "media" : "mediaR"] = image(x.i);
  return { jeu: { ...jeu, items: [] }, item };
}
export const memeJeu = (a, b) => a.type === b.type && (a.variante ?? "") === (b.variante ?? "");
/** Ajoute une page au jeu du même type, ou crée ce jeu à la fin. */
export function ranger(soiree, modele, item) {
  let jeu = soiree.jeux.find((j) => memeJeu(j, modele));
  if (!jeu) soiree.jeux.push((jeu = { ...modele, id: J.uid(), items: [] }));
  jeu.items.push(item); return jeu;
}
export const minutes = (soiree) => Math.round(soiree.jeux.reduce((n, j) => n + 1 + j.items.length * ({ quiz: 1, proche: 2, ordre: 3, famille: 5, carte: 2, fausse: 5, blind: 1.5, pub: 1.5 }[j.type] ?? 0.5), 0));
/** Questions déjà placées dans les autres soirées. */
export const dejaVues = (soirees, sauf) => new Set(soirees.filter((s) => s.id !== sauf).flatMap((s) => s.jeux.flatMap((j) => j.items.map((i) => i.bq).filter(Boolean))));

const RECETTES = { 30: { quiz: 6, proche: 3, ordre: 1, famille: 2 }, 60: { quiz: 8, proche: 4, ordre: 2, carte: 4, famille: 3, fausse: 2 }, 90: { quiz: 10, proche: 5, ordre: 3, carte: 5, famille: 5, fausse: 3 } };
export async function express(duree, vues) {
  const b = await charger(), s = J.nouvelleSoiree("Soirée du " + new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long" }));
  for (const [type, n] of Object.entries(RECETTES[duree])) for (const x of tirer(type === "quiz" ? b.quiz.filter((x) => x.n === 1) : type === "proche" ? b.proche.filter((x) => x.t !== "poids") : b[type], n, vues)) { const { jeu, item } = convertir(type, x); ranger(s, jeu, item); }
  return s;
}
/** Tire au hasard, les questions jamais utilisées d'abord. */
export function tirer(liste, n, vues) { const m = melanger(liste); return [...m.filter((x) => !vues.has(x.id)), ...m.filter((x) => vues.has(x.id))].slice(0, n); }

/** Lit une liste copiée d'un site ou d'un tableur. Renvoie des éléments bruts pour nouvelElement(). */
export function lireListe(type, texte) {
  const l = texte.replace(/\r/g, "").split("\n").map((x) => x.replace(/^[\s•\-–*]+/, "").replace(/\s+/g, " ").trim());
  if (type === "famille") {
    const sorties = []; let en = null;
    const note = /^(?:\d{1,2}\s*[.)°-]\s*)?(.+?)\s*[:=(|–—-]*\s*(\d{1,3})\s*(?:points?|pts?|%|votes?|réponses?)?\s*\)?$/i;
    for (const x of l) {
      if (!x) { if (en?.reponses.length) en = null; continue; }
      const m = x.match(note), titre = /\?$/.test(x) || /^(?:\d+\s*[.)]\s*)?(cite[zr]?|nomme[zr]?|donne[zr]?|quel|que |qu'|où|comment|pourquoi)/i.test(x);
      if (!en || (titre && !m) || (/\?$/.test(x) && en.reponses.length)) { en = { q: x.replace(/^\d+\s*[.)]\s*/, "").replace(/\s*[:.]$/, ""), reponses: [] }; sorties.push(en); }
      else en.reponses.push(m ? { t: m[1], p: +m[2] } : { t: x.replace(/^\d{1,2}\s*[.)°-]\s*/, ""), p: null });
    }
    for (const s of sorties) { s.reponses = s.reponses.slice(0, 8); if (s.reponses.every((r) => r.p == null)) s.reponses.forEach((r, i) => (r.p = [36, 24, 16, 10, 6, 4, 2, 2][i])); }
    return sorties.filter((s) => s.reponses.length >= 3);
  }
  return l.filter(Boolean).flatMap((x) => {
    x = x.replace(/^\d+\s*[.)]\s+/, "");
    const m = x.match(/^(.+?\?)\s*[:;|=–—-]*\s*(.+)$/) ?? x.match(/^(.+?)\s*(?:[;|=\t]|\s[–—-]\s)\s*(.+)$/); if (!m) return [];
    const [, q, r] = m, parts = r.split(/\s*[;|]\s*/).filter(Boolean);
    if (type === "proche") return J.nombre(r.replace(/[^\d.,\s-]/g, "")) == null ? [] : [{ q, reponse: r.replace(/[^\d.,\s-]/g, "").trim() }];
    if (type === "quiz") return [parts.length > 1 ? { mode: "qcm", q, choix: parts.slice(0, 4), bonne: 0 } : { mode: "libre", q, reponse: r }];
    if (type === "ordre") return parts.length >= 3 ? [{ q, elements: parts.slice(0, 6).map((t) => ({ t, v: "" })) }] : [];
    if (type === "blind") return [{ titre: q, artiste: r }];
    if (type === "pub") return J.idYoutube(r) ? [{ reponse: q, lien: r }] : J.idYoutube(q) ? [{ reponse: r, lien: q }] : [];
    return type === "fausse" ? [{ q, reponse: r }] : [];
  });
}
