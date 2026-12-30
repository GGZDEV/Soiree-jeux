// Les gestes de l'atelier : glisser, écrire sur la page, éléments libres, styles, annuler, aperçu.
import { assert, page, photo, texte, debord, finir, ctx } from "./commun.mjs";
const pc = await page("", 1440, 1500);
await pc.click("text=Apéro en famille"); await texte(pc, ".pages", "tartiflette");
const ordre = () => pc.$$eval(".page[data-item]", (l) => l.map((p) => p.getAttribute("aria-label").slice(0, 24)));
const jeux = () => pc.$$eval("section.jeu", (l) => l.map((s) => s.querySelector(".titrejeu").textContent + ":" + s.querySelectorAll(".page").length));
const centre = async (l) => { await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
const glisser = async (de, vers, dy = 0) => { const [x, y] = await centre(de); await pc.mouse.move(x, y); await pc.mouse.down(); await pc.mouse.move(x + 8, y + 8, { steps: 3 }); const b = await vers.boundingBox(); await pc.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + dy, { steps: 8 }); return () => pc.mouse.up(); };
const p = (n) => pc.locator(".page[data-item]").nth(n);
// Réordonner dans un jeu
const avant = await ordre(); let lacher = await glisser(p(0), p(2), 20); await pc.waitForSelector(".trait:not([hidden])"); await photo(pc, "glisse"); await lacher();
assert.deepEqual((await ordre()).slice(0, 3), [avant[1], avant[2], avant[0]]);
// Échap annule le geste
const o2 = await ordre(); await glisser(p(0), p(2), 20); await pc.keyboard.press("Escape"); await pc.mouse.up(); assert.deepEqual(await ordre(), o2);
// Annuler puis rétablir
await pc.waitForTimeout(600); await pc.click("[aria-label=Annuler]"); assert.deepEqual(await ordre(), avant); await pc.click("[aria-label=Rétablir]"); assert.deepEqual(await ordre(), o2);
// Déposer une page dans un autre type de jeu crée un nouveau jeu à cet endroit
await (await glisser(p(3), pc.locator("section.jeu").nth(1).locator(".page").first(), -20))(); assert.deepEqual((await jeux()).slice(0, 2), ["Culture générale:4", "Combien de calories ?:3"]);
await (await glisser(p(0), p(6), 20))(); assert.equal((await jeux())[2], "Culture générale:1"); await pc.waitForTimeout(600); await pc.keyboard.press("Control+z"); assert.equal((await jeux()).length, 4);
// Déplacer un jeu entier
await (await glisser(pc.locator(".titrejeu").nth(1), pc.locator("section.jeu").nth(0), -180))(); assert.equal((await jeux())[0], "Combien de calories ?:3");
// Glisser un modèle depuis la galerie
await pc.click(".outils >> text=Page"); await pc.waitForTimeout(200); await photo(pc, "galerie"); await (await glisser(pc.locator(".modele:has-text('Calories')"), p(0), -20))(); assert.equal((await jeux())[0], "Combien de calories ?:4"); await texte(pc, ".page[aria-current=true]", "banane");
// Sticker : poser, déplacer avec aimantation au centre, agrandir, supprimer
await pc.click(".outils >> text=Sticker"); await pc.click("[aria-label='Sticker 🏆']"); const st = pc.locator(".toile .libre"); await st.waitFor();
const toile = await pc.locator(".cadretv").boundingBox(); let [sx, sy] = await centre(st);
await pc.mouse.move(sx, sy); await pc.mouse.down(); await pc.mouse.move(toile.x + toile.width / 2 + 4, toile.y + toile.height * 0.3, { steps: 6 }); await pc.waitForSelector(".toile.gv"); await pc.mouse.up();
assert.equal(await st.evaluate((e) => e.style.left), "50%");
const [cx, cy] = await centre(pc.locator(".coin")); const t0 = await st.evaluate((e) => parseFloat(e.style.fontSize)); await pc.mouse.move(cx, cy); await pc.mouse.down(); await pc.mouse.move(cx + 40, cy + 40, { steps: 5 }); await pc.mouse.up(); assert((await st.evaluate((e) => parseFloat(e.style.fontSize))) > t0);
await photo(pc, "sticker"); await pc.keyboard.press("Delete"); assert.equal(await st.count(), 0);
// Texte libre visible seulement à la réponse
await pc.click(".outils >> text=Texte"); await pc.fill(".panneauoutil textarea", "Bravo !"); await pc.click(".segments >> text='Réponse'"); assert(await st.evaluate((e) => e.classList.contains("pale")));
await st.click(); await pc.keyboard.type("Bien joué"); await pc.keyboard.press("Escape"); await texte(pc, ".toile .libre", /^Bien joué$/);
// Styles
await pc.click(".onglets >> text=Style"); await pc.click(".segments >> text=Toute la soirée"); await pc.click(".motif:has-text('Pois')"); await pc.click(".segments >> text=Cette page"); await pc.click("[aria-label=Menthe]");
assert.equal(await pc.locator(".pages .mini[data-motif=pois]").count(), await pc.locator(".pages .mini").count()); assert.equal(await pc.locator(".cadretv").evaluate((e) => e.style.getPropertyValue("--f")), "#a9d3bd"); await pc.waitForTimeout(700); await photo(pc, "style");
await pc.click(".theme:has-text('Pastel')"); await pc.waitForTimeout(700); await photo(pc, "pastel");
// Écrire un nombre sur la page réponse
await pc.click(".faces >> text=Réponse"); await pc.click(".toile .reponse"); await pc.keyboard.press("Control+A"); await pc.keyboard.type("112,5"); await pc.keyboard.press("Enter"); await texte(pc, ".toile .reponse", "112,5 kcal");
// Trier les éléments du bon ordre
await pc.click(".page[aria-label^='Du plus petit']"); const poi = pc.locator(".poignee"); { const [x, y] = await centre(poi.nth(0)); const b = await poi.nth(2).boundingBox(); await pc.mouse.move(x, y); await pc.mouse.down(); await pc.mouse.move(x, b.y + b.height + 2, { steps: 8 }); await pc.mouse.up(); }
assert.equal(await pc.locator("[aria-label='Élément 3']").inputValue(), "Le Vatican");
// Déposer un fichier image sur la page
await pc.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 40; return new Promise((ok) => c.toBlob((b) => { const d = new DataTransfer(); d.items.add(new File([b], "x.png", { type: "image/png" })); const z = document.querySelector(".toile"); for (const t of ["dragover", "drop"]) z.dispatchEvent(new DragEvent(t, { dataTransfer: d, bubbles: true, cancelable: true, clientX: 700, clientY: 300 })); ok(); })); }); await pc.waitForSelector(".toile figure.media");
// Aperçu
await pc.click(".barrehaut >> text=Aperçu"); await pc.keyboard.press("ArrowRight"); await texte(pc, ".plein .suite", "La Belgique"); await pc.keyboard.press("Escape"); assert.equal(await pc.locator(".plein").count(), 0);
await texte(pc, ".etat", /^Enregistré$/); await debord(pc, "atelier");
// Au doigt : appui bref puis glissé sur la bande de pages
const mob = await page(new URL(pc.url()).hash, 390, 844); await mob.waitForTimeout(500);
const cdp = await ctx.newCDPSession(mob); await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
const ordreM = () => mob.$$eval(".page[data-item]", (l) => l.map((x) => x.dataset.item)), m0 = await ordreM(), [a, b] = [await mob.locator(".page[data-item]").nth(0).boundingBox(), await mob.locator(".page[data-item]").nth(1).boundingBox()];
const doigt = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const y = a.y + a.height / 2; await doigt("touchStart", a.x + 40, y); await mob.waitForTimeout(320); for (let i = 1; i <= 8; i++) await doigt("touchMove", a.x + 40 + ((b.x + b.width * 0.8 - a.x - 40) * i) / 8, y); await photo(mob, "doigt"); await doigt("touchEnd");
assert.deepEqual((await ordreM()).slice(0, 2), [m0[1], m0[0]]); await photo(mob, "atelier-mobile", { fullPage: true }); await debord(mob, "atelier mobile");
await finir("atelier");
