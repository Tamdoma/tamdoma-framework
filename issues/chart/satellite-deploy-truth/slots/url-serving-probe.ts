// G6 url-serving charting proof. Run: bun --env-file=<framework>/.env probe.ts <framework-root>
// Prints names, statuses and IDs only, never secret values.
import { writeFileSync } from "node:fs";
import path from "node:path";

const root = process.argv[2];
const here = import.meta.dir;
const { renderWorkersStaticAssetsConfig } = await import(path.join(root, ".claude/skills/_shared/libraries/cf-workers-deploy/index.ts"));
const accountId = process.env.TAMDOMA_CF_ACCOUNT_ID ?? "";
const token = process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN ?? "";
if (accountId === "" || token === "") throw new Error("TAMDOMA_CF_ACCOUNT_ID or TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN missing");

const name = "probe-20261018-urlserve";
const dist = path.join(here, "site/.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist");
const base = renderWorkersStaticAssetsConfig({ workerName: name, compatibilityDate: "2026-10-01", assetsDirectory: dist, customDomains: [], workersDev: true });
const config = { ...base, assets: { ...base.assets, html_handling: "drop-trailing-slash" } };
const configPath = path.join(here, "wrangler.json");
writeFileSync(configPath, JSON.stringify(config, null, 2));
console.log(JSON.stringify({ step: "config", assets: config.assets, routes: config.routes, workers_dev: config.workers_dev }));

const wranglerEnv = { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: token, WRANGLER_SEND_METRICS: "false" };
const wrangler = (args: string[]): { code: number; out: string } => {
  const r = Bun.spawnSync([path.join(here, "tool/node_modules/.bin/wrangler"), ...args], { cwd: here, env: wranglerEnv });
  const out = `${r.stdout.toString()}\n${r.stderr.toString()}`.replaceAll(accountId, "<account>");
  return { code: r.exitCode ?? -1, out };
};
const scriptStatus = async (): Promise<{ status: number; codes: number[] }> => {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${name}`, { headers: { Authorization: `Bearer ${token}` } });
  const text = await res.text();
  const codes = res.headers.get("content-type")?.includes("json") ? ((JSON.parse(text).errors ?? []) as Array<{ code: number }>).map((e) => e.code) : [];
  return { status: res.status, codes };
};

const before = await scriptStatus();
console.log(JSON.stringify({ step: "pre-absence", ...before }));
if (before.status !== 404) throw new Error(`probe name already in use: ${before.status}`);

let created = false;
try {
  const dep = wrangler(["deploy", "--config", configPath]);
  created = true;
  const url = dep.out.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/)?.[0];
  console.log(JSON.stringify({ step: "deploy", code: dep.code, version: dep.out.match(/Current Version ID: (\S+)/)?.[1] ?? null }));
  if (dep.code !== 0 || url === undefined) throw new Error(`deploy failed: ${dep.out.slice(-1500)}`);
  const sub = url.replace(/^https:\/\/[^.]+\./, "").replace(/\.workers\.dev$/, "");
  const shown = (u: string): string => u.replaceAll(sub, "<subdomain>");
  const get = async (p: string): Promise<{ path: string; status: number; location: string | null }> => {
    const res = await fetch(`${url}${p}`, { redirect: "manual" });
    await res.arrayBuffer();
    const loc = res.headers.get("location");
    return { path: p, status: res.status, location: loc === null ? null : shown(loc) };
  };
  const page = "/custom-shower-systems-and-body-sprays/pie-allen";
  let first = await get(page);
  for (let i = 0; i < 12 && first.status !== 200; i++) {
    await Bun.sleep(5000);
    first = await get(page);
  }
  const results = [first, await get(`${page}/`), await get("/no-such-page-20261018")];
  for (const r of results) console.log(JSON.stringify({ step: "get", ...r }));
} finally {
  if (created) {
    const del = wrangler(["delete", "--name", name, "--force"]);
    console.log(JSON.stringify({ step: "delete", code: del.code }));
    const after = await scriptStatus();
    console.log(JSON.stringify({ step: "absence", ...after }));
    if (!(after.status === 404 && after.codes.includes(10007))) throw new Error(`absence not confirmed: ${JSON.stringify(after)}`);
  }
}
