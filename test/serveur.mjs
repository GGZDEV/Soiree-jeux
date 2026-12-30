// Le vrai serveur : accès, fichiers, temps réel entre un ordinateur, une TV et un téléphone séparés, redémarrage.
// Contre un site déjà lancé : BASE=http://…/ MOT_DE_PASSE=… RELANCER="docker restart …" node test/serveur.mjs
import assert from "node:assert/strict";
import { spawn, execSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");

process.on("exit", () => proc?.kill());
let base = process.env.BASE, mdp = process.env.MOT_DE_PASSE, port = 0, proc;
const dossier = base ? null : mkdtempSync(join(tmpdir(), "soiree-"));
async function lancer() {
  proc = spawn(process.execPath, [new URL("../serveur/serveur.mjs", import.meta.url).pathname], { env: { ...process.env, DONNEES: dossier, PORT: port }, stdio: ["ignore", "pipe", "inherit"] });
  port = Number(/port (\d+)/.exec(String(await new Promise((ok) => proc.stdout.once("data", ok))))[1]);
}
if (!base) { await lancer(); base = `http://localhost:${port}/`; mdp = readFileSync(join(dossier, "mot-de-passe"), "utf8").trim(); }
const relancer = async () => { if (dossier) { proc.kill(); await new Promise((ok) => proc.once("exit", ok)); await lancer(); } else if (process.env.RELANCER) execSync(process.env.RELANCER); };
const Origin = new URL(base).origin;
const demander = (c, o = {}) => fetch(base + c, { ...o, headers: { Origin, ...o.headers } });

// Sans mot de passe : rien d'autre que la page de connexion
const accueil = await demander(""); assert.equal(accueil.status, 200); assert.match(await accueil.text(), /<title>Soirée jeux<\/title>[^]*Mot de passe/);
for (const c of ["main.js", "donnees/banque.json", "api/flux?page=abcdefgh", "medias/" + "a".repeat(24), "index.html"]) assert.equal((await demander(c)).status, 401, c);
assert.equal((await demander("api/doc/live/etat", { method: "PUT", body: "{}" })).status, 401);
assert.equal((await demander("", { headers: { Cookie: "soiree=9999999999.abc" } })).headers.get("cache-control"), "no-store");
const connecter = (motDePasse, headers) => demander("api/connexion", { method: "POST", body: JSON.stringify({ motDePasse }), headers });
assert.equal((await connecter(mdp, { Origin: "https://ailleurs.example" })).status, 403);
for (let i = 0; i < 10; i++) assert.equal((await connecter("faux", { "X-Forwarded-For": "203.0.113.9" })).status, 403);
assert.equal((await connecter(mdp, { "X-Forwarded-For": "203.0.113.9" })).status, 429);
const entree = await connecter(mdp, { "X-Forwarded-Proto": "https" }); assert.equal(entree.status, 200);
assert.match(entree.headers.get("set-cookie"), /HttpOnly; SameSite=Lax; Secure$/);
const Cookie = entree.headers.get("set-cookie").split(";")[0], avec = (c, o = {}) => demander(c, { ...o, headers: { Cookie, ...o.headers } });

// Fichiers du site, chemins et documents
assert.match((await avec("main.js")).headers.get("content-type"), /^text\/javascript/);
assert.equal((await avec("..%2fpackage.json")).status, 404);
assert.equal((await avec("medias/..%2fmot-de-passe")).status, 404);
assert.equal((await avec("api/doc/soirees/..%2f..%2fx", { method: "PUT", body: "{}" })).status, 404);
assert.equal((await avec("api/doc/live/etat", { method: "PUT", body: "{" })).status, 400);
assert.equal((await avec("api/doc/live/etat", { method: "PUT", body: "{}", headers: { Origin: "https://ailleurs.example" } })).status, 403);
assert.equal((await avec("api/doc/soirees/enorme", { method: "PUT", body: JSON.stringify(["x".repeat(4.3e6)]) })).status, 413);

// Fichiers envoyés
assert.equal((await avec("api/medias", { method: "POST", body: "<svg xmlns='http://www.w3.org/2000/svg'/>" })).status, 415);
const mp3 = readFileSync(new URL("extrait-test.mp3", import.meta.url));
const { id } = await (await avec("api/medias", { method: "POST", body: mp3 })).json();
const lu = await avec("medias/" + id); assert.equal(lu.headers.get("content-type"), "audio/mpeg"); assert.deepEqual(Buffer.from(await lu.arrayBuffer()), mp3);
const bout = await avec("medias/" + id, { headers: { Range: "bytes=10-19" } });
assert.equal(bout.status, 206); assert.equal(bout.headers.get("content-range"), `bytes 10-19/${mp3.length}`); assert.deepEqual(Buffer.from(await bout.arrayBuffer()), mp3.subarray(10, 20));
assert.equal((await demander("medias/" + id)).status, 401);

// Trois appareils séparés
const nav = await chromium.launch(), erreurs = [];
async function appareil(ancre, taille) {
  const ctx = await nav.newContext({ viewport: taille }), p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.on("pageerror", (e) => erreurs.push(ancre + " " + e.message)); p.on("console", (m) => /Content Security Policy/.test(m.text()) && erreurs.push(ancre + " " + m.text()));
  await p.goto(base + ancre); await p.fill("#mdp", mdp); await p.click("button"); await p.waitForSelector("#liste", { state: "attached" });
  return p;
}
const pc = await appareil("", { width: 1440, height: 900 }), tv = await appareil("#tv", { width: 1280, height: 720 }), tel = await appareil("#telecommande", { width: 390, height: 844 });
assert.equal(new URL(tel.url()).hash, "#telecommande");
await tv.click("#activer");
const soiree = await pc.evaluate(async () => {
  const P = await import("./plateforme.js"), J = await import("./jeux.js"), s = J.exemple();
  s.titre = "Soirée du serveur"; P.sauverSoiree(s); P.lancer(s.id); return s.id;
});
await pc.locator("#liste", { hasText: "Soirée du serveur" }).waitFor();
await tel.locator("#telecommande", { hasText: "TV reliée" }).waitFor();
const image = await pc.evaluate(async () => {
  const P = await import("./plateforme.js"), c = document.createElement("canvas"); c.width = c.height = 8; c.getContext("2d").fillRect(0, 0, 8, 8);
  const m = await P.envoyerMedia(new File([await new Promise((ok) => c.toBlob(ok))], "a.png", { type: "image/png" }));
  const i = new Image(); i.src = P.urlMedia(m); await i.decode(); return i.naturalWidth;
});
assert.equal(image, 8);
const morceau = await pc.evaluate(async (b) => (await (await import("./plateforme.js")).garderAudio(new File([Uint8Array.from(b)], "a.mp3", { type: "audio/mpeg" }))).id, [...mp3]);
assert.equal(await tv.evaluate(async (i) => (await (await import("./plateforme.js")).lireAudio(i)).size, morceau), mp3.length);

const lirePartie = (p) => p.evaluate((i) => new Promise(async (ok) => (await import("./plateforme.js")).ecouterPartie(i, ok)), soiree);
await tel.evaluate(async (i) => { const P = await import("./plateforme.js"); P.sauverPartie(i, { ecran: "noir" }); }, soiree);
await tv.waitForTimeout(500); assert.equal((await lirePartie(tv)).ecran, "noir");
await tv.evaluate(async () => { const P = await import("./plateforme.js"); window.recues = []; P.sur("cmd", (c) => window.recues.push(c.t)); });
await tel.evaluate(async () => { const P = await import("./plateforme.js"); await Promise.all([P.commander({ t: "chrono", s: 5 }), P.commander({ t: "stopchrono" })]); });
await tv.waitForFunction(() => window.recues.join() === "chrono,stopchrono");

// Redémarrage en pleine partie : les pages se relient seules et rien n'est perdu
if (dossier || process.env.RELANCER) {
  await relancer(); await tel.waitForTimeout(1000);
  await tel.locator("#telecommande", { hasText: "TV reliée" }).waitFor();
  assert.equal((await lirePartie(tel)).ecran, "noir");
  await tel.evaluate(async (i) => { const P = await import("./plateforme.js"); P.sauverPartie(i, { ecran: "scores" }); }, soiree);
  await tv.waitForTimeout(500); assert.equal((await lirePartie(tv)).ecran, "scores");
  // Réseau coupé : une écriture faite entre-temps part au retour
  await tel.context().setOffline(true); await tel.evaluate(async (i) => { const P = await import("./plateforme.js"); P.sauverPartie(i, { ecran: "noir" }); }, soiree);
  await tel.waitForTimeout(500); await tel.context().setOffline(false);
  await tv.waitForTimeout(4000); assert.equal((await lirePartie(tv)).ecran, "noir");
}
await tv.close(); await tel.locator("#telecommande", { hasText: "TV absente" }).waitFor();
if (process.env.SHOTS) await pc.screenshot({ path: process.env.SHOTS + "/serveur-pc.png" });
await pc.evaluate(async (i) => { await (await import("./plateforme.js")).supprimerSoiree(i); }, soiree);
await tel.waitForFunction(() => !document.body.textContent.includes("Soirée du serveur"));
assert.deepEqual(erreurs, []);
await nav.close(); proc?.kill(); if (dossier) rmSync(dossier, { recursive: true });
console.log("OK, serveur");
