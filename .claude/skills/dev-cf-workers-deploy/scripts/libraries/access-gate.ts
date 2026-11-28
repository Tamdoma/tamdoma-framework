import { inspect } from "node:util";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { registerSecret } from "../../../_shared/libraries/secret-env";
import { writeJsonAtomic } from "../../../_shared/libraries/atomic-write";
import type { AccessAppInput, AccessAppReadback, AccessDestination, AccessInlinePolicy, CfRestClient } from "./cf-rest";
import type { ProjectDeployConfig } from "./contracts";
import { DeployHalt, halt } from "./halt-codes";

export type AccessCredentials = { clientId: string; clientSecret: string };

export type GatePlan =
  | { kind: "worker"; workerTag: string; adminEmail: string; baseUrl: string }
  | { kind: "paths"; host: string; allowPaths: string[]; bypassPaths: string[]; adminEmail: string; publicProbes: string[] };

export type GateProofCheck = {
  url: string;
  method: string;
  authed: boolean;
  status: number;
  location_host: string | null;
  verdict: "gated" | "passed";
};

export type GateProof = { checks: GateProofCheck[]; proved_at: string };

export type GateClosure = { app_ids_absent: string[]; token_absent: boolean; closed_at: string };

export type GateRecord = {
  plan: GatePlan;
  app_ids: string[];
  token_id: string;
  created_at: string;
  proofs: { prove: GateProof | null; close: GateClosure | null };
  closed_at: string | null;
};

export type ProveDeps = {
  fetch: typeof globalThis.fetch;
  sleep: (milliseconds: number) => Promise<void>;
};

const recordSchema = JSON.parse(
  readFileSync(new URL("../../data/access-gate-record.schema.json", import.meta.url), "utf8"),
) as Record<string, unknown>;
delete recordSchema.$id;

const PHASE = "access-gate";
const SESSION_DURATION = "24h";
const TOKEN_DURATION = "8760h";
const PROVE_ATTEMPTS = 6;
const PROVE_BUDGET_MS = 90_000;
const PROVE_INTERVAL_MS = 15_000;

const requireAdminEmail = (adminEmail: string): void => {
  if (adminEmail.trim().length === 0) halt("INVALID_CONFIG", "admin email must be non-empty", PHASE);
};

export const workerGatePlan = (workerTag: string, adminEmail: string, baseUrl: string): GatePlan => {
  requireAdminEmail(adminEmail);
  return { kind: "worker", workerTag, adminEmail, baseUrl };
};

export const pathFreezePlan = (
  host: string,
  allowPaths: string[],
  bypassPaths: string[],
  adminEmail: string,
  projectConfig: ProjectDeployConfig,
): GatePlan => {
  requireAdminEmail(adminEmail);
  if (projectConfig.worker.workers_dev_post_go_live === "keep_enabled") {
    halt("ACCESS_FREEZE_WORKERS_DEV_ENABLED", "path freeze requires workers.dev disabled after go-live", PHASE);
  }
  return { kind: "paths", host, allowPaths, bypassPaths, adminEmail, publicProbes: ["/"] };
};

export const accessHeaders = (credentials: AccessCredentials): Record<string, string> => ({
  "CF-Access-Client-Id": credentials.clientId,
  "CF-Access-Client-Secret": credentials.clientSecret,
});

export const emdashHeadersValue = (credentials: AccessCredentials): string =>
  `CF-Access-Client-Id: ${credentials.clientId}\nCF-Access-Client-Secret: ${credentials.clientSecret}`;

const redactableCredentials = (clientId: string, clientSecret: string): AccessCredentials => {
  const credentials: AccessCredentials = { clientId, clientSecret };
  Object.defineProperties(credentials, {
    toJSON: { value: () => "[redacted]" },
    [inspect.custom]: { value: () => "[redacted]" },
  });
  return credentials;
};

const planIdentifier = (plan: GatePlan): string => (plan.kind === "worker" ? plan.workerTag : plan.host);

const gatePolicies = (adminEmail: string, tokenId: string): AccessInlinePolicy[] => [
  { name: "gate-admin", decision: "allow", include: [{ email: { email: adminEmail } }] },
  { name: "gate-service-token", decision: "non_identity", include: [{ service_token: { token_id: tokenId } }] },
];

const planAppInputs = (plan: GatePlan, tokenId: string): AccessAppInput[] => {
  if (plan.kind === "worker") {
    return [
      {
        name: `emdash-gate-worker-${plan.workerTag}`,
        type: "self_hosted",
        destinations: [{ type: "worker", worker_id: plan.workerTag }],
        policies: gatePolicies(plan.adminEmail, tokenId),
        session_duration: SESSION_DURATION,
      },
    ];
  }
  const allows: AccessAppInput[] = plan.allowPaths.map((allowPath) => ({
    name: `emdash-gate-allow-${plan.host}${allowPath}`,
    type: "self_hosted",
    destinations: [{ type: "public", uri: `${plan.host}${allowPath}` }],
    policies: gatePolicies(plan.adminEmail, tokenId),
    session_duration: SESSION_DURATION,
  }));
  const bypasses: AccessAppInput[] = plan.bypassPaths.map((bypassPath) => ({
    name: `emdash-gate-bypass-${plan.host}${bypassPath}`,
    type: "self_hosted",
    destinations: [{ type: "public", uri: `${plan.host}${bypassPath}` }],
    policies: [{ name: "gate-bypass", decision: "bypass", include: [{ everyone: {} }] }],
    session_duration: SESSION_DURATION,
  }));
  return [...allows, ...bypasses];
};

const destinationMatches = (expected: AccessDestination, actual: AccessDestination): boolean =>
  actual.type === expected.type &&
  (expected.type === "worker"
    ? (actual as { worker_id?: string }).worker_id === expected.worker_id
    : (actual as { uri?: string }).uri === expected.uri);

type IncludeEntry = { email?: { email: string }; service_token?: { token_id: string }; everyone?: Record<string, never> };

// Only the known include fields count; extra API fields (policy ids, timestamps) never false-halt.
const includeKey = (entry: IncludeEntry): string =>
  entry.email !== undefined
    ? `email:${entry.email.email}`
    : entry.service_token !== undefined
      ? `service_token:${entry.service_token.token_id}`
      : entry.everyone !== undefined
        ? "everyone"
        : `unknown:${JSON.stringify(entry)}`;

const policyKeys = (policies: AccessInlinePolicy[]): string[] =>
  policies.map((policy) => `${policy.decision}[${policy.include.map((entry) => includeKey(entry)).join(",")}]`);

const sameMultiset = (left: string[], right: string[]): boolean =>
  left.length === right.length && left.every((value) => right.includes(value));

const verifyReadback = (input: AccessAppInput, readback: AccessAppReadback): void => {
  const destinationsOk =
    input.destinations.length === readback.destinations.length &&
    input.destinations.every((destination, index) => destinationMatches(destination, readback.destinations[index]));
  const policiesOk = sameMultiset(policyKeys(input.policies), policyKeys(readback.policies));
  if (!destinationsOk || !policiesOk) {
    halt("ACCESS_READBACK_MISMATCH", "access app read-back does not match the created input", PHASE, {
      app_id: readback.id,
      expected_destinations: JSON.stringify(input.destinations),
      actual_destinations: JSON.stringify(readback.destinations),
      expected_policies: policyKeys(input.policies).join("|"),
      actual_policies: policyKeys(readback.policies).join("|"),
    });
  }
};

// Single atomic writer for every access-gate.json write; the rename keeps the last complete
// record recoverable when a rewrite fails mid-flight.
export const writeGateRecord = async (record: GateRecord, recordPath: string): Promise<void> => {
  await writeJsonAtomic(recordPath, record, recordSchema);
};

export const openGate = async (
  client: CfRestClient,
  plan: GatePlan,
  recordPath: string,
): Promise<{ record: GateRecord; credentials: AccessCredentials }> => {
  if (existsSync(recordPath)) {
    const existing = JSON.parse(await readFile(recordPath, "utf8")) as GateRecord;
    if (existing.closed_at === null) {
      halt("ACCESS_GATE_ALREADY_OPEN", "an open gate record already exists; run the gate-close-recovery route before opening another gate", PHASE, { record_path: recordPath });
    }
  }
  const token = await client.createAccessServiceToken(`emdash-gate-${planIdentifier(plan)}`, TOKEN_DURATION);
  registerSecret(token.client_id);
  registerSecret(token.client_secret);
  const record: GateRecord = {
    plan,
    app_ids: [],
    token_id: token.id,
    created_at: new Date().toISOString(),
    proofs: { prove: null, close: null },
    closed_at: null,
  };
  await writeGateRecord(record, recordPath);
  for (const input of planAppInputs(plan, token.id)) {
    const created = await client.createAccessApp(input);
    record.app_ids.push(created.id);
    await writeGateRecord(record, recordPath);
    verifyReadback(input, await client.getAccessApp(created.id));
  }
  return { record, credentials: redactableCredentials(token.client_id, token.client_secret) };
};

type ProbeExpectation = { method: string; path: string; authed: boolean; expected: "gated" | "passed" | "public200" };

const probeExpectations = (plan: GatePlan): ProbeExpectation[] => {
  if (plan.kind === "worker") {
    return [
      { method: "GET", path: "/", authed: false, expected: "gated" },
      { method: "GET", path: "/_emdash/admin/setup", authed: false, expected: "gated" },
      { method: "POST", path: "/_emdash/api/setup/admin", authed: false, expected: "gated" },
      { method: "GET", path: "/", authed: true, expected: "passed" },
    ];
  }
  const checks: ProbeExpectation[] = [
    ...plan.allowPaths.map((path) => ({ method: "GET", path, authed: false, expected: "gated" as const })),
    ...plan.bypassPaths.flatMap((path) => [
      { method: "GET", path, authed: false, expected: "passed" as const },
      { method: "GET", path: `${path}/x`, authed: false, expected: "passed" as const },
    ]),
    ...plan.publicProbes.map((path) => ({ method: "GET", path, authed: false, expected: "public200" as const })),
  ];
  if (plan.allowPaths.includes("/_emdash/api")) {
    checks.push(
      { method: "GET", path: "/_emdash/api/manifest", authed: false, expected: "gated" },
      { method: "POST", path: "/_emdash/api/content/pages", authed: false, expected: "gated" },
    );
  }
  checks.push(...plan.allowPaths.map((path) => ({ method: "GET", path: path === "/_emdash/api" ? "/_emdash/api/health" : path, authed: true, expected: "passed" as const })));
  return checks;
};

const probeBase = (plan: GatePlan): string => {
  const raw = (plan.kind === "worker" ? plan.baseUrl : plan.host).replace(/\/+$/, "");
  return raw.includes("://") ? raw : `https://${raw}`;
};

const satisfied = (check: GateProofCheck, expected: ProbeExpectation["expected"]): boolean => {
  if (expected === "gated") return check.verdict === "gated";
  if (expected === "public200") return check.verdict === "passed" && check.status === 200;
  return check.verdict === "passed" && (!check.authed || check.status < 400);
};

export const proveGate = async (
  record: GateRecord,
  credentials: AccessCredentials,
  recordPath: string,
  deps?: Partial<ProveDeps>,
): Promise<GateProof> => {
  const fetchImpl = deps?.fetch ?? globalThis.fetch;
  const sleep = deps?.sleep ?? Bun.sleep;
  const checks: GateProofCheck[] = [];
  for (const expectation of probeExpectations(record.plan)) {
    const url = `${probeBase(record.plan)}${expectation.path}`;
    const headers = expectation.authed ? accessHeaders(credentials) : {};
    const deadline = Date.now() + PROVE_BUDGET_MS;
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetchImpl(url, {
        method: expectation.method,
        redirect: "manual",
        headers,
        body: expectation.method === "POST" ? "{}" : undefined,
      });
      await response.body?.cancel().catch(() => undefined);
      const location = response.headers.get("location");
      let locationHost: string | null = null;
      try {
        locationHost = location === null ? null : new URL(location).host;
      } catch {
        locationHost = null;
      }
      const check: GateProofCheck = {
        url,
        method: expectation.method,
        authed: expectation.authed,
        status: response.status,
        location_host: locationHost,
        verdict: response.status === 302 && locationHost !== null && locationHost.endsWith(".cloudflareaccess.com") ? "gated" : "passed",
      };
      checks.push(check);
      if (satisfied(check, expectation.expected)) break;
      if (attempt >= PROVE_ATTEMPTS || Date.now() >= deadline) {
        halt("ACCESS_PROOF_FAILED", `gate proof failed for ${expectation.method} ${url}`, PHASE, {
          url,
          method: expectation.method,
          authed: expectation.authed,
          expected: expectation.expected,
          status: check.status,
          location_host: check.location_host,
          attempts: attempt,
        });
      }
      await sleep(Math.min(PROVE_INTERVAL_MS, Math.max(0, deadline - Date.now())));
    }
  }
  const proof: GateProof = { checks, proved_at: new Date().toISOString() };
  record.proofs.prove = proof;
  await writeGateRecord(record, recordPath);
  return proof;
};

const deleteTolerant = async (run: () => Promise<void>): Promise<void> => {
  try {
    await run();
  } catch (error) {
    if (error instanceof DeployHalt && error.code === "ACCESS_DELETE_UNPROVEN") {
      if (error.context.status === 404 || /not.?found/i.test(error.message)) return;
    }
    throw error;
  }
};

export const closeGate = async (client: CfRestClient, record: GateRecord, recordPath: string): Promise<GateClosure> => {
  for (const appId of record.app_ids) {
    await deleteTolerant(() => client.deleteAccessApp(appId));
  }
  await deleteTolerant(() => client.deleteAccessServiceToken(record.token_id));
  const appIds = new Set((await client.listAccessApps()).map((app) => app.id));
  const tokenIds = new Set((await client.listAccessServiceTokens()).map((token) => token.id));
  const appIdsAbsent = record.app_ids.filter((id) => !appIds.has(id));
  const tokenAbsent = !tokenIds.has(record.token_id);
  if (appIdsAbsent.length !== record.app_ids.length || !tokenAbsent) {
    halt("ACCESS_DELETE_UNPROVEN", "gate resources still list after delete", PHASE, {
      remaining_app_ids: record.app_ids.filter((id) => appIds.has(id)).join(","),
      token_absent: tokenAbsent,
    });
  }
  const closure: GateClosure = { app_ids_absent: appIdsAbsent, token_absent: tokenAbsent, closed_at: new Date().toISOString() };
  record.proofs.close = closure;
  record.closed_at = closure.closed_at;
  await writeGateRecord(record, recordPath);
  return closure;
};
