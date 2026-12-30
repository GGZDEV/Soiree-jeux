// Modèle et règles : aucune dépendance au navigateur, réutilisable tel quel côté serveur.
export const uid = () => Math.random().toString(36).slice(2, 10);
const COULEURS = ["#d13a2c", "#3569b0", "#2f7d4f", "#d9a300", "#7b4fa0", "#d8652b", "#1c8c94", "#c2528b"];

export const TYPES = {
  proche: { nom: "Au plus proche", aide: "Chacun donne un nombre, le plus proche marque." },
  quiz: { nom: "Culture générale", aide: "Questions à choix multiples ou libres." },
  ordre: { nom: "Le bon ordre", aide: "Classer 4 à 6 éléments sur papier." },
  libre: { nom: "Écran libre", aide: "Un titre, un texte, une image ou une vidéo, comme une diapo." },
};
export const VARIANTES = {
  classique: { nom: "Classique", unite: "", regle: "Annonce un nombre. Le plus proche marque !" },
  calories: { nom: "Calories", unite: "kcal", regle: "Devine les calories. Le plus proche marque !" },
  poids: { nom: "Poids à rapporter", unite: "kg", regle: "Rapporte un objet du bon poids. Le plus proche marque !" },
};
export const EFFETS = { aucun: "Aucun", flou: "Floue, puis nette", zoom: "Très zoomée, puis entière", cases: "Cachée par des cases" };
export const AMBIANCES = { plateau: "Plaid écossais", fete: "Nappe vichy", jungle: "Velours côtelé", nuit: "Drap lie-de-vin" };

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
  if (type === "libre") base.texte = texte(brut.texte);
  return base;
}

export function nouveauJeu(type, variante = "classique") {
  const jeu = { id: uid(), type, titre: type === "proche" && variante !== "classique" ? VARIANTES[variante].nom : TYPES[type].nom, points: 1, bonus: 1, chrono: 0, items: [nouvelElement(type)] };
  if (type === "proche") Object.assign(jeu, { variante, unite: VARIANTES[variante].unite });
  if (type === "ordre") jeu.bonus = 2;
  return jeu;
}

export const nouvelleSoiree = (titre = "Nouvelle soirée") => ({ id: uid(), titre, ambiance: "plateau", sons: true, confettis: true, joueurs: [], jeux: [], creee: Date.now(), maj: Date.now() });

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
export const ecrire = (n, unite = "") => n == null ? "?" : n.toLocaleString("fr-FR", { maximumFractionDigits: 3 }) + (unite ? "\u00a0" + unite : "");
export const LETTRES = "ABCDEF";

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
  return "";
}

/** Ce qui manque pour que la question soit jouable. */
export function manque(jeu, item) {
  if (jeu.type === "libre") return !item.q && !item.texte && !item.media ? "Écran vide" : "";
  if (!item.q.trim() && !(jeu.variante === "poids")) return "Question à écrire";
  if (jeu.type === "proche" && item.reponse == null) return jeu.variante === "poids" ? "Poids à indiquer" : "Réponse à indiquer";
  if (jeu.type === "quiz" && item.mode === "libre" && !item.reponse.trim()) return "Réponse à indiquer";
  if (jeu.type === "quiz" && item.mode === "qcm" && item.choix.some((c) => !c.trim())) return "Choix à compléter";
  if (jeu.type === "ordre" && item.elements.some((e) => !e.t.trim())) return "Éléments à compléter";
  return "";
}

// --- Déroulé ---
export function etapes(soiree) {
  const liste = [{ cle: "accueil", type: "accueil", nom: "Accueil" }];
  for (const jeu of soiree.jeux) {
    if (jeu.type !== "libre") liste.push({ cle: jeu.id, type: "intro", jeu, nom: jeu.titre });
    jeu.items.forEach((item, n) => {
      const base = { jeu, item, n };
      const nom = jeu.type === "libre" ? item.q || jeu.titre : `Question ${n + 1}`;
      liste.push({ ...base, cle: item.id + "/q", type: "question", nom });
      if (jeu.type !== "libre") liste.push({ ...base, cle: item.id + "/r", type: "reponse", nom: `Réponse ${n + 1}` });
    });
    if (jeu.type !== "libre") liste.push({ cle: jeu.id + "/s", type: "scores", jeu, nom: "Scores" });
  }
  liste.push({ cle: "fin", type: "fin", nom: "Classement final" });
  return liste;
}
export const nouvellePartie = () => ({ etape: "accueil", saisies: {}, ajust: {}, reveles: [], ecran: "" });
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
  if (jeu.type === "quiz") for (const [id, v] of Object.entries(saisies)) if (v === true) pts[id] = pointsJeu;
  if (jeu.type === "ordre") for (const [id, v] of Object.entries(saisies)) if (typeof v === "number" && v > 0) pts[id] = v * pointsJeu + (v === item.elements.length ? bonus : 0);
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

// --- Vue de la TV ---
/** Seule source de ce que la TV reçoit : la réponse n'y figure qu'à l'étape « reponse ». */
export function vueTv(soiree, partie) {
  if (!soiree) return { type: "attente" };
  const commun = { ambiance: soiree.ambiance, sons: soiree.sons, confettis: soiree.confettis };
  if (partie.ecran === "noir") return { ...commun, type: "noir" };
  if (partie.ecran === "scores") return { ...commun, type: "scores", lignes: classement(soiree, partie) };
  const liste = etapes(soiree), e = liste[position(liste, partie)];
  return vueEtape(soiree, partie, e, commun);
}
export function vueEtape(soiree, partie, e, commun = { ambiance: soiree.ambiance, sons: soiree.sons, confettis: soiree.confettis }) {
  if (e.type === "accueil") return { ...commun, type: "accueil", titre: soiree.titre, joueurs: soiree.joueurs.map(({ nom, couleur }) => ({ nom, couleur })) };
  if (e.type === "scores" || e.type === "fin") return { ...commun, type: e.type, lignes: classement(soiree, partie) };
  const { jeu, item } = e;
  if (e.type === "intro") {
    const regle = jeu.type === "proche" ? VARIANTES[jeu.variante].regle : jeu.type === "quiz" ? "Écoute bien la question…" : "Remets tout dans le bon ordre !";
    return { ...commun, type: "intro", titre: jeu.titre, regle };
  }
  const vue = { ...commun, cle: item.id, jeu: jeu.type === "libre" ? "" : jeu.titre, type: e.type, genre: jeu.type, media: item.media, effet: item.effet, numero: `${e.n + 1} / ${jeu.items.length}`, q: item.q };
  if (jeu.type === "libre") return { ...vue, numero: "", texte: item.texte };
  const reponse = e.type === "reponse";
  if (reponse) Object.assign(vue, { effet: "aucun", note: item.note, media: item.mediaR ?? (item.media?.genre === "video" ? null : item.media) });
  const pts = reponse ? pointsItem(jeu, item, partie.saisies[item.id]) : {};
  const saisies = partie.saisies[item.id] ?? {};
  const gagnants = soiree.joueurs.filter((j) => pts[j.id] > 0).map((j) => ({ nom: j.nom, couleur: j.couleur, points: pts[j.id] }));

  if (jeu.type === "proche") {
    if (jeu.variante === "poids") { vue.q ||= "Rapporte un objet qui pèse…"; vue.cible = ecrire(item.reponse, jeu.unite); }
    if (reponse) {
      vue.reponse = ecrire(item.reponse, jeu.unite);
      vue.lignes = soiree.joueurs.filter((j) => typeof saisies[j.id] === "number" && item.reponse != null)
        .map((j) => ({ nom: j.nom, couleur: j.couleur, valeur: ecrire(saisies[j.id], jeu.unite), ecart: ecart(saisies[j.id], item.reponse), points: pts[j.id] ?? 0 }))
        .sort((a, b) => a.ecart - b.ecart).map((l) => ({ ...l, ecart: l.ecart === 0 ? "exact !" : "à " + ecrire(l.ecart, jeu.unite) }));
    }
  }
  if (jeu.type === "quiz") {
    if (item.mode === "qcm") vue.choix = item.choix;
    if (reponse) { if (item.mode === "qcm") vue.bonne = item.bonne; else vue.reponse = item.reponse; vue.gagnants = gagnants; }
  }
  if (jeu.type === "ordre") {
    const rang = melange(item);
    if (reponse) { vue.solution = item.elements.map((el, i) => ({ lettre: LETTRES[rang.indexOf(i)], t: el.t, v: el.v })); vue.gagnants = gagnants; }
    else vue.elements = rang.map((bon, i) => ({ lettre: LETTRES[i], t: item.elements[bon].t }));
  }
  return vue;
}

// --- Génération ---
const FORMATS = {
  proche: (v) => v === "poids"
    ? '{"q": "consigne courte, par exemple Rapporte un objet qui pèse…", "reponse": poids en kg (nombre, objets de maison, 0.1 à 5)}'
    : `{"q": "question dont la réponse est un nombre", "reponse": nombre sans unité, "note": "précision courte affichée avec la réponse"}`,
  quiz: () => 'soit {"mode":"qcm","q":"question","choix":["4 choix"],"bonne": index 0 à 3 du bon choix,"note":"anecdote courte"}, soit {"mode":"libre","q":"question","reponse":"réponse courte","note":"anecdote courte"}',
  ordre: () => '{"q":"consigne de classement qui précise le sens, par exemple Du plus ancien au plus récent","elements":[4 à 6 objets {"t":"nom court","v":"valeur affichée à la révélation"} DÉJÀ dans le bon ordre]}',
  libre: () => '{"q":"titre court","texte":"une à trois phrases"}',
};
const CONSIGNES = "Tu prépares une soirée jeux en famille, en français. N'utilise que des faits dont tu es certain et non ambigus. Questions courtes, lisibles sur une télé, variées et amusantes. La question ne doit jamais contenir sa réponse.";
export function promptQuestions(jeu, { theme, combien, niveau }) {
  const deja = jeu.items.map((i) => i.q).filter(Boolean).slice(0, 60);
  const cadre = jeu.type === "proche" ? ` Variante : ${VARIANTES[jeu.variante].nom}. Unité des réponses : ${jeu.unite || "à préciser dans la question"}.${jeu.variante === "calories" ? " Demande les calories d'un aliment du quotidien en donnant toujours la portion ou le poids." : ""}` : "";
  return `${CONSIGNES}\n\nJeu : ${TYPES[jeu.type].nom}.${cadre}\nThème : ${theme || "varié"}\nNiveau : ${niveau}\nNombre : ${combien}\n\nNe reprends pas ces questions : ${JSON.stringify(deja)}\n\nRéponds uniquement avec un tableau JSON de ${combien} objets de cette forme : ${FORMATS[jeu.type](jeu.variante)}`;
}
export function promptSoiree({ theme, niveau }) {
  return `${CONSIGNES}\n\nCompose une soirée de 4 jeux avec 5 éléments chacun.\nThème : ${theme || "varié"}\nNiveau : ${niveau}\n\nRéponds uniquement avec un objet JSON : {"titre":"titre court de la soirée","quiz":[...],"calories":[...],"ordre":[...],"proche":[...]}\nFormat des éléments.\nquiz : ${FORMATS.quiz()}\ncalories : {"q":"calories d'un aliment du quotidien avec sa portion","reponse": nombre de kcal,"note":"précision courte"}\nordre : ${FORMATS.ordre()}\nproche : ${FORMATS.proche()}, avec l'unité écrite dans la question`;
}
export function lireElements(type, brut) {
  if (!Array.isArray(brut)) return [];
  return brut.filter((b) => b && typeof b === "object").map((b) => ({ ...nouvelElement(type, b), averifier: true })).filter((i) => i.q || type === "proche");
}
export function lireSoiree(brut) {
  const soiree = nouvelleSoiree(String(brut?.titre || "Soirée générée"));
  for (const [cle, type, variante, titre] of [["quiz", "quiz"], ["calories", "proche", "calories", "Combien de calories ?"], ["ordre", "ordre"], ["proche", "proche", "classique"]]) {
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
  ];
  return s;
}
