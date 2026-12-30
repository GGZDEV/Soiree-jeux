// Sons fabriqués par le navigateur : aucun fichier à charger.
let ctx;
export function activer() { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); return ctx.resume(); }
export const actif = () => ctx?.state === "running";
function note(f, t, d, { type = "triangle", v = 0.2, vers } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), d0 = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, d0);
  if (vers) o.frequency.exponentialRampToValueAtTime(vers, d0 + d);
  g.gain.setValueAtTime(0.0001, d0); g.gain.linearRampToValueAtTime(v, d0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, d0 + d);
  o.connect(g).connect(ctx.destination); o.start(d0); o.stop(d0 + d + 0.05);
}
function souffle(t, d, v, f = 1200) {
  const b = ctx.createBuffer(1, ctx.sampleRate * d, ctx.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createBiquadFilter(), d0 = ctx.currentTime + t;
  s.buffer = b; p.type = "bandpass"; p.frequency.value = f; g.gain.setValueAtTime(v, d0); g.gain.exponentialRampToValueAtTime(0.0001, d0 + d);
  s.connect(p).connect(g).connect(ctx.destination); s.start(d0);
}
// --- Extraits musicaux ---
const lecteur = new Audio();
let tour = 0, fin, adresse;
/** Joue un extrait et raconte ce qui se passe à `dire`. */
export async function extrait(lire, { debut = 0, duree = 20 }, dire) {
  const moi = ++tour; clearTimeout(fin); lecteur.pause(); dire("chargement");
  try {
    const blob = await lire();
    if (moi !== tour) return;
    if (!blob) return dire("absent");
    if (adresse) URL.revokeObjectURL(adresse);
    lecteur.src = adresse = URL.createObjectURL(blob); lecteur.volume = 1;
    await new Promise((ok, ko) => { lecteur.onloadedmetadata = ok; lecteur.onerror = () => ko(new Error("illisible")); });
    if (moi !== tour) return;
    if (debut >= lecteur.duration) return dire("depasse");
    lecteur.currentTime = debut;
    await lecteur.play();
    if (moi !== tour) return;
    dire("lecture");
    const arret = () => { if (moi === tour) { tour++; clearTimeout(fin); lecteur.pause(); dire(""); } };
    lecteur.onended = arret;
    fin = setTimeout(() => { let v = 1; const baisse = setInterval(() => { if (moi !== tour) return clearInterval(baisse); v -= 0.1; if (v <= 0) { clearInterval(baisse); arret(); } else lecteur.volume = v; }, 60); }, Math.max(1, duree) * 1000);
  } catch (e) { if (moi === tour) dire(e.name === "NotAllowedError" ? "bloque" : "illisible"); }
}
export function couperExtrait(dire) { tour++; clearTimeout(fin); lecteur.pause(); dire(""); }

const SONS = {
  generique() {
    [[0, [262, 330, 392]], [0.16, [262, 330, 392]], [0.32, [349, 440, 523]], [0.64, [392, 494, 587, 784]]].forEach(([t, acc], i) => acc.forEach((f) => { note(f, t, i === 3 ? 1.5 : 0.18, { type: "sawtooth", v: 0.055 }); note(f / 2, t, i === 3 ? 1.5 : 0.18, { v: 0.09 }); }));
    [0, 0.16, 0.32, 0.64].forEach((t) => { note(110, t, 0.22, { type: "sine", v: 0.4, vers: 42 }); souffle(t, 0.12, 0.3, 4000); }); souffle(0.64, 1.4, 0.35, 6500);
  },
  ding() { note(784, 0, 0.5, { v: 0.16 }); note(1175, 0.07, 0.7, { v: 0.12 }); },
  tambour() { for (let i = 0; i < 44; i++) souffle(i * 0.045, 0.07, 0.12 + i * 0.008, 260); souffle(2.05, 0.9, 0.9, 3000); },
  tada() { [392, 523, 659].forEach((f, i) => note(f, i * 0.1, 0.18)); [523, 659, 784, 1047].forEach((f) => note(f, 0.32, 1.1, { v: 0.13 })); },
  buzzer() { note(150, 0, 0.7, { type: "sawtooth", v: 0.22 }); note(143, 0, 0.7, { type: "sawtooth", v: 0.22 }); },
  bravo() { for (let i = 0; i < 150; i++) souffle(Math.random() * 2.4, 0.05, 0.25 * Math.random(), 900 + Math.random() * 1800); },
  passage() { note(300, 0, 0.22, { v: 0.12, vers: 900 }); },
  roule() { note(1400, 0, 0.03, { type: "square", v: 0.03 }); },
  tic() { note(1000, 0, 0.06, { v: 0.1 }); },
};
export function jouer(nom) { if (actif()) SONS[nom]?.(); }
