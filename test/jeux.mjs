// Famille en or, carte, fausse réponse et blind test, de la création à la révélation.
import { assert, poserExemple, page, photo, texte, debord, finir } from "./commun.mjs";
import { readFile } from "node:fs/promises";
const pc = await page("", 1440, 900);
await poserExemple(pc); await pc.click("[aria-label^='Modifier']"); await texte(pc, ".conducteur", "La fausse réponse");
const page1 = (t) => pc.click(`.texteq:has-text("${t}")`);
await page1("emporte"); await pc.fill("[aria-label='Points 5']", "7"); await texte(pc, ".toile .panneau", "7"); await pc.waitForTimeout(300); await photo(pc, "ed-famille"); await pc.fill("[aria-label='Points 5']", "6");
await page1("Liberté"); await pc.fill(".edition [type=search]", "reykj"); await texte(pc, ".villes", "Reykjav"); await pc.click(".villes button"); await pc.waitForTimeout(400);
await pc.fill(".edition [type=search]", "new york"); await pc.click(".villes button >> nth=0"); await pc.waitForTimeout(700); await photo(pc, "ed-carte");
await page1("à remplacer"); await pc.fill(".champ:has-text('Titre') input >> nth=0", "La Bohème"); await pc.fill(".champ:has-text('Artiste') input >> nth=0", "Charles Aznavour");
await pc.setInputFiles('[aria-label="Fichier audio"]', { name: "extrait.mp3", mimeType: "audio/mpeg", buffer: await readFile(new URL("./extrait-test.mp3", import.meta.url)) });
await texte(pc, ".panneauoutil", "extrait.mp3"); await photo(pc, "ed-blind"); await texte(pc, ".etat", /^Enregistré$/);
await debord(pc, "éditeur");

const tv = await page("#tv", 1280, 720), tel = await page("#telecommande", 390, 844);
await tv.click("#activer"); await texte(tel, ".lien", "TV reliée"); await tel.click(".carte >> text=Ouvrir");
const plan = tel.locator("[aria-label='Aller à une étape']");
const vers = async (t) => { while (!(await plan.count())) await tel.click(".barre >> text=Retour"); await plan.selectOption(await plan.locator("option", { hasText: t }).first().getAttribute("value")); };
const suivant = () => tel.click(".barre .primaire"), clic = (sel) => tel.click(sel), pause = () => tv.waitForTimeout(900);
// Les équipes se règlent sur l'accueil, et plus une fois la partie commencée
const camp = tel.locator("[aria-label='Camp de Équipe verte']"); await camp.selectOption("b"); await vers("emporte"); assert.equal(await tel.locator("[aria-label^='Camp de']").count(), 0); await texte(tel, ".campsbtn", "Équipe bleue, Équipe verte");
while (!(await plan.count())) await clic(".barre >> text=Retour"); await photo(tel, "tel-accueil", { fullPage: true }); await debord(tel, "accueil"); await camp.selectOption("a");
// Famille en or : camps 1 et 3 contre 2, la main passe à chaque erreur
await vers("emporte"); await texte(tv, ".panneau", "1"); assert(!(await tv.textContent("#ecran")).includes("serviette")); assert(await tel.isDisabled(".cachees button >> nth=0")); await photo(tel, "tel-famille-debut", { fullPage: true });
await clic("[aria-label='Qui a la main ?'] button >> nth=0"); await texte(tv, ".camp.main", "Équipe rouge, Équipe verte");
await clic(".cachees button >> nth=0"); await texte(tv, ".panneau .bonne", "Une serviette"); await texte(tv, ".camp.main > b", "34");
await clic("button.danger"); await texte(tv, ".camp.main", "Équipe bleue"); await clic(".cachees button >> nth=1"); await clic(".cachees button >> nth=3"); await texte(tv, ".camp.main > b", "37");
for (let i = 0; i < 4; i++) await clic("button.danger"); await texte(tv, ".camp.out", "Équipe rouge"); await texte(tv, ".camp.main", "Équipe bleue");
await tv.waitForTimeout(1500); await photo(tv, "tv-famille"); await photo(tel, "tel-famille", { fullPage: true }); await debord(tel, "famille");
await clic("button.danger"); await texte(tel, "#telecommande", "Les deux équipes sont éliminées"); assert(await tel.isDisabled("button.danger"));
await suivant(); await texte(tv, ".tard", "Un parasol"); await texte(tv, ".joueur", "Équipe bleue+3"); await pause(); await photo(tv, "tv-famille-fin"); await photo(tel, "tel-famille-fin", { fullPage: true });
// Carte
await vers("Liberté"); await texte(tv, "#ecran", "Où se trouve"); assert(!(await tv.textContent("#ecran")).includes("New York"));
await tel.fill("#telecommande [type=search]", "montreal"); await clic(".villes button >> nth=0"); await texte(tel, ".joueurbtn", "km");
await tel.fill("#telecommande [type=search]", "paris"); await clic(".villes button >> nth=0");
const m = await tel.locator(".monde canvas").boundingBox(); await tel.locator(".monde canvas").scrollIntoViewIfNeeded(); await tel.locator(".monde canvas").click({ position: { x: 60, y: 60 } });
await tel.waitForFunction(() => document.querySelectorAll(".joueurbtn small").length === 3); await photo(tel, "tel-carte", { fullPage: true }); await debord(tel, "carte");
await suivant(); await texte(tv, ".reponse", "New York"); await texte(tv, ".resultats", "km"); await tv.waitForTimeout(1500); await photo(tv, "tv-carte");
// Fausse réponse
await vers("animal national"); assert.equal(await tel.locator(".saisie.haute input:visible").count(), 3); for (const [i, t] of ["Le lion", "Le corbeau", "L'aigle"].entries()) await tel.fill(`.saisie.haute:has-text("Fausse réponse ${i + 1}") input`, t);
await photo(tel, "tel-fausse", { fullPage: true }); await debord(tel, "fausse réponse"); await clic("text=Réponses inventées par les joueurs"); for (const [i, t] of ["Le chardon", "Le cerf", "Le monstre du Loch Ness"].entries()) await tel.locator("details .saisie.haute input").nth(i).fill(t);
assert(!(await tv.textContent("#ecran")).includes("cerf")); await suivant(); await texte(tv, ".props", "La licorne"); await texte(tv, ".props", "Le cerf"); for (const t of ["Le lion", "Le corbeau", "L'aigle"]) await texte(tv, ".props", t); assert(!(await tv.textContent("#ecran")).includes("vraie")); await pause(); await photo(tv, "tv-vote");
const lettre = async (t) => (await tel.locator(".legende li", { hasText: t }).textContent())[0];
await clic(`[aria-label='Équipe rouge vote ${await lettre("licorne")}']`); await clic(`[aria-label='Équipe bleue vote ${await lettre("chardon")}']`); assert(await tel.isDisabled(`[aria-label='Équipe rouge vote ${await lettre("chardon")}']`)); await photo(tel, "tel-vote", { fullPage: true });
await suivant(); await texte(tv, ".bonne", "La licorne"); await texte(tv, ".joueur", "Équipe rouge+3"); await pause(); await photo(tv, "tv-fausse");
// Blind test
await vers("Morceau 1"); await texte(tv, "#ecran", "Écoute"); assert(!(await tv.textContent("#ecran")).includes("Bohème"));
await clic("text=Lancer l'extrait"); await texte(tel, "#telecommande", "Le morceau passe sur la TV"); await pause(); await photo(tv, "tv-blind");
await clic("[aria-label='Titre trouvé par Équipe verte']"); await clic("[aria-label='Artiste trouvé par Équipe rouge']"); await photo(tel, "tel-blind", { fullPage: true });
await suivant(); await texte(tv, ".reponse", "La Bohème"); await texte(tv, ".regle", "Charles Aznavour"); await pause(); await photo(tv, "tv-blind-fin");
await suivant(); await texte(tv, "#ecran", "Les scores"); await tel.waitForFunction(() => !document.querySelector(".secret"));
await finir("quatre nouveaux jeux");
