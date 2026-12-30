const $ = (id) => document.getElementById(id);
const STORE = "soiree-remote-code";
const NEXT = {
  lobby: ["question", "Lancer la question"],
  question: ["reveal", "Révéler la réponse"],
  reveal: ["question", "Rejouer la question"],
};

let ws, code, state, tv = { connected: false }, source = "sample", retry = 1000, lastSeen = 0;
let seq = 0;
const sentAt = new Map();

function showJoin(error = "") {
  $("control").hidden = true;
  $("join").hidden = false;
  $("joinError").textContent = error;
}

function render() {
  const online = ws?.readyState === WebSocket.OPEN;
  const ready = online && tv.connected;
  $("link").textContent = !online ? "Reconnexion…" : tv.connected ? "TV reliée" : "TV absente";
  $("link").className = ready ? "ok" : "";
  if (state) {
    $("roomCode").textContent = state.code;
    $("question").textContent = state.question;
    $("answer").textContent = state.answer;
    $("next").textContent = NEXT[state.step][1];
    $("mp3Name").textContent = state.audio ? state.audio.name : "Aucun fichier envoyé";
  }
  $("next").disabled = !online;
  $("back").disabled = !online || state?.step === "lobby";
  $("play").disabled = !ready || (source === "mp3" && !state?.audio);
  $("stop").disabled = !ready;
  $("mp3Box").hidden = source !== "mp3";
  $("useSample").setAttribute("aria-pressed", source === "sample");
  $("useMp3").setAttribute("aria-pressed", source === "mp3");
  $("soundState").textContent = !tv.connected ? "" : tv.unlocked === false && tv.sound !== "erreur"
    ? "Appuie d'abord sur OK avec la télécommande de la TV pour activer le son."
    : `Son ${tv.sound ?? "inconnu"}${tv.detail ? " : " + tv.detail : ""}`;
  $("dBrowser").textContent = tv.browser ?? "–";
  $("dScreen").textContent = tv.screen ?? "–";
  $("dSound").textContent = !tv.connected ? "–" : tv.unlocked ? "activé" : "pas encore activé";
}

function send(msg) {
  if (ws?.readyState !== WebSocket.OPEN) return;
  msg.id = ++seq;
  sentAt.set(msg.id, performance.now());
  ws.send(JSON.stringify(msg));
}

async function connect() {
  let res;
  try { res = await fetch(`/api/rooms/${code}`); } catch { return again(); }
  if (res.status === 404) {
    localStorage.removeItem(STORE);
    return showJoin("Aucune partie avec ce code. Vérifie les lettres affichées sur la TV.");
  }
  if (!res.ok) return again();
  localStorage.setItem(STORE, code);
  history.replaceState(null, "", "#" + code);
  $("join").hidden = true;
  $("control").hidden = false;

  const socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/rooms/${code}/ws?role=remote`);
  ws = socket;
  lastSeen = Date.now();
  socket.onopen = () => { retry = 1000; render(); };
  socket.onmessage = ({ data }) => {
    lastSeen = Date.now();
    if (data === "pong") return;
    const msg = JSON.parse(data);
    if (msg.t === "state") state = msg;
    if (msg.t === "tv") tv = msg;
    if (msg.t === "ack" && sentAt.has(msg.id)) {
      $("dDelay").textContent = Math.round(performance.now() - sentAt.get(msg.id)) + " ms";
      sentAt.clear();
    }
    render();
  };
  socket.onclose = () => { if (ws === socket) again(); };
  render();
}

let timer;
function again() {
  render();
  clearTimeout(timer);
  timer = setTimeout(connect, retry);
  retry = Math.min(retry * 2, 10000);
}

function reconnectNow() {
  clearTimeout(timer);
  const old = ws;
  ws = undefined;
  old?.close();
  connect();
}

setInterval(() => {
  if (ws?.readyState !== WebSocket.OPEN) return;
  if (Date.now() - lastSeen > 45000) reconnectNow(); else ws.send("ping");
}, 15000);

// Au réveil du téléphone, la connexion est souvent morte sans que le navigateur le signale.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !code || $("control").hidden) return;
  if (ws?.readyState !== WebSocket.OPEN || Date.now() - lastSeen > 20000) reconnectNow();
});

$("join").onsubmit = (e) => {
  e.preventDefault();
  code = $("codeInput").value.trim().toUpperCase();
  if (!/^[A-Z2-9]{5}$/.test(code)) return showJoin("Le code compte 5 lettres ou chiffres.");
  connect();
};
$("next").onclick = () => send({ t: "step", step: NEXT[state.step][0] });
$("back").onclick = () => send({ t: "step", step: "lobby" });
$("useSample").onclick = () => { source = "sample"; render(); };
$("useMp3").onclick = () => { source = "mp3"; render(); };
$("play").onclick = () => send({ t: "play", source, start: +$("start").value, duration: +$("duration").value });
$("stop").onclick = () => send({ t: "stop" });
$("leave").onclick = () => { localStorage.removeItem(STORE); location.replace("/remote"); };
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file) return;
  $("mp3Name").textContent = "Envoi en cours…";
  try {
    const res = await fetch(`/api/rooms/${code}/audio`, {
      method: "PUT", body: file,
      headers: { "Content-Type": file.type.split(";")[0] || "audio/mpeg", "X-File-Name": encodeURIComponent(file.name) },
    });
    if (!res.ok) $("mp3Name").textContent = await res.text();
  } catch {
    $("mp3Name").textContent = "Envoi interrompu. Vérifie ta connexion et réessaie.";
  }
  $("file").value = "";
};

code = (location.hash.slice(1) || localStorage.getItem(STORE) || "").toUpperCase();
if (/^[A-Z2-9]{5}$/.test(code)) connect(); else showJoin();
