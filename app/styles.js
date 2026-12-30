// Une couleur par jeu, partout : plateau, création et télécommande.
export const COULEURS = { quiz: "#ffb400", proche: "#ff3b30", ordre: "#1fa8ff", famille: "#e6175c", carte: "#00c49a", fausse: "#ff6ec7", blind: "#8f55ff", pub: "#9be015", libre: "#8fa3ff", soiree: "#2b5bff" };
/** Teinte des zones sombres : le jaune assombri vire au kaki, on le tire vers l'orange. */
export const fondDe = (type) => (type === "quiz" ? "#ff6a00" : type === "pub" ? "#1f9d2b" : couleurDe(type));
export const couleurDe = (type) => COULEURS[type] ?? COULEURS.soiree;
