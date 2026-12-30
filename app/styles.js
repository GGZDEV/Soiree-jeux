// Couleurs, motifs, thèmes et mises en page proposés dans l'éditeur.
const C = (nom, f, e, x) => ({ nom, f, e, x }); // fond, encre, accent
export const COULEURS = {
  miel: C("Miel", "#e8b04a", "#2a1a10", "#8a2f1c"), brique: C("Brique", "#b2432c", "#fff1e0", "#ffd58a"), saumon: C("Saumon", "#e8a48c", "#33160f", "#7a1f2a"), rose: C("Rose", "#f0b9bd", "#3a141c", "#a02848"),
  bordeaux: C("Bordeaux", "#6d2230", "#ffeedd", "#f5c667"), prune: C("Prune", "#35273a", "#fbe9d7", "#f09a78"), lilas: C("Lilas", "#c4b5dc", "#241a38", "#6b2a7a"), bleu: C("Bleu", "#2f4f9a", "#f4f0ff", "#ffd36b"),
  ciel: C("Ciel", "#a9c0cc", "#1d2a33", "#7a2a1a"), canard: C("Canard", "#24535a", "#fbf0de", "#f5c667"), menthe: C("Menthe", "#a9d3bd", "#143026", "#8a2f1c"), sapin: C("Sapin", "#1f4a38", "#f3f4e2", "#f2b880"),
  sable: C("Sable", "#f1e2cc", "#2a1d14", "#a83a24"), blanc: C("Blanc", "#fffaf4", "#2a1d16", "#b2432c"), chocolat: C("Chocolat", "#4b2a20", "#fdebd6", "#f3c265"), nuit: C("Nuit", "#201a26", "#f7ecdf", "#f3c265"),
};
const T = (nom, accueil, scores, quiz, proche, ordre, famille, carte, fausse, blind, libre) => ({ nom, accueil, scores, quiz, proche, ordre, famille, carte, fausse, blind, libre });
export const THEMES = {
  chaleureux: T("Chaleureux", "chocolat", "sable", "miel", "brique", "ciel", "bordeaux", "canard", "saumon", "prune", "sable"),
  pastel: T("Pastel", "rose", "blanc", "lilas", "saumon", "ciel", "rose", "menthe", "miel", "lilas", "blanc"),
  vitamine: T("Vitaminé", "bleu", "blanc", "miel", "bleu", "menthe", "brique", "sapin", "rose", "prune", "miel"),
  noel: T("Hiver", "sapin", "sable", "bordeaux", "sapin", "sable", "brique", "canard", "bordeaux", "nuit", "sapin"),
  nuit: T("Nuit", "nuit", "nuit", "prune", "bordeaux", "canard", "chocolat", "sapin", "bordeaux", "nuit", "nuit"),
  clair: T("Clair", "sable", "blanc", "blanc", "sable", "blanc", "sable", "blanc", "sable", "blanc", "blanc"),
};
export const MOTIFS = { uni: "Uni", pois: "Pois", rayures: "Rayures", damier: "Damier", vagues: "Vagues", croix: "Croix", rayons: "Rayons", papier: "Confettis" };
export const DISPOSITIONS = { gauche: "Image à gauche", droite: "Image à droite", haut: "Image en haut", plein: "Plein écran" };
export const STICKERS = [..."🎉🥳🏆🥇⭐❤️🔥💡🤔😂😱🤫👀👏🙌👑🎁🎄🎃🎂🍕🍿🥐🧀🍷🍫🌍✈️🏖️⛄🐱🐶🦄🐼🦁🎵🎤🎬🎲🎯⏱️❓❗✅❌➡️⬆️💥".matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)].map((m) => m[0]);

const themeDe = (s) => THEMES[s.theme] ?? THEMES[{ nuit: "nuit", jungle: "clair" }[s.ambiance]] ?? THEMES.chaleureux;
/** Couleur et motif d'une page : le réglage de la page, sinon celui du jeu, sinon celui de la soirée. */
export function habillage(soiree, type, jeu, item) {
  const t = themeDe(soiree);
  const id = item?.couleur ?? jeu?.couleur ?? (type === "accueil" ? soiree.couleur : null) ?? (jeu ? t[jeu.type] : t[type === "accueil" ? "accueil" : "scores"]);
  const { f, e, x } = COULEURS[id] ?? COULEURS.sable;
  return { couleurs: { f, e, x }, motif: item?.motif ?? jeu?.motif ?? soiree.motif ?? "uni" };
}
export const couleurId = (soiree, type, jeu, item) => item?.couleur ?? jeu?.couleur ?? (type === "accueil" ? soiree.couleur : null) ?? (jeu ? themeDe(soiree)[jeu.type] : themeDe(soiree).accueil);
