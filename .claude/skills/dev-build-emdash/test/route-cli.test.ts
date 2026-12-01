import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { chmod, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync, mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml, load as loadYaml } from "js-yaml";
import { parseArgs as parseLaunchArgs, cliMain as launchCliMain } from "../scripts/launch-core";
import type { LaunchDeps } from "../scripts/launch-core";
import { parseArgs as parseGoLiveArgs, cliMain as goLiveCliMain } from "../scripts/verify-go-live";
import type { GoLiveContentDeps, SpawnImpl } from "../scripts/verify-go-live";
import { parseArgs as parseClientArgs, cliMain as clientCliMain } from "../scripts/verify-client-acceptance";
import type { AccessCredentials, GatePlan, GateProof, GateRecord } from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type { CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import type { EmdashPreflightEvidence } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import type { ImportReceipt, RunSiteImportInput } from "../scripts/import";
import { copyFixture, freePort } from "./helpers/index";
import { resetRepoRootCache, setRepoRootOverride } from "../../_shared/libraries/repo-paths";

type ClaimSetupOpts = import("../scripts/setup-claim.playwright").ClaimSetupOpts;
type ClaimSetupResult = import("../scripts/setup-claim.playwright").ClaimSetupResult;

const HERE = import.meta.dir;
const LAUNCH_CORE = path.join(HERE, "..", "scripts", "launch-core.ts");
const GO_LIVE = path.join(HERE, "..", "scripts", "verify-go-live.ts");
const CLIENT = path.join(HERE, "..", "scripts", "verify-client-acceptance.ts");
const FIRST_BOOT = path.join(HERE, "..", "scripts", "verify-first-boot.ts");

const originalEnv: Record<string, string | undefined> = { ...process.env };
const originalFetch: typeof globalThis.fetch = globalThis.fetch;
const scratchRoots: string[] = [];

afterEach(async () => {
  resetRepoRootCache();
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
  while (scratchRoots.length > 0) {
    const root = scratchRoots.pop() as string;
    detachRm(root);
  }
});

const track = (root: string): string => {
  scratchRoots.push(root);
  return root;
};

const captureCode = async (fn: () => Promise<unknown>): Promise<{ code: string; message: string }> => {
  try {
    await fn();
  } catch (error: unknown) {
    const code = (error as { code?: unknown })?.code;
    if (typeof code === "string") {
      return { code, message: error instanceof Error ? error.message : String(error) };
    }
    throw error;
  }
  throw new Error("expected coded error, call succeeded");
};

interface CliRun {
  exitCode: number | null;
  out: string;
}

const runCli = async (script: string, args: string[], env?: Record<string, string>): Promise<CliRun> => {
  const proc = Bun.spawn([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, ...env },
  });
  const [out, err, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, out: out + "\n" + err };
};

// ---------- preflight + launch fixtures (mirrors launch-preflight/launch-sequence) ----------

const SENDER_ENV = "TEST_ROUTE_SENDER_DOMAIN";
const ADMIN_ENV = "TEST_ROUTE_ADMIN_EMAIL";
const FOOTER_ENV = "TEST_ROUTE_FOOTER_LABEL";
const CF_ACCOUNT_ENV = "TEST_ROUTE_CF_ACCOUNT_ID";
const CF_TOKEN_ENV = "TEST_ROUTE_CF_API_TOKEN";
const ADMIN_EMAIL = "admin@route-cli.invalid";
const SENDER_DOMAIN = "mail.route-cli.invalid";

interface PreflightFixture {
  projectRoot: string;
  registryPath: string;
  deployConfigPath: string;
  evidenceDir: string;
}

const setupPreflightFixture = async (): Promise<PreflightFixture> => {
  const projectRoot = await copyFixture("fixture", os.tmpdir());
  track(path.dirname(projectRoot));
  const registryPath = path.join(projectRoot, "inputs", "deploy-registry.json");
  const deployConfigPath = path.join(projectRoot, "inputs", "deploy.yaml");
  const evidenceDir = path.join(projectRoot, "evidence");
  await mkdir(evidenceDir, { recursive: true });
  const deployRaw = loadYaml(await readFile(deployConfigPath, "utf8")) as Record<string, unknown>;
  const worker = deployRaw["worker"] as Record<string, unknown>;
  delete worker["runtime"];
  delete deployRaw["review"];
  await writeFile(deployConfigPath, dumpYaml(deployRaw, { lineWidth: 120, noRefs: true }));
  const registry = JSON.parse(await readFile(registryPath, "utf8")) as {
    accounts: Array<{ emdash?: Record<string, string> }>;
  };
  const emdash = registry.accounts[0]?.emdash ?? {};
  emdash["email_sender_domain_env"] = SENDER_ENV;
  emdash["admin_email_env"] = ADMIN_ENV;
  emdash["footer_label_env"] = FOOTER_ENV;
  if (registry.accounts[0] !== undefined) registry.accounts[0].emdash = emdash;
  await writeFile(registryPath, JSON.stringify(registry, null, 2) + "\n");
  process.env[SENDER_ENV] = SENDER_DOMAIN;
  process.env[ADMIN_ENV] = ADMIN_EMAIL;
  process.env[FOOTER_ENV] = "Route CLI Footer";
  return { projectRoot, registryPath, deployConfigPath, evidenceDir };
};

interface LaunchFixture extends PreflightFixture {
  handoffDir: string;
  conversionReceiptPath: string;
  workerName: string;
  baseUrl: string;
}

const setupLaunchFixture = async (): Promise<LaunchFixture> => {
  const tmpProject = await copyFixture("fixture", os.tmpdir());
  track(path.dirname(tmpProject));
  const repoScratch = await mkdtemp(path.join(os.tmpdir(), "route-cli-launch-"));
  track(repoScratch);
  setRepoRootOverride(repoScratch);
  const projectRoot = path.join(repoScratch, "project");
  await cp(tmpProject, projectRoot, { recursive: true });
  const registryPath = path.join(projectRoot, "inputs", "deploy-registry.json");
  const deployConfigPath = path.join(projectRoot, "inputs", "deploy.yaml");
  const evidenceDir = path.join(projectRoot, "evidence-route");
  const handoffDir = path.join(projectRoot, "handoffs-route");
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(handoffDir, { recursive: true });
  const registry = JSON.parse(await readFile(registryPath, "utf8")) as {
    accounts: Array<Record<string, unknown>>;
  };
  const account = registry.accounts[0] as Record<string, unknown>;
  account["cf_account_id_env"] = CF_ACCOUNT_ENV;
  account["cf_api_token_env"] = CF_TOKEN_ENV;
  const emdashBlock = account["emdash"] as Record<string, unknown>;
  emdashBlock["email_sender_domain_env"] = SENDER_ENV;
  emdashBlock["admin_email_env"] = ADMIN_ENV;
  await writeFile(registryPath, JSON.stringify(registry, null, 2) + "\n");
  const configRaw = loadYaml(await readFile(deployConfigPath, "utf8")) as Record<string, unknown>;
  const workerBlock = configRaw["worker"] as Record<string, unknown>;
  const workerName = workerBlock["name"] as string;
  const baseUrl = workerBlock["workers_dev_url"] as string;
  process.env[CF_ACCOUNT_ENV] = "route-cf-account-id";
  process.env[CF_TOKEN_ENV] = "route-cf-api-token";
  process.env[SENDER_ENV] = SENDER_DOMAIN;
  process.env[ADMIN_ENV] = ADMIN_EMAIL;
  const pkgPath = path.join(projectRoot, "package.json");
  const pkgJson = JSON.parse(await readFile(pkgPath, "utf8")) as { dependencies: Record<string, string> };
  pkgJson.dependencies["emdash"] = "1.0.1";
  pkgJson.dependencies["@emdash-cms/cloudflare"] = "1.0.1";
  await writeFile(pkgPath, JSON.stringify(pkgJson, null, 2) + "\n");
  await mkdir(path.join(projectRoot, "seed"), { recursive: true });
  await writeFile(
    path.join(projectRoot, "seed", "seed.json"),
    JSON.stringify({ collections: [{ slug: "pages" }, { slug: "site" }] }) + "\n",
  );
  const receiptPath = path.join(projectRoot, "conversion-receipt.json");
  await writeFile(
    receiptPath,
    JSON.stringify({ written_paths: ["src/worker-route.ts"], packagePath: ".emdash/site-package.emdash" }) + "\n",
  );
  const pkgAbs = path.join(projectRoot, ".emdash", "site-package.emdash");
  await mkdir(path.dirname(pkgAbs), { recursive: true });
  await writeFile(pkgAbs, JSON.stringify({ ok: true }) + "\n");
  return { projectRoot, registryPath, deployConfigPath, evidenceDir, handoffDir, conversionReceiptPath: receiptPath, workerName, baseUrl };
};

const TEST_ACCESS_ID = "TEST-ACCESS-ID-route";
const TEST_ACCESS_SECRET = "TEST-ACCESS-SECRET-route";
const TEST_TOKEN = "TEST-EMDASH-TOKEN-route";
const TEST_ADMIN_ID = "admin-route-1";
const TEST_WORKER_TAG = "worker-tag-route-1";
const TEST_COMMIT = "commit-route-sha-1";

const stubLaunchFetch = (baseUrl: string): typeof globalThis.fetch => {
  let base = baseUrl;
  while (base.endsWith("/")) base = base.slice(0, -1);
  const impl = async (input: unknown, init?: { method?: string }): Promise<Response> => {
    const urlStr = typeof input === "string" ? input : input instanceof URL ? input.href : "";
    const method = init?.method ?? "GET";
    if (urlStr === base + "/_emdash/api/setup/status" && method === "GET") {
      return new Response(JSON.stringify({ success: true, data: { step: "start" } }), { status: 200 });
    }
    if (urlStr === base + "/_emdash/api/auth/me" && method === "GET") {
      return new Response(JSON.stringify({ success: true, data: { role: 50, id: TEST_ADMIN_ID } }), { status: 200 });
    }
    if (urlStr === base + "/_emdash/api/admin/api-tokens" && method === "GET") {
      return new Response(JSON.stringify({ success: true, data: { items: [{ name: "tok", scopes: ["admin"] }] } }), { status: 200 });
    }
    if (urlStr.startsWith(base + "/_emdash/api/admin/users") && method === "GET") {
      return new Response(JSON.stringify({ success: true, data: { items: [{ id: "user-0", role: 50 }] } }), { status: 200 });
    }
    if (urlStr === base + "/_emdash/api/manifest" && method === "GET") {
      return new Response(JSON.stringify({ success: true, data: { collections: { pages: {}, site: {} } } }), { status: 200 });
    }
    if (urlStr === base + "/_emdash/api/setup/admin" && method === "POST") {
      return new Response(JSON.stringify({ success: false, error: { code: "SETUP_COMPLETE" } }), { status: 400 });
    }
    if (urlStr === base + "/_emdash/admin" && method === "GET") {
      return new Response("", { status: 302, headers: { Location: "https://login.test/_emdash/admin/login" } });
    }
    if (urlStr === base + "/" && method === "GET") {
      return new Response("<html><body>ok</body></html>", { status: 200, headers: { "Content-Type": "text/html" } });
    }
    return new Response("not found", { status: 404 });
  };
  return impl as unknown as typeof globalThis.fetch;
};

const stubLaunchClient = (workerName: string): CfRestClient => {
  const client = {
    listWorkerScripts: async () => [{ id: workerName, tag: TEST_WORKER_TAG }],
    getAccessApp: async (id: string) => ({
      id,
      destinations: [{ type: "worker", worker_id: TEST_WORKER_TAG }],
      policies: [
        { name: "gate-admin", decision: "allow", include: [{ email: { email: ADMIN_EMAIL } }] },
        { name: "gate-service-token", decision: "non_identity", include: [{ service_token: { token_id: "token-1" } }] },
      ],
    }),
  };
  return client as unknown as CfRestClient;
};

const stubLaunchDeps = (
  fixture: LaunchFixture,
  client: CfRestClient,
  fetchImpl: typeof globalThis.fetch,
  overrides: { failPreflight?: boolean } = {},
): LaunchDeps => {
  let base = fixture.baseUrl;
  while (base.endsWith("/")) base = base.slice(0, -1);
  return {
    runEmdashPreflight: async (): Promise<EmdashPreflightEvidence> => {
      if (overrides.failPreflight === true) throw new Error("PREFLIGHT_FAIL");
      return { workers_paid: true, images_paid: true, sender_domain: SENDER_DOMAIN, secret_envs: [], wrangler_version: "4.0.0", d1_count: 0 };
    },
    openGate: async (_client: CfRestClient, plan: GatePlan, recordPath: string) => {
      const credentials: AccessCredentials = { clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET };
      const record: GateRecord = { plan, app_ids: ["app-1"], token_id: "token-1", created_at: new Date().toISOString(), proofs: { prove: null, close: null }, closed_at: null };
      await mkdir(path.dirname(recordPath), { recursive: true });
      await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
      return { record, credentials };
    },
    proveGate: async (record: GateRecord, _credentials: AccessCredentials, _recordPath: string): Promise<GateProof> => {
      const proof: GateProof = {
        checks: [
          { url: base + "/", method: "GET", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" },
          { url: base + "/_emdash/admin/setup", method: "GET", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" },
          { url: base + "/_emdash/api/setup/admin", method: "POST", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" },
          { url: base + "/", method: "GET", authed: true, status: 200, location_host: null, verdict: "passed" },
        ],
        proved_at: new Date().toISOString(),
      };
      record.proofs.prove = proof;
      return proof;
    },
    runPrep: async (): Promise<unknown> => ({}),
    commitExactFiles: async (): Promise<string> => TEST_COMMIT,
    runBringUp: async (): Promise<unknown> => ({}),
    claimSetup: async (_siteUrl: string, _headers: Record<string, string>, opts: ClaimSetupOpts): Promise<ClaimSetupResult> => {
      await mkdir(path.dirname(opts.clientEnvPath), { recursive: true });
      await writeFile(opts.clientEnvPath, "EMDASH_TOKEN=" + TEST_TOKEN + "\n");
      return { token: TEST_TOKEN, adminId: TEST_ADMIN_ID };
    },
    runSiteImport: async (_input: RunSiteImportInput): Promise<ImportReceipt> =>
      ({ verification: "verified", receiptDigestValid: true, packageDigest: "pkg-route" }) as unknown as ImportReceipt,
    closeGate: async (_client: CfRestClient, record: GateRecord, recordPath: string) => {
      const closedAt = new Date().toISOString();
      record.closed_at = closedAt;
      record.proofs.close = { app_ids_absent: record.app_ids, token_absent: true, closed_at: closedAt };
      await mkdir(path.dirname(recordPath), { recursive: true });
      await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
      return { app_ids_absent: record.app_ids, token_absent: true, closed_at: closedAt };
    },
    createCfRestClient: (() => client) as unknown as LaunchDeps["createCfRestClient"],
    fetch: fetchImpl,
    sleep: async (): Promise<void> => {},
  };
};

// ---------- missing required input exits non-zero (all six, subprocess) ----------

test("route-cli preflight exits 2 on missing required input", async () => {
  const dir = track(mkdtempSync(path.join(os.tmpdir(), "route-cli-")));
  const run = await runCli(LAUNCH_CORE, ["--preflight", "--project", "/nope", "--evidence-dir", dir]);
  expect(run.exitCode).toBe(2);
  expect(run.out).toContain("USAGE");
  expect(existsSync(path.join(dir, "preflight.json"))).toBe(false);
});

test("route-cli launch exits 2 on missing required input", async () => {
  const dir = track(mkdtempSync(path.join(os.tmpdir(), "route-cli-")));
  const run = await runCli(LAUNCH_CORE, ["--launch", "--project", "/nope", "--registry", "/nope", "--deploy-config", "/nope", "--evidence-dir", dir]);
  expect(run.exitCode).toBe(2);
  expect(run.out).toContain("USAGE");
  expect(existsSync(path.join(dir, "launch.json"))).toBe(false);
});

test("route-cli recover-gate-close exits 2 on missing required input", async () => {
  const run = await runCli(LAUNCH_CORE, ["--recover-gate-close", "--deploy-config", "/nope"]);
  expect(run.exitCode).toBe(2);
  expect(run.out).toContain("USAGE");
});

test("route-cli recover-gate-close without --registry exits 2 naming the flag", async () => {
  const dir = track(mkdtempSync(path.join(os.tmpdir(), "route-cli-")));
  const run = await runCli(LAUNCH_CORE, ["--recover-gate-close", "--deploy-config", "/nope", "--evidence-dir", dir]);
  expect(run.exitCode).toBe(2);
  expect(run.out).toContain("USAGE");
  expect(run.out).toContain("--registry");
});

test("route-cli go-live exits 2 on missing required input", async () => {
  const dir = track(mkdtempSync(path.join(os.tmpdir(), "route-cli-")));
  const run = await runCli(GO_LIVE, ["--domain", "example.test", "--evidence-dir", dir]);
  expect(run.exitCode).toBe(2);
  expect(run.out).toContain("USAGE");
  expect(existsSync(path.join(dir, "go-live-checks.json"))).toBe(false);
});

test("route-cli client-acceptance exits 2 on missing required input", async () => {
  const run = await runCli(CLIENT, ["--site-url", "https://client.invalid", "--email", "a@b.invalid"]);
  expect(run.exitCode).toBe(2);
  expect(run.out).toContain("USAGE");
});

test("route-cli first-boot exits 2 on missing required input", async () => {
  const run = await runCli(FIRST_BOOT, ["--site-url", "https://first-boot.invalid"]);
  expect(run.exitCode).toBe(2);
  expect(run.out).toContain("USAGE");
});

// ---------- stubbed success writes evidence (all six) ----------

test("route-cli preflight writes preflight.json on success", async () => {
  const fix = await setupPreflightFixture();
  await launchCliMain(["--preflight", "--project", fix.projectRoot, "--registry", fix.registryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir, "--composition-maps", path.join(fix.projectRoot, "inputs", "composition-maps")]);
  const evidencePath = path.join(fix.evidenceDir, "preflight.json");
  expect(existsSync(evidencePath)).toBe(true);
  const evidence = JSON.parse(await readFile(evidencePath, "utf8")) as Record<string, unknown>;
  expect(evidence["runtime"]).toBe("static");
});

test("route-cli launch writes launch.json on stubbed success", async () => {
  const fix = await setupLaunchFixture();
  const client = stubLaunchClient(fix.workerName);
  const deps = stubLaunchDeps(fix, client, stubLaunchFetch(fix.baseUrl));
  await launchCliMain(
    ["--launch", "--project", fix.projectRoot, "--registry", fix.registryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir, "--conversion-receipt", fix.conversionReceiptPath, "--handoffs", fix.handoffDir],
    deps,
  );
  const launchPath = path.join(fix.evidenceDir, "launch.json");
  expect(existsSync(launchPath)).toBe(true);
  const launch = JSON.parse(await readFile(launchPath, "utf8")) as Record<string, unknown>;
  expect(launch["gateClose"]).toBeDefined();
});

test("route-cli launch fetch stub returns 404 for unstubbed paths", async () => {
  const impl = stubLaunchFetch("https://stubbed.invalid/");
  const res = await impl("https://stubbed.invalid/unstubbed-path");
  expect(res.status).toBe(404);
});

test("route-cli recover-gate-close closes an open gate with stubbed client", async () => {
  const fix = await setupLaunchFixture();
  const recordPath = path.join(path.dirname(fix.deployConfigPath), "access-gate.json");
  const record: GateRecord = {
    plan: { kind: "worker", workerTag: TEST_WORKER_TAG, adminEmail: ADMIN_EMAIL, baseUrl: fix.baseUrl } as unknown as GateRecord["plan"],
    app_ids: ["app-1"],
    token_id: "token-1",
    created_at: new Date().toISOString(),
    proofs: { prove: null, close: null },
    closed_at: null,
  };
  await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
  let deploymentsCalls = 0;
  const recoveryClient = {
    ...stubLaunchClient(fix.workerName),
    listDeployments: async () => {
      deploymentsCalls += 1;
      void deploymentsCalls;
      return [
        { id: "deploy-old", created_on: "2026-10-18T00:00:00.000Z", versions: [{ version_id: "v-old", percentage: 100 }] },
        { id: "deploy-placeholder", created_on: "2026-10-18T01:00:00.000Z", versions: [{ version_id: "v-placeholder", percentage: 100 }] },
      ];
    },
    listWorkerTriggers: async () => [],
    listWorkerBuilds: async () => [],
    deleteBuildTrigger: async () => {},
  } as unknown as CfRestClient;
  let closed = false;
  await launchCliMain(["--recover-gate-close", "--project", fix.projectRoot, "--registry", fix.registryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir], {
    closeGate: (async (_client: CfRestClient, rec: GateRecord, recPath: string) => {
      closed = true;
      rec.closed_at = new Date().toISOString();
      await writeFile(recPath, JSON.stringify(rec, null, 2) + "\n");
      return { app_ids_absent: rec.app_ids, token_absent: true, closed_at: rec.closed_at as string };
    }) as unknown as LaunchDeps["closeGate"],
    recoverClientFactory: async () => recoveryClient,
    deployPlaceholder: async () => ({ versionId: "v-placeholder" }),
    readGateCredentials: async () => ({ clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET }),
    // The placeholder is serving when recovery probes: every route carries the
    // marker header.
    fetch: (async () => new Response("placeholder", { status: 200, headers: { "x-launch-placeholder": "emdash-launch-placeholder" } })) as unknown as typeof globalThis.fetch,
    sleep: async () => {},
  });
  expect(closed).toBe(true);
});

test("route-cli recover-gate-close placeholder deploy reads the --registry registry", async () => {
  const fix = await setupLaunchFixture();
  // Only the flag's file can answer: the registry moves off the deploy config's
  // sibling names, and the sibling file is gone entirely.
  const customRegistryPath = path.join(fix.projectRoot, "registry-copy.json");
  await cp(fix.registryPath, customRegistryPath);
  await rm(fix.registryPath, { force: true });
  const recordPath = path.join(path.dirname(fix.deployConfigPath), "access-gate.json");
  const record: GateRecord = {
    plan: { kind: "worker", workerTag: TEST_WORKER_TAG, adminEmail: ADMIN_EMAIL, baseUrl: fix.baseUrl } as unknown as GateRecord["plan"],
    app_ids: ["app-1"],
    token_id: "token-1",
    created_at: new Date().toISOString(),
    proofs: { prove: null, close: null },
    closed_at: null,
  };
  await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
  await writeFile(
    path.join(path.dirname(fix.deployConfigPath), "access-gate.credentials.json"),
    JSON.stringify({ client_id: TEST_ACCESS_ID, client_secret: TEST_ACCESS_SECRET }) + "\n",
  );
  // The real defaultDeployPlaceholder runs: a fake project-local wrangler
  // captures the env the runner passes and prints a parseable Version ID.
  const wranglerBinDir = path.join(fix.projectRoot, "node_modules", ".bin");
  await mkdir(wranglerBinDir, { recursive: true });
  const fakeWrangler = path.join(wranglerBinDir, "wrangler");
  await writeFile(
    fakeWrangler,
    '#!/bin/sh\nprintf \'{"token":"%s","account":"%s"}\\n\' "$CLOUDFLARE_API_TOKEN" "$CLOUDFLARE_ACCOUNT_ID" > wrangler-env-capture.json\necho "Version ID: v-stub-placeholder"\n',
  );
  await chmod(fakeWrangler, 0o755);
  const recoveryClient = {
    ...stubLaunchClient(fix.workerName),
    listDeployments: async () => [
      { id: "deploy-old", created_on: "2026-10-18T00:00:00.000Z", versions: [{ version_id: "v-old", percentage: 100 }] },
      { id: "deploy-placeholder", created_on: "2026-10-18T01:00:00.000Z", versions: [{ version_id: "v-stub-placeholder", percentage: 100 }] },
    ],
    listWorkerTriggers: async () => [],
    listWorkerBuilds: async () => [],
    deleteBuildTrigger: async () => {},
  } as unknown as CfRestClient;
  let closed = false;
  await launchCliMain(["--recover-gate-close", "--project", fix.projectRoot, "--registry", customRegistryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir], {
    closeGate: (async (_client: CfRestClient, rec: GateRecord, recPath: string) => {
      closed = true;
      rec.closed_at = new Date().toISOString();
      await writeFile(recPath, JSON.stringify(rec, null, 2) + "\n");
      return { app_ids_absent: rec.app_ids, token_absent: true, closed_at: rec.closed_at as string };
    }) as unknown as LaunchDeps["closeGate"],
    recoverClientFactory: async () => recoveryClient,
    fetch: (async () => new Response("placeholder", { status: 200, headers: { "x-launch-placeholder": "emdash-launch-placeholder" } })) as unknown as typeof globalThis.fetch,
    sleep: async () => {},
  });
  expect(closed).toBe(true);
  const capture = JSON.parse(await readFile(path.join(fix.projectRoot, "wrangler-env-capture.json"), "utf8")) as { token: string; account: string };
  expect(capture).toEqual({ token: "route-cf-api-token", account: "route-cf-account-id" });
});

// ---------- go-live stubs ----------

const GO_DOMAIN = "go-live-route.invalid";
const GO_DOMAIN_IP = "203.0.113.30";
const GO_WORKERS_HOST = "route-worker.example.workers.dev";
const GO_WORKERS_IP = "203.0.113.31";
const GO_ADMIN_ID = "admin-route-go";
const GO_TOKEN = "tok-route-go-live";

type GoRoute = { status: number; headers?: Record<string, string>; body?: string };

const GO_HOME_ID = "home-id-1";
const GO_ENTRY_GET = JSON.stringify({ success: true, data: { item: { id: GO_HOME_ID, data: { blocks: [{ _key: "b1", body: "Original text" }] } }, _rev: "rev-1" } });

const goLiveRoutes = (workersStatus: number): Record<string, GoRoute> => ({
  ["https://" + GO_WORKERS_HOST + "/"]: { status: workersStatus },
  ["https://" + GO_DOMAIN + "/sitemap.xml"]: { status: 200, body: '<urlset><url><loc>https://' + GO_DOMAIN + "/page</loc></url></urlset>" },
  ["https://" + GO_DOMAIN + "/robots.txt"]: { status: 200, body: "User-agent: *\nAllow: /\nSitemap: https://" + GO_DOMAIN + "/sitemap.xml\n" },
  ["https://" + GO_DOMAIN + "/_emdash/api/manifest"]: { status: 200 },
  ["https://" + GO_DOMAIN + "/_emdash/admin"]: { status: 302, headers: { Location: "/_emdash/admin/login" } },
  ["https://" + GO_DOMAIN + "/_emdash/api/media?limit=5"]: {
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { items: [{ id: "m1", url: "/_emdash/api/media/file/key1" }] } }),
  },
  ["https://" + GO_DOMAIN + "/_emdash/api/media/file/key1"]: { status: 200, headers: { "Cache-Control": "public, max-age=3600" } },
  ["https://" + GO_DOMAIN + "/_emdash/api/admin/users?limit=100"]: {
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { items: [{ id: GO_ADMIN_ID, role: 50 }] } }),
  },
  ["https://" + GO_DOMAIN + "/_emdash/api/admin/users/" + GO_ADMIN_ID]: {
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { item: { id: GO_ADMIN_ID, oauthAccounts: [{ provider: "github" }] } } }),
  },
  ["https://" + GO_DOMAIN + "/_emdash/api/content/pages/" + GO_HOME_ID]: {
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: GO_ENTRY_GET,
  },
  ["https://" + GO_DOMAIN + "/_emdash/api/content/pages/" + GO_HOME_ID + "/compare"]: {
    status: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ success: true, data: { hasChanges: false } }),
  },
});

const goLiveFetch = (): typeof fetch => {
  const fn = (async (input: string | URL | Request): Promise<Response> => {
    const parsed = new URL(String(input));
    const name = parsed.searchParams.get("name");
    const ip = name === GO_DOMAIN ? GO_DOMAIN_IP : name === GO_WORKERS_HOST ? GO_WORKERS_IP : null;
    if (parsed.hostname !== "cloudflare-dns.com" || ip === null) return new Response("nope", { status: 404 });
    return new Response(JSON.stringify({ Status: 0, Answer: [{ type: 1, data: ip }] }), { status: 200, headers: { "Content-Type": "application/dns-json" } });
  }) as unknown as typeof fetch;
  return fn;
};

const goLiveSpawn = (routes: Record<string, GoRoute>, opts?: { crawlExit?: number; cacheSeq?: string[] }): SpawnImpl => {
  let cacheCalls = 0;
  return async (argv: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> => {
    if (argv[0] !== "curl") {
      return { stdout: "", stderr: "", exitCode: opts?.crawlExit ?? 0 };
    }
    const url = argv.find((a: string) => a.startsWith("https://")) ?? "";
    if (url === "https://" + GO_DOMAIN + "/" && opts?.cacheSeq !== undefined) {
      const cf: string = opts.cacheSeq[Math.min(cacheCalls, opts.cacheSeq.length - 1)] as string;
      cacheCalls += 1;
      const head: string = "HTTP/1.1 200 OK\r\nCache-Control: no-cache\r\nCf-Cache-Status: " + cf + "\r\n\r\n";
      return { stdout: head, stderr: "", exitCode: 0 };
    }
    const route = routes[url];
    if (route === undefined) return { stdout: "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n", stderr: "", exitCode: 0 };
    const oIdx = argv.indexOf("-o");
    const wantBody = oIdx >= 0 && argv[oIdx + 1] === "-";
    const reason = route.status === 200 ? "OK" : route.status === 302 ? "Found" : "Not Found";
    let head = "HTTP/1.1 " + String(route.status) + " " + reason + "\r\n";
    for (const [k, v] of Object.entries(route.headers ?? {})) head += k + ": " + v + "\r\n";
    head += "\r\n";
    return { stdout: wantBody ? head + (route.body ?? "") : head, stderr: "", exitCode: 0 };
  };
};

interface GoLiveFixture {
  dir: string;
  evidenceDir: string;
  evidencePath: string;
  configPath: string;
  clientEnvPath: string;
}

const setupGoLiveFixture = async (): Promise<GoLiveFixture> => {
  const dir = track(await mkdtemp(path.join(os.tmpdir(), "route-cli-golive-")));
  const evidenceDir = path.join(dir, "evidence");
  await mkdir(evidenceDir, { recursive: true });
  const evidencePath = path.join(dir, "go-live-evidence.json");
  await writeFile(
    evidencePath,
    JSON.stringify({
      custom_domain_results: [{ hostname: GO_DOMAIN, status: "declared_in_wrangler_config" }],
      emdash_site_url: "https://" + GO_DOMAIN,
    }) + "\n",
  );
  const configPath = path.join(dir, "deploy.yaml");
  await writeFile(
    configPath,
    dumpYaml({
      _schema_version: "4.0.0",
      account_label: "test",
      worker: { name: "route-worker", workers_dev_url: "https://" + GO_WORKERS_HOST, workers_dev_post_go_live: "disable_after_config_sync" },
    }),
  );
  const clientEnvPath = path.join(dir, "client.env");
  await writeFile(clientEnvPath, "EMDASH_TOKEN=" + GO_TOKEN + "\n");
  await writeFile(path.join(dir, "page-entry-map.json"), JSON.stringify([{ route: "/", data_file: "src/data/pages/home.json", collection: "pages", entry_id: GO_HOME_ID, blocks: [] }]));
  return { dir, evidenceDir, evidencePath, configPath, clientEnvPath };
};

const goLiveContentPass: GoLiveContentDeps = {
  applyContentFix: (async () => ({ status: "applied", owner: "emdash", collection: "pages", entryId: GO_HOME_ID, revAfterPublish: "rev-2", revAfterPut: "rev-2", updatedAtOrRevisionId: "rev-2", fieldPath: "blocks.b1.body", oldValue: "x", newValue: "y", dataPath: "src/data/pages/home.json", field: "body" })) as unknown as GoLiveContentDeps["applyContentFix"],
  publishRevision: (async () => ({ rev: "rev-3", updatedAt: "", revisionId: null, item: {} })) as unknown as GoLiveContentDeps["publishRevision"],
  proveServedPage: (async () => ({ ok: true, url: "", polls: [] })) as unknown as GoLiveContentDeps["proveServedPage"],
};

test("route-cli go-live writes go-live-checks.json on stubbed success", async () => {
  const fix = await setupGoLiveFixture();
  await goLiveCliMain(
    ["--domain", GO_DOMAIN, "--project", fix.dir, "--evidence-dir", fix.evidenceDir, "--deploy-config", fix.configPath, "--go-live-evidence", fix.evidencePath, "--admin-user-id", GO_ADMIN_ID, "--client-env", fix.clientEnvPath],
    { fetchImpl: goLiveFetch(), spawnImpl: goLiveSpawn(goLiveRoutes(404), { crawlExit: 0, cacheSeq: ["MISS", "HIT"] }), contentDeps: goLiveContentPass },
  );
  const outPath = path.join(fix.evidenceDir, "go-live-checks.json");
  expect(existsSync(outPath)).toBe(true);
  const evidence = JSON.parse(await readFile(outPath, "utf8")) as Record<string, unknown>;
  expect(evidence["ok"]).toBe(true);
});

// ---------- client-acceptance stubs (global fetch seam) ----------

const CLIENT_BASE = "https://client-route.invalid";
const CLIENT_EMAIL = "client@route-cli.invalid";
const CLIENT_TOKEN = "tok-route-client";

const stubClientInviteFetch = (mode: "ok" | "invite-failed" | "no-revision"): typeof globalThis.fetch => {
  const impl = async (input: unknown, init?: { method?: string }): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : "";
    const method = init?.method ?? "GET";
    if (url === CLIENT_BASE + "/_emdash/api/auth/invite" && method === "POST") {
      if (mode === "invite-failed") return new Response("boom", { status: 500 });
      return new Response(JSON.stringify({ success: true, data: { inviteUrl: CLIENT_BASE + "/invite?token=abc" } }), { status: 200 });
    }
    if (url.startsWith(CLIENT_BASE + "/_emdash/api/admin/users?search=")) {
      return new Response(JSON.stringify({ success: true, data: { items: [] } }), { status: 200 });
    }
    if (url === CLIENT_BASE + "/_emdash/api/admin/users/user-1") {
      return new Response(JSON.stringify({ success: true, data: { item: { role: 40, credentials: [{}, {}] } } }), { status: 200 });
    }
    if (url === CLIENT_BASE + "/_emdash/api/content/pages?limit=100") {
      return new Response(JSON.stringify({ success: true, data: { items: [{ id: "p1" }] } }), { status: 200 });
    }
    if (url === CLIENT_BASE + "/_emdash/api/content/pages/p1/revisions?limit=50") {
      const items = mode === "no-revision" ? [{ authorId: "other-user" }] : [{ authorId: "user-1" }];
      return new Response(JSON.stringify({ success: true, data: { items } }), { status: 200 });
    }
    if (url === CLIENT_BASE + "/") {
      return new Response("<html><body>marker-ACCEPT-1</body></html>", { status: 200 });
    }
    return new Response("not found", { status: 404 });
  };
  return impl as unknown as typeof globalThis.fetch;
};

test("route-cli client-acceptance writes client-acceptance.json on stubbed invite", async () => {
  const dir = track(await mkdtemp(path.join(os.tmpdir(), "route-cli-client-")));
  const evidenceDir = path.join(dir, "evidence");
  globalThis.fetch = stubClientInviteFetch("ok");
  process.env["EMDASH_TOKEN"] = CLIENT_TOKEN;
  await clientCliMain(["--site-url", CLIENT_BASE, "--email", CLIENT_EMAIL, "--evidence-dir", evidenceDir]);
  const outPath = path.join(evidenceDir, "client-acceptance.json");
  expect(existsSync(outPath)).toBe(true);
  const evidence = JSON.parse(await readFile(outPath, "utf8")) as Record<string, unknown>;
  expect((evidence["invite"] as Record<string, unknown>)["hasInviteUrl"]).toBe(true);
});

// ---------- first-boot stub server (subprocess: no injection seam in cliMain) ----------

const FIRST_BOOT_HOME_BODY: string =
  '<html><head><title>t</title></head><body><h1>Home</h1><p>Hero body first paragraph</p><p>Second</p><p>čćž</p><p>Col1 Col2</p><p>Nested 1a</p><a href="/about">about</a></body></html>';

const writeFirstBootProject = async (root: string): Promise<void> => {
  await mkdir(path.join(root, "src", "emdash"), { recursive: true });
  await mkdir(path.join(root, ".emdash"), { recursive: true });
  await mkdir(path.join(root, "dist-static"), { recursive: true });
  await writeFile(path.join(root, "src", "emdash", "entry-ids.json"), JSON.stringify({ home: "home-id-1", site: "site-id-1" }));
  await writeFile(
    path.join(root, ".emdash", "import-receipt.json"),
    JSON.stringify({ state: "complete", verification: "verified", receiptDigestValid: true, receipt: { verification: "verified" } }),
  );
  await writeFile(
    path.join(root, "page-entry-map.json"),
    JSON.stringify([{ route: "/", data_file: "src/data/pages/home.json", collection: "pages", entry_id: "home-id-1", blocks: [] }]),
  );
  await writeFile(path.join(root, ".page-map.json"), JSON.stringify([]));
  await mkdir(path.join(root, "seed"), { recursive: true });
  await writeFile(path.join(root, "seed", "seed.json"), JSON.stringify({ collections: [{ slug: "pages" }, { slug: "site" }] }));
  await writeFile(path.join(root, "dist-static", "index.html"), FIRST_BOOT_HOME_BODY);
  await writeFile(path.join(root, "src", "emdash", "redirect-sources.json"), JSON.stringify({ version: 1, sources: [] }));
};

interface FirstBootServer {
  base: string;
  stop: () => void;
}

const startFirstBootServer = async (): Promise<FirstBootServer> => {
  const port = await freePort();
  const state = { marker: "", published: false, rev: 1, homeCalls: 0 };
  let tempSlug = "";
  let tempMarker = "";
  let tempPublished = false;
  let tempDeleted = false;
  let storedData: Record<string, unknown> = { blocks: [{ _key: "b1", heading: "Intro heading", body: "Hero body first paragraph" }] };
  const jsonRes = (obj: unknown, status: number): Response =>
    new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
  const server = Bun.serve({
    port,
    hostname: "127.0.0.1",
    fetch: async (req: Request): Promise<Response> => {
      const url = new URL(req.url);
      const pathname = url.pathname;
      const method = req.method.toUpperCase();
      const base = "http://127.0.0.1:" + String(port);
      if (pathname === "/" && method === "GET") {
        state.homeCalls += 1;
        const cf = state.homeCalls === 1 ? "MISS" : "HIT";
        let body = FIRST_BOOT_HOME_BODY;
        if (state.published && state.marker !== "") body = FIRST_BOOT_HOME_BODY + "<p>" + state.marker + "</p>";
        return new Response(body, { status: 200, headers: { "Content-Type": "text/html", "cache-control": "no-cache", "cf-cache-status": cf } });
      }
      if (pathname === "/images/brand/logo.svg" && method === "GET") {
        return new Response("svg", { status: 200, headers: { "cache-control": "public, max-age=3600" } });
      }
      if (pathname === "/_emdash/api/manifest") {
        return jsonRes({ success: true, data: { collections: { pages: {}, site: {} } } }, 200);
      }
      if (pathname === "/_emdash/api/settings") {
        return jsonRes({ success: true, data: { title: "T", tagline: "", url: "" } }, 200);
      }
      if (pathname === "/sitemap.xml") {
        return new Response("<urlset><url><loc>" + base + "/</loc></url></urlset>", { status: 200, headers: { "Content-Type": "application/xml" } });
      }
      if (pathname === "/robots.txt") {
        return new Response("User-agent: *\nAllow: /\n", { status: 200, headers: { "Content-Type": "text/plain" } });
      }
      if (pathname === "/404") {
        return new Response("<html><body>missing</body></html>", { status: 404, headers: { "Content-Type": "text/html" } });
      }
      if (pathname.startsWith("/_emdash/api/content/") && pathname.endsWith("/compare")) {
        return jsonRes({ success: true, data: { hasChanges: false } }, 200);
      }
      if (pathname.startsWith("/_emdash/api/content/") && pathname.endsWith("/publish") && method === "POST") {
        state.rev += 1;
        if (pathname.includes("home-id-1")) state.published = true;
        if (pathname.includes("temp-1")) tempPublished = true;
        return jsonRes({ success: true, data: { item: { updatedAt: "2026-10-01T00:00:00Z", liveRevisionId: "live-1" }, _rev: "rev-" + String(state.rev) } }, 200);
      }
      if (pathname === "/_emdash/api/content/pages" && method === "POST") {
        let parsed: unknown = {};
        try {
          parsed = JSON.parse(await req.text()) as unknown;
        } catch {
          parsed = {};
        }
        if (typeof parsed === "object" && parsed !== null) {
          const rec = parsed as Record<string, unknown>;
          if (typeof rec["slug"] === "string") tempSlug = rec["slug"] as string;
          const d: unknown = rec["data"];
          if (typeof d === "object" && d !== null && Array.isArray((d as Record<string, unknown>)["blocks"])) {
            for (const b of (d as Record<string, unknown>)["blocks"] as unknown[]) {
              if (typeof b === "object" && b !== null) {
                for (const v of Object.values(b as Record<string, unknown>)) {
                  if (typeof v === "string" && v.startsWith("FIRSTBOOT-DRAFT-")) tempMarker = v;
                }
              }
            }
          }
        }
        tempPublished = false;
        tempDeleted = false;
        return jsonRes({ success: true, data: { item: { id: "temp-1" }, _rev: "rev-temp" } }, 201);
      }
      if (pathname.startsWith("/_emdash/api/content/") && method === "DELETE") {
        if (pathname.includes("temp-1")) tempDeleted = true;
        return jsonRes({ success: true, data: {} }, 200);
      }
      if (pathname.startsWith("/_emdash/api/content/") && method === "GET") {
        if (pathname.includes("home-id-1")) {
          return jsonRes({ success: true, data: { item: { id: "home-id-1", data: storedData }, _rev: "rev-" + String(state.rev) } }, 200);
        }
        if (pathname.includes("site-id-1")) {
          return jsonRes({ success: true, data: { item: { id: "site-id-1", data: { blocks: [] } }, _rev: "rev-1" } }, 200);
        }
        return new Response("nf", { status: 404 });
      }
      if (pathname.startsWith("/_emdash/api/content/") && method === "PUT") {
        let parsed: unknown = {};
        try {
          parsed = JSON.parse(await req.text()) as unknown;
        } catch {
          parsed = {};
        }
        if (typeof parsed === "object" && parsed !== null && "data" in (parsed as Record<string, unknown>)) {
          const d: unknown = (parsed as Record<string, unknown>)["data"];
          if (typeof d === "object" && d !== null) {
            storedData = d as Record<string, unknown>;
            let found = "";
            const blocks: unknown = storedData["blocks"];
            if (Array.isArray(blocks)) {
              for (const b of blocks) {
                if (typeof b === "object" && b !== null) {
                  for (const v of Object.values(b as Record<string, unknown>)) {
                    if (typeof v === "string" && v.startsWith("FIRSTBOOT-") && !v.startsWith("FIRSTBOOT-DRAFT-")) found = v;
                  }
                }
              }
            }
            state.marker = found;
          }
        }
        state.rev += 1;
        return jsonRes({ success: true, data: { item: { id: "home-id-1", updatedAt: "2026-10-01T00:00:00Z" }, _rev: "rev-" + String(state.rev) } }, 200);
      }
      if (!pathname.startsWith("/_emdash/") && !pathname.startsWith("/images/") && method === "GET") {
        const slug = pathname.replace(/^\//, "");
        if (slug === tempSlug && tempSlug !== "") {
          if (tempDeleted) return new Response("gone", { status: 404 });
          if (!tempPublished) return new Response("not found", { status: 404 });
          return new Response("<html><body><p>" + tempMarker + "</p></body></html>", { status: 200, headers: { "Content-Type": "text/html" } });
        }
        return new Response("nf", { status: 404 });
      }
      return new Response("not found", { status: 404 });
    },
  });
  return { base: "http://127.0.0.1:" + String(server.port), stop: () => server.stop(true) };
};

test("route-cli first-boot writes evidence and fails closed on bad credentials", async () => {
  const dir = track(await mkdtemp(path.join(os.tmpdir(), "route-cli-firstboot-")));
  const projectRoot = path.join(dir, "project");
  const evidenceDir = path.join(dir, "evidence");
  await mkdir(projectRoot, { recursive: true });
  await mkdir(evidenceDir, { recursive: true });
  await writeFirstBootProject(projectRoot);
  await writeFile(path.join(evidenceDir, "tail.log"), '{"event":"scheduled","cron":"* * * * *"}\n"');
  const badEnv = path.join(dir, "bad.env");
  await writeFile(badEnv, "EMDASH_ADMIN_PASSKEY=not-json\n");
  const server = await startFirstBootServer();
  try {
    const run = await runCli(
      FIRST_BOOT,
      ["--site-url", server.base, "--project", projectRoot, "--evidence-dir", evidenceDir, "--client-env", badEnv],
      { EMDASH_TOKEN: "test-token-route-cli" },
    );
    expect(run.exitCode).toBe(1);
    const outPath = path.join(evidenceDir, "first-boot.json");
    expect(existsSync(outPath)).toBe(true);
    const evidence = JSON.parse(await readFile(outPath, "utf8")) as Record<string, unknown>;
    expect(evidence["ok"]).toBe(false);
    expect(JSON.stringify(evidence["findings"])).toContain("FIRST_BOOT_SIGNED_IN_LEAK");
  } finally {
    server.stop();
  }
}, 120000);

// ---------- mid-run failure propagates as non-zero (all six) ----------

test("route-cli preflight propagates a mid-run failure", async () => {
  const fix = await setupPreflightFixture();
  const registry = JSON.parse(await readFile(fix.registryPath, "utf8")) as {
    accounts: Array<{ emdash?: Record<string, string> }>;
  };
  if (registry.accounts[0]?.emdash !== undefined) delete registry.accounts[0].emdash["admin_email_env"];
  await writeFile(fix.registryPath, JSON.stringify(registry, null, 2) + "\n");
  const err = await captureCode(() =>
    launchCliMain(["--preflight", "--project", fix.projectRoot, "--registry", fix.registryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir, "--composition-maps", path.join(fix.projectRoot, "inputs", "composition-maps")]),
  );
  expect(err.code).toBe("LAUNCH_PREFLIGHT_FAILED");
  const run = await runCli(LAUNCH_CORE, ["--preflight", "--project", fix.projectRoot, "--registry", fix.registryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir, "--composition-maps", path.join(fix.projectRoot, "inputs", "composition-maps")]);
  expect(run.exitCode).toBe(1);
  expect(run.out).toContain("LAUNCH_PREFLIGHT_FAILED");
});

test("route-cli launch propagates a mid-run failure", async () => {
  const fix = await setupLaunchFixture();
  const client = stubLaunchClient(fix.workerName);
  const deps = stubLaunchDeps(fix, client, stubLaunchFetch(fix.baseUrl), { failPreflight: true });
  const thrown: unknown = await launchCliMain(
      ["--launch", "--project", fix.projectRoot, "--registry", fix.registryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir, "--conversion-receipt", fix.conversionReceiptPath, "--handoffs", fix.handoffDir],
      deps,
    ).then(
      () => {
        throw new Error("expected launch to fail, it succeeded");
      },
      (error: unknown) => error,
    );
  expect(thrown).toBeInstanceOf(Error);
  expect((thrown as Error).message).toBe("PREFLIGHT_FAIL");
});

test("route-cli recover-gate-close refuses an unsafe close", async () => {
  const fix = await setupLaunchFixture();
  const recordPath = path.join(path.dirname(fix.deployConfigPath), "access-gate.json");
  const record: GateRecord = {
    plan: { kind: "worker", workerTag: TEST_WORKER_TAG, adminEmail: ADMIN_EMAIL, baseUrl: fix.baseUrl } as unknown as GateRecord["plan"],
    app_ids: ["app-1"],
    token_id: "token-1",
    created_at: new Date().toISOString(),
    proofs: { prove: null, close: null },
    closed_at: null,
  };
  await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
  await writeFile(path.join(fix.evidenceDir, "launch.json"), JSON.stringify({ version: 1, bringup: { startedAt: new Date().toISOString() } }) + "\n");
  const err = await captureCode(() =>
    launchCliMain(["--recover-gate-close", "--registry", fix.registryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir]),
  );
  expect(err.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  const run = await runCli(LAUNCH_CORE, ["--recover-gate-close", "--registry", fix.registryPath, "--deploy-config", fix.deployConfigPath, "--evidence-dir", fix.evidenceDir]);
  expect(run.exitCode).toBe(1);
  expect(run.out).toContain("LAUNCH_RECOVERY_UNSAFE");
});

test("route-cli go-live propagates a mid-run finding and still writes evidence", async () => {
  const fix = await setupGoLiveFixture();
  const err = await captureCode(() =>
    goLiveCliMain(
      ["--domain", GO_DOMAIN, "--project", fix.dir, "--evidence-dir", fix.evidenceDir, "--deploy-config", fix.configPath, "--go-live-evidence", fix.evidencePath, "--admin-user-id", GO_ADMIN_ID, "--client-env", fix.clientEnvPath],
      { fetchImpl: goLiveFetch(), spawnImpl: goLiveSpawn(goLiveRoutes(200)) },
    ),
  );
  expect(err.code).toBe("GO_LIVE_WORKERS_DEV");
  const outPath = path.join(fix.evidenceDir, "go-live-checks.json");
  expect(existsSync(outPath)).toBe(true);
  const evidence = JSON.parse(await readFile(outPath, "utf8")) as Record<string, unknown>;
  expect(evidence["ok"]).toBe(false);
});

test("route-cli client-acceptance propagates an invite failure", async () => {
  const dir = track(await mkdtemp(path.join(os.tmpdir(), "route-cli-client-")));
  const evidenceDir = path.join(dir, "evidence");
  globalThis.fetch = stubClientInviteFetch("invite-failed");
  process.env["EMDASH_TOKEN"] = CLIENT_TOKEN;
  const err = await captureCode(() => clientCliMain(["--site-url", CLIENT_BASE, "--email", CLIENT_EMAIL, "--evidence-dir", evidenceDir]));
  expect(err.code).toBe("CLIENT_INVITE_FAILED");
});

test("route-cli client-acceptance propagates a verify finding", async () => {
  const dir = track(await mkdtemp(path.join(os.tmpdir(), "route-cli-client-")));
  const evidenceDir = path.join(dir, "evidence");
  globalThis.fetch = stubClientInviteFetch("no-revision");
  process.env["EMDASH_TOKEN"] = CLIENT_TOKEN;
  const err = await captureCode(() =>
    clientCliMain(["--site-url", CLIENT_BASE, "--email", CLIENT_EMAIL, "--evidence-dir", evidenceDir, "--user-id", "user-1", "--expected-text", "marker-ACCEPT-1", "--page-url", CLIENT_BASE + "/"]),
  );
  expect(err.code).toBe("NO_REVISION_BY_USER");
  const outPath = path.join(evidenceDir, "client-acceptance.json");
  expect(existsSync(outPath)).toBe(true);
});

test("route-cli first-boot propagates a mid-run failure", async () => {
  const dir = track(await mkdtemp(path.join(os.tmpdir(), "route-cli-firstboot-")));
  const projectRoot = path.join(dir, "project");
  const evidenceDir = path.join(dir, "evidence");
  await mkdir(projectRoot, { recursive: true });
  await mkdir(evidenceDir, { recursive: true });
  const badEnv = path.join(dir, "bad.env");
  await writeFile(badEnv, "EMDASH_ADMIN_PASSKEY=not-json\n");
  const run = await runCli(
    FIRST_BOOT,
    ["--site-url", "http://127.0.0.1:9", "--project", projectRoot, "--evidence-dir", evidenceDir, "--client-env", badEnv],
    { EMDASH_TOKEN: "test-token-route-cli" },
  );
  expect(run.exitCode).toBe(1);
  const outPath = path.join(evidenceDir, "first-boot.json");
  expect(existsSync(outPath)).toBe(true);
  const evidence = JSON.parse(await readFile(outPath, "utf8")) as Record<string, unknown>;
  expect(evidence["ok"]).toBe(false);
}, 120000);

// ---------- parse paths reject unknown flags (all new CLIs) ----------

test("route-cli new parsers reject unknown flags", () => {
  expect(captureCodeSync(() => parseLaunchArgs(["--preflight", "--bogus", "x"]))).toBe("USAGE");
  expect(captureCodeSync(() => parseGoLiveArgs(["--domain", "x", "--bogus", "y"]))).toBe("USAGE");
  expect(captureCodeSync(() => parseClientArgs(["--site-url", "x", "--bogus", "y"]))).toBe("USAGE");
  expect(captureCodeSync(() => parseLaunchArgs(["--preflight", "--launch", "--project", "x"]))).toBe("USAGE");
  expect(captureCodeSync(() => parseClientArgs(["--site-url", "x", "--email", "y", "--evidence-dir", "z", "--user-id", "u"]))).toBe("USAGE");
});

const captureCodeSync = (fn: () => unknown): string => {
  try {
    fn();
  } catch (error: unknown) {
    const code = (error as { code?: unknown })?.code;
    if (typeof code === "string") return code;
    throw error;
  }
  throw new Error("expected coded error, call succeeded");
};

