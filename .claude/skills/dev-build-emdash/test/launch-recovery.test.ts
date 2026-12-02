import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import { CodedError, recoverGateClose, runLaunch } from "../scripts/launch-core";
import type { LaunchJson } from "../scripts/launch-core";
import type { AccessCredentials, GateRecord } from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type { CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { setRepoRootOverride, resetRepoRootCache } from "../../_shared/libraries/repo-paths";

const TEST_ACCESS_ID = "TEST-ACCESS-ID-rec-9f2c";
const TEST_ACCESS_SECRET = "TEST-ACCESS-SECRET-rec-7d1a";
const TEST_TOKEN = "TEST-EMDASH-TOKEN-rec-4b8e";
const TEST_ADMIN_ID = "admin-rec-1";
const TEST_WORKER_TAG = "worker-tag-rec-1";
const TEST_COMMIT = "commit-rec-sha-1";
const ADMIN_EMAIL = "admin@rec.invalid";
const WORKER_NAME = "probe-rec-worker";
const BASE_URL = "https://probe-rec-worker.sub.invalid.workers.dev";
const PROD_TRIGGER = "trigger-uuid-prod-1";
const CONN_UUID = "conn-uuid-1";
const TOKEN_ID = "token-1";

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

interface RecoveryFixture {
  repoRoot: string;
  projectRoot: string;
  deployConfigPath: string;
  evidenceDir: string;
  recordPath: string;
  credsPath: string;
  launchJsonPath: string;
}

const setupRecoveryFixture = async (): Promise<RecoveryFixture> => {
  const repoRoot: string = await mkdtemp(path.join(os.tmpdir(), "launch-rec-"));
  scratchRoots.push(repoRoot);
  setRepoRootOverride(repoRoot);
  const projectRoot: string = path.join(repoRoot, "project");
  const evidenceDir: string = path.join(projectRoot, "evidence-rec");
  const deployConfigPath: string = path.join(projectRoot, "inputs", "deploy.yaml");
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(path.dirname(deployConfigPath), { recursive: true });
  const deployYaml: string = [
    '_schema_version: "4.0.0"',
    "account_label: tamdoma-primary",
    "repo:",
    "  owner: fixture-owner",
    "  name: fixture-repo",
    '  id: "12345"',
    "worker:",
    "  name: " + WORKER_NAME,
    "  production_branch: main",
    '  compatibility_date: "2026-09-01"',
    "  build_command: bun run build",
    "  output_dir: dist",
    "  repo_subdirectory: .",
    "  artifact_authority:",
    "    mode: canonical_build_closure",
    "  workers_dev_url: " + BASE_URL,
    '  zone_id: "00000000000000000000000000000000"',
    "  custom_domains: []",
    "  canonical_host: probe-rec-worker.sub.invalid.workers.dev",
    "  workers_dev_post_go_live: keep_enabled",
    "builds:",
    "  repo_connection_uuid: " + CONN_UUID,
    "  production_trigger_uuid: " + PROD_TRIGGER,
    "go_live:",
    "  durability_model: api_preserved",
    "",
  ].join("\n");
  await writeFile(deployConfigPath, deployYaml);
  const recordPath: string = path.join(path.dirname(deployConfigPath), "access-gate.json");
  const credsPath: string = path.join(path.dirname(deployConfigPath), "access-gate.credentials.json");
  const launchJsonPath: string = path.join(evidenceDir, "launch.json");
  return { repoRoot, projectRoot, deployConfigPath, evidenceDir, recordPath, credsPath, launchJsonPath };
};

const writeOpenRecord = async (fixture: RecoveryFixture): Promise<void> => {
  const record: GateRecord = {
    plan: { kind: "worker", workerTag: TEST_WORKER_TAG, adminEmail: ADMIN_EMAIL, baseUrl: BASE_URL },
    app_ids: ["app-1"],
    token_id: TOKEN_ID,
    created_at: new Date().toISOString(),
    proofs: { prove: null, close: null },
    closed_at: null,
  };
  await writeFile(fixture.recordPath, JSON.stringify(record, null, 2) + "\n");
  await writeFile(fixture.credsPath, JSON.stringify({ client_id: TEST_ACCESS_ID, client_secret: TEST_ACCESS_SECRET }) + "\n");
};

const writeLaunchJson = async (fixture: RecoveryFixture, data: LaunchJson): Promise<void> => {
  await writeFile(fixture.launchJsonPath, JSON.stringify(data, null, 2) + "\n");
};

type DeploymentsPage = Array<{ id: string; created_on: string; versions: Array<{ version_id: string; percentage: number }> }>;
type BuildRow = { build_uuid: string; status?: string | null; build_outcome?: string | null };

interface RecoveryStub {
  order: string[];
  deploymentsQueue: DeploymentsPage[];
  triggersQueue: string[][];
  buildsQueue: BuildRow[][];
  client: CfRestClient;
  fetches: Array<{ url: string; method: string; hasAccess: boolean }>;
  fetch: typeof globalThis.fetch;
  sleeps: number[];
}

const PLACEHOLDER_DEPLOYMENT = "deploy-placeholder-1";
const PLACEHOLDER_VERSION = "version-placeholder-1";
const PROBE_ROUTES = [
  { method: "GET", path: "/_emdash/admin/setup" },
  { method: "GET", path: "/_emdash/api/setup/status" },
  { method: "POST", path: "/_emdash/api/setup" },
  { method: "POST", path: "/_emdash/api/setup/admin" },
];

const newRecoveryStub = (overrides: {
  deploymentsQueue?: DeploymentsPage[];
  triggersQueue?: string[][];
  buildsQueue?: BuildRow[][];
  routeAnswers?: Record<string, { status: number; inert?: boolean }>;
} = {}): RecoveryStub => {
  const stub: RecoveryStub = {
    order: [],
    deploymentsQueue: overrides.deploymentsQueue ?? [
      [{ id: "deploy-old-1", created_on: "2026-10-18T00:00:00.000Z", versions: [{ version_id: "version-old-1", percentage: 100 }] },
       { id: PLACEHOLDER_DEPLOYMENT, created_on: "2026-10-18T01:00:00.000Z", versions: [{ version_id: PLACEHOLDER_VERSION, percentage: 100 }] }],
      [{ id: "deploy-old-1", created_on: "2026-10-18T00:00:00.000Z", versions: [{ version_id: "version-old-1", percentage: 100 }] },
       { id: PLACEHOLDER_DEPLOYMENT, created_on: "2026-10-18T01:00:00.000Z", versions: [{ version_id: PLACEHOLDER_VERSION, percentage: 100 }] }],
    ],
    triggersQueue: overrides.triggersQueue ?? [[PROD_TRIGGER], []],
    buildsQueue: overrides.buildsQueue ?? [[{ build_uuid: "build-1", status: "stopped", build_outcome: "success" }]],
    client: null as unknown as CfRestClient,
    fetches: [],
    fetch: null as unknown as typeof globalThis.fetch,
    sleeps: [],
  };
  const deploymentsRead = async (): Promise<DeploymentsPage> => {
    stub.order.push("listDeployments");
    return stub.deploymentsQueue.length > 1 ? (stub.deploymentsQueue.shift() as DeploymentsPage) : stub.deploymentsQueue[0] as DeploymentsPage;
  };
  const triggersRead = async (): Promise<Array<{ trigger_uuid: string }>> => {
    stub.order.push("listWorkerTriggers");
    const next = stub.triggersQueue.length > 1 ? (stub.triggersQueue.shift() as string[]) : stub.triggersQueue[0] as string[];
    return next.map((uuid) => ({ trigger_uuid: uuid }));
  };
  const buildsRead = async (): Promise<BuildRow[]> => {
    stub.order.push("listWorkerBuilds");
    return stub.buildsQueue.length > 1 ? (stub.buildsQueue.shift() as BuildRow[]) : stub.buildsQueue[0] as BuildRow[];
  };
  stub.client = {
    listDeployments: deploymentsRead,
    listWorkerTriggers: triggersRead,
    listWorkerBuilds: buildsRead,
    deleteBuildTrigger: async (uuid: string): Promise<void> => {
      stub.order.push("deleteBuildTrigger:" + uuid);
    },
  } as unknown as CfRestClient;
  stub.fetch = (async (input: unknown, init?: { method?: string; headers?: Record<string, string> }): Promise<Response> => {
    const urlStr: string = typeof input === "string" ? input : (input as { url: string }).url;
    const method: string = init?.method ?? "GET";
    const hasAccess: boolean = typeof init?.headers?.["CF-Access-Client-Id"] === "string";
    stub.fetches.push({ url: urlStr, method, hasAccess });
    const routeKey: string = method + " " + urlStr.slice(BASE_URL.length);
    const answer = overrides.routeAnswers?.[routeKey];
    if (answer !== undefined) {
      const headers: Record<string, string> = answer.inert === false ? {} : { "x-launch-placeholder": "emdash-launch-placeholder" };
      return new Response("placeholder", { status: answer.status, headers });
    }
    return new Response("placeholder", { status: 200, headers: { "x-launch-placeholder": "emdash-launch-placeholder" } });
  }) as unknown as typeof globalThis.fetch;
  return stub;
};

const recoveryDeps = (stub: RecoveryStub) => {
  let closed = false;
  const deps = {
    closeGate: (async (_client: CfRestClient, record: GateRecord, recordPath: string): Promise<{ app_ids_absent: string[]; token_absent: boolean; closed_at: string }> => {
      stub.order.push("closeGate");
      closed = true;
      record.closed_at = new Date().toISOString();
      record.proofs.close = { app_ids_absent: record.app_ids, token_absent: true, closed_at: record.closed_at };
      await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
      return { app_ids_absent: record.app_ids, token_absent: true, closed_at: record.closed_at };
    }),
    createCfRestClient: async (): Promise<CfRestClient> => stub.client,
    deployPlaceholder: async (_input: { projectRoot: string; workerName: string }): Promise<{ versionId: string }> => {
      stub.order.push("deployPlaceholder");
      return { versionId: PLACEHOLDER_VERSION };
    },
    readGateCredentials: async (): Promise<AccessCredentials> => ({ clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET }),
    fetch: stub.fetch,
    sleep: async (milliseconds: number): Promise<void> => {
      stub.sleeps.push(milliseconds);
    },
  };
  return { deps, wasClosed: (): boolean => closed };
};

const EXPECTED_CLOSE_ORDER = [
  "deployPlaceholder",
  "listDeployments",
  "listWorkerBuilds",
  "listWorkerTriggers",
  "deleteBuildTrigger:" + PROD_TRIGGER,
  "listWorkerTriggers",
  "listWorkerBuilds",
  "listDeployments",
  "closeGate",
];

test("recovery deploys placeholder, proves inert routes, quiesces builds and closes", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, bringup: { startedAt: new Date().toISOString() } });
  const stub = newRecoveryStub();
  const { deps } = recoveryDeps(stub);
  const result = await recoverGateClose(
    { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
    deps as never,
  );
  expect(result.closed).toBe(true);
  expect(result.recovered).toBe(true);
  expect(stub.order).toEqual(EXPECTED_CLOSE_ORDER);
  const probed = PROBE_ROUTES.map((route) => route.method + " " + BASE_URL + route.path);
  const fetched = stub.fetches.map((call) => call.method + " " + call.url);
  for (const probe of probed) expect(fetched).toContain(probe);
  expect(stub.fetches.every((call) => call.hasAccess)).toBe(true);
  const launchJson = JSON.parse(await readFile(fixture.launchJsonPath, "utf8")) as LaunchJson;
  expect(launchJson.recovery?.placeholderDeploymentId).toBe(PLACEHOLDER_DEPLOYMENT);
  expect(launchJson.recovery?.deletedTriggerUuids).toEqual([PROD_TRIGGER]);
  expect(launchJson.bringup?.startedAt).toBeDefined();
  const config = loadYaml(await readFile(fixture.deployConfigPath, "utf8")) as { builds?: Record<string, unknown> };
  expect(config.builds?.["production_trigger_uuid"]).toBeUndefined();
  expect(config.builds?.["repo_connection_uuid"]).toBe(CONN_UUID);
  expect(existsSync(fixture.credsPath)).toBe(false);
});

test("recovery preserves a verified import when launch stopped before gate close", async () => {
  const fixture: RecoveryFixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  const launchData: LaunchJson = {
    version: 1,
    import: { verification: "verified", receiptDigestValid: true, packageDigest: "verified-package", at: new Date().toISOString() },
  };
  await writeLaunchJson(fixture, launchData);
  const configBefore: string = await readFile(fixture.deployConfigPath, "utf8");
  const stub: RecoveryStub = newRecoveryStub();
  const { deps }: ReturnType<typeof recoveryDeps> = recoveryDeps(stub);
  const result = await recoverGateClose(
    { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
    deps,
  );
  expect(result).toEqual({ closed: true, recovered: false });
  expect(stub.order).toEqual(["closeGate"]);
  expect(stub.fetches).toEqual([]);
  expect(await readFile(fixture.deployConfigPath, "utf8")).toBe(configBefore);
  expect(existsSync(fixture.credsPath)).toBe(false);
  const recovered: LaunchJson = JSON.parse(await readFile(fixture.launchJsonPath, "utf8")) as LaunchJson;
  expect(recovered.import).toEqual(launchData.import);
  expect(recovered.gateClose?.closedAt).toBeDefined();
});

test("recovery with no bringup still proves and closes", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub();
  const { deps } = recoveryDeps(stub);
  const result = await recoverGateClose(
    { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
    deps as never,
  );
  expect(result.closed).toBe(true);
  expect(stub.order).toEqual(EXPECTED_CLOSE_ORDER);
});

const pendingStates: Array<{ name: string; build: BuildRow }> = [
  { name: "queued", build: { build_uuid: "build-q", status: "queued", build_outcome: null } },
  { name: "running", build: { build_uuid: "build-r", status: "running", build_outcome: null } },
  { name: "initializing", build: { build_uuid: "build-i", status: "initializing", build_outcome: null } },
  { name: "stopped without outcome", build: { build_uuid: "build-s", status: "stopped", build_outcome: null } },
  { name: "unknown state", build: { build_uuid: "build-u", status: "teleporting", build_outcome: null } },
  { name: "missing fields", build: { build_uuid: "build-m" } },
];

for (const pending of pendingStates) {
  test("a " + pending.name + " build pending at the poll bound halts with the gate open", async () => {
    const fixture = await setupRecoveryFixture();
    await writeOpenRecord(fixture);
    await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
    const stub = newRecoveryStub({ buildsQueue: [[pending.build]] });
    const { deps, wasClosed } = recoveryDeps(stub);
    const error = await captureCoded(() =>
      recoverGateClose(
        { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
        deps as never,
      ),
    );
    expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
    expect(wasClosed()).toBe(false);
    expect(stub.order).not.toContain("closeGate");
    const record = JSON.parse(await readFile(fixture.recordPath, "utf8")) as GateRecord;
    expect(record.closed_at).toBeNull();
    expect(existsSync(fixture.credsPath)).toBe(true);
    // The trigger was deleted and re-read before the builds poll began, and
    // the full 600 s wait budget was spent before the refusal: 40 sleeps of
    // 15 s with a builds read at each boundary.
    const deleteIdx = stub.order.indexOf("deleteBuildTrigger:" + PROD_TRIGGER);
    const triggerRereadIdx = stub.order.indexOf("listWorkerTriggers", deleteIdx);
    const pollIdx = stub.order.indexOf("listWorkerBuilds", deleteIdx);
    expect(deleteIdx).toBeGreaterThanOrEqual(0);
    expect(triggerRereadIdx).toBeGreaterThan(deleteIdx);
    expect(pollIdx).toBeGreaterThan(triggerRereadIdx);
    expect(stub.sleeps).toEqual(new Array(40).fill(15_000));
    expect(stub.order.slice(-41)).toEqual(new Array(41).fill("listWorkerBuilds"));
  });
}

test("recovery drains an initially running build after deleting its trigger", async () => {
  const fixture: RecoveryFixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1 });
  const running: BuildRow = { build_uuid: "build-inflight", status: "running", build_outcome: null };
  const finished: BuildRow = { build_uuid: "build-inflight", status: "stopped", build_outcome: "success" };
  const stub: RecoveryStub = newRecoveryStub({ buildsQueue: [[running], [running], [finished]] });
  const { deps }: ReturnType<typeof recoveryDeps> = recoveryDeps(stub);
  const result = await recoverGateClose(
    { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
    deps,
  );
  expect(result).toEqual({ closed: true, recovered: true });
  expect(stub.order).toEqual([...EXPECTED_CLOSE_ORDER.slice(0, -2), "listWorkerBuilds", ...EXPECTED_CLOSE_ORDER.slice(-2)]);
  expect(stub.sleeps).toEqual([15_000]);
  const recovered: LaunchJson = JSON.parse(await readFile(fixture.launchJsonPath, "utf8")) as LaunchJson;
  expect(recovered.recovery?.buildPolls).toBe(2);
});

test("a build appearing between the first builds read and the trigger delete is caught by the post-delete read", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub({
    buildsQueue: [
      [{ build_uuid: "build-early", status: "stopped", build_outcome: "success" }],
      [{ build_uuid: "build-early", status: "stopped", build_outcome: "success" },
       { build_uuid: "build-late", status: "running", build_outcome: null }],
    ],
  });
  const { deps, wasClosed } = recoveryDeps(stub);
  const error = await captureCoded(() =>
    recoverGateClose(
      { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
      deps as never,
    ),
  );
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(wasClosed()).toBe(false);
  expect(stub.order.filter((entry) => entry === "listWorkerBuilds").length).toBeGreaterThanOrEqual(2);
});

test("a trigger still listed after delete halts before the builds read", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub({ triggersQueue: [[PROD_TRIGGER], [PROD_TRIGGER]] });
  const { deps } = recoveryDeps(stub);
  const error = await captureCoded(() =>
    recoverGateClose(
      { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
      deps as never,
    ),
  );
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(stub.order.indexOf("listWorkerBuilds")).toBeLessThan(stub.order.indexOf("deleteBuildTrigger:" + PROD_TRIGGER));
  expect(stub.order).not.toContain("closeGate");
});

test("a placeholder that is not the serving version keeps the gate open", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub({
    deploymentsQueue: [
      [{ id: "deploy-old-1", created_on: "2026-10-18T00:00:00.000Z", versions: [{ version_id: "version-old-1", percentage: 100 }] }],
    ],
  });
  const { deps } = recoveryDeps(stub);
  const error = await captureCoded(() =>
    recoverGateClose(
      { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
      deps as never,
    ),
  );
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(stub.order).not.toContain("closeGate");
});

test("a non-100-percent serving version keeps the gate open", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub({
    deploymentsQueue: [
      [{ id: PLACEHOLDER_DEPLOYMENT, created_on: "2026-10-18T01:00:00.000Z", versions: [{ version_id: PLACEHOLDER_VERSION, percentage: 50 }, { version_id: "version-old-1", percentage: 50 }] }],
    ],
  });
  const { deps } = recoveryDeps(stub);
  const error = await captureCoded(() =>
    recoverGateClose(
      { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
      deps as never,
    ),
  );
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(stub.order).not.toContain("closeGate");
});

test("a serving version swapped between quiescence and close keeps the gate open", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub({
    deploymentsQueue: [
      [{ id: "deploy-old-1", created_on: "2026-10-18T00:00:00.000Z", versions: [{ version_id: "version-old-1", percentage: 100 }] },
       { id: PLACEHOLDER_DEPLOYMENT, created_on: "2026-10-18T01:00:00.000Z", versions: [{ version_id: PLACEHOLDER_VERSION, percentage: 100 }] }],
      [{ id: "deploy-old-1", created_on: "2026-10-18T00:00:00.000Z", versions: [{ version_id: "version-old-1", percentage: 100 }] },
       { id: "deploy-swap", created_on: "2026-10-18T02:00:00.000Z", versions: [{ version_id: "version-swap", percentage: 100 }] }],
    ],
  });
  const { deps } = recoveryDeps(stub);
  const error = await captureCoded(() =>
    recoverGateClose(
      { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
      deps as never,
    ),
  );
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(stub.order.filter((entry) => entry === "listDeployments").length).toBeGreaterThanOrEqual(2);
  expect(stub.order).not.toContain("closeGate");
});

test("a setup route that answers non-inert keeps the gate open", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub({
    routeAnswers: { "GET /_emdash/api/setup/status": { status: 200, inert: false } },
  });
  const { deps } = recoveryDeps(stub);
  const error = await captureCoded(() =>
    recoverGateClose(
      { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
      deps as never,
    ),
  );
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(stub.order).not.toContain("closeGate");
});

test("recovery refuses a live guarded route after the deploy config URL is edited", async () => {
  const fixture: RecoveryFixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1 });
  const config: string = await readFile(fixture.deployConfigPath, "utf8");
  await writeFile(fixture.deployConfigPath, config.replace(BASE_URL, "https://other.sub.invalid.workers.dev"));
  const stub: RecoveryStub = newRecoveryStub({
    routeAnswers: { "GET /_emdash/api/setup/status": { status: 200, inert: false } },
  });
  const { deps, wasClosed }: ReturnType<typeof recoveryDeps> = recoveryDeps(stub);
  const error: CodedError = await captureCoded(() => recoverGateClose(
    { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
    deps,
  ));
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(wasClosed()).toBe(false);
  expect(stub.fetches.every((call) => call.url.startsWith(BASE_URL + "/"))).toBe(true);
  const record: GateRecord = JSON.parse(await readFile(fixture.recordPath, "utf8")) as GateRecord;
  expect(record.closed_at).toBeNull();
});

test("recovery deletes every listed trigger, not only the recorded one", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub({ triggersQueue: [[PROD_TRIGGER, "trigger-extra-9"], []] });
  const { deps } = recoveryDeps(stub);
  const result = await recoverGateClose(
    { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
    deps as never,
  );
  expect(result.closed).toBe(true);
  expect(stub.order).toContain("deleteBuildTrigger:trigger-extra-9");
  const launchJson = JSON.parse(await readFile(fixture.launchJsonPath, "utf8")) as LaunchJson;
  expect(launchJson.recovery?.deletedTriggerUuids).toEqual([PROD_TRIGGER, "trigger-extra-9"]);
});

test("missing gate credentials halt recovery before any mutation", async () => {
  const fixture = await setupRecoveryFixture();
  const record: GateRecord = {
    plan: { kind: "worker", workerTag: TEST_WORKER_TAG, adminEmail: ADMIN_EMAIL, baseUrl: BASE_URL },
    app_ids: ["app-1"], token_id: TOKEN_ID, created_at: new Date().toISOString(),
    proofs: { prove: null, close: null }, closed_at: null,
  };
  await writeFile(fixture.recordPath, JSON.stringify(record, null, 2) + "\n");
  const stub = newRecoveryStub();
  const deps = {
    ...recoveryDeps(stub).deps,
    readGateCredentials: async (): Promise<AccessCredentials | null> => null,
  };
  const error = await captureCoded(() =>
    recoverGateClose(
      { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
      deps as never,
    ),
  );
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(stub.order).not.toContain("deployPlaceholder");
  expect(stub.order).not.toContain("closeGate");
});

test("recovery without a deployPlaceholder dep halts before any mutation", async () => {
  const fixture = await setupRecoveryFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, preflight: { at: new Date().toISOString() } });
  const stub = newRecoveryStub();
  const deps = recoveryDeps(stub).deps;
  const { deployPlaceholder: _dropped, ...withoutDeploy } = deps as Record<string, unknown>;
  const error = await captureCoded(() =>
    recoverGateClose(
      { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
      withoutDeploy as never,
    ),
  );
  expect(error.code).toBe("LAUNCH_RECOVERY_UNSAFE");
  expect(stub.order).not.toContain("closeGate");
});

// ---- rerun integration: reuses resources, recreates trigger, reconciles claim ----

const setupLaunchFixture = async (): Promise<RecoveryFixture & { registryPath: string; handoffDir: string; conversionReceiptPath: string; seedDir: string }> => {
  const base = await setupRecoveryFixture();
  const registryPath: string = path.join(base.projectRoot, "inputs", "deploy-registry.json");
  const registry = {
    _schema_version: "1.0.0",
    accounts: [{
      label: "tamdoma-primary",
      cf_account_id_env: "TEST_REC_CF_ACCOUNT_ID",
      cf_api_token_env: "TEST_REC_CF_API_TOKEN",
      github_owner: "fixture-owner",
      github_provider_account_id: "12345",
      workers_dev_subdomain: "sub.invalid",
      build_token_uuid_env: "TEST_REC_BUILD_TOKEN_UUID",
      github_token_env: "TEST_REC_GITHUB_TOKEN",
      emdash: {
        email_sender_domain_env: "TEST_REC_SENDER_DOMAIN",
        admin_email_env: "TEST_REC_ADMIN_EMAIL",
        footer_label_env: "TEST_REC_FOOTER_LABEL",
        worker_secret_envs: [],
      },
    }],
  };
  await writeFile(registryPath, JSON.stringify(registry, null, 2) + "\n");
  process.env["TEST_REC_CF_ACCOUNT_ID"] = "rec-cf-account-id";
  process.env["TEST_REC_CF_API_TOKEN"] = "rec-cf-api-token";
  process.env["TEST_REC_BUILD_TOKEN_UUID"] = "rec-build-token-uuid";
  process.env["TEST_REC_GITHUB_TOKEN"] = "rec-github-token";
  process.env["TEST_REC_SENDER_DOMAIN"] = "mail.rec.invalid";
  process.env["TEST_REC_ADMIN_EMAIL"] = ADMIN_EMAIL;
  process.env["TEST_REC_FOOTER_LABEL"] = "Rec Footer";
  const pkgPath: string = path.join(base.projectRoot, "package.json");
  await writeFile(pkgPath, JSON.stringify({ dependencies: { emdash: "1.0.1", "@emdash-cms/cloudflare": "1.0.1" } }) + "\n");
  const seedDir: string = path.join(base.projectRoot, "seed");
  await mkdir(seedDir, { recursive: true });
  await writeFile(path.join(seedDir, "seed.json"), JSON.stringify({ collections: [{ slug: "pages" }, { slug: "site" }] }) + "\n");
  const handoffDir: string = path.join(base.projectRoot, "handoffs-rec");
  await mkdir(handoffDir, { recursive: true });
  const conversionReceiptPath: string = path.join(base.projectRoot, "conversion-receipt.json");
  const packageRel: string = ".emdash/site-package.emdash";
  await writeFile(conversionReceiptPath, JSON.stringify({ written_paths: ["src/worker.ts"], packagePath: packageRel }) + "\n");
  await mkdir(path.join(base.projectRoot, path.dirname(packageRel)), { recursive: true });
  await writeFile(path.join(base.projectRoot, packageRel), JSON.stringify({ ok: true }) + "\n");
  return { ...base, registryPath, handoffDir, conversionReceiptPath, seedDir };
};

test("rerun after recovery reuses recorded ids, recreates the trigger after the gate proof, and creates no second Access app", async () => {
  const fixture = await setupLaunchFixture();
  await writeOpenRecord(fixture);
  await writeLaunchJson(fixture, { version: 1, bringup: { commit: "c", workerTag: TEST_WORKER_TAG, at: new Date().toISOString() } });
  const stub = newRecoveryStub();
  const { deps } = recoveryDeps(stub);
  const recovered = await recoverGateClose(
    { evidenceDir: fixture.evidenceDir, recordPath: fixture.recordPath, deployConfigPath: fixture.deployConfigPath, projectRoot: fixture.projectRoot },
    deps as never,
  );
  expect(recovered.closed).toBe(true);
  const configAfterRecovery = loadYaml(await readFile(fixture.deployConfigPath, "utf8")) as { builds?: Record<string, unknown> };
  expect(configAfterRecovery.builds?.["production_trigger_uuid"]).toBeUndefined();
  expect(configAfterRecovery.builds?.["repo_connection_uuid"]).toBe(CONN_UUID);

  const order: string[] = [];
  const claimHeaders: Record<string, string>[] = [];
  await writeFile(path.join(fixture.projectRoot, ".env"), "EMDASH_TOKEN=" + TEST_TOKEN + "\n");
  const fetchImpl = (async (input: unknown, init?: { method?: string; headers?: Record<string, string> }): Promise<Response> => {
    const urlStr: string = typeof input === "string" ? input : (input as { url: string }).url;
    const envelope = (data: unknown): Response => new Response(JSON.stringify({ success: true, data }), { status: 200 });
    if (urlStr === BASE_URL + "/_emdash/api/auth/me") return envelope({ role: 50, id: TEST_ADMIN_ID });
    if (urlStr === BASE_URL + "/_emdash/api/admin/api-tokens") return envelope({ items: [{ name: "tok", scopes: ["admin"] }] });
    if (urlStr.startsWith(BASE_URL + "/_emdash/api/admin/users")) return envelope({ items: [{ id: TEST_ADMIN_ID, role: 50 }] });
    if (urlStr === BASE_URL + "/_emdash/api/manifest") return envelope({ collections: { pages: {}, site: {} } });
    if (urlStr === BASE_URL + "/_emdash/api/setup/admin" && init?.method === "POST") {
      return new Response(JSON.stringify({ success: false, error: { code: "SETUP_COMPLETE" } }), { status: 400 });
    }
    if (urlStr === BASE_URL + "/_emdash/admin") return new Response("", { status: 302, headers: { Location: "/_emdash/admin/login" } });
    if (urlStr === BASE_URL + "/") return new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } });
    return new Response("placeholder", { status: 200, headers: { "x-launch-placeholder": "x" } });
  }) as unknown as typeof globalThis.fetch;
  const openRecord = (): GateRecord => ({
    plan: { kind: "worker", workerTag: TEST_WORKER_TAG, adminEmail: ADMIN_EMAIL, baseUrl: BASE_URL },
    app_ids: ["app-rerun-1"], token_id: "token-rerun-1", created_at: new Date().toISOString(),
    proofs: { prove: null, close: null }, closed_at: null,
  });
  const depsLaunch = {
    runEmdashPreflight: async () => { order.push("runEmdashPreflight"); return { workers_paid: true, images_paid: true, sender_domain: "mail.rec.invalid", secret_envs: [], wrangler_version: "4.0.0", d1_count: 1 }; },
    openGate: async (_client: CfRestClient, _plan: unknown, recordPath: string) => {
      order.push("openGate");
      const record = openRecord();
      await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
      return { record, credentials: { clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET } };
    },
    proveGate: async (record: GateRecord, _credentials: AccessCredentials, _recordPath: string) => {
      order.push("proveGate");
      const proof = { checks: [
        { url: BASE_URL + "/", method: "GET", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" as const },
        { url: BASE_URL + "/_emdash/admin/setup", method: "GET", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" as const },
        { url: BASE_URL + "/_emdash/api/setup/admin", method: "POST", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" as const },
        { url: BASE_URL + "/", method: "GET", authed: true, status: 200, location_host: null, verdict: "passed" as const },
      ], proved_at: new Date().toISOString() };
      record.proofs.prove = proof;
      return proof;
    },
    closeGate: async (_client: CfRestClient, record: GateRecord, recordPath: string) => {
      order.push("closeGate");
      record.closed_at = new Date().toISOString();
      record.proofs.close = { app_ids_absent: record.app_ids, token_absent: true, closed_at: record.closed_at };
      await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
      return { app_ids_absent: record.app_ids, token_absent: true, closed_at: record.closed_at };
    },
    runPrep: async (handoffPath: string) => { order.push("runPrep"); return {}; },
    commitExactFiles: async () => TEST_COMMIT,
    listHeadFiles: async () => [],
    runBringUp: async (handoffPath: string) => {
      order.push("runBringUp");
      // The trigger the recovery deleted must be recreated inside bring-up,
      // which only runs after the gate proof above.
      expect(order.indexOf("proveGate")).toBeGreaterThanOrEqual(0);
      expect(order.indexOf("openGate")).toBeGreaterThanOrEqual(0);
      return {};
    },
    runSiteImport: async () => ({
      operationId: "op-1", state: "complete", packageDigest: "pkg", planDigest: "plan",
      verification: "verified", receiptDigestValid: true, logicalDigest: "logic",
      counts: {}, completedAt: new Date().toISOString(), principals: [], principalMappings: {},
      firstAnalyzeArgv: [], mappedAnalyzeArgv: null, confirmArgv: [], plan: {}, receipt: {}, resolvedEntries: [],
    }),
    claimSetup: async (_url: string, headers: Record<string, string>) => {
      order.push("claimSetup");
      claimHeaders.push(headers);
      return { token: TEST_TOKEN, adminId: TEST_ADMIN_ID };
    },
    createCfRestClient: () => stubClientForRerun("token-rerun-1"),
    fetch: fetchImpl,
    sleep: async () => {},
  };
  await runLaunch(
    {
      projectRoot: fixture.projectRoot,
      registryPath: fixture.registryPath,
      deployConfigPath: fixture.deployConfigPath,
      evidenceDir: fixture.evidenceDir,
      handoffDir: fixture.handoffDir,
      conversionReceiptPath: fixture.conversionReceiptPath,
    },
    depsLaunch as never,
  );
  expect(order.filter((entry) => entry === "openGate").length).toBe(1);
  expect(order).toContain("runBringUp");
  const launchJson = JSON.parse(await readFile(fixture.launchJsonPath, "utf8")) as LaunchJson;
  expect(launchJson.claim?.skipped).toBe(true);
  expect(launchJson.claim?.adminId).toBe(TEST_ADMIN_ID);
  expect(launchJson.gateClose?.closedAt).toBeDefined();
  const record = JSON.parse(await readFile(fixture.recordPath, "utf8")) as GateRecord;
  expect(record.app_ids).toEqual(["app-rerun-1"]);
});

const stubClientForRerun = (tokenId: string): CfRestClient => ({
  listWorkerScripts: async () => [{ id: WORKER_NAME, tag: TEST_WORKER_TAG }],
  getAccessApp: async (id: string) => ({
    id,
    destinations: [{ type: "worker", worker_id: TEST_WORKER_TAG }],
    policies: [
      { name: "gate-admin", decision: "allow", include: [{ email: { email: ADMIN_EMAIL } }] },
      { name: "gate-service-token", decision: "non_identity", include: [{ service_token: { token_id: tokenId } }] },
    ],
  }),
}) as unknown as CfRestClient;

test("rerun reconciles a claim that happened without its record", async () => {
  const fixture = await setupLaunchFixture();
  // A crash between claimSetup and the claim write: bringup exists, no claim,
  // but .env still holds the saved token.
  await writeLaunchJson(fixture, { version: 1, bringup: { commit: "c", workerTag: TEST_WORKER_TAG, at: new Date().toISOString() } });
  await writeFile(path.join(fixture.projectRoot, ".env"), "EMDASH_TOKEN=" + TEST_TOKEN + "\n");
  const order: string[] = [];
  let statusCalls = 0;
  const fetchImpl = (async (input: unknown, init?: { method?: string }): Promise<Response> => {
    const urlStr: string = typeof input === "string" ? input : (input as { url: string }).url;
    const envelope = (data: unknown): Response => new Response(JSON.stringify({ success: true, data }), { status: 200 });
    if (urlStr === BASE_URL + "/_emdash/api/setup/status") { statusCalls += 1; return envelope({ step: "complete" }); }
    if (urlStr === BASE_URL + "/_emdash/api/auth/me") return envelope({ role: 50, id: TEST_ADMIN_ID });
    if (urlStr === BASE_URL + "/_emdash/api/admin/api-tokens") return envelope({ items: [{ name: "tok", scopes: ["admin"] }] });
    if (urlStr.startsWith(BASE_URL + "/_emdash/api/admin/users")) return envelope({ items: [{ id: TEST_ADMIN_ID, role: 50 }] });
    if (urlStr === BASE_URL + "/_emdash/api/manifest") return envelope({ collections: { pages: {}, site: {} } });
    if (urlStr === BASE_URL + "/_emdash/api/setup/admin" && init?.method === "POST") {
      return new Response(JSON.stringify({ success: false, error: { code: "SETUP_COMPLETE" } }), { status: 400 });
    }
    if (urlStr === BASE_URL + "/_emdash/admin") return new Response("", { status: 302, headers: { Location: "/_emdash/admin/login" } });
    if (urlStr === BASE_URL + "/") return new Response("<html><title>ok</title></html>", { status: 200, headers: { "content-type": "text/html" } });
    return new Response("placeholder", { status: 200, headers: { "x-launch-placeholder": "x" } });
  }) as unknown as typeof globalThis.fetch;
  const record: GateRecord = {
    plan: { kind: "worker", workerTag: TEST_WORKER_TAG, adminEmail: ADMIN_EMAIL, baseUrl: BASE_URL },
    app_ids: ["app-1"], token_id: TOKEN_ID, created_at: new Date().toISOString(),
    proofs: { prove: null, close: null }, closed_at: null,
  };
  const depsLaunch = {
    runEmdashPreflight: async () => { order.push("runEmdashPreflight"); return { workers_paid: true, images_paid: true, sender_domain: "mail.rec.invalid", secret_envs: [], wrangler_version: "4.0.0", d1_count: 1 }; },
    openGate: async (_client: CfRestClient, _plan: unknown, recordPath: string) => {
      order.push("openGate");
      await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
      return { record, credentials: { clientId: TEST_ACCESS_ID, clientSecret: TEST_ACCESS_SECRET } };
    },
    proveGate: async (rec: GateRecord, _credentials: AccessCredentials, _recordPath: string) => {
      order.push("proveGate");
      const proof = { checks: [
        { url: BASE_URL + "/", method: "GET", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" as const },
        { url: BASE_URL + "/_emdash/admin/setup", method: "GET", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" as const },
        { url: BASE_URL + "/_emdash/api/setup/admin", method: "POST", authed: false, status: 302, location_host: "team.cloudflareaccess.com", verdict: "gated" as const },
        { url: BASE_URL + "/", method: "GET", authed: true, status: 200, location_host: null, verdict: "passed" as const },
      ], proved_at: new Date().toISOString() };
      rec.proofs.prove = proof;
      return proof;
    },
    closeGate: async (_client: CfRestClient, rec: GateRecord, recordPath: string) => {
      order.push("closeGate");
      rec.closed_at = new Date().toISOString();
      await writeFile(recordPath, JSON.stringify(rec, null, 2) + "\n");
      return { app_ids_absent: rec.app_ids, token_absent: true, closed_at: rec.closed_at };
    },
    runPrep: async () => { order.push("runPrep"); return {}; },
    commitExactFiles: async () => TEST_COMMIT,
    listHeadFiles: async () => [],
    runBringUp: async () => { order.push("runBringUp"); return {}; },
    runSiteImport: async () => ({
      operationId: "op-1", state: "complete", packageDigest: "pkg", planDigest: "plan",
      verification: "verified", receiptDigestValid: true, logicalDigest: "logic",
      counts: {}, completedAt: new Date().toISOString(), principals: [], principalMappings: {},
      firstAnalyzeArgv: [], mappedAnalyzeArgv: null, confirmArgv: [], plan: {}, receipt: {}, resolvedEntries: [],
    }),
    claimSetup: async () => { order.push("claimSetup"); return { token: TEST_TOKEN, adminId: TEST_ADMIN_ID }; },
    createCfRestClient: () => stubClientForRerun(TOKEN_ID),
    fetch: fetchImpl,
    sleep: async () => {},
  };
  await runLaunch(
    {
      projectRoot: fixture.projectRoot,
      registryPath: fixture.registryPath,
      deployConfigPath: fixture.deployConfigPath,
      evidenceDir: fixture.evidenceDir,
      handoffDir: fixture.handoffDir,
      conversionReceiptPath: fixture.conversionReceiptPath,
    },
    depsLaunch as never,
  );
  expect(order).not.toContain("claimSetup");
  expect(statusCalls).toBe(0);
  const launchJson = JSON.parse(await readFile(fixture.launchJsonPath, "utf8")) as LaunchJson;
  expect(launchJson.claim?.skipped).toBe(true);
  expect(launchJson.claim?.adminId).toBe(TEST_ADMIN_ID);
});
