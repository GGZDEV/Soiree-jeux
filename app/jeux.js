// Modèle et règles : aucune dépendance au navigateur, réutilisable tel quel côté serveur.
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
export const uid = () => Math.random().toString(36).slice(2, 10);
const COULEURS = ["#d13a2c", "#3569b0", "#2f7d4f", "#d9a300", "#7b4fa0", "#d8652b", "#1c8c94", "#c2528b"];

export const TYPES = {
  proche: { nom: "Au plus proche", aide: "Chacun donne un nombre, le plus proche marque." },
  quiz: { nom: "Culture générale", aide: "Questions à choix multiples ou libres." },
  ordre: { nom: "Le bon ordre", aide: "Classer 4 à 6 éléments sur papier." },
  famille: { nom: "Une famille en or", aide: "Deux équipes, les réponses du panel cachées. Une erreur passe la main, trois éliminent." },
  carte: { nom: "Retrouve où c'est", aide: "Une photo, chacun place le lieu sur la carte." },
  fausse: { nom: "La fausse réponse", aide: "Inventer une réponse et piéger les autres." },
  blind: { nom: "Blind test", aide: "Des extraits musicaux, titre et artiste à trouver." },
  pub: { nom: "Devine la pub", aide: "Une pub coupée juste avant la marque." },
  libre: { nom: "Écran libre", aide: "Un titre, un texte, une image ou une vidéo, comme une diapo." },
};
export const VARIANTES = {
  classique: { nom: "Classique", unite: "", regle: "Annonce un nombre. Le plus proche marque !" },
  calories: { nom: "Calories", unite: "kcal", regle: "Devine les calories. Le plus proche marque !" },
  poids: { nom: "Poids à rapporter", unite: "kg", regle: "Rapporte un objet du bon poids. Le plus proche marque !" },
};
export const EFFETS = { aucun: "Aucun", flou: "Floue, puis nette", zoom: "Très zoomée, puis entière", cases: "Cachée par des cases" };
const REGLES = {
  quiz: "Écoute bien la question…", ordre: "Remets tout dans le bon ordre !", famille: "Trouve les réponses les plus données par le panel. Une erreur passe la main, trois erreurs éliminent de la manche.",
  carte: "Regarde la photo et dis où c'est. Plus tu es près, plus tu marques.", fausse: "Une seule réponse est vraie. Trouve-la parmi les fausses.", blind: "Écoute, et trouve le titre et l'artiste.", pub: "Regarde bien la pub. Elle s'arrête juste avant la marque !",
};

export const nouveauJoueur = (nom, i) => ({ id: uid(), nom, couleur: COULEURS[i % COULEURS.length] });

export function nouvelElement(type, brut = {}) {
  const texte = (v) => (v == null ? "" : String(v));
  const base = { id: uid(), q: texte(brut.q), media: null, mediaR: null, effet: "aucun", note: texte(brut.note) };
  if (type === "proche") base.reponse = nombre(brut.reponse);
  if (type === "quiz") {
    const choix = Array.isArray(brut.choix) ? brut.choix.slice(0, 4).map(texte) : ["", "", "", ""];
    base.mode = brut.mode === "libre" ? "libre" : "qcm";
    base.choix = choix.length >= 2 ? choix : ["", "", "", ""];
    base.bonne = Math.min(base.choix.length - 1, Math.max(0, Number(brut.bonne) || 0));
    base.reponse = texte(brut.reponse);
  }
  if (type === "ordre") {
    const liste = Array.isArray(brut.elements) ? brut.elements.slice(0, 6) : [{}, {}, {}, {}];
    base.elements = liste.map((e) => ({ t: texte(e?.t), v: texte(e?.v) }));
  }
  if (type === "famille") base.reponses = (Array.isArray(brut.reponses) ? brut.reponses.slice(0, 8) : [{}, {}, {}, {}, {}]).map((r) => ({ t: texte(r?.t), p: nombre(r?.p) }));
  if (type === "carte") {
    const lat = nombre(brut.lieu?.lat), lng = nombre(brut.lieu?.lng);
    base.lieu = { nom: texte(brut.lieu?.nom), ...(lat != null && lng != null && Math.abs(lat) <= 85 && Math.abs(lng) <= 180 ? { lat, lng } : { lat: null, lng: null }) };
  }
  if (type === "fausse") base.reponse = texte(brut.reponse);
  if (type === "blind") Object.assign(base, { titre: texte(brut.titre), artiste: texte(brut.artiste), audio: null, lien: "", debut: 0, duree: 20 });
  if (type === "pub") Object.assign(base, { reponse: texte(brut.reponse), lien: texte(brut.lien), debut: nombre(brut.debut) ?? 0, coupe: nombre(brut.coupe) });
  if (type === "libre") base.texte = texte(brut.texte);
  return base;
}

export function nouveauJeu(type, variante = "classique") {
  const jeu = { id: uid(), type, titre: type === "proche" && variante !== "classique" ? VARIANTES[variante].nom : TYPES[type].nom, points: 1, bonus: 1, chrono: 0, items: [nouvelElement(type)] };
  if (type === "proche") Object.assign(jeu, { variante, unite: VARIANTES[variante].unite });
  if (type === "ordre") jeu.bonus = 2;
  if (type === "famille") jeu.points = 3;
  if (type === "carte") Object.assign(jeu, { d3: 100, d2: 500, d1: 1500 });
  if (type === "fausse") jeu.points = 2;
  return jeu;
}

export const nouvelleSoiree = (titre = "Nouvelle soirée") => ({ id: uid(), titre, sons: true, confettis: false, joueurs: [], jeux: [], creee: Date.now(), maj: Date.now() });

export function dupliquer(soiree) {
  const copie = structuredClone(soiree);
  Object.assign(copie, { id: uid(), titre: soiree.titre + " (copie)", creee: Date.now() });
  copie.joueurs.forEach((j) => (j.id = uid()));
  copie.jeux.forEach((j) => { j.id = uid(); j.items.forEach((i) => (i.id = uid())); });
  return copie;
}

export function nombre(v) {
  if (v === "" || v == null) return null;
  const n = Number(String(v).replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
/** Espace insécable avant ? ! : ; pour ne jamais les laisser seuls à la ligne. */
export const typo = (t) => String(t ?? "").replace(/-t-(?=(?:il|elle|on)s?\b)/g, "\u2011t\u2011").replace(/ +([?!:;»])/g, "\u00a0$1").replace(/« +/g, "«\u00a0");
export const ecrire = (n, unite = "") => n == null ? "?" : n.toLocaleString("fr-FR", { maximumFractionDigits: 3, useGrouping: Math.abs(n) >= 1e4 }) + (unite ? "\u00a0" + unite : "");
export const LETTRES = "ABCDEF";

/** Identifiant d'une vidéo dans un lien YouTube, sinon null. */
export function idYoutube(lien) {
  const m = String(lien ?? "").trim().match(/^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/);
  return m ? m[1] : null;
}
/** Mélange stable : le même élément donne toujours le même ordre sur tous les écrans. */
export function melange(item) {
  let graine = [...item.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const hasard = () => ((graine = (graine * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const rang = item.elements.map((_, i) => i);
  for (let i = rang.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [rang[i], rang[j]] = [rang[j], rang[i]];
  }
  if (rang.length > 1 && rang.every((v, i) => v === i)) rang.push(rang.shift());
  return rang; // rang[position affichée] = position correcte
}
/** Lettres dans le bon ordre, par exemple « C A D B ». */
export const solutionOrdre = (item) => {
  const rang = melange(item);
  return item.elements.map((_, bon) => LETTRES[rang.indexOf(bon)]);
};

export function reponseTexte(jeu, item) {
  if (jeu.type === "proche") return ecrire(item.reponse, jeu.unite);
  if (jeu.type === "quiz") return item.mode === "libre" ? item.reponse : `${LETTRES[item.bonne]}. ${item.choix[item.bonne] ?? ""}`;
  if (jeu.type === "ordre") return solutionOrdre(item).join(" ");
  if (jeu.type === "carte") return item.lieu.nom;
  if (jeu.type === "fausse" || jeu.type === "pub") return item.reponse;
  if (jeu.type === "blind") return [item.titre, item.artiste].filter(Boolean).join(", ");
  return "";
}

/** Ce qui manque pour que la question soit jouable. */
export function manque(jeu, item) {
  if (jeu.type === "libre") return !item.q && !item.texte && !item.media ? "Écran vide" : "";
  if (jeu.type === "blind") return !item.titre.trim() ? "Titre à indiquer" : !item.audio && !item.lien.trim() ? "Musique à ajouter" : "";
  if (jeu.type === "pub") return !item.reponse.trim() ? "Marque à indiquer" : !item.media && !idYoutube(item.lien) ? "Vidéo à ajouter" : !item.coupe ? "Coupure à régler" : "";
  if (jeu.type === "carte") return item.lieu.lat == null ? "Lieu à placer" : "";
  if (!item.q.trim() && !(jeu.variante === "poids")) return "Question à écrire";
  if (jeu.type === "famille" && item.reponses.some((r) => !r.t.trim() || r.p == null)) return "Réponses à compléter";
  if (jeu.type === "fausse" && !item.reponse.trim()) return "Réponse à indiquer";
  if (jeu.type === "proche" && item.reponse == null) return jeu.variante === "poids" ? "Poids à indiquer" : "Réponse à indiquer";
  if (jeu.type === "quiz" && item.mode === "libre" && !item.reponse.trim()) return "Réponse à indiquer";
  if (jeu.type === "quiz" && item.mode === "qcm" && item.choix.some((c) => !c.trim())) return "Choix à compléter";
  if (jeu.type === "ordre" && item.elements.some((e) => !e.t.trim())) return "Éléments à compléter";
  return "";
}

export const MOTS = { famille: "Manche", carte: "Photo", blind: "Morceau", pub: "Pub", libre: "Écran" };

// --- Lieux ---
export function distance(a, b) {
  const r = Math.PI / 180, s = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
export const ecrireKm = (km) => (km < 1 ? "moins de 1" : ecrire(km < 10 ? Math.round(km * 10) / 10 : Math.round(km))) + "\u00a0km";

// --- La fausse réponse ---
/** Auteurs des trois fausses réponses écrites par le maître du jeu : elles ne rapportent de points à personne. */
export const MAITRE = ["maitre1", "maitre2", "maitre3"];
/** Les propositions dans un ordre mélangé stable. `cle` vaut « vrai » ou l'identifiant de l'auteur. */
export function propositions(item, s = {}) {
  const liste = [{ cle: "vrai", t: item.reponse }, ...Object.entries(s.faux ?? {}).filter(([, t]) => t.trim()).map(([cle, t]) => ({ cle, t: t.trim() }))];
  const poids = (c) => [...(item.id + c)].reduce((n, x) => Math.imul(n ^ x.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return liste.sort((a, b) => poids(a.cle) - poids(b.cle) || (a.cle < b.cle ? -1 : 1)).map((p, i) => ({ ...p, lettre: String.fromCharCode(65 + i) }));
}

// --- Déroulé ---
export function etapes(soiree) {
  const liste = [{ cle: "accueil", type: "accueil", nom: "Accueil" }];
  for (const jeu of soiree.jeux) {
    if (jeu.type !== "libre") liste.push({ cle: jeu.id, type: "intro", jeu, nom: jeu.titre });
    jeu.items.forEach((item, n) => {
      const base = { jeu, item, n };
      const nom = jeu.type === "libre" ? item.q || jeu.titre : `${MOTS[jeu.type] ?? "Question"} ${n + 1}`;
      liste.push({ ...base, cle: item.id + "/q", type: "question", nom });
      if (jeu.type === "fausse") liste.push({ ...base, cle: item.id + "/v", type: "vote", nom: `Vote ${n + 1}` });
      if (jeu.type !== "libre") liste.push({ ...base, cle: item.id + "/r", type: "reponse", nom: `Réponse ${n + 1}` });
    });
    if (jeu.type !== "libre") liste.push({ cle: jeu.id + "/s", type: "scores", jeu, nom: "Scores" });
  }
  liste.push({ cle: "fin", type: "fin", nom: "Classement final" });
  return liste;
}
export const nouvellePartie = () => ({ etape: "accueil", saisies: {}, ajust: {}, reveles: [], ecran: "", camps: {} });
export const position = (liste, partie) => Math.max(0, liste.findIndex((e) => e.cle === partie.etape));

// --- Points ---
export function pointsItem(jeu, item, saisies = {}) {
  const pts = {};
  const pointsJeu = Number(jeu.points) || 0, bonus = Number(jeu.bonus) || 0;
  if (jeu.type === "proche" && item.reponse != null) {
    const ecarts = Object.entries(saisies).filter(([, v]) => typeof v === "number").map(([id, v]) => [id, ecart(v, item.reponse)]);
    const mini = Math.min(...ecarts.map(([, e]) => e));
    for (const [id, e] of ecarts) if (e === mini) pts[id] = pointsJeu + (e === 0 ? bonus : 0);
  }
  if (jeu.type === "quiz" || jeu.type === "pub") for (const [id, v] of Object.entries(saisies)) if (v === true) pts[id] = pointsJeu;
  if (jeu.type === "ordre") for (const [id, v] of Object.entries(saisies)) if (typeof v === "number" && v > 0) pts[id] = v * pointsJeu + (v === item.elements.length ? bonus : 0);
  // `bareme` et `total` ne viennent que des parties jouées avant le cumul par équipe : leurs scores ne doivent pas bouger.
  if (jeu.type === "famille") for (const id of saisies.gagnants ?? []) pts[id] = jeu.bareme === "panel" && saisies.total != null ? Number(saisies.total) || 0 : pointsJeu;
  if (jeu.type === "carte" && item.lieu.lat != null) {
    const kms = Object.entries(saisies).filter(([, p]) => p?.lat != null).map(([id, p]) => [id, distance(p, item.lieu)]);
    const mini = Math.min(...kms.map(([, k]) => k));
    for (const [id, k] of kms) { const n = (k <= jeu.d3 ? 3 : k <= jeu.d2 ? 2 : k <= jeu.d1 ? 1 : 0) * pointsJeu + (k === mini ? bonus : 0); if (n) pts[id] = n; }
  }
  if (jeu.type === "fausse") {
    const props = propositions(item, saisies).map((p) => p.cle);
    for (const [id, cle] of Object.entries(saisies.votes ?? {})) {
      if (!props.includes(cle) || cle === id || MAITRE.includes(cle)) continue;
      const qui = cle === "vrai" ? id : cle;
      pts[qui] = (pts[qui] ?? 0) + (cle === "vrai" ? pointsJeu : bonus);
    }
  }
  if (jeu.type === "blind") for (const [id, v] of Object.entries(saisies)) { const n = (v?.t ? pointsJeu : 0) + (v?.a ? bonus : 0); if (n) pts[id] = n; }
  return pts;
}
const ecart = (a, b) => Math.round(Math.abs(a - b) * 1e6) / 1e6; // 2,3 - 2,1 ne doit pas donner 0,19999

export function classement(soiree, partie) {
  const total = Object.fromEntries(soiree.joueurs.map((j) => [j.id, Number(partie.ajust[j.id]) || 0]));
  for (const jeu of soiree.jeux) for (const item of jeu.items) {
    if (!partie.reveles.includes(item.id)) continue;
    for (const [id, p] of Object.entries(pointsItem(jeu, item, partie.saisies[item.id]))) if (id in total) total[id] += p;
  }
  const lignes = soiree.joueurs.map((j) => ({ id: j.id, nom: j.nom, couleur: j.couleur, points: total[j.id] })).sort((a, b) => b.points - a.points);
  lignes.forEach((l) => (l.rang = 1 + lignes.filter((x) => x.points > l.points).length));
  return lignes;
}

/** Ce que chacun a gagné entre deux classements. Un point retiré ne s'annonce pas. */
export function gains(avant, apres) {
  const connus = Object.fromEntries(avant.map((l) => [l.id, l.points]));
  return apres.map((l) => ({ nom: l.nom, couleur: l.couleur, points: l.points - (connus[l.id] ?? 0) })).filter((g) => g.points > 0);
}

// --- Vue de la TV ---
/** Seule source de ce que la TV reçoit : la réponse n'y figure qu'à l'étape « reponse ». */
export function vueTv(soiree, partie) {
  if (!soiree) return { type: "attente" };
  const commun = { sons: soiree.sons, confettis: soiree.confettis };
  if (partie.ecran === "noir") return { ...commun, type: "noir" };
  if (partie.ecran === "scores") return { ...commun, type: "scores", lignes: classement(soiree, partie) };
  const liste = etapes(soiree), e = liste[position(liste, partie)];
  return vueEtape(soiree, partie, e, commun);
}
export function vueEtape(soiree, partie, e, commun = { sons: soiree.sons, confettis: soiree.confettis }) {
  return vueBase(soiree, partie, e, commun);
}
/** La même page, avec tout ce qui se modifie directement dessus dans l'éditeur. */
export function vueEdition(soiree, e) {
  const vue = { ...vueEtape(soiree, nouvellePartie(), e), edition: true }, { jeu, item } = e, reponse = e.type === "reponse";
  if (!item) return vue;
  vue.q = jeu.type === "blind" ? "" : item.q;
  if (jeu.type === "quiz" && item.mode === "qcm") vue.marque = item.bonne;
  if (jeu.type === "famille") vue.panneau = item.reponses.map((r) => ({ t: r.t, p: r.p, tard: true }));
  if (jeu.type === "ordre" && !reponse) vue.elements = melange(item).map((bon, i) => ({ lettre: LETTRES[i], t: item.elements[bon].t, bon }));
  if (jeu.type === "fausse" && reponse) { vue.props = null; vue.reponse = item.reponse; }
  if (jeu.type === "proche" && reponse) vue.reponse = item.reponse == null ? "" : ecrire(item.reponse, jeu.unite);
  if (jeu.type === "proche" && jeu.variante === "poids") vue.cible = item.reponse == null ? "" : ecrire(item.reponse, jeu.unite);
  return vue;
}
function vueBase(soiree, partie, e, commun) {
  if (e.type === "accueil") return { ...commun, type: "accueil", titre: soiree.titre, joueurs: soiree.joueurs.map(({ nom, couleur }) => ({ nom, couleur })) };
  if (e.type === "scores" || e.type === "fin") return { ...commun, type: e.type, lignes: classement(soiree, partie) };
  const { jeu, item } = e;
  if (e.type === "intro") {
    const regle = jeu.type === "proche" ? VARIANTES[jeu.variante].regle : REGLES[jeu.type];
    return { ...commun, type: "intro", genre: jeu.type, titre: typo(jeu.titre), regle: typo(regle) };
  }
  const vue = { ...commun, cle: item.id, jeu: jeu.type === "libre" ? "" : jeu.titre, type: e.type, genre: jeu.type, media: item.media, effet: item.effet, numero: `${e.n + 1} / ${jeu.items.length}`, q: typo(item.q) };
  if (jeu.type === "libre") return { ...vue, numero: "", texte: item.texte };
  const reponse = e.type === "reponse";
  if (reponse) Object.assign(vue, { effet: "aucun", note: typo(item.note), media: item.mediaR ?? (item.media?.genre === "video" ? null : item.media) });
  const pts = reponse ? pointsItem(jeu, item, partie.saisies[item.id]) : {};
  const saisies = partie.saisies[item.id] ?? {};
  const gagnants = soiree.joueurs.filter((j) => pts[j.id] > 0).map((j) => ({ nom: j.nom, couleur: j.couleur, points: pts[j.id] }));

  if (jeu.type === "proche") {
    if (jeu.variante === "poids") { vue.q ||= "Rapporte un objet qui pèse…"; vue.cible = ecrire(item.reponse, jeu.unite); }
    if (reponse) {
      vue.reponse = ecrire(item.reponse, jeu.unite); vue.compte = item.reponse == null ? null : { n: item.reponse, unite: jeu.unite };
      vue.lignes = soiree.joueurs.filter((j) => typeof saisies[j.id] === "number" && item.reponse != null)
        .map((j) => ({ nom: j.nom, couleur: j.couleur, valeur: ecrire(saisies[j.id], jeu.unite), ecart: ecart(saisies[j.id], item.reponse), points: pts[j.id] ?? 0 }))
        .sort((a, b) => a.ecart - b.ecart).map((l) => ({ ...l, ecart: l.ecart === 0 ? "exact !" : "à " + ecrire(l.ecart, jeu.unite) }));
    }
  }
  if (jeu.type === "quiz") {
    if (item.mode === "qcm") vue.choix = item.choix;
    if (reponse) { if (item.mode === "qcm") vue.bonne = item.bonne; else vue.reponse = item.reponse; vue.gagnants = gagnants; }
  }
  if (jeu.type === "famille") {
    const ouvertes = saisies.ouvertes ?? [];
    vue.panneau = item.reponses.map((r, i) => reponse || ouvertes.includes(i) ? { t: r.t, p: r.p, tard: reponse && !ouvertes.includes(i) } : null);
    const m = manche(item, saisies);
    vue.equipes = CAMPS.map((k) => ({ nom: nomCamp(soiree, partie, jeu, k), ...m[k], main: !reponse && !m.finie && m.main === k }));
    if (reponse) vue.gagnants = gagnants;
  }
  if (jeu.type === "carte") {
    vue.q ||= "Où est-ce ?";
    if (reponse) {
      vue.media = item.mediaR; vue.reponse = item.lieu.nom;
      const places = soiree.joueurs.filter((j) => saisies[j.id]?.lat != null && item.lieu.lat != null).map((j) => ({ nom: j.nom, couleur: j.couleur, ...saisies[j.id], km: distance(saisies[j.id], item.lieu), points: pts[j.id] ?? 0 })).sort((a, b) => a.km - b.km);
      vue.carte = item.lieu.lat == null ? null : { lat: item.lieu.lat, lng: item.lieu.lng, places: places.map(({ nom, couleur, lat, lng }) => ({ nom, couleur, lat, lng })) };
      vue.lignes = places.map(({ nom, couleur, km, points }) => ({ nom, couleur, valeur: ecrireKm(km), ecart: "", points }));
    }
  }
  if (jeu.type === "fausse" && e.type !== "question") {
    const votes = Object.entries(saisies.votes ?? {}), nom = (id) => soiree.joueurs.find((j) => j.id === id)?.nom;
    vue.props = propositions(item, saisies).map((p) => reponse ? { lettre: p.lettre, t: p.t, vrai: p.cle === "vrai", auteur: p.cle === "vrai" ? "" : nom(p.cle) ?? "", votes: votes.filter(([, c]) => c === p.cle).map(([id]) => nom(id)).filter(Boolean) } : { lettre: p.lettre, t: p.t });
    if (reponse) vue.gagnants = gagnants;
  }
  if (jeu.type === "blind") {
    vue.q = ""; vue.ecoute = !reponse;
    if (reponse) { vue.reponse = item.titre; vue.artiste = item.artiste; vue.gagnants = gagnants; }
  }
  if (jeu.type === "pub") {
    vue.q ||= "Quelle est la marque ?"; vue.effet = "aucun";
    vue.pub = { yt: idYoutube(item.lien), media: item.media, debut: item.debut || 0, coupe: item.coupe }; vue.media = null;
    if (reponse) { vue.reponse = item.reponse; vue.gagnants = gagnants; }
  }
  if (jeu.type === "ordre") {
    const rang = melange(item);
    if (reponse) { vue.solution = item.elements.map((el, i) => ({ lettre: LETTRES[rang.indexOf(i)], t: el.t, v: el.v })); vue.gagnants = gagnants; }
    else vue.elements = rang.map((bon, i) => ({ lettre: LETTRES[i], t: item.elements[bon].t }));
  }
  return vue;
}

/** Les deux camps d'une famille en or : ceux choisis sur la télécommande, sinon un joueur sur deux. */
export function camps(soiree, partie, jeu) {
  const c = partie.camps?.[jeu.id] ?? {};
  return Object.fromEntries(soiree.joueurs.map((j, i) => [j.id, c[j.id] ?? (i % 2 ? "b" : "a")]));
}
export const campDe = (soiree, partie, jeu, camp) => { const c = camps(soiree, partie, jeu); return soiree.joueurs.filter((j) => c[j.id] === camp); };
export const nomCamp = (soiree, partie, jeu, camp) => campDe(soiree, partie, jeu, camp).map((j) => j.nom).join(", ") || (camp === "a" ? "Camp 1" : "Camp 2");

// --- Une famille en or ---
export const CAMPS = ["a", "b"], ERREURS_MAX = 3;
/** Où en est la manche : points du panel et erreurs de chaque camp, camp qui a la main, manche finie ou non. */
export function manche(item, d = {}) {
  const ouvertes = d.ouvertes ?? [], fautes = d.fautes ?? [];
  const camp = (k) => ({ total: item.reponses.reduce((n, r, i) => n + (ouvertes.includes(i) && d.trouvees?.[i] === k ? r.p || 0 : 0), 0), erreurs: fautes.filter((x) => x === k).length });
  const a = camp("a"), b = camp("b"), elimines = a.erreurs >= ERREURS_MAX && b.erreurs >= ERREURS_MAX;
  return { a, b, main: elimines ? "" : d.main ?? "", elimines, finie: elimines || item.reponses.every((_, i) => ouvertes.includes(i)) };
}
/** Joue un coup et renvoie la nouvelle saisie : { main }, { reponse } (ouvre ou referme), { erreur } ou { annuler }. */
export function jouerManche(item, d = {}, coup) {
  const n = { ...d, ouvertes: [...(d.ouvertes ?? [])], trouvees: { ...d.trouvees }, fautes: [...(d.fautes ?? [])] }, m = manche(item, d);
  if (coup.main && m[coup.main].erreurs < ERREURS_MAX) n.main = coup.main;
  if (coup.reponse != null) {
    const i = coup.reponse;
    if (n.ouvertes.includes(i)) { n.ouvertes = n.ouvertes.filter((x) => x !== i); delete n.trouvees[i]; }
    else { n.ouvertes.push(i); if (m.main) n.trouvees[i] = m.main; } // les deux camps éliminés : la réponse ne rapporte à personne
  }
  if (coup.erreur && m.main && !m.finie) {
    const autre = m.main === "a" ? "b" : "a";
    n.fautes.push(m.main);
    if (m[autre].erreurs < ERREURS_MAX) n.main = autre;
  }
  if (coup.annuler && n.fautes.length) n.main = n.fautes.pop();
  return n;
}
/** Les joueurs du camp qui a cumulé le plus de points du panel. À égalité, les deux camps gagnent. */
export function gagnantsManche(soiree, partie, jeu, item) {
  const m = manche(item, partie.saisies[item.id]), max = Math.max(m.a.total, m.b.total);
  return max ? CAMPS.filter((k) => m[k].total === max).flatMap((k) => campDe(soiree, partie, jeu, k)).map((j) => j.id) : [];
}

// --- Génération ---
const FORMATS = {
  proche: (v) => v === "poids"
    ? '{"q": "consigne courte, par exemple Rapporte un objet qui pèse…", "reponse": poids en kg (nombre, objets de maison, 0.1 à 5)}'
    : `{"q": "question dont la réponse est un nombre", "reponse": nombre sans unité, "note": "précision courte affichée avec la réponse"}`,
  quiz: () => 'soit {"mode":"qcm","q":"question","choix":["4 choix"],"bonne": index 0 à 3 du bon choix,"note":"anecdote courte"}, soit {"mode":"libre","q":"question","reponse":"réponse courte","note":"anecdote courte"}',
  ordre: () => '{"q":"consigne de classement qui précise le sens, par exemple Du plus ancien au plus récent","elements":[4 à 6 objets {"t":"nom court","v":"valeur affichée à la révélation"} DÉJÀ dans le bon ordre]}',
  famille: () => '{"q":"question ouverte du type Citez quelque chose que…","reponses":[5 à 7 objets {"t":"réponse courte","p": nombre de personnes sur 100}, de la plus à la moins donnée, total inférieur ou égal à 100]}. Aucun vrai sondage n\'existe : estime des réponses plausibles pour des Français',
  carte: () => '{"q":"question courte sans nommer le lieu, par exemple Où se trouve ce monument ?","lieu":{"nom":"lieu précis, ville, pays","lat": latitude décimale,"lng": longitude décimale},"note":"anecdote courte"}, avec des lieux très reconnaissables en photo',
  fausse: () => '{"q":"question surprenante à réponse courte peu connue, à laquelle on peut inventer des réponses crédibles","reponse":"vraie réponse, en quelques mots","note":"explication courte"}',
  blind: () => '{"titre":"titre exact de la chanson","artiste":"interprète le plus connu"}',
  pub: () => '{"reponse":"marque","q":"","note":"le slogan, si tu en es certain"}, pour des publicités télévisées françaises célèbres',
  libre: () => '{"q":"titre court","texte":"une à trois phrases"}',
};
const CONSIGNES = "Tu prépares une soirée jeux en famille, en français. N'utilise que des faits dont tu es certain et non ambigus. Questions courtes, lisibles sur une télé, variées et amusantes. La question ne doit jamais contenir sa réponse.";
export function promptQuestions(jeu, { theme, combien, niveau }) {
  const deja = jeu.items.map((i) => i.titre || i.lieu?.nom || i.q).filter(Boolean).slice(0, 60);
  const cadre = jeu.type === "proche" ? ` Variante : ${VARIANTES[jeu.variante].nom}. Unité des réponses : ${jeu.unite || "à préciser dans la question"}.${jeu.variante === "calories" ? " Demande les calories d'un aliment du quotidien en donnant toujours la portion ou le poids." : ""}` : "";
  return `${CONSIGNES}\n\nJeu : ${TYPES[jeu.type].nom}.${cadre}\nThème : ${theme || "varié"}\nNiveau : ${niveau}\nNombre : ${combien}\n\nNe reprends pas ces questions : ${JSON.stringify(deja)}\n\nRéponds uniquement avec un tableau JSON de ${combien} objets de cette forme : ${FORMATS[jeu.type](jeu.variante)}`;
}
export function promptSoiree({ theme, niveau }) {
  return `${CONSIGNES}\n\nCompose une soirée de 6 jeux : 5 éléments pour quiz et calories, 3 pour les autres.\nThème : ${theme || "varié"}\nNiveau : ${niveau}\n\nRéponds uniquement avec un objet JSON : {"titre":"titre court de la soirée","quiz":[...],"calories":[...],"ordre":[...],"proche":[...],"famille":[...],"fausse":[...]}\nFormat des éléments.\nquiz : ${FORMATS.quiz()}\ncalories : {"q":"calories d'un aliment du quotidien avec sa portion","reponse": nombre de kcal,"note":"précision courte"}\nordre : ${FORMATS.ordre()}\nproche : ${FORMATS.proche()}, avec l'unité écrite dans la question\nfamille : ${FORMATS.famille()}\nfausse : ${FORMATS.fausse()}`;
}
export function lireElements(type, brut) {
  if (!Array.isArray(brut)) return [];
  return brut.filter((b) => b && typeof b === "object").map((b) => ({ ...nouvelElement(type, b), averifier: true })).filter((i) => i.q || i.titre || (type === "pub" && i.reponse) || type === "proche");
}
export function lireSoiree(brut) {
  const soiree = nouvelleSoiree(String(brut?.titre || "Soirée générée"));
  for (const [cle, type, variante, titre] of [["quiz", "quiz"], ["calories", "proche", "calories", "Combien de calories ?"], ["ordre", "ordre"], ["proche", "proche", "classique"], ["famille", "famille"], ["fausse", "fausse"]]) {
    const items = lireElements(type, brut?.[cle]);
    if (!items.length) continue;
    const jeu = nouveauJeu(type, variante);
    if (titre) jeu.titre = titre;
    jeu.items = items;
    soiree.jeux.push(jeu);
  }
  return soiree;
}

export function exemple() {
  const s = nouvelleSoiree("Soirée d'exemple");
  s.joueurs = ["Équipe rouge", "Équipe bleue", "Équipe verte"].map(nouveauJoueur);
  s.joueurs.forEach((j, i) => (j.couleur = ["#d13a2c", "#3569b0", "#2f7d4f"][i]));
  const jeu = (type, variante, titre, items) => { const j = nouveauJeu(type, variante); if (titre) j.titre = titre; j.items = items.map((i) => nouvelElement(type, i)); return j; };
  s.jeux = [
    jeu("quiz", undefined, "", [
      { q: "Quelle est la capitale de l'Australie ?", choix: ["Sydney", "Canberra", "Melbourne", "Perth"], bonne: 1, note: "Choisie pour départager Sydney et Melbourne." },
      { mode: "libre", q: "Quel est le plus grand océan du monde ?", reponse: "L'océan Pacifique" },
    ]),
    jeu("proche", "calories", "Combien de calories ?", [
      { q: "Combien de kcal dans un croissant au beurre de 60 g ?", reponse: 240, note: "Environ 400 kcal pour 100 g." },
      { q: "Combien de kcal dans une banane moyenne ?", reponse: 105 },
    ]),
    jeu("proche", "poids", "", [{ q: "Rapporte un objet qui pèse…", reponse: 2.3 }]),
    jeu("ordre", undefined, "", [{ q: "Du plus ancien au plus récent", elements: [{ t: "La tour Eiffel", v: "1889" }, { t: "Premiers pas sur la Lune", v: "1969" }, { t: "Chute du mur de Berlin", v: "1989" }, { t: "Premier iPhone", v: "2007" }] }]),
    jeu("famille", undefined, "", [{ q: "Citez quelque chose qu'on emporte à la plage", reponses: [{ t: "Une serviette", p: 34 }, { t: "De la crème solaire", p: 27 }, { t: "Un parasol", p: 15 }, { t: "Un livre", p: 10 }, { t: "Un ballon", p: 6 }], note: "Panel imaginaire." }]),
    jeu("carte", undefined, "", [{ q: "Où se trouve la statue de la Liberté ?", lieu: { nom: "New York, États-Unis", lat: 40.689, lng: -74.045 }, note: "Une réplique se trouve aussi à Paris, sur l'île aux Cygnes." }]),
    jeu("fausse", undefined, "", [{ q: "Quel est l'animal national de l'Écosse ?", reponse: "La licorne" }]),
    jeu("blind", undefined, "", [{ titre: "Titre à remplacer", artiste: "Artiste" }]),
  ];
  return s;
}
