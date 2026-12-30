// Pages et soirées prêtes à l'emploi.
import { nouveauJeu, nouvelElement, nouvelleSoiree, exemple } from "./jeux.js";

const P = (groupe, nom, type, item = {}, jeu = {}, plus = {}) => ({ groupe, nom, type, item, jeu, plus });
/** Modèles de pages. `item` remplit la question, `jeu` règle le jeu, `plus` ajoute la mise en page. */
export const PAGES = [
  P("Quiz", "Quatre choix", "quiz", { q: "Quelle est ta question ?", choix: ["Choix A", "Choix B", "Choix C", "Choix D"] }),
  P("Quiz", "Vrai ou faux", "quiz", { q: "Les pieuvres ont trois cœurs.", choix: ["Vrai", "Faux"], bonne: 0 }, { titre: "Vrai ou faux" }),
  P("Quiz", "Réponse libre", "quiz", { mode: "libre", q: "Quel est ce mot de cinq lettres ?", reponse: "À toi de voir" }),
  P("Quiz", "Image mystère", "quiz", { mode: "libre", q: "Qui se cache ici ?", reponse: "La réponse" }, { titre: "Image mystère" }, { effet: "zoom" }),
  P("Au plus proche", "Combien ?", "proche", { q: "Combien de marches jusqu'au sommet de la tour Eiffel ?", reponse: 1665 }),
  P("Au plus proche", "En quelle année ?", "proche", { q: "En quelle année est sorti le premier iPhone ?", reponse: 2007 }, { titre: "En quelle année ?" }),
  P("Au plus proche", "Calories", "proche", { q: "Combien de kcal dans une banane moyenne ?", reponse: 105 }, { variante: "calories", unite: "kcal", titre: "Combien de calories ?" }),
  P("Au plus proche", "Le juste prix", "proche", { q: "Combien coûte cet objet ?", reponse: 25 }, { titre: "Le juste prix", unite: "€" }),
  P("Au plus proche", "Poids à rapporter", "proche", { q: "Rapporte un objet qui pèse…", reponse: 2.3 }, { variante: "poids", unite: "kg", titre: "Poids à rapporter" }),
  P("En équipe", "Une famille en or", "famille", { q: "Citez quelque chose qu'on oublie en partant en vacances", reponses: [{ t: "Le chargeur", p: 36 }, { t: "La brosse à dents", p: 25 }, { t: "Le maillot de bain", p: 16 }, { t: "Les papiers", p: 13 }, { t: "La crème solaire", p: 7 }], note: "Panel imaginaire." }),
  P("En équipe", "Le bon ordre", "ordre", { q: "Du plus léger au plus lourd", elements: [{ t: "Une souris", v: "20 g" }, { t: "Un chat", v: "4 kg" }, { t: "Un lion", v: "190 kg" }, { t: "Un éléphant", v: "6 t" }] }),
  P("En équipe", "La fausse réponse", "fausse", { q: "Que veut dire « karaoké » en japonais ?", reponse: "Orchestre vide" }),
  P("En équipe", "Retrouve où c'est", "carte", { q: "Où se trouve le Machu Picchu ?", lieu: { nom: "Machu Picchu, Pérou", lat: -13.163, lng: -72.545 } }),
  P("En équipe", "Blind test", "blind", { titre: "Titre du morceau", artiste: "Artiste" }),
  P("Pages libres", "Grand titre", "libre", { q: "On commence ?" }),
  P("Pages libres", "Titre et texte", "libre", { q: "Les règles", texte: "Un point par bonne réponse.\nLe maître du jeu a toujours raison." }),
  P("Pages libres", "Pause", "libre", { q: "Pause !", texte: "On se retrouve dans dix minutes." }, {}, { couleur: "bordeaux", motif: "pois", libres: [{ id: "a", genre: "emoji", t: "🍿", x: 82, y: 50, taille: 34, quand: "toujours" }] }),
  P("Pages libres", "Page vide", "libre", {}),
];
export function creerPage(p) {
  const jeu = Object.assign(nouveauJeu(p.type, p.jeu.variante), p.jeu);
  jeu.items = [Object.assign(nouvelElement(p.type, p.item), structuredClone(p.plus))];
  return jeu;
}

const quiz = (q, choix, bonne = 0, note = "") => ({ q, choix, bonne, note });
const jeu = (type, items, plus = {}) => { const j = Object.assign(nouveauJeu(type, plus.variante), plus); j.items = items.map((i) => Object.assign(nouvelElement(type, i), i.plus ?? {})); return j; };
const page = (q, texte, emoji, plus = {}) => ({ q, texte, plus: { libres: [{ id: "a", genre: "emoji", t: emoji, x: 82, y: 50, taille: 34, quand: "toujours" }], ...plus } });
const soiree = (titre, theme, jeux, plus = {}) => () => Object.assign(nouvelleSoiree(titre), { theme, jeux: jeux() }, plus);
const lieu = (q, nom, lat, lng, note = "") => ({ q, lieu: { nom, lat, lng }, note });

export const SOIREES = [
  { nom: "Apéro en famille", detail: "Quiz, calories, bon ordre, fausse réponse", creer: soiree("Apéro en famille", "chaleureux", () => [
    jeu("quiz", [quiz("Quel fromage met-on dans une tartiflette ?", ["Le comté", "Le reblochon", "Le beaufort", "Le morbier"], 1), quiz("Combien de cases compte un échiquier ?", ["49", "64", "81", "100"], 1), quiz("Quel est l'ingrédient principal du houmous ?", ["Les pois chiches", "Les lentilles", "L'aubergine", "Les fèves"], 0), quiz("Quelle planète est la plus proche du Soleil ?", ["Vénus", "Mars", "Mercure", "La Terre"], 2)]),
    jeu("proche", [{ q: "Combien de kcal dans un croissant au beurre de 60 g ?", reponse: 240 }, { q: "Combien de kcal dans une cuillère à soupe d'huile d'olive ?", reponse: 120 }, { q: "Combien de kcal dans un œuf dur ?", reponse: 78 }], { variante: "calories", unite: "kcal", titre: "Combien de calories ?" }),
    jeu("ordre", [{ q: "Du plus petit au plus grand pays", elements: [{ t: "Le Vatican", v: "0,44 km²" }, { t: "Monaco", v: "2 km²" }, { t: "Le Luxembourg", v: "2 586 km²" }, { t: "La Belgique", v: "30 689 km²" }] }]),
    jeu("fausse", [{ q: "Que veut dire « karaoké » en japonais ?", reponse: "Orchestre vide" }, { q: "Quel est l'animal national de l'Écosse ?", reponse: "La licorne" }]),
  ]) },
  { nom: "Soirée cinéma", detail: "Quiz, dates de sortie, famille en or", creer: soiree("Soirée cinéma", "nuit", () => [
    jeu("libre", [page("Silence, on tourne !", "Éteignez les téléphones, sauf le mien.", "🎬")]),
    jeu("quiz", [quiz("Qui a réalisé Titanic ?", ["Steven Spielberg", "James Cameron", "Ridley Scott", "George Lucas"], 1), quiz("Dans quel film chante-t-on « Hakuna Matata » ?", ["Le Livre de la jungle", "Aladdin", "Le Roi lion", "Tarzan"], 2), quiz("Comment s'appelle le héros de Retour vers le futur ?", ["Marty", "Biff", "Doc", "George"], 0), quiz("Qui joue Jack Sparrow ?", ["Orlando Bloom", "Brad Pitt", "Tom Cruise", "Johnny Depp"], 3)]),
    jeu("ordre", [{ q: "Du plus ancien au plus récent", elements: [{ t: "La Grande Vadrouille", v: "1966" }, { t: "Les Visiteurs", v: "1993" }, { t: "Le Dîner de cons", v: "1998" }, { t: "Bienvenue chez les Ch'tis", v: "2008" }, { t: "Intouchables", v: "2011" }] }, { q: "Les Pixar, du plus ancien au plus récent", elements: [{ t: "Toy Story", v: "1995" }, { t: "Le Monde de Nemo", v: "2003" }, { t: "Ratatouille", v: "2007" }, { t: "Vice-versa", v: "2015" }] }]),
    jeu("proche", [{ q: "En quelle année est sorti le premier Star Wars ?", reponse: 1977 }, { q: "Combien d'Oscars Titanic a-t-il remportés ?", reponse: 11 }], { titre: "Au plus proche" }),
    jeu("famille", [{ q: "Citez un métier du cinéma", reponses: [{ t: "Acteur", p: 38 }, { t: "Réalisateur", p: 27 }, { t: "Cascadeur", p: 12 }, { t: "Maquilleur", p: 10 }, { t: "Scénariste", p: 8 }], note: "Panel imaginaire." }]),
  ]) },
  { nom: "Tour du monde", detail: "Lieux sur la carte, capitales, sommets", creer: soiree("Tour du monde", "vitamine", () => [
    jeu("carte", [lieu("Où se trouve le Machu Picchu ?", "Machu Picchu, Pérou", -13.163, -72.545), lieu("Où se trouve le Taj Mahal ?", "Agra, Inde", 27.175, 78.042), lieu("Où se trouve cet opéra aux voiles blanches ?", "Sydney, Australie", -33.857, 151.215), lieu("Où se trouvent les pyramides de Khéops, Khéphren et Mykérinos ?", "Gizeh, Égypte", 29.979, 31.134)]),
    jeu("quiz", [quiz("Quelle est la capitale du Canada ?", ["Toronto", "Montréal", "Ottawa", "Vancouver"], 2), quiz("Quel fleuve traverse Budapest ?", ["Le Rhin", "Le Danube", "L'Elbe", "La Volga"], 1), quiz("Quel est le plus petit pays du monde ?", ["Monaco", "Saint-Marin", "Le Vatican", "Malte"], 2)]),
    jeu("ordre", [{ q: "Du moins haut au plus haut sommet", elements: [{ t: "Le mont Blanc", v: "4 806 m" }, { t: "Le Kilimandjaro", v: "5 895 m" }, { t: "L'Aconcagua", v: "6 961 m" }, { t: "L'Everest", v: "8 849 m" }] }]),
    jeu("proche", [{ q: "Combien de kilomètres entre Paris et New York, à vol d'oiseau ?", reponse: 5837 }], { unite: "km" }),
  ]) },
  { nom: "Veillée de Noël", detail: "Quiz, famille en or, poids à rapporter", creer: soiree("Veillée de Noël", "noel", () => [
    jeu("libre", [page("Joyeux Noël !", "Les cadeaux, c'est après la partie.", "🎁", { motif: "papier" })]),
    jeu("quiz", [quiz("Combien de rennes tirent le traîneau, avec Rudolphe ?", ["Sept", "Huit", "Neuf", "Douze"], 2), quiz("Sous quelle plante s'embrasse-t-on ?", ["Le houx", "Le gui", "Le lierre", "Le sapin"], 1), quiz("Combien de cases compte en général un calendrier de l'avent ?", ["12", "24", "30", "31"], 1)]),
    jeu("famille", [{ q: "Citez quelque chose qu'on mange au repas de Noël", reponses: [{ t: "La dinde", p: 28 }, { t: "La bûche", p: 25 }, { t: "Le foie gras", p: 18 }, { t: "Le saumon", p: 14 }, { t: "Les huîtres", p: 11 }], note: "Panel imaginaire." }]),
    jeu("proche", [{ q: "Rapporte un cadeau qui pèse…", reponse: 1 }], { variante: "poids", unite: "kg", titre: "Le poids du cadeau" }),
    jeu("proche", [{ q: "En quelle année est sorti « All I Want for Christmas Is You » ?", reponse: 1994 }], { titre: "En quelle année ?" }),
  ]) },
  { nom: "Avec les enfants", detail: "Animaux, vrai ou faux, bon ordre", creer: soiree("Avec les enfants", "pastel", () => [
    jeu("libre", [page("Prêts à jouer ?", "Tout le monde a une feuille et un crayon ?", "🦄", { motif: "pois" })]),
    jeu("quiz", [quiz("Combien de pattes a une araignée ?", ["Six", "Huit", "Dix", "Douze"], 1), quiz("Comment s'appelle le petit du cheval ?", ["Le veau", "Le faon", "Le poulain", "L'agneau"], 2), quiz("Que mange surtout le panda ?", ["Du poisson", "Du miel", "Des fourmis", "Du bambou"], 3)]),
    jeu("quiz", [quiz("La chauve-souris est un oiseau.", ["Vrai", "Faux"], 1, "C'est un mammifère."), quiz("La baleine bleue est le plus gros animal du monde.", ["Vrai", "Faux"], 0), quiz("La pieuvre a trois cœurs.", ["Vrai", "Faux"], 0)], { titre: "Vrai ou faux" }),
    jeu("ordre", [{ q: "Du plus lent au plus rapide", elements: [{ t: "L'escargot", v: "" }, { t: "L'éléphant", v: "" }, { t: "Le cheval", v: "" }, { t: "Le guépard", v: "" }] }]),
    jeu("proche", [{ q: "Rapporte un objet qui pèse…", reponse: 0.5 }], { variante: "poids", unite: "kg", titre: "Poids à rapporter" }),
  ]) },
  { nom: "La totale", detail: "Un aperçu des sept jeux", creer: exemple },
];
