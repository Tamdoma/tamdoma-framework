// G1c charting probe: does the cacheCloudflare header contract cache on workers.dev, with and without the Workers `cache` block, and does cache.purge by tag clear it?
import { writeFileSync } from "node:fs";
const G = import.meta.dir; const wrangler = process.argv[2];
const NAME = "probe-20261018-cache-proof-1";
const acct = process.env.TAMDOMA_CF_ACCOUNT_ID ?? ""; const tok = process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN ?? "";
if (acct === "" || tok === "") throw new Error("Cloudflare env missing");
const cf = (p: string) => fetch(`https://api.cloudflare.com/client/v4/accounts/${acct}${p}`, { headers: { authorization: `Bearer ${tok}` } });
const log = (step: string, d: Record<string, unknown>) => console.log(JSON.stringify({ at: new Date().toISOString(), step, ...d }));
const conf = (cacheOn: boolean) => writeFileSync(`${G}/worker/wrangler.jsonc`, JSON.stringify({ name: NAME, main: "worker.js", compatibility_date: "2026-09-01", compatibility_flags: ["nodejs_compat"], workers_dev: true, ...(cacheOn ? { cache: { enabled: true } } : {}) }));
const wr = (args: string[]) => { const r = Bun.spawnSync([wrangler, ...args], { cwd: `${G}/worker`, env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", CLOUDFLARE_API_TOKEN: tok, CLOUDFLARE_ACCOUNT_ID: acct } }); return { exit: r.exitCode, out: (r.stdout.toString() + r.stderr.toString()).replace(/\s+/g, " ").slice(-300) }; };
const sub = ((await (await cf("/workers/subdomain")).json()) as { result: { subdomain: string } }).result.subdomain;
const base = `https://${NAME}.${sub}.workers.dev`;
const gets = async (label: string, path: string, n: number) => { for (let i = 0; i < n; i++) { const r = await fetch(base + path); log(label, { path, status: r.status, cache: r.headers.get("cf-cache-status"), cdn_cc: r.headers.get("cloudflare-cdn-cache-control"), tag: r.headers.get("cache-tag"), age: r.headers.get("age"), body: await r.text() }); await Bun.sleep(1500); } };
let deployed = false;
try {
  log("pre.script", { status: (await cf(`/workers/scripts/${NAME}/settings`)).status });
  conf(false); const d1 = wr(["deploy"]); deployed = d1.exit === 0; log("deploy.nocache", d1);
  if (!deployed) throw new Error("deploy failed");
  await Bun.sleep(8000);
  await gets("nocache", "/p", 3);
  conf(true); const d2 = wr(["deploy"]); log("deploy.cache", d2);
  if (d2.exit !== 0) throw new Error("cache deploy failed");
  await Bun.sleep(8000);
  await gets("cache", "/q", 4);
  const pr = await fetch(base + "/purge", { method: "POST" }); log("purge", { status: pr.status, body: await pr.text() });
  await Bun.sleep(3000);
  await gets("after-purge", "/q", 3);
} finally {
  if (deployed) {
    log("worker.delete", { exit: wr(["delete", "--name", NAME, "--force"]).exit });
    const g = await cf(`/workers/scripts/${NAME}/settings`);
    log("worker.absence", { status: g.status, code: ((await g.json()) as { errors?: Array<{ code: number }> }).errors?.[0]?.code });
  }
}
