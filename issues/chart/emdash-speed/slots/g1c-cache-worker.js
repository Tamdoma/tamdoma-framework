import { cache } from "cloudflare:workers";
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/purge" && request.method === "POST") {
      try { const r = await cache.purge({ tags: ["probe-tag"] }); return Response.json({ ok: true, result: r ?? null }); }
      catch (e) { return Response.json({ ok: false, error: String(e) }, { status: 500 }); }
    }
    return new Response("t=" + Date.now(), { headers: { "content-type": "text/plain", "Cloudflare-CDN-Cache-Control": "public, max-age=300, stale-while-revalidate=86400", "Cache-Tag": "probe-tag,/p" } });
  },
};
