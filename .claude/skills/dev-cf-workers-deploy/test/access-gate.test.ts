import { afterEach, expect, test } from "bun:test";
import { inspect } from "node:util";
import { dump } from "js-yaml";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  accessHeaders,
  closeGate,
  emdashHeadersValue,
  openGate,
  pathFreezePlan,
  proveGate,
  workerGatePlan,
  type AccessCredentials,
  type GatePlan,
  type GateProof,
  type GateRecord,
} from "../scripts/libraries/access-gate";
import { DeployHalt } from "../scripts/libraries/halt-codes";
import { runCheck, runClose } from "../scripts/run-access-gate";
import { createCfRestClient, type AccessAppInput, type AccessInlinePolicy, type CfRestClient } from "../scripts/libraries/cf-rest";
import type { ProjectDeployConfig, ResolvedCloudflareAccount } from "../scripts/libraries/contracts";
import { validateWithSchema } from "../scripts/libraries/json-schema";

const originalFetch = globalThis.fetch;
type FetchInput = Parameters<typeof fetch>[0];
type FetchInit = Parameters<typeof fetch>[1];

const SKILL_DIR = path.join(".claude", "skills", "dev-cf-workers-deploy");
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

const ADMIN_EMAIL = "admin@tamdoma.test";
const FAKE_CLIENT_ID = "fake-client-id-00112233";
const FAKE_CLIENT_SECRET = "fake-client-secret-0011223344556677";

const projectConfig = (postGoLive: "keep_enabled" | "disable_after_config_sync"): ProjectDeployConfig => ({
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
    workers_dev_post_go_live: postGoLive,
    runtime: "emdash",
  },
  builds: {},
  go_live: { durability_model: "config_declared" },
});

const captureHalt = async (run: () => Promise<unknown> | unknown): Promise<DeployHalt> => {
  try {
    await run();
  } catch (error) {
    if (error instanceof DeployHalt) return error;
    throw error;
  }
  throw new Error("expected DeployHalt, call succeeded");
};

type GateCalls = {
  tokenInputs: Array<{ name: string; duration: string }>;
  appInputs: AccessAppInput[];
  createdApps: Array<{ id: string; input: AccessAppInput }>;
  appGets: string[];
  appDeletes: string[];
  tokenDeletes: string[];
  appLists: number;
  tokenLists: number;
};

const gateCalls = (): GateCalls => ({
  tokenInputs: [],
  appInputs: [],
  createdApps: [],
  appGets: [],
  appDeletes: [],
  tokenDeletes: [],
  appLists: 0,
  tokenLists: 0,
});

const unexpectedCall = (name: string): (() => Promise<never>) => async () => {
  throw new Error(`unexpected ${name}`);
};

const gateClient = (
  calls: GateCalls,
  overrides: Partial<CfRestClient> = {},
): CfRestClient => ({
  connectRepository: unexpectedCall("connectRepository"),
  listBuildTokens: unexpectedCall("listBuildTokens"),
  listWorkerScripts: unexpectedCall("listWorkerScripts"),
  listDeployments: unexpectedCall("listDeployments"),
  listWorkerTriggers: unexpectedCall("listWorkerTriggers"),
  listWorkerBuilds: unexpectedCall("listWorkerBuilds"),
  listWorkerDomains: unexpectedCall("listWorkerDomains"),
  createBuildTrigger: unexpectedCall("createBuildTrigger"),
  setTriggerBuildVariables: unexpectedCall("setTriggerBuildVariables"),
  setTriggerBuildEnvironment: unexpectedCall("setTriggerBuildEnvironment"),
  deleteBuildTrigger: unexpectedCall("deleteBuildTrigger"),
  listD1Databases: unexpectedCall("listD1Databases"),
  listR2Buckets: unexpectedCall("listR2Buckets"),
  listKvNamespaces: unexpectedCall("listKvNamespaces"),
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
  createAccessServiceToken: async (name, duration) => {
    calls.tokenInputs.push({ name, duration });
    return { id: "token-1", client_id: FAKE_CLIENT_ID, client_secret: FAKE_CLIENT_SECRET };
  },
  deleteAccessServiceToken: async (id) => {
    calls.tokenDeletes.push(id);
  },
  createAccessApp: async (input) => {
    calls.appInputs.push(input);
    const created = { id: `app-${calls.appInputs.length}`, input };
    calls.createdApps.push(created);
    return { id: created.id };
  },
  getAccessApp: async (id) => {
    calls.appGets.push(id);
    const created = calls.createdApps.find((entry) => entry.id === id);
    if (!created) throw new Error(`unexpected getAccessApp ${id}`);
    return {
      id,
      destinations: created.input.destinations,
      policies: created.input.policies,
    };
  },
  deleteAccessApp: async (id) => {
    calls.appDeletes.push(id);
  },
  listAccessApps: async () => {
    calls.appLists += 1;
    return [];
  },
  listAccessServiceTokens: async () => {
    calls.tokenLists += 1;
    return [];
  },
  ...overrides,
});

type ProbeSpec = { status: number; location?: string };

type ProbeCall = { method: string; url: string; headers: Record<string, string> };

const gateFetch = (
  calls: ProbeCall[],
  handler: (call: ProbeCall) => ProbeSpec,
): typeof fetch => {
  const implementation = async (input: FetchInput, init?: FetchInit): Promise<Response> => {
    const call: ProbeCall = {
      method: init?.method ?? "GET",
      url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
    };
    calls.push(call);
    const spec = handler(call);
    return new Response("", {
      status: spec.status,
      headers: spec.location === undefined ? {} : { Location: spec.location },
    });
  };
  return Object.assign(implementation, { preconnect: originalFetch.preconnect });
};

const noSleep = async (ms: number): Promise<void> => {
  if (ms < 0) throw new Error("negative sleep");
};

const recordPath = async (): Promise<string> => {
  const dir = await mkdtemp(path.join(tmpdir(), "access-gate-test-"));
  return path.join(dir, "access-gate.json");
};

const WORKER_PLAN = workerGatePlan("worker-tag-1", ADMIN_EMAIL, "https://emdash-fixture.tamdoma.workers.dev");
const PATHS_PLAN = pathFreezePlan(
  "www.emdash-fixture.test",
  ["/_emdash/admin", "/_emdash/api"],
  ["/_emdash/api/media/file"],
  ADMIN_EMAIL,
  projectConfig("disable_after_config_sync"),
);

const allowPolicy = (email: string): AccessInlinePolicy => ({
  name: "gate-admin",
  decision: "allow",
  include: [{ email: { email } }],
});

const tokenPolicy = (tokenId: string): AccessInlinePolicy => ({
  name: "gate-service-token",
  decision: "non_identity",
  include: [{ service_token: { token_id: tokenId } }],
});

const bypassPolicy: AccessInlinePolicy = {
  name: "gate-bypass",
  decision: "bypass",
  include: [{ everyone: {} }],
};

const openRecord = (plan: GatePlan): GateRecord => ({
  plan,
  app_ids: ["app-1", "app-2"],
  token_id: "token-1",
  created_at: "2026-09-30T00:00:00.000Z",
  proofs: { prove: null, close: null },
  closed_at: null,
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("workerGatePlan carries the worker tag, email, and probe base", () => {
  expect(workerGatePlan("worker-tag-1", ADMIN_EMAIL, "https://w.test/")).toEqual({
    kind: "worker",
    workerTag: "worker-tag-1",
    adminEmail: ADMIN_EMAIL,
    baseUrl: "https://w.test/",
  });
});

test("workerGatePlan halts on an empty admin email before any call", () => {
  const error = (() => {
    try {
      workerGatePlan("worker-tag-1", "", "https://w.test/");
    } catch (caught) {
      return caught;
    }
    return null;
  })();
  expect(error).toBeInstanceOf(DeployHalt);
  expect((error as DeployHalt).code).toBe("INVALID_CONFIG");
});

test("pathFreezePlan defaults publicProbes to the site root", () => {
  const plan = pathFreezePlan(
    "www.emdash-fixture.test",
    ["/_emdash/admin"],
    [],
    ADMIN_EMAIL,
    projectConfig("disable_after_config_sync"),
  );
  expect(plan).toEqual({
    kind: "paths",
    host: "www.emdash-fixture.test",
    allowPaths: ["/_emdash/admin"],
    bypassPaths: [],
    adminEmail: ADMIN_EMAIL,
    publicProbes: ["/"],
  });
});

const captureSyncHalt = (run: () => unknown): DeployHalt => {
  try {
    run();
  } catch (error) {
    if (error instanceof DeployHalt) return error;
    throw error;
  }
  throw new Error("expected DeployHalt, call succeeded");
};

test("pathFreezePlan halts ACCESS_FREEZE_WORKERS_DEV_ENABLED when workers.dev stays enabled", () => {
  const error = captureSyncHalt(() =>
    pathFreezePlan("www.emdash-fixture.test", ["/_emdash/admin"], [], ADMIN_EMAIL, projectConfig("keep_enabled")),
  );
  expect(error.code).toBe("ACCESS_FREEZE_WORKERS_DEV_ENABLED");
});

test("pathFreezePlan halts on an empty admin email before any call", () => {
  const error = captureSyncHalt(() =>
    pathFreezePlan("www.emdash-fixture.test", ["/_emdash/admin"], [], "", projectConfig("disable_after_config_sync")),
  );
  expect(error.code).toBe("INVALID_CONFIG");
});

test("openGate worker plan creates the token then one worker app and records each step", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const recordFile = await recordPath();
  const { record, credentials } = await openGate(client, WORKER_PLAN, recordFile);

  expect(calls.tokenInputs).toEqual([{ name: expect.stringContaining("emdash"), duration: "8760h" }]);
  expect(calls.appInputs).toHaveLength(1);
  const input = calls.appInputs[0];
  expect(input.type).toBe("self_hosted");
  expect(input.session_duration).toBe("24h");
  expect(input.destinations).toEqual([{ type: "worker", worker_id: "worker-tag-1" }]);
  expect(input.policies).toEqual([allowPolicy(ADMIN_EMAIL), tokenPolicy("token-1")]);
  expect(calls.appGets).toEqual(["app-1"]);
  expect(record.token_id).toBe("token-1");
  expect(record.app_ids).toEqual(["app-1"]);
  expect(record.plan).toEqual(WORKER_PLAN);
  expect(record.proofs).toEqual({ prove: null, close: null });
  expect(record.closed_at).toBeNull();
  expect(credentials).toEqual({ clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET });
  const written = JSON.parse(await readFile(recordFile, "utf8")) as GateRecord;
  expect(written).toEqual(record);
});

test("openGate paths plan creates one allow app per path plus one bypass app per path", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const recordFile = await recordPath();
  const { record } = await openGate(client, PATHS_PLAN, recordFile);

  expect(calls.appInputs).toHaveLength(3);
  expect(calls.appInputs[0].type).toBe("self_hosted");
  expect(calls.appInputs[0].destinations).toEqual([{ type: "public", uri: "www.emdash-fixture.test/_emdash/admin" }]);
  expect(calls.appInputs[0].policies).toEqual([allowPolicy(ADMIN_EMAIL), tokenPolicy("token-1")]);
  expect(calls.appInputs[0].session_duration).toBe("24h");
  expect(calls.appInputs[1].destinations).toEqual([{ type: "public", uri: "www.emdash-fixture.test/_emdash/api" }]);
  expect(calls.appInputs[1].policies).toEqual([allowPolicy(ADMIN_EMAIL), tokenPolicy("token-1")]);
  expect(calls.appInputs[2].destinations).toEqual([{ type: "public", uri: "www.emdash-fixture.test/_emdash/api/media/file" }]);
  expect(calls.appInputs[2].policies).toEqual([bypassPolicy]);
  expect(calls.appInputs[2].session_duration).toBe("24h");
  expect(calls.appGets).toEqual(["app-1", "app-2", "app-3"]);
  expect(record.app_ids).toEqual(["app-1", "app-2", "app-3"]);
});

test("openGate halts ACCESS_GATE_ALREADY_OPEN on an unclosed record before any call", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const recordFile = await recordPath();
  await writeFile(recordFile, JSON.stringify(openRecord(WORKER_PLAN)));
  const error = await captureHalt(() => openGate(client, WORKER_PLAN, recordFile));
  expect(error.code).toBe("ACCESS_GATE_ALREADY_OPEN");
  expect(calls.tokenInputs).toHaveLength(0);
  expect(calls.appInputs).toHaveLength(0);
});

test("openGate already-open message names gate-close-recovery", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const recordFile = await recordPath();
  await writeFile(recordFile, JSON.stringify(openRecord(WORKER_PLAN)));
  const error = await captureHalt(() => openGate(client, WORKER_PLAN, recordFile));
  expect(error.code).toBe("ACCESS_GATE_ALREADY_OPEN");
  expect(error.message).toContain("gate-close-recovery");
  expect(calls.tokenInputs).toHaveLength(0);
  expect(calls.appInputs).toHaveLength(0);
});

test("openGate proceeds when the existing record is closed", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const recordFile = await recordPath();
  const closed: GateRecord = { ...openRecord(WORKER_PLAN), closed_at: "2026-09-30T01:00:00.000Z" };
  await writeFile(recordFile, JSON.stringify(closed));
  const { record } = await openGate(client, WORKER_PLAN, recordFile);
  expect(record.app_ids).toEqual(["app-1"]);
});

test("openGate halts ACCESS_READBACK_MISMATCH when a read-back differs", async () => {
  const calls = gateCalls();
  const client = gateClient(calls, {
    getAccessApp: async (id) => ({ id, destinations: [{ type: "public", uri: "other.test" }], policies: [bypassPolicy] }),
  });
  const recordFile = await recordPath();
  const error = await captureHalt(() => openGate(client, WORKER_PLAN, recordFile));
  expect(error.code).toBe("ACCESS_READBACK_MISMATCH");
});

test("openGate accepts a read-back destination with reordered keys and extra API fields", async () => {
  const calls = gateCalls();
  const client = gateClient(calls, {
    getAccessApp: async (id) => ({
      id,
      destinations: [JSON.parse('{"worker_id":"worker-tag-1","type":"worker","status":"active"}')],
      policies: [allowPolicy(ADMIN_EMAIL), tokenPolicy("token-1")],
    }),
  });
  const recordFile = await recordPath();
  const { record } = await openGate(client, WORKER_PLAN, recordFile);
  expect(record.app_ids).toEqual(["app-1"]);
});

test("proveGate worker plan records the four N4 probes with manual redirects", async () => {
  const calls: ProbeCall[] = [];
  const fetch = gateFetch(calls, (call) =>
    call.headers["cf-access-client-id"] === undefined && !call.url.endsWith("/x")
      ? { status: 302, location: "https://tamdoma.cloudflareaccess.com/cdn-cgi/access/login" }
      : { status: 200 },
  );
  const record = openRecord(WORKER_PLAN);
  const credentials: AccessCredentials = { clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET };
  const proof = await proveGate(record, credentials, await recordPath(), { fetch, sleep: noSleep });

  expect(proof.checks).toEqual([
    { url: "https://emdash-fixture.tamdoma.workers.dev/", method: "GET", authed: false, status: 302, location_host: "tamdoma.cloudflareaccess.com", verdict: "gated" },
    { url: "https://emdash-fixture.tamdoma.workers.dev/_emdash/admin/setup", method: "GET", authed: false, status: 302, location_host: "tamdoma.cloudflareaccess.com", verdict: "gated" },
    { url: "https://emdash-fixture.tamdoma.workers.dev/_emdash/api/setup/admin", method: "POST", authed: false, status: 302, location_host: "tamdoma.cloudflareaccess.com", verdict: "gated" },
    { url: "https://emdash-fixture.tamdoma.workers.dev/", method: "GET", authed: true, status: 200, location_host: null, verdict: "passed" },
  ]);
  expect(calls).toHaveLength(4);
  expect(calls[3].headers["cf-access-client-id"]).toBe(FAKE_CLIENT_ID);
  expect(calls[3].headers["cf-access-client-secret"]).toBe(FAKE_CLIENT_SECRET);
  expect(record.proofs.prove).toEqual(proof);
});

test("proveGate polls gated expectations up to six attempts", async () => {
  const calls: ProbeCall[] = [];
  let rootAttempts = 0;
  const fetch = gateFetch(calls, (call) => {
    if (call.url.endsWith(".workers.dev/") && call.method === "GET" && call.headers["cf-access-client-id"] === undefined) {
      rootAttempts += 1;
      return rootAttempts < 3 ? { status: 200 } : { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" };
    }
    if (call.headers["cf-access-client-id"] === undefined) {
      return { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" };
    }
    return { status: 200 };
  });
  const sleeps: number[] = [];
  const proof = await proveGate(openRecord(WORKER_PLAN), { clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET }, await recordPath(), {
    fetch,
    sleep: async (ms) => {
      sleeps.push(ms);
    },
  });
  expect(rootAttempts).toBe(3);
  expect(sleeps).toHaveLength(2);
  expect(proof.checks.filter((check) => check.url.endsWith("workers.dev/") && !check.authed)).toHaveLength(3);
});

test("proveGate halts ACCESS_PROOF_FAILED when a gated expectation never gates", async () => {
  const calls: ProbeCall[] = [];
  const fetch = gateFetch(calls, () => ({ status: 200 }));
  const recordFile = await recordPath();
  const error = await captureHalt(() =>
    proveGate(openRecord(WORKER_PLAN), { clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET }, recordFile, { fetch, sleep: noSleep }),
  );
  expect(error.code).toBe("ACCESS_PROOF_FAILED");
  expect(calls.filter((call) => call.url === "https://emdash-fixture.tamdoma.workers.dev/")).toHaveLength(6);
});

test("proveGate paths plan checks allow gated, bypass and public pass, authed pass", async () => {
  const calls: ProbeCall[] = [];
  const fetch = gateFetch(calls, (call) => {
    const authed = call.headers["cf-access-client-id"] !== undefined;
    if (authed) return { status: 200 };
    const pathname = call.url.replace("https://", "");
    if (pathname.includes("/_emdash/api/media/file")) return { status: 200 };
    if (pathname.endsWith(".test/") ) return { status: 200 };
    return { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" };
  });
  const proof = await proveGate(openRecord(PATHS_PLAN), { clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET }, await recordPath(), {
    fetch,
    sleep: noSleep,
  });
  const authed = proof.checks.filter((check) => check.authed);
  const anonymous = proof.checks.filter((check) => !check.authed);
  expect(anonymous.map((check) => [check.method, check.url.replace("https://", ""), check.verdict])).toEqual([
    ["GET", "www.emdash-fixture.test/_emdash/admin", "gated"],
    ["GET", "www.emdash-fixture.test/_emdash/api", "gated"],
    ["GET", "www.emdash-fixture.test/_emdash/api/media/file", "passed"],
    ["GET", "www.emdash-fixture.test/_emdash/api/media/file/x", "passed"],
    ["GET", "www.emdash-fixture.test/", "passed"],
    ["GET", "www.emdash-fixture.test/_emdash/api/manifest", "gated"],
    ["POST", "www.emdash-fixture.test/_emdash/api/content/pages", "gated"],
  ]);
  expect(authed.map((check) => [check.url, check.verdict])).toEqual([
    ["https://www.emdash-fixture.test/_emdash/admin", "passed"],
    ["https://www.emdash-fixture.test/_emdash/api/health", "passed"],
  ]);
});

test.each([401, 403, 404])(
  "proveGate paths plan authed probes fail ACCESS_PROOF_FAILED on %i",
  async (authedStatus: number): Promise<void> => {
    const calls: ProbeCall[] = [];
    const fetch = gateFetch(calls, (call) => {
      const authed = call.headers["cf-access-client-id"] !== undefined;
      if (authed) return { status: authedStatus };
      const pathname = call.url.replace("https://", "");
      if (pathname.includes("/_emdash/api/media/file")) return { status: 200 };
      if (pathname.endsWith(".test/")) return { status: 200 };
      return { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" };
    });
    const recordFile = await recordPath();
    const error = await captureHalt(() =>
      proveGate(openRecord(PATHS_PLAN), { clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET }, recordFile, { fetch, sleep: noSleep }),
    );
    expect(error.code).toBe("ACCESS_PROOF_FAILED");
    expect(error.context.status).toBe(authedStatus);
  },
);

test("proveGate paths plan authed probe fails ACCESS_PROOF_FAILED on the Access 302", async () => {
  const calls: ProbeCall[] = [];
  const fetch = gateFetch(calls, (call) => {
    const authed = call.headers["cf-access-client-id"] !== undefined;
    if (authed) return { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" };
    const pathname = call.url.replace("https://", "");
    if (pathname.includes("/_emdash/api/media/file")) return { status: 200 };
    if (pathname.endsWith(".test/")) return { status: 200 };
    return { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" };
  });
  const recordFile = await recordPath();
  const error = await captureHalt(() =>
    proveGate(openRecord(PATHS_PLAN), { clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET }, recordFile, { fetch, sleep: noSleep }),
  );
  expect(error.code).toBe("ACCESS_PROOF_FAILED");
  const authedAttempts = calls.filter((call) => call.headers["cf-access-client-id"] !== undefined);
  expect(authedAttempts).toHaveLength(6);
  expect(authedAttempts.every((call) => call.url.endsWith("/_emdash/admin"))).toBe(true);
});

test("proveGate writes the record file with proofs.prove and no close before returning", async () => {
  const calls: ProbeCall[] = [];
  const fetch = gateFetch(calls, (call) =>
    call.headers["cf-access-client-id"] === undefined
      ? { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" }
      : { status: 200 },
  );
  const recordFile = await recordPath();
  const record = openRecord(WORKER_PLAN);
  const proof = await proveGate(record, { clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET }, recordFile, { fetch, sleep: noSleep });
  const written = JSON.parse(await readFile(recordFile, "utf8")) as GateRecord;
  expect(written.proofs.prove).toEqual(proof);
  expect(written.proofs.close).toBeNull();
  expect(written.closed_at).toBeNull();
});

test("closeGate deletes apps then the token and writes closed_at after list proof", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const recordFile = await recordPath();
  const proof: GateProof = { checks: [], proved_at: "2026-09-30T00:10:00.000Z" };
  const record: GateRecord = { ...openRecord(WORKER_PLAN), proofs: { prove: proof, close: null } };
  const closure = await closeGate(client, record, recordFile);

  expect(calls.appDeletes).toEqual(["app-1", "app-2"]);
  expect(calls.tokenDeletes).toEqual(["token-1"]);
  expect(calls.appLists).toBe(1);
  expect(calls.tokenLists).toBe(1);
  expect(closure.app_ids_absent).toEqual(["app-1", "app-2"]);
  expect(closure.token_absent).toBe(true);
  const written = JSON.parse(await readFile(recordFile, "utf8")) as GateRecord;
  expect(written.closed_at).toBe(closure.closed_at);
  expect(written.proofs).toEqual({ prove: proof, close: closure });
});

test("closeGate tolerates a not-found delete and still proves absence by list", async () => {
  const calls = gateCalls();
  const client = gateClient(calls, {
    deleteAccessApp: async (id) => {
      calls.appDeletes.push(id);
      throw new DeployHalt("ACCESS_DELETE_UNPROVEN", "access app not found", "access-gate", { status: 404 });
    },
  });
  const recordFile = await recordPath();
  const closure = await closeGate(client, openRecord(WORKER_PLAN), recordFile);
  expect(calls.appDeletes).toEqual(["app-1", "app-2"]);
  expect(closure.app_ids_absent).toEqual(["app-1", "app-2"]);
});

test("closeGate halts ACCESS_DELETE_UNPROVEN when an app id still lists", async () => {
  const calls = gateCalls();
  const client = gateClient(calls, { listAccessApps: async () => [{ id: "app-2" }] });
  const recordFile = await recordPath();
  const error = await captureHalt(() => closeGate(client, openRecord(WORKER_PLAN), recordFile));
  expect(error.code).toBe("ACCESS_DELETE_UNPROVEN");
});

test("closeGate halts ACCESS_DELETE_UNPROVEN when the token id still lists", async () => {
  const calls = gateCalls();
  const client = gateClient(calls, { listAccessServiceTokens: async () => [{ id: "token-1" }] });
  const recordFile = await recordPath();
  const error = await captureHalt(() => closeGate(client, openRecord(WORKER_PLAN), recordFile));
  expect(error.code).toBe("ACCESS_DELETE_UNPROVEN");
});

test("accessHeaders emits the two CF-Access headers; emdashHeadersValue newline-joins them", () => {
  const credentials: AccessCredentials = { clientId: FAKE_CLIENT_ID, clientSecret: FAKE_CLIENT_SECRET };
  expect(accessHeaders(credentials)).toEqual({
    "CF-Access-Client-Id": FAKE_CLIENT_ID,
    "CF-Access-Client-Secret": FAKE_CLIENT_SECRET,
  });
  expect(emdashHeadersValue(credentials)).toBe(
    `CF-Access-Client-Id: ${FAKE_CLIENT_ID}\nCF-Access-Client-Secret: ${FAKE_CLIENT_SECRET}`,
  );
});

test("credentials never leak into the record, proof, or captured logs", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const recordFile = await recordPath();
  const logged: string[] = [];
  const originalLog = console.log;
  const originalError = console.error;
  const originalStdoutWrite = process.stdout.write.bind(process.stdout);
  const originalStderrWrite = process.stderr.write.bind(process.stderr);
  console.log = (...args: unknown[]) => {
    logged.push(args.map(String).join(" "));
  };
  console.error = (...args: unknown[]) => {
    logged.push(args.map(String).join(" "));
  };
  process.stdout.write = ((chunk: unknown) => {
    logged.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: unknown) => {
    logged.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;

  try {
    const { record, credentials } = await openGate(client, PATHS_PLAN, recordFile);
    const probes: ProbeCall[] = [];
    const fetch = gateFetch(probes, (call) =>
      call.headers["cf-access-client-id"] === undefined && !call.url.includes("/media/file") && !call.url.endsWith(".test/")
        ? { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" }
        : { status: 200 },
    );
    const proof = await proveGate(record, credentials, recordFile, { fetch, sleep: noSleep });
    record.proofs.prove = proof;

    expect(inspect(credentials)).not.toContain(FAKE_CLIENT_ID);
    expect(inspect(credentials)).not.toContain(FAKE_CLIENT_SECRET);
    expect(JSON.stringify(credentials)).not.toContain(FAKE_CLIENT_ID);
    expect(JSON.stringify(credentials)).not.toContain(FAKE_CLIENT_SECRET);
    expect(JSON.stringify(record)).not.toContain(FAKE_CLIENT_ID);
    expect(JSON.stringify(record)).not.toContain(FAKE_CLIENT_SECRET);
    expect(JSON.stringify(proof)).not.toContain(FAKE_CLIENT_ID);
    expect(JSON.stringify(proof)).not.toContain(FAKE_CLIENT_SECRET);
    expect(await readFile(recordFile, "utf8")).not.toContain(FAKE_CLIENT_ID);
    expect(await readFile(recordFile, "utf8")).not.toContain(FAKE_CLIENT_SECRET);
    for (const line of logged) {
      expect(line).not.toContain(FAKE_CLIENT_ID);
      expect(line).not.toContain(FAKE_CLIENT_SECRET);
    }
  } finally {
    console.log = originalLog;
    console.error = originalError;
    process.stdout.write = originalStdoutWrite;
    process.stderr.write = originalStderrWrite;
  }
});


const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

const writeCliFixtures = async (dir: string): Promise<{ projectConfigPath: string; registryPath: string }> => {
  const base = projectConfig("disable_after_config_sync");
  const { runtime: _dropped, ...workerWithoutRuntime } = base.worker;
  const schemaConfig = { ...base, worker: workerWithoutRuntime };
  const projectConfigPath = path.join(dir, "deploy.yaml");
  const registryPath = path.join(dir, "deploy-accounts.yaml");
  await writeFile(projectConfigPath, dump(schemaConfig));
  await writeFile(registryPath, dump({
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "U4_CF_ACCOUNT_ID",
        cf_api_token_env: "U4_CF_API_TOKEN",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
      },
    ],
  }));
  return { projectConfigPath, registryPath };
};

test("runAccessGate close deletes the recorded ids, proves absence by list, and needs no credentials", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const apiTokens: string[] = [];
  const dir = await mkdtemp(path.join(tmpdir(), "access-gate-cli-"));
  const { projectConfigPath, registryPath } = await writeCliFixtures(dir);
  process.env.U4_CF_ACCOUNT_ID = "account-1";
  process.env.U4_CF_API_TOKEN = "token-1";
  const recordFile = path.join(dir, "access-gate.json");
  await writeFile(recordFile, JSON.stringify(openRecord(WORKER_PLAN)));

  const result = await runClose(
    { projectConfigPath, registryPath },
    { createClient: (account) => { apiTokens.push(account.resolved_api_token); return client; } },
  );

  expect(result.recordPath).toBe(recordFile);
  expect(result.record.closed_at).not.toBeNull();
  expect(calls.appDeletes).toEqual(["app-1", "app-2"]);
  expect(calls.tokenDeletes).toEqual(["token-1"]);
  expect(calls.appLists).toBe(1);
  expect(calls.tokenLists).toBe(1);
  expect(apiTokens).toEqual(["token-1"]);
  const written = JSON.parse(await readFile(recordFile, "utf8")) as GateRecord;
  expect(written.closed_at).toBe(result.record.closed_at);
  expect(written.proofs.close).toEqual(result.record.proofs.close);
});

test("runCheck writes the proof to the gate record before deleting the app", async (): Promise<void> => {
  const dir: string = await mkdtemp(path.join(tmpdir(), "access-gate-cli-"));
  try {
    const { projectConfigPath, registryPath } = await writeCliFixtures(dir);
    process.env.U4_CF_ACCOUNT_ID = "account-1";
    process.env.U4_CF_API_TOKEN = "token-1";
    process.env.U4_ADMIN_EMAIL = ADMIN_EMAIL;
    const recordFile: string = path.join(dir, "access-gate.json");
    const calls: GateCalls = gateCalls();
    const client: CfRestClient = gateClient(calls, {
      listWorkerScripts: async () => [{ id: "emdash-fixture", tag: "worker-tag-1" }],
      deleteAccessApp: async (id: string): Promise<void> => {
        const written: GateRecord = JSON.parse(await readFile(recordFile, "utf8")) as GateRecord;
        expect(written.proofs.prove).not.toBeNull();
        expect(written.proofs.close).toBeNull();
        expect(written.closed_at).toBeNull();
        calls.appDeletes.push(id);
      },
    });
    const fetch: typeof globalThis.fetch = gateFetch([], (call) =>
      call.headers["cf-access-client-id"] === undefined
        ? { status: 302, location: "https://tamdoma.cloudflareaccess.com/login" }
        : { status: 200 },
    );

    await runCheck(
      {
        plan: "worker",
        adminEmailEnv: "U4_ADMIN_EMAIL",
        allow: [],
        bypass: [],
        projectRoot: dir,
        projectConfigPath,
        registryPath,
      },
      { createClient: () => client, fetch },
    );

    expect(calls.appDeletes).toEqual(["app-1"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("runCheck halts on an empty --admin-email-env value before any fetch call", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "access-gate-cli-"));
  const { projectConfigPath, registryPath } = await writeCliFixtures(dir);
  process.env.U4_ADMIN_EMAIL = "";
  const calls: ProbeCall[] = [];
  const fetch = gateFetch(calls, () => ({ status: 200 }));

  const error = await captureHalt(() =>
    runCheck(
      {
        plan: "worker",
        adminEmailEnv: "U4_ADMIN_EMAIL",
        allow: [],
        bypass: [],
        projectRoot: dir,
        projectConfigPath,
        registryPath,
      },
      {
        createClient: () => { throw new Error("unexpected client creation"); },
        fetch,
      },
    ),
  );

  expect(error.code).toBe("INVALID_CONFIG");
  expect(calls).toHaveLength(0);
});


type CfFetchCall = { method: string; url: string; body: string | null };

const installCfFetchStub = (
  calls: CfFetchCall[],
  handler: (call: CfFetchCall) => unknown,
): void => {
  const implementation = async (input: FetchInput, init?: FetchInit): Promise<Response> => {
    const call: CfFetchCall = {
      method: init?.method ?? "GET",
      url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      body: init?.body === undefined ? null : String(init.body),
    };
    calls.push(call);
    return new Response(JSON.stringify({ success: true, result: handler(call), errors: [] }), { status: 200 });
  };
  globalThis.fetch = Object.assign(implementation, { preconnect: originalFetch.preconnect });
};

const appEcho = (
  mutate?: (result: { id: string; destinations: AccessAppInput["destinations"]; policies: unknown }) => void,
): ((call: CfFetchCall) => unknown) => {
  const inputs: AccessAppInput[] = [];
  return (call) => {
    if (call.method === "POST" && call.url.endsWith("/access/service_tokens")) {
      return { id: "token-1", client_id: FAKE_CLIENT_ID, client_secret: FAKE_CLIENT_SECRET };
    }
    if (call.method === "POST" && call.url.endsWith("/access/apps")) {
      inputs.push(JSON.parse(call.body ?? "{}") as AccessAppInput);
      return { id: `app-${inputs.length}` };
    }
    if (call.method === "GET" && call.url.includes("/access/apps/")) {
      const id = call.url.slice(call.url.lastIndexOf("/") + 1);
      const input = inputs[Number(id.slice(4)) - 1];
      const result: { id: string; destinations: AccessAppInput["destinations"]; policies: unknown } = {
        id,
        destinations: input.destinations,
        policies: input.policies,
      };
      if (mutate !== undefined) mutate(result);
      return result;
    }
    throw new Error(`unexpected ${call.method} ${call.url}`);
  };
};

test("openGate accepts a read-back echo of the full authorization rules plus API metadata", async () => {
  const calls: CfFetchCall[] = [];
  installCfFetchStub(calls, appEcho((result) => {
    result.policies = (result.policies as AccessInlinePolicy[]).map((policy) => ({ ...policy, id: "policy-meta", created_at: "2026-09-30T00:00:00Z" }));
  }));
  const client = createCfRestClient(REST_ACCOUNT, false);
  const { record } = await openGate(client, WORKER_PLAN, await recordPath());
  expect(record.app_ids).toEqual(["app-1"]);
});

test("openGate halts ACCESS_READBACK_MISMATCH when the echo allows a different email", async () => {
  const calls: CfFetchCall[] = [];
  installCfFetchStub(calls, appEcho((result) => {
    const policies = result.policies as Array<{ decision: string; include: Array<{ email?: { email: string } }> }>;
    const allow = policies.find((policy) => policy.decision === "allow");
    if (allow !== undefined && allow.include[0].email !== undefined) allow.include[0].email.email = "intruder@tamdoma.test";
  }));
  const client = createCfRestClient(REST_ACCOUNT, false);
  const recordFile = await recordPath();
  const error = await captureHalt(() => openGate(client, WORKER_PLAN, recordFile));
  expect(error.code).toBe("ACCESS_READBACK_MISMATCH");
});

test("openGate halts ACCESS_READBACK_MISMATCH when the echo references a different token id", async () => {
  const calls: CfFetchCall[] = [];
  installCfFetchStub(calls, appEcho((result) => {
    const policies = result.policies as Array<{ decision: string; include: Array<{ service_token?: { token_id: string } }> }>;
    const tokenRule = policies.find((policy) => policy.decision === "non_identity");
    if (tokenRule !== undefined && tokenRule.include[0].service_token !== undefined) tokenRule.include[0].service_token.token_id = "token-impostor";
  }));
  const client = createCfRestClient(REST_ACCOUNT, false);
  const recordFile = await recordPath();
  const error = await captureHalt(() => openGate(client, WORKER_PLAN, recordFile));
  expect(error.code).toBe("ACCESS_READBACK_MISMATCH");
});

test("closeGate halts ACCESS_DELETE_UNPROVEN when recorded ids surface on a later list page", async () => {
  const pageOne = (prefix: string): Array<{ id: string }> =>
    Array.from({ length: 100 }, (_, index) => ({ id: `${prefix}-filler-${index}` }));
  const calls: CfFetchCall[] = [];
  installCfFetchStub(calls, (call) => {
    const url = new URL(call.url);
    const page = Number(url.searchParams.get("page") ?? "1");
    if (call.method === "DELETE") return {};
    if (url.pathname.endsWith("/access/apps")) return page === 1 ? pageOne("app") : [{ id: "app-2" }];
    if (url.pathname.endsWith("/access/service_tokens")) return page === 1 ? pageOne("token") : [{ id: "token-1" }];
    throw new Error(`unexpected ${call.method} ${call.url}`);
  });
  const client = createCfRestClient(REST_ACCOUNT, false);
  const recordFile = await recordPath();
  const error = await captureHalt(() => closeGate(client, openRecord(WORKER_PLAN), recordFile));
  expect(error.code).toBe("ACCESS_DELETE_UNPROVEN");
  expect(calls.filter((call) => call.url.includes("/access/apps?"))).toHaveLength(2);
  expect(calls.filter((call) => call.url.includes("/access/service_tokens?"))).toHaveLength(2);
});

test("a failed second app create leaves the token id and first app id in the record file", async () => {
  const calls = gateCalls();
  let appIndex = 0;
  const client = gateClient(calls, {
    createAccessApp: async (input) => {
      calls.appInputs.push(input);
      appIndex += 1;
      if (appIndex === 2) throw new DeployHalt("ACCESS_CREATE_FAILED", "simulated second app create failure", "access-gate");
      const created = { id: `app-${appIndex}`, input };
      calls.createdApps.push(created);
      return { id: created.id };
    },
  });
  const recordFile = await recordPath();
  const error = await captureHalt(() => openGate(client, PATHS_PLAN, recordFile));
  expect(error.code).toBe("ACCESS_CREATE_FAILED");
  const written = JSON.parse(await readFile(recordFile, "utf8")) as GateRecord;
  expect(written.token_id).toBe("token-1");
  expect(written.app_ids).toEqual(["app-1"]);
  expect(written.closed_at).toBeNull();
});

test("a failed record rewrite preserves the last complete record", async () => {
  const calls = gateCalls();
  const client = gateClient(calls);
  const dir = await mkdtemp(path.join(tmpdir(), "access-gate-atomic-"));
  const recordFile = path.join(dir, "access-gate.json");
  const { record } = await openGate(client, WORKER_PLAN, recordFile);
  try {
    await chmod(dir, 0o500);
    await expect(closeGate(client, record, recordFile)).rejects.toThrow();
  } finally {
    await chmod(dir, 0o700);
  }
  const preserved = JSON.parse(await readFile(recordFile, "utf8")) as GateRecord;
  expect(preserved.token_id).toBe("token-1");
  expect(preserved.app_ids).toEqual(["app-1"]);
  expect(preserved.closed_at).toBeNull();
  expect(preserved.proofs).toEqual({ prove: null, close: null });
});

test("the committed live paths-check fixture validates against the record schema", async () => {
  const schema = JSON.parse(await readFile(path.join(SKILL_DIR, "data", "access-gate-record.schema.json"), "utf8")) as Record<string, unknown>;
  delete schema.$id;
  const fixture = JSON.parse(await readFile(path.join(SKILL_DIR, "test", "fixtures", "access-gate", "paths-check-record.json"), "utf8")) as unknown;
  expect(validateWithSchema(schema, fixture)).toBe(true);
});
