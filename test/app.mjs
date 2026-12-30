// Parcours complet dans l'appli, avec le stockage de développement. SHOTS=dossier pour des captures.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const types = { html: "text/html", js: "text/javascript", css: "text/css" };
const srv = createServer(async (q, r) => { const f = q.url.split("?")[0].slice(1) || "index.html"; try { const d = await readFile(new URL("../app/" + f, import.meta.url)); r.writeHead(200, { "Content-Type": types[f.split(".").pop()] }); r.end(d); } catch { r.writeHead(404).end(); } }).listen(0);
const base = `http://localhost:${srv.address().port}/`, S = process.env.SHOTS;
const nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
const police = async (n) => (await readFile(new URL("../node_modules/@fontsource/" + n + "-normal.woff2", import.meta.url))).toString("base64");
const css = (await Promise.all([["Caprasimo", 400, "caprasimo/files/caprasimo-latin-400"], ["Karla", 400, "karla/files/karla-latin-400"], ["Karla", 700, "karla/files/karla-latin-700"]].map(async ([f, w, n]) => `@font-face{font-family:${f};font-weight:${w};src:url(data:font/woff2;base64,${await police(n)})}`))).join("");
await ctx.route(/googleapis/, (r) => r.fulfill({ contentType: "text/css", body: css }));
await ctx.addInitScript(() => { window.simulerClaude = async (p) => p.includes('"titre"') ? { titre: "Soirée cinéma", quiz: [{ mode: "qcm", q: "Qui a réalisé Titanic ?", choix: ["Spielberg", "Cameron", "Lucas", "Besson"], bonne: 1 }], calories: [{ q: "Pop-corn, 50 g ?", reponse: 190 }] } : [{ mode: "libre", q: "Question générée ?", reponse: "Oui" }, { mode: "qcm", q: "Autre ?", choix: ["A", "B", "C", "D"], bonne: 2 }]; });
const erreurs = [];
const page = async (h, w, ht) => { const p = await ctx.newPage(); p.on("pageerror", (e) => erreurs.push(h + " " + e.message)); p.setDefaultTimeout(6000); await p.setViewportSize({ width: w, height: ht }); await p.goto(base + h); return p; };
const photo = (p, n, o) => S && p.screenshot({ path: `${S}/${n}.png`, ...o });
const texte = (p, sel, t) => p.locator(sel, { hasText: t }).first().waitFor();
const debord = async (p, n) => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "débordement " + n);

const pc = await page("", 1440, 900);
await texte(pc, "#liste", "Aucune soirée");
// Création manuelle
await pc.click("text=Nouvelle soirée");
await pc.fill(".titre", "Anniversaire de Léa");
for (const n of ["Léa", "Tom"]) { await pc.fill("form.rang input", n); await pc.keyboard.press("Enter"); }
await pc.click("text=Ajouter un jeu"); await pc.click(".ajout button:has-text('Culture générale')");
await pc.click(".liste button.lien");
await pc.fill(".form textarea >> nth=0", "Capitale de l'Italie ?");
for (const [i, v] of ["Milan", "Rome", "Turin", "Naples"].entries()) await pc.fill(`[aria-label="Choix ${"ABCD"[i]}"]`, v);
await pc.check('[aria-label="Bon choix : B"]');
const png = Buffer.from(await pc.evaluate(() => { const c = document.createElement("canvas"); c.width = 800; c.height = 600; const x = c.getContext("2d"); x.fillStyle = "#c33"; x.fillRect(0, 0, 800, 600); x.fillStyle = "#fff"; x.beginPath(); x.arc(400, 300, 180, 0, 7); x.fill(); return c.toDataURL().split(",")[1]; }), "base64");
await pc.setInputFiles('[aria-label="Image ou vidéo de la question"]', { name: "a.png", mimeType: "image/png", buffer: png });
await pc.selectOption(".champ:has-text('Effet sur') select", "flou");
await texte(pc, "aside .tv", "Rome"); await pc.waitForTimeout(700); await photo(pc, "editeur");
// Génération dans un jeu
await pc.click(".form button.lien"); await pc.fill("#editeur .generer input", "Italie"); await pc.click("#editeur .generer .primaire");
await texte(pc, ".plan", "Question générée ?"); await texte(pc, ".plan", "À vérifier"); await photo(pc, "jeu");
await texte(pc, ".etat", /^Enregistré$/);
await pc.click("#editeur a:has-text('Mes soirées')"); await texte(pc, ".carte", "1 jeu, 3 questions, 2 joueurs");
// Rechargement : tout est conservé
await pc.reload(); await texte(pc, ".carte", "Anniversaire de Léa");
await pc.click("text=Générer une soirée"); await pc.fill("#themeSoiree", "cinéma"); await pc.click("#liste .generer .primaire");
await pc.waitForFunction(() => document.querySelector(".titre").value === "Soirée cinéma"); await texte(pc, ".plan", "Pop-corn");
await pc.click("#editeur a:has-text('Mes soirées')"); await pc.click("text=Partir d'un exemple"); await pc.waitForFunction(() => document.querySelector(".titre").value.includes("exemple"));
await pc.click("#editeur a:has-text('Mes soirées')"); await texte(pc, ".cartes", "Soirée cinéma"); await photo(pc, "liste"); await debord(pc, "liste");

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
await suivant(); await texte(tv, ".gagne", "Équipe verte"); await texte(tv, ".gagne", "+2"); await tv.waitForTimeout(700); await photo(tv, "tv-proche");
// Reprise après rechargement des deux écrans
await tv.reload(); await tel.reload(); await texte(tv, ".gagne", "Équipe verte"); await texte(tel, ".barre", "Question suivante");
await tel.click("[aria-label='Ajouter un point à Équipe rouge']"); await tel.click("text=Scores à l'écran"); await texte(tv, "#ecran", "Les scores"); await tv.waitForTimeout(1500); await photo(tv, "tv-scores"); await tel.click("text=Reprendre");
const plan = tel.locator("[aria-label='Aller à une étape']");
const vers = async (t) => plan.selectOption(await plan.locator("option", { hasText: t }).first().getAttribute("value"));
await vers("qui pèse");
await texte(tv, "#ecran", "2,3 kg").catch(async (e) => { console.log(await tv.textContent("#ecran"), "|", await tel.textContent("#telecommande section")); throw e; });
await vers("plus ancien"); await texte(tv, "#ecran", "tour Eiffel");
await tel.locator(".saisie select").first().selectOption("4"); await suivant(); await texte(tv, ".suite", "1889"); await tv.waitForTimeout(2200); await photo(tv, "tv-ordre");
await suivant(); await suivant(); await texte(tv, "#ecran", "Classement final"); await texte(tv, ".premier", "Équipe rouge");
if (S) for (const a of ["fete", "jungle", "nuit"]) {
  const [e, p] = [await page("#tv", 1280, 720), a];
  await e.evaluate((p) => { for (const k of Object.keys(localStorage)) if (k.startsWith("doc-soirees/")) { const s = JSON.parse(localStorage[k]); s.ambiance = p; localStorage[k] = JSON.stringify(s); } for (const k of Object.keys(localStorage)) if (k.startsWith("doc-parties/")) { const s = JSON.parse(localStorage[k]); const so = JSON.parse(localStorage["doc-soirees/" + k.slice(12)]); s.etape = p === "fete" ? so.jeux[1].id : p === "jungle" ? so.jeux[0].items[0].id + "/r" : "fin"; localStorage[k] = JSON.stringify(s); } }, p);
  await e.reload(); await e.waitForTimeout(3500); await photo(e, "decor-" + a); await e.close();
}
// Mobile
const ml = await page("", 390, 844); await ml.waitForTimeout(400); await debord(ml, "liste mobile"); await photo(ml, "mobile-liste");
const mob = await page("", 390, 844); await mob.click(".carte:has-text('Léa') >> text=Modifier"); await debord(mob, "éditeur mobile"); await mob.click(".noeud.item"); await mob.waitForTimeout(600); await photo(mob, "mobile"); await debord(mob, "question mobile");
await pc.bringToFront(); await pc.click(".carte:has-text('cinéma') >> text=Supprimer"); await pc.click(".danger"); await pc.waitForFunction(() => !document.querySelector(".cartes").textContent.includes("cinéma"));
assert.deepEqual(erreurs, []);
await nav.close(); srv.close(); console.log("OK, parcours complet");
