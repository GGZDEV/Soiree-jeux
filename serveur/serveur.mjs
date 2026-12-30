// Le serveur de Soirée jeux : sert app/, garde les soirées, relie la TV et le téléphone. Aucune dépendance.
// Temps réel : un flux d'événements (SSE) vers chaque page, de simples requêtes dans l'autre sens.
import { createServer } from "node:http";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { open, stat } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { gzipSync } from "node:zlib";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../app/", import.meta.url));
const DONNEES = process.env.DONNEES || fileURLToPath(new URL("../donnees-serveur/", import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const Mo = 1024 * 1024, DOC_MAX = 4 * Mo, MEDIA_MAX = 32 * Mo, TOTAL_MAX = 5120 * Mo, AN = 365 * 86400;
const DOCS = join(DONNEES, "documents"), MEDIAS = join(DONNEES, "medias");
for (const d of [join(DOCS, "soirees"), join(DOCS, "parties"), join(DOCS, "live"), MEDIAS]) mkdirSync(d, { recursive: true });

/** Écriture complète ou pas d'écriture : une coupure ne laisse jamais un fichier à moitié écrit. */
function ecrire(fichier, contenu) {
  const tmp = fichier + ".tmp";
  try { writeFileSync(tmp, contenu, { mode: 0o600, flush: true }); renameSync(tmp, fichier); }
  catch (e) { rmSync(tmp, { force: true }); throw e; }
}

// --- Mot de passe et connexion ---
function secret(nom, creer) {
  const f = join(DONNEES, nom);
  if (!existsSync(f)) ecrire(f, creer() + "\n");
  const v = readFileSync(f, "utf8").trim();
  if (!v) throw new Error(`Le fichier ${f} est vide : écris-y une valeur ou supprime-le.`);
  return v;
}
const lettres = "abcdefghjkmnpqrstuvwxyz23456789"; // sans caractères qui se confondent
const motDePasse = secret("mot-de-passe", () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => lettres[randomInt(lettres.length)]).join("")).join("-"));
const cle = secret("cle-session", () => randomBytes(32).toString("hex"));
const signer = (t) => createHmac("sha256", cle).update(t + "|" + motDePasse).digest("hex"); // changer le mot de passe déconnecte tout le monde
const empreinte = (t) => createHash("sha256").update(t).digest();
const egal = (a, b) => timingSafeEqual(empreinte(a), empreinte(b));
function connecte(req) {
  const [exp, sig] = (/(?:^|;\s*)soiree=([^;]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "").split(".");
  return !!sig && Number(exp) > Date.now() / 1000 && egal(sig, signer(exp));
}
const essais = new Map(); // adresse → { n, fin }
setInterval(() => { for (const [k, e] of essais) if (e.fin < Date.now()) essais.delete(k); }, 60000).unref();
// Le proxy ajoute la vraie adresse à la fin de X-Forwarded-For.
const adresse = (req) => req.headers["x-forwarded-for"]?.split(",").pop().trim() || req.socket.remoteAddress;
async function connexion(req, res) {
  const ip = adresse(req), e = essais.get(ip) ?? { n: 0, fin: Date.now() + 15 * 60000 };
  if (e.n >= 10 && e.fin > Date.now()) return json(res, 429, { message: "Trop d'essais. Réessaie dans un quart d'heure." });
  e.n++; essais.set(ip, e);
  const propose = String(JSON.parse(await corps(req, 4096))?.motDePasse ?? "").trim();
  if (!egal(propose, motDePasse)) return json(res, 403, { message: "Ce n'est pas le bon mot de passe." });
  essais.delete(ip);
  const exp = String(Math.floor(Date.now() / 1000) + AN);
  res.setHeader("Set-Cookie", `soiree=${exp}.${signer(exp)}; Path=/; Max-Age=${AN}; HttpOnly; SameSite=Lax${req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""}`);
  json(res, 200, {});
}

// --- Documents : gardés en mémoire, un fichier JSON chacun ---
const CHEMIN = /^(?:(?:soirees|parties)\/[a-z0-9]{1,40}|live\/etat)$/;
const documents = new Map(); // chemin → { v, valeur }
let version = Date.now() * 1000; // croît toujours, même après un redémarrage
for (const d of ["soirees", "parties", "live"]) for (const f of readdirSync(join(DOCS, d))) {
  const chemin = d + "/" + f.replace(/\.json$/, "");
  if (!f.endsWith(".json") || !CHEMIN.test(chemin)) continue;
  try { documents.set(chemin, { v: version, valeur: JSON.parse(readFileSync(join(DOCS, d, f), "utf8")) }); }
  catch (e) { console.error("Document illisible, ignoré :", chemin, e.message); }
}
const fichierDoc = (c) => join(DOCS, c + ".json");
function poserDoc(chemin, valeur) {
  if (valeur === undefined) { rmSync(fichierDoc(chemin), { force: true }); documents.delete(chemin); }
  else { ecrire(fichierDoc(chemin), JSON.stringify(valeur)); documents.set(chemin, { v: version + 1, valeur }); }
  diffuser("doc", { chemin, v: ++version, valeur });
  return version;
}

// --- Pages ouvertes ---
const PAGE = /^[a-z0-9]{6,40}$/;
const flux = new Map(); // page → { res, presence, vu }
const envoyer = (res, type, x) => res.write(`event: ${type}\ndata: ${JSON.stringify(x)}\n\n`);
function diffuser(type, x, sauf) { for (const [id, p] of flux) if (id !== sauf) envoyer(p.res, type, x); }
const VIE = 70000; // une page donne signe de vie toutes les 25 s
let dernierePresence = "";
function direPresences(force) {
  const peers = [...flux.values()].filter((p) => p.presence && Date.now() - p.vu < VIE).map((p) => ({ presence: p.presence }));
  const t = JSON.stringify(peers);
  if (t !== dernierePresence || force) { dernierePresence = t; diffuser("pairs", { peers }); }
}
setInterval(() => { diffuser("battement", {}); direPresences(); }, 20000).unref();
function ouvrirFlux(req, res, id) {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
  flux.get(id)?.res.end();
  const p = { res, presence: null, vu: Date.now() };
  flux.set(id, p);
  res.on("close", () => { if (flux.get(id) === p) { flux.delete(id); direPresences(); } });
  envoyer(res, "etat", { v: version, docs: [...documents].map(([chemin, d]) => ({ chemin, ...d })) });
  direPresences(true);
}

// --- Fichiers envoyés : le type est lu dans le fichier, jamais cru sur parole ---
function typeReel(b) {
  const t = b.toString("latin1");
  if (t.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (t.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (/^GIF8[79]a/.test(t)) return "image/gif";
  if (/^RIFF[^]{4}WEBP/.test(t)) return "image/webp";
  if (/^RIFF[^]{4}WAVE/.test(t)) return "audio/wav";
  if (t.slice(4, 8) === "ftyp") return /^M4[AB]/.test(t.slice(8)) ? "audio/mp4" : /^(heic|heix|mif1|avif|qt)/.test(t.slice(8)) ? null : "video/mp4";
  if (t.startsWith("\x1a\x45\xdf\xa3")) return "video/webm";
  if (t.startsWith("OggS")) return "audio/ogg";
  if (t.startsWith("fLaC")) return "audio/flac";
  if (t.startsWith("ID3")) return "audio/mpeg";
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return "audio/aac";
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return "audio/mpeg";
  return null;
}
async function debutDe(f) { const h = await open(f); try { const { buffer, bytesRead } = await h.read(Buffer.alloc(16), 0, 16, 0); return buffer.subarray(0, bytesRead); } finally { await h.close(); } }
for (const f of readdirSync(MEDIAS)) if (f.endsWith(".tmp")) rmSync(join(MEDIAS, f)); // envois interrompus
let occupation = readdirSync(MEDIAS).reduce((n, f) => n + statSync(join(MEDIAS, f)).size, 0);
class Refus extends Error { constructor(statut, message, code) { super(message); this.statut = statut; this.code = code; } }
async function recevoirMedia(req, res) {
  const id = randomBytes(12).toString("hex"), tmp = join(MEDIAS, id + ".tmp");
  let taille = 0;
  try {
    await pipeline(req, async function* (morceaux) {
      for await (const m of morceaux) {
        taille += m.length;
        if (taille > MEDIA_MAX) throw new Refus(413, "Fichier trop lourd : 32 Mo maximum.", "unsupported_type");
        if (occupation + taille > TOTAL_MAX) throw new Refus(507, "L'espace de stockage est plein.", "quota_or_state");
        yield m;
      }
    }, createWriteStream(tmp, { mode: 0o600 }));
    if (!typeReel(await debutDe(tmp))) throw new Refus(415, "Ce format de fichier n'est pas pris en charge.", "unsupported_type");
    renameSync(tmp, join(MEDIAS, id));
    occupation += taille;
  } catch (e) { rmSync(tmp, { force: true }); throw e; }
  json(res, 201, { id });
}

// --- Envoi d'un fichier, en entier ou par morceaux (Range : obligatoire pour les vidéos sur iPhone) ---
async function envoyerFichier(req, res, fichier, type, cache) {
  const s = await stat(fichier).catch(() => null);
  if (!s?.isFile()) return json(res, 404, { message: "Introuvable" });
  const etag = `"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`;
  res.setHeader("ETag", etag); res.setHeader("Cache-Control", cache); res.setHeader("Accept-Ranges", "bytes");
  if (req.headers["if-none-match"] === etag) return res.writeHead(304).end();
  let debut = 0, fin = s.size - 1, statut = 200;
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
  if (r && (r[1] || r[2]) && (!req.headers["if-range"] || req.headers["if-range"] === etag)) {
    if (r[1]) { debut = Number(r[1]); if (r[2]) fin = Math.min(fin, Number(r[2])); } else debut = Math.max(0, s.size - Number(r[2]));
    if (debut > fin) return res.writeHead(416, { "Content-Range": `bytes */${s.size}` }).end();
    statut = 206; res.setHeader("Content-Range", `bytes ${debut}-${fin}/${s.size}`);
  }
  res.writeHead(statut, { "Content-Type": type, "Content-Length": fin - debut + 1 });
  if (req.method === "HEAD" || !s.size) return res.end();
  await pipeline(createReadStream(fichier, { start: debut, end: fin }), res).catch(() => {}); // page fermée pendant l'envoi
}

// --- Fichiers du site : textes gardés compressés en mémoire, images et polices lues sur le disque ---
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webp": "image/webp", ".woff2": "font/woff2" };
const textes = new Map(), lourds = new Set();
for (const f of readdirSync(APP, { recursive: true })) {
  const chemin = f.replaceAll("\\", "/"), ext = extname(f);
  if (!TYPES[ext]) continue;
  if ([".webp", ".woff2"].includes(ext)) { lourds.add(chemin); continue; }
  const brut = readFileSync(join(APP, f));
  textes.set(chemin, { brut, gz: gzipSync(brut), type: TYPES[ext], etag: `"${empreinte(brut).toString("hex").slice(0, 20)}"` });
}
function envoyerTexte(req, res, t) {
  res.setHeader("ETag", t.etag); res.setHeader("Cache-Control", "no-cache"); res.setHeader("Vary", "Accept-Encoding");
  if (req.headers["if-none-match"]?.includes(t.etag)) return res.writeHead(304).end();
  const gz = /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
  if (gz) res.setHeader("Content-Encoding", "gzip");
  const d = gz ? t.gz : t.brut;
  res.writeHead(200, { "Content-Type": t.type, "Content-Length": d.length }); res.end(req.method === "HEAD" ? undefined : d);
}
const pageConnexion = readFileSync(new URL("connexion.html", import.meta.url), "utf8");
const scriptConnexion = createHash("sha256").update(/<script>([^]*?)<\/script>/.exec(pageConnexion)[1]).digest("base64");

const csp = (script) => ["default-src 'self'", `script-src 'self' ${script}`, "style-src 'self' 'unsafe-inline'", "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
  "img-src 'self' blob: data: https://upload.wikimedia.org https://i.ytimg.com", "media-src 'self' blob:", "connect-src 'self' https://commons.wikimedia.org https://upload.wikimedia.org",
  "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'"].join("; ");
const CSP_SITE = csp("https://www.youtube.com https://s.ytimg.com"), CSP_CONNEXION = csp(`'sha256-${scriptConnexion}'`);

function json(res, statut, x) { res.writeHead(statut, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(x)); }
async function corps(req, max) {
  const m = []; let n = 0;
  for await (const x of req) { n += x.length; if (n > max) throw new Refus(413, "Trop gros.", "invalid_argument"); m.push(x); }
  return Buffer.concat(m).toString("utf8");
}
function memeSite(req) { try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; } }

async function repondre(req, res) {
  const url = new URL(req.url, "http://x"), chemin = decodeURIComponent(url.pathname).slice(1), lecture = ["GET", "HEAD"].includes(req.method);
  res.setHeader("X-Content-Type-Options", "nosniff"); res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin"); // « no-referrer » bloquerait YouTube
  res.setHeader("Content-Security-Policy", CSP_SITE);
  if (!lecture && !memeSite(req)) return json(res, 403, { message: "Origine refusée" });
  if (chemin === "api/connexion" && req.method === "POST") return connexion(req, res);
  if (!connecte(req)) {
    if (!lecture || chemin) return json(res, 401, { message: "Connexion nécessaire" });
    res.setHeader("Content-Security-Policy", CSP_CONNEXION);
    res.writeHead(200, { "Content-Type": TYPES[".html"], "Cache-Control": "no-store" });
    return res.end(req.method === "HEAD" ? undefined : pageConnexion);
  }
  if (chemin.startsWith("api/")) {
    const quoi = chemin.slice(4), page = url.searchParams.get("page") ?? "";
    if (quoi === "flux" && req.method === "GET" && PAGE.test(page)) return ouvrirFlux(req, res, page);
    if (quoi === "session" && lecture) return json(res, 200, {});
    if (quoi === "medias" && req.method === "POST") return recevoirMedia(req, res);
    if (quoi.startsWith("doc/") && CHEMIN.test(quoi.slice(4))) {
      if (req.method === "PUT") {
        const valeur = JSON.parse(await corps(req, DOC_MAX));
        if (!valeur || typeof valeur !== "object") throw new Refus(400, "Document invalide", "invalid_argument");
        return json(res, 200, { v: poserDoc(quoi.slice(4), valeur) });
      }
      if (req.method === "DELETE") return json(res, 200, { v: poserDoc(quoi.slice(4), undefined) });
    }
    if (["presence", "commande"].includes(quoi) && req.method === "POST") {
      const p = flux.get(page), x = JSON.parse(await corps(req, 65536));
      if (!p) return json(res, 409, { message: "Page non reliée" });
      p.vu = Date.now();
      if (quoi === "presence") { p.presence = x; direPresences(); } else diffuser("cmd", x, page);
      return json(res, 200, {});
    }
    return json(res, 404, { message: "Introuvable" });
  }
  if (!lecture) return json(res, 405, { message: "Méthode refusée" });
  if (/^medias\/[a-f0-9]{24}$/.test(chemin)) {
    const f = join(DONNEES, chemin), type = existsSync(f) && typeReel(await debutDe(f));
    return type ? envoyerFichier(req, res, f, type, "private, max-age=31536000, immutable") : json(res, 404, { message: "Introuvable" });
  }
  const t = textes.get(chemin || "index.html");
  if (t) return envoyerTexte(req, res, t);
  if (lourds.has(chemin)) return envoyerFichier(req, res, join(APP, chemin), TYPES[extname(chemin)], "private, max-age=2592000");
  json(res, 404, { message: "Introuvable" });
}

const serveur = createServer((req, res) => repondre(req, res).catch((e) => {
  const plein = ["ENOSPC", "EDQUOT"].includes(e.code);
  const [statut, code] = e instanceof Refus ? [e.statut, e.code] : plein ? [507, "quota_exceeded"] : e instanceof SyntaxError || e instanceof URIError ? [400, "invalid_argument"] : [500, "erreur"];
  if (statut === 500 && !req.destroyed) console.error(req.method, req.url.split("?")[0], e);
  if (res.headersSent || res.destroyed) return res.destroy();
  if (!req.complete) res.setHeader("Connection", "close");
  json(res, statut, { code, message: e instanceof Refus ? e.message : "Le serveur n'a pas pu répondre." });
}));
serveur.listen(PORT, () => console.log(`Soirée jeux écoute sur le port ${serveur.address().port}. Mot de passe : fichier ${join(DONNEES, "mot-de-passe")}`));
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => process.exit(0)); // les écritures sont synchrones : rien n'est en attente
