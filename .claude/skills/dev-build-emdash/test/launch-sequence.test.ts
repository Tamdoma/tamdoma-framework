import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { chmod, cp, mkdir, mkdtemp, readFile, rm, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml, load as loadYaml } from "js-yaml";
import { CodedError, cliMain, recoverGateClose, runLaunch, runLaunchPreflight, toRepoRelativePath } from "../scripts/launch-core";
import type { LaunchDeps, LaunchJson } from "../scripts/launch-core";
import { checkLiveness as checkLivenessReal, runBringUp as runBringUpReal, runPrep as runPrepReal } from "../../dev-cf-workers-deploy/scripts/deploy-core";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import type { BringUpDependencies, ProjectDeployConfig } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { wranglerAnswer, wranglerProc } from "../../dev-cf-workers-deploy/test/wrangler-replay";
import { accessHeaders, emdashHeadersValue } from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type { AccessCredentials, GatePlan, GateProof, GateRecord } from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type { CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import type { EmdashPreflightEvidence } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import type { ImportReceipt, RunSiteImportInput } from "../scripts/import";
type ClaimSetupOpts = import("../scripts/setup-claim.playwright").ClaimSetupOpts;
type ClaimSetupResult = import("../scripts/setup-claim.playwright").ClaimSetupResult;
import { copyFixture } from "./helpers/index";
import { repoRoot, resetRepoRootCache, setRepoRootOverride } from "../../_shared/libraries/repo-paths";
const TEST_ACCESS_ID = "TEST-ACCESS-ID-9f2c";
const TEST_ACCESS_SECRET = "TEST-ACCESS-SECRET-7d1a";
const TEST_TOKEN = "TEST-EMDASH-TOKEN-4b8e";
const TEST_ADMIN_ID = "admin-u4-1";
const TEST_WORKER_TAG = "worker-tag-u4-1";
const TEST_COMMIT = "commit-u4-sha-1";
const CF_ACCOUNT_ENV = "TEST_U4_CF_ACCOUNT_ID";
const CF_TOKEN_ENV = "TEST_U4_CF_API_TOKEN";
const SENDER_ENV = "TEST_U4_SENDER_DOMAIN";
const ADMIN_ENV = "TEST_U4_ADMIN_EMAIL";
const ADMIN_EMAIL = "admin@u4-sequence.invalid";
const SENDER_DOMAIN = "mail.u4-sequence.invalid";
const SEED_SLUGS = ["pages", "site"];
const scratchRoots: string[] = [];
const originalEnv: Record<string, string | undefined> = { ...process.env };
afterEach(async () => {
  resetRepoRootCache();
  process.env = { ...originalEnv };
  for (const root of scratchRoots.splice(0)) {
    detachRm(root);
  }
});
const captureCoded = async (fn: () => Promise<unknown>): Promise<CodedError> => {
  try {
    await fn();
  } catch (error: unknown) {
    if (error instanceof CodedError) return error;
    throw error;
  }
  throw new Error("expected CodedError");
};
interface SequenceFixture {
  repoRoot: string;
  projectRoot: string;
  registryPath: string;
  deployConfigPath: string;
  evidenceDir: string;
  handoffDir: string;
  conversionReceiptPath: string;
  workerName: string;
  baseUrl: string;
  writtenPaths: string[];
  packageRel: string;
}
const setupFixture = async (): Promise<SequenceFixture> => {
  const tmpProject: string = await copyFixture("fixture", os.tmpdir());
  scratchRoots.push(path.dirname(tmpProject));
  const repoScratch: string = await mkdtemp(path.join(os.tmpdir(), "launch-seq-"));
  scratchRoots.push(repoScratch);
  setRepoRootOverride(repoScratch);
  const projectRoot: string = path.join(repoScratch, "project");
  await cp(tmpProject, projectRoot, { recursive: true });
  const registryPath: string = path.join(projectRoot, "inputs", "deploy-registry.json");
  const deployConfigPath: string = path.join(projectRoot, "inputs", "deploy.yaml");
  const evidenceDir: string = path.join(projectRoot, "evidence-u4");
  const handoffDir: string = path.join(projectRoot, "handoffs-u4");
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(handoffDir, { recursive: true });
  const registryRaw: string = await readFile(registryPath, "utf8");
  const registryJson = JSON.parse(registryRaw) as { accounts: Array<Record<string, unknown>> };
  const account = registryJson.accounts[0] as Record<string, unknown>;
  account["cf_account_id_env"] = CF_ACCOUNT_ENV;
  account["cf_api_token_env"] = CF_TOKEN_ENV;
  const emdashBlock = account["emdash"] as Record<string, unknown>;
  emdashBlock["email_sender_domain_env"] = SENDER_ENV;
  emdashBlock["admin_email_env"] = ADMIN_ENV;
  await writeFile(registryPath, JSON.stringify(registryJson, null, 2) + String.fromCharCode(10));
  const configRaw: string = await readFile(deployConfigPath, "utf8");
  const configJson = loadYaml(configRaw) as Record<string, unknown>;
  const workerBlock = configJson["worker"] as Record<string, unknown>;
  const workerName: string = workerBlock["name"] as string;
  const baseUrl: string = workerBlock["workers_dev_url"] as string;
  process.env[CF_ACCOUNT_ENV] = "u4-cf-account-id";
  process.env[CF_TOKEN_ENV] = "u4-cf-api-token";
  process.env[SENDER_ENV] = SENDER_DOMAIN;
  process.env[ADMIN_ENV] = ADMIN_EMAIL;
  const pkgPath: string = path.join(projectRoot, "package.json");
  const pkgJson = JSON.parse(await readFile(pkgPath, "utf8")) as { dependencies: Record<string, string> };
  pkgJson.dependencies["emdash"] = "1.0.1";
  pkgJson.dependencies["@emdash-cms/cloudflare"] = "1.0.1";
  await writeFile(pkgPath, JSON.stringify(pkgJson, null, 2) + String.fromCharCode(10));
  const seedDir: string = path.join(projectRoot, "seed");
  await mkdir(seedDir, { recursive: true });
  const seedJson = { collections: SEED_SLUGS.map((slug) => ({ slug })) };
  await writeFile(path.join(seedDir, "seed.json"), JSON.stringify(seedJson, null, 2) + String.fromCharCode(10));
  const writtenPaths: string[] = ["src/worker-u4.ts", "seed/seed-u4.json", "wrangler.jsonc"];
  const packageRel: string = ".emdash/site-package.emdash";
  const receiptPath: string = path.join(projectRoot, "conversion-receipt.json");
  const receiptJson = { written_paths: writtenPaths, packagePath: packageRel };
  await writeFile(receiptPath, JSON.stringify(receiptJson, null, 2) + String.fromCharCode(10));
  const pkgAbs: string = path.join(projectRoot, packageRel);
  await mkdir(path.dirname(pkgAbs), { recursive: true });
  await writeFile(pkgAbs, JSON.stringify({ ok: true }) + String.fromCharCode(10));
  return { repoRoot: repoScratch, projectRoot, registryPath, deployConfigPath, evidenceDir, handoffDir, conversionReceiptPath: receiptPath, workerName, baseUrl, writtenPaths, packageRel };
};
interface FetchCall {
  url: string;
  method: string;
  hasAccess: boolean;
  hasAuth: boolean;
  redirect: string | null;
}
interface StubCalls {
  order: string[];
  runPrepPath: string;
  commitFiles: string[];
  bringUpPath: string;
  bringUpHeaders: Record<string, string>;
  claimHeaders: Record<string, string>;
  claimOpts: ClaimSetupOpts | null;
  importInput: RunSiteImportInput | null;
  livenessRoutes: string[] | null;
  sleeps: number[];
  fetchCalls: FetchCall[];
}
const newCalls = (): StubCalls => ({
  order: [],
  runPrepPath: "",
  commitFiles: [],
  bringUpPath: "",
  bringUpHeaders: {},
  claimHeaders: {},
  claimOpts: null,
  importInput: null,
  livenessRoutes: null,
  sleeps: [],
  fetchCalls: [],
});
interface ClientOverrides {
  badDestinations?: boolean;
  badPolicies?: boolean;
}
const stubClientFor = (fixture: SequenceFixture, calls: StubCalls, overrides: ClientOverrides = {}): CfRestClient => {
  const goodPolicies: unknown = [
    { name: "gate-admin", decision: "allow", include: [{ email: { email: ADMIN_EMAIL } }] },
    { name: "gate-service-token", decision: "non_identity", include: [{ service_token: { token_id: "token-1" } }] },
  ];
  const badPolicies: unknown = [
    { name: "gate-admin", decision: "allow", include: [{ email: { email: ADMIN_EMAIL } }] },
  ];
  const goodDests: unknown = [{ type: "worker", worker_id: TEST_WORKER_TAG }];
  const badDests: unknown = [{ type: "public", uri: "example.test" }];
  const client = {
    listWorkerScripts: async () => [{ id: fixture.workerName, tag: TEST_WORKER_TAG }],
    getAccessApp: async (id: string) => ({
      id,
      destinations: (overrides.badDestinations === true ? badDests : goodDests) as Array<{ type: string }>,
      policies: (overrides.badPolicies === true ? badPolicies : goodPolicies) as Array<Record<string, unknown>>,
    }),
    // deploy-core writes trigger env vars as entries and reads them back, with
    // secret values masked to null, mirroring the real Builds API shape.
    setTriggerBuildVariableEntries: async (_uuid: string, entries: Record<string, { value: string; is_secret?: boolean }>) =>
      Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, { value: entry.is_secret === true ? null : entry.value, is_secret: entry.is_secret }])),
  };
  return client as unknown as CfRestClient;
};
interface FetchOverrides {
  livenessStatus?: number;
  setupStatusStep?: string;
  authMeRole?: number;
  tokenScopes?: string[][];
  userRoles?: number[];
  manifestCols?: Record<string, unknown> | null;
  setupPostStatus?: number;
  setupPostHasCode?: boolean;
  adminStatus?: number;
  adminLocation?: string | null;
}
const stubFetchFor = (fixture: SequenceFixture, calls: StubCalls, overrides: FetchOverrides = {}): typeof globalThis.fetch => {
  let base: string = fixture.baseUrl;
  while (base.endsWith("/")) base = base.slice(0, -1);
  const impl = async (input: unknown, init?: { method?: string; headers?: unknown; body?: unknown; redirect?: string }): Promise<Response> => {
    let urlStr: string = "";
    if (typeof input === "string") urlStr = input;
    else if (input instanceof URL) urlStr = input.href;
    else if (typeof input === "object" && input !== null && "url" in input && typeof (input as { url: unknown }).url === "string") urlStr = (input as { url: string }).url;
    const method: string = init?.method ?? "GET";
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const hasAccess: boolean = typeof headers["CF-Access-Client-Id"] === "string" && headers["CF-Access-Client-Id"] !== "";
    const authVal: unknown = headers["Authorization"];
    const hasAuth: boolean = typeof authVal === "string" && (authVal as string).startsWith("Bearer ");
    calls.fetchCalls.push({ url: urlStr, method, hasAccess, hasAuth, redirect: init?.redirect ?? null });
    if (urlStr === base + "/" && method === "GET") {
      const livenessStatus: number = overrides.livenessStatus ?? 200;
      if (livenessStatus === 302) {
        return new Response("", { status: 302, headers: { Location: "https://team.cloudflareaccess.com/cdn-cgi/access/login/fixture" } });
      }
      return new Response("<html><title>ok</title></html>", { status: livenessStatus, headers: { "content-type": "text/html" } });
    }
    if (urlStr === base + "/_emdash/admin/setup" && method === "GET") {
      return new Response("<html><title>emdash setup</title></html>", { status: 200, headers: { "content-type": "text/html" } });
    }
    if (urlStr === base + "/_emdash/api/setup/status" && method === "GET") {
      const step: string = overrides.setupStatusStep ?? "start";
      return new Response(JSON.stringify({ success: true, data: { step } }), { status: 200 });
    }
    if (urlStr === base + "/_emdash/api/auth/me" && method === "GET") {
      const role: number = overrides.authMeRole ?? 50;
      return new Response(JSON.stringify({ success: true, data: { role, id: TEST_ADMIN_ID } }), { status: 200 });
    }
    if (urlStr === base + "/_emdash/api/admin/api-tokens" && method === "GET") {
      const scopesList: string[][] = overrides.tokenScopes ?? [["admin"]];
      const items = scopesList.map((scopes) => ({ name: "tok", scopes }));
      return new Response(JSON.stringify({ success: true, data: { items } }), { status: 200 });
    }
    if (urlStr.startsWith(base + "/_emdash/api/admin/users") && method === "GET") {
      const roles: number[] = overrides.userRoles ?? [50];
      const items = roles.map((role, idx) => ({ id: "user-" + String(idx), role }));
      return new Response(JSON.stringify({ success: true, data: { items } }), { status: 200 });
    }
    if (urlStr === base + "/_emdash/api/manifest" && method === "GET") {
      if (overrides.manifestCols === null) {
        return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 });
      }
      const cols: Record<string, unknown> = overrides.manifestCols ?? { pages: {}, site: {} };
      return new Response(JSON.stringify({ success: true, data: { collections: cols } }), { status: 200 });
    }
    if (urlStr === base + "/_emdash/api/setup/admin" && method === "POST") {
      const status: number = overrides.setupPostStatus ?? 400;
      const withCode: boolean = overrides.setupPostHasCode ?? true;
      const body: string = withCode ? JSON.stringify({ success: false, error: { code: "SETUP_COMPLETE" } }) : JSON.stringify({ success: false });
      return new Response(body, { status });
    }
    if (urlStr === base + "/_emdash/admin" && method === "GET") {
      const status: number = overrides.adminStatus ?? 302;
      const loc: string | null = overrides.adminLocation === undefined ? "https://login.test/_emdash/admin/login" : overrides.adminLocation;
      const hdrs: Record<string, string> = loc === null ? {} : { Location: loc };
      return new Response("", { status, headers: hdrs });
    }
    return new Response("not found", { status: 404 });
  };
  return impl as unknown as typeof globalThis.fetch;
};
interface DepsOverrides {
  failPreflight?: boolean;
  failPrep?: boolean;
  failProveCall?: boolean;
  badProveChecks?: boolean;
  badPlanKind?: boolean;
  badImportReceipt?: boolean;
}
const stubDepsFor = (fixture: SequenceFixture, calls: StubCalls, client: CfRestClient, fetchImpl: typeof globalThis.fetch, overrides: DepsOverrides = {}): LaunchDeps => {
  const sleepImpl = async (milliseconds: number): Promise<void> => {
    calls.sleeps.push(milliseconds);
  };
  const runEmdashPreflight = async (): Promise<EmdashPreflightEvidence> => {
    calls.order.push("runEmdashPreflight");
    if (overrides.failPreflight === true) {
      throw new CodedError("PREFLIGHT_FAIL", "preflight failed");
    }
    return { workers_paid: true, images_paid: true, sender_domain: SENDER_DOMAIN, secret_envs: [], wrangler_version: "4.0.0", d1_count: 0 };
  };
  const openGate = async (clientArg: CfRestClient, plan: GatePlan, recordPath: string): Promise<{ record: GateRecord; credentials: AccessCredentials }> => {
    calls.order.push("openGate");
    const creds: AccessCredentials = { clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET };
    let usePlan: GatePlan = plan;
    if (overrides.badPlanKind === true) {
      usePlan = { kind: "paths", hosts: ["example.test"], paths: ["_emdash"] } as unknown as GatePlan;
    }
    const record: GateRecord = { plan: usePlan, app_ids: ["app-1"], token_id: "token-1", created_at: new Date().toISOString(), proofs: { prove: null, close: null }, closed_at: null };
    await mkdir(path.dirname(recordPath), { recursive: true });
    await writeFile(recordPath, JSON.stringify(record, null, 2) + String.fromCharCode(10));
    return { record, credentials: creds };
  };
  const proveGate = async (record: GateRecord, credentials: AccessCredentials, recordPath: string): Promise<GateProof> => {
    expect(JSON.parse(await readFile(recordPath, "utf8")) as GateRecord).toEqual(record);
    calls.order.push("proveGate");
    if (overrides.failProveCall === true) {
      throw new CodedError("PROVE_CALL_FAILED", "prove call failed");
    }
    let base: string = fixture.baseUrl;
    while (base.endsWith("/")) base = base.slice(0, -1);
    if (overrides.badProveChecks === true) {
      const badProof: GateProof = { checks: [], proved_at: new Date().toISOString() };
      record.proofs.prove = badProof;
      return badProof;
    }
    const goodProof: GateProof = {
      checks: [
        { url: base + "/", method: "GET", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" },
        { url: base + "/_emdash/admin/setup", method: "GET", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" },
        { url: base + "/_emdash/api/setup/admin", method: "POST", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" },
        { url: base + "/", method: "GET", authed: true, status: 200, location_host: null, verdict: "passed" },
      ],
      proved_at: new Date().toISOString(),
    };
    record.proofs.prove = goodProof;
    return goodProof;
  };
  const runPrep = async (handoffPath: string): Promise<unknown> => {
    calls.order.push("runPrep");
    calls.runPrepPath = handoffPath;
    if (overrides.failPrep === true) {
      throw new CodedError("INVALID_CONFIG", "SITEMAP_HOST_MISMATCH: sitemap loc host does not match the canonical host");
    }
    return {};
  };
  const commitExactFiles = async (input: { project_root: string; files: string[]; message: string; dry_run: boolean }): Promise<string> => {
    calls.order.push("commitExactFiles");
    calls.commitFiles = input.files;
    return TEST_COMMIT;
  };
  const listHeadFiles = async (input: { project_root: string; files: string[] }): Promise<string[]> => {
    calls.order.push("listHeadFiles");
    return input.files;
  };
  const runBringUp = async (handoffPath: string, bringDeps?: { accessHeaders?: Record<string, string> }): Promise<unknown> => {
    calls.order.push("runBringUp");
    calls.bringUpPath = handoffPath;
    calls.bringUpHeaders = bringDeps?.accessHeaders ?? {};
    return {};
  };
  const claimSetup = async (siteUrl: string, headers: Record<string, string>, opts: ClaimSetupOpts): Promise<ClaimSetupResult> => {
    calls.order.push("claimSetup");
    calls.claimHeaders = headers;
    calls.claimOpts = opts;
    await mkdir(path.dirname(opts.clientEnvPath), { recursive: true });
    const content: string = "EMDASH_TOKEN=" + TEST_TOKEN + String.fromCharCode(10) + "EMDASH_ADMIN_PASSKEY=" + JSON.stringify({ credentialId: "cred-u4" }) + String.fromCharCode(10);
    await writeFile(opts.clientEnvPath, content);
    return { token: TEST_TOKEN, adminId: TEST_ADMIN_ID };
  };
  const runSiteImport = async (input: RunSiteImportInput): Promise<ImportReceipt> => {
    calls.order.push("runSiteImport");
    calls.importInput = input;
    if (overrides.badImportReceipt === true) {
      return { operationId: "op-bad", state: "complete", packageDigest: "pkg-bad", planDigest: "plan-bad", verification: "failed", receiptDigestValid: false, logicalDigest: "logic-bad", counts: {}, completedAt: new Date().toISOString(), principals: [], principalMappings: {}, firstAnalyzeArgv: [], mappedAnalyzeArgv: null, confirmArgv: [], plan: {}, receipt: {}, resolvedEntries: [] } as unknown as ImportReceipt;
    }
    return { operationId: "op-good", state: "complete", packageDigest: "pkg-good", planDigest: "plan-good", verification: "verified", receiptDigestValid: true, logicalDigest: "logic-good", counts: {}, completedAt: new Date().toISOString(), principals: [], principalMappings: {}, firstAnalyzeArgv: [], mappedAnalyzeArgv: null, confirmArgv: [], plan: {}, receipt: {}, resolvedEntries: [] } as unknown as ImportReceipt;
  };
  const closeGate = async (clientArg: CfRestClient, record: GateRecord, recordPath: string): Promise<{ app_ids_absent: string[]; token_absent: boolean; closed_at: string }> => {
    calls.order.push("closeGate");
    const closedAt: string = new Date().toISOString();
    record.closed_at = closedAt;
    record.proofs.close = { app_ids_absent: record.app_ids, token_absent: true, closed_at: closedAt };
    await mkdir(path.dirname(recordPath), { recursive: true });
    await writeFile(recordPath, JSON.stringify(record, null, 2) + String.fromCharCode(10));
    return { app_ids_absent: record.app_ids, token_absent: true, closed_at: closedAt };
  };
  const checkLiveness: LaunchDeps["checkLiveness"] = async (baseUrl, routes, phase, opts) => {
    calls.order.push("checkLiveness");
    calls.livenessRoutes = [...routes];
    return checkLivenessReal(baseUrl, routes, phase, { ...opts, fetch: fetchImpl });
  };
  const createCfRestClient = (): CfRestClient => client;
  return { runEmdashPreflight, openGate, proveGate, closeGate, runPrep, runBringUp, runSiteImport, claimSetup, checkLiveness, createCfRestClient: createCfRestClient as unknown as LaunchDeps["createCfRestClient"], fetch: fetchImpl, sleep: sleepImpl, commitExactFiles, listHeadFiles };
};
const listFilesRecursive = async (dir: string): Promise<string[]> => {
  const out: string[] = [];
  if (!existsSync(dir)) return out;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full: string = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub: string[] = await listFilesRecursive(full);
      for (const item of sub) out.push(item);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
};
test("runLaunch orders stubs and passes gated headers", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const result = await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps);
  expect(calls.order).toEqual(["runEmdashPreflight", "runPrep", "openGate", "proveGate", "commitExactFiles", "runBringUp", "claimSetup", "runSiteImport", "checkLiveness", "closeGate"]);
  expect(calls.commitFiles).toEqual(fixture.writtenPaths);
  const expectedAccess = accessHeaders({ clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET });
  expect(calls.bringUpHeaders).toEqual(expectedAccess);
  const expectedEmdash = emdashHeadersValue({ clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET });
  expect(calls.importInput?.emdashHeaders).toBe(expectedEmdash);
  expect(calls.importInput?.token).toBe(TEST_TOKEN);
  expect(calls.sleeps.length).toBe(1);
  expect(calls.sleeps[0] as number).toBeGreaterThan(0);
  const launchRaw: string = await readFile(result.launchJsonPath, "utf8");
  const launchJson = JSON.parse(launchRaw) as LaunchJson;
  expect(launchJson.version).toBe(1);
  expect(Object.keys(launchJson).sort()).toEqual(["bringup", "claim", "gate", "gateClose", "import", "liveness", "preflight", "prep", "version"]);
  expect(launchJson.bringup?.commit).toBe(TEST_COMMIT);
  expect(launchJson.bringup?.workerTag).toBe(TEST_WORKER_TAG);
  expect(launchJson.claim?.adminId).toBe(TEST_ADMIN_ID);
  expect(launchJson.claim?.skipped).toBe(false);
  expect(launchJson.import?.verification).toBe("verified");
  const prepRaw: string = await readFile(path.resolve(fixture.repoRoot, calls.runPrepPath), "utf8");
  const prepJson = JSON.parse(prepRaw) as { inputs: Record<string, unknown> };
  expect(prepJson.inputs["runtime"]).toBe("emdash");
  expect(prepJson.inputs["emdash_alert_inbox"]).toBe(ADMIN_EMAIL);
  const bringRaw: string = await readFile(path.resolve(fixture.repoRoot, calls.bringUpPath), "utf8");
  const bringJson = JSON.parse(bringRaw) as { inputs: Record<string, unknown> };
  expect(bringJson.inputs["deploy_action"]).toBe("bring_up");
});
const gitStdout = async (args: string[], cwd: string): Promise<string> => {
  const proc = Bun.spawn(["git", ...args], { cwd, stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  if (exitCode !== 0) {
    throw new Error("git " + args.join(" ") + " failed: " + stderr);
  }
  return stdout;
};
test("post-import liveness runs between verified import and gate close and persists config-sync smoke", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const result = await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps);

  const importIdx: number = calls.order.indexOf("runSiteImport");
  const livenessIdx: number = calls.order.indexOf("checkLiveness");
  const closeIdx: number = calls.order.indexOf("closeGate");
  expect(livenessIdx).toBeGreaterThan(importIdx);
  expect(livenessIdx).toBeLessThan(closeIdx);
  expect(calls.livenessRoutes).toEqual(["/"]);
  const livenessFetch = calls.fetchCalls.find((call) => call.url === fixture.baseUrl + "/" && call.method === "GET");
  expect(livenessFetch).toBeDefined();
  expect(livenessFetch?.hasAccess).toBe(true);
  expect(livenessFetch?.redirect).toBe("manual");
  const launchJson = JSON.parse(await readFile(result.launchJsonPath, "utf8")) as LaunchJson;
  expect(launchJson.liveness?.status_code).toBe(200);
  const deployYaml = loadYaml(await readFile(fixture.deployConfigPath, "utf8")) as { go_live?: { config_sync_smoke?: { smoke_target?: string; workers_dev_post_go_live?: string } } };
  expect(deployYaml.go_live?.config_sync_smoke?.smoke_target).toBe(fixture.baseUrl + "/");
});

test("a liveness login redirect halts before gate close", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls, { livenessStatus: 302 });
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const outcome = await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps).then(
    () => ({ ok: true as const }),
    (reason: unknown) => ({ ok: false as const, error: reason }),
  );
  expect(outcome.ok).toBe(false);
  if (!outcome.ok) {
    expect(outcome.error).toBeInstanceOf(DeployHalt);
    expect((outcome.error as DeployHalt).code).toBe("LIVENESS_HTTP_ERROR");
  }
  expect(calls.order.indexOf("runSiteImport")).toBeGreaterThan(-1);
  expect(calls.order.includes("closeGate")).toBe(false);
});

test("a gate proof failure leaves no bring-up and no Builds write", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl, { failProveCall: true });
  const error = await captureCoded(async () => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("PROVE_CALL_FAILED");
  const proveIdx: number = calls.order.indexOf("proveGate");
  expect(proveIdx).toBeGreaterThan(-1);
  expect(calls.order.includes("runBringUp")).toBe(false);
  expect(calls.order.indexOf("claimSetup")).toBe(-1);
  expect(calls.order.includes("checkLiveness")).toBe(false);
});

test("runLaunch commits tracked removed paths", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  delete deps.commitExactFiles;
  delete deps.listHeadFiles;
  const root: string = fixture.projectRoot;
  await gitStdout(["init"], root);
  await gitStdout(["config", "user.email", "test@test"], root);
  await gitStdout(["config", "user.name", "test"], root);
  await writeFile(path.join(root, "notes.txt"), "notes\n");
  await gitStdout(["add", "--", "src/pages/about.astro", "notes.txt", "dist/.build-origin.json"], root);
  await gitStdout(["commit", "-m", "init"], root);
  await rm(path.join(root, "src/pages/about.astro"));
  await writeFile(path.join(root, "notes.txt"), "notes changed\n");
  const newPageRel: string = "src/pages/new-page.astro";
  await writeFile(path.join(root, newPageRel), "---\ntitle: New\n---\n");
  const receiptJson = { written_paths: [newPageRel], removed_paths: ["src/pages/about.astro", "dist/about.html", "dist/missing.html"], packagePath: fixture.packageRel };
  await writeFile(fixture.conversionReceiptPath, JSON.stringify(receiptJson) + String.fromCharCode(10));
  await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps);
  const headFiles: string[] = (await gitStdout(["ls-tree", "-r", "--name-only", "HEAD"], root)).split("\n").map((line) => line.trim()).filter((line) => line !== "");
  expect(headFiles).not.toContain("src/pages/about.astro");
  expect(headFiles).toContain("src/pages/new-page.astro");
  const statusLines: string[] = (await gitStdout(["status", "--porcelain"], root)).split("\n").filter((line) => line !== "");
  expect(statusLines).toContain(" M notes.txt");
  expect(statusLines).toContain("?? dist/about.html");
});
test("runLaunch commits only written paths when removed_paths is empty", async () => {
  const fixture = await setupFixture();
  const receiptJson = { written_paths: fixture.writtenPaths, removed_paths: [], packagePath: fixture.packageRel };
  await writeFile(fixture.conversionReceiptPath, JSON.stringify(receiptJson) + String.fromCharCode(10));
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps);
  expect(calls.commitFiles).toEqual(fixture.writtenPaths);
  expect(calls.order).not.toContain("listHeadFiles");
});
test("runLaunch rejects malformed removed_paths", async () => {
  const fixture = await setupFixture();
  const receiptJson = { written_paths: fixture.writtenPaths, removed_paths: "oops", packagePath: fixture.packageRel };
  await writeFile(fixture.conversionReceiptPath, JSON.stringify(receiptJson) + String.fromCharCode(10));
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("removed_paths");
  expect(calls.order).toEqual(["runEmdashPreflight", "runPrep"]);
});
test("runLaunch writes repo-relative handoff paths for L4", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps);
  expect(path.isAbsolute(calls.runPrepPath)).toBe(false);
  expect(path.isAbsolute(calls.bringUpPath)).toBe(false);
  const prepRaw: string = await readFile(path.resolve(fixture.repoRoot, calls.runPrepPath), "utf8");
  const prepJson = JSON.parse(prepRaw) as { inputs: Record<string, unknown>; outputs: Record<string, unknown> };
  for (const key of ["project_root", "project_config_path"]) {
    expect(path.isAbsolute(String(prepJson.inputs[key]))).toBe(false);
  }
  expect(path.isAbsolute(String(prepJson.outputs["log_path"]))).toBe(false);
  const bringRaw: string = await readFile(path.resolve(fixture.repoRoot, calls.bringUpPath), "utf8");
  const bringJson = JSON.parse(bringRaw) as { inputs: Record<string, unknown>; outputs: Record<string, unknown> };
  for (const key of ["project_root", "project_config_path", "registry_path"]) {
    expect(path.isAbsolute(String(bringJson.inputs[key]))).toBe(false);
  }
  expect(path.isAbsolute(String(bringJson.outputs["log_path"]))).toBe(false);
});
test("runLaunch persists the import receipt beside the conversion package", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps);
  const receiptRaw: string = await readFile(path.join(fixture.projectRoot, ".emdash", "import-receipt.json"), "utf8");
  const receiptJson = JSON.parse(receiptRaw) as { verification: string; receiptDigestValid: boolean };
  expect(receiptJson.verification).toBe("verified");
  expect(receiptJson.receiptDigestValid).toBe(true);
});
test("toRepoRelativePath rejects paths outside the repository", () => {
  expect(toRepoRelativePath(path.join(repoRoot(), ".temp", "x.json"))).toBe(path.join(".temp", "x.json"));
  expect(() => toRepoRelativePath(path.join(os.tmpdir(), "outside-repo.json"))).toThrow("escapes the repository");
});
test("runLaunch pushes nothing before prove passes", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl, { failProveCall: true });
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("PROVE_CALL_FAILED");
  expect(calls.order).toEqual(["runEmdashPreflight", "runPrep", "openGate", "proveGate"]);
});
test("pre-gate: a prep refusal halts before openGate with no gate record", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl, { failPrep: true });
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("INVALID_CONFIG");
  expect(calls.order).toEqual(["runEmdashPreflight", "runPrep"]);
  const recordPath: string = path.join(path.dirname(fixture.deployConfigPath), "access-gate.json");
  expect(existsSync(recordPath)).toBe(false);
  const launchRaw: string = await readFile(path.join(fixture.evidenceDir, "launch.json"), "utf8");
  const launchJson = JSON.parse(launchRaw) as LaunchJson;
  expect(launchJson.gate).toBeUndefined();
  expect(launchJson.prep).toBeUndefined();
});
test("pre-gate: an invalid conversion receipt halts before openGate", async () => {
  const fixture = await setupFixture();
  await writeFile(fixture.conversionReceiptPath, "not json\n");
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("conversion-receipt");
  expect(calls.order).toEqual(["runEmdashPreflight", "runPrep"]);
  const recordPath: string = path.join(path.dirname(fixture.deployConfigPath), "access-gate.json");
  expect(existsSync(recordPath)).toBe(false);
  const launchRaw: string = await readFile(path.join(fixture.evidenceDir, "launch.json"), "utf8");
  const launchJson = JSON.parse(launchRaw) as LaunchJson;
  expect(launchJson.gate).toBeUndefined();
});
test("pre-gate: a valid receipt naming a missing package halts before openGate", async () => {
  const fixture = await setupFixture();
  await rm(path.join(fixture.projectRoot, fixture.packageRel), { force: true });
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps).then(
    () => { throw new Error("expected IMPORT_FAILED"); },
    (reason) => reason as CodedError,
  );
  expect(error.code).toBe("IMPORT_FAILED");
  expect(error.message).toContain("package not found");
  expect(calls.order).toEqual(["runEmdashPreflight", "runPrep"]);
  const recordPath: string = path.join(path.dirname(fixture.deployConfigPath), "access-gate.json");
  expect(existsSync(recordPath)).toBe(false);
  const launchRaw: string = await readFile(path.join(fixture.evidenceDir, "launch.json"), "utf8");
  const launchJson = JSON.parse(launchRaw) as LaunchJson;
  expect(launchJson.gate).toBeUndefined();
});
test("prove guard fails on paths plan", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl, { badPlanKind: true });
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("prove");
  expect(calls.order).toEqual(["runEmdashPreflight", "runPrep", "openGate", "proveGate"]);
});
test("prove guard fails on public destination", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls, { badDestinations: true });
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("prove");
});
test("prove guard fails on single policy", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls, { badPolicies: true });
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("prove");
});
test("claim guard fails on claimed status", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls, { setupStatusStep: "claimed" });
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("claim");
});
test("claim guard retries cold setup status then proceeds", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const inner = stubFetchFor(fixture, calls);
  let statusCalls = 0;
  const flaky = (async (input: unknown, init?: unknown): Promise<Response> => {
    const urlStr: string = String(typeof input === "string" ? input : (input as { url: string }).url);
    if (urlStr.endsWith("/_emdash/api/setup/status")) {
      statusCalls += 1;
      if (statusCalls <= 2) return new Response("cold", { status: 500 });
    }
    return (inner as (i: unknown, x?: unknown) => Promise<Response>)(input, init);
  }) as unknown as typeof globalThis.fetch;
  const deps = stubDepsFor(fixture, calls, client, flaky);
  await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps);
  expect(statusCalls).toBe(3);
  expect(calls.order).toContain("claimSetup");
});
test("claim guard fails on non-admin role", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls, { authMeRole: 40 });
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("claim");
});
test("claim guard fails on viewer scopes", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls, { tokenScopes: [["viewer"]] });
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("claim");
});
test("import guard fails on two admins", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls, { userRoles: [50, 50] });
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("import");
});
test("import guard fails on missing collection", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls, { manifestCols: { pages: {} } });
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("import");
});
test("import guard fails on unverified receipt without close", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl, { badImportReceipt: true });
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("receipt");
  expect(calls.order).not.toContain("closeGate");
});
test("post-close guard fails on live setup", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls, { setupPostStatus: 200 });
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("post-close");
});
test("post-close guard fails on missing login redirect", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls, { adminStatus: 200 });
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("post-close");
});
test("prove guard fails on missing anonymous checks", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl, { badProveChecks: true });
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("LAUNCH_GUARD_FAILED");
  expect(error.message).toContain("prove");
});
test("rerun skips recorded claim on role 50", async () => {
  const fixture = await setupFixture();
  const calls1 = newCalls();
  const client1 = stubClientFor(fixture, calls1);
  const fetch1 = stubFetchFor(fixture, calls1);
  const deps1 = stubDepsFor(fixture, calls1, client1, fetch1);
  await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps1);
  const calls2 = newCalls();
  const client2 = stubClientFor(fixture, calls2);
  const fetch2 = stubFetchFor(fixture, calls2);
  const deps2 = stubDepsFor(fixture, calls2, client2, fetch2);
  const result2 = await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps2);
  expect(calls2.order).not.toContain("claimSetup");
  const launchRaw: string = await readFile(result2.launchJsonPath, "utf8");
  const launchJson = JSON.parse(launchRaw) as LaunchJson;
  expect(launchJson.claim?.skipped).toBe(true);
});
test("full run leaks no credentials", async () => {
  const fixture = await setupFixture();
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const origLog = console.log;
  const origError = console.error;
  const captures: string[] = [];
  console.log = (...args: unknown[]) => { captures.push(args.map((a) => String(a)).join(" ")); };
  console.error = (...args: unknown[]) => { captures.push(args.map((a) => String(a)).join(" ")); };
  try {
    await runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps);
  } finally {
    console.log = origLog;
    console.error = origError;
  }
  const joined: string = captures.join(" ");
  expect(joined.includes(TEST_ACCESS_ID)).toBe(false);
  expect(joined.includes(TEST_ACCESS_SECRET)).toBe(false);
  expect(joined.includes(TEST_TOKEN)).toBe(false);
  const clientEnvPath: string = path.join(fixture.projectRoot, ".env");
  const clientEnv: string = await readFile(clientEnvPath, "utf8");
  expect(clientEnv.includes(TEST_ACCESS_ID)).toBe(false);
  expect(clientEnv.includes(TEST_ACCESS_SECRET)).toBe(false);
  expect(clientEnv.includes("EMDASH_ACCESS_")).toBe(false);
  expect(clientEnv.includes(TEST_TOKEN)).toBe(true);
  const recordPath: string = path.join(path.dirname(fixture.deployConfigPath), "access-gate.json");
  const recordText: string = await readFile(recordPath, "utf8");
  expect(recordText.includes(TEST_ACCESS_ID)).toBe(false);
  expect(recordText.includes(TEST_ACCESS_SECRET)).toBe(false);
  expect(recordText.includes(TEST_TOKEN)).toBe(false);
  const credsPath: string = path.join(path.dirname(fixture.deployConfigPath), "access-gate.credentials.json");
  expect(existsSync(credsPath)).toBe(false);
  const evidenceFiles: string[] = await listFilesRecursive(fixture.evidenceDir);
  const handoffFiles: string[] = await listFilesRecursive(fixture.handoffDir);
  for (const file of evidenceFiles.concat(handoffFiles)) {
    const text: string = await readFile(file, "utf8");
    expect(text.includes(TEST_ACCESS_ID)).toBe(false);
    expect(text.includes(TEST_ACCESS_SECRET)).toBe(false);
    expect(text.includes(TEST_TOKEN)).toBe(false);
  }
});
test("invalid pin blocks openGate", async () => {
  const fixture = await setupFixture();
  const pkgPath: string = path.join(fixture.projectRoot, "package.json");
  const pkgJson = JSON.parse(await readFile(pkgPath, "utf8")) as { dependencies: Record<string, string> };
  pkgJson.dependencies["emdash"] = "^1.0.1";
  await writeFile(pkgPath, JSON.stringify(pkgJson) + String.fromCharCode(10));
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl);
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("EMDASH_PIN_INVALID");
  expect(calls.order).toEqual(["runEmdashPreflight"]);
});
test("failed preflight runs before pin", async () => {
  const fixture = await setupFixture();
  const pkgPath: string = path.join(fixture.projectRoot, "package.json");
  const pkgJson = JSON.parse(await readFile(pkgPath, "utf8")) as { dependencies: Record<string, string> };
  pkgJson.dependencies["emdash"] = "^1.0.1";
  await writeFile(pkgPath, JSON.stringify(pkgJson) + String.fromCharCode(10));
  const calls = newCalls();
  const client = stubClientFor(fixture, calls);
  const fetchImpl = stubFetchFor(fixture, calls);
  const deps = stubDepsFor(fixture, calls, client, fetchImpl, { failPreflight: true });
  const error = await captureCoded(() => runLaunch({ projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: fixture.deployConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath }, deps));
  expect(error.code).toBe("PREFLIGHT_FAIL");
  expect(calls.order).toEqual(["runEmdashPreflight"]);
});
test("recovery closes a paths-kind record with the legacy close", async () => {
  const fixture = await setupFixture();
  const recordPath: string = path.join(path.dirname(fixture.deployConfigPath), "access-gate.json");
  const openRecord = { plan: { kind: "paths", host: "fixture-static-site.fixture-subdomain.workers.dev", allowPaths: ["/_emdash"], bypassPaths: ["/"], adminEmail: "a@b.invalid", publicProbes: ["/"] }, app_ids: ["app-1"], token_id: "token-1", created_at: new Date().toISOString(), proofs: { prove: null, close: null }, closed_at: null };
  await writeFile(recordPath, JSON.stringify(openRecord) + String.fromCharCode(10));
  const launchData = { version: 1, bringup: { commit: "c", workerTag: "t", at: new Date().toISOString() }, import: { verification: "verified", receiptDigestValid: true, packageDigest: "p", at: new Date().toISOString() } };
  await writeFile(path.join(fixture.evidenceDir, "launch.json"), JSON.stringify(launchData) + String.fromCharCode(10));
  let closeCalls = 0;
  const closeGate = async () => {
    closeCalls += 1;
    return { app_ids_absent: ["app-1"], token_absent: true, closed_at: new Date().toISOString() };
  };
  const createCfRestClient = async (): Promise<CfRestClient> => ({}) as unknown as CfRestClient;
  const result = await recoverGateClose(
    { evidenceDir: fixture.evidenceDir, recordPath, deployConfigPath: fixture.deployConfigPath },
    { closeGate: closeGate as unknown as LaunchDeps["closeGate"], createCfRestClient },
  );
  expect(result.closed).toBe(true);
  expect(closeCalls).toBe(1);
});

test("d1-location criterion 6: a location-only intake reaches allocation as --location wnam and a rerun keeps the stored location", async () => {
  const fixture = await setupFixture();
  // The copied fixture's [slug].astro imports comp-hero-location, which the composition
  // map's declared comp-hero replacement drops: the launch fit gate refuses it (red at
  // base). Dropping it makes the intake launch-fit without touching this leaf's surface.
  const slugPath = path.join(fixture.projectRoot, "src", "pages", "locations", "[slug].astro");
  const slugSource = await readFile(slugPath, "utf8");
  await writeFile(slugPath, slugSource.replace(/import CompHeroLocation[^\n]*\n/, "").replace(/<CompHeroLocation[^/]*\/>\n/, ""));
  const registryJson = JSON.parse(await readFile(fixture.registryPath, "utf8")) as { accounts: Array<Record<string, unknown>> };
  const registryEmdash = registryJson.accounts[0]!["emdash"] as Record<string, unknown>;
  registryEmdash["footer_label_env"] = "TEST_U4_FOOTER_LABEL";
  registryEmdash["worker_secret_envs"] = [];
  await writeFile(fixture.registryPath, JSON.stringify(registryJson, null, 2) + String.fromCharCode(10));
  process.env["TEST_U4_FOOTER_LABEL"] = "U4 Footer";
  process.env["TEST_U4_BUILD_TOKEN_UUID"] = "u4-build-token-uuid";
  process.env["TEST_U4_GITHUB_REPO_TOKEN"] = "u4-github-token";
  // runPrep ignores registry_path and reads the spec-layout deploy-accounts registry at
  // dirname^4(project_config_path)/shared/infrastructure/deploy-accounts.yaml, so the
  // launch config must sit four directories under the repo-override scratch root and the
  // registry must exist at the sibling spec path, mirroring .spec/workspaces/<w>/infrastructure.
  const specConfigPath = path.join(fixture.repoRoot, "spec", "workspaces", "website", "infrastructure", "deploy.yaml");
  const specAccountsPath = path.join(fixture.repoRoot, "spec", "shared", "infrastructure", "deploy-accounts.yaml");
  await mkdir(path.dirname(specConfigPath), { recursive: true });
  await mkdir(path.dirname(specAccountsPath), { recursive: true });
  await writeFile(specAccountsPath, dumpYaml({
    _schema_version: "1.0.0",
    accounts: [{
      label: "tamdoma-primary",
      cf_account_id_env: CF_ACCOUNT_ENV,
      cf_api_token_env: CF_TOKEN_ENV,
      github_owner: "fixture-owner",
      github_provider_account_id: "12345",
      workers_dev_subdomain: "fixture-subdomain",
      build_token_uuid_env: "TEST_U4_BUILD_TOKEN_UUID",
      github_token_env: "TEST_U4_GITHUB_REPO_TOKEN",
      emdash: {
        email_sender_domain_env: SENDER_ENV,
        admin_email_env: ADMIN_ENV,
        footer_label_env: "TEST_U4_FOOTER_LABEL",
        worker_secret_envs: [],
      },
    }],
  }, { lineWidth: 120, noRefs: true }));
  const deployYaml = loadYaml(await readFile(fixture.deployConfigPath, "utf8")) as Record<string, unknown>;
  (deployYaml["worker"] as Record<string, unknown>)["emdash"] = { location: "wnam" };
  await writeFile(specConfigPath, dumpYaml(deployYaml, { lineWidth: 120, noRefs: true }));
  await mkdir(path.join(fixture.projectRoot, "src"), { recursive: true });
  await writeFile(path.join(fixture.projectRoot, "src", "worker.ts"), "export default { fetch: () => new Response('ok') };\n");
  const wranglerShimPath = path.join(fixture.projectRoot, "node_modules", ".bin", "wrangler");
  await mkdir(path.dirname(wranglerShimPath), { recursive: true });
  await writeFile(wranglerShimPath, "#!/bin/sh\nexit 0\n");
  await chmod(wranglerShimPath, 0o755);
  await mkdir(path.join(fixture.projectRoot, ".wrangler", "deploy"), { recursive: true });
  await writeFile(
    path.join(fixture.projectRoot, ".wrangler", "deploy", "config.json"),
    JSON.stringify({ configPath: "../../dist/server/wrangler.json" }),
  );
  await mkdir(path.join(fixture.projectRoot, "dist", "server"), { recursive: true });
  await writeFile(path.join(fixture.projectRoot, "dist", "server", "wrangler.json"), JSON.stringify({
    main: "entry.mjs",
    d1_databases: [{ binding: "DB", database_id: "launch-d1-id" }],
    kv_namespaces: [{ binding: "SESSION", id: "launch-kv-id" }],
    r2_buckets: [{ binding: "MEDIA", bucket_name: `${fixture.workerName}-emdash-media` }],
    images: { binding: "IMAGES" },
    send_email: [{ name: "EMAIL" }],
  }));
  await writeFile(path.join(fixture.projectRoot, "dist", "server", "entry.mjs"), "export default {};\n");
  const bringUpState = { d1: false, kv: false, r2: false };
  const wranglerCalls: string[][] = [];
  const wranglerPin = ".claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt";
  const pinVersion = (await readFile(wranglerPin, "utf8")).trim();
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0]): ReturnType<typeof Bun.spawn> => {
    const cmd = Array.isArray(input) ? [...input] : [...input.cmd];
    const isWrangler = (cmd[0] ?? "").endsWith("wrangler");
    const args = isWrangler ? cmd.slice(1).map(String) : [];
    if (isWrangler) wranglerCalls.push(args);
    if (isWrangler && args.join(" ") === `d1 create ${fixture.workerName}-emdash --location wnam`) bringUpState.d1 = true;
    if (isWrangler && args.join(" ") === `kv namespace create ${fixture.workerName}-emdash-session`) bringUpState.kv = true;
    if (isWrangler && args.join(" ") === `r2 bucket create ${fixture.workerName}-emdash-media`) bringUpState.r2 = true;
    if (isWrangler) {
      return wranglerProc(wranglerAnswer({ cmd }, wranglerPin, { default: "p3-kv-create", byPattern: { deploy: "p3-deploy" } }));
    }
    return {
      stdout: new Blob([cmd.includes("--version") ? `${pinVersion}\n` : "{}"]).stream(),
      stderr: new Blob([""]).stream(),
      exited: Promise.resolve(0),
    } as ReturnType<typeof Bun.spawn>;
  }) as typeof Bun.spawn;
  Bun.sleep = (async () => {}) as typeof Bun.sleep;
  globalThis.fetch = (async (input: unknown): Promise<Response> => {
    const url = String(input);
    if (url === `${fixture.baseUrl}/` || url === `${fixture.baseUrl}/_emdash/admin/setup`) {
      return new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } });
    }
    throw new Error("unexpected fetch " + url);
  }) as typeof fetch;
  const bringUpClient = {
    accountSubscriptions: async () => [
      { rate_plan: { id: "workers_paid" }, product: { name: "prod_workers" }, state: "Paid" },
      { rate_plan: { id: "images_paid" }, product: { name: "prod_stream" }, state: "Paid" },
    ],
    listWorkerScripts: async () => [{ id: fixture.workerName, tag: TEST_WORKER_TAG }],
    listD1Databases: async () => (bringUpState.d1 ? [{ uuid: "launch-d1-id", name: `${fixture.workerName}-emdash` }] : []),
    listKvNamespaces: async () => (bringUpState.kv ? [{ id: "launch-kv-id", title: `${fixture.workerName}-emdash-session` }] : []),
    listR2Buckets: async () => (bringUpState.r2 ? [{ name: `${fixture.workerName}-emdash-media` }] : []),
    listAccessApps: async () => [],
    listAccessServiceTokens: async () => [],
    zoneByName: async () => "zone-1",
    listEmailSendingSubdomains: async () => [{ name: SENDER_DOMAIN, enabled: true }],
    connectRepository: async () => "launch-repo-conn-1",
    listBuildTokens: async () => [{ build_token_uuid: "u4-build-token-uuid" }],
    createBuildTrigger: async () => "launch-prod-trigger-1",
    deleteBuildTrigger: async () => {},
    setTriggerBuildVariables: async (_uuid: string, vars: Record<string, string>) => Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, { value }])),
    // deploy-core writes trigger env vars as entries and reads them back, with
    // secret values masked to null, mirroring the real Builds API shape.
    setTriggerBuildVariableEntries: async (_uuid: string, entries: Record<string, { value: string; is_secret?: boolean }>) =>
      Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, { value: entry.is_secret === true ? null : entry.value, is_secret: entry.is_secret }])),
    workerSettings: async () => ({ vars: {}, bindings: [{ type: "send_email", name: "EMAIL" }] }),
    triggerBuild: async () => "build-1",
    buildStatus: async () => "success",
    buildCommit: async () => TEST_COMMIT,
    getAccessApp: async (id: string) => ({
      id,
      destinations: [{ type: "worker", worker_id: TEST_WORKER_TAG }],
      policies: [
        { name: "gate-admin", decision: "allow", include: [{ email: { email: ADMIN_EMAIL } }] },
        { name: "gate-service-token", decision: "non_identity", include: [{ service_token: { token_id: "token-1" } }] },
      ],
    }),
  } as unknown as CfRestClient;
  const bringUpDeps = {
    createCfRestClient: () => bringUpClient,
    resolveTransportRemote: async () => ({ mode: "configured", name: "origin" }),
    commitExactFiles: async () => TEST_COMMIT,
    pushProductionBranch: async () => true,
    verifyRemoteProductionCommit: async () => true,
  } as BringUpDependencies;

  const preflight = await runLaunchPreflight({
    projectRoot: fixture.projectRoot,
    registryPath: fixture.registryPath,
    deployConfigPath: specConfigPath,
    evidenceDir: fixture.evidenceDir,
    compositionMapsDir: path.join(fixture.projectRoot, "inputs", "composition-maps"),
  });
  expect(preflight.deployConfigPath).toBe(specConfigPath);
  // Preflight is read-only on the intake config: the location intake survives the
  // boundary unchanged, and worker.runtime is written later by the real prep.
  const preflightConfig = loadYaml(await readFile(specConfigPath, "utf8")) as { worker: { runtime?: string; emdash?: { location?: string } } };
  expect(preflightConfig.worker.runtime).toBeUndefined();
  expect(preflightConfig.worker.emdash?.location).toBe("wnam");

  const calls = newCalls();
  const deps = stubDepsFor(fixture, calls, stubClientFor(fixture, calls), stubFetchFor(fixture, calls));
  deps.runPrep = async (handoffPath: string) => {
    calls.order.push("runPrep");
    calls.runPrepPath = handoffPath;
    return runPrepReal(handoffPath);
  };
  deps.runBringUp = (handoffPath: string, bringDeps?: { accessHeaders?: Record<string, string> }) =>
    runBringUpReal(handoffPath, { ...(bringDeps ?? {}), ...bringUpDeps });
  await runLaunch(
    { projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: specConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath },
    deps,
  );

  const prepHandoff = JSON.parse(await readFile(path.resolve(fixture.repoRoot, calls.runPrepPath), "utf8")) as { inputs: Record<string, unknown> };
  expect(prepHandoff.inputs["emdash_location"]).toBe("wnam");
  const writtenConfig = loadYaml(await readFile(specConfigPath, "utf8")) as ProjectDeployConfig;
  expect(writtenConfig.worker.runtime).toBe("emdash");
  expect(writtenConfig.worker.emdash?.location).toBe("wnam");
  expect(wranglerCalls).toContainEqual(["d1", "create", `${fixture.workerName}-emdash`, "--location", "wnam"]);

  // Launch intake and stored config are the same file, so a rerun cannot carry a handoff
  // hint different from the stored value; the stored-beats-handoff variant is proven by
  // the deploy-core d1-location prep-rerun case. This rerun keeps the stored wnam intact
  // and reuses the listed database without a create.
  wranglerCalls.length = 0;
  // The rerun is a complete second launch: claim skips via the saved token, and
  // allocation reuses the listed D1 instead of recreating it.
  await runLaunch(
    { projectRoot: fixture.projectRoot, registryPath: fixture.registryPath, deployConfigPath: specConfigPath, evidenceDir: fixture.evidenceDir, handoffDir: fixture.handoffDir, conversionReceiptPath: fixture.conversionReceiptPath },
    deps,
  );

  const rerunHandoff = JSON.parse(await readFile(path.resolve(fixture.repoRoot, calls.runPrepPath), "utf8")) as { inputs: Record<string, unknown> };
  expect(rerunHandoff.inputs["emdash_location"]).toBe("wnam");
  const rerunWritten = loadYaml(await readFile(specConfigPath, "utf8")) as ProjectDeployConfig;
  expect(rerunWritten.worker.emdash?.location).toBe("wnam");
  expect(wranglerCalls.some((args) => args[0] === "d1" && args[1] === "create")).toBe(false);
});

// ---------- email-ready (go-live-email-gate leaf) ----------

interface EmailReadyCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

const setupEmailReadyFixture = async (sequence: SequenceFixture): Promise<void> => {
  await writeFile(path.join(sequence.projectRoot, ".env"), "EMDASH_TOKEN=" + TEST_TOKEN + "\n");
};

const stubEmailReadyFetch = (calls: EmailReadyCall[], answer: { status: number; body: string } | "throw"): typeof globalThis.fetch => {
  const impl = async (input: unknown, init?: { method?: string; headers?: unknown; body?: unknown }): Promise<Response> => {
    const urlStr = typeof input === "string" ? input : input instanceof URL ? input.href : "";
    const method: string = init?.method ?? "GET";
    const headers: Record<string, string> = { ...(init?.headers as Record<string, string> | undefined) };
    calls.push({ url: urlStr, method, headers, body: init?.body });
    if (answer === "throw") throw new Error("email-ready-fetch-throw");
    return new Response(answer.body, { status: answer.status });
  };
  return impl as unknown as typeof globalThis.fetch;
};

const emailReadyArgv = (fixture: SequenceFixture): string[] => [
  "--email-ready",
  "--project", fixture.projectRoot,
  "--registry", fixture.registryPath,
  "--deploy-config", fixture.deployConfigPath,
];

const RECORDINGS_DIR: string = path.resolve(import.meta.dir, "recordings", "emdash-launch");
// Chart-recorded 200 body and EmDash 1.0.1's literal 503 body, served verbatim
// (design: the leaf commits the recorded bodies as fixture input).
const readRecordingBody = async (name: string): Promise<string> => {
  const record = JSON.parse(await readFile(path.join(RECORDINGS_DIR, name), "utf8")) as { body: string };
  return record.body;
};

test("email-ready: posts one authenticated test-email request and prints ok", async () => {
  const fixture = await setupFixture();
  await setupEmailReadyFixture(fixture);
  const successBody: string = await readRecordingBody("email-ready-post.json");
  const calls: EmailReadyCall[] = [];
  const logs: string[] = [];
  const realLog = console.log;
  console.log = ((...args: unknown[]): void => {
    logs.push(args.map(String).join(" "));
  }) as typeof console.log;
  try {
    await cliMain(emailReadyArgv(fixture), { fetch: stubEmailReadyFetch(calls, { status: 200, body: successBody }) });
  } finally {
    console.log = realLog;
  }
  let base: string = fixture.baseUrl;
  while (base.endsWith("/")) base = base.slice(0, -1);
  expect(calls.length).toBe(1);
  const call = calls[0] as EmailReadyCall;
  expect(call.method).toBe("POST");
  expect(call.url).toBe(base + "/_emdash/api/settings/email");
  expect(call.headers["Authorization"]).toBe("Bearer " + TEST_TOKEN);
  expect(call.headers["X-EmDash-Request"]).toBe("1");
  expect(call.headers["Content-Type"]).toBe("application/json");
  expect(JSON.parse(call.body as string)).toEqual({ to: ADMIN_EMAIL });
  const out: string = logs.join("\n");
  expect(out).toContain("email-ready: ok");
  expect(out).not.toContain(TEST_TOKEN);
});

test("email-ready: halts EMAIL_READY_FAILED on 503, non-2xx success and thrown fetch", async () => {
  for (const answer of [
    { status: 503, body: await readRecordingBody("email-ready-503.json") },
    { status: 500, body: await readRecordingBody("email-ready-post.json") },
  ] as Array<{ status: number; body: string }>) {
    const fixture = await setupFixture();
    await setupEmailReadyFixture(fixture);
    const calls: EmailReadyCall[] = [];
    const logs: string[] = [];
    const realLog = console.log;
    console.log = ((...args: unknown[]): void => {
      logs.push(args.map(String).join(" "));
    }) as typeof console.log;
    let error: CodedError;
    try {
      error = await captureCoded(() => cliMain(emailReadyArgv(fixture), { fetch: stubEmailReadyFetch(calls, answer) }));
    } finally {
      console.log = realLog;
    }
    expect(error.code).toBe("EMAIL_READY_FAILED");
    expect(error.message).toContain("POST");
    let base: string = fixture.baseUrl;
    while (base.endsWith("/")) base = base.slice(0, -1);
    expect(error.message).toContain(base + "/_emdash/api/settings/email");
    expect(error.message).toContain("status=" + String(answer.status));
    expect(error.message).toContain(answer.body.slice(0, 20));
    expect(error.message).not.toContain(TEST_TOKEN);
    expect(logs.join("\n")).not.toContain(TEST_TOKEN);
    expect(calls.length).toBe(1);
  }
  const fixture = await setupFixture();
  await setupEmailReadyFixture(fixture);
  const calls: EmailReadyCall[] = [];
  const error = await captureCoded(() => cliMain(emailReadyArgv(fixture), { fetch: stubEmailReadyFetch(calls, "throw") }));
  expect(error.code).toBe("EMAIL_READY_FAILED");
  expect(error.message).toContain("POST");
  expect(error.message).toContain("status=none");
  expect(error.message).toContain("email-ready-fetch-throw");
  expect(error.message).not.toContain(TEST_TOKEN);
  expect(calls.length).toBe(1);
});

test("go-live-ready doc declares registry_path and runs --email-ready", async () => {
  const root: string = path.resolve(import.meta.dir, "..");
  const doc: string = await readFile(path.join(root, "subroutines", "launch", "go-live-ready.md"), "utf8");
  // Fixed references only (function over form): the declared input and the
  // literal run line. Receipt-question and passkey wording are judged by the
  // reviewing seat and recorded in implementation/report.md, never here.
  // The SKILL.md catalog row assertions are deleted: e52c065536 dropped the
  // key-inputs catalog cells, so the catalog no longer lists inputs and the
  // row assertions were outdated by that approved change.
  expect(doc).toContain("registry_path");
  expect(doc).toContain("--email-ready");
  expect(doc).toContain("--registry <registry_path>");
});
