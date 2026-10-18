#!/usr/bin/env bun
/**
 * Live proof for the launch-recovery leaf: one throwaway project under the
 * recorded grant, a forced bring-up failure after the Worker upload, a real
 * --recover-gate-close, a rerun to gate close, then the grant's cleanup order
 * with an authenticated absence read per step.
 *
 *   bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts
 *
 * Run from the framework checkout root: the account registry source
 * (.spec/shared/infrastructure/deploy-accounts.yaml, env names only) and .env
 * live there. Prints names, ids and statuses only, never token values.
 *
 * The scratch root sits under <repo>/.temp (gitignored): runLaunch converts
 * project, registry, evidence and handoff paths to repo-relative paths and
 * halts LAUNCH_GUARD_FAILED for anything outside the checkout.
 *
 * Order: inventory.json before the first create -> GitHub repo -> inert Worker
 * and its tag -> git push -> deploy inputs -> fill -> package -> launch with
 * triggerBuild forced to throw (gate open, worker deployed, trigger persisted)
 * -> recover-gate-close -> recovery assertions -> rerun launch -> rerun
 * assertions -> cleanup on success and failure -> report.json.
 *
 * Exit 0 only when every assertion passes and every cleanup step ends with its
 * absence read. Anything else is a blocker in report.json with its ids.
 */

import { existsSync } from "node:fs";
import net from "node:net";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { readSecret, redact, registerSecret } from "../../../_shared/libraries/secret-env";
import { startLocalEmDash } from "../../../dev-build-astro/kit/emdash/local-dev";
import { cliMain } from "../../scripts/launch-core";
import type { LaunchCliDeps } from "../../scripts/launch-core";
import type { CfRestClient } from "../../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { createCfRestClient } from "../../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import type { ResolvedCloudflareAccount } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";

const HERE: string = import.meta.dir;
const REPO_ROOT: string = path.resolve(HERE, "../../../../..");
const KIT_SITE: string = path.resolve(HERE, "../../../dev-build-astro/test/emdash-kit/site");
const EXPORT_SCRIPT: string = path.resolve(HERE, "../../scripts/export.ts");
const REGISTRY_SOURCE_REL: string = path.join(".spec", "shared", "infrastructure", "deploy-accounts.yaml");
const CF_BASE: string = "https://api.cloudflare.com/client/v4";
const GITHUB_API: string = "https://api.github.com";
const GITHUB_OWNER: string = "Tamdoma";
const ACCOUNT_LABEL: string = "tamdoma-primary";
const COMPATIBILITY_DATE: string = "2026-09-01";
const INERT_MAIN: string = "src/inert.ts";
// One project per pass: bump this after a failed run, before the single rerun.
const PROBE_INDEX: number = 1;
const LOCAL_ID: string = "emdash-src";
const LOCAL_POLL_MS: number = 180_000;
const BUILD_POLL_INTERVAL_MS: number = 15_000;
const BUILD_POLL_BOUND_MS: number = 600_000;
const TERMINAL_BUILD_OUTCOMES: ReadonlySet<string> = new Set(["success", "fail", "skipped", "cancelled", "terminated"]);

type JsonRecord = Record<string, unknown>;
type CommandResult = { exitCode: number; stdout: string; stderr: string };
type HttpResult = { status: number; body: unknown; text: string };
type Caller = (method: string, requestPath: string, body?: JsonRecord) => Promise<HttpResult>;

interface Inventory {
  worker_name: string;
  worker_tag: string | null;
  d1_name: string;
  d1_id: string | null;
  kv_title: string;
  kv_id: string | null;
  r2_name: string;
  repo_name: string;
  repo_id: string | null;
  connection_uuid: string | null;
  trigger_uuid: string | null;
  rerun_trigger_uuid: string | null;
  access_app_ids: string[];
  access_token_id: string | null;
}

interface Assertion {
  name: string;
  ok: boolean;
  evidence: JsonRecord;
}

interface CleanupStep {
  step: string;
  status: "done" | "skipped" | "failed";
  detail: JsonRecord;
}

interface Blocker {
  stage: string;
  error: string;
}

interface Report {
  worker_name: string;
  started_at: string;
  finished_at: string | null;
  scratch_root: string;
  project_dir: string;
  evidence_dir: string;
  assertions: Assertion[];
  cleanup: CleanupStep[];
  blockers: Blocker[];
}

interface Context {
  worker: string;
  accountId: string;
  cfToken: string;
  githubToken: string;
  projectDir: string;
  evidenceDir: string;
  handoffsDir: string;
  subdomain: string;
  deployConfigPath: string;
  registryPath: string;
  receiptPath: string;
  gateRecordPath: string;
  registryAccount: JsonRecord;
  inventory: Inventory;
  report: Report;
  cf: Caller;
  gh: Caller;
}

const asRecord = (value: unknown): JsonRecord | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as JsonRecord) : null;

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const freePort = async (): Promise<number> =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close();
      if (typeof address === "object" && address !== null) resolve(address.port);
      else reject(new Error("freePort: no listen address"));
    });
  });

const asString = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

const parseJson = (text: string): unknown => {
  if (text === "") return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

const redactError = (error: unknown): string => redact(error instanceof Error ? error.message : String(error));

const log = (event: string, fields: JsonRecord = {}): void => {
  console.log(redact(JSON.stringify({ at: new Date().toISOString(), event, ...fields })));
};

const requireEnv = (name: string): string => {
  const secret = readSecret(name);
  if (!secret.ok) throw new Error("MISSING_ENV: " + name + " must be present in the --env-file passed to bun");
  return secret.value;
};

const writeJson = async (filePath: string, value: unknown): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(value, null, 2) + "\n");
};

const makeCf = (accountId: string, token: string): Caller => async (method, requestPath, body) => {
  const res = await fetch(CF_BASE + "/accounts/" + accountId + requestPath, {
    method,
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  return { status: res.status, body: parseJson(text), text };
};

const makeGh = (token: string): Caller => async (method, requestPath, body) => {
  const res = await fetch(GITHUB_API + requestPath, {
    method,
    headers: {
      authorization: "Bearer " + token,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "content-type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  return { status: res.status, body: parseJson(text), text };
};

const cfSucceeded = (res: HttpResult): boolean => asRecord(res.body)?.["success"] === true;

const cfResult = (res: HttpResult): unknown => asRecord(res.body)?.["result"] ?? null;

const cfErrorCode = (res: HttpResult): number | null => {
  const first = asRecord(asArray(asRecord(res.body)?.["errors"])[0]);
  const code = first?.["code"];
  return typeof code === "number" ? code : null;
};

const requireCf = (res: HttpResult, label: string): unknown => {
  if (!cfSucceeded(res)) throw new Error(label + " returned HTTP " + String(res.status) + ": " + res.text.slice(0, 300));
  return cfResult(res);
};

const cfListAll = async (ctx: Context, listPath: string, perPage: number): Promise<unknown[]> => {
  const items: unknown[] = [];
  for (let page = 1; ; page += 1) {
    const res = await ctx.cf("GET", listPath + "?per_page=" + String(perPage) + "&page=" + String(page));
    const batch = asArray(requireCf(res, "list " + listPath));
    items.push(...batch);
    if (batch.length < perPage) return items;
  }
};

const runCommand = async (cmd: string[], cwd: string, env?: Record<string, string>): Promise<CommandResult> => {
  const proc = Bun.spawn({ cmd, cwd, env: env ?? process.env, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, stdout: redact(stdout), stderr: redact(stderr) };
};

const wrangler = (ctx: Context, args: string[]): Promise<CommandResult> => {
  const env: Record<string, string> = {
    PATH: process.env.PATH ?? "",
    CLOUDFLARE_API_TOKEN: ctx.cfToken,
    CLOUDFLARE_ACCOUNT_ID: ctx.accountId,
  };
  return runCommand([path.join(ctx.projectDir, "node_modules", ".bin", "wrangler"), ...args], ctx.projectDir, env);
};

const git = async (ctx: Context, args: string[]): Promise<CommandResult> => {
  const result = await runCommand(["git", ...args], ctx.projectDir);
  if (result.exitCode !== 0) {
    throw new Error("git " + (args[0] ?? "") + " exited " + String(result.exitCode) + ": " + result.stderr.slice(0, 300));
  }
  return result;
};

const saveInventory = (ctx: Context): Promise<void> =>
  writeJson(path.join(ctx.evidenceDir, "inventory.json"), ctx.inventory);

const recordAssertion = (ctx: Context, name: string, ok: boolean, evidence: JsonRecord): void => {
  ctx.report.assertions.push({ name, ok, evidence });
  log("assert", { name, ok, ...evidence });
};

const findRegistrySourcePath = (): string => {
  const candidates: string[] = [path.resolve(process.cwd(), REGISTRY_SOURCE_REL), path.join(REPO_ROOT, REGISTRY_SOURCE_REL)];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error("registry source not found; run from the framework checkout root. Looked in: " + candidates.join(", "));
};

const readDeployConfig = async (ctx: Context): Promise<JsonRecord> =>
  asRecord(Bun.YAML.parse(await readFile(ctx.deployConfigPath, "utf8"))) ?? {};

const readGateRecord = async (ctx: Context): Promise<JsonRecord | null> => {
  if (!existsSync(ctx.gateRecordPath)) return null;
  return asRecord(parseJson(await readFile(ctx.gateRecordPath, "utf8")));
};

const readLaunchJson = async (ctx: Context): Promise<JsonRecord> =>
  asRecord(parseJson(await readFile(path.join(ctx.evidenceDir, "launch.json"), "utf8"))) ?? {};

const listD1 = async (ctx: Context): Promise<Array<{ uuid: string; name: string }>> => {
  const entries = await cfListAll(ctx, "/d1/database", 50);
  return entries.map((entry) => {
    const rec = asRecord(entry);
    return { uuid: asString(rec?.["uuid"]) ?? "", name: asString(rec?.["name"]) ?? "" };
  });
};

const listKvNamespaces = async (ctx: Context): Promise<Array<{ id: string; title: string }>> => {
  const entries = await cfListAll(ctx, "/storage/kv/namespaces", 50);
  return entries.map((entry) => {
    const rec = asRecord(entry);
    return { id: asString(rec?.["id"]) ?? "", title: asString(rec?.["title"]) ?? "" };
  });
};

const listR2Buckets = async (ctx: Context): Promise<string[]> => {
  const result = asRecord(requireCf(await ctx.cf("GET", "/r2/buckets"), "list r2 buckets"));
  return asArray(result?.["buckets"]).map((entry) => asString(asRecord(entry)?.["name"]) ?? "");
};

const listR2ObjectKeys = async (ctx: Context, bucket: string): Promise<string[]> => {
  const keys: string[] = [];
  let cursor: string | null = null;
  for (;;) {
    const query = "?per_page=1000" + (cursor === null ? "" : "&cursor=" + encodeURIComponent(cursor));
    const res = await ctx.cf("GET", "/r2/buckets/" + encodeURIComponent(bucket) + "/objects" + query);
    const result = requireCf(res, "list r2 objects");
    const page = Array.isArray(result) ? result : asArray(asRecord(result)?.["objects"]);
    for (const entry of page) keys.push(asString(asRecord(entry)?.["key"]) ?? "");
    const next: string | null =
      asString(asRecord(asRecord(res.body)?.["result_info"])?.["cursor"]) ?? asString(asRecord(result)?.["cursor"]);
    if (next === null || next === cursor) return keys.filter((key) => key !== "");
    cursor = next;
  }
};

const listTriggers = (ctx: Context, tag: string): Promise<unknown[]> =>
  cfListAll(ctx, "/builds/workers/" + encodeURIComponent(tag) + "/triggers", 50);

type BuildRow = { build_uuid: string; build_outcome: string | null; status: string | null };

const listBuilds = async (ctx: Context, tag: string): Promise<BuildRow[]> => {
  const entries = await cfListAll(ctx, "/builds/workers/" + encodeURIComponent(tag) + "/builds", 100);
  return entries.map((entry) => {
    const rec = asRecord(entry);
    return {
      build_uuid: asString(rec?.["build_uuid"]) ?? asString(rec?.["uuid"]) ?? "",
      build_outcome: asString(rec?.["build_outcome"]),
      status: asString(rec?.["status"]),
    };
  });
};

const isTerminalBuild = (row: BuildRow): boolean =>
  row.build_outcome !== null && TERMINAL_BUILD_OUTCOMES.has(row.build_outcome);

type DeploymentRead = { id: string; created_on: string; versions: Array<{ version_id: string; percentage: number }> };

const listDeployments = async (ctx: Context, workerName: string): Promise<DeploymentRead[]> => {
  const result = asRecord(requireCf(await ctx.cf("GET", "/workers/scripts/" + encodeURIComponent(workerName) + "/deployments"), "list deployments"));
  return asArray(result?.["deployments"]).map((entry) => {
    const rec = asRecord(entry);
    return {
      id: asString(rec?.["id"]) ?? "",
      created_on: asString(rec?.["created_on"]) ?? "",
      versions: asArray(rec?.["versions"]).map((version) => {
        const v = asRecord(version);
        return { version_id: asString(v?.["version_id"]) ?? "", percentage: typeof v?.["percentage"] === "number" ? (v["percentage"] as number) : 0 };
      }),
    };
  });
};

const servingDeployment = (deployments: DeploymentRead[]): DeploymentRead | null => {
  const newest = [...deployments].sort((a, b) => b.created_on.localeCompare(a.created_on))[0];
  if (newest === undefined) return null;
  return newest.versions.some((version) => version.percentage === 100) ? newest : null;
};

const createThrowawayRepo = async (ctx: Context): Promise<void> => {
  const created = await ctx.gh("POST", "/orgs/" + GITHUB_OWNER + "/repos", {
    name: ctx.inventory.repo_name,
    private: true,
    description: "launch-recovery throwaway probe; deleted by the run",
  });
  if (created.status !== 201) {
    throw new Error("github repo create returned HTTP " + String(created.status) + ": " + created.text.slice(0, 300));
  }
  const read = await ctx.gh("GET", "/repos/" + GITHUB_OWNER + "/" + ctx.inventory.repo_name);
  if (read.status !== 200) throw new Error("github repo read returned HTTP " + String(read.status));
  const repoId = asRecord(read.body)?.["id"];
  if (typeof repoId !== "number") throw new Error("github repo read has no numeric id");
  ctx.inventory.repo_id = String(repoId);
  await saveInventory(ctx);
  log("repo.create", { repo: GITHUB_OWNER + "/" + ctx.inventory.repo_name, repo_id: ctx.inventory.repo_id });
};

const bootstrapWorker = async (ctx: Context): Promise<void> => {
  await cp(KIT_SITE, ctx.projectDir, { recursive: true });
  // The kit seed ships a redirect; emdash setup applies the declared seed
  // before import, and the import TARGET_NOT_EMPTY guard refuses a target
  // that already holds one. A fresh consumer site does not seed redirects.
  const seedPath: string = path.join(ctx.projectDir, "seed", "seed.json");
  const seedDoc: JsonRecord | null = asRecord(parseJson(await readFile(seedPath, "utf8")));
  if (seedDoc === null) throw new Error("kit seed.json is not a JSON object");
  delete seedDoc["redirects"];
  await writeFile(seedPath, JSON.stringify(seedDoc, null, 2) + "\n");
  const install = await runCommand(["bun", "install"], ctx.projectDir);
  if (install.exitCode !== 0) {
    throw new Error("bun install in the scratch fixture exited " + String(install.exitCode) + ": " + install.stderr.slice(0, 400));
  }
  const inertConfig = { name: ctx.worker, main: INERT_MAIN, compatibility_date: COMPATIBILITY_DATE, workers_dev: true };
  await writeFile(path.join(ctx.projectDir, "wrangler.jsonc"), JSON.stringify(inertConfig, null, 2) + "\n");
  await writeFile(path.join(ctx.projectDir, INERT_MAIN), 'export default {\n  fetch: (): Response => new Response("ok"),\n};\n');
  const deployed = await wrangler(ctx, ["deploy"]);
  if (deployed.exitCode !== 0) {
    throw new Error("inert wrangler deploy exited " + String(deployed.exitCode) + ": " + deployed.stderr.slice(0, 400));
  }
  const scripts = asArray(requireCf(await ctx.cf("GET", "/workers/scripts"), "list worker scripts"));
  const found = scripts.map(asRecord).find((entry) => entry?.["id"] === ctx.worker);
  const tag = asString(found?.["tag"]);
  if (tag === null) throw new Error("worker " + ctx.worker + " is not listed in /workers/scripts after the inert deploy");
  ctx.inventory.worker_tag = tag;
  await saveInventory(ctx);
  await rm(path.join(ctx.projectDir, "wrangler.jsonc"), { force: true });
  await rm(path.join(ctx.projectDir, INERT_MAIN), { force: true });
  log("worker.inert", { worker: ctx.worker, worker_tag: tag });
};

const initAndPush = async (ctx: Context): Promise<void> => {
  await git(ctx, ["init", "-b", "main"]);
  await git(ctx, ["config", "user.email", "emdash-launch-probe@tamdoma.invalid"]);
  await git(ctx, ["config", "user.name", "EmDash launch probe"]);
  await git(ctx, ["add", "-A"]);
  await git(ctx, ["commit", "-m", "emdash-launch: throwaway probe site"]);
  const remoteUrl =
    "https://x-access-token:" +
    encodeURIComponent(ctx.githubToken) +
    "@github.com/" +
    GITHUB_OWNER +
    "/" +
    ctx.inventory.repo_name +
    ".git";
  await git(ctx, ["remote", "add", "origin", remoteUrl]);
  await git(ctx, ["push", "-u", "origin", "main"]);
  await git(ctx, ["remote", "remove", "origin"]);
  const head = await git(ctx, ["rev-parse", "HEAD"]);
  log("git.push", { branch: "main", commit: head.stdout.trim().slice(0, 12) });
};

const writeInputs = async (ctx: Context): Promise<void> => {
  await mkdir(path.dirname(ctx.deployConfigPath), { recursive: true });
  await mkdir(path.dirname(ctx.registryPath), { recursive: true });
  const registryDoc: JsonRecord = { _schema_version: "1.0.0", accounts: [ctx.registryAccount] };
  await writeFile(ctx.registryPath, Bun.YAML.stringify(registryDoc, null, 2));
  const host: string = ctx.worker + "." + ctx.subdomain + ".workers.dev";
  // Literal template: compatibility_date must stay a quoted YYYY-MM-DD string.
  // A YAML dump writes it bare, js-yaml re-reads it as a Date, and the persisted
  // config then carries an ISO datetime wrangler rejects.
  const deployConfig: string = [
    '_schema_version: "4.0.0"',
    "account_label: " + ACCOUNT_LABEL,
    "repo:",
    "  owner: " + GITHUB_OWNER,
    "  name: " + ctx.inventory.repo_name,
    "  id: \"" + String(ctx.inventory.repo_id) + "\"",
    "worker:",
    "  name: " + ctx.worker,
    "  production_branch: main",
    '  compatibility_date: "' + COMPATIBILITY_DATE + '"',
    "  build_command: bun run build",
    "  output_dir: dist",
    "  repo_subdirectory: .",
    "  artifact_authority:",
    "    mode: canonical_build_closure",
    "  workers_dev_url: https://" + host,
    '  zone_id: "00000000000000000000000000000000"',
    "  custom_domains: []",
    "  canonical_host: " + host,
    "  workers_dev_post_go_live: keep_enabled",
    "  emdash:",
    "    location: enam",
    "  liveness_routes: [\"/\"]",
    "builds: {}",
    "go_live:",
    "  durability_model: api_preserved",
    "",
  ].join("\n");
  await writeFile(ctx.deployConfigPath, deployConfig);
  log("inputs.written", { deploy_config: ctx.deployConfigPath, registry: ctx.registryPath, workers_dev_url: "https://" + host });
};

const fillLocal = async (ctx: Context): Promise<void> => {
  // Real consumer projects carry committed entry ids recorded during the local
  // fill; the kit fixture ships placeholders. Record the ids the way the
  // consumer fill does: seed once through dev-bypass on the same localId
  // export.ts uses, then persist what the API reports.
  const server = await startLocalEmDash({ projectPath: ctx.projectDir, port: await freePort(), localId: LOCAL_ID });
  try {
    const deadline: number = Date.now() + LOCAL_POLL_MS;
    let up: boolean = false;
    while (Date.now() < deadline) {
      try {
        const res = await fetch(server.origin + "/");
        await res.text();
        up = true;
        break;
      } catch {
        await Bun.sleep(2000);
      }
    }
    if (!up) throw new Error("local EmDash server never answered at " + server.origin);
    const bypass = await fetch(server.origin + "/_emdash/api/setup/dev-bypass?token=1");
    const bypassBody = asRecord(asRecord(parseJson(await bypass.text()))?.["data"]);
    const token = asString(bypassBody?.["token"]);
    if (bypass.status !== 200 || token === null) {
      throw new Error("dev-bypass fill failed: HTTP " + String(bypass.status));
    }
    const authHeaders: Record<string, string> = { Authorization: "Bearer " + token, "X-EmDash-Request": crypto.randomUUID() };
    const contentGet = async (collection: string, id: string): Promise<string> => {
      const res = await fetch(server.origin + "/_emdash/api/content/" + collection + "/" + id, { headers: authHeaders });
      const data = asRecord(asRecord(parseJson(await res.text()))?.["data"]);
      const itemId = asString(asRecord(data?.["item"])?.["id"]);
      if (res.status !== 200 || itemId === null) throw new Error(`GET ${collection}/${id} -> ${res.status}`);
      return itemId;
    };
    const [homeId, offerId, siteId] = await Promise.all([
      contentGet("pages", "home"),
      contentGet("spring_sale", "spring-sale"),
      contentGet("site", "site:main"),
    ]);
    const entryIds: JsonRecord = { home: homeId, site: siteId, offers: { spring_sale: offerId } };
    await writeFile(path.join(ctx.projectDir, "src", "emdash", "entry-ids.json"), JSON.stringify(entryIds, null, 2) + "\n");
    log("fill.record", { home: homeId, site: siteId, offers: { spring_sale: offerId } });
  } finally {
    await server.stop();
  }
};

const producePackage = async (ctx: Context): Promise<void> => {
  const exported = await runCommand(
    [process.execPath, EXPORT_SCRIPT, "--project", ctx.projectDir, "--evidence-dir", ctx.evidenceDir],
    REPO_ROOT,
  );
  if (exported.exitCode !== 0) {
    throw new Error("export exited " + String(exported.exitCode) + ": " + exported.stderr.slice(0, 600));
  }
  const receipt = asRecord(parseJson(await readFile(ctx.receiptPath, "utf8")));
  const packageRel = asString(receipt?.["packagePath"]);
  const writtenPaths = asArray(receipt?.["written_paths"]).map(asString).filter((entry) => entry !== null);
  if (packageRel === null || writtenPaths.length === 0) {
    throw new Error("conversion receipt has no packagePath or written_paths");
  }
  const packagePath: string = path.resolve(ctx.projectDir, packageRel);
  if (!existsSync(packagePath)) throw new Error("conversion receipt package missing at " + packagePath);
  recordAssertion(ctx, "package.conversion-receipt", true, { package_path: packageRel, written_paths: writtenPaths.length });
};

const launch = async (ctx: Context, deps?: LaunchCliDeps): Promise<void> => {
  await cliMain(
    [
      "--launch",
      "--project", ctx.projectDir,
      "--registry", ctx.registryPath,
      "--deploy-config", ctx.deployConfigPath,
      "--evidence-dir", ctx.evidenceDir,
      "--handoffs", ctx.handoffsDir,
      "--conversion-receipt", ctx.receiptPath,
    ],
    deps,
  );
  log("launch.done", { launch_json: path.join(ctx.evidenceDir, "launch.json") });
};

const recover = async (ctx: Context): Promise<void> => {
  await cliMain([
    "--recover-gate-close",
    "--project", ctx.projectDir,
    "--registry", ctx.registryPath,
    "--deploy-config", ctx.deployConfigPath,
    "--evidence-dir", ctx.evidenceDir,
  ]);
  log("recover.done", { launch_json: path.join(ctx.evidenceDir, "launch.json") });
};

const refreshInventoryFromEvidence = async (ctx: Context): Promise<void> => {
  if (existsSync(ctx.deployConfigPath)) {
    const deploy = await readDeployConfig(ctx);
    const builds = asRecord(deploy["builds"]) ?? {};
    ctx.inventory.connection_uuid = asString(builds["repo_connection_uuid"]) ?? ctx.inventory.connection_uuid;
    ctx.inventory.trigger_uuid = asString(builds["production_trigger_uuid"]) ?? ctx.inventory.trigger_uuid;
    const resources = asRecord(asRecord(asRecord(deploy["worker"])?.["emdash"])?.["resources"]) ?? {};
    ctx.inventory.d1_id = asString(resources["d1_database_id"]) ?? ctx.inventory.d1_id;
    ctx.inventory.kv_id = asString(resources["session_kv_id"]) ?? ctx.inventory.kv_id;
  }
  const gate = await readGateRecord(ctx);
  if (gate !== null) {
    ctx.inventory.access_app_ids = asArray(gate["app_ids"]).map(asString).filter((entry) => entry !== null);
    ctx.inventory.access_token_id = asString(gate["token_id"]) ?? ctx.inventory.access_token_id;
  }
  await saveInventory(ctx);
};

/**
 * The forced failure: launch runs with its own real deps, but the CfRestClient
 * bring-up sees throws on triggerBuild — after wrangler deploy, resource
 * persistence and the trigger create, so the gate stays open with a real
 * trigger recorded and the EmDash worker serving.
 */
const failingBringUpDeps = (ctx: Context): LaunchCliDeps => ({
  bringUpDeps: {
    createCfRestClient: (account: ResolvedCloudflareAccount, dryRun: boolean): CfRestClient => {
      const real = createCfRestClient(account, dryRun);
      return {
        ...real,
        triggerBuild: async (): Promise<string> => {
          throw new Error("FORCED_LAUNCH_FAILURE: triggerBuild injected by the live probe");
        },
      };
    },
  },
});

const assertFailedLaunchState = async (ctx: Context): Promise<void> => {
  await refreshInventoryFromEvidence(ctx);
  const deploy = await readDeployConfig(ctx);
  const builds = asRecord(deploy["builds"]) ?? {};
  recordAssertion(ctx, "failed-launch.trigger-persisted", ctx.inventory.trigger_uuid !== null, {
    production_trigger_uuid: ctx.inventory.trigger_uuid,
    repo_connection_uuid: ctx.inventory.connection_uuid,
    builds_keys: Object.keys(builds),
  });
  recordAssertion(ctx, "failed-launch.resources-persisted", ctx.inventory.d1_id !== null && ctx.inventory.kv_id !== null, {
    d1_database_id: ctx.inventory.d1_id,
    session_kv_id: ctx.inventory.kv_id,
  });
  const gate = await readGateRecord(ctx);
  recordAssertion(ctx, "failed-launch.gate-open", gate !== null && gate["closed_at"] === null, {
    app_ids: gate?.["app_ids"] ?? null,
    closed_at: gate?.["closed_at"] ?? null,
  });
  const launchJson = await readLaunchJson(ctx);
  const bringup = asRecord(launchJson["bringup"]);
  recordAssertion(ctx, "failed-launch.bringup-recorded", asString(bringup?.["startedAt"]) !== null, {
    bringup: bringup,
    import: launchJson["import"] ?? null,
  });
};

const assertRecovery = async (ctx: Context): Promise<void> => {
  const tag = ctx.inventory.worker_tag;
  if (tag === null) throw new Error("worker tag is not recorded; assertions cannot run");
  const launchJson = await readLaunchJson(ctx);
  const recovery = asRecord(launchJson["recovery"]);
  const placeholderDeploymentId = asString(recovery?.["placeholderDeploymentId"]);

  const deployments = await listDeployments(ctx, ctx.worker);
  const serving = servingDeployment(deployments);
  recordAssertion(
    ctx,
    "recovery.placeholder-serving",
    serving !== null && serving.id === placeholderDeploymentId && serving.versions.some((version) => version.percentage === 100),
    { placeholder_deployment_id: placeholderDeploymentId, serving_deployment: serving?.id ?? null, deployment_count: deployments.length },
  );

  const triggerRows = await listTriggers(ctx, tag);
  recordAssertion(ctx, "recovery.no-triggers", triggerRows.length === 0, { trigger_count: triggerRows.length });

  const builds = await listBuilds(ctx, tag);
  const pending = builds.filter((row) => !isTerminalBuild(row));
  recordAssertion(ctx, "recovery.builds-terminal", pending.length === 0, {
    build_count: builds.length,
    pending: pending.map((row) => row.build_uuid + ":" + (row.build_outcome ?? row.status ?? "unknown")),
  });

  const gate = await readGateRecord(ctx);
  recordAssertion(ctx, "recovery.gate-closed", gate !== null && asString(gate["closed_at"]) !== null, {
    closed_at: gate?.["closed_at"] ?? null,
  });
  const appIds: string[] = ctx.inventory.access_app_ids;
  const apps = (await cfListAll(ctx, "/access/apps", 50)).map(asRecord);
  const tokens = (await cfListAll(ctx, "/access/service_tokens", 50)).map(asRecord);
  const appIdsListed = apps.map((entry) => asString(entry?.["id"]) ?? "");
  const tokenIdsListed = tokens.map((entry) => asString(entry?.["id"]) ?? "");
  recordAssertion(
    ctx,
    "recovery.access-absent",
    appIds.every((id) => !appIdsListed.includes(id)) && (ctx.inventory.access_token_id === null || !tokenIdsListed.includes(ctx.inventory.access_token_id)),
    { recorded_app_ids: appIds, recorded_token_id: ctx.inventory.access_token_id, apps_listed: appIdsListed.length, tokens_listed: tokenIdsListed.length },
  );

  const config = await readDeployConfig(ctx);
  const buildsBlock = asRecord(config["builds"]) ?? {};
  recordAssertion(ctx, "recovery.trigger-record-cleared", buildsBlock["production_trigger_uuid"] === undefined, {
    builds: buildsBlock,
  });
  recordAssertion(ctx, "recovery.deleted-triggers", asArray(recovery?.["deletedTriggerUuids"]).includes(ctx.inventory.trigger_uuid), {
    deleted_trigger_uuids: recovery?.["deletedTriggerUuids"] ?? null,
    recorded_trigger_uuid: ctx.inventory.trigger_uuid,
  });

  const failed = ctx.report.assertions.filter((assertion) => !assertion.ok);
  if (failed.length > 0) throw new Error("recovery assertions failed: " + failed.map((assertion) => assertion.name).join(", "));
};

const assertRerun = async (ctx: Context): Promise<void> => {
  const launchJson = await readLaunchJson(ctx);
  const gateClose = asRecord(launchJson["gateClose"]);
  recordAssertion(ctx, "rerun.gate-close", asString(gateClose?.["closedAt"]) !== null, { closed_at: gateClose?.["closedAt"] ?? null });
  const claim = asRecord(launchJson["claim"]);
  recordAssertion(ctx, "rerun.claim-skipped", claim?.["skipped"] === true, { claim: claim });
  const importEvidence = asRecord(launchJson["import"]);
  recordAssertion(ctx, "rerun.import-verified", importEvidence?.["verification"] === "verified", {
    verification: importEvidence?.["verification"] ?? null,
  });

  const deploy = await readDeployConfig(ctx);
  const builds = asRecord(deploy["builds"]) ?? {};
  const newTrigger = asString(builds["production_trigger_uuid"]);
  ctx.inventory.rerun_trigger_uuid = newTrigger;
  await saveInventory(ctx);
  recordAssertion(
    ctx,
    "rerun.trigger-recreated",
    newTrigger !== null && newTrigger !== ctx.inventory.trigger_uuid,
    { new_trigger_uuid: newTrigger, old_trigger_uuid: ctx.inventory.trigger_uuid },
  );
  const resources = asRecord(asRecord(asRecord(deploy["worker"])?.["emdash"])?.["resources"]) ?? {};
  recordAssertion(
    ctx,
    "rerun.resources-reused",
    asString(resources["d1_database_id"]) === ctx.inventory.d1_id && asString(resources["session_kv_id"]) === ctx.inventory.kv_id,
    { d1_database_id: resources["d1_database_id"] ?? null, session_kv_id: resources["session_kv_id"] ?? null },
  );

  const tag = ctx.inventory.worker_tag;
  if (tag === null) throw new Error("worker tag is not recorded; assertions cannot run");
  const triggers = await listTriggers(ctx, tag);
  const listed: boolean = newTrigger !== null && JSON.stringify(triggers).includes(newTrigger);
  recordAssertion(ctx, "rerun.trigger-listed", listed, { trigger_count: triggers.length, new_trigger_uuid: newTrigger });
  const connUuid = asString(builds["repo_connection_uuid"]);
  recordAssertion(ctx, "rerun.connection-reused", connUuid === ctx.inventory.connection_uuid, {
    repo_connection_uuid: connUuid,
  });

  const failed = ctx.report.assertions.filter((assertion) => !assertion.ok);
  if (failed.length > 0) throw new Error("rerun assertions failed: " + failed.map((assertion) => assertion.name).join(", "));
};

const cleanupStep = async (ctx: Context, step: string, run: () => Promise<JsonRecord>): Promise<boolean> => {
  try {
    const detail = await run();
    ctx.report.cleanup.push({ step, status: "done", detail });
    log("cleanup", { step, status: "done", ...detail });
    return true;
  } catch (error: unknown) {
    const message = redactError(error);
    ctx.report.cleanup.push({ step, status: "failed", detail: { error: message } });
    ctx.report.blockers.push({ stage: "cleanup:" + step, error: message });
    log("cleanup", { step, status: "failed", error: message });
    return false;
  }
};

const deleteTriggers = async (ctx: Context): Promise<JsonRecord> => {
  const tag = ctx.inventory.worker_tag;
  if (tag === null) return { skipped: "worker tag not recorded" };
  const listed = (await listTriggers(ctx, tag))
    .map(asRecord)
    .map((entry) => asString(entry?.["trigger_uuid"]) ?? asString(entry?.["uuid"]) ?? asString(entry?.["id"]))
    .filter((entry) => entry !== null);
  const fromInventory: string[] = [ctx.inventory.trigger_uuid, ctx.inventory.rerun_trigger_uuid].filter((entry): entry is string => entry !== null);
  const targets: string[] = [...new Set([...fromInventory, ...listed])];
  const deleted: string[] = [];
  for (const uuid of targets) {
    const res = await ctx.cf("DELETE", "/builds/triggers/" + encodeURIComponent(uuid));
    const code = cfErrorCode(res);
    if (!(res.status === 200 || res.status === 204 || code === 12019)) {
      throw new Error("trigger delete " + uuid + " returned HTTP " + String(res.status) + " code " + String(code));
    }
    deleted.push(uuid);
  }
  const after = await listTriggers(ctx, tag);
  if (after.length !== 0) throw new Error("trigger list still holds " + String(after.length) + " entries");
  return { deleted, trigger_list_after: after.length };
};

const waitForTerminalBuilds = async (ctx: Context): Promise<JsonRecord> => {
  const tag = ctx.inventory.worker_tag;
  if (tag === null) return { skipped: "worker tag not recorded" };
  const deadline: number = Date.now() + BUILD_POLL_BOUND_MS;
  let polls: number = 0;
  for (;;) {
    const rows = await listBuilds(ctx, tag);
    polls += 1;
    const pending = rows.filter((row) => !isTerminalBuild(row));
    if (pending.length === 0) {
      return { polls, builds: rows.map((row) => ({ build_uuid: row.build_uuid, build_outcome: row.build_outcome })) };
    }
    if (Date.now() >= deadline) {
      const stuck = pending.map((row) => row.build_uuid + ":" + (row.build_outcome ?? row.status ?? "unknown"));
      throw new Error("builds still pending at the " + String(BUILD_POLL_BOUND_MS / 60_000) + "min bound: " + stuck.join(", "));
    }
    await Bun.sleep(BUILD_POLL_INTERVAL_MS);
  }
};

const deleteConnection = async (ctx: Context): Promise<JsonRecord> => {
  const uuid = ctx.inventory.connection_uuid;
  if (uuid === null) return { skipped: "connection uuid not recorded" };
  const first = await ctx.cf("DELETE", "/builds/repos/connections/" + encodeURIComponent(uuid));
  if (!(first.status === 200 || first.status === 204)) {
    throw new Error("connection delete returned HTTP " + String(first.status) + ": " + first.text.slice(0, 200));
  }
  const second = await ctx.cf("DELETE", "/builds/repos/connections/" + encodeURIComponent(uuid));
  const code = cfErrorCode(second);
  if (second.status !== 404 || code !== 12022) {
    throw new Error(
      "second connection delete expected HTTP 404 code 12022, got HTTP " + String(second.status) + " code " + String(code),
    );
  }
  return { first_delete: first.status, second_delete: second.status, second_delete_code: code };
};

const deleteAccess = async (ctx: Context): Promise<JsonRecord> => {
  const tag = ctx.inventory.worker_tag;
  if (tag === null) throw new Error("worker tag not recorded; the gate names cannot be checked");
  const appIds: string[] = ctx.inventory.access_app_ids;
  const tokenId: string | null = ctx.inventory.access_token_id;
  if (appIds.length === 0 && tokenId === null) return { skipped: "no access ids recorded" };
  for (const appId of appIds) {
    const res = await ctx.cf("DELETE", "/access/apps/" + encodeURIComponent(appId));
    if (!(res.status === 200 || res.status === 202 || res.status === 204 || res.status === 404)) {
      throw new Error("access app delete " + appId + " returned HTTP " + String(res.status));
    }
  }
  const tokenStatus: number | null =
    tokenId === null ? null : (await ctx.cf("DELETE", "/access/service_tokens/" + encodeURIComponent(tokenId))).status;
  if (tokenStatus !== null && !(tokenStatus === 200 || tokenStatus === 202 || tokenStatus === 204 || tokenStatus === 404)) {
    throw new Error("access service token delete returned HTTP " + String(tokenStatus));
  }
  const apps = (await cfListAll(ctx, "/access/apps", 50)).map(asRecord);
  const tokens = (await cfListAll(ctx, "/access/service_tokens", 50)).map(asRecord);
  const appIdsListed = apps.map((entry) => asString(entry?.["id"]) ?? "");
  const tokenIdsListed = tokens.map((entry) => asString(entry?.["id"]) ?? "");
  const names = [...apps, ...tokens].map((entry) => asString(entry?.["name"]) ?? "").filter((name) => name !== "");
  const gateAppName: string = "emdash-gate-worker-" + tag;
  const gateTokenName: string = "emdash-gate-" + tag;
  const idsAbsent: boolean = appIds.every((appId) => !appIdsListed.includes(appId));
  const tokenAbsent: boolean = tokenId === null || !tokenIdsListed.includes(tokenId);
  const namesAbsent: boolean = !names.includes(gateAppName) && !names.includes(gateTokenName);
  if (!idsAbsent || !tokenAbsent || !namesAbsent) {
    throw new Error(
      "access absence failed: ids_absent=" +
        String(idsAbsent) +
        " token_absent=" +
        String(tokenAbsent) +
        " names_absent=" +
        String(namesAbsent),
    );
  }
  return {
    app_ids_deleted: appIds.length,
    token_delete_status: tokenStatus,
    gate_names: [gateAppName, gateTokenName],
    apps_listed: appIdsListed.length,
    tokens_listed: tokenIdsListed.length,
  };
};

const deleteWorker = async (ctx: Context): Promise<JsonRecord> => {
  const name = ctx.inventory.worker_name;
  const removed = await wrangler(ctx, ["delete", "--name", name, "--force"]);
  if (removed.exitCode !== 0) {
    throw new Error("wrangler delete exited " + String(removed.exitCode) + ": " + removed.stderr.slice(0, 400));
  }
  const after = await ctx.cf("GET", "/workers/scripts/" + encodeURIComponent(name));
  const code = cfErrorCode(after);
  if (after.status !== 404 || code !== 10007) {
    throw new Error("worker read expected HTTP 404 code 10007, got HTTP " + String(after.status) + " code " + String(code));
  }
  return { wrangler_exit: removed.exitCode, read_status: after.status, read_code: code };
};

const deleteD1 = async (ctx: Context): Promise<JsonRecord> => {
  const name = ctx.inventory.d1_name;
  const id: string | null =
    ctx.inventory.d1_id ?? (await listD1(ctx)).find((entry) => entry.name === name)?.uuid ?? null;
  if (id === null) return { skipped: "d1 database neither recorded nor listed" };
  const removed = await wrangler(ctx, ["d1", "delete", name, "-y"]);
  if (removed.exitCode !== 0) {
    throw new Error("wrangler d1 delete exited " + String(removed.exitCode) + ": " + removed.stderr.slice(0, 400));
  }
  const after = await ctx.cf("GET", "/d1/database/" + encodeURIComponent(id));
  const code = cfErrorCode(after);
  if (after.status !== 404 || code !== 7404) {
    throw new Error("d1 read expected HTTP 404 code 7404, got HTTP " + String(after.status) + " code " + String(code));
  }
  return { wrangler_exit: removed.exitCode, read_status: after.status, read_code: code };
};

const deleteKv = async (ctx: Context): Promise<JsonRecord> => {
  const title = ctx.inventory.kv_title;
  const id: string | null =
    ctx.inventory.kv_id ?? (await listKvNamespaces(ctx)).find((entry) => entry.title === title)?.id ?? null;
  if (id === null) return { skipped: "kv namespace neither recorded nor listed" };
  const removed = await wrangler(ctx, ["kv", "namespace", "delete", "--namespace-id", id, "-y"]);
  if (removed.exitCode !== 0) {
    throw new Error("wrangler kv namespace delete exited " + String(removed.exitCode) + ": " + removed.stderr.slice(0, 400));
  }
  const after = await listKvNamespaces(ctx);
  if (after.some((entry) => entry.id === id || entry.title === title)) {
    throw new Error("kv namespace list still holds id " + id + " or title " + title);
  }
  return { wrangler_exit: removed.exitCode, listed_after: after.length };
};

const deleteR2 = async (ctx: Context): Promise<JsonRecord> => {
  const name = ctx.inventory.r2_name;
  const before = await listR2Buckets(ctx);
  if (!before.includes(name)) return { skipped: "bucket not listed" };
  const keys = await listR2ObjectKeys(ctx, name);
  for (const key of keys) {
    const res = await ctx.cf("DELETE", "/r2/buckets/" + encodeURIComponent(name) + "/objects/" + encodeURIComponent(key));
    if (!(res.status === 200 || res.status === 204)) {
      throw new Error("r2 object delete " + key + " returned HTTP " + String(res.status));
    }
  }
  const removed = await ctx.cf("DELETE", "/r2/buckets/" + encodeURIComponent(name));
  if (!(removed.status === 200 || removed.status === 204)) {
    throw new Error("r2 bucket delete returned HTTP " + String(removed.status) + ": " + removed.text.slice(0, 200));
  }
  const after = await listR2Buckets(ctx);
  if (after.includes(name)) throw new Error("r2 bucket list still holds " + name);
  return { objects_deleted: keys.length, bucket_delete_status: removed.status, buckets_listed: after.length };
};

const deleteRepo = async (ctx: Context): Promise<JsonRecord> => {
  const repoPath: string = "/repos/" + GITHUB_OWNER + "/" + ctx.inventory.repo_name;
  const removed = await ctx.gh("DELETE", repoPath);
  if (!(removed.status === 204 || removed.status === 202)) {
    throw new Error("github repo delete returned HTTP " + String(removed.status) + ": " + removed.text.slice(0, 200));
  }
  const after = await ctx.gh("GET", repoPath);
  if (after.status !== 404) throw new Error("github repo read after delete returned HTTP " + String(after.status));
  return { delete_status: removed.status, read_status: after.status };
};

const cleanupAll = async (ctx: Context): Promise<void> => {
  await refreshInventoryFromEvidence(ctx);
  const triggerOk: boolean = await cleanupStep(ctx, "builds.trigger-delete", () => deleteTriggers(ctx));
  if (!triggerOk) {
    ctx.report.cleanup.push({
      step: "remaining",
      status: "skipped",
      detail: { reason: "trigger delete or its empty list read failed" },
    });
    return;
  }
  const buildsOk: boolean = await cleanupStep(ctx, "builds.terminal-poll", () => waitForTerminalBuilds(ctx));
  if (!buildsOk) {
    ctx.report.cleanup.push({
      step: "remaining",
      status: "skipped",
      detail: { reason: "a build was still pending at the poll bound; Worker and Access deletes stopped per the grant" },
    });
    return;
  }
  await cleanupStep(ctx, "builds.connection-delete", () => deleteConnection(ctx));
  await cleanupStep(ctx, "access.gate-close", () => deleteAccess(ctx));
  await cleanupStep(ctx, "worker.delete", () => deleteWorker(ctx));
  await cleanupStep(ctx, "d1.delete", () => deleteD1(ctx));
  await cleanupStep(ctx, "kv.delete", () => deleteKv(ctx));
  await cleanupStep(ctx, "r2.delete", () => deleteR2(ctx));
  await cleanupStep(ctx, "github.repo-delete", () => deleteRepo(ctx));
};

const main = async (): Promise<number> => {
  const accountId = requireEnv("TAMDOMA_CF_ACCOUNT_ID");
  const cfToken = requireEnv("TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN");
  const githubToken = requireEnv("TAMDOMA_GITHUB_REPO_TOKEN");
  registerSecret(encodeURIComponent(githubToken));

  const registrySourcePath: string = findRegistrySourcePath();
  const registrySource = asRecord(Bun.YAML.parse(await readFile(registrySourcePath, "utf8")));
  const registryAccount = asArray(registrySource?.["accounts"])
    .map(asRecord)
    .find((entry) => entry?.["label"] === ACCOUNT_LABEL);
  if (registryAccount === undefined || registryAccount === null) {
    throw new Error("registry source " + registrySourcePath + " has no " + ACCOUNT_LABEL);
  }
  const subdomain = asString(registryAccount["workers_dev_subdomain"]);
  if (subdomain === null) throw new Error("registry account " + ACCOUNT_LABEL + " has no workers_dev_subdomain");

  const date: string = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const worker: string = "probe-" + date + "-launch-recovery-" + String(PROBE_INDEX);
  const scratchParent: string = path.join(REPO_ROOT, ".temp");
  await mkdir(scratchParent, { recursive: true });
  const scratchRoot: string = await mkdtemp(path.join(scratchParent, "launch-recovery-"));
  const projectDir: string = path.join(scratchRoot, "project");
  const evidenceDir: string = path.join(scratchRoot, "evidence");
  const handoffsDir: string = path.join(scratchRoot, "handoffs");
  await mkdir(evidenceDir, { recursive: true });

  const report: Report = {
    worker_name: worker,
    started_at: new Date().toISOString(),
    finished_at: null,
    scratch_root: scratchRoot,
    project_dir: projectDir,
    evidence_dir: evidenceDir,
    assertions: [],
    cleanup: [],
    blockers: [],
  };
  const ctx: Context = {
    worker,
    accountId,
    cfToken,
    githubToken,
    projectDir,
    evidenceDir,
    handoffsDir,
    subdomain,
    deployConfigPath: path.join(projectDir, "spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
    registryPath: path.join(projectDir, "spec", "shared", "infrastructure", "deploy-accounts.yaml"),
    receiptPath: path.join(evidenceDir, "conversion-receipt.json"),
    gateRecordPath: path.join(projectDir, "spec", "workspaces", "website", "infrastructure", "access-gate.json"),
    registryAccount,
    inventory: {
      worker_name: worker,
      worker_tag: null,
      d1_name: worker + "-emdash",
      d1_id: null,
      kv_title: worker + "-emdash-session",
      kv_id: null,
      r2_name: worker + "-emdash-media",
      repo_name: worker,
      repo_id: null,
      connection_uuid: null,
      trigger_uuid: null,
      rerun_trigger_uuid: null,
      access_app_ids: [],
      access_token_id: null,
    },
    report,
    cf: makeCf(accountId, cfToken),
    gh: makeGh(githubToken),
  };
  await saveInventory(ctx);
  log("start", { worker, scratch_root: scratchRoot, account_id: accountId });

  let exitCode: number = 0;
  try {
    await createThrowawayRepo(ctx);
    await bootstrapWorker(ctx);
    await initAndPush(ctx);
    await writeInputs(ctx);
    await fillLocal(ctx);
    await producePackage(ctx);
    let launchFailed: boolean = false;
    try {
      await launch(ctx, failingBringUpDeps(ctx));
    } catch (error: unknown) {
      launchFailed = true;
      log("launch.forced-failure", { error: redactError(error) });
    }
    recordAssertion(ctx, "setup.launch-failed-after-upload", launchFailed, {});
    if (!launchFailed) throw new Error("the forced failure did not fire; nothing to recover");
    await assertFailedLaunchState(ctx);
    await recover(ctx);
    await assertRecovery(ctx);
    await launch(ctx);
    await assertRerun(ctx);
  } catch (error: unknown) {
    const message = redactError(error);
    ctx.report.blockers.push({ stage: "run", error: message });
    log("failure", { error: message });
    exitCode = 1;
  }

  await cleanupAll(ctx);

  if (ctx.report.blockers.length > 0) exitCode = 1;
  if (ctx.report.assertions.some((assertion) => !assertion.ok)) exitCode = 1;
  report.finished_at = new Date().toISOString();
  await writeJson(path.join(evidenceDir, "report.json"), report);
  log("report", {
    path: path.join(evidenceDir, "report.json"),
    exit_code: exitCode,
    failed_assertions: report.assertions.filter((assertion) => !assertion.ok).map((assertion) => assertion.name),
    cleanup: report.cleanup.map((step) => step.step + ":" + step.status),
    blockers: report.blockers.length,
  });
  return exitCode;
};

try {
  process.exitCode = await main();
} catch (error: unknown) {
  console.error(redactError(error));
  process.exitCode = 1;
}
