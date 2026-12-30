// Dessins du salon. Contenu fixe : jamais de texte saisi ici. Les couleurs viennent du décor (variables CSS).
const svg = (vue, corps) => `<svg viewBox="${vue}" aria-hidden="true" focusable="false">${corps}</svg>`;
export const chat = svg("0 0 240 122", `
  <path d="M34 118C14 78 58 30 128 30c66 0 104 40 98 88z" fill="#d98b4f"/>
  <path d="M128 30c-6 10-6 20-2 30M156 33c-6 10-6 20-1 31M183 43c-6 8-7 17-3 27" fill="none" stroke="#b0632f" stroke-width="7" stroke-linecap="round"/>
  <path d="M224 104c-20 20-74 14-104 4" fill="none" stroke="#c67a41" stroke-width="19" stroke-linecap="round"/>
  <path d="M120 108l14 4" stroke="#fbe9d2" stroke-width="19" stroke-linecap="round"/>
  <path d="M28 66l2-32 25 15zM98 66l0-32-26 15z" fill="#d98b4f"/><path d="M34 56l1-13 11 8zM92 56l0-13-11 8z" fill="#efab9f"/>
  <ellipse cx="63" cy="82" rx="42" ry="35" fill="#e29a60"/>
  <path d="M63 48v12M51 50l3 10M75 50l-3 10" stroke="#b0632f" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="63" cy="96" rx="20" ry="14" fill="#fbe9d2"/>
  <path d="M34 82q8 8 16 0M76 82q8 8 16 0" fill="none" stroke="#4a2a1c" stroke-width="4" stroke-linecap="round"/>
  <path d="M58 90h10l-5 6z" fill="#a8483c"/><path d="M63 96q-5 7-10 3M63 96q5 7 10 3" fill="none" stroke="#4a2a1c" stroke-width="3" stroke-linecap="round"/>`);
export const suspension = svg("0 0 220 130", `
  <path d="M110-10V44" stroke="var(--encre)" stroke-width="3" opacity=".7"/>
  <ellipse cx="110" cy="112" rx="26" ry="13" fill="#fff6d8"/>
  <path d="M84 46q26-12 52 0 40 20 50 64-76 16-152 0 10-44 50-64z" fill="var(--b)"/>
  <path d="M91 44q-26 32-31 70M110 40v78M129 44q26 32 31 70" fill="none" stroke="#000" stroke-width="2.5" opacity=".13"/>
  <path d="M34 110q76 16 152 0" fill="none" stroke="var(--a)" stroke-width="7" stroke-linecap="round"/>`);
const tasse = `<path d="M0 0h54v30q0 20-20 20H20Q0 50 0 30z" fill="#f6e3d8"/><path d="M54 8q22 0 20 16T50 38" fill="none" stroke="#f6e3d8" stroke-width="7"/><path d="M0 14h54" stroke="var(--rouge)" stroke-width="6"/><path class="vapeur" d="M18-10q-9-11 0-22t0-22M36-10q-9-11 0-22t0-22" fill="none" stroke="#fff6e4" stroke-width="4" stroke-linecap="round" opacity=".45"/>`;
const boites = `<rect y="40" width="132" height="24" rx="3" fill="var(--rouge)"/><rect x="8" y="18" width="112" height="22" rx="3" fill="var(--a)"/><rect x="20" width="92" height="18" rx="3" fill="#7fa3a6"/><path d="M14 52h54M20 29h36M32 9h28" stroke="#fff6e4" stroke-width="5" stroke-linecap="round" opacity=".8"/><g transform="translate(76 -25) rotate(-8)"><rect width="23" height="23" rx="5" fill="#fff6e4"/><g fill="#3a2a24"><circle cx="7" cy="7" r="2.4"/><circle cx="16" cy="16" r="2.4"/><circle cx="11.5" cy="11.5" r="2.4"/></g></g>`;
const plante = `<g fill="none" stroke-linecap="round" stroke="var(--feuille)"><path d="M38 72Q36 30 40-22" stroke-width="5"/><g stroke-width="19"><path d="M37 40Q14 34 4 14M39 32Q64 26 72 4M38 8Q20 0 14-18M40 2Q56-6 60-24M40-18v-14"/></g></g><path d="M10 62h56l-7 48H17z" fill="var(--b)"/><path d="M7 60h62" stroke="var(--b)" stroke-width="12" stroke-linecap="round"/>`;
/** Le buffet au bas de l'écran, pour les moments sans question. */
export const buffet = svg("0 0 1600 250", `
  <g transform="translate(120 84)">${plante}</g><g transform="translate(250 130)">${boites}</g><g transform="translate(560 144)">${tasse}</g>
  <svg x="760" y="60" width="264" height="134" viewBox="0 0 240 122">${chat}</svg>
  <rect y="192" width="1600" height="16" fill="var(--bois)"/><rect y="208" width="1600" height="60" fill="var(--bois2)"/>
  <path d="M520 208v60M1060 208v60" stroke="var(--bois)" stroke-width="4"/>`);
/** Un motif par ambiance, sur le couvercle des boîtes. */
export const motifs = {
  plateau: suspension,
  fete: svg("0 0 120 130", `<path d="M60 6c8 26 42 42 42 76 0 26-19 42-42 42S18 108 18 82c0-18 10-28 18-40 3 10 8 15 13 16C46 38 50 20 60 6z" fill="var(--b)"/><path d="M61 58c4 16 20 24 20 42 0 14-9 24-21 24s-21-9-21-23c0-10 6-16 10-22 3 5 5 7 8 8 0-10 0-20 4-29z" fill="var(--a)"/>`),
  jungle: svg("0 0 130 130", `<circle cx="65" cy="65" r="31" fill="var(--a)"/><path d="M65 6v14M65 110v14M6 65h14M110 65h14M23 23l10 10M97 97l10 10M107 23L97 33M33 97l-10 10" stroke="var(--b)" stroke-width="9" stroke-linecap="round"/>`),
  nuit: svg("0 0 130 130", `<path d="M84 12a54 54 0 1 0 34 76A46 46 0 0 1 84 12z" fill="var(--a)"/><g fill="var(--b)"><circle cx="100" cy="34" r="5"/><circle cx="118" cy="58" r="3.5"/><circle cx="88" cy="58" r="3.5"/></g>`),
};
export function dessin(nom, contenu) {
  const d = document.createElement("div");
  d.className = nom;
  d.innerHTML = contenu;
  return d;
}
