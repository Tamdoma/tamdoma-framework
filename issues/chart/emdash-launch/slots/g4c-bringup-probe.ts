// G4c charting probe: GitHub throwaway repo + framework connectRepository + connection delete/absence,
// and the framework Access worker gate (openGate/proveGate/closeGate) on a workers.dev Worker.
// Run from the framework root: bun --env-file=.env <this> <wrangler-bin>. Prints statuses and IDs, never secrets.
import { writeFileSync } from "node:fs";
import { createCfRestClient } from "/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts";
import { resolveAccount } from "/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts";
import { openGate, proveGate, closeGate, workerGatePlan, type GateRecord } from "/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts";

const G = import.meta.dir;
const wrangler = process.argv[2];
const NAME = "probe-20261018-bringup-1";
const registry = Bun.YAML.parse(await Bun.file("/home/ivan/Work/infra/tamdoma/framework/.spec/shared/infrastructure/deploy-accounts.yaml").text()) as never;
const account = resolveAccount(registry, { account_label: "tamdoma-primary" } as never);
const client = createCfRestClient(account, false);
const ghToken = process.env.TAMDOMA_GITHUB_REPO_TOKEN ?? "";
const adminEmail = process.env.TAMDOMA_EMDASH_ADMIN_EMAIL ?? "";
if (ghToken === "" || adminEmail === "") throw new Error("TAMDOMA_GITHUB_REPO_TOKEN or TAMDOMA_EMDASH_ADMIN_EMAIL missing");
const cfBase = `https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}`;
const cf = (path: string, init: RequestInit = {}) => fetch(cfBase + path, { ...init, headers: { authorization: `Bearer ${account.resolved_api_token}`, "content-type": "application/json" } });
const gh = (path: string, init: RequestInit = {}) => fetch("https://api.github.com" + path, { ...init, headers: { authorization: `Bearer ${ghToken}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" } });
const log = (step: string, data: Record<string, unknown>) => console.log(JSON.stringify({ at: new Date().toISOString(), step, ...data }));
const created: Record<string, string> = {};
const own = (k: string, v: string) => { created[k] = v; writeFileSync(`${G}/created.json`, JSON.stringify(created, null, 2)); };
const wr = (args: string[]) => {
  const r = Bun.spawnSync([wrangler, ...args], { cwd: `${G}/worker`, env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", CLOUDFLARE_API_TOKEN: account.resolved_api_token, CLOUDFLARE_ACCOUNT_ID: account.resolved_account_id } });
  return { exit: r.exitCode, out: (r.stdout.toString() + r.stderr.toString()).slice(-600) };
};
const gateRecordPath = `${G}/access-gate.json`;
let gate: GateRecord | null = null;

try {
  // Pre-absence
  log("pre.script", { status: (await cf(`/workers/scripts/${NAME}/settings`)).status });
  log("pre.repo", { status: (await gh(`/repos/Tamdoma/${NAME}`)).status });
  const sub = (await (await cf("/workers/subdomain")).json()) as { result: { subdomain: string } };
  const baseUrl = `https://${NAME}.${sub.result.subdomain}.workers.dev`;
  log("subdomain", { subdomain: sub.result.subdomain });

  // Worker on workers.dev
  own("worker", NAME);
  const dep = wr(["deploy"]);
  log("wrangler.deploy", { exit: dep.exit, tail: dep.out.replace(/\s+/g, " ").slice(-200) });
  if (dep.exit !== 0) throw new Error("deploy failed");
  for (let i = 0; i < 24; i++) {
    const r = await fetch(baseUrl + "/", { redirect: "manual" });
    if (r.status === 200) { log("ready", { status: 200, tries: i + 1 }); break; }
    await Bun.sleep(5000);
  }
  const scripts = await client.listWorkerScripts();
  const tag = scripts.find((s) => s.id === NAME)?.tag ?? "";
  log("script.tag", { found: tag !== "" });

  // Framework Access worker gate on workers.dev
  const opened = await openGate(client, workerGatePlan(tag, adminEmail, baseUrl), gateRecordPath);
  gate = opened.record;
  own("access_token", gate.token_id); own("access_apps", gate.app_ids.join(","));
  log("gate.open", { apps: gate.app_ids.length });
  try {
    const proof = await proveGate(gate, opened.credentials);
    log("gate.prove", { checks: proof.checks.map((c) => ({ m: c.method, u: new URL(c.url).pathname, authed: c.authed, status: c.status, loc: c.location_host, v: c.verdict })) });
  } catch (e) {
    log("gate.prove.failed", { error: String(e).slice(0, 400) });
  }

  // GitHub throwaway repo + framework connectRepository
  own("repo", `Tamdoma/${NAME}`);
  const cr = await gh("/orgs/Tamdoma/repos", { method: "POST", body: JSON.stringify({ name: NAME, private: true, auto_init: true }) });
  const repo = (await cr.json()) as { id: number; name: string };
  log("repo.create", { status: cr.status, id: repo.id });
  if (cr.status !== 201) throw new Error("repo create failed");
  await Bun.sleep(5000);
  try {
    const uuid = await client.connectRepository({ repo: { id: String(repo.id), name: repo.name } } as never);
    own("connection", uuid);
    log("connection.put", { uuid });
  } catch (e) {
    log("connection.put.failed", { error: String(e).slice(0, 400) });
  }
} finally {
  // Cleanup in grant order: Access, connection, Worker, repo
  if (gate !== null && gate.closed_at === null) {
    try { const c = await closeGate(client, gate, gateRecordPath); log("gate.close", { apps_absent: c.app_ids_absent.length, token_absent: c.token_absent }); }
    catch (e) { log("gate.close.failed", { error: String(e).slice(0, 400) }); }
  }
  if (created.connection) {
    const d = await cf(`/builds/repos/connections/${created.connection}`, { method: "DELETE" });
    log("connection.delete", { status: d.status, body: (await d.text()).slice(0, 200) });
    const g1 = await cf(`/builds/repos/connections/${created.connection}`);
    log("connection.absence.get", { status: g1.status, body: (await g1.text()).slice(0, 200) });
    const g2 = await cf(`/builds/repos/connections`);
    const t2 = await g2.text();
    log("connection.absence.list", { status: g2.status, listed: t2.includes(created.connection), body: t2.slice(0, 160) });
  }
  if (created.worker) {
    const d = wr(["delete", "--name", NAME, "--force"]);
    log("worker.delete", { exit: d.exit });
    const g = await cf(`/workers/scripts/${NAME}/settings`);
    log("worker.absence", { status: g.status, code: ((await g.json()) as { errors?: Array<{ code: number }> }).errors?.[0]?.code });
  }
  if (created.repo) {
    const d = await gh(`/repos/Tamdoma/${NAME}`, { method: "DELETE" });
    log("repo.delete", { status: d.status });
    log("repo.absence", { status: (await gh(`/repos/Tamdoma/${NAME}`)).status });
  }
}
