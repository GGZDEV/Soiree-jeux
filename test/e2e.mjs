// Lancer d'abord « npm run dev », puis « npm test ».
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.BASE ?? "http://localhost:8787";
const shots = process.env.SHOTS;
const browser = await chromium.launch();
const errors = [];
const watch = (p, n) => p.on("pageerror", (e) => errors.push(`${n}: ${e.message}`));
const wait = (p, id, re) => p.waitForFunction(([i, r]) => new RegExp(r).test(document.getElementById(i).textContent), [id, re], { timeout: 15000 });

const tvCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const tv = await tvCtx.newPage(); watch(tv, "tv");
const received = [];
tv.on("websocket", (s) => s.on("framereceived", (f) => received.push(String(f.payload))));
await tv.goto(base + "/tv");
await tv.waitForSelector("#code span");
const code = (await tv.textContent("#code")).trim();
if (shots) await tv.screenshot({ path: shots + "/tv-accueil.png" });

const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const remote = await phone.newPage(); watch(remote, "remote");
await remote.goto(base + "/remote");
await remote.fill("#codeInput", "ZZZZZ"); await remote.click("#join button");
await wait(remote, "joinError", "Aucune partie");
await remote.fill("#codeInput", code.toLowerCase()); await remote.click("#join button");
await wait(remote, "link", "TV reliée");
await wait(remote, "soundState", "Appuie d'abord sur OK");

await tv.keyboard.press("Enter");
await wait(remote, "dSound", "^activé");
await wait(remote, "soundState", "Son arrêté");

await remote.click("#next");
await wait(tv, "question", "croissant");
assert(await tv.isHidden("#answer"));
assert(!received.some((f) => f.includes("240")), "la réponse a fuité vers la TV");
if (shots) await remote.screenshot({ path: shots + "/telecommande.png", fullPage: true });
await tv.reload(); await wait(tv, "question", "croissant");
await wait(remote, "link", "TV reliée");
await remote.click("#next"); await wait(tv, "answer", "240");
await tv.waitForTimeout(700);
if (shots) await tv.screenshot({ path: shots + "/tv-reponse.png" });
await wait(remote, "dDelay", "ms");

await remote.click("#back"); await tv.waitForSelector("#unlock"); await tv.keyboard.press("Enter");
await wait(remote, "dSound", "^activé"); await wait(remote, "soundState", "Son arrêté");
await remote.fill("#duration", "2");
await remote.click("#play"); await wait(remote, "soundState", "départ réel à 10\\.");
await wait(remote, "soundState", "Son arrêté");

await remote.click("#useMp3");
const mp3 = Buffer.from(await (await fetch(base + "/extrait-test.mp3")).arrayBuffer());
// > 1 Mo pour vérifier le découpage
await remote.setInputFiles("#file", { name: "Été à la mer.mp3", mimeType: "audio/mpeg", buffer: Buffer.concat(Array(6).fill(mp3)) });
await wait(remote, "mp3Name", "Été à la mer");
await remote.fill("#start", "100");
await remote.click("#play"); await wait(remote, "soundState", "départ réel à (99|100)\\.");
await remote.click("#stop"); await wait(remote, "soundState", "Son arrêté");
assert(!received.some((f) => f.includes("mer")), "le titre a fuité vers la TV");

const tv2 = await (await browser.newContext()).newPage(); await tv2.goto(base + "/tv");
await tv2.waitForSelector("#code span"); await tv2.evaluate((c) => localStorage.setItem("soiree-tv-code", c), code); await tv2.reload();
await wait(tv, "messageText", "autre écran"); await wait(remote, "link", "TV reliée");
await tv2.close(); await wait(remote, "link", "TV absente");

assert.deepEqual(errors, []);
await browser.close();
console.log("OK, tous les contrôles passent");
