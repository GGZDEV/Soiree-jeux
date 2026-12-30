const T = {
  plus: "M12 5v14M5 12h14", coche: "M5 12.500l4.500 4.500L19 7.500", de: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01", image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01", texte: "M5 6h14M12 6v13M9 19h6", sticker: "M12 3a9 9 0 1 0 9 9h-5a4 4 0 0 1-4-4zM8.500 11h.01M8.500 15.500q2 1.500 4 0", palette: "M12 3a9 9 0 0 0 0 18c2 0 2-1.500 1.500-2.500-.6-1.500.3-2.500 1.500-2.500H18a3 3 0 0 0 3-3c0-5-4-10-9-10zM7.500 12h.01M10 7.500h.01M15 7.500h.01",
  claude: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.500 18.500h5", annuler: "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12", retablir: "M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12", jouer: "M7 5l12 7-12 7z", points: "M5 12h.01M12 12h.01M19 12h.01", poignee: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01", retour: "M15 5l-7 7 7 7", corbeille: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", croix: "M6 6l12 12M18 6L6 18", joueurs: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 7M18 15c3 .5 4 3 4 6", tele: "M7 2h10v20H7zM12 6h.01M10 11h4M10 15h4", ecran: "M3 5h18v12H3zM8 21h8",
};
export function icone(nom) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "icone"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", T[nom]); s.append(p);
  return s;
}
