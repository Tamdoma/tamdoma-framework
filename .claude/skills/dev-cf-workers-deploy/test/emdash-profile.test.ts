import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, rmSync } from "fs";
import { chmod, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import {
  EMDASH_DRILL_BINDINGS,
  EMDASH_REQUIRED_BINDINGS,
  assertEmdashDeployedConfig,
  assertNoSiteUrlRefusal,
  parseDryRunGzipSize,
  renderEmdashDrillConfig,
  renderEmdashWranglerConfig,
  resolveEmdashAccount,
  runEmdashPreflight,
  toPermissionHalt,
  translateAllocationFailure,
  type EmdashDrillInput,
  type EmdashWranglerInput,
} from "../scripts/libraries/emdash-profile";
import { createCfRestClient, type AccessAppInput, type CfRestClient } from "../scripts/libraries/cf-rest";
import { createWranglerRunner } from "../scripts/libraries/wrangler-runner";
import { DeployHalt, type HaltCode } from "../scripts/libraries/halt-codes";
import type {
  DeployAccountsRegistry,
  ProjectDeployConfig,
  ResolvedCloudflareAccount,
  ResolvedEmdashAccount,
} from "../scripts/libraries/contracts";
import { wranglerAnswer, wranglerProc, type CaseSelector, type Inject } from "./wrangler-replay";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
type FetchInput = Parameters<typeof fetch>[0];
type FetchInit = Parameters<typeof fetch>[1];
const originalSpawn = Bun.spawn;

const SKILL_DIR = path.join(".claude", "skills", "dev-cf-workers-deploy");
const FIXTURES = path.join(SKILL_DIR, "test", "fixtures", "emdash-project");
const EMDASH_WRANGLER_PIN_PATH = path.join(SKILL_DIR, "data", "wrangler-emdash-version.txt");

type SubscriptionEntry = {
  rate_plan: { id: string };
  product: { name: string };
  state: string;
};

type SenderSubdomain = {
  name: string;
  enabled: boolean;
};

const loadCaptureResult = async <T>(name: string): Promise<T> => {
  const envelope: { success: boolean; result: T } = JSON.parse(
    await readFile(path.join(FIXTURES, "captures", name), "utf8"),
  );
  return envelope.result;
};

const SUBSCRIPTIONS_FULL: Promise<SubscriptionEntry[]> = loadCaptureResult("subscriptions-full.json");
const SUBSCRIPTIONS_MISSING_WORKERS: Promise<SubscriptionEntry[]> = loadCaptureResult("subscriptions-missing-workers.json");
const SUBSCRIPTIONS_MISSING_IMAGES: Promise<SubscriptionEntry[]> = loadCaptureResult("subscriptions-missing-images.json");
const SUBDOMAINS_OK: Promise<SenderSubdomain[]> = loadCaptureResult("sender-subdomains-ok.json");
const SUBDOMAINS_MISSING: Promise<SenderSubdomain[]> = loadCaptureResult("sender-subdomains-missing.json");
const SUBDOMAINS_DISABLED: Promise<SenderSubdomain[]> = loadCaptureResult("sender-subdomains-disabled.json");

const SENDER_DOMAIN = "mail.emdash-fixture.test";
const SECRET_ENV = "EMDASH_FIXTURE_CLIENT_ID";

const copyFixtureTree = async (name: string): Promise<string> => {
  const root = await mkdtemp(path.join(tmpdir(), `emdash-${name}-`));
  const projectRoot = path.join(root, "project");
  await cp(path.join(FIXTURES, "starter"), projectRoot, { recursive: true });
  return projectRoot;
};

const writeReceipt = async (projectRoot: string, receiptName: string): Promise<void> => {
  const receiptPath = path.join(projectRoot, ".wrangler", "deploy", "config.json");
  await writeFile(receiptPath, await readFile(path.join(FIXTURES, "receipts", receiptName), "utf8"));
};

const writeDistConfig = async (projectRoot: string, configName: string): Promise<void> => {
  const distPath = path.join(projectRoot, "dist", "server", "wrangler.json");
  await writeFile(distPath, await readFile(path.join(FIXTURES, "dist-configs", configName), "utf8"));
};

const installWranglerShim = async (projectRoot: string): Promise<string> => {
  const bin = path.join(projectRoot, "node_modules", ".bin", "wrangler");
  await mkdir(path.dirname(bin), { recursive: true });
  await writeFile(bin, "#!/bin/sh\nexit 0\n");
  return bin;
};

const applyEnvFile = async (relative: string): Promise<void> => {
  const body = await readFile(path.join(FIXTURES, relative), "utf8");
  for (const line of body.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;
    const split = trimmed.indexOf("=");
    process.env[trimmed.slice(0, split)] = trimmed.slice(split + 1);
  }
};

const captureHalt = async (run: () => Promise<unknown> | unknown): Promise<DeployHalt> => {
  try {
    await run();
  } catch (error) {
    if (error instanceof DeployHalt) return error;
    throw error;
  }
  throw new Error("expected DeployHalt, call succeeded");
};

type SpawnCall = {
  cmd: string[];
  cwd: string | undefined;
  stdin: unknown;
  envKeys: string[];
};

const installSpawnStub = (
  calls: SpawnCall[],
  select?: CaseSelector,
  inject?: Inject,
): void => {
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0]): ReturnType<typeof Bun.spawn> => {
    const options = Array.isArray(input)
      ? { cmd: input, cwd: undefined, stdin: undefined, env: undefined }
      : input;
    const call: SpawnCall = {
      cmd: [...options.cmd],
      cwd: options.cwd,
      stdin: options.stdin,
      envKeys: options.env === undefined ? [] : Object.keys(options.env),
    };
    calls.push(call);
    return wranglerProc(
      wranglerAnswer({ cmd: call.cmd, stdin: options.stdin }, EMDASH_WRANGLER_PIN_PATH, select, inject),
    );
  }) as typeof Bun.spawn;
};

type FetchCall = {
  method: string;
  url: string;
  body: string | null;
};

const installFetchStub = (
  calls: FetchCall[],
  handler: (call: FetchCall) => unknown,
): void => {
  const implementation = async (input: FetchInput, init?: FetchInit): Promise<Response> => {
    const call: FetchCall = {
      method: init?.method ?? "GET",
      url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      body: init?.body === undefined ? null : String(init.body),
    };
    calls.push(call);
    return new Response(JSON.stringify({ success: true, result: await handler(call), errors: [] }), { status: 200 });
  };
  globalThis.fetch = Object.assign(implementation, { preconnect: originalFetch.preconnect });
};

const RENDER_INPUT: EmdashWranglerInput = {
  name: "emdash-fixture",
  compatibilityDate: "2026-06-11",
  d1Name: "emdash-fixture-emdash",
  d1Id: "d1-id-1",
  mediaBucket: "emdash-fixture-emdash-media",
  kvId: "kv-id-1",
  placement: { mode: "smart" },
  siteUrl: "https://emdash-fixture.tamdoma.workers.dev",
  crons: ["* * * * *"],
  workersDev: false,
  routes: ["www.emdash-fixture.test"],
};

const DRILL_INPUT: EmdashDrillInput = {
  name: "emdash-fixture-drill",
  compatibilityDate: "2026-06-11",
  d1Name: "emdash-fixture-emdash",
  d1Id: "d1-id-1",
  mediaBucket: "emdash-fixture-emdash-media",
  kvId: "kv-id-1",
  siteUrl: "https://emdash-fixture.tamdoma.workers.dev",
};

const projectConfig = (): ProjectDeployConfig => ({
  _schema_version: "4.0.0",
  account_label: "primary",
  repo: { owner: "tamdoma", name: "emdash-fixture", id: "987654" },
  worker: {
    name: "emdash-fixture",
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    artifact_authority: { mode: "canonical_build_closure" },
    workers_dev_url: "https://emdash-fixture.tamdoma.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["www.emdash-fixture.test"],
    canonical_host: "www.emdash-fixture.test",
    workers_dev_post_go_live: "keep_enabled",
    runtime: "emdash",
    emdash: {
      d1_database_name: "emdash-fixture-emdash",
      media_bucket_name: "emdash-fixture-emdash-media",
      session_kv_title: "emdash-fixture-emdash-session",
      placement: { mode: "smart" },
      site_url: "https://emdash-fixture.tamdoma.workers.dev",
      bun_version: "1.3.4",
      alert_inbox: "alerts@emdash-fixture.test",
    },
  },
  builds: {},
  go_live: { durability_model: "config_declared" },
});

const registryWith = (emdash?: DeployAccountsRegistry["accounts"][number]["emdash"]): DeployAccountsRegistry => ({
  _schema_version: "1.0.0",
  accounts: [
    {
      label: "primary",
      cf_account_id_env: "CF_ACCOUNT_ID",
      cf_api_token_env: "CF_API_TOKEN",
      github_owner: "tamdoma",
      github_provider_account_id: "123456",
      workers_dev_subdomain: "tamdoma",
      ...(emdash === undefined ? {} : { emdash }),
    },
  ],
});

const unexpectedCall = (name: string): (() => Promise<never>) => async () => {
  throw new Error(`unexpected ${name}`);
};

const baseClient = (): CfRestClient => ({
  connectRepository: unexpectedCall("connectRepository"),
  listBuildTokens: unexpectedCall("listBuildTokens"),
  listWorkerScripts: unexpectedCall("listWorkerScripts"),
  listDeployments: unexpectedCall("listDeployments"),
  listWorkerTriggers: unexpectedCall("listWorkerTriggers"),
  listWorkerBuilds: unexpectedCall("listWorkerBuilds"),
  listWorkerDomains: unexpectedCall("listWorkerDomains"),
  createBuildTrigger: unexpectedCall("createBuildTrigger"),
  setTriggerBuildVariables: unexpectedCall("setTriggerBuildVariables"),
  setTriggerBuildVariableEntries: unexpectedCall("setTriggerBuildVariableEntries"),
  setTriggerBuildEnvironment: unexpectedCall("setTriggerBuildEnvironment"),
  deleteBuildTrigger: unexpectedCall("deleteBuildTrigger"),
  listD1Databases: unexpectedCall("listD1Databases"),
  listR2Buckets: unexpectedCall("listR2Buckets"),
  listKvNamespaces: unexpectedCall("listKvNamespaces"),
  listAccessApps: unexpectedCall("listAccessApps"),
  listAccessServiceTokens: unexpectedCall("listAccessServiceTokens"),
  createAccessServiceToken: unexpectedCall("createAccessServiceToken"),
  deleteAccessServiceToken: unexpectedCall("deleteAccessServiceToken"),
  createAccessApp: unexpectedCall("createAccessApp"),
  getAccessApp: unexpectedCall("getAccessApp"),
  deleteAccessApp: unexpectedCall("deleteAccessApp"),
  workerSettings: unexpectedCall("workerSettings"),
  zoneByName: unexpectedCall("zoneByName"),
  listEmailSendingSubdomains: unexpectedCall("listEmailSendingSubdomains"),
  accountSubscriptions: unexpectedCall("accountSubscriptions"),
  triggerBuild: unexpectedCall("triggerBuild"),
  buildStatus: unexpectedCall("buildStatus"),
  buildCommit: unexpectedCall("buildCommit"),
  dnsRecords: unexpectedCall("dnsRecords"),
  deleteDnsRecord: unexpectedCall("deleteDnsRecord"),
  createDnsRecord: unexpectedCall("createDnsRecord"),
  listCertificatePacks: unexpectedCall("listCertificatePacks"),
  attachCustomDomain: unexpectedCall("attachCustomDomain"),
  createCanonicalRedirect: unexpectedCall("createCanonicalRedirect"),
});

const happyPreflightClient = (overrides: Partial<CfRestClient> = {}): CfRestClient => ({
  ...baseClient(),
  accountSubscriptions: async () => SUBSCRIPTIONS_FULL,
  listWorkerScripts: async () => [{ id: "emdash-fixture", tag: "worker-tag-1" }],
  listD1Databases: async () => [{ uuid: "d1-id-1", name: "emdash-fixture-emdash" }],
  listR2Buckets: async () => [{ name: "emdash-fixture-emdash-media" }],
  listKvNamespaces: async () => [{ id: "kv-id-1", title: "emdash-fixture-emdash-session" }],
  listAccessApps: async () => [],
  listAccessServiceTokens: async () => [],
  zoneByName: async () => "zone-1",
  listEmailSendingSubdomains: async () => SUBDOMAINS_OK,
  ...overrides,
});

const preflightAccount = (overrides: Partial<ResolvedEmdashAccount> = {}): ResolvedEmdashAccount => ({
  senderDomain: SENDER_DOMAIN,
  workerSecretEnvs: [SECRET_ENV],
  ...overrides,
});

const REST_ACCOUNT: ResolvedCloudflareAccount = {
  label: "primary",
  cf_account_id_env: "CF_ACCOUNT_ID",
  cf_api_token_env: "CF_API_TOKEN",
  github_owner: "tamdoma",
  github_provider_account_id: "123456",
  workers_dev_subdomain: "tamdoma",
  resolved_account_id: "acct-1",
  resolved_api_token: "token-1",
  resolved_build_token_uuid: "build-token-1",
};

beforeEach(() => {
  process.env[SECRET_ENV] = "emdash-fixture-secret-value";
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
  Bun.spawn = originalSpawn;
});

test("emdash production renderer emits bindings, cron, placement, flags, observability and vars", () => {
  const config = renderEmdashWranglerConfig(RENDER_INPUT);
  expect(config.name).toBe("emdash-fixture");
  expect(config.main).toBe("./src/worker.ts");
  expect(config.compatibility_date).toBe("2026-06-11");
  expect(config.d1_databases).toEqual([{ binding: "DB", database_name: "emdash-fixture-emdash", database_id: "d1-id-1" }]);
  expect(config.r2_buckets).toEqual([{ binding: "MEDIA", bucket_name: "emdash-fixture-emdash-media" }]);
  expect(config.kv_namespaces).toEqual([{ binding: "SESSION", id: "kv-id-1" }]);
  expect(config.images).toEqual({ binding: "IMAGES" });
  expect(config.send_email).toEqual([{ name: "EMAIL" }]);
  expect(config.triggers).toEqual({ crons: ["* * * * *"] });
  expect(config.placement).toEqual({ mode: "smart" });
  expect(config.compatibility_flags).toEqual(["nodejs_compat", "enable_ctx_exports"]);
  expect(config.observability).toEqual({ enabled: true });
  expect(config.vars).toEqual({ EMDASH_SITE_URL: "https://emdash-fixture.tamdoma.workers.dev" });
  expect(config.workers_dev).toBe(false);
  expect(config.routes).toEqual([{ pattern: "www.emdash-fixture.test", custom_domain: true }]);
});

test("emdash drill renderer drops send_email, empties crons and forces workers_dev", () => {
  const config = renderEmdashDrillConfig(DRILL_INPUT);
  expect(config.send_email).toBeUndefined();
  expect(config.triggers).toEqual({ crons: [] });
  expect(config.workers_dev).toBe(true);
  expect(config.routes).toEqual([]);
  expect(config.placement).toBeUndefined();
  expect(config.d1_databases).toEqual([{ binding: "DB", database_name: "emdash-fixture-emdash", database_id: "d1-id-1" }]);
  expect(config.images).toEqual({ binding: "IMAGES" });
  expect(config.observability).toEqual({ enabled: true });
});

test("emdash renderers halt INVALID_CONFIG on each missing resource id", async () => {
  const cases: Array<[string, Record<"d1Id" | "kvId" | "mediaBucket", string>]> = [
    ["d1Id", { d1Id: "", kvId: "kv-id-1", mediaBucket: "emdash-fixture-emdash-media" }],
    ["kvId", { d1Id: "d1-id-1", kvId: "", mediaBucket: "emdash-fixture-emdash-media" }],
    ["mediaBucket", { d1Id: "d1-id-1", kvId: "kv-id-1", mediaBucket: "" }],
  ];
  for (const [member, ids] of cases) {
    const production = await captureHalt(() => renderEmdashWranglerConfig({ ...RENDER_INPUT, ...ids }));
    const drill = await captureHalt(() => renderEmdashDrillConfig({ ...DRILL_INPUT, ...ids }));
    for (const halt of [production, drill]) {
      expect(halt.code).toBe("INVALID_CONFIG");
      expect(halt.context.member).toBe(member);
    }
  }
});

test("emdash checker passes the fixture tree with the exact proof shape", async () => {
  const projectRoot = await copyFixtureTree("checker-pass");
  const proof = await assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS);
  expect(proof).toEqual({
    config_path: path.resolve(projectRoot, "dist/server/wrangler.json"),
    main: path.resolve(projectRoot, "dist/server/entry.mjs"),
    bindings: ["DB", "MEDIA", "SESSION", "IMAGES", "EMAIL"],
  });
});

test("emdash checker passes drill output with drill bindings and halts with required bindings", async () => {
  const projectRoot = await copyFixtureTree("checker-drill");
  await writeDistConfig(projectRoot, "drill.json");
  const proof = await assertEmdashDeployedConfig(projectRoot, EMDASH_DRILL_BINDINGS);
  expect(proof.bindings).toEqual(["DB", "MEDIA", "SESSION", "IMAGES"]);
  const halt = await captureHalt(() => assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS));
  expect(halt.code).toBe("EMDASH_ENTRY_PROOF_FAILED");
  expect(halt.context.binding).toBe("EMAIL");
});

test("emdash checker passes the real adapter receipt plus dist config", async () => {
  const projectRoot = await copyFixtureTree("checker-adapter-real");
  await writeReceipt(projectRoot, "adapter-real.json");
  await writeDistConfig(projectRoot, "adapter-real.json");
  const proof = await assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS);
  expect(proof).toEqual({
    config_path: path.resolve(projectRoot, "dist/server/wrangler.json"),
    main: path.resolve(projectRoot, "dist/server/entry.mjs"),
    bindings: ["DB", "MEDIA", "SESSION", "IMAGES", "EMAIL"],
  });
});

test("emdash checker halts when the receipt configPath misses dist/server/wrangler.json", async () => {
  const projectRoot = await copyFixtureTree("checker-bad-receipt");
  await writeReceipt(projectRoot, "bad.json");
  const halt = await captureHalt(() => assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS));
  expect(halt.code).toBe("EMDASH_ENTRY_PROOF_FAILED");
  expect(halt.context.config_path).toBe("../../dist/other/wrangler.json");
});

test("emdash checker halts when the dist config has no main", async () => {
  const projectRoot = await copyFixtureTree("checker-no-main-field");
  await writeDistConfig(projectRoot, "missing-main.json");
  const halt = await captureHalt(() => assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS));
  expect(halt.code).toBe("EMDASH_ENTRY_PROOF_FAILED");
  expect(halt.message).toContain("missing main");
});

test("emdash checker halts when the main file is absent", async () => {
  const projectRoot = await copyFixtureTree("checker-no-main-file");
  await rm(path.join(projectRoot, "dist", "server", "entry.mjs"));
  const halt = await captureHalt(() => assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS));
  expect(halt.code).toBe("EMDASH_ENTRY_PROOF_FAILED");
  expect(halt.context.main).toBe("entry.mjs");
});

test("emdash checker halts when src/worker.ts is absent", async () => {
  const projectRoot = await copyFixtureTree("checker-no-worker");
  await rm(path.join(projectRoot, "src", "worker.ts"));
  const halt = await captureHalt(() => assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS));
  expect(halt.code).toBe("EMDASH_ENTRY_PROOF_FAILED");
  expect(halt.message).toContain("src/worker.ts");
});

test("emdash checker halts when a required binding is missing", async () => {
  const projectRoot = await copyFixtureTree("checker-missing-binding");
  const distPath = path.join(projectRoot, "dist", "server", "wrangler.json");
  const dist: Record<string, unknown> = JSON.parse(await readFile(distPath, "utf8"));
  delete dist.kv_namespaces;
  await writeFile(distPath, JSON.stringify(dist, null, 2));
  const halt = await captureHalt(() => assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS));
  expect(halt.code).toBe("EMDASH_ENTRY_PROOF_FAILED");
  expect(halt.context.binding).toBe("SESSION");
});

test("emdash account resolve returns sender plus secret names and registry defaults", () => {
  process.env.FIXTURE_SENDER_DOMAIN = SENDER_DOMAIN;
  const custom = registryWith({ email_sender_domain_env: "FIXTURE_SENDER_DOMAIN", worker_secret_envs: ["CUSTOM_SECRET"] });
  expect(resolveEmdashAccount(custom, projectConfig())).toEqual({
    senderDomain: SENDER_DOMAIN,
    workerSecretEnvs: ["CUSTOM_SECRET"],
  });
  const defaults = registryWith({ email_sender_domain_env: "FIXTURE_SENDER_DOMAIN" });
  expect(resolveEmdashAccount(defaults, projectConfig())).toEqual({
    senderDomain: SENDER_DOMAIN,
    workerSecretEnvs: ["EMDASH_OAUTH_GITHUB_CLIENT_ID", "EMDASH_OAUTH_GITHUB_CLIENT_SECRET"],
  });
});

test("emdash account resolve halts on empty sender and missing sender env key", async () => {
  process.env.FIXTURE_SENDER_EMPTY = "";
  const empty = await captureHalt(() => resolveEmdashAccount(registryWith({ email_sender_domain_env: "FIXTURE_SENDER_EMPTY" }), projectConfig()));
  expect(empty.code).toBe("EMDASH_SENDER_DOMAIN_INVALID");
  expect(empty.context.env_var).toBe("FIXTURE_SENDER_EMPTY");
  const missing = await captureHalt(() => resolveEmdashAccount(registryWith(), projectConfig()));
  expect(missing.code).toBe("INVALID_CONFIG");
});

test("emdash preflight halts EMDASH_PLAN_MISSING naming each missing paid plan", async () => {
  const workers = await captureHalt(() =>
    runEmdashPreflight(happyPreflightClient({ accountSubscriptions: async () => SUBSCRIPTIONS_MISSING_WORKERS }), preflightAccount(), "/unused"));
  expect(workers.code).toBe("EMDASH_PLAN_MISSING");
  expect(workers.context.plan).toBe("workers_paid");
  const images = await captureHalt(() =>
    runEmdashPreflight(happyPreflightClient({ accountSubscriptions: async () => SUBSCRIPTIONS_MISSING_IMAGES }), preflightAccount(), "/unused"));
  expect(images.code).toBe("EMDASH_PLAN_MISSING");
  expect(images.context.plan).toBe("images");
});

test("emdash preflight maps a 403 subscriptions read to Billing Read permission halt", async () => {
  const client = happyPreflightClient({
    accountSubscriptions: async () => {
      throw new DeployHalt("BUILDS_CONNECTION_FAILED", "forbidden", "validation/emdash-preflight", { status: 403 });
    },
  });
  const halt = await captureHalt(() => runEmdashPreflight(client, preflightAccount(), "/unused"));
  expect(halt.code).toBe("EMDASH_TOKEN_PERMISSION_MISSING");
  expect(halt.message).toContain("Billing Read");
  expect(halt.context.permission).toBe("Billing Read");
  expect(halt.context.status).toBe(403);
});

test("emdash preflight maps Cloudflare code 10000 reads to permission halts naming the surface", async () => {
  const permission10000 = (): DeployHalt =>
    new DeployHalt("BUILDS_CONNECTION_FAILED", '[{"code":10000,"message":"Authentication error"}]', "validation/emdash-preflight", { status: 400 });
  const cases: Array<[string, string, Partial<CfRestClient>]> = [
    ["Workers Scripts Edit", "listWorkerScripts", { listWorkerScripts: async () => { throw permission10000(); } }],
    ["D1 Edit", "listD1Databases", { listD1Databases: async () => { throw permission10000(); } }],
    ["R2 Edit", "listR2Buckets", { listR2Buckets: async () => { throw permission10000(); } }],
    ["Workers KV Storage Edit", "listKvNamespaces", { listKvNamespaces: async () => { throw permission10000(); } }],
    ["Access: Apps and Policies Edit", "listAccessApps", { listAccessApps: async () => { throw permission10000(); } }],
    ["Access: Service Tokens Edit", "listAccessServiceTokens", { listAccessServiceTokens: async () => { throw permission10000(); } }],
    ["Email Sending Edit", "listEmailSendingSubdomains", { listEmailSendingSubdomains: async () => { throw permission10000(); } }],
  ];
  for (const [permission, surface, override] of cases) {
    const halt = await captureHalt(() => runEmdashPreflight(happyPreflightClient(override), preflightAccount(), "/unused"));
    expect({ surface, code: halt.code }).toEqual({ surface, code: "EMDASH_TOKEN_PERMISSION_MISSING" });
    expect(halt.context.permission).toBe(permission);
  }
});

test("emdash preflight strips a subdomain sender to its parent zone", async () => {
  const zoneCalls: string[] = [];
  const subdomainCalls: string[] = [];
  const client = happyPreflightClient({
    zoneByName: async (name: string) => {
      zoneCalls.push(name);
      return name === SENDER_DOMAIN ? null : "zone-1";
    },
    listEmailSendingSubdomains: async (zoneId: string) => {
      subdomainCalls.push(zoneId);
      return SUBDOMAINS_OK;
    },
  });
  const projectRoot = await copyFixtureTree("preflight-subdomain-sender");
  const wranglerBin = await installWranglerShim(projectRoot);
  installSpawnStub([]);
  const evidence = await runEmdashPreflight(client, preflightAccount(), projectRoot);
  expect(evidence.sender_domain).toBe(SENDER_DOMAIN);
  expect(zoneCalls).toEqual([SENDER_DOMAIN, "emdash-fixture.test"]);
  expect(subdomainCalls).toEqual(["zone-1"]);
  expect(wranglerBin.endsWith("wrangler")).toBe(true);
});

test("emdash preflight halts when no parent zone matches the sender", async () => {
  const client = happyPreflightClient({ zoneByName: async () => null });
  const halt = await captureHalt(() => runEmdashPreflight(client, preflightAccount(), "/unused"));
  expect(halt.code).toBe("EMDASH_SENDER_DOMAIN_INVALID");
  expect(halt.context.sender_domain).toBe(SENDER_DOMAIN);
});

test("emdash preflight halts on empty sender, missing sender subdomain and disabled sender", async () => {
  const empty = await captureHalt(() =>
    runEmdashPreflight(happyPreflightClient(), preflightAccount({ senderDomain: "" }), "/unused"));
  expect(empty.code).toBe("EMDASH_SENDER_DOMAIN_INVALID");
  const missing = await captureHalt(() =>
    runEmdashPreflight(happyPreflightClient({ listEmailSendingSubdomains: async () => SUBDOMAINS_MISSING }), preflightAccount(), "/unused"));
  expect(missing.code).toBe("EMDASH_SENDER_DOMAIN_INVALID");
  expect(missing.context.sender_domain).toBe(SENDER_DOMAIN);
  const disabled = await captureHalt(() =>
    runEmdashPreflight(happyPreflightClient({ listEmailSendingSubdomains: async () => SUBDOMAINS_DISABLED }), preflightAccount(), "/unused"));
  expect(disabled.code).toBe("EMDASH_SENDER_DOMAIN_INVALID");
});

test("emdash preflight halts EMDASH_SECRET_ENV_MISSING on an empty secret value", async () => {
  await applyEnvFile("env/empty-secret.env");
  const projectRoot = await copyFixtureTree("preflight-empty-secret");
  const halt = await captureHalt(() => runEmdashPreflight(happyPreflightClient(), preflightAccount(), projectRoot));
  expect(halt.code).toBe("EMDASH_SECRET_ENV_MISSING");
  expect(halt.context.env_var).toBe(SECRET_ENV);
});

test("emdash preflight halts WRANGLER_VERSION_MISMATCH on the wrong project-local version", async () => {
  const projectRoot = await copyFixtureTree("preflight-wrong-version");
  await installWranglerShim(projectRoot);
  installSpawnStub([], undefined, (recorded) => ({ ...recorded, stdout: "wrangler 0.0.1\n" }));
  const halt = await captureHalt(() => runEmdashPreflight(happyPreflightClient(), preflightAccount(), projectRoot));
  expect(halt.code).toBe("WRANGLER_VERSION_MISMATCH");
  const pin = (await readFile(EMDASH_WRANGLER_PIN_PATH, "utf8")).trim();
  // Byte-exact (project-wrangler criterion 5).
  expect(halt.message).toBe("WRANGLER_VERSION_MISMATCH: expected " + pin + ", got 0.0.1");
  expect(halt.context.expected).toBe(pin);
  expect(halt.context.actual).toBe("0.0.1");
});

test("emdash preflight preserves failed version-probe output byte for byte", async () => {
  const projectRoot: string = await copyFixtureTree("failed-version-output");
  try {
    await installWranglerShim(projectRoot);
    for (const stdout of ["startup diagnostic\n", ""]) {
      installSpawnStub([], undefined, (recorded) => ({ ...recorded, stdout, stderr: "", exit_code: 3 }));
      const halt: DeployHalt = await captureHalt(() => runEmdashPreflight(happyPreflightClient(), preflightAccount(), projectRoot));
      expect(halt.code).toBe("WRANGLER_VERSION_MISMATCH");
      expect(halt.message).toBe("WRANGLER_VERSION_MISMATCH: " + stdout);
      expect(halt.context.exit_code).toBe(3);
    }
  } finally {
    await rm(path.dirname(projectRoot), { recursive: true, force: true });
  }
});

test("emdash preflight passes with paid plans, enabled sender, secrets and the pinned wrangler", async () => {
  const projectRoot = await copyFixtureTree("preflight-pass");
  const wranglerBin = await installWranglerShim(projectRoot);
  const spawnCalls: SpawnCall[] = [];
  const pin = (await readFile(EMDASH_WRANGLER_PIN_PATH, "utf8")).trim();
  installSpawnStub(spawnCalls);
  const evidence = await runEmdashPreflight(happyPreflightClient(), preflightAccount(), projectRoot);
  expect(evidence).toEqual({
    workers_paid: true,
    images_paid: true,
    sender_domain: SENDER_DOMAIN,
    secret_envs: [SECRET_ENV],
    wrangler_version: pin,
    d1_count: 1,
  });
  expect(spawnCalls).toHaveLength(1);
  expect(spawnCalls[0].cmd).toEqual([wranglerBin, "--version"]);
  expect(spawnCalls[0].cwd).toBe(projectRoot);
});

test("wrangler runner spawns the project-local binary with cwd at the project root", async () => {
  const projectRoot = await copyFixtureTree("runner-spawn");
  const wranglerBin = await installWranglerShim(projectRoot);
  const spawnCalls: SpawnCall[] = [];
  installSpawnStub(spawnCalls, { default: "p3-deploy" });
  const recordedStdout = await readFile(
    path.join(SKILL_DIR, "data", "recordings", "wrangler-4.143.1", "emdash", "p3-deploy", "stdout.txt"),
    "utf8",
  );
  const runner = createWranglerRunner(REST_ACCOUNT, false, projectRoot);
  const result = await runner.text(["deploy"], "validation/test");
  expect(result).toBe(recordedStdout);
  expect(runner.invocations[0].stdout).toBe(recordedStdout);
  expect(spawnCalls).toHaveLength(1);
  expect(spawnCalls[0].cmd).toEqual([wranglerBin, "deploy"]);
  expect(spawnCalls[0].cwd).toBe(projectRoot);
  expect(spawnCalls[0].envKeys.sort()).toEqual(["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN", "PATH"]);
});

test("wrangler runner halts WRANGLER_NOT_INSTALLED before spawn when the binary is missing", async () => {
  const projectRoot = await copyFixtureTree("runner-no-bin");
  const spawnCalls: SpawnCall[] = [];
  installSpawnStub(spawnCalls);
  const runner = createWranglerRunner(REST_ACCOUNT, false, projectRoot);
  const halt = await captureHalt(() => runner.json(["deploy"], "validation/test"));
  expect(halt.code).toBe("WRANGLER_NOT_INSTALLED");
  // Byte-exact (project-wrangler criterion 5): the workers lane keeps its
  // message as the shared resolver takes over the binary path.
  expect(halt.message).toBe(
    "WRANGLER_NOT_INSTALLED: project-local wrangler not found at " +
      path.join(projectRoot, "node_modules", ".bin", "wrangler") +
      "; add wrangler to the project devDependencies and install",
  );
  expect(halt.context.wrangler_bin).toBe(path.join(projectRoot, "node_modules", ".bin", "wrangler"));
  expect(spawnCalls).toHaveLength(0);
});

test("preflight halts WRANGLER_NOT_INSTALLED byte-identically when the binary is missing", async () => {
  const projectRoot = await copyFixtureTree("runner-no-bin");
  const spawnCalls: SpawnCall[] = [];
  installSpawnStub(spawnCalls);
  const halt = await captureHalt(() => runEmdashPreflight(happyPreflightClient(), preflightAccount(), projectRoot));
  expect(halt.code).toBe("WRANGLER_NOT_INSTALLED");
  // Byte-exact (project-wrangler criterion 5).
  expect(halt.message).toBe(
    "WRANGLER_NOT_INSTALLED: project-local wrangler not found at " +
      path.join(projectRoot, "node_modules", ".bin", "wrangler") +
      "; add wrangler to the project devDependencies and install",
  );
  expect(spawnCalls).toHaveLength(0);
});

test("wrangler runner secretPut pipes the secret on stdin and redacts it from output", async () => {
  const projectRoot = await copyFixtureTree("runner-secret");
  await installWranglerShim(projectRoot);
  process.env[SECRET_ENV] = "super-secret-piped-value";
  const spawnCalls: SpawnCall[] = [];
  installSpawnStub(spawnCalls, undefined, async (recorded, spec) => ({
    ...recorded,
    stdout: `echo ${await (spec.stdin as Blob).text()}`,
    stderr: await (spec.stdin as Blob).text(),
  }));
  const runner = createWranglerRunner(REST_ACCOUNT, false, projectRoot);
  await runner.secretPut("GITHUB_CLIENT_SECRET", SECRET_ENV);
  expect(spawnCalls).toHaveLength(1);
  expect(spawnCalls[0].cmd).toEqual([path.join(projectRoot, "node_modules", ".bin", "wrangler"), "secret", "put", "GITHUB_CLIENT_SECRET"]);
  const stdin = spawnCalls[0].stdin;
  if (!(stdin instanceof Blob)) throw new Error("stdin was not a Blob");
  expect(await stdin.text()).toBe("super-secret-piped-value");
  expect(runner.invocations).toHaveLength(1);
  expect(runner.invocations[0].stdout).not.toContain("super-secret-piped-value");
  expect(runner.invocations[0].stderr).not.toContain("super-secret-piped-value");
  expect(runner.invocations[0].args).toEqual(["secret", "put", "GITHUB_CLIENT_SECRET"]);
});

test("wrangler runner exportToFile leaves the wrangler-written file intact and records the placeholder", async () => {
  const projectRoot = await copyFixtureTree("runner-export");
  const bin = path.join(projectRoot, "node_modules", ".bin", "wrangler");
  await mkdir(path.dirname(bin), { recursive: true });
  const exportSql = "CREATE TABLE pages(id TEXT PRIMARY KEY, title TEXT);\nINSERT INTO pages VALUES('p1','home');\n";
  const shim = "#!/bin/sh\n"
    + 'out=""\n'
    + 'while [ $# -gt 0 ]; do\n'
    + '  if [ "$1" = "--output" ]; then\n'
    + '    shift\n'
    + '    out=$1\n'
    + '  fi\n'
    + '  shift\n'
    + 'done\n'
    + '[ -z "$out" ] && exit 2\n'
    + 'cat > "$out" <<\'SQL\'\n'
    + exportSql
    + "SQL\n"
    + 'echo "https://console.cloudflare.test/d1/download/signed-url"\n';
  await writeFile(bin, shim);
  await chmod(bin, 0o755);
  const runner = createWranglerRunner(REST_ACCOUNT, false, projectRoot);
  const outputPath = path.join(projectRoot, "export.sql");
  await runner.exportToFile(["d1", "export", "emdash-fixture-emdash", "--output", outputPath], outputPath);
  expect(await readFile(outputPath, "utf8")).toBe(exportSql);
  expect(runner.invocations).toHaveLength(1);
  expect(runner.invocations[0].stdout).toBe("[d1 export output discarded]");
  expect(runner.invocations[0].stderr).toBe("[d1 export output discarded]");
});

test("wrangler runner exportToFile halts EMDASH_RESOURCE_CREATE_FAILED when no output file appears", async () => {
  const projectRoot = await copyFixtureTree("runner-export-missing");
  await installWranglerShim(projectRoot);
  installSpawnStub([], { default: "p3-d1-export" }, (recorded, spec) => {
    rmSync(spec.cmd[spec.cmd.indexOf("--output") + 1], { force: true });
    return { ...recorded, stdout: "export ran without writing the file\n" };
  });
  const runner = createWranglerRunner(REST_ACCOUNT, false, projectRoot);
  const outputPath = path.join(projectRoot, "export.sql");
  const haltErr = await captureHalt(
    () => runner.exportToFile(["d1", "export", "emdash-fixture-emdash", "--remote", "--output", outputPath], outputPath),
  );
  expect(haltErr.code).toBe("EMDASH_RESOURCE_CREATE_FAILED");
  expect(existsSync(outputPath)).toBe(false);
  expect(runner.invocations).toHaveLength(1);
  expect(runner.invocations[0].stdout).toBe("[d1 export output discarded]");
});

test("wrangler runner exportToFile dry run records the placeholder without requiring an output file", async () => {
  const projectRoot = await copyFixtureTree("runner-export-dry");
  const runner = createWranglerRunner(REST_ACCOUNT, true, projectRoot);
  const outputPath = path.join(projectRoot, "export.sql");
  await runner.exportToFile(["d1", "export", "emdash-fixture-emdash", "--output", outputPath], outputPath);
  expect(runner.invocations).toHaveLength(1);
  expect(runner.invocations[0].stdout).toBe("[d1 export output discarded]");
  expect(existsSync(outputPath)).toBe(false);
});

test("wrangler runner exportToFile resolves a relative output against the project root", async () => {
  const projectRoot = await copyFixtureTree("runner-export-relative");
  const bin = path.join(projectRoot, "node_modules", ".bin", "wrangler");
  await mkdir(path.dirname(bin), { recursive: true });
  const exportSql = "CREATE TABLE pages(id TEXT PRIMARY KEY, title TEXT);\nINSERT INTO pages VALUES('p1','home');\n";
  const shim = "#!/bin/sh\n"
    + 'out=""\n'
    + 'while [ $# -gt 0 ]; do\n'
    + '  if [ "$1" = "--output" ]; then\n'
    + '    shift\n'
    + '    out=$1\n'
    + '  fi\n'
    + '  shift\n'
    + 'done\n'
    + '[ -z "$out" ] && exit 2\n'
    + 'cat > "$out" <<\'SQL\'\n'
    + exportSql
    + "SQL\n"
    + 'echo "https://console.cloudflare.test/d1/download/signed-url"\n';
  await writeFile(bin, shim);
  await chmod(bin, 0o755);
  const runner = createWranglerRunner(REST_ACCOUNT, false, projectRoot);
  await runner.exportToFile(["d1", "export", "emdash-fixture-emdash", "--output", "export.sql"], "export.sql");
  expect(await readFile(path.join(projectRoot, "export.sql"), "utf8")).toBe(exportSql);
  expect(runner.invocations).toHaveLength(1);
  expect(runner.invocations[0].stdout).toBe("[d1 export output discarded]");
  expect(runner.invocations[0].stderr).toBe("[d1 export output discarded]");
});

const restClient = (): CfRestClient => createCfRestClient(REST_ACCOUNT, false);

test("cf-rest workerSettings derives vars from plain_text bindings", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({
    bindings: [
      { type: "plain_text", name: "EMDASH_SITE_URL", text: "https://eddprobe-0930-01.withered-silence-050f.workers.dev" },
      { type: "send_email", name: "EMAIL" },
      { type: "secret_text", name: "EMDASH_OAUTH_GITHUB_CLIENT_ID" },
    ],
  }));
  const settings = await restClient().workerSettings("eddprobe-0930-01");
  expect(settings).toEqual({
    vars: { EMDASH_SITE_URL: "https://eddprobe-0930-01.withered-silence-050f.workers.dev" },
    bindings: [
      { type: "plain_text", name: "EMDASH_SITE_URL" },
      { type: "send_email", name: "EMAIL" },
      { type: "secret_text", name: "EMDASH_OAUTH_GITHUB_CLIENT_ID" },
    ],
  });
  expect(calls).toEqual([{
    method: "GET",
    url: "https://api.cloudflare.com/client/v4/accounts/acct-1/workers/scripts/eddprobe-0930-01/settings",
    body: null,
  }]);
});

test("cf-rest setTriggerBuildVariables PATCHes nested values then GETs the read-back", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, (call) =>
    call.method === "PATCH" ? {} : { SITE: { value: "https://emdash-fixture.tamdoma.workers.dev" } });
  const readback = await restClient().setTriggerBuildVariables("trigger-1", { SITE: "https://emdash-fixture.tamdoma.workers.dev" });
  expect(calls.map((call) => ({ method: call.method, url: call.url }))).toEqual([
    { method: "PATCH", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/builds/triggers/trigger-1/environment_variables" },
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/builds/triggers/trigger-1/environment_variables" },
  ]);
  expect(calls[0].body).toBe(JSON.stringify({ SITE: { value: "https://emdash-fixture.tamdoma.workers.dev", is_secret: false } }));
  expect(readback).toEqual({ SITE: { value: "https://emdash-fixture.tamdoma.workers.dev" } });
});

test("cf-rest setTriggerBuildEnvironment delegates with SITE only", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({}));
  await restClient().setTriggerBuildEnvironment("trigger-9", "https://emdash-fixture.tamdoma.workers.dev");
  expect(calls[0].method).toBe("PATCH");
  expect(calls[0].url).toBe("https://api.cloudflare.com/client/v4/accounts/acct-1/builds/triggers/trigger-9/environment_variables");
  expect(calls[0].body).toBe(JSON.stringify({ SITE: { value: "https://emdash-fixture.tamdoma.workers.dev", is_secret: false } }));
});

test("cf-rest setTriggerBuildEnvironment adds declared names as secrets beside SITE", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({}));
  await restClient().setTriggerBuildEnvironment("trigger-9", "https://emdash-fixture.tamdoma.workers.dev", {
    SHOPIFY_STOREFRONT_TOKEN: "token-value",
    PUBLIC_STOREFRONT_DOMAIN: "store.example.test",
  });
  expect(calls[0].method).toBe("PATCH");
  expect(calls[0].body).toBe(JSON.stringify({
    SITE: { value: "https://emdash-fixture.tamdoma.workers.dev", is_secret: false },
    SHOPIFY_STOREFRONT_TOKEN: { value: "token-value", is_secret: true },
    PUBLIC_STOREFRONT_DOMAIN: { value: "store.example.test", is_secret: true },
  }));
});

test("cf-rest setTriggerBuildVariableEntries PATCHes per-key secrecy and the read-back admits null secret values", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, (call) =>
    call.method === "PATCH"
      ? {}
      : {
        SITE: { value: "https://emdash-fixture.tamdoma.workers.dev", is_secret: false },
        SHOPIFY_STOREFRONT_TOKEN: { value: null, is_secret: true },
      });
  const readback = await restClient().setTriggerBuildVariableEntries("trigger-1", {
    SITE: { value: "https://emdash-fixture.tamdoma.workers.dev", is_secret: false },
    SHOPIFY_STOREFRONT_TOKEN: { value: "token-value", is_secret: true },
  });
  expect(calls[0].method).toBe("PATCH");
  expect(calls[0].body).toBe(JSON.stringify({
    SITE: { value: "https://emdash-fixture.tamdoma.workers.dev", is_secret: false },
    SHOPIFY_STOREFRONT_TOKEN: { value: "token-value", is_secret: true },
  }));
  expect(readback).toEqual({
    SITE: { value: "https://emdash-fixture.tamdoma.workers.dev", is_secret: false },
    SHOPIFY_STOREFRONT_TOKEN: { value: null, is_secret: true },
  });
});

test("cf-rest setTriggerBuildVariables keeps its two-argument non-secret meaning", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({}));
  await restClient().setTriggerBuildVariables("trigger-1", { BUN_VERSION: "1.2.3" });
  expect(calls[0].body).toBe(JSON.stringify({ BUN_VERSION: { value: "1.2.3", is_secret: false } }));
});

// F7 reproduction: the legacy setter surface (the two-argument
// setTriggerBuildVariables used by dev-build-emdash run-upgrade and the
// SITE-only static path) must keep its recorded rate-limit and quota halt
// codes; only the EmDash cutover path re-halts as BUILDS_TRIGGER_FAILED. Red on
// the unfixed head, where the setter-level catch rewrites every caller to
// BUILDS_TRIGGER_FAILED. Retry-After: 0 keeps the exhausted retries instant.
const installFailingFetchStub = (calls: FetchCall[], responseFor: (call: FetchCall) => Response): void => {
  const implementation = async (input: FetchInput, init?: FetchInit): Promise<Response> => {
    const call: FetchCall = {
      method: init?.method ?? "GET",
      url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      body: init?.body === undefined ? null : String(init.body),
    };
    calls.push(call);
    return responseFor(call);
  };
  globalThis.fetch = Object.assign(implementation, { preconnect: originalFetch.preconnect });
};

const rateLimitedResponse = (): Response => new Response("rate limited", { status: 429, headers: { "Retry-After": "0" } });

test("cf-rest setTriggerBuildVariables keeps CF_API_RATE_LIMIT_EXCEEDED when its PATCH exhausts 429 retries", async () => {
  const calls: FetchCall[] = [];
  installFailingFetchStub(calls, rateLimitedResponse);

  const halt = await captureHalt(() => restClient().setTriggerBuildVariables("trigger-1", { BUN_VERSION: "1.2.3" }));

  expect(halt.code).toBe("CF_API_RATE_LIMIT_EXCEEDED");
  expect(calls.filter((call) => call.method === "PATCH").length).toBeGreaterThan(1);
});

test("cf-rest setTriggerBuildVariables keeps CF_ACCOUNT_QUOTA_EXHAUSTED when its PATCH is quota-rejected", async () => {
  const calls: FetchCall[] = [];
  installFailingFetchStub(calls, () =>
    new Response(JSON.stringify({ success: false, errors: [{ code: 1, message: "worker limit quota exceeded" }], result: {} }), { status: 400 }));

  const halt = await captureHalt(() => restClient().setTriggerBuildVariables("trigger-1", { BUN_VERSION: "1.2.3" }));

  expect(halt.code).toBe("CF_ACCOUNT_QUOTA_EXHAUSTED");
});

test("cf-rest setTriggerBuildVariables keeps CF_API_RATE_LIMIT_EXCEEDED when its read-back GET exhausts 429 retries", async () => {
  const calls: FetchCall[] = [];
  installFailingFetchStub(calls, (call) =>
    call.method === "PATCH"
      ? new Response(JSON.stringify({ success: true, result: {}, errors: [] }), { status: 200 })
      : rateLimitedResponse());

  const halt = await captureHalt(() => restClient().setTriggerBuildVariables("trigger-1", { BUN_VERSION: "1.2.3" }));

  expect(halt.code).toBe("CF_API_RATE_LIMIT_EXCEEDED");
  expect(calls.filter((call) => call.method === "GET").length).toBeGreaterThan(1);
});

test("cf-rest deleteBuildTrigger DELETEs the trigger path", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({}));
  await restClient().deleteBuildTrigger("trigger-1");
  expect(calls).toEqual([{ method: "DELETE", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/builds/triggers/trigger-1", body: null }]);
});

test("cf-rest deleteBuildTrigger resolves when the trigger is already absent", async () => {
  const calls: FetchCall[] = [];
  globalThis.fetch = Object.assign(async (input: FetchInput, init?: FetchInit): Promise<Response> => {
    calls.push({ method: init?.method ?? "GET", url: String(input), body: null });
    return new Response(JSON.stringify({ success: false, result: {}, errors: [{ code: 12019, message: "No trigger associated with that uuid was found for this account" }] }), { status: 404 });
  }, { preconnect: originalFetch.preconnect });
  await restClient().deleteBuildTrigger("trigger-gone");
  expect(calls).toEqual([{ method: "DELETE", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/builds/triggers/trigger-gone", body: null }]);
});

test("cf-rest account read methods hit their exact paths and map results", async () => {
  const calls: FetchCall[] = [];
  const canned: Record<string, unknown> = {
    "/d1/database": [{ uuid: "d1-id-1", name: "emdash-fixture-emdash" }],
    "/r2/buckets": { buckets: [{ name: "emdash-fixture-emdash-media" }] },
    "/storage/kv/namespaces": [{ id: "kv-id-1", title: "emdash-fixture-emdash-session" }],
    "/access/apps": [{ id: "app-1" }],
    "/access/service_tokens": [{ id: "token-1" }],
    "/subscriptions": await SUBSCRIPTIONS_FULL,
  };
  installFetchStub(calls, (call) => {
    const key = new URL(call.url).pathname.replace("/client/v4/accounts/acct-1", "");
    const result = canned[key];
    if (result === undefined) throw new Error(`unexpected path ${call.url}`);
    return result;
  });
  const client = restClient();
  expect(await client.listD1Databases()).toEqual([{ uuid: "d1-id-1", name: "emdash-fixture-emdash" }]);
  expect(await client.listR2Buckets()).toEqual([{ name: "emdash-fixture-emdash-media" }]);
  expect(await client.listKvNamespaces()).toEqual([{ id: "kv-id-1", title: "emdash-fixture-emdash-session" }]);
  expect(await client.listAccessApps()).toEqual([{ id: "app-1" }]);
  expect(await client.listAccessServiceTokens()).toEqual([{ id: "token-1" }]);
  expect(await client.accountSubscriptions()).toEqual(await SUBSCRIPTIONS_FULL);
  expect(calls.map((call) => ({ method: call.method, url: call.url }))).toEqual([
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/d1/database?per_page=50&page=1" },
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/r2/buckets" },
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/storage/kv/namespaces?per_page=50&page=1" },
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/apps?per_page=50&page=1" },
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/service_tokens?per_page=50&page=1" },
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/subscriptions?per_page=50&page=1" },
  ]);
});

test("cf-rest listR2Buckets follows result_info.cursor across pages and stops on the cursorless last page", async () => {
  const cursorValue = "cursor-2/plus+slash";
  const calls: FetchCall[] = [];
  globalThis.fetch = Object.assign(async (input: FetchInput, init?: FetchInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push({ method: init?.method ?? "GET", url, body: init?.body === undefined ? null : String(init.body) });
    const cursor = new URL(url).searchParams.get("cursor");
    const page =
      cursor === null
        ? { buckets: [{ name: "emdash-fixture-emdash-media" }], resultInfo: { total_count: 2, cursor: cursorValue } }
        : cursor === cursorValue
          ? { buckets: [{ name: "emdash-fixture-page-two" }], resultInfo: { total_count: 2 } }
          : null;
    if (page === null) throw new Error(`unexpected cursor ${JSON.stringify(cursor)} in ${url}`);
    return new Response(JSON.stringify({ success: true, result: { buckets: page.buckets }, errors: [], result_info: page.resultInfo }), { status: 200 });
  }, { preconnect: originalFetch.preconnect });
  expect(await restClient().listR2Buckets()).toEqual([{ name: "emdash-fixture-emdash-media" }, { name: "emdash-fixture-page-two" }]);
  expect(calls).toEqual([
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/r2/buckets", body: null },
    { method: "GET", url: "https://api.cloudflare.com/client/v4/accounts/acct-1/r2/buckets?cursor=cursor-2%2Fplus%2Bslash", body: null },
  ]);
});

test("cf-rest paginated lists request at most 50 per page (live /subscriptions cap)", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => []);
  const client = restClient();
  await client.accountSubscriptions();
  await client.listD1Databases();
  expect(calls).toHaveLength(2);
  for (const call of calls) {
    expect(new URL(call.url).searchParams.get("per_page")).toBe("50");
  }
});

test("cf-rest paginated lists return a target on a later page", async () => {
  const pageOne = Array.from({ length: 50 }, (_, index) => ({ filler: index }));
  const cases: Array<{
    call: (client: CfRestClient) => Promise<Array<Record<string, unknown>>>;
    base: string;
    target: Record<string, unknown>;
  }> = [
    {
      call: (client) => client.listD1Databases() as Promise<Array<Record<string, unknown>>>,
      base: "https://api.cloudflare.com/client/v4/accounts/acct-1/d1/database",
      target: { uuid: "d1-page-two", name: "emdash-fixture-emdash" },
    },
    {
      call: (client) => client.listKvNamespaces() as Promise<Array<Record<string, unknown>>>,
      base: "https://api.cloudflare.com/client/v4/accounts/acct-1/storage/kv/namespaces",
      target: { id: "kv-page-two", title: "emdash-fixture-emdash-session" },
    },
    {
      call: (client) => client.listAccessApps() as Promise<Array<Record<string, unknown>>>,
      base: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/apps",
      target: { id: "app-page-two" },
    },
    {
      call: (client) => client.listAccessServiceTokens() as Promise<Array<Record<string, unknown>>>,
      base: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/service_tokens",
      target: { id: "token-page-two" },
    },
    {
      call: (client) => client.accountSubscriptions() as Promise<Array<Record<string, unknown>>>,
      base: "https://api.cloudflare.com/client/v4/accounts/acct-1/subscriptions",
      target: { rate_plan: { id: "workers_paid" }, product: { name: "prod_workers" }, state: "Paid" },
    },
  ];
  for (const entry of cases) {
    const calls: FetchCall[] = [];
    installFetchStub(calls, (call) => {
      expect(call.url.startsWith(entry.base + "?")).toBe(true);
      const params = new URL(call.url).searchParams;
      expect(params.get("per_page")).toBe("50");
      const page = Number(params.get("page"));
      return page === 1 ? pageOne : page === 2 ? [entry.target] : [];
    });
    const result = await entry.call(restClient());
    expect(calls).toHaveLength(2);
    expect(calls.map((call) => new URL(call.url).searchParams.get("page"))).toEqual(["1", "2"]);
    expect(result).toHaveLength(51);
    expect(result[result.length - 1]).toEqual(entry.target);
  }
});

test("cf-rest paginated lists return a target past the fiftieth page", async () => {
  const fullPage = Array.from({ length: 50 }, (_, index) => ({ filler: index }));
  const cases: Array<{
    call: (client: CfRestClient) => Promise<Array<Record<string, unknown>>>;
    base: string;
    target: Record<string, unknown>;
  }> = [
    {
      call: (client) => client.listD1Databases() as Promise<Array<Record<string, unknown>>>,
      base: "https://api.cloudflare.com/client/v4/accounts/acct-1/d1/database",
      target: { uuid: "d1-page-51", name: "emdash-fixture-emdash" },
    },
    {
      call: (client) => client.listKvNamespaces() as Promise<Array<Record<string, unknown>>>,
      base: "https://api.cloudflare.com/client/v4/accounts/acct-1/storage/kv/namespaces",
      target: { id: "kv-page-51", title: "emdash-fixture-emdash-session" },
    },
    {
      call: (client) => client.accountSubscriptions() as Promise<Array<Record<string, unknown>>>,
      base: "https://api.cloudflare.com/client/v4/accounts/acct-1/subscriptions",
      target: { rate_plan: { id: "workers_paid" }, product: { name: "prod_workers" }, state: "Paid" },
    },
  ];
  for (const entry of cases) {
    const calls: FetchCall[] = [];
    installFetchStub(calls, (call) => {
      expect(call.url.startsWith(entry.base + "?")).toBe(true);
      const params = new URL(call.url).searchParams;
      expect(params.get("per_page")).toBe("50");
      const page = Number(params.get("page"));
      return page <= 50 ? fullPage : page === 51 ? [entry.target] : [];
    });
    const result = await entry.call(restClient());
    expect(calls).toHaveLength(51);
    expect(result).toHaveLength(2501);
    expect(result[result.length - 1]).toEqual(entry.target);
  }
});

const ACCESS_APP_INPUT: AccessAppInput = {
  name: "emdash-gate-app",
  type: "self_hosted",
  destinations: [{ type: "worker", worker_id: "worker-tag-1" }],
  policies: [
    { name: "gate-admin", decision: "allow", include: [{ email: { email: "admin@tamdoma.test" } }] },
    { name: "gate-service-token", decision: "non_identity", include: [{ service_token: { token_id: "token-1" } }] },
  ],
  session_duration: "24h",
};

const installFailureStub = (calls: FetchCall[], status: number): void => {
  const implementation = async (input: FetchInput, init?: FetchInit): Promise<Response> => {
    calls.push({
      method: init?.method ?? "GET",
      url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      body: init?.body === undefined ? null : String(init.body),
    });
    return new Response(JSON.stringify({ success: false, result: null, errors: [{ code: 12130, message: "access denied" }] }), { status });
  };
  globalThis.fetch = Object.assign(implementation, { preconnect: originalFetch.preconnect });
};

test("cf-rest createAccessServiceToken POSTs name and duration and maps the created credentials", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({ id: "token-1", client_id: "cid-1", client_secret: "csec-1" }));
  const created = await restClient().createAccessServiceToken("emdash-gate-test", "24h");
  expect(created).toEqual({ id: "token-1", client_id: "cid-1", client_secret: "csec-1" });
  expect(calls).toEqual([{
    method: "POST",
    url: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/service_tokens",
    body: JSON.stringify({ name: "emdash-gate-test", duration: "24h" }),
  }]);
});

test("cf-rest createAccessApp POSTs the input and maps the created id", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({ id: "app-9" }));
  const created = await restClient().createAccessApp(ACCESS_APP_INPUT);
  expect(created).toEqual({ id: "app-9" });
  expect(calls).toEqual([{
    method: "POST",
    url: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/apps",
    body: JSON.stringify(ACCESS_APP_INPUT),
  }]);
});

test("cf-rest getAccessApp GETs the encoded app path and maps destinations plus policies", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({
    id: "app/odd",
    destinations: [{ type: "worker", worker_id: "worker-tag-1" }],
    policies: [{ name: "gate-admin", decision: "allow", include: [{ email: { email: "admin@tamdoma.test" } }] }],
  }));
  const readback = await restClient().getAccessApp("app/odd");
  expect(readback).toEqual({
    id: "app/odd",
    destinations: [{ type: "worker", worker_id: "worker-tag-1" }],
    policies: [{ name: "gate-admin", decision: "allow", include: [{ email: { email: "admin@tamdoma.test" } }] }],
  });
  expect(calls).toEqual([{
    method: "GET",
    url: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/apps/app%2Fodd",
    body: null,
  }]);
});

test("cf-rest deleteAccessApp DELETEs the encoded app path", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({}));
  await restClient().deleteAccessApp("app/odd");
  expect(calls).toEqual([{
    method: "DELETE",
    url: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/apps/app%2Fodd",
    body: null,
  }]);
});

test("cf-rest deleteAccessServiceToken DELETEs the encoded token path", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => ({}));
  await restClient().deleteAccessServiceToken("tok/odd");
  expect(calls).toEqual([{
    method: "DELETE",
    url: "https://api.cloudflare.com/client/v4/accounts/acct-1/access/service_tokens/tok%2Fodd",
    body: null,
  }]);
});

test("cf-rest Access methods map API failures to their gate halt codes", async () => {
  const createCases: Array<{ run: (client: CfRestClient) => Promise<unknown>; code: HaltCode }> = [
    { run: (client) => client.createAccessServiceToken("emdash-gate-test", "24h"), code: "ACCESS_CREATE_FAILED" },
    { run: (client) => client.createAccessApp(ACCESS_APP_INPUT), code: "ACCESS_CREATE_FAILED" },
    { run: (client) => client.getAccessApp("app-1"), code: "ACCESS_CREATE_FAILED" },
    { run: (client) => client.deleteAccessApp("app-1"), code: "ACCESS_DELETE_UNPROVEN" },
    { run: (client) => client.deleteAccessServiceToken("token-1"), code: "ACCESS_DELETE_UNPROVEN" },
  ];
  for (const entry of createCases) {
    const calls: FetchCall[] = [];
    installFailureStub(calls, 400);
    const error = await captureHalt(() => entry.run(restClient()));
    expect(error.code).toBe(entry.code);
    expect(calls).toHaveLength(1);
  }
});

test("cf-rest zoneByName GETs zones?name and returns null on an empty result", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => [{ id: "zone-1" }]);
  expect(await restClient().zoneByName(SENDER_DOMAIN)).toBe("zone-1");
  expect(calls).toEqual([{ method: "GET", url: `https://api.cloudflare.com/client/v4/zones?name=${encodeURIComponent(SENDER_DOMAIN)}`, body: null }]);
  installFetchStub([], () => []);
  expect(await restClient().zoneByName(SENDER_DOMAIN)).toBeNull();
});

test("cf-rest listEmailSendingSubdomains GETs the zone subdomains path", async () => {
  const calls: FetchCall[] = [];
  installFetchStub(calls, () => SUBDOMAINS_OK);
  const subdomains = await restClient().listEmailSendingSubdomains("zone-1");
  expect(subdomains).toEqual(await SUBDOMAINS_OK);
  expect(calls).toEqual([{ method: "GET", url: "https://api.cloudflare.com/client/v4/zones/zone-1/email/sending/subdomains", body: null }]);
});

test("parseDryRunGzipSize parses the fixture sample and halts without a figure", async () => {
  const sample = await readFile(path.join(FIXTURES, "dry-run", "deploy-dry-run.txt"), "utf8");
  expect(parseDryRunGzipSize(sample)).toEqual({ gzipKib: 4197.78, withinCap: true });
  const halt = await captureHalt(() => parseDryRunGzipSize("no gzip figure here"));
  expect(halt.code).toBe("EMDASH_BUILD_FAILED");
});

test("assertNoSiteUrlRefusal halts only on the siteUrl refusal body", async () => {
  expect(assertNoSiteUrlRefusal("<html><body>Welcome to emdash</body></html>")).toBeUndefined();
  const halt = await captureHalt(() => assertNoSiteUrlRefusal("<p>Please run npx emdash set siteUrl first</p>"));
  expect(halt.code).toBe("EMDASH_ENTRY_PROOF_FAILED");
});

test("toPermissionHalt translates status and 10000 halts and rethrows the rest", async () => {
  const statusHalt = await captureHalt(() => toPermissionHalt(
    new DeployHalt("BUILDS_CONNECTION_FAILED", "denied", "validation/x", { status: 401 }),
    "D1 Edit",
  ));
  expect(statusHalt.code).toBe("EMDASH_TOKEN_PERMISSION_MISSING");
  expect(statusHalt.context.permission).toBe("D1 Edit");
  expect(statusHalt.context.status).toBe(401);
  const codeHalt = await captureHalt(() => toPermissionHalt(
    new DeployHalt("BUILDS_CONNECTION_FAILED", "code 10000 authentication error", "validation/x"),
    "R2 Edit",
  ));
  expect(codeHalt.code).toBe("EMDASH_TOKEN_PERMISSION_MISSING");
  expect(() => toPermissionHalt(new DeployHalt("BUILDS_CONNECTION_FAILED", "other failure", "validation/x"), "D1 Edit")).toThrow("other failure");
  expect(() => toPermissionHalt(new TypeError("not a halt"), "D1 Edit")).toThrow("not a halt");
});

test("translateAllocationFailure maps 10000 to permission, wraps errors, rethrows halts", async () => {
  const permission = await captureHalt(() => translateAllocationFailure(
    new DeployHalt("BUILDS_CONNECTION_FAILED", "10000 auth", "validation/x"),
    "d1 database",
  ));
  expect(permission.code).toBe("EMDASH_TOKEN_PERMISSION_MISSING");
  const wrapped = await captureHalt(() => translateAllocationFailure(new Error("quota hit"), "r2 bucket"));
  expect(wrapped.code).toBe("EMDASH_RESOURCE_CREATE_FAILED");
  expect(wrapped.message).toContain("quota hit");
  expect(wrapped.context.surface).toBe("r2 bucket");
  expect(() => translateAllocationFailure(new DeployHalt("CF_API_RATE_LIMIT_EXCEEDED", "rate limited", "validation/x"), "kv")).toThrow("rate limited");
});
