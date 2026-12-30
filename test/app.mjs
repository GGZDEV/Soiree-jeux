// Création, génération, partie et reprise.
import { S, assert, page, photo, texte, debord, finir } from "./commun.mjs";
const pc = await page("", 1440, 900);
await texte(pc, "#liste", "Tes soirées apparaîtront ici");
// Création : on écrit directement sur la page
const taper = async (sel, t) => { await pc.click(sel); await pc.keyboard.press("Control+A"); await pc.keyboard.type(t); };
await pc.click("text=Page blanche"); await pc.fill(".titre", "Anniversaire de Léa");
await pc.click(".onglets >> text=Soirée");
for (const n of ["Léa", "Tom"]) { await pc.fill("form.rang input", n); await pc.keyboard.press("Enter"); }
await pc.click(".outils >> text=Page"); await pc.click(".modele:has-text('Quatre choix')");
await taper(".toile [data-c=q]", "Capitale de l'Italie ?");
for (const [i, v] of ["Milan", "Rome", "Turin", "Naples"].entries()) await taper(`.toile [data-c="choix.${i}"]`, v);
await pc.keyboard.press("Escape"); await pc.click(".toile [data-bonne='1']"); await texte(pc, ".toile .marque", "Rome");
await texte(pc, ".page[aria-current=true]", "Naples");
const png = Buffer.from(await pc.evaluate(() => { const c = document.createElement("canvas"); c.width = 800; c.height = 600; const x = c.getContext("2d"); x.fillStyle = "#c33"; x.fillRect(0, 0, 800, 600); x.fillStyle = "#fff"; x.beginPath(); x.arc(400, 300, 180, 0, 7); x.fill(); return c.toDataURL().split(",")[1]; }), "base64");
await pc.setInputFiles('[aria-label="Ajouter une image"]', { name: "a.png", mimeType: "image/png", buffer: png });
await pc.click(".segments >> text=Floue"); await pc.click("[aria-label='Image à droite']"); await pc.waitForSelector(".toile .scene[data-disposition=droite] .flou"); await pc.waitForTimeout(600); await photo(pc, "editeur");
// Génération dans le jeu
await pc.click(".onglets >> text=Claude"); await pc.fill("#editeur .generer input", "Italie"); await pc.click("#editeur .generer .primaire");
await texte(pc, ".pages", "Question générée ?"); await texte(pc, ".alerte", "vérifie la réponse"); assert.equal(await pc.locator(".page[data-item]").count(), 3);
await texte(pc, ".etat", /^Enregistré$/);
const accueil = () => pc.click(".barrehaut [aria-label='Mes soirées']");
await accueil(); await texte(pc, ".carte", "1 jeu, 3 questions, 2 joueurs");
// Rechargement : tout est conservé
await pc.reload(); await texte(pc, ".carte", "Anniversaire de Léa");
await pc.click("text=Avec Claude"); await pc.fill("#themeSoiree", "cinéma"); await pc.click("#liste .generer .primaire");
await pc.waitForFunction(() => document.querySelector(".titre").value === "Soirée cinéma"); await texte(pc, ".pages", "Pop-corn");
await accueil(); await pc.click("text=La totale"); await pc.waitForFunction(() => document.querySelector(".titre").value.includes("exemple"));
await accueil(); await texte(pc, ".soirees", "Soirée cinéma"); await pc.waitForTimeout(400); await photo(pc, "liste", { fullPage: true }); await debord(pc, "liste");

// Partie
const tv = await page("#tv", 1280, 720), tel = await page("#telecommande", 390, 844);
await texte(tv, "#ecran", "choisis ta soirée"); await tv.click("#activer"); await texte(tel, ".lien", "TV reliée");
await photo(tel, "choix");
await tel.click(".carte:has-text('exemple') >> text=Ouvrir");
await texte(tv, "#ecran", "Équipe rouge"); await tv.waitForTimeout(900); await photo(tv, "tv-accueil");
const suivant = () => tel.click(".barre .primaire");
await suivant(); await texte(tv, "#ecran", "Culture générale"); await suivant(); await texte(tv, "#ecran", "Canberra");
await tv.waitForTimeout(500); await photo(tv, "tv-question");
assert.equal(await tv.locator(".bonne").count(), 0); await texte(tel, ".secret", "B. Canberra");
await tel.click(".joueurbtn:has-text('bleue')"); await photo(tel, "tel-question", { fullPage: true }); await debord(tel, "télécommande");
await tel.click("text=/^Chrono/"); await tv.waitForSelector(".chrono:not([hidden])");
await suivant(); await texte(tv, ".bonne", "Canberra"); await texte(tv, ".joueur", "+1");
await suivant(); await suivant(); await suivant(); await texte(tv, "#ecran", "Les scores"); await suivant(); await suivant();
await texte(tv, "#ecran", "croissant");
await tel.locator(".saisie input").nth(0).pressSequentially("230"); await tel.locator(".saisie input").nth(1).pressSequentially("400"); await tel.locator(".saisie input").nth(2).pressSequentially("240");
assert(!(await tv.textContent("#ecran")).includes("240"));
await suivant(); await texte(tv, ".gagne", "Équipe verte"); await texte(tv, ".gagne", "+2"); await tv.waitForTimeout(1400); await photo(tv, "tv-proche");
// Reprise après rechargement des deux écrans
await tv.reload(); await tel.reload(); await texte(tv, ".gagne", "Équipe verte"); await texte(tel, ".barre", "Question suivante");
await tel.click("[aria-label='Ajouter un point à Équipe rouge']"); await tel.click("text=Scores à l'écran"); await texte(tv, "#ecran", "Les scores"); await tv.waitForTimeout(1500); await photo(tv, "tv-scores"); await tel.click("text=Reprendre");
const plan = tel.locator("[aria-label='Aller à une étape']");
const vers = async (t) => plan.selectOption(await plan.locator("option", { hasText: t }).first().getAttribute("value"));
await vers("qui pèse");
await texte(tv, "#ecran", "2,3 kg").catch(async (e) => { console.log(await tv.textContent("#ecran"), "|", await tel.textContent("#telecommande section")); throw e; });
await vers("plus ancien"); await texte(tv, "#ecran", "tour Eiffel");
await tel.locator(".saisie select").first().selectOption("4"); await suivant(); await texte(tv, ".suite", "1889"); await tv.waitForTimeout(2200); await photo(tv, "tv-ordre");
await vers("Classement final"); await texte(tv, "#ecran", "Classement final"); await tv.waitForTimeout(1200); await photo(tv, "tv-fin"); await texte(tv, ".scores li >> nth=0", "Équipe rouge");
// Mobile
const mob = await page("", 390, 844); await mob.waitForTimeout(400); await debord(mob, "liste mobile"); await photo(mob, "mobile-liste");
await mob.click("[aria-label='Modifier Anniversaire de Léa']"); await mob.waitForTimeout(700); await debord(mob, "éditeur mobile"); await photo(mob, "mobile");
// Suppression
await pc.bringToFront(); await pc.click("[aria-label='Actions pour Soirée cinéma']"); await pc.click(".menu >> text=Supprimer"); await pc.click("text=Supprimer définitivement"); await pc.waitForFunction(() => !document.querySelector(".soirees").textContent.includes("cinéma"));
await finir("parcours complet");
