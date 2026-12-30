import { Room, serveBytes } from "./room";
export { Room };

export interface Env {
  ASSETS: Fetcher;
  ROOMS: DurableObjectNamespace<Room>;
}

// Sans I, L, O, 0, 1 : le code doit se lire et se dicter sans erreur.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newCode(): string {
  let code = "";
  while (code.length < 5) {
    const byte = crypto.getRandomValues(new Uint8Array(1))[0];
    if (byte < 248) code += ALPHABET[byte % ALPHABET.length]; // 248 = 8 × 31, tirage uniforme
  }
  return code;
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/rooms" && request.method === "POST") {
      for (let i = 0; i < 5; i++) {
        const code = newCode();
        if (await env.ROOMS.get(env.ROOMS.idFromName(code)).create(code)) {
          return Response.json({ code });
        }
      }
      return new Response("Aucun code disponible", { status: 503 });
    }

    if (url.pathname === "/api/sample") {
      const file = await env.ASSETS.fetch(new URL("/extrait-test.mp3", url));
      return serveBytes(await file.arrayBuffer(), "audio/mpeg", request);
    }

    const match = url.pathname.match(/^\/api\/rooms\/([A-Z2-9]{5})(\/ws|\/audio)?$/);
    if (match) return env.ROOMS.get(env.ROOMS.idFromName(match[1])).fetch(request);

    return new Response("Introuvable", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
