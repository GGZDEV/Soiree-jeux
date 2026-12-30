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
const SONS = {
  tambour() { for (let i = 0; i < 44; i++) souffle(i * 0.045, 0.07, 0.12 + i * 0.008, 260); souffle(2.05, 0.9, 0.9, 3000); },
  tada() { [392, 523, 659].forEach((f, i) => note(f, i * 0.1, 0.18)); [523, 659, 784, 1047].forEach((f) => note(f, 0.32, 1.1, { v: 0.13 })); },
  buzzer() { note(150, 0, 0.7, { type: "sawtooth", v: 0.22 }); note(143, 0, 0.7, { type: "sawtooth", v: 0.22 }); },
  bravo() { for (let i = 0; i < 150; i++) souffle(Math.random() * 2.4, 0.05, 0.25 * Math.random(), 900 + Math.random() * 1800); },
  passage() { note(300, 0, 0.22, { v: 0.12, vers: 900 }); },
  tic() { note(1000, 0, 0.06, { v: 0.1 }); },
};
export function jouer(nom) { if (actif()) SONS[nom]?.(); }
