// G3 media-range-live charting proof. Run: bun --env-file=<framework>/.env probe.ts
// Prints names, statuses, headers and IDs only, never secret values.
import { writeFileSync } from "node:fs";
import path from "node:path";

const here = import.meta.dir;
const accountId = process.env.TAMDOMA_CF_ACCOUNT_ID ?? "";
const token = process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN ?? "";
if (accountId === "" || token === "") throw new Error("TAMDOMA_CF_ACCOUNT_ID or TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN missing");

const name = "probe-20261018-mediarange";
const site = path.join(here, "site");
const media = "/media/videos/tour/intro-clip.mp4";
const wranglerEnv = { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: token, WRANGLER_SEND_METRICS: "false" };
const wrangler = (args: string[]): { code: number; out: string } => {
  const r = Bun.spawnSync([path.join(here, "tool/node_modules/.bin/wrangler"), ...args], { cwd: here, env: wranglerEnv });
  return { code: r.exitCode ?? -1, out: `${r.stdout.toString()}\n${r.stderr.toString()}`.replaceAll(accountId, "<account>") };
};
const scriptStatus = async (): Promise<{ status: number; codes: number[] }> => {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${name}`, { headers: { Authorization: `Bearer ${token}` } });
  const text = await res.text();
  const codes = res.headers.get("content-type")?.includes("json") ? ((JSON.parse(text).errors ?? []) as Array<{ code: number }>).map((e) => e.code) : [];
  return { status: res.status, codes };
};
const deploy = (phase: string, config: object): string => {
  const configPath = path.join(here, `wrangler-${phase}.json`);
  writeFileSync(configPath, JSON.stringify(config, null, 2));
  const dep = wrangler(["deploy", "--config", configPath]);
  const url = dep.out.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/)?.[0];
  console.log(JSON.stringify({ step: `deploy-${phase}`, code: dep.code, version: dep.out.match(/Current Version ID: (\S+)/)?.[1] ?? null }));
  if (dep.code !== 0 || url === undefined) throw new Error(`deploy ${phase} failed: ${dep.out.slice(-1500)}`);
  return url;
};
const get = async (phase: string, url: string, p: string, range: string | null): Promise<void> => {
  const res = await fetch(`${url}${p}`, { redirect: "manual", headers: range === null ? {} : { Range: range } });
  const bytes = (await res.arrayBuffer()).byteLength;
  const h = (k: string): string | null => res.headers.get(k);
  console.log(JSON.stringify({ step: "get", phase, path: p, range, status: res.status, bytes, content_range: h("content-range"), accept_ranges: h("accept-ranges"), cache: h("cf-cache-status"), worker: h("x-probe-worker") }));
};
const waitLive = async (url: string, p: string, wantWorker: boolean): Promise<void> => {
  for (let i = 0; i < 24; i++) {
    const res = await fetch(`${url}${p}`, { method: "HEAD" });
    if (res.status === 200 && (res.headers.get("x-probe-worker") !== null) === wantWorker) return;
    await Bun.sleep(5000);
  }
  throw new Error(`${p} never reached the expected deployment`);
};
const rangeSet = [null, "bytes=0-1023", "bytes=0-1023", "bytes=-500", "bytes=1000-", "bytes=99999999-"];

const before = await scriptStatus();
console.log(JSON.stringify({ step: "pre-absence", ...before }));
if (before.status !== 404) throw new Error(`probe name already in use: ${before.status}`);

let created = false;
try {
  created = true;
  const off = deploy("assets-only", { name, compatibility_date: "2026-10-01", assets: { directory: site }, workers_dev: true });
  await waitLive(off, media, false);
  for (const r of rangeSet) await get("assets-only", off, media, r);

  writeFileSync(path.join(here, "marker.mjs"), "export default { async fetch(request, env) { const r = await env.ASSETS.fetch(request); const out = new Response(r.body, r); out.headers.set('x-probe-worker', '1'); return out; } };\n");
  const on = deploy("worker-first", { name, main: path.join(here, "marker.mjs"), compatibility_date: "2026-10-01", assets: { directory: site, binding: "ASSETS", run_worker_first: ["/*.mp4", "/*.MP4"] }, workers_dev: true });
  await waitLive(on, media, true);
  for (const r of rangeSet) await get("worker-first", on, media, r);
  await get("worker-first", on, "/about/", null);
  await get("worker-first", on, "/", null);
} finally {
  if (created) {
    const del = wrangler(["delete", "--name", name, "--force"]);
    console.log(JSON.stringify({ step: "delete", code: del.code }));
    const after = await scriptStatus();
    console.log(JSON.stringify({ step: "absence", ...after }));
    if (!(after.status === 404 && after.codes.includes(10007))) throw new Error(`absence not confirmed: ${JSON.stringify(after)}`);
  }
}
