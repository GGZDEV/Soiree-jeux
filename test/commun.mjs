// Navigateur et petit serveur communs aux tests de l'appli. SHOTS=dossier pour des captures.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import assertBase from "node:assert/strict";
export const assert = assertBase;
const { chromium } = createRequire(import.meta.url)("playwright");
const types = { html: "text/html", js: "text/javascript", css: "text/css", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", json: "application/json" };
const srv = createServer(async (q, r) => { const f = q.url.split("?")[0].slice(1) || "index.html"; try { const d = await readFile(new URL("../app/" + f, import.meta.url)); r.writeHead(200, { "Content-Type": types[f.split(".").pop()] }); r.end(d); } catch { r.writeHead(404).end(); } }).listen(0);
export const S = process.env.SHOTS;
export const base = `http://localhost:${srv.address().port}/`;
export const nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { window.simulerClaude = async (p) => p.includes('"titre"') ? { titre: "Soirée cinéma", quiz: [{ mode: "qcm", q: "Qui a réalisé Titanic ?", choix: ["Spielberg", "Cameron", "Lucas", "Besson"], bonne: 1 }], calories: [{ q: "Pop-corn, 50 g ?", reponse: 190 }] } : [{ mode: "libre", q: "Question générée ?", reponse: "Oui" }, { mode: "qcm", q: "Autre ?", choix: ["A", "B", "C", "D"], bonne: 2 }]; });
export const erreurs = [];
export const page = async (h, w, ht) => { const p = await ctx.newPage(); p.on("pageerror", (e) => erreurs.push(h + " " + e.message)); p.setDefaultTimeout(6000); await p.setViewportSize({ width: w, height: ht }); await p.goto(base + (h.startsWith("?") ? h : "?simulation" + h)); return p; };
export const photo = (p, n, o) => S && p.screenshot({ path: `${S}/${n}.png`, ...o });
export const texte = (p, sel, t) => p.locator(sel, { hasText: t }).first().waitFor();
export const debord = async (p, n) => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "débordement " + n);

/** Installe la soirée d'exemple, qui contient les sept jeux. */
export const poserExemple = (p) => p.evaluate(async () => { const J = await import("./jeux.js"), s = J.exemple(); localStorage["doc-soirees/" + s.id] = JSON.stringify(s); location.reload(); }).catch(() => {}).then(() => p.waitForTimeout(500));
export async function finir(nom) { assert.deepEqual(erreurs, []); await nav.close(); srv.close(); console.log("OK, " + nom); }
