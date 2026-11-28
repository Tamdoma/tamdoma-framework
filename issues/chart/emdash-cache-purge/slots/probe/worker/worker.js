import { WorkerEntrypoint, cache } from "cloudflare:workers";
const page = (tag) => new Response("t=" + Date.now(), { headers: { "content-type": "text/plain", "Cloudflare-CDN-Cache-Control": "public, max-age=600", "Cache-Tag": tag } });
export default class extends WorkerEntrypoint {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/purge-ctl" && request.method === "POST") {
      try { return Response.json({ ok: true, result: await cache.purge({ tags: ["ctl"] }) }); }
      catch (e) { return Response.json({ ok: false, error: String(e && e.stack || e) }, { status: 500 }); }
    }
    if (url.pathname === "/burst" && request.method === "POST") {
      const n = Number(url.searchParams.get("n"));
      const out = [];
      for (let i = 0; i < n; i++) out.push(await cache.purge({ tags: ["burst-" + i] }));
      return Response.json(out);
    }
    if (url.pathname === "/ctl") return page("ctl");
    if (url.pathname === "/direct") return page("direct");
    if (url.pathname === "/rpc") return page("rpc");
    return new Response("not found", { status: 404 });
  }
  async scheduled(controller) {
    try {
      const direct = await cache.purge({ tags: ["direct"] });
      console.log(JSON.stringify({ message: "scheduled direct purge", result: direct }));
    } catch (e) { console.error(JSON.stringify({ message: "scheduled direct purge threw", error: String(e && e.stack || e) })); }
    try {
      const swept = await this.ctx.exports.default.sweep(controller.cron);
      console.log(JSON.stringify({ message: "scheduled rpc returned", result: swept }));
    } catch (e) { console.error(JSON.stringify({ message: "scheduled rpc threw", error: String(e && e.stack || e) })); }
  }
  async sweep(cron) {
    const result = await cache.purge({ tags: ["rpc"] });
    console.log(JSON.stringify({ message: "rpc sweep purge", cron, result }));
    return result;
  }
}
