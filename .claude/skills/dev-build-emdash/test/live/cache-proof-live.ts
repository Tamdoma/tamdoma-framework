#!/usr/bin/env bun
/**
 * Live proof for the cache-proof leaf (#263): one throwaway EmDash site on
 * workers.dev under the recorded grant, the P1 purge matrix per edit type,
 * P2 SWR/refill observations, the P4 cf-cache-status mix, a per-route-family
 * lifetime verdict, then the grant's cleanup order with an authenticated
 * absence read per step.
 *
 *   bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts
 *
 * Run from the framework checkout root: the account registry source
 * (.spec/shared/infrastructure/deploy-accounts.yaml, env names only) and .env
 * live there. Prints names, ids, statuses and timings only, never token
 * values. The admin bearer is read from the project's launch-saved .env
 * inside this process and registered for redaction.
 *
 * The scratch root sits under <repo>/.temp (gitignored): runLaunch converts
 * the project, registry, evidence and handoff paths to repo-relative paths
 * and halts LAUNCH_GUARD_FAILED for anything outside the checkout.
 *
 * Order: inventory.json before the first create -> GitHub repo -> inert
 * Worker and its tag -> fixture mutation (control route + routeRule) -> git
 * push -> deploy inputs -> fill -> package -> launch -> cache proof phase
 * (warm, P1 rows, expiry reads, P2, P4 mix) -> verdicts + report ->
 * cleanup on success and failure -> report.json / report.md.
 *
 * Exit 0 when launch reached gate close, every criterion c1-c4 is pass and
 * every cleanup step ends with its absence read. Expected purge gaps (G1
 * redirects, G5 menu tags on slug change) are recorded as verdict fails, not
 * script failures. Anything else is a blocker in report.json with its ids.
 */

import { existsSync } from "node:fs";
import net from "node:net";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { readSecret, redact, registerSecret } from "../../../_shared/libraries/secret-env";
import { startLocalEmDash } from "../../../dev-build-astro/kit/emdash/local-dev";
import { cliMain } from "../../scripts/launch-core";
import {
  computeVerdicts,
  proveCriteria,
  CONTROL_PATH,
  type CacheRead,
  type Measurement,
  type P1Row,
  type P2Row,
  type Verdict,
} from "./cache-proof-report";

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
const PROBE_INDEX: number = 4;
const LOCAL_ID: string = "emdash-src";
const LOCAL_POLL_MS: number = 180_000;
const BUILD_POLL_INTERVAL_MS: number = 15_000;
const BUILD_POLL_BOUND_MS: number = 600_000;
const TERMINAL_BUILD_OUTCOMES: ReadonlySet<string> = new Set(["success", "fail", "skipped", "cancelled", "terminated"]);

// Cache-proof measurement bounds.
const MAX_AGE_S = 300;
const EDIT_POLL_MS = 5_000;
const EDIT_BOUND_MS = 120_000;
const SCHEDULE_BOUND_MS = 210_000;
const REDIRECT_BOUND_MS = 480_000;
const REFILL_BOUND_MS = 60_000;
const EXPIRY_MARGIN_MS = 30_000;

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

interface ReportShape {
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
  report: ReportShape;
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

const findRegistrySourcePath = async (): Promise<string> => {
  const candidates: string[] = [path.resolve(process.cwd(), REGISTRY_SOURCE_REL), path.join(REPO_ROOT, REGISTRY_SOURCE_REL)];
  // .spec is consumer-owned runtime state: the worktree carries none, so the
  // registered checkout's registry source is resolved through the shared
  // .git dir like the media-range live script does.
  const common = await runCommand(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], REPO_ROOT);
  if (common.exitCode === 0) {
    const mainCheckout = path.dirname(common.stdout.trim());
    candidates.push(path.join(mainCheckout, REGISTRY_SOURCE_REL));
  }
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

const createThrowawayRepo = async (ctx: Context): Promise<void> => {
  const created = await ctx.gh("POST", "/orgs/" + GITHUB_OWNER + "/repos", {
    name: ctx.inventory.repo_name,
    private: true,
    description: "cache-proof throwaway probe; deleted by the run",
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

const CONTROL_ROUTE_SOURCE = `---
// Control route for the cache-proof leaf (fixture mutation). Reads no entry,
// menu or settings; outside every lifetime verdict.
Astro.cache.set({ tags: ["cache-proof-control"] });
---
<html><body><p>cache-proof-control {MARKER}</p></body></html>
`;

const mutateFixture = async (ctx: Context, marker: string): Promise<void> => {
  await cp(KIT_SITE, ctx.projectDir, { recursive: true });
  // The kit seed ships a redirect; emdash setup applies the declared seed
  // before import, and the import TARGET_NOT_EMPTY guard refuses a target
  // that already holds one. A fresh consumer site does not seed redirects.
  const seedPath: string = path.join(ctx.projectDir, "seed", "seed.json");
  const seedDoc: JsonRecord | null = asRecord(parseJson(await readFile(seedPath, "utf8")));
  if (seedDoc === null) throw new Error("kit seed.json is not a JSON object");
  delete seedDoc["redirects"];
  await writeFile(seedPath, JSON.stringify(seedDoc, null, 2) + "\n");
  // Control route: cached via its own routeRule, outside every verdict.
  await writeFile(
    path.join(ctx.projectDir, "src", "pages", "cache-control.astro"),
    CONTROL_ROUTE_SOURCE.replace("{MARKER}", marker),
  );
  const configPath: string = path.join(ctx.projectDir, "astro.config.mjs");
  const configText: string = await readFile(configPath, "utf8");
  const anchor = "    '/spring-sale/v/[variant]': { maxAge: 300, swr: 86400 },";
  if (!configText.includes(anchor)) throw new Error("astro.config.mjs routeRules anchor missing");
  await writeFile(
    configPath,
    configText.replace(anchor, anchor + "\n    '/cache-control': { maxAge: 300, swr: 86400 },"),
  );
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

const launch = async (ctx: Context): Promise<void> => {
  await cliMain([
    "--launch",
    "--project",
    ctx.projectDir,
    "--registry",
    ctx.registryPath,
    "--deploy-config",
    ctx.deployConfigPath,
    "--evidence-dir",
    ctx.evidenceDir,
    "--handoffs",
    ctx.handoffsDir,
    "--conversion-receipt",
    ctx.receiptPath,
  ]);
  log("launch.done", { launch_json: path.join(ctx.evidenceDir, "launch.json") });
};

const assertLaunchEvidence = async (ctx: Context): Promise<void> => {
  const tag = ctx.inventory.worker_tag;
  if (tag === null) throw new Error("worker tag is not recorded; assertions cannot run");
  const deploy = await readDeployConfig(ctx);
  const builds = asRecord(deploy["builds"]) ?? {};
  const connectionUuid = asString(builds["repo_connection_uuid"]);
  const triggerUuid = asString(builds["production_trigger_uuid"]);
  ctx.inventory.connection_uuid = connectionUuid ?? ctx.inventory.connection_uuid;
  ctx.inventory.trigger_uuid = triggerUuid ?? ctx.inventory.trigger_uuid;
  const resources = asRecord(asRecord(asRecord(deploy["worker"])?.["emdash"])?.["resources"]) ?? {};
  ctx.inventory.d1_id = asString(resources["d1_database_id"]) ?? ctx.inventory.d1_id;
  ctx.inventory.kv_id = asString(resources["session_kv_id"]) ?? ctx.inventory.kv_id;
  await saveInventory(ctx);
  recordAssertion(ctx, "deploy.builds-ids-persisted", connectionUuid !== null && triggerUuid !== null, {
    repo_connection_uuid: connectionUuid,
    production_trigger_uuid: triggerUuid,
  });
  const launchJson = asRecord(parseJson(await readFile(path.join(ctx.evidenceDir, "launch.json"), "utf8"))) ?? {};
  const claim = asRecord(launchJson["claim"]);
  const importEvidence = asRecord(launchJson["import"]);
  const liveness = asRecord(launchJson["liveness"]);
  const gateClose = asRecord(launchJson["gateClose"]);
  recordAssertion(ctx, "launch.claim", asString(claim?.["adminId"]) !== null, { admin_id: claim?.["adminId"] ?? null });
  recordAssertion(
    ctx,
    "launch.import-verified",
    importEvidence?.["verification"] === "verified" && importEvidence?.["receiptDigestValid"] === true,
    { verification: importEvidence?.["verification"] ?? null, receipt_digest_valid: importEvidence?.["receiptDigestValid"] ?? null },
  );
  recordAssertion(ctx, "launch.liveness", liveness?.["status_code"] === 200, {
    url: liveness?.["url"] ?? null,
    status_code: liveness?.["status_code"] ?? null,
  });
  recordAssertion(ctx, "launch.gate-closed", asString(gateClose?.["closedAt"]) !== null, {
    closed_at: gateClose?.["closedAt"] ?? null,
  });
};

// ---------------------------------------------------------------------------
// Cache proof phase
// ---------------------------------------------------------------------------

type SiteReader = (pagePath: string) => Promise<CacheRead>;

interface ProofCtx {
  site: string;
  variantPaths: string[];
  api: (method: string, apiPath: string, body?: JsonRecord) => Promise<HttpResult>;
  anon: SiteReader;
  data: (r: HttpResult) => JsonRecord | null;
  itemOf: (r: HttpResult) => JsonRecord | null;
  warmAt: Map<string, number>;
  /** Every CMS-bearing page warmed this run; shared-dependency edits poll all of them. */
  cmsPaths: Set<string>;
  measurements: Measurement[];
  p1: P1Row[];
  p2: P2Row[];
}

const mark = (label: string): string => "cp-" + label + "-" + Date.now().toString(36);

const readAnon = async (site: string, pagePath: string, phase: string): Promise<CacheRead> => {
  const res = await fetch(site + pagePath, { redirect: "manual" });
  const text = await res.text();
  const ageHeader = res.headers.get("age");
  return {
    path: pagePath,
    phase,
    status: res.headers.get("cf-cache-status"),
    age: ageHeader === null ? null : Number(ageHeader),
    body_has_edit: null,
    http_status: res.status,
    location: res.headers.get("location"),
    at: new Date().toISOString(),
  };
};

const warmPath = async (p: ProofCtx, pagePath: string, family: string, cms = false): Promise<CacheRead[]> => {
  const cold = await p.anon(pagePath);
  cold.phase = "cold";
  p.measurements.push({ family, phase: "cold", status: cold.status });
  const warm = await p.anon(pagePath);
  warm.phase = "warm";
  p.measurements.push({ family, phase: "warm", status: warm.status });
  p.warmAt.set(pagePath, Date.now());
  if (cms) p.cmsPaths.add(pagePath);
  return [cold, warm];
};

/** Re-warm a page and return the fresh HIT read for checkUnaffected's `before`. UPDATING means the edge is revalidating an old copy; keep reading until a real HIT or the bound. */
const rewarmFor = async (p: ProofCtx, pagePath: string): Promise<CacheRead> => {
  const deadline = Date.now() + REFILL_BOUND_MS;
  let warm = await p.anon(pagePath);
  while (warm.status !== "HIT") {
    if (Date.now() >= deadline) break;
    await Bun.sleep(1000);
    warm = await p.anon(pagePath);
  }
  warm.phase = "unaffected-warm";
  p.warmAt.set(pagePath, Date.now());
  return warm;
};

/** Poll a page until a cache HIT or the bound expires; returns the ordered statuses. */
const observeRefill = async (p: ProofCtx, pagePath: string, boundMs: number): Promise<string[]> => {
  const statuses: string[] = [];
  const deadline = Date.now() + boundMs;
  for (;;) {
    const res = await p.anon(pagePath);
    statuses.push(res.status ?? "ABSENT");
    if (res.status === "HIT" || Date.now() >= deadline) return statuses;
    await Bun.sleep(EDIT_POLL_MS);
  }
};

/** Poll until the predicate holds or the bound expires; returns the observed reads. */
const pollUntil = async (
  p: ProofCtx,
  pagePath: string,
  predicate: (read: CacheRead, body: string) => boolean,
  boundMs: number,
  phase: string,
  onTick?: (elapsedMs: number) => Promise<CacheRead[]>,
): Promise<{ reads: CacheRead[]; seen_at_ms: number | null }> => {
  const reads: CacheRead[] = [];
  const deadline: number = Date.now() + boundMs;
  const start: number = Date.now();
  for (;;) {
    const res = await fetch(p.site + pagePath, { redirect: "manual" });
    const text = await res.text();
    const ageHeader = res.headers.get("age");
    const read: CacheRead = {
      path: pagePath,
      phase,
      status: res.headers.get("cf-cache-status"),
      age: ageHeader === null ? null : Number(ageHeader),
      body_has_edit: null,
      http_status: res.status,
      location: res.headers.get("location"),
      at: new Date().toISOString(),
    };
    const hit: boolean = predicate(read, text);
    read.body_has_edit = hit;
    reads.push(read);
    if (hit) return { reads, seen_at_ms: Date.now() - start };
    if (onTick !== undefined) reads.push(...(await onTick(Date.now() - start)));
    if (Date.now() >= deadline) return { reads, seen_at_ms: null };
    await Bun.sleep(EDIT_POLL_MS);
  }
};

/** Resolve an entry's id by slug: GET by slug first, else the collection list. */
const entryIdFor = async (p: ProofCtx, collection: string, slug: string): Promise<string> => {
  const direct = await p.api("GET", "/content/" + collection + "/" + slug);
  const directId = asString(p.itemOf(direct)?.["id"]);
  if (direct.status === 200 && directId !== null) return directId;
  const list = await p.api("GET", "/content/" + collection + "?limit=100");
  const items = asArray(p.data(list)?.["items"] ?? p.data(list));
  const found = items.map(asRecord).find((entry) => asString(entry?.["slug"]) === slug);
  const id = asString(found?.["id"]);
  if (id === null) throw new Error("no " + collection + " entry id for slug " + slug);
  return id;
};

const SERVED_FROM_CACHE: ReadonlySet<string> = new Set(["HIT"]);

/**
 * The unaffected copy must stay HIT before its natural expiry. Two reads 10 s
 * apart: the first proves the copy survived the write, the second proves
 * continuity. A copy repopulated after a purge shows read1.age < before.age
 * and fails rising; a surviving copy keeps rising across both reads.
 */
const checkUnaffected = async (p: ProofCtx, check: string, before: CacheRead): Promise<{ hit: boolean; rising: boolean | null; reads: CacheRead[] }> => {
  const read1 = await p.anon(check);
  read1.phase = "unaffected-post";
  await Bun.sleep(10_000);
  const read2 = await p.anon(check);
  read2.phase = "unaffected-post";
  const hit: boolean = before.status === "HIT" && read1.status === "HIT" &&
    before.age !== null && read1.age !== null && before.age < MAX_AGE_S && read1.age < MAX_AGE_S;
  const rising: boolean | null =
    read1.status !== "HIT" || read1.age === null || before.age === null ? null :
    read1.age < before.age ? false :
    read2.status === "HIT" && read2.age !== null ? read2.age > read1.age : null;
  return { hit, rising, reads: [read1, read2] };
};

/** Variant names are read from the deployed site's own registry, not hardcoded. */
const discoverVariantPaths = async (ctx: Context): Promise<string[]> => {
  const registryPath = path.join(ctx.projectDir, "src", "offers", "spring-sale", "variants.ts");
  if (!existsSync(registryPath)) return [];
  const source = await readFile(registryPath, "utf8");
  const names: string[] = [];
  for (const match of source.matchAll(/^\s+([a-zA-Z0-9_-]+)\s*:\s*\{/gm)) {
    if (match[1] !== undefined) names.push(match[1]);
  }
  return names;
};

const runP1 = async (ctx: Context, p: ProofCtx): Promise<void> => {
  const data = p.data;
  const itemOf = p.itemOf;

  const pushRow = (row: P1Row): void => {
    p.p1.push(row);
    log("p1.row", {
      edit: row.edit,
      visible_s: row.edit_visible_within_s,
      unaffected_hit: row.unaffected_hit,
      unaffected_rising: row.unaffected_age_rising,
    });
  };

  // -- save (pages entry on /about), unaffected: /locations/north-town ------
  {
    const marker: string = mark("save");
    const warmReads = await warmPath(p, "/about", "/about", true);
    const unaffectedWarm = await warmPath(p, "/locations/north-town", "/locations/north-town", true);
    warmReads.push(...(await warmPath(p, "/locations/south-town", "/locations/south-town", true)));
    warmReads.push(...(await warmPath(p, "/sitemap.xml", "/sitemap.xml")));
    const got = await p.api("GET", "/content/pages/" + (await entryIdFor(p, "pages", "about")));
    const item = itemOf(got) ?? {};
    const rev = asString(data(got)?.["_rev"]);
    const entryData = asRecord(item["data"]) ?? {};
    const newData: JsonRecord = { ...entryData, heading: "About cache proof " + marker };
    const edited = await p.api("PUT", "/content/pages/about", { data: newData, ...(rev === null ? {} : { _rev: rev }) });
    if (edited.status !== 200) throw new Error("save PUT /content/pages/about -> " + String(edited.status));
    const after = await pollUntil(p, "/about", (read, body) => body.includes(marker), EDIT_BOUND_MS, "after");
    const unaffected = await checkUnaffected(p, "/locations/north-town", unaffectedWarm[1] as CacheRead);
    const purgeStatuses = after.reads.map((read) => read.status ?? "ABSENT");
    if (purgeStatuses.at(-1) !== "HIT") purgeStatuses.push(...(await observeRefill(p, "/about", REFILL_BOUND_MS)));
    p.p2.push({ after: "purge", statuses: purgeStatuses });
    pushRow({
      edit: "save",
      affected: ["/about"],
      edit_visible_within_s: after.seen_at_ms === null ? null : after.seen_at_ms / 1000,
      unaffected_check: "/locations/north-town",
      unaffected_hit: unaffected.hit,
      unaffected_age_rising: unaffected.rising,
      reads: [...warmReads, ...after.reads, ...unaffected.reads],
    });
  }

  // -- offer entry save reaches /spring-sale and the variant routes ---------
  {
    const marker: string = mark("offer");
    const variantPaths: string[] = ["/spring-sale", ...(await discoverVariantPaths(ctx)).map((name) => "/spring-sale/v/" + name)];
    p.variantPaths = variantPaths;
    const warmReads: CacheRead[] = [];
    for (const pagePath of variantPaths) warmReads.push(...(await warmPath(p, pagePath, pagePath, true)));
    const unaffectedWarm = await rewarmFor(p, "/about");
    const entryIds = asRecord(parseJson(await readFile(path.join(ctx.projectDir, "src", "emdash", "entry-ids.json"), "utf8")));
    const offerId = asString(asRecord(entryIds?.["offers"])?.["spring_sale"]);
    if (offerId === null) throw new Error("entry-ids.json has no offers.spring_sale");
    const got = await p.api("GET", "/content/spring_sale/" + offerId);
    const item = itemOf(got) ?? {};
    const rev = asString(data(got)?.["_rev"]);
    const entryData = asRecord(item["data"]) ?? {};
    const newData: JsonRecord = { ...entryData, subheadline: "Offer cache proof " + marker, title: "Spring Sale " + marker };
    const edited = await p.api("PUT", "/content/spring_sale/" + offerId, { data: newData, ...(rev === null ? {} : { _rev: rev }) });
    if (edited.status !== 200) throw new Error("offer PUT -> " + String(edited.status));
    const reads: CacheRead[] = [...warmReads];
    let worst: number | null = 0;
    for (const pagePath of variantPaths) {
      const after = await pollUntil(p, pagePath, (read, body) => body.includes(marker), EDIT_BOUND_MS, "after");
      reads.push(...after.reads);
      if (after.seen_at_ms === null) worst = null;
      else if (worst !== null) worst = Math.max(worst, after.seen_at_ms);
    }
    const unaffected = await checkUnaffected(p, "/about", unaffectedWarm);
    pushRow({
      edit: "offer_save",
      affected: variantPaths,
      edit_visible_within_s: worst === null ? null : (worst as number) / 1000,
      unaffected_check: "/about",
      unaffected_hit: unaffected.hit,
      unaffected_age_rising: unaffected.rising,
      reads: [...reads, ...unaffected.reads],
    });
  }

  // -- create + publish + save + delete on a probe blog entry ---------------
  {
    const marker: string = mark("post");
    const slug = "cp-post-" + Date.now().toString(36);
    const created = await p.api("POST", "/content/blog", {
      slug,
      status: "draft",
      data: { title: "Cache proof post " + marker, excerpt: marker },
    });
    const entryId = asString(itemOf(created)?.["id"]);
    if (created.status !== 201 || entryId === null) throw new Error("POST /content/blog -> " + String(created.status));
    const pagePath = "/blog/" + slug;
    const got = await p.api("GET", "/content/blog/" + entryId);
    const rev = asString(data(got)?.["_rev"]);
    const unaffectedWarm = await rewarmFor(p, "/about");
    const published = await p.api("POST", "/content/blog/" + entryId + "/publish", rev === null ? {} : { _rev: rev });
    if (published.status !== 200) throw new Error("publish -> " + String(published.status));
    const coldRead = await p.anon(pagePath);
    const seen: CacheRead[] = [coldRead];
    const served = await pollUntil(p, pagePath, (read, body) => read.http_status === 200 && body.includes(marker), EDIT_BOUND_MS, "after");
    p.measurements.push({ family: pagePath, phase: "cold", status: coldRead.status });
    p.measurements.push({ family: pagePath, phase: "warm", status: served.reads.at(-1)?.status ?? null });
    p.warmAt.set(pagePath, Date.now());
    p.cmsPaths.add(pagePath);
    const unaffected = await checkUnaffected(p, "/about", unaffectedWarm);
    pushRow({
      edit: "create",
      affected: [pagePath],
      edit_visible_within_s: served.seen_at_ms === null ? null : served.seen_at_ms / 1000,
      unaffected_check: "/about",
      unaffected_hit: unaffected.hit,
      unaffected_age_rising: unaffected.rising,
      reads: [...seen, ...served.reads, unaffectedWarm, ...unaffected.reads],
    });
    pushRow({
      edit: "publish",
      affected: [pagePath],
      edit_visible_within_s: served.seen_at_ms === null ? null : served.seen_at_ms / 1000,
      unaffected_check: "/about",
      unaffected_hit: unaffected.hit,
      unaffected_age_rising: unaffected.rising,
      reads: [...seen, ...served.reads, unaffectedWarm, ...unaffected.reads],
    });
    // warm it, save, then delete
    await warmPath(p, pagePath, pagePath, true);
    const got2 = await p.api("GET", "/content/blog/" + entryId);
    const item2 = itemOf(got2) ?? {};
    const rev2 = asString(data(got2)?.["_rev"]);
    const data2 = asRecord(item2["data"]) ?? {};
    const edited = await p.api("PUT", "/content/blog/" + entryId, {
      data: { ...data2, title: "Cache proof post " + marker + "-saved" },
      ...(rev2 === null ? {} : { _rev: rev2 }),
    });
    if (edited.status !== 200) throw new Error("blog save PUT -> " + String(edited.status));
    const unaffectedWarm2 = await rewarmFor(p, "/about");
    const afterSave = await pollUntil(p, pagePath, (read, body) => body.includes(marker + "-saved"), EDIT_BOUND_MS, "after");
    const unaffected2 = await checkUnaffected(p, "/about", unaffectedWarm2);
    pushRow({
      edit: "save",
      affected: [pagePath],
      edit_visible_within_s: afterSave.seen_at_ms === null ? null : afterSave.seen_at_ms / 1000,
      unaffected_check: "/about",
      unaffected_hit: unaffected2.hit,
      unaffected_age_rising: unaffected2.rising,
      reads: [unaffectedWarm2, ...afterSave.reads, ...unaffected2.reads],
    });
    const deleted = await p.api("DELETE", "/content/blog/" + entryId);
    const perm = await p.api("DELETE", "/content/blog/" + entryId + "/permanent");
    if (deleted.status !== 200 || perm.status !== 200) throw new Error("blog delete -> " + String(deleted.status) + "/" + String(perm.status));
    const unaffectedWarm3 = await rewarmFor(p, "/locations/south-town");
    const afterDel = await pollUntil(p, pagePath, (read) => read.http_status === 404, EDIT_BOUND_MS, "after");
    p.cmsPaths.delete(pagePath);
    const unaffected3 = await checkUnaffected(p, "/locations/south-town", unaffectedWarm3);
    pushRow({
      edit: "delete",
      affected: [pagePath],
      edit_visible_within_s: afterDel.seen_at_ms === null ? null : afterDel.seen_at_ms / 1000,
      unaffected_check: "/locations/south-town",
      unaffected_hit: unaffected3.hit,
      unaffected_age_rising: unaffected3.rising,
      reads: [unaffectedWarm3, ...afterDel.reads, ...unaffected3.reads],
    });
  }

  // -- menu item label change (control route is the unaffected check) -------
  {
    const marker: string = mark("menu");
    const warmCms: CacheRead[] = [];
    for (const pagePath of [...p.cmsPaths]) warmCms.push(...(await warmPath(p, pagePath, pagePath)));
    const controlWarm = await warmPath(p, CONTROL_PATH, CONTROL_PATH);
    const menuGet = await p.api("GET", "/menus/primary");
    const items = asArray(data(menuGet)?.["items"] ?? itemOf(menuGet)?.["items"]);
    const itemRec =
      items.map(asRecord).find((entry) => (asString(entry?.["label"]) ?? "").startsWith("North Town")) ??
      items.map(asRecord).find((entry) => asString(entry?.["ref"]) === "loc:north-town") ??
      asRecord(items[1]);
    const itemId = asString(itemRec?.["id"]);
    if (itemId === null) throw new Error("menu primary has no loc:north-town item id");
    const menuPages: string[] = [...p.cmsPaths];
    const put = await p.api("PUT", "/menus/primary/items/" + itemId, { label: "North Town " + marker });
    if (put.status !== 200) throw new Error("menu item PUT -> " + String(put.status));
    const reads: CacheRead[] = [...warmCms];
    const polls = await Promise.all(
      menuPages.map((pagePath) => pollUntil(p, pagePath, (read, body) => body.includes("North Town " + marker), EDIT_BOUND_MS, "after")),
    );
    let worst: number | null = 0;
    for (const after of polls) {
      reads.push(...after.reads);
      if (after.seen_at_ms === null) worst = null;
      else if (worst !== null) worst = Math.max(worst, after.seen_at_ms);
    }
    const unaffected = await checkUnaffected(p, CONTROL_PATH, controlWarm[1] as CacheRead);
    pushRow({
      edit: "menu",
      affected: menuPages,
      edit_visible_within_s: worst === null ? null : (worst as number) / 1000,
      unaffected_check: CONTROL_PATH,
      unaffected_hit: unaffected.hit,
      unaffected_age_rising: unaffected.rising,
      reads: [...reads, ...unaffected.reads],
    });
  }

  // -- settings change (control route is the unaffected check) --------------
  {
    const marker: string = mark("settings");
    const warmCms: CacheRead[] = [];
    const settingsPages: string[] = [...p.cmsPaths];
    for (const pagePath of settingsPages) {
      const r = await p.anon(pagePath);
      r.phase = "warm";
      warmCms.push(r);
    }
    const controlWarm = await rewarmFor(p, CONTROL_PATH);
    const put = await p.api("POST", "/settings", { title: "Fixture Site " + marker });
    if (put.status !== 200) throw new Error("settings POST -> " + String(put.status));
    const reads: CacheRead[] = [...warmCms];
    const polls = await Promise.all(
      settingsPages.map((pagePath) => pollUntil(p, pagePath, (read, body) => body.includes(marker), EDIT_BOUND_MS, "after")),
    );
    let worst: number | null = 0;
    for (const after of polls) {
      reads.push(...after.reads);
      if (after.seen_at_ms === null) worst = null;
      else if (worst !== null) worst = Math.max(worst, after.seen_at_ms);
    }
    const unaffected = await checkUnaffected(p, CONTROL_PATH, controlWarm);
    pushRow({
      edit: "settings",
      affected: settingsPages,
      edit_visible_within_s: worst === null ? null : (worst as number) / 1000,
      unaffected_check: CONTROL_PATH,
      unaffected_hit: unaffected.hit,
      unaffected_age_rising: unaffected.rising,
      reads: [...reads, ...unaffected.reads],
    });
  }

  // -- slug change on a menu-linked locations entry (expected G5 fail) ------
  {
    const warmCms: CacheRead[] = [];
    const warmed = await warmPath(p, "/locations/north-town", "/locations/north-town");
    warmCms.push(...warmed);
    const unaffectedSlug = await rewarmFor(p, CONTROL_PATH);
    const locId = await entryIdFor(p, "locations", "north-town");
    const got = await p.api("GET", "/content/locations/" + locId);
    const item = itemOf(got) ?? {};
    const rev = asString(data(got)?.["_rev"]);
    const newSlug = "north-town-moved-" + Date.now().toString(36);
    const put = await p.api("PUT", "/content/locations/" + locId, {
      slug: newSlug,
      ...(rev === null ? {} : { _rev: rev }),
    });
    if (put.status !== 200) throw new Error("slug PUT -> " + String(put.status));
    const slugCms: string[] = [...p.cmsPaths].filter((pagePath) => pagePath !== "/locations/north-town");
    const oldRoute = await pollUntil(p, "/locations/north-town", (read) => read.http_status === 404, EDIT_BOUND_MS, "after");
    const newRoute = await pollUntil(p, "/locations/" + newSlug, (read, body) => read.http_status === 200 && body.includes("North Town"), EDIT_BOUND_MS, "after");
    const menuLinks = await Promise.all(
      slugCms.map((pagePath) => pollUntil(p, pagePath, (read, body) => body.includes("/locations/" + newSlug), EDIT_BOUND_MS, "after")),
    );
    const unaffected = await checkUnaffected(p, CONTROL_PATH, unaffectedSlug);
    const sees: Array<number | null> = [oldRoute.seen_at_ms, newRoute.seen_at_ms, ...menuLinks.map((poll) => poll.seen_at_ms)];
    pushRow({
      edit: "slug_change",
      affected: ["/locations/north-town", ...slugCms],
      edit_visible_within_s: sees.includes(null) ? null : Math.max(...(sees as number[])) / 1000,
      unaffected_check: CONTROL_PATH,
      unaffected_hit: unaffected.hit,
      unaffected_age_rising: unaffected.rising,
      reads: [...warmCms, ...oldRoute.reads, ...newRoute.reads, ...menuLinks.flatMap((poll) => poll.reads), unaffectedSlug, ...unaffected.reads],
    });
  }

  // -- scheduled publish (cron is every minute in the deployed config) ------
  {
    const marker: string = mark("sched");
    const slug = "cp-sched-" + Date.now().toString(36);
    const created = await p.api("POST", "/content/blog", {
      slug,
      status: "draft",
      data: { title: "Scheduled cache proof " + marker, excerpt: marker },
    });
    const entryId = asString(itemOf(created)?.["id"]);
    if (created.status !== 201 || entryId === null) throw new Error("scheduled POST -> " + String(created.status));
    const got = await p.api("GET", "/content/blog/" + entryId);
    const rev = asString(data(got)?.["_rev"]);
    const at = new Date(Date.now() + 90_000).toISOString();
    const scheduled = await p.api("POST", "/content/blog/" + entryId + "/schedule", {
      scheduledAt: at,
      ...(rev === null ? {} : { _rev: rev }),
    });
    if (scheduled.status !== 200) throw new Error("schedule POST -> " + String(scheduled.status));
    const pagePath = "/blog/" + slug;
    const unaffectedWarm = await rewarmFor(p, "/locations/south-town");
    const immediate = await checkUnaffected(p, "/locations/south-town", unaffectedWarm);
    let midRead: CacheRead | null = null;
    const after = await pollUntil(p, pagePath, (read, body) => read.http_status === 200 && body.includes(marker), SCHEDULE_BOUND_MS, "after", async (elapsed) => {
      if (midRead !== null || elapsed < 60_000) return [];
      midRead = await p.anon("/locations/south-town");
      midRead.phase = "mid";
      return [midRead];
    });
    const unaffected = await checkUnaffected(p, "/locations/south-town", unaffectedWarm);
    if (after.seen_at_ms !== null) {
      const warm = await p.anon(pagePath);
      warm.phase = "warm";
      p.measurements.push({ family: pagePath, phase: "cold", status: after.reads.find((read) => read.http_status === 200)?.status ?? null });
      p.measurements.push({ family: pagePath, phase: "warm", status: warm.status });
      p.warmAt.set(pagePath, Date.now());
      p.cmsPaths.add(pagePath);
    }
    pushRow({
      edit: "scheduled",
      affected: [pagePath],
      edit_visible_within_s: after.seen_at_ms === null ? null : after.seen_at_ms / 1000,
      unaffected_check: "/locations/south-town",
      unaffected_hit: immediate.hit,
      unaffected_age_rising: immediate.rising,
      reads: [unaffectedWarm, ...immediate.reads, ...(midRead === null ? [] : [midRead]), ...after.reads, ...unaffected.reads],
    });
  }

  // -- redirect create / change / delete on /cp-redirect (expected G1) ------
  {
    const pagePath = "/cp-redirect";
    const warm = await warmPath(p, pagePath, pagePath);
    const unaffectedWarm = await rewarmFor(p, "/about");
    let midRead: CacheRead | null = null;
    const midTick = async (elapsed: number): Promise<CacheRead[]> => {
      if (midRead !== null || elapsed < 120_000) return [];
      const read = await p.anon("/about");
      read.phase = "mid";
      midRead = read;
      return [read];
    };
    const created = await p.api("POST", "/redirects", { source: pagePath, destination: "/about", type: 301, groupName: "cache-proof" });
    const redirectId = asString(itemOf(created)?.["id"]);
    if (created.status !== 201 || redirectId === null) throw new Error("redirect POST -> " + String(created.status));
    const immediate = await checkUnaffected(p, "/about", unaffectedWarm);
    const afterCreate = await pollUntil(
      p,
      pagePath,
      (read) => read.http_status === 301 && read.location === "/about",
      REDIRECT_BOUND_MS,
      "after",
      midTick,
    );
    const unaffected = await checkUnaffected(p, "/about", immediate.reads[1] as CacheRead);
    pushRow({
      edit: "redirect_create",
      affected: [pagePath],
      edit_visible_within_s: afterCreate.seen_at_ms === null ? null : afterCreate.seen_at_ms / 1000,
      unaffected_check: "/about",
      unaffected_hit: immediate.hit,
      unaffected_age_rising: immediate.rising,
      reads: [...warm, unaffectedWarm, ...immediate.reads, ...afterCreate.reads, ...unaffected.reads],
    });

    const unaffectedWarm2 = await rewarmFor(p, "/about");
    const changed = await p.api("PUT", "/redirects/" + redirectId, { destination: "/spring-sale" });
    if (changed.status !== 200) throw new Error("redirect PUT -> " + String(changed.status));
    const immediate2 = await checkUnaffected(p, "/about", unaffectedWarm2);
    const afterChange = await pollUntil(
      p,
      pagePath,
      (read) => read.http_status === 301 && read.location === "/spring-sale",
      REDIRECT_BOUND_MS,
      "after",
      midTick,
    );
    const unaffected2 = await checkUnaffected(p, "/about", immediate2.reads[1] as CacheRead);
    pushRow({
      edit: "redirect_change",
      affected: [pagePath],
      edit_visible_within_s: afterChange.seen_at_ms === null ? null : afterChange.seen_at_ms / 1000,
      unaffected_check: "/about",
      unaffected_hit: immediate2.hit,
      unaffected_age_rising: immediate2.rising,
      reads: [unaffectedWarm2, ...immediate2.reads, ...afterChange.reads, ...unaffected2.reads],
    });

    const unaffectedWarm3 = await rewarmFor(p, "/about");
    const deleted = await p.api("DELETE", "/redirects/" + redirectId);
    if (deleted.status !== 200) throw new Error("redirect DELETE -> " + String(deleted.status));
    const immediate3 = await checkUnaffected(p, "/about", unaffectedWarm3);
    const afterDelete = await pollUntil(p, pagePath, (read) => read.http_status === 404, REDIRECT_BOUND_MS, "after", midTick);
    const unaffected3 = await checkUnaffected(p, "/about", immediate3.reads[1] as CacheRead);
    pushRow({
      edit: "redirect_delete",
      affected: [pagePath],
      edit_visible_within_s: afterDelete.seen_at_ms === null ? null : afterDelete.seen_at_ms / 1000,
      unaffected_check: "/about",
      unaffected_hit: immediate3.hit,
      unaffected_age_rising: immediate3.rising,
      reads: [unaffectedWarm3, ...immediate3.reads, ...afterDelete.reads, ...unaffected3.reads],
    });
  }
};

const runExpiryReads = async (p: ProofCtx): Promise<void> => {
  // Wait until the most recently warmed copy is past maxAge, then take an
  // expired read on every warmed path so every measured family completes the
  // cold/warm/expired cycle.
  const entries: Array<[string, number]> = [...p.warmAt.entries()];
  const readyAt: number = Math.max(...entries.map(([, at]) => at)) + MAX_AGE_S * 1000 + EXPIRY_MARGIN_MS;
  const waitMs: number = readyAt - Date.now();
  if (waitMs > 0) {
    log("expiry.wait", { wait_s: Math.round(waitMs / 1000) });
    await Bun.sleep(waitMs);
  }
  const paths: string[] = [...new Set([...p.warmAt.keys(), "/sitemap.xml", "/cp-redirect"])];
  for (const pagePath of paths) {
    const expired = await p.anon(pagePath);
    expired.phase = "expired";
    p.measurements.push({ family: pagePath, phase: "expired", status: expired.status });
    if (pagePath === "/about") {
      const refillStatuses = await observeRefill(p, "/about", REFILL_BOUND_MS);
      p.p2.push({ after: "expiry", statuses: [expired.status ?? "ABSENT", ...refillStatuses] });
    }
  }
};

const CORE_FAMILIES: string[] = ["/", "/about", "/locations/north-town", "/locations/south-town", "/spring-sale"];

const runCacheProof = async (ctx: Context): Promise<{ p1: P1Row[]; p2: P2Row[]; measurements: Measurement[]; verdicts: Record<string, Verdict>; expectedFamilies: string[] }> => {
  const site: string = "https://" + ctx.worker + "." + ctx.subdomain + ".workers.dev";
  const envText: string = await readFile(path.join(ctx.projectDir, ".env"), "utf8");
  const tokenLine = envText.split("\n").find((line) => line.startsWith("EMDASH_TOKEN="));
  if (tokenLine === undefined) throw new Error("launch saved no EMDASH_TOKEN in the project client env");
  const token: string = tokenLine.slice("EMDASH_TOKEN=".length).trim().replace(/^"|"$/g, "");
  registerSecret(token);

  const p: ProofCtx = {
    site,
    variantPaths: [],
    api: async (method, apiPath, body) => {
      const res = await fetch(site + "/_emdash/api" + apiPath, {
        method,
        headers: { authorization: "Bearer " + token, "content-type": "application/json", "X-EmDash-Request": crypto.randomUUID() },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: "manual",
      });
      const text = await res.text();
      return { status: res.status, body: parseJson(text), text };
    },
    anon: (pagePath) => readAnon(site, pagePath, "read"),
    data: (r) => asRecord(asRecord(r.body)?.["data"]),
    itemOf: (r) => {
      const d = asRecord(asRecord(r.body)?.["data"]);
      return asRecord(d?.["item"]) ?? d;
    },
    warmAt: new Map(),
    cmsPaths: new Set<string>(["/"]),
    measurements: [],
    p1: [],
    p2: [],
  };

  await runP1(ctx, p);
  await runExpiryReads(p);
  const affectedPaths = [...new Set(p.p1.flatMap((row) => row.affected))];
  const verdicts = computeVerdicts([...new Set([...CORE_FAMILIES, ...p.variantPaths, ...affectedPaths])], p.p1);
  const expectedFamilies: string[] = [...new Set([...CORE_FAMILIES, ...p.variantPaths, ...affectedPaths, CONTROL_PATH, "/sitemap.xml"])];
  return { p1: p.p1, p2: p.p2, measurements: p.measurements, verdicts, expectedFamilies };
};

// ---------------------------------------------------------------------------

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
  const fromInventory: string[] = ctx.inventory.trigger_uuid === null ? [] : [ctx.inventory.trigger_uuid];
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

const writeReportMd = (report: ReportShape & { p1: P1Row[]; p2: P2Row[]; verdicts: Record<string, Verdict>; criteria: JsonRecord }): string => {
  const lines: string[] = [
    "# Cache proof report — " + report.worker_name,
    "",
    "Run " + (report.started_at ?? "?") + " to " + (report.finished_at ?? "open") + ". Measured from the operator's colo on workers.dev; results are per-location.",
    "",
    "## Route verdicts (maxAge 300, swr 86400)",
    "",
    "| Route | Verdict | Failing edits | Stale pages |",
    "|---|---|---|---|",
  ];
  for (const [route, verdict] of Object.entries(report.verdicts)) {
    lines.push(
      "| `" + route + "` | " + verdict.verdict + " | " + (verdict.failing_edits.join(", ") || "—") + " | " + ((verdict.stale_pages ?? []).join(", ") || "—") + " |",
    );
  }
  lines.push(
    "",
    "Keep maxAge 300 and swr 86400 for every route. No lifetime increase is authorized by this proof; failing shared dependencies block eligibility.",
    "",
    "`/cache-control` carries no verdict (control route); `/sitemap.xml` is measured only.",
    "",
    "## Known gaps",
    "",
    "- G1 redirects: writes purge no edge entry and other isolates keep old rules up to ~30 s with refill of the old page. Upstream offer: coherent redirect rule invalidation with edge purge.",
    "- G5 menus: a linked entry's slug change does not purge menu tags. Upstream offer: collection tags on the core menu hint.",
    "- Provider ignores the `cache.purge` result. Upstream offer: `@astrojs/cloudflare dist/cache/provider.js:49`.",
    "",
    "## P1 rows",
    "",
    "| Edit | Affected | Edit visible within s | Unaffected HIT |",
    "|---|---|---|---|",
  );
  for (const row of report.p1) {
    lines.push(
      "| " + row.edit + " | " + row.affected.join(" ") + " | " + (row.edit_visible_within_s === null ? "> bound" : String(Math.round(row.edit_visible_within_s))) + " | " + String(row.unaffected_hit) + " |",
    );
  }
  lines.push("", "## Criteria", "", "```json", JSON.stringify(report.criteria, null, 2), "```");
  return lines.join("\n") + "\n";
};

const main = async (): Promise<number> => {
  const accountId = requireEnv("TAMDOMA_CF_ACCOUNT_ID");
  const cfToken = requireEnv("TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN");
  const githubToken = requireEnv("TAMDOMA_GITHUB_REPO_TOKEN");
  registerSecret(encodeURIComponent(githubToken));

  const registrySourcePath: string = await findRegistrySourcePath();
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
  const worker: string = "probe-" + date + "-cache-proof-" + String(PROBE_INDEX);
  const scratchParent: string = path.join(REPO_ROOT, ".temp");
  await mkdir(scratchParent, { recursive: true });
  const scratchRoot: string = await mkdtemp(path.join(scratchParent, "cache-proof-"));
  const projectDir: string = path.join(scratchRoot, "project");
  const evidenceDir: string = path.join(scratchRoot, "evidence");
  const handoffsDir: string = path.join(scratchRoot, "handoffs");
  await mkdir(evidenceDir, { recursive: true });

  const report: ReportShape & { p1?: P1Row[]; p2?: P2Row[]; measurements?: Measurement[]; verdicts?: Record<string, Verdict>; criteria?: JsonRecord } = {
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
    await mutateFixture(ctx, mark("control"));
    await initAndPush(ctx);
    await writeInputs(ctx);
    await fillLocal(ctx);
    await producePackage(ctx);
    await launch(ctx);
    await assertLaunchEvidence(ctx);
    const proof = await runCacheProof(ctx);
    report.p1 = proof.p1;
    report.p2 = proof.p2;
    report.measurements = proof.measurements;
    report.verdicts = proof.verdicts;
    const criteria = proveCriteria({ p1: proof.p1, p2: proof.p2, measurements: proof.measurements, verdicts: proof.verdicts, expected_families: proof.expectedFamilies });
    report.criteria = criteria as unknown as JsonRecord;
    const failedCriteria = Object.entries(criteria).filter(([, result]) => result.status !== "pass");
    if (failedCriteria.length > 0) {
      ctx.report.blockers.push({ stage: "cache-proof", error: "criteria failed: " + failedCriteria.map(([name]) => name).join(", ") });
      exitCode = 1;
    }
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
  const criteriaRecord = report.criteria ?? {};
  await writeFile(path.join(evidenceDir, "report.md"), writeReportMd({
    ...report,
    p1: report.p1 ?? [],
    p2: report.p2 ?? [],
    verdicts: report.verdicts ?? {},
    criteria: criteriaRecord,
  }));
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
  // Preconditions only (missing env, missing registry source): nothing exists yet.
  console.error(redactError(error));
  process.exitCode = 1;
}
