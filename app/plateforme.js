// Tout ce qui dépend de l'hébergement passe par ici. Pour changer de serveur, seul ce fichier change.
import { uid } from "./jeux.js";
const abonnes = { soirees: [], live: [], tv: [], cmd: [], etat: [], pret: [] };
const dire = (sujet, v) => abonnes[sujet].forEach((f) => f(v));
export const sur = (sujet, f) => { abonnes[sujet].push(f); return () => { abonnes[sujet] = abonnes[sujet].filter((x) => x !== f); }; };
export const services = { db: null, room: null, assets: null, sample: null, local: !window.claude };

// --- Écriture : une seule à la fois par document, la dernière version gagne ---
const files = new Map();
export function ecrireDoc(chemin, donnees) {
  const f = files.get(chemin) ?? { attente: null, encours: false };
  files.set(chemin, f);
  f.attente = structuredClone(donnees);
  dire("etat", "encours");
  if (!f.encours) vider(chemin, f);
}
async function vider(chemin, f) {
  f.encours = true;
  while (f.attente) {
    const envoi = f.attente;
    f.attente = null;
    try {
      if (!services.db) throw new Error("hors ligne");
      await services.db.doc(chemin).set(envoi);
    } catch (e) {
      f.attente ??= envoi;
      f.encours = false;
      dire("etat", e.code === "quota_exceeded" ? "plein" : e.code === "invalid_argument" ? "refuse" : "erreur");
      return;
    }
  }
  f.encours = false;
  if (![...files.values()].some((x) => x.attente || x.encours)) dire("etat", "ok");
}
export const reessayer = () => files.forEach((f, c) => { if (f.attente && !f.encours) vider(c, f); });
export const occupe = (chemin) => { const f = files.get(chemin); return !!f && (f.encours || !!f.attente); };
addEventListener("online", reessayer);

export const sauverSoiree = (s) => ecrireDoc("soirees/" + s.id, s);
export async function supprimerSoiree(id) {
  await services.db.doc("soirees/" + id).delete();
  await services.db.doc("parties/" + id).delete();
}
export const ecouterPartie = (id, f) => services.db ? services.db.doc("parties/" + id).onSnapshot((s) => { if (!occupe("parties/" + id)) f(s.exists ? s.data() : null); }, () => dire("etat", "coupe")) : () => {};
export const sauverPartie = (id, p) => ecrireDoc("parties/" + id, p);
export const lancer = (soireeId) => ecrireDoc("live/etat", { soireeId });

// --- Liaison directe ---
export const commander = (c) => services.room ? services.room.emit("cmd", c) : Promise.reject(new Error("pas de liaison"));
export const presence = (p) => services.room?.presence(p).catch(() => {});

// --- Médias ---
/** `src` : image livrée avec le site ; sinon un fichier envoyé par la personne. */
export const urlMedia = (m) => (m.src ? m.src : services.local ? localStorage["media-" + m.id] : "/_blob/" + m.id);
// Dans Claude, les images de la banque sont regroupées en lots (outils/lots.py) ; ailleurs, ce sont de simples fichiers.
let sommaire;
const lots = new Map();
async function lireLot(m) {
  const lire = (f) => fetch("images/" + f).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
  const n = (await (sommaire ??= lire("lots.json").catch((e) => { sommaire = null; throw e; })))[m.id];
  const lot = lots.get(n) ?? lire(`lot-${n}.json`); lots.delete(n); lots.set(n, lot); // le plus récent à la fin
  if (lots.size > 8) lots.delete(lots.keys().next().value);
  try { return "data:image/webp;base64," + (await lot)[m.id]; } catch (e) { lots.delete(n); throw e; }
}
/** Affiche un média dans une balise ; déclenche « error » s'il est introuvable. */
export function poserSource(el, m) {
  if (!m.src?.startsWith("images/") || !window.claude) el.src = urlMedia(m);
  else lireLot(m).then((u) => (el.src = u), () => el.dispatchEvent(new Event("error")));
  return el;
}
export const precharger = (m) => { if (m?.src) poserSource(new Image(), m); };
export async function envoyerMedia(fichier) {
  let blob = fichier;
  const video = fichier.type.startsWith("video/");
  if (video && !["video/mp4", "video/webm"].includes(fichier.type)) throw new Error("Format vidéo non pris en charge. Convertis-la en MP4.");
  if (!video) {
    if (!fichier.type.startsWith("image/")) throw new Error("Choisis une image ou une vidéo.");
    if (!["image/gif", "image/svg+xml"].includes(fichier.type)) blob = await reduire(fichier);
  }
  if (blob.size > 32 * 1024 * 1024) throw new Error("Fichier trop lourd : 32 Mo maximum.");
  if (!services.assets) throw new Error("L'envoi de fichiers n'est pas disponible ici.");
  try {
    const { id } = await services.assets.upload(blob);
    return { id, genre: video ? "video" : "image" };
  } catch (e) {
    throw new Error(e.code === "quota_or_state" ? "L'espace de stockage est plein." : e.code === "unsupported_type" ? e.message : "L'envoi a échoué. Réessaie.");
  }
}
// --- Images d'Internet : Wikimedia Commons, libre et sans clé ---
/** Une page hébergée dans Claude ne peut rien charger de l'extérieur : la recherche intégrée attend l'hébergement final. */
export const rechercheImages = !window.claude;
/** Même limite pour les vidéos YouTube. */
export const youtubePossible = !window.claude;
export async function chercherImages(texte, signal) {
  const p = new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", generator: "search", gsrnamespace: "6", gsrlimit: "24", gsrsearch: "filetype:bitmap " + texte, prop: "imageinfo", iiprop: "url|mime|extmetadata", iiurlwidth: "1280", iiextmetadatafilter: "Artist|LicenseShortName" });
  const r = await fetch("https://commons.wikimedia.org/w/api.php?" + p, { signal });
  if (!r.ok) throw new Error("La recherche a échoué. Réessaie.");
  const brut = (v) => new DOMParser().parseFromString(v ?? "", "text/html").body.textContent.trim().slice(0, 80);
  return ((await r.json()).query?.pages ?? []).sort((a, b) => a.index - b.index).flatMap((x) => {
    const i = x.imageinfo?.[0]; if (!i?.thumburl || !/^image\/(jpeg|png|webp)$/.test(i.mime)) return [];
    return { titre: x.title.replace(/^[^:]+:|\.\w+$/g, ""), url: i.thumburl, credit: [brut(i.extmetadata?.Artist?.value), brut(i.extmetadata?.LicenseShortName?.value)].filter(Boolean).join(", ") };
  });
}
export async function importerImage(image) {
  const r = await fetch(image.url).catch(() => null);
  if (!r?.ok) throw new Error("Cette image n'a pas pu être récupérée. Essaie une autre.");
  const b = await r.blob();
  return Object.assign(await envoyerMedia(new File([b], "image", { type: b.type })), image.credit ? { credit: image.credit } : {});
}
async function reduire(fichier) {
  let image;
  try { image = await createImageBitmap(fichier); } catch { throw new Error("Cette image ne peut pas être lue. Essaie en JPEG ou PNG."); }
  const k = Math.min(1, 1600 / Math.max(image.width, image.height));
  const c = document.createElement("canvas");
  c.width = Math.round(image.width * k); c.height = Math.round(image.height * k);
  c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
  const png = fichier.type === "image/png";
  return new Promise((ok, ko) => c.toBlob((b) => b ? ok(b) : ko(new Error("Image illisible.")), png ? "image/png" : "image/jpeg", 0.85));
}

// --- Morceaux : gardés dans ce navigateur, l'hébergement actuel n'accepte pas l'audio ---
function coffre(mode, action) {
  return new Promise((ok, ko) => {
    const o = indexedDB.open("soiree-audio", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("morceaux");
    o.onerror = () => ko(new Error("Ce navigateur ne permet pas de garder le fichier."));
    o.onsuccess = () => { const t = o.result.transaction("morceaux", mode), r = action(t.objectStore("morceaux")); t.oncomplete = () => { o.result.close(); ok(r.result); }; t.onerror = t.onabort = () => { o.result.close(); ko(new Error("Le fichier n'a pas pu être gardé. Libère de la place sur cet appareil.")); }; };
  });
}
export async function garderAudio(fichier) {
  if (!fichier.type.startsWith("audio/") && !/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(fichier.name)) throw new Error("Choisis un fichier audio, par exemple un MP3.");
  const id = uid();
  await coffre("readwrite", (s) => s.put(new Blob([fichier], { type: fichier.type || "audio/mpeg" }), id));
  return { id, nom: fichier.name };
}
export const lireAudio = (id) => coffre("readonly", (s) => s.get(id));

// --- Génération ---
export async function generer(prompt, signal) {
  if (!services.sample) throw new Error("La génération n'est pas disponible ici.");
  try { return await services.sample.json(prompt, { signal, cache: false }); }
  catch (e) {
    const textes = { cancelled: "", not_granted: "Tu n'as pas autorisé la page à utiliser Claude. Recharge la page pour l'accepter.", rate_limited: "Limite d'utilisation atteinte. Réessaie plus tard.", invalid_json: "La réponse était illisible. Relance la génération.", refused: "Claude a refusé cette demande. Change le thème." };
    throw new Error(textes[e.code] ?? "La génération a échoué. Réessaie.");
  }
}

// --- Démarrage ---
export async function demarrer() {
  const claude = window.claude ?? simulation();
  const prendre = (nom) => Promise.resolve(claude.use(nom)).catch(() => null);
  prendre("assets").then((a) => { services.assets = a; dire("pret"); });
  prendre("sample").then((s) => { services.sample = s; dire("pret"); });
  prendre("room").then((room) => {
    services.room = room; dire("pret");
    if (!room) return;
    room.on("cmd", (m) => { if (!m.sameTab) dire("cmd", m.data); });
    room.onPeers(({ peers }) => dire("tv", peers.map((p) => p.presence).filter((p) => p.role === "tv").sort((a, b) => b.depuis - a.depuis)[0] ?? null), () => { services.room = null; dire("tv", null); });
  });
  let recu = false;
  setTimeout(() => { if (!recu) dire("etat", "lent"); }, 10000);
  const db = await prendre("db");
  if (!db) { recu = true; dire("etat", "absent"); return; }
  services.db = db; dire("pret");
  db.collection("soirees").onSnapshot((s) => { if (!s.metadata.fromCache) { if (!recu) dire("etat", "ok"); recu = true; } dire("soirees", s.docs.map((d) => d.data())); }, () => dire("etat", "coupe"));
  db.doc("live/etat").onSnapshot((s) => dire("live", s.exists ? s.data().soireeId : null), () => dire("etat", "coupe"));
}

// Hors artefact (développement) : stockage dans ce navigateur, liaison entre onglets.
function simulation() {
  const canal = new BroadcastChannel("soiree"), moi = uid(), pairs = { [moi]: {} };
  const lire = (c) => { const v = localStorage["doc-" + c]; return v ? JSON.parse(v) : undefined; };
  const veilleurs = [], ecoutes = [], cmds = [];
  const doc = (c) => ({ id: c.split("/").pop(), exists: !!lire(c), data: () => lire(c), metadata: { fromCache: false } });
  const bouge = (c) => veilleurs.filter((v) => v.touche(c)).forEach((v) => v.dire());
  const change = (c) => { canal.postMessage({ doc: c }); bouge(c); };
  const veiller = (touche, dire) => { const v = { touche, dire }; veilleurs.push(v); setTimeout(dire); return () => veilleurs.splice(veilleurs.indexOf(v), 1); };
  const monde = () => ecoutes.forEach((f) => f({ peers: Object.values(pairs).map((presence) => ({ presence })) }));
  canal.onmessage = ({ data: m }) => {
    if (m.doc) bouge(m.doc);
    if (m.cmd) cmds.forEach((f) => f({ data: m.cmd }));
    if (m.parti) { delete pairs[m.parti]; monde(); }
    if (m.moi) { const neuf = !pairs[m.moi]; pairs[m.moi] = m.p; if (neuf) canal.postMessage({ moi, p: pairs[moi] }); monde(); }
  };
  addEventListener("pagehide", () => canal.postMessage({ parti: moi }));
  const api = {
    db: {
      doc: (c) => ({ set: async (v) => { localStorage["doc-" + c] = JSON.stringify(v); change(c); }, delete: async () => { localStorage.removeItem("doc-" + c); change(c); }, onSnapshot: (f) => veiller((x) => x === c, () => f(doc(c))) }),
      collection: (c) => ({ onSnapshot: (f) => veiller((x) => x.startsWith(c + "/"), () => f({ metadata: { fromCache: false }, docs: Object.keys(localStorage).filter((k) => k.startsWith("doc-" + c + "/")).map((k) => doc(k.slice(4))) })) }),
    },
    room: { on: (_, f) => cmds.push(f), emit: async (_, cmd) => canal.postMessage({ cmd }), presence: async (p) => { pairs[moi] = { ...pairs[moi], ...p }; canal.postMessage({ moi, p: pairs[moi] }); monde(); }, onPeers: (f) => { ecoutes.push(f); canal.postMessage({ moi, p: pairs[moi] }); setTimeout(monde); } },
    assets: { upload: (b) => new Promise((ok) => { const id = uid(), r = new FileReader(); r.onload = () => { localStorage["media-" + id] = r.result; ok({ id }); }; r.readAsDataURL(b); }) },
    sample: window.simulerClaude ? { json: window.simulerClaude } : null,
  };
  return { use: async (nom) => api[nom] };
}
