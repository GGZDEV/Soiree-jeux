// Création, génération, partie et reprise.
import { assert, poserExemple, page, photo, texte, debord, finir } from "./commun.mjs";
const pc = await page("", 1440, 900);
await texte(pc, "#liste", "Tes soirées apparaîtront ici");
// Soirée vide : on pioche dans la banque
await pc.click(".vierge"); await pc.waitForSelector(".ajout"); await pc.fill(".titre", "Anniversaire de Léa");
await pc.fill("[aria-label='Ajouter un joueur ou une équipe']", "Léa, Tom"); await pc.keyboard.press("Enter"); assert.equal(await pc.locator(".equipe").count(), 2);
await pc.click(".ajout >> nth=0"); await pc.click(".ajout >> nth=2"); assert.equal(await pc.locator(".ligneq").count(), 2); assert.equal(await pc.locator(".ajout[aria-pressed=true]").count(), 2);
await pc.click(".ajout >> nth=2"); assert.equal(await pc.locator(".ligneq").count(), 1);
await pc.fill("[aria-label='Chercher dans la banque']", "plage soleil"); await pc.click(".puces >> text='Loisirs'"); assert((await pc.locator(".ajout").count()) < 6);
await pc.click(".jeuxonglets >> text=Culture générale"); await pc.click("text=5 au hasard"); assert.equal(await pc.locator(".ligneq").count(), 6); await pc.waitForTimeout(300); await photo(pc, "banque");
// Écrire la sienne, directement sur le plateau
const taper = async (sel, t) => { await pc.click(sel); await pc.keyboard.press("Control+A"); await pc.keyboard.type(t); };
await pc.click("text=Écrire la mienne"); await taper(".toile [data-c=q]", "Capitale de l'Italie ?");
for (const [i, v] of ["Milan", "Rome", "Turin", "Naples"].entries()) await taper(`.toile [data-c="choix.${i}"]`, v);
await pc.keyboard.press("Escape"); await pc.click(".toile [data-bonne='1']"); await texte(pc, ".toile .marque", "Rome"); await texte(pc, ".ligneq[aria-current=true]", "Capitale de l'Italie");
const png = Buffer.from(await pc.evaluate(() => { const c = document.createElement("canvas"); c.width = 800; c.height = 600; const x = c.getContext("2d"); x.fillStyle = "#c33"; x.fillRect(0, 0, 800, 600); x.fillStyle = "#fff"; x.beginPath(); x.arc(400, 300, 180, 0, 7); x.fill(); return c.toDataURL().split(",")[1]; }), "base64");
await pc.setInputFiles('[aria-label="Ajouter une image"]', { name: "a.png", mimeType: "image/png", buffer: png }); await pc.click(".segments >> text=Floue"); await pc.waitForSelector(".toile .flou"); await pc.waitForTimeout(400); await photo(pc, "editeur");
await pc.click(".edition >> text=Banque");
// Coller des listes venues d'ailleurs
await pc.click(".jeuxonglets >> text=Une famille en or"); await pc.click("text=Coller une liste"); await pc.fill("[aria-label='Liste à coller']", "1. Citez un prénom de grand-mère\n- Jeannine : 34 points\n- Monique (28)\n- Simone 12\n\nQuel fruit est jaune ?\nBanane\nCitron\nAnanas"); await texte(pc, ".boite", "2 questions reconnues"); await pc.click(".boite .primaire"); await texte(pc, ".conducteur", "Citez un prénom de grand-mère"); await texte(pc, ".conducteur", "Quel fruit est jaune");
// Claude
await pc.click(".jeuxonglets >> text=Culture générale"); await pc.click("text=Demander à Claude"); await pc.fill("[aria-label=Thème]", "Italie"); await pc.click(".boite .primaire"); await texte(pc, ".conducteur", "Question générée ?"); await texte(pc, ".ligneq small", "À vérifier");
const n = await pc.locator(".ligneq").count(); await pc.waitForTimeout(500); await pc.click("[aria-label^='Retirer Question générée']"); assert.equal(await pc.locator(".ligneq").count(), n - 1); await pc.waitForTimeout(500); await pc.click("[aria-label=Annuler]"); assert.equal(await pc.locator(".ligneq").count(), n);
await texte(pc, ".etat", /^Enregistré$/); await debord(pc, "éditeur");
const accueil = () => pc.click(".barrehaut [aria-label='Mes soirées']"); await accueil(); await texte(pc, ".carte", "2 joueurs");
// Express : une heure, sans reprendre les questions déjà utilisées
await pc.click(".express >> nth=1"); await pc.waitForSelector(".ajout"); assert((await pc.locator("section.jeu").count()) >= 6); await texte(pc, ".duree", /1 h|5\d min/);
const doublons = await pc.evaluate(() => { const b = Object.keys(localStorage).filter((k) => k.startsWith("doc-soirees/")).map((k) => JSON.parse(localStorage[k]).jeux.flatMap((j) => j.items.map((i) => i.bq).filter(Boolean))); return b[0].filter((x) => b[1].includes(x)); }); assert.deepEqual(doublons, []);
// Glisser une question dans sa liste
const noms = () => pc.$$eval("section.jeu:first-of-type .ligneq", (l) => l.map((x) => x.dataset.item)), a0 = await noms(), l0 = await pc.locator(".ligneq").nth(0).boundingBox(), l2 = await pc.locator(".ligneq").nth(2).boundingBox();
await pc.mouse.move(l0.x + 60, l0.y + 12); await pc.mouse.down(); await pc.mouse.move(l0.x + 66, l0.y + 24, { steps: 3 }); await pc.mouse.move(l2.x + 60, l2.y + l2.height - 4, { steps: 8 }); await pc.mouse.up(); assert.deepEqual((await noms()).slice(0, 3), [a0[1], a0[2], a0[0]]);
await accueil(); await poserExemple(pc); await texte(pc, ".soirees", "Soirée d'exemple"); await pc.waitForTimeout(400); await photo(pc, "liste", { fullPage: true }); await debord(pc, "liste");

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
await tel.click(".joueurbtn:has-text('bleue')"); assert.equal(await tel.locator("#telecommande form, .q, [aria-label='Aller à une étape']").count(), 0); await photo(tel, "tel-question", { fullPage: true }); await debord(tel, "télécommande");
await tel.click("text=/^Chrono/"); await tv.waitForSelector(".chrono:not([hidden])");
await suivant(); await texte(tv, ".bonne", "Canberra"); await texte(tv, ".joueur", "+1");
await texte(tv, ".gains", "Équipe bleue gagne 1 point"); await tv.waitForTimeout(1500); assert.equal(await tv.locator(".gains").count(), 1); await photo(tv, "tv-gains"); await tv.waitForSelector(".gains", { state: "detached", timeout: 2000 });
await suivant(); await suivant(); await suivant(); await texte(tv, "#ecran", "Les scores"); await suivant(); await suivant();
await texte(tv, "#ecran", "croissant");
await tel.locator(".saisie input").nth(0).pressSequentially("230"); await tel.locator(".saisie input").nth(1).pressSequentially("400"); await tel.locator(".saisie input").nth(2).pressSequentially("240");
assert(!(await tv.textContent("#ecran")).includes("240"));
await suivant(); await texte(tv, ".gagne", "Équipe verte"); await texte(tv, ".gagne", "+2"); await tv.waitForTimeout(1400); await photo(tv, "tv-proche");
// Reprise après rechargement des deux écrans
await tv.reload(); await tel.reload(); await texte(tv, ".gagne", "Équipe verte"); await texte(tel, ".barre", "Question suivante");
await tv.waitForTimeout(3500); assert.equal(await tv.locator(".gains").count(), 0); // rien à annoncer après un rechargement
for (let i = 0; i < 2; i++) await tel.click("[aria-label='Ajouter un point à Équipe rouge']");
await texte(tv, ".gains", "Équipe rouge gagne 2 points"); await tel.click("[aria-label='Retirer un point à Équipe rouge']"); await tv.waitForTimeout(2800); assert.equal(await tv.locator(".gains").count(), 0);
await tel.click("text=Scores à l'écran"); await texte(tv, "#ecran", "Les scores"); await tv.waitForTimeout(2200); await photo(tv, "tv-scores"); await tel.click("text=Reprendre");
const plan = tel.locator("[aria-label='Aller à une étape']");
// « Aller à » n'existe que sur l'accueil.
const vers = async (t) => { while (!(await plan.count())) await tel.click(".barre >> text=Retour"); await plan.selectOption(await plan.locator("option", { hasText: t }).first().getAttribute("value")); };
await vers("qui pèse");
await texte(tv, "#ecran", "2,3 kg").catch(async (e) => { console.log(await tv.textContent("#ecran"), "|", await tel.textContent("#telecommande section")); throw e; });
await vers("plus ancien"); await texte(tv, "#ecran", "tour Eiffel");
await tel.locator(".saisie select").first().selectOption("4"); await suivant(); await texte(tv, ".suite", "1889"); await tv.waitForTimeout(2200); await photo(tv, "tv-ordre");
await vers("Classement final"); await texte(tv, "#ecran", "Classement final"); await tv.waitForTimeout(2200); await photo(tv, "tv-fin"); await texte(tv, ".pupitres li >> nth=0", "Équipe rouge");
// Fin de partie : retour à l'écran de départ, scores effacés, depuis le téléphone puis depuis la TV
const ouvrir = () => tel.click(".carte:has-text('exemple') >> text=Ouvrir");
const auDepart = async () => { await texte(tv, "#ecran", "choisis ta soirée"); await texte(tel, "#telecommande h2", "Choisis ta soirée"); assert(!(await tv.isVisible("#recommencer"))); await ouvrir(); await texte(tv, "#ecran", "Équipe rouge"); assert.deepEqual(await tel.locator(".score b").allTextContents(), ["0", "0", "0"]); };
await suivant(); await photo(tel, "tel-fin"); await tel.click(".barre >> text=Annuler"); await texte(tel, ".barre", "Revenir au début"); await texte(tv, "#ecran", "Classement final");
await suivant(); await suivant(); await auDepart();
await tel.click("[aria-label='Ajouter un point à Équipe rouge']"); await vers("Classement final"); await tv.click("#recommencer"); await texte(tv, "#recommencer", "Effacer les scores"); await photo(tv, "tv-fin-confirmer"); await texte(tv, "#ecran", "Classement final"); await tv.click("#recommencer"); await auDepart();
// Mobile
const mob = await page("", 390, 844); await mob.waitForTimeout(400); await debord(mob, "liste mobile"); await photo(mob, "mobile-liste"); await mob.click("[aria-label='Modifier Anniversaire de Léa']"); await mob.waitForSelector(".ajout"); await mob.waitForTimeout(500); await debord(mob, "éditeur mobile"); await photo(mob, "mobile", { fullPage: true });
await pc.bringToFront(); await pc.click("[aria-label^='Actions pour Anniversaire']"); await pc.click(".menu >> text=Supprimer"); await pc.click("text=Supprimer définitivement"); await pc.waitForFunction(() => !document.querySelector(".soirees").textContent.includes("Léa"));
await finir("parcours complet");
