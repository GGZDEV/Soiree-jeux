// Recherche d'images : intégrée hors de Claude (réponses simulées), par copier-coller dedans.
import { assert, poserExemple, page, photo, texte, finir, ctx } from "./commun.mjs";
const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
let demande = "";
await ctx.route("https://commons.wikimedia.org/w/api.php*", (r) => { demande = r.request().url(); r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ query: { pages: [{ index: 2, title: "Fichier:B.svg", imageinfo: [{ thumburl: "https://upload.wikimedia.org/b.png", mime: "image/svg+xml" }] }, { index: 1, title: "Fichier:Tour Eiffel.jpg", imageinfo: [{ thumburl: "https://upload.wikimedia.org/a.png", mime: "image/jpeg", extmetadata: { Artist: { value: "<a href='x'>Zoé</a><img src=x onerror=alert(1)>" }, LicenseShortName: { value: "CC BY 4.0" } } }] }] } }) }); });
await ctx.route("https://upload.wikimedia.org/*", (r) => r.fulfill({ contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: pixel }));
const pc = await page("", 1440, 900); await poserExemple(pc); await pc.click("[aria-label^='Modifier']"); await pc.click(".texteq >> nth=0"); await pc.click("text=Ajouter une image");
await pc.fill("[aria-label='Chercher une image']", "tour eiffel"); await pc.keyboard.press("Enter"); await pc.waitForSelector('.trouvees button[title="Tour Eiffel · Zoé, CC BY 4.0"]');
assert(demande.includes("gsrsearch=filetype%3Abitmap+tour+eiffel")); assert.equal(await pc.locator('.trouvees button[title*="CC BY"]').count(), 1);
await pc.click('.trouvees button[title*="CC BY"]'); await pc.waitForSelector(".toile figure.media");
// Dans Claude : liens et collage
await ctx.addInitScript(() => { if (location.search === "?claude") window.claude = { use: async () => null }; });
const cl = await page("?claude", 1440, 900); await cl.waitForTimeout(300);
await cl.evaluate(async () => { const { creerEditeur } = await import("./studio.js"), J = await import("./jeux.js"), P = await import("./plateforme.js"); P.services.assets = { upload: async () => ({ id: "x" }) }; const s = J.exemple(), el = document.getElementById("editeur"); document.getElementById("liste").hidden = true; el.replaceChildren(); el.hidden = false; creerEditeur(el, { soirees: [s], charge: true }).ouvrir(s.id); });
await cl.click(".texteq >> nth=0"); await cl.click("text=Ajouter une image"); assert.equal(await cl.locator(".panneauoutil a").count(), 3); await cl.fill("[aria-label='Chercher une image']", "chat & chien");
assert((await cl.locator(".panneauoutil a").first().getAttribute("href")).endsWith("q=chat%20%26%20chien")); await photo(cl, "image-claude");
await cl.evaluate((b64) => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], "c.png", { type: "image/png" })); document.querySelector(".coller").dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true })); }, pixel.toString("base64"));
await cl.waitForSelector(".toile figure.media", { state: "attached" }); await finir("recherche d'images");
