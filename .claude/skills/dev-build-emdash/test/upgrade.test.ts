import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import {
  applyDecision,
  assertAwaiting,
  assertCanaryRecord,
  assertExactPair,
  dueScheduled,
  freezePlan,
} from "../scripts/libraries/upgrade-plan";
import type { ScheduledItem, UpgradeRecord } from "../scripts/libraries/upgrade-plan";
import { cliMain } from "../scripts/run-upgrade";
import type { UpgradeDeps, UpgradeRunnerResult, UpgradeSpawnInput } from "../scripts/run-upgrade";
import { closeGate, pathFreezePlan } from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type { AccessCredentials, GatePlan, GateProof, GateRecord } from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type { AccessAppInput, CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import type { HttpLivenessCheck, ProjectDeployConfig, SitemapVerification } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { replayRecording } from "../../_shared/scripts/recording-replay";
import type { ReplayResult } from "../../_shared/scripts/recording-replay";

const HERE = import.meta.dir;
const FIXTURES = path.join(HERE, "fixtures", "upgrade");

const ADMIN_EMAIL = "admin@fixture-upgrade.test";
const TARGET = "1.0.2";
const PRE_BUMP_HEAD = "sha-pre-1";
const BUMP_COMMIT = "sha-bump-2";
const TEST_ACCESS_ID = "TEST-UPGRADE-ACCESS-ID-1a2b";
const TEST_ACCESS_SECRET = "TEST-UPGRADE-ACCESS-SECRET-3c4d";

const CF_ACCOUNT_ENV = "TEST_UPGRADE_CF_ACCOUNT_ID";
const CF_TOKEN_ENV = "TEST_UPGRADE_CF_API_TOKEN";
const GITHUB_TOKEN_ENV = "TEST_UPGRADE_GITHUB_REPO_TOKEN";
const SENDER_ENV = "TEST_UPGRADE_SENDER_DOMAIN";
const ADMIN_ENV = "TEST_UPGRADE_ADMIN_EMAIL";
const FOOTER_ENV = "TEST_UPGRADE_FOOTER_LABEL";
const BUCKET_ENV = "TEST_UPGRADE_BACKUP_BUCKET";
const EMDASH_TOKEN_ENV = "EMDASH_TOKEN";

const EMDASH_PIN = path.resolve(HERE, "..", "..", "dev-cf-workers-deploy", "data", "wrangler-emdash-version.txt");
// Recorded under p3-d1-time-travel-info on the EmDash pin (wrangler 4.143.1).
const RECORDED_BOOKMARK = "00000000-0000000c-00005106-b147a60fb1808596d3f1658db38619a0";

const originalEnv: Record<string, string | undefined> = { ...process.env };
const scratchRoots: string[] = [];

afterEach(async () => {
  process.env = { ...originalEnv };
  while (scratchRoots.length > 0) {
    detachRm(scratchRoots.pop() as string);
  }
});

const track = (root: string): string => {
  scratchRoots.push(root);
  return root;
};

// Accepts any coded failure: the library may throw CodedError or DeployHalt (access-gate).
const captureCode = async (fn: () => Promise<unknown> | unknown): Promise<{ code: string; message: string }> => {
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

const loadFixtureYaml = async (name: string): Promise<unknown> =>
  loadYaml(await readFile(path.join(FIXTURES, name), "utf8"));

const loadFixtureJson = async <T>(name: string): Promise<T> =>
  JSON.parse(await readFile(path.join(FIXTURES, name), "utf8")) as T;

const deployConfig = async (name = "deploy.yaml"): Promise<ProjectDeployConfig> =>
  (await loadFixtureYaml(name)) as ProjectDeployConfig;

// Fixture scheduled lists carry minute offsets ("+30", "-10") so they never go stale.
const scheduledItems = async (name: string, now: Date): Promise<ScheduledItem[]> => {
  const raw = await loadFixtureJson<Array<{ status: string; scheduledAt: string | null }>>(name);
  return raw.map((item) => ({
    status: item.status,
    scheduledAt: item.scheduledAt === null ? null : new Date(now.getTime() + Number(item.scheduledAt) * 60_000).toISOString(),
  }));
};

// ---------- run harness (cliMain + injected deps, mirroring launch-sequence) ----------

interface UpgradeFixture {
  projectRoot: string;
  deployConfigPath: string;
  registryPath: string;
  gateRecordPath: string;
  workspaceDir: string;
  recordDir: string;
  workspace: string;
  host: string;
}

const setupUpgradeFixture = async (): Promise<UpgradeFixture> => {
  const projectRoot = track(await mkdtemp(path.join(os.tmpdir(), "upgrade-project-")));
  const inputsDir = path.join(projectRoot, "inputs");
  await mkdir(inputsDir, { recursive: true });
  for (const name of ["deploy.yaml", "deploy-keep-enabled.yaml", "deploy-registry.json", "package-pinned.json"]) {
    await cp(path.join(FIXTURES, name), path.join(inputsDir, name));
  }
  const deployConfigPath = path.join(inputsDir, "deploy.yaml");
  const registryPath = path.join(inputsDir, "deploy-registry.json");
  await cp(path.join(FIXTURES, "package-pinned.json"), path.join(projectRoot, "package.json"));
  const workspace = "ws-upgrade";
  const workspaceDir = path.join(projectRoot, ".spec", "workspaces", workspace);
  const recordDir = path.join(workspaceDir, "infrastructure");
  await mkdir(recordDir, { recursive: true });
  process.env[CF_ACCOUNT_ENV] = "upgrade-cf-account-id";
  process.env[CF_TOKEN_ENV] = "upgrade-cf-api-token";
  process.env[GITHUB_TOKEN_ENV] = "upgrade-github-token";
  process.env[SENDER_ENV] = "mail.fixture-upgrade.test";
  process.env[ADMIN_ENV] = ADMIN_EMAIL;
  process.env[FOOTER_ENV] = "Upgrade Footer";
  process.env[BUCKET_ENV] = "upgrade-backup-bucket";
  process.env[EMDASH_TOKEN_ENV] = "emdash-token-upgrade-1";
  return {
    projectRoot,
    deployConfigPath,
    registryPath,
    gateRecordPath: path.join(inputsDir, "access-gate.json"),
    workspaceDir,
    recordDir,
    workspace,
    host: "www.fixture-upgrade.test",
  };
};

interface RunCalls {
  order: string[];
  commitInputs: Array<{ files: string[] }>;
  pushes: number;
  verifies: number;
  triggerBuilds: number;
  buildPins: Array<string | undefined>;
  gitCalls: string[][];
  fetchCalls: Array<{ url: string; method: string; hasAccess: boolean; hasAuth: boolean }>;
  appInputs: AccessAppInput[];
  createdApps: Array<{ id: string; input: AccessAppInput }>;
  appDeletes: string[];
  tokenDeletes: string[];
  spawnCalls: string[][];
  runnerTextCalls: string[][];
  exportCalls: string[][];
  uploads: Array<{ key: string; body: string }>;
  head: string;
}

const newRunCalls = (): RunCalls => ({
  order: [],
  commitInputs: [],
  pushes: 0,
  verifies: 0,
  triggerBuilds: 0,
  buildPins: [],
  gitCalls: [],
  fetchCalls: [],
  appInputs: [],
  createdApps: [],
  appDeletes: [],
  tokenDeletes: [],
  spawnCalls: [],
  runnerTextCalls: [],
  exportCalls: [],
  uploads: [],
  head: PRE_BUMP_HEAD,
});

const unexpectedCall = (name: string): (() => Promise<never>) => async () => {
  throw new Error(`unexpected ${name}`);
};

// Fake CfRestClient: Access CRUD behaves like the real API, everything else throws.
const gateClient = (calls: RunCalls, overrides: Partial<CfRestClient> = {}): CfRestClient => {
  const stub = {
    connectRepository: unexpectedCall("connectRepository"),
    listBuildTokens: unexpectedCall("listBuildTokens"),
    listWorkerScripts: async () => [{ id: "fixture-upgrade-site", tag: "tag-fixture" }],
    listDeployments: async () => [{ id: "deploy-1", created_on: "2026-09-30T00:00:00.000Z" }],
    listWorkerDomains: unexpectedCall("listWorkerDomains"),
    createBuildTrigger: unexpectedCall("createBuildTrigger"),
    setTriggerBuildVariables: async () => ({}),
    setTriggerBuildVariableEntries: unexpectedCall("setTriggerBuildVariableEntries"),
    setTriggerBuildEnvironment: unexpectedCall("setTriggerBuildEnvironment"),
    deleteBuildTrigger: unexpectedCall("deleteBuildTrigger"),
    listD1Databases: async () => [{ uuid: "d1-fixture-id", name: "fixture-upgrade-d1" }],
    listR2Buckets: unexpectedCall("listR2Buckets"),
    listKvNamespaces: unexpectedCall("listKvNamespaces"),
    listAccessApps: async () => [] as Array<{ id: string }>,
    listAccessServiceTokens: async () => [] as Array<{ id: string }>,
    createAccessServiceToken: async () => ({ id: "token-1", client_id: TEST_ACCESS_ID, client_secret: TEST_ACCESS_SECRET }),
    deleteAccessServiceToken: async (id: string) => {
      calls.tokenDeletes.push(id);
    },
    createAccessApp: async (input: AccessAppInput) => {
      calls.appInputs.push(input);
      const created = { id: `app-${calls.appInputs.length}`, input };
      calls.createdApps.push(created);
      return { id: created.id };
    },
    getAccessApp: async (id: string) => {
      const created = calls.createdApps.find((entry) => entry.id === id);
      if (created === undefined) throw new Error(`unexpected getAccessApp ${id}`);
      return { id, destinations: created.input.destinations, policies: created.input.policies };
    },
    deleteAccessApp: async (id: string) => {
      calls.appDeletes.push(id);
    },
    workerSettings: unexpectedCall("workerSettings"),
    zoneByName: unexpectedCall("zoneByName"),
    listEmailSendingSubdomains: unexpectedCall("listEmailSendingSubdomains"),
    accountSubscriptions: unexpectedCall("accountSubscriptions"),
    triggerBuild: async (_triggerUuid: string, _branch: string, commitHash?: string) => {
      calls.triggerBuilds += 1;
      calls.buildPins.push(commitHash);
      return "build-uuid-1";
    },
    buildStatus: async () => "success" as const,
    buildCommit: async () => calls.head,
    dnsRecords: unexpectedCall("dnsRecords"),
    deleteDnsRecord: unexpectedCall("deleteDnsRecord"),
    createDnsRecord: unexpectedCall("createDnsRecord"),
    listCertificatePacks: unexpectedCall("listCertificatePacks"),
    attachCustomDomain: unexpectedCall("attachCustomDomain"),
    createCanonicalRedirect: unexpectedCall("createCanonicalRedirect"),
  };
  return { ...stub, ...overrides } as unknown as CfRestClient;
};

const urlOf = (input: unknown): string => {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  if (typeof input === "object" && input !== null && "url" in input && typeof (input as { url: unknown }).url === "string") {
    return (input as { url: string }).url;
  }
  return "";
};

interface FetchOverrides {
  manifest?: Record<string, unknown>;
  contentByStatus?: Record<string, Array<{ status: string; scheduledAt: string | null }>>;
  adminLoginStatus?: number;
}

// Fetch table for the site API plus the unfreeze login checks.
const siteFetch = (fixture: UpgradeFixture, calls: RunCalls, overrides: FetchOverrides = {}): typeof globalThis.fetch => {
  const base = `https://${fixture.host}`;
  const impl = async (input: unknown, init?: { method?: string; headers?: unknown }): Promise<Response> => {
    const url = urlOf(input);
    const method = init?.method ?? "GET";
    const headers = Object.fromEntries(new Headers((init?.headers ?? {}) as HeadersInit).entries());
    const hasAccess = typeof headers["CF-Access-Client-Id"] === "string" && headers["CF-Access-Client-Id"] !== "";
    const authVal = headers["Authorization"];
    const hasAuth = typeof authVal === "string" && authVal.startsWith("Bearer ");
    calls.fetchCalls.push({ url, method, hasAccess, hasAuth });
    const pathname = new URL(url).pathname;
    const statusParam = new URL(url).searchParams.get("status");
    if (pathname === "/_emdash/api/manifest" && method === "GET") {
      return new Response(JSON.stringify({ success: true, data: overrides.manifest ?? { collections: { pages: {}, site: {} } } }), { status: 200 });
    }
    if (pathname.startsWith("/_emdash/api/content/") && method === "GET") {
      const items = overrides.contentByStatus?.[statusParam ?? ""] ?? [];
      return new Response(JSON.stringify({ success: true, data: { items } }), { status: 200 });
    }
    if (pathname === "/_emdash/admin" && method === "GET") {
      return new Response("", { status: 302, headers: { Location: base + "/_emdash/admin/login" } });
    }
    if (pathname === "/_emdash/admin/login" && method === "GET") {
      return new Response("login", { status: overrides.adminLoginStatus ?? 200 });
    }
    if (pathname === "/" && method === "GET") {
      return new Response("ok", { status: 200 });
    }
    return new Response("not found", { status: 404 });
  };
  return impl as unknown as typeof globalThis.fetch;
};

interface RunHarnessOptions {
  decisions?: Record<string, "go" | "no-go">;
  commitSha?: string;
  canaryRecord?: unknown;
  backupDeployedCommit?: string;
  fetchOverrides?: FetchOverrides;
  deployConfigPath?: string;
  // Fault/synthetic variations applied in the injected runner, never by
  // editing recordings. runnerTextArgv rewrites the argv the runner sends
  // (e.g. to an unrecorded argv); runnerTextInject mutates the settled result
  // (e.g. a JSON escape); exportCase selects the recorded export scenario.
  runnerTextArgv?: (args: string[]) => string[];
  runnerTextInject?: (recorded: ReplayResult) => ReplayResult;
  exportCase?: string;
}

interface RunHarness {
  fixture: UpgradeFixture;
  calls: RunCalls;
  deps: UpgradeDeps;
  runArgv: () => string[];
  recordTexts: () => Promise<string[]>;
  latestRecord: () => Promise<Record<string, unknown>>;
}

const listRecordFiles = async (recordDir: string): Promise<string[]> => {
  if (!existsSync(recordDir)) return [];
  return (await readdir(recordDir)).filter((name) => name.startsWith("upgrade-") && name.endsWith(".json")).sort();
};

const newRunHarness = async (opts: RunHarnessOptions = {}): Promise<RunHarness> => {
  const fixture = await setupUpgradeFixture();
  const calls = newRunCalls();
  const decisions = opts.decisions ?? {};
  let clock = Date.parse("2026-09-30T00:00:00.000Z");

  const openGate = async (_client: CfRestClient, plan: GatePlan, recordPath: string): Promise<{ record: GateRecord; credentials: AccessCredentials }> => {
    calls.order.push("openGate");
    const record: GateRecord = {
      plan,
      app_ids: ["app-1", "app-2", "app-3"],
      token_id: "token-1",
      created_at: new Date(clock).toISOString(),
      proofs: { prove: null, close: null },
      closed_at: null,
    };
    await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
    return { record, credentials: { clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET } };
  };
  const proveGate = async (record: GateRecord, _credentials: AccessCredentials, recordPath: string): Promise<GateProof> => {
    expect(JSON.parse(await readFile(recordPath, "utf8")) as GateRecord).toEqual(record);
    calls.order.push("proveGate");
    const proof: GateProof = { checks: [], proved_at: new Date(clock).toISOString() };
    record.proofs.prove = proof;
    return proof;
  };
  const closeGateFake = async (_client: CfRestClient, record: GateRecord, recordPath: string) => {
    calls.order.push("closeGate");
    const closedAt = new Date(clock).toISOString();
    record.closed_at = closedAt;
    record.proofs.close = { app_ids_absent: record.app_ids, token_absent: true, closed_at: closedAt };
    await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
    return record.proofs.close;
  };
  const commitExactFiles = async (input: { project_root: string; files: string[]; message: string; dry_run: boolean }): Promise<string> => {
    calls.order.push("commitExactFiles");
    calls.commitInputs.push({ files: input.files });
    if (opts.commitSha !== undefined && opts.commitSha !== calls.head) {
      calls.head = opts.commitSha;
    }
    return calls.head;
  };
  const git = async (args: string[], _cwd?: string): Promise<{ exit_code: number; stdout: string; stderr: string }> => {
    calls.gitCalls.push(args);
    if (args[0] === "rev-parse") return { exit_code: 0, stdout: calls.head, stderr: "" };
    if (args[0] === "reset") {
      const target = args[args.length - 1] as string;
      calls.head = target;
      return { exit_code: 0, stdout: "", stderr: "" };
    }
    if (args[0] === "revert") {
      calls.head = "sha-revert-3";
      return { exit_code: 0, stdout: "", stderr: "" };
    }
    return { exit_code: 0, stdout: "", stderr: "" };
  };
  const recordTexts = async (): Promise<string[]> => {
    const names = await listRecordFiles(fixture.recordDir);
    const texts: string[] = [];
    for (const name of names) texts.push(await readFile(path.join(fixture.recordDir, name), "utf8"));
    return texts;
  };
  const latestRecord = async (): Promise<Record<string, unknown>> => {
    const names = await listRecordFiles(fixture.recordDir);
    if (names.length === 0) throw new Error("no upgrade record written");
    return JSON.parse(await readFile(path.join(fixture.recordDir, names[names.length - 1] as string), "utf8")) as Record<string, unknown>;
  };
  // The checkpoint wait polls the record and sleeps between polls; the injected sleep
  // fires the scripted operator decision through the same CLI path the operator uses.
  const sleep = async (milliseconds: number): Promise<void> => {
    clock += Math.max(milliseconds, 30 * 60 * 1000);
    const names = await listRecordFiles(fixture.recordDir);
    for (const name of names) {
      const recordPath = path.join(fixture.recordDir, name);
      const record = JSON.parse(await readFile(recordPath, "utf8")) as { awaiting?: string | null; decisions?: Record<string, unknown> };
      const step = record.awaiting;
      if (typeof step !== "string" || step === null) continue;
      if (record.decisions !== undefined && record.decisions[step] !== undefined) continue;
      const decision = decisions[step];
      if (decision === undefined) continue;
      await cliMain(
        ["decide", "--project-path", fixture.projectRoot, "--workspace", fixture.workspace, "--record", recordPath, "--step", step, "--decision", decision],
        deps,
      );
    }
  };
  const deps = {
    client: gateClient(calls),
    createCfRestClient: () => gateClient(calls),
    openGate,
    proveGate,
    closeGate: closeGateFake,
    commitExactFiles,
    pushProductionBranch: async () => {
      calls.order.push("pushProductionBranch");
      calls.pushes += 1;
      return true;
    },
    verifyRemoteProductionCommit: async () => {
      calls.order.push("verifyRemoteProductionCommit");
      calls.verifies += 1;
      return true;
    },
    fetch: siteFetch(fixture, calls, opts.fetchOverrides),
    runner: {
      exportToFile: async (args: string[], outPath: string): Promise<void> => {
        calls.order.push("exportToFile");
        calls.exportCalls.push(args);
        const result = replayRecording({ pinFile: EMDASH_PIN, argv: args, case: opts.exportCase ?? "p3-d1-export" });
        if (result.exit_code !== 0) {
          throw new Error(`d1 export failed: ${result.stderr}`.slice(0, 400));
        }
      },
      text: async (args: string[]): Promise<UpgradeRunnerResult> => {
        const sent = opts.runnerTextArgv !== undefined ? opts.runnerTextArgv(args) : args;
        calls.runnerTextCalls.push(sent);
        const result = replayRecording({ pinFile: EMDASH_PIN, argv: sent });
        return opts.runnerTextInject !== undefined ? opts.runnerTextInject(result) : result;
      },
    },
    spawn: async (input: UpgradeSpawnInput): Promise<UpgradeRunnerResult> => {
      calls.spawnCalls.push(input.cmd);
      return { exit_code: 0, stdout: "", stderr: "" };
    },
    runBackupSite: async () => {
      calls.order.push("runBackupSite");
      return { run_id: "backup-run-1" };
    },
    runRestoreDrill: async () => {
      calls.order.push("runRestoreDrill");
      return { evidence_path: "evidence/drill-1.json" };
    },
    runFreezeCheck: async () => {
      calls.order.push("runFreezeCheck");
      return { trace_path: "evidence/freeze-trace.zip" };
    },
    runMigrate: async () => {
      calls.order.push("runMigrate");
      return { exit_code: 0, pending: 0, unknownApplied: 0 };
    },
    checkLiveness: async (): Promise<HttpLivenessCheck> => ({ skipped: false, attempts: 1, status_code: 200, url: `https://${fixture.host}/`, title: "fixture", duration_seconds: 0 }),
    verifyDeployedSitemap: async (): Promise<SitemapVerification> => ({ skipped: false, shape: "flat", resolved_url: `https://${fixture.host}/sitemap.xml`, expected_host: fixture.host, chunk_count: 0, leaf_entry_count: 1, status: "ok" }),
    bunInstall: async () => {
      calls.order.push("bunInstall");
    },
    readCanaryRecord: async () => (opts.canaryRecord === undefined ? await loadFixtureJson("canary-success.json") : opts.canaryRecord),
    readBackupManifest: async () => ({ deployed_commit: opts.backupDeployedCommit ?? calls.head }),
    uploadBackupObject: async (key: string, filePath: string): Promise<unknown> => {
      calls.order.push("uploadBackupObject");
      calls.uploads.push({ key, body: readFileSync(filePath, "utf-8") });
      return undefined;
    },
    readBunVersion: async () => "1.3.4",
    git,
    sleep,
    now: () => new Date(clock),
  } as unknown as UpgradeDeps;
  const runArgv = (): string[] => [
    "run",
    "--project-path", fixture.projectRoot,
    "--workspace", fixture.workspace,
    "--deploy-config", opts.deployConfigPath ?? fixture.deployConfigPath,
    "--registry", fixture.registryPath,
    "--target-version", TARGET,
    "--canary",
  ];
  return { fixture, calls, deps, runArgv, recordTexts, latestRecord };
};

const seedUpgradeRecord = async (fixture: UpgradeFixture, name: string): Promise<string> => {
  const recordPath = path.join(fixture.recordDir, "upgrade-1.0.2-seed.json");
  await cp(path.join(FIXTURES, name), recordPath);
  return recordPath;
};

// ---------- 1. freeze plan ----------

test("freezePlan returns the canonical host and exact freeze paths", async () => {
  const plan = freezePlan(await deployConfig());
  expect(plan.host).toBe("www.fixture-upgrade.test");
  expect(plan.allowPaths).toEqual(["/_emdash/admin", "/_emdash/api"]);
  expect(plan.bypassPaths).toEqual(["/_emdash/api/media/file"]);
});

test("freeze halts ACCESS_FREEZE_WORKERS_DEV_ENABLED on keep_enabled and writes no record", async () => {
  const config = await deployConfig("deploy-keep-enabled.yaml");
  const plan = freezePlan(config);
  const error = await captureCode(() =>
    pathFreezePlan(plan.host, plan.allowPaths, plan.bypassPaths, ADMIN_EMAIL, config));
  expect(error.code).toBe("ACCESS_FREEZE_WORKERS_DEV_ENABLED");

  const harness = await newRunHarness({ decisions: { bump: "go", push: "go" } });
  const keepEnabledConfig = path.join(harness.fixture.projectRoot, "inputs", "deploy-keep-enabled.yaml");
  const argv = harness.runArgv().map((arg, index, all) =>
    all[index - 1] === "--deploy-config" ? keepEnabledConfig : arg);
  const runError = await captureCode(() => cliMain(argv, harness.deps));
  expect(runError.code).toBe("ACCESS_FREEZE_WORKERS_DEV_ENABLED");
  expect(harness.calls.order).not.toContain("openGate");
  expect(existsSync(harness.fixture.gateRecordPath)).toBe(false);
});

// ---------- 2. dueScheduled ----------

test("dueScheduled flags items due inside the window", async () => {
  const now = new Date("2026-09-30T12:00:00.000Z");
  const items = await scheduledItems("scheduled-due-inside.json", now);
  expect(dueScheduled(items, now, 120).length).toBe(1);
});

test("dueScheduled flags a published item with scheduledAt inside the window", async () => {
  const now = new Date("2026-09-30T12:00:00.000Z");
  const items = await scheduledItems("scheduled-published-schedule.json", now);
  expect(dueScheduled(items, now, 120).length).toBe(1);
});

test("dueScheduled flags an already-past scheduled item", async () => {
  const now = new Date("2026-09-30T12:00:00.000Z");
  const items = await scheduledItems("scheduled-past-due.json", now);
  expect(dueScheduled(items, now, 120).length).toBe(1);
});

test("dueScheduled passes items due after the window", async () => {
  const now = new Date("2026-09-30T12:00:00.000Z");
  const items = await scheduledItems("scheduled-due-after.json", now);
  expect(dueScheduled(items, now, 120).length).toBe(0);
});

// ---------- 3. assertExactPair ----------

test("assertExactPair accepts an exact equal pair against the target", async () => {
  const pkg = await loadFixtureJson<{ dependencies: Record<string, string> }>("package-pinned.json");
  expect(() => assertExactPair(pkg, TARGET)).not.toThrow();
});

test("assertExactPair refuses two different versions", async () => {
  const pkg = await loadFixtureJson<{ dependencies: Record<string, string> }>("package-mismatch.json");
  const error = await captureCode(() => assertExactPair(pkg, TARGET));
  expect(error.code).toBe("UPGRADE_BUMP_VERSION_MISMATCH");
});

test("assertExactPair refuses range specifiers", async () => {
  const rangePkg = await loadFixtureJson<{ dependencies: Record<string, string> }>("package-range.json");
  const pinnedPkg = await loadFixtureJson<{ dependencies: Record<string, string> }>("package-pinned.json");
  for (const target of ["^1.0.2", "~1.0.2", "1.0"]) {
    const onTarget = await captureCode(() => assertExactPair(pinnedPkg, target));
    expect(onTarget.code).toBe("UPGRADE_BUMP_VERSION_RANGE");
    const onPins = await captureCode(() => assertExactPair(rangePkg, target));
    expect(onPins.code).toBe("UPGRADE_BUMP_VERSION_RANGE");
  }
  const rangePinsExactTarget = await captureCode(() => assertExactPair(rangePkg, TARGET));
  expect(rangePinsExactTarget.code).toBe("UPGRADE_BUMP_VERSION_MISMATCH");
});

// ---------- 4. bump ----------

test("bump to the current pair records bump none and never commits", async () => {
  const harness = await newRunHarness({ decisions: { bump: "go", push: "go" } });
  await cliMain(harness.runArgv().map((arg) => (arg === TARGET ? "1.0.1" : arg)), harness.deps);
  const record = await harness.latestRecord();
  expect(record["bump"]).toBe("none");
  expect(harness.calls.order).not.toContain("commitExactFiles");
  expect(harness.calls.order).not.toContain("pushProductionBranch");
});

for (const failure of ["migration", "sitemap"] as const) {
  test(`no-op ${failure} failure halts without publishing canary success`, async () => {
    const harness: RunHarness = await newRunHarness();
    const argv: string[] = harness.runArgv();
    argv[argv.indexOf("--target-version") + 1] = "1.0.1";
    let canaryWrites: number = 0;
    harness.deps.writeCanaryRecord = async (): Promise<void> => { canaryWrites += 1; };
    if (failure === "sitemap") {
      harness.deps.verifyDeployedSitemap = async (): Promise<never> => { throw new Error("SITEMAP_HOST_MISMATCH"); };
    }
    if (failure === "migration") harness.deps.runMigrate = async () => ({ exit_code: 1 });
    const error: { code: string; message: string } = await captureCode(() => cliMain(argv, harness.deps));
    expect(error.code).toBe("UPGRADE_VERIFICATION_FAILED");
    const record: Record<string, unknown> = await harness.latestRecord();
    expect(record["status"]).toBe("halted");
    expect(record["closed"]).toBe(false);
    expect(canaryWrites).toBe(0);
    expect(harness.calls.order).not.toContain("closeGate");
    expect(harness.calls.order).not.toContain("runRestoreDrill");
  });
}

test("commitExactFiles returning pre_bump_head halts UPGRADE_BUMP_NO_CHANGE", async () => {
  const harness = await newRunHarness({ commitSha: PRE_BUMP_HEAD });
  const error = await captureCode(() => cliMain(harness.runArgv(), harness.deps));
  expect(error.code).toBe("UPGRADE_BUMP_NO_CHANGE");
  expect(harness.calls.order).toContain("commitExactFiles");
});

// ---------- 5. rollback refusal ----------

test("rollback refuses when bump_commit equals pre_bump_head and never reverts", async () => {
  const harness = await newRunHarness({ decisions: { push: "no-go" } });
  await seedUpgradeRecord(harness.fixture, "upgrade-record-awaiting-push-same-head.json");
  const error = await captureCode(() => cliMain(harness.runArgv(), harness.deps));
  expect(error.code).toBe("UPGRADE_ROLLBACK_REFUSED");
  expect(harness.calls.gitCalls.filter((args) => args[0] === "revert")).toEqual([]);
});

test("rollback refuses when bump_commit is unset and never reverts", async () => {
  const harness = await newRunHarness({ decisions: { push: "no-go" } });
  await seedUpgradeRecord(harness.fixture, "upgrade-record-awaiting-push-no-bump.json");
  const error = await captureCode(() => cliMain(harness.runArgv(), harness.deps));
  expect(error.code).toBe("UPGRADE_ROLLBACK_REFUSED");
  expect(harness.calls.gitCalls.filter((args) => args[0] === "revert")).toEqual([]);
});

// ---------- 6. canary record ----------

test("assertCanaryRecord halts UPGRADE_CANARY_MISSING without a successful canary", async () => {
  const missing = await captureCode(() => assertCanaryRecord(null));
  expect(missing.code).toBe("UPGRADE_CANARY_MISSING");
  const failed = await loadFixtureJson<UpgradeRecord>("canary-failed.json");
  const failedError = await captureCode(() => assertCanaryRecord(failed));
  expect(failedError.code).toBe("UPGRADE_CANARY_MISSING");
  const success = await loadFixtureJson<UpgradeRecord>("canary-success.json");
  expect(() => assertCanaryRecord(success)).not.toThrow();
});

test("non-canary run with no successful canary record halts UPGRADE_CANARY_MISSING", async () => {
  const harness = await newRunHarness({ decisions: { bump: "go", push: "go" }, canaryRecord: null });
  const argv = harness.runArgv().filter((arg) => arg !== "--canary");
  const error = await captureCode(() => cliMain(argv, harness.deps));
  expect(error.code).toBe("UPGRADE_CANARY_MISSING");
});

// ---------- 7. decide ----------

test("assertAwaiting refuses a step the record is not waiting on", async () => {
  const record = await loadFixtureJson<UpgradeRecord>("upgrade-record-not-awaiting.json");
  const error = await captureCode(() => assertAwaiting(record, "push"));
  expect(error.code).toBe("UPGRADE_DECISION_NOT_AWAITED");
});

test("applyDecision records a go decision on an awaiting record", async () => {
  const record = await loadFixtureJson<UpgradeRecord>("upgrade-record-awaiting-push-same-head.json");
  const decided = applyDecision(record, "push", "go", "2026-09-30T01:00:00.000Z") as UpgradeRecord & {
    decisions?: Record<string, { decision?: string }>;
  };
  expect(decided.decisions?.["push"]?.decision).toBe("go");
});

test("cliMain decide refuses a step the record is not waiting on", async () => {
  const harness = await newRunHarness();
  const recordPath = await seedUpgradeRecord(harness.fixture, "upgrade-record-not-awaiting.json");
  const error = await captureCode(() =>
    cliMain(
      ["decide", "--project-path", harness.fixture.projectRoot, "--workspace", harness.fixture.workspace, "--record", recordPath, "--step", "push", "--decision", "go"],
      harness.deps,
    ));
  expect(error.code).toBe("UPGRADE_DECISION_NOT_AWAITED");
});

// ---------- 8. unfreeze after UPGRADE_SCHEDULED_DUE ----------

test("UPGRADE_SCHEDULED_DUE leaves an open gate that unfreeze closes with closed_at", async () => {
  const now = new Date();
  const items = await scheduledItems("scheduled-due-inside.json", now);
  const harness = await newRunHarness({
    fetchOverrides: {
      contentByStatus: { scheduled: items, published: [] },
    },
  });
  const runError = await captureCode(() => cliMain(harness.runArgv(), harness.deps));
  expect(runError.code).toBe("UPGRADE_SCHEDULED_DUE");
  const openRecord = JSON.parse(await readFile(harness.fixture.gateRecordPath, "utf8")) as GateRecord;
  expect(openRecord.closed_at).toBeNull();

  const calls = newRunCalls();
  const deps = {
    client: gateClient(calls),
    closeGate,
    fetch: siteFetch(harness.fixture, calls),
  } as unknown as UpgradeDeps;
  await cliMain(
    ["unfreeze", "--project-path", harness.fixture.projectRoot, "--workspace", harness.fixture.workspace, "--deploy-config", harness.fixture.deployConfigPath, "--registry", harness.fixture.registryPath],
    deps,
  );
  const closedRecord = JSON.parse(await readFile(harness.fixture.gateRecordPath, "utf8")) as GateRecord;
  expect(typeof closedRecord.closed_at).toBe("string");
  expect(calls.appDeletes.sort()).toEqual(openRecord.app_ids.slice().sort());
  expect(calls.tokenDeletes).toEqual([openRecord.token_id]);
});

test("unfreeze closes any recorded open gate, no run needed", async () => {
  const harness = await newRunHarness();
  await cp(path.join(FIXTURES, "gate-record-open.json"), harness.fixture.gateRecordPath);
  const calls = newRunCalls();
  const deps = {
    client: gateClient(calls),
    closeGate,
    fetch: siteFetch(harness.fixture, calls),
  } as unknown as UpgradeDeps;
  await cliMain(
    ["unfreeze", "--project-path", harness.fixture.projectRoot, "--workspace", harness.fixture.workspace, "--deploy-config", harness.fixture.deployConfigPath, "--registry", harness.fixture.registryPath],
    deps,
  );
  const closedRecord = JSON.parse(await readFile(harness.fixture.gateRecordPath, "utf8")) as GateRecord;
  expect(typeof closedRecord.closed_at).toBe("string");
  expect(calls.appDeletes.sort()).toEqual(["app-1", "app-2", "app-3"]);
  expect(calls.tokenDeletes).toEqual(["token-1"]);
});

// ---------- 9. drill commit mismatch ----------

test("go halts UPGRADE_DRILL_COMMIT_MISMATCH when the backup manifest commit differs", async () => {
  const harness = await newRunHarness({
    decisions: { bump: "go", push: "go" },
    commitSha: BUMP_COMMIT,
    backupDeployedCommit: "sha-deployed-other",
  });
  const error = await captureCode(() => cliMain(harness.runArgv(), harness.deps));
  expect(error.code).toBe("UPGRADE_DRILL_COMMIT_MISMATCH");
  expect(harness.calls.order).toContain("runBackupSite");
});

test("push pins its build to the bump commit and a different recorded commit marks the build step BUILD_COMMIT_MISMATCH", async () => {
  for (const recorded of ["pin", "sha-other"] as const) {
    const harness = await newRunHarness({ decisions: { bump: "go", push: "no-go" }, commitSha: BUMP_COMMIT });
    const base = gateClient(harness.calls);
    harness.deps.client = {
      ...base,
      buildCommit: async () => recorded === "pin" ? (harness.calls.buildPins.at(-1) ?? "") : recorded,
    } as CfRestClient;

    const error: { code: string } = await captureCode(() => cliMain(harness.runArgv(), harness.deps));

    const record = (await harness.latestRecord()) as { push?: Record<string, unknown>; rollback?: Record<string, unknown> };
    const build = (record.push ?? {})["build"] as Record<string, unknown> | undefined;
    if (recorded === "pin") {
      // The no-go rollback push must pin its build to the revert head too.
      expect(harness.calls.buildPins).toEqual([BUMP_COMMIT, "sha-revert-3"]);
      expect(error.code).toBe("UPGRADE_NO_GO");
      expect(build).toMatchObject({ ok: true, build_uuid: "build-uuid-1" });
      const rollbackBuild = (record.rollback?.["push"] as Record<string, unknown> | undefined)?.["build"] as Record<string, unknown> | undefined;
      expect(rollbackBuild).toMatchObject({ ok: true, build_uuid: "build-uuid-1" });
    } else {
      // The no-go rollback push pins the revert head and hits the same mismatch.
      expect(harness.calls.buildPins).toEqual([BUMP_COMMIT, "sha-revert-3"]);
      expect(build).toMatchObject({
        ok: false,
        code: "BUILD_COMMIT_MISMATCH",
        build_uuid: "build-uuid-1",
        expected: BUMP_COMMIT,
        recorded: "sha-other",
      });
      const rollbackBuild = (record.rollback?.["push"] as Record<string, unknown> | undefined)?.["build"] as Record<string, unknown> | undefined;
      expect(rollbackBuild).toMatchObject({
        ok: false,
        code: "BUILD_COMMIT_MISMATCH",
        expected: "sha-revert-3",
        recorded: "sha-other",
      });
    }
  }
});

test("rollback prints the manual restore command and never executes time-travel restore", async () => {
  const harness: RunHarness = await newRunHarness({ decisions: { bump: "go", push: "no-go" }, commitSha: BUMP_COMMIT });
  const originalLog: typeof console.log = console.log;
  const output: string[] = [];
  console.log = (...args: unknown[]): void => { output.push(args.map(String).join(" ")); };
  try {
    const error: { code: string; message: string } = await captureCode(() => cliMain(harness.runArgv(), harness.deps));
    expect(error.code).toBe("UPGRADE_NO_GO");
  } finally {
    console.log = originalLog;
  }
  expect(output.some((line) => line.includes(`wrangler d1 time-travel restore <db> --bookmark ${RECORDED_BOOKMARK}`))).toBe(true);
  // Time Travel restore is operator-run by design: the runner must never spawn
  // it through git, the wrangler runner, or the spawn path.
  const ranRestore = (args: string[]): boolean =>
    args.some((arg, i) => arg === "time-travel" && args[i + 1] === "restore");
  const executed: string[][] = [...harness.calls.gitCalls, ...harness.calls.runnerTextCalls, ...harness.calls.spawnCalls];
  expect(executed.some(ranRestore)).toBe(false);
});

// ---------- 9.5. recorded wrangler answers ----------

test("recovery point saves the recorded bookmark and the uploaded export holds the recorded SQL", async () => {
  const harness = await newRunHarness({ decisions: { bump: "no-go" } });
  await captureCode(() => cliMain(harness.runArgv(), harness.deps));
  const record = (await harness.latestRecord()) as { recovery?: Record<string, unknown> };
  expect(record.recovery?.bookmark).toBe(RECORDED_BOOKMARK);
  expect(harness.calls.runnerTextCalls).toEqual([["d1", "time-travel", "info", "fixture-upgrade-d1", "--json"]]);
  const expectedSql = readFileSync(
    path.resolve(EMDASH_PIN, "..", "recordings", "wrangler-4.143.1", "emdash", "p3-d1-export", "files", "export.sql"),
    "utf-8",
  );
  const d1Uploads = harness.calls.uploads.filter((upload) => upload.key.endsWith("/d1.sql"));
  expect(d1Uploads.map((upload) => upload.body)).toEqual([expectedSql]);
});

// Synthetic labelled variation (design taken 2): the recorded JSON bookmark
// with its dashes escaped as \u002d. parseJsonSafe's branch must decode it;
// the text fallback never sees the dashes, so this proves the JSON branch.
test("JSON-escaped recorded bookmark decodes through the JSON branch", async () => {
  const harness = await newRunHarness({
    decisions: { bump: "no-go" },
    runnerTextInject: (recorded) => {
      expect(recorded.stdout).toContain(RECORDED_BOOKMARK);
      return { ...recorded, stdout: JSON.stringify({ bookmark: RECORDED_BOOKMARK }).replace(/-/g, "\\u002d") };
    },
  });
  await captureCode(() => cliMain(harness.runArgv(), harness.deps));
  const record = (await harness.latestRecord()) as { recovery?: Record<string, unknown> };
  expect(record.recovery?.bookmark).toBe(RECORDED_BOOKMARK);
});

test("an unrecorded wrangler argv fails the upgrade with recording-missing", async () => {
  const harness = await newRunHarness({
    decisions: { bump: "no-go" },
    runnerTextArgv: (args) => [...args, "--unrecorded-flag"],
  });
  const thrown = await cliMain(harness.runArgv(), harness.deps).then(
    () => "",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );
  expect(thrown).toContain("recording-missing");
  const record = (await harness.latestRecord()) as { error?: { code?: string; message?: string } };
  expect(record.error?.code).toBe("UPGRADE_STEP_FAILED");
  expect(record.error?.message).toContain("recording-missing");
  expect(harness.calls.uploads.filter((upload) => upload.key.endsWith("/d1.sql"))).toEqual([]);
});

test("a failing export fails the upgrade naming d1 export", async () => {
  const harness = await newRunHarness({ decisions: { bump: "no-go" }, exportCase: "p3-d1-export-fts5" });
  const thrown = await cliMain(harness.runArgv(), harness.deps).then(
    () => "",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );
  expect(thrown).toContain("d1 export");
  const record = (await harness.latestRecord()) as { error?: { code?: string; message?: string } };
  expect(record.error?.code).toBe("UPGRADE_STEP_FAILED");
  expect(record.error?.message).toContain("d1 export");
  expect(harness.calls.uploads.filter((upload) => upload.key.endsWith("/d1.sql"))).toEqual([]);
});

// ---------- 10. no credential leakage ----------

test("upgrade record, gate record and logs contain neither access credential", async () => {
  const harness = await newRunHarness({ decisions: { bump: "no-go" }, commitSha: BUMP_COMMIT });
  const origLog = console.log;
  const origError = console.error;
  const captures: string[] = [];
  console.log = (...args: unknown[]) => { captures.push(args.map((a) => String(a)).join(" ")); };
  console.error = (...args: unknown[]) => { captures.push(args.map((a) => String(a)).join(" ")); };
  try {
    await captureCode(() => cliMain(harness.runArgv(), harness.deps));
  } finally {
    console.log = origLog;
    console.error = origError;
  }
  const texts: string[] = [captures.join(" "), ...(await harness.recordTexts())];
  if (existsSync(harness.fixture.gateRecordPath)) {
    texts.push(await readFile(harness.fixture.gateRecordPath, "utf8"));
  }
  for (const text of texts) {
    expect(text.includes(TEST_ACCESS_ID)).toBe(false);
    expect(text.includes(TEST_ACCESS_SECRET)).toBe(false);
  }
});


// ---------- 10. real file-URL path sites under a spaced checkout ----------
//
// Leaf file-url-paths done-criterion 1: the upgrade's package read, spec
// copy and helper launches must resolve to existing files when this module
// lives under a path holding a space, `#`, `%` and `+`. The deps that own
// the four `import.meta.url` sites are left at their real defaults
// (runBackupSite, runRestoreDrill, runFreezeCheck, readFile); spawn and
// readFile are wrapped only to observe the argv/path the default computes.
// This test carries its proof when executed from the spaced copy by
// spaced-checkout.test.ts; run from a normal checkout it still verifies the
// defaults resolve real files.

test("default runBackupSite, runRestoreDrill, runFreezeCheck and playwright pin resolve existing files", async () => {
  const harness = await newRunHarness({ decisions: { bump: "go", push: "go" }, commitSha: BUMP_COMMIT });

  const spawnCalls: UpgradeSpawnInput[] = [];
  harness.deps.spawn = async (input: UpgradeSpawnInput): Promise<UpgradeRunnerResult> => {
    spawnCalls.push(input);
    const script = String(input.cmd[1] ?? "");
    if (script.endsWith("backup-site.ts")) {
      return { exit_code: 0, stdout: JSON.stringify({ run_id: "backup-run-1" }) + "\n", stderr: "" };
    }
    if (script.endsWith("run-restore-drill.ts")) {
      return { exit_code: 0, stdout: "evidence evidence/drill-1/restore-drill-1.json\n", stderr: "" };
    }
    return { exit_code: 0, stdout: "", stderr: "" };
  };
  delete harness.deps.runBackupSite;
  delete harness.deps.runRestoreDrill;
  delete harness.deps.runFreezeCheck;

  const realReadFile = (await import("node:fs/promises")).readFile;
  const readPaths: string[] = [];
  harness.deps.readFile = async (filePath: string): Promise<string> => {
    readPaths.push(filePath);
    return realReadFile(filePath, "utf8");
  };

  await cliMain(harness.runArgv(), harness.deps);

  // Package read: playwrightPin reads the framework package.json by module
  // URL. The pin equals PLAYWRIGHT_FALLBACK_PIN, so only the captured path
  // proves the read reached a real file. Distinguish it from the project's
  // own package.json load.
  const projectPackage = path.join(harness.fixture.projectRoot, "package.json");
  const pinReads = readPaths.filter((p) => p.endsWith("package.json") && p !== projectPackage);
  expect(pinReads.length).toBeGreaterThan(0);
  for (const p of pinReads) {
    expect(existsSync(p)).toBe(true);
    const parsed = JSON.parse(await readFile(p, "utf8")) as { devDependencies?: Record<string, string> };
    expect(parsed.devDependencies?.["@playwright/test"]).toBe("1.63.0");
  }

  // Spec copy: the default runFreezeCheck cp() must have landed the spec
  // before its spawn ran; assert the argv path exists too.
  const freezeSpawns = spawnCalls.filter((c) => String(c.cmd[1]).endsWith("freeze-check.spec.ts"));
  expect(freezeSpawns.length).toBeGreaterThan(0);
  for (const c of freezeSpawns) expect(existsSync(String(c.cmd[1]))).toBe(true);

  // Helper launches: backup-site and restore-drill scripts resolve by module
  // URL inside their default deps.
  const backupScript = spawnCalls.find((c) => String(c.cmd[1]).endsWith("backup-site.ts"));
  const drillScript = spawnCalls.find((c) => String(c.cmd[1]).endsWith("run-restore-drill.ts"));
  expect(backupScript).toBeDefined();
  expect(drillScript).toBeDefined();
  expect(existsSync(String(backupScript!.cmd[1]))).toBe(true);
  expect(existsSync(String(drillScript!.cmd[1]))).toBe(true);
});
