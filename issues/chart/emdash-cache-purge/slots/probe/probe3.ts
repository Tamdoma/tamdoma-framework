// Charting probe for emdash-cache-purge: (P1) the .env token deploys a cached Worker and purges by tag from fetch;
// (P2) a purge from scheduled() leaves a HIT page cached while a purge from an RPC method of the default
// WorkerEntrypoint, called through ctx.exports.default, clears it, with placement smart and compatibility date 2026-09-01;
// (P3) whether enable_ctx_exports is accepted when the date already defaults it; (P4) the refused-purge result shape.
import { writeFileSync } from "node:fs";
const G = import.meta.dir; const wrangler = process.argv[2];
const NAME = "akrogon-proof-sweep3-" + Date.now().toString(36);
const acct = process.env.TAMDOMA_CF_ACCOUNT_ID ?? ""; const tok = process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN ?? "";
if (acct === "" || tok === "") throw new Error("Cloudflare env missing");
const cf = (p: string) => fetch(`https://api.cloudflare.com/client/v4/accounts/${acct}${p}`, { headers: { authorization: `Bearer ${tok}` } });
const log = (step: string, d: Record<string, unknown>) => console.log(JSON.stringify({ at: new Date().toISOString(), step, ...d }));
const conf = (flags: string[]) => writeFileSync(`${G}/worker/wrangler.jsonc`, JSON.stringify({ name: NAME, main: "worker.js", compatibility_date: "2026-09-01", compatibility_flags: flags, workers_dev: true, cache: { enabled: true }, triggers: { crons: ["* * * * *"] }, placement: { mode: "smart" } }));
const wr = (args: string[]) => { const r = Bun.spawnSync([wrangler, ...args], { cwd: `${G}/worker`, env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", CLOUDFLARE_API_TOKEN: tok, CLOUDFLARE_ACCOUNT_ID: acct } }); return { exit: r.exitCode, out: (r.stdout.toString() + r.stderr.toString()).replace(/\s+/g, " ").slice(-400) }; };
const sub = ((await (await cf("/workers/subdomain")).json()) as { result: { subdomain: string } }).result.subdomain;
const base = `https://${NAME}.${sub}.workers.dev`;
const read = async (path: string) => { const r = await fetch(base + path); return { path, status: r.status, cache: r.headers.get("cf-cache-status"), age: r.headers.get("age"), body: await r.text() }; };
const warm = async (path: string) => { for (let i = 0; i < 8; i++) { const r = await read(path); log("warm", r); if (r.cache === "HIT") return r; await Bun.sleep(1500); } throw new Error("never HIT " + path); };
let deployed = false; let tailProc: ReturnType<typeof Bun.spawn> | null = null;
try {
  log("pre.absent", { name: NAME, status: (await cf(`/workers/scripts/${NAME}/settings`)).status });
  conf(["nodejs_compat"]); const d1 = wr(["deploy"]); deployed = d1.exit === 0; log("deploy", d1);
  if (!deployed) throw new Error("deploy failed");
  const tail = Bun.spawn([wrangler, "tail", NAME, "--format", "json"], { cwd: `${G}/worker`, stdout: Bun.file(`${G}/tail3.jsonl`), stderr: Bun.file(`${G}/tail3.err`), env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", CLOUDFLARE_API_TOKEN: tok, CLOUDFLARE_ACCOUNT_ID: acct } });
  tailProc = tail;
  await Bun.sleep(15000);
  const ctlBefore = await warm("/ctl");
  const pr = await fetch(base + "/purge-ctl", { method: "POST" }); log("purge.fetch", { status: pr.status, body: await pr.text() });
  await Bun.sleep(3000);
  log("after.fetch-purge", { before: ctlBefore.body, after: await read("/ctl") });
  const cronSeen = async (): Promise<number> => { const t = await Bun.file(`${G}/tail3.jsonl`).text(); return (t.match(/"cron"\s*:/g) ?? []).length; };
  const waitStart = Date.now();
  while ((await cronSeen()) === 0 && Date.now() - waitStart < 20 * 60000) await Bun.sleep(15000);
  log("cron.first", { seen: await cronSeen(), waited_s: Math.round((Date.now() - waitStart) / 1000) });
  if ((await cronSeen()) === 0) throw new Error("no cron event within 20 min");
  for (let round = 1; round <= 3; round++) {
    const d = await warm("/direct"); const r = await warm("/rpc");
    const now = Date.now(); const nextMinute = Math.ceil((now + 1000) / 60000) * 60000;
    await Bun.sleep(nextMinute - now + 25000);
    const d2 = await read("/direct"); const r2 = await read("/rpc");
    log("cron.round", { round, crons_seen: await cronSeen(), direct: { before: d.body, after: d2.body, cache: d2.cache, cleared: d2.body !== d.body }, rpc: { before: r.body, after: r2.body, cache: r2.cache, cleared: r2.body !== r.body } });
  }
} finally {
  if (tailProc !== null) { await Bun.sleep(5000); tailProc.kill(); }
  if (deployed) {
    log("worker.delete", wr(["delete", "--name", NAME, "--force"]));
    const g = await cf(`/workers/scripts/${NAME}/settings`);
    log("worker.absence", { status: g.status, code: ((await g.json()) as { errors?: Array<{ code: number }> }).errors?.[0]?.code });
  }
}
