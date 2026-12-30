import { DurableObject } from "cloudflare:workers";
import type { Env } from "./index";

/** Un rôle « player » pourra s'ajouter ici, avec sa propre vue dans viewFor(). */
type Role = "tv" | "remote";
type Step = "lobby" | "question" | "reveal";

interface RoomState {
  code: string;
  step: Step;
  audio: { id: string; name: string; type: string; size: number; chunks: number } | null;
}

interface TvStatus {
  unlocked: boolean;
  sound: string;
  detail: string;
  browser: string;
  screen: string;
}

interface Attachment {
  role: Role;
  since: number;
  tv?: TvStatus;
}

const QUESTION = { text: "Combien de kcal dans un croissant ?", answer: "240 kcal" };
const CHUNK = 1024 * 1024; // une valeur stockée est limitée à 2 Mo
const MAX_AUDIO = 15 * 1024 * 1024;
const KEEP_MS = 7 * 24 * 3600 * 1000;

/** Seul endroit qui décide de ce que chaque écran reçoit : la TV n'a la réponse qu'à la révélation. */
function viewFor(role: Role, state: RoomState) {
  const base = { t: "state" as const, code: state.code, step: state.step };
  if (role === "remote") {
    return { ...base, question: QUESTION.text, answer: QUESTION.answer, audio: state.audio };
  }
  return {
    ...base,
    question: state.step === "lobby" ? null : QUESTION.text,
    answer: state.step === "reveal" ? QUESTION.answer : null,
  };
}

/** Réponse avec gestion de Range, indispensable pour démarrer un extrait au milieu d'un morceau. */
export function serveBytes(data: ArrayBuffer, type: string, request: Request): Response {
  const size = data.byteLength;
  const headers = new Headers({ "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" });
  const range = request.headers.get("Range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range || (!range[1] && !range[2])) return new Response(data, { headers });
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  return new Response(data.slice(start, end + 1), { status: 206, headers });
}

export class Room extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  private load() {
    return this.ctx.storage.get<RoomState>("state");
  }

  private async save(state: RoomState) {
    await this.ctx.storage.put("state", state);
    await this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
    this.broadcast(state);
  }

  async create(code: string): Promise<boolean> {
    if (await this.load()) return false;
    await this.save({ code, step: "lobby", audio: null });
    return true;
  }

  async alarm() {
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
    else await this.ctx.storage.deleteAll();
  }

  async fetch(request: Request): Promise<Response> {
    const state = await this.load();
    if (!state) return new Response("Partie introuvable", { status: 404 });
    const url = new URL(request.url);

    if (url.pathname.endsWith("/ws")) {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket attendu", { status: 426 });
      return this.openSocket(url.searchParams.get("role") === "tv" ? "tv" : "remote", state);
    }
    if (url.pathname.endsWith("/audio")) {
      return request.method === "PUT" ? this.upload(request, state) : this.audio(request, state);
    }
    return Response.json({ code: state.code });
  }

  private openSocket(role: Role, state: RoomState): Response {
    if (role === "tv") {
      for (const old of this.ctx.getWebSockets("tv")) old.close(4000, "Remplacée par un autre écran");
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment({ role, since: Date.now() } satisfies Attachment);
    server.send(JSON.stringify(viewFor(role, state)));
    this.sendTvStatus();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string" || raw.length > 4000) return;
    let msg: any;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== "object") return;
    const me = ws.deserializeAttachment() as Attachment;

    if (me.role === "tv") {
      if (msg.t === "ack") this.send("remote", { t: "ack", id: msg.id });
      if (msg.t === "status") {
        me.tv = {
          unlocked: msg.unlocked === true,
          sound: String(msg.sound), detail: String(msg.detail),
          browser: String(msg.browser), screen: String(msg.screen),
        };
        ws.serializeAttachment(me);
        this.sendTvStatus();
      }
      return;
    }

    if (msg.t === "step" && ["lobby", "question", "reveal"].includes(msg.step)) {
      const state = await this.load();
      if (state) await this.save({ ...state, step: msg.step });
    }
    if (msg.t === "play") {
      const state = await this.load();
      const own = msg.source === "mp3" ? state?.audio : null;
      if (!state || (msg.source === "mp3" && !own)) return;
      this.send("tv", {
        t: "play",
        url: own ? `/api/rooms/${state.code}/audio?v=${own.id}` : "/api/sample",
        start: Math.max(0, Number(msg.start) || 0),
        duration: Math.min(600, Math.max(1, Number(msg.duration) || 10)),
      });
    }
    if (msg.t === "stop") this.send("tv", { t: "stop" });
    this.send("tv", { t: "ping", id: msg.id });
  }

  webSocketClose(ws: WebSocket) {
    this.sendTvStatus(ws);
  }

  webSocketError(ws: WebSocket) {
    this.sendTvStatus(ws);
  }

  private async upload(request: Request, state: RoomState): Promise<Response> {
    if (Number(request.headers.get("Content-Length")) > MAX_AUDIO) return new Response("Fichier trop lourd (15 Mo maximum)", { status: 413 });
    const data = await request.arrayBuffer();
    if (!data.byteLength) return new Response("Fichier vide", { status: 400 });
    if (data.byteLength > MAX_AUDIO) return new Response("Fichier trop lourd (15 Mo maximum)", { status: 413 });
    const type = request.headers.get("Content-Type") ?? "";
    if (!/^audio\/[\w.+-]+$/.test(type)) return new Response("Ce n'est pas un fichier audio", { status: 415 });

    const id = crypto.randomUUID();
    const chunks = Math.ceil(data.byteLength / CHUNK);
    for (let i = 0; i < chunks; i++) await this.ctx.storage.put(`audio:${id}:${i}`, data.slice(i * CHUNK, (i + 1) * CHUNK));
    const latest = (await this.load()) ?? state; // l'étape a pu changer pendant l'envoi
    const old = latest.audio;
    const name = decodeURIComponent(request.headers.get("X-File-Name") ?? "Morceau").slice(0, 200);
    await this.save({ ...latest, audio: { id, name, type, size: data.byteLength, chunks } });
    if (old) for (let i = 0; i < old.chunks; i++) await this.ctx.storage.delete(`audio:${old.id}:${i}`);
    return Response.json({ ok: true });
  }

  private async audio(request: Request, state: RoomState): Promise<Response> {
    if (!state.audio) return new Response("Aucun fichier", { status: 404 });
    const { id, chunks, size, type } = state.audio;
    const all = new Uint8Array(size);
    for (let i = 0; i < chunks; i++) {
      const part = await this.ctx.storage.get<ArrayBuffer>(`audio:${id}:${i}`);
      if (!part) return new Response("Fichier incomplet", { status: 500 });
      all.set(new Uint8Array(part), i * CHUNK);
    }
    return serveBytes(all.buffer, type, request);
  }

  private send(role: Role, message: unknown) {
    const text = JSON.stringify(message);
    for (const ws of this.ctx.getWebSockets(role)) {
      try { ws.send(text); } catch { /* socket en cours de fermeture */ }
    }
  }

  private broadcast(state: RoomState) {
    this.send("tv", viewFor("tv", state));
    this.send("remote", viewFor("remote", state));
  }

  private sendTvStatus(closing?: WebSocket) {
    const tvs = this.ctx.getWebSockets("tv").filter((ws) => ws !== closing && ws.readyState === WebSocket.OPEN);
    const last = tvs.map((ws) => ws.deserializeAttachment() as Attachment).sort((a, b) => b.since - a.since)[0];
    this.send("remote", { t: "tv", connected: !!last, since: last?.since ?? null, ...last?.tv });
  }
}
