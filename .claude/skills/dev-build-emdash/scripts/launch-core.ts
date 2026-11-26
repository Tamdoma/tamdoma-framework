#!/usr/bin/env bun
/**
 * launch-core.ts -- pre-OAuth launch preflight and post-conversion pin check.
 *
 * U2 skeleton: exports CodedError (copied from scripts/import.ts),
 * runLaunchPreflight and assertEmdashPin. U4 extends this file at the
 * clearly-marked gated-launch placeholder with runLaunch/recoverGateClose.
 *
 * runLaunchPreflight validates the registry and deploy config exactly once
 * before use, resolves the account by deploy config account_label, halts
 * LAUNCH_PREFLIGHT_FAILED naming env var names only when any registry
 * emdash key (email_sender_domain_env, admin_email_env, footer_label_env)
 * is missing or its env value is empty, halts naming the missing role and
 * dir when public/images/brand/ lacks logo.* or favicon.*, halts listing
 * every convert fit check finding, halts pointing to the L10 join
 * extension when evidence launch.json records a verified import unless
 * worker.runtime is already emdash (rerun pass), then writes preflight.json
 * to the evidence dir, reporting the unchanged deploy config's runtime and
 * review mode, and prints the workers.dev OAuth callback plus the
 * verified-email note. It never writes the deploy config. It reads no
 * EMDASH_OAUTH_GITHUB_* value and calls no Cloudflare API.
 *
 * assertEmdashPin reads <projectRoot>/package.json dependencies and passes
 * any exact equal emdash + @emdash-cms/cloudflare pair, halting
 * EMDASH_PIN_INVALID on a range or unequal pair.
 *
 * Failure codes: LAUNCH_PREFLIGHT_FAILED, EMDASH_PIN_INVALID.
 */

import { chmod, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load as loadYaml } from "js-yaml";
import { readSecret } from "../../_shared/libraries/secret-env";
import { writeYamlAtomic } from "../../_shared/libraries/atomic-write";
import { collectConvertFitFindings } from "./lib/convert-fit";
import { EMDASH_LOCATION_HINTS } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import type {
  DeployAccountsRegistry,
  ProjectDeployConfig,
} from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import {
  EMDASH_LIVENESS_ATTEMPTS,
  EMDASH_LIVENESS_TIMEOUT_MS,
  checkLiveness,
  persistConfigSyncSmoke,
} from "../../dev-cf-workers-deploy/scripts/deploy-core";
import type { BringUpDependencies } from "../../dev-cf-workers-deploy/scripts/deploy-core";

export class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface RunLaunchPreflightInput {
  projectRoot: string;
  registryPath: string;
  deployConfigPath: string;
  evidenceDir: string;
  compositionMapsDir: string;
}

export interface RunLaunchPreflightResult {
  callbackUrl: string;
  evidencePath: string;
  deployConfigPath: string;
}

const EMDASH_ENV_KEYS = ["email_sender_domain_env", "admin_email_env", "footer_label_env"] as const;
type EmdashEnvKey = (typeof EMDASH_ENV_KEYS)[number];

const parseYamlFile = (raw: string, label: string): unknown => {
  try {
    return loadYaml(raw);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", label + " is not valid YAML/JSON: " + message);
  }
};

// Minimal structural validation, called exactly once per file before use.
// Full project-deploy schema requires worker.emdash when runtime is emdash, and
// admits custom_domains [] with zone_id null, but prep writes runtime before the
// emdash block lands and preflight runs before go-live domains or a zone exist,
// so it accepts those intermediate states.
const validateRegistry = (raw: unknown): DeployAccountsRegistry => {
  if (!isRecord(raw)) throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry must be an object");
  if (raw["_schema_version"] !== "1.0.0") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry _schema_version must be 1.0.0");
  }
  const accounts = raw["accounts"];
  if (!Array.isArray(accounts) || accounts.length === 0) {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry accounts must be a non-empty array");
  }
  for (const entry of accounts) {
    if (!isRecord(entry) || typeof entry["label"] !== "string" || entry["label"] === "") {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry account label must be a non-empty string");
    }
    if (typeof entry["workers_dev_subdomain"] !== "string" || entry["workers_dev_subdomain"] === "") {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry account " + JSON.stringify(entry["label"]) + " has no workers_dev_subdomain");
    }
    if (entry["emdash"] !== undefined && !isRecord(entry["emdash"])) {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry account " + JSON.stringify(entry["label"]) + " emdash must be an object");
    }
  }
  return raw as unknown as DeployAccountsRegistry;
};

const validateDeployConfig = (raw: unknown): ProjectDeployConfig => {
  if (!isRecord(raw)) throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config must be an object");
  if (raw["_schema_version"] !== "4.0.0") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config _schema_version must be 4.0.0");
  }
  if (typeof raw["account_label"] !== "string" || raw["account_label"] === "") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config has no account_label string");
  }
  const worker = raw["worker"];
  if (!isRecord(worker) || typeof worker["name"] !== "string" || worker["name"] === "") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config worker.name must be a non-empty string");
  }
  if (worker["runtime"] !== undefined && worker["runtime"] !== "static" && worker["runtime"] !== "emdash") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config worker.runtime must be static or emdash");
  }
  const emdash = worker["emdash"];
  if (emdash !== undefined) {
    if (!isRecord(emdash)) {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config worker.emdash must be an object");
    }
    const location = emdash["location"];
    if (location !== undefined && !EMDASH_LOCATION_HINTS.some((hint) => hint === location)) {
      throw new CodedError(
        "LAUNCH_PREFLIGHT_FAILED",
        "deploy config worker.emdash.location must be one of " + EMDASH_LOCATION_HINTS.join(", "),
      );
    }
  }
  const review = raw["review"];
  if (review !== undefined) {
    if (!isRecord(review) || (review["mode"] !== "on" && review["mode"] !== "off")) {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config review.mode must be on or off");
    }
    if (typeof review["wrapper_path"] !== "string" || review["wrapper_path"] === "") {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config review.wrapper_path must be a non-empty string");
    }
  }
  return raw as unknown as ProjectDeployConfig;
};

export async function runLaunchPreflight(input: RunLaunchPreflightInput): Promise<RunLaunchPreflightResult> {
  const projectRoot = path.resolve(input.projectRoot);
  const registryPath = path.resolve(input.registryPath);
  const deployConfigPath = path.resolve(input.deployConfigPath);
  const evidenceDir = path.resolve(input.evidenceDir);

  // Validate registry + deploy config exactly once before use.
  const registry = validateRegistry(parseYamlFile(await readFile(registryPath, "utf8"), registryPath));
  const config = validateDeployConfig(parseYamlFile(await readFile(deployConfigPath, "utf8"), deployConfigPath));

  const account = registry.accounts.find((entry) => entry.label === config.account_label);
  if (account === undefined) {
    throw new CodedError(
      "LAUNCH_PREFLIGHT_FAILED",
      "account_label " + JSON.stringify(config.account_label) + " not found in registry",
    );
  }

  // Import guard: a verified import means later offers join via L10, except
  // the rerun that already wrote worker.runtime: emdash.
  const launchJsonPath = path.join(evidenceDir, "launch.json");
  if (existsSync(launchJsonPath)) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(await readFile(launchJsonPath, "utf8")) as unknown;
    } catch {
      parsed = null;
    }
    const verification = isRecord(parsed) && isRecord(parsed["import"])
      ? (parsed["import"] as Record<string, unknown>)["verification"]
      : undefined;
    if (verification === "verified" && config.worker.runtime !== "emdash") {
      throw new CodedError(
        "LAUNCH_PREFLIGHT_FAILED",
        "launch.json records a verified import; later offers use the L10 emdash-offer-join extension, not a rerun of this launch",
      );
    }
  }

  // Env-name checks: names only, never values.
  let adminEnvName = "";
  const emdashBlock = (account.emdash ?? {}) as Record<string, unknown>;
  for (const key of EMDASH_ENV_KEYS) {
    const envName = emdashBlock[key as string] as unknown;
    if (typeof envName !== "string" || envName.length === 0) {
      throw new CodedError(
        "LAUNCH_PREFLIGHT_FAILED",
        "registry account " + JSON.stringify(account.label) + " has no emdash." + (key as string),
      );
    }
    if ((key as string) === "admin_email_env") adminEnvName = envName;
    const secret = readSecret(envName);
    if (!secret.ok) {
      throw new CodedError(
        "LAUNCH_PREFLIGHT_FAILED",
        "env var " + envName + " is not set (named by registry emdash." + (key as string) + ")",
      );
    }
  }

  // Brand files: any logo.* and favicon.* under public/images/brand/.
  const brandDir = path.join(projectRoot, "public", "images", "brand");
  let brandFiles: string[] = [];
  try {
    brandFiles = await readdir(brandDir);
  } catch {
    brandFiles = [];
  }
  const hasLogo = brandFiles.some((name) => /^logo\..+/.test(name));
  const hasFavicon = brandFiles.some((name) => /^favicon\..+/.test(name));
  if (!hasLogo) {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "logo file missing: " + brandDir + " needs logo.*");
  }
  if (!hasFavicon) {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "favicon file missing: " + brandDir + " needs favicon.*");
  }

  // Read-only convert fit check: every finding in one refusal, before the
  // deploy config or the evidence dir is touched.
  const fitFindings = collectConvertFitFindings({
    projectDir: projectRoot,
    deployConfigPath,
    compositionMapsDir: path.resolve(input.compositionMapsDir),
    offerSlug: null,
  });
  if (fitFindings.length > 0) {
    throw new CodedError(
      "LAUNCH_PREFLIGHT_FAILED",
      "conversion fit check failed:\n" +
        fitFindings.map((finding) => "- " + finding.code + " " + finding.path + ": " + finding.detail + " — fix: " + finding.fix).join("\n"),
    );
  }

  const workerName = config.worker.name;
  const subdomain = account.workers_dev_subdomain;
  const callbackUrl = "https://" + workerName + "." + subdomain + ".workers.dev/_emdash/api/auth/oauth/github/callback";

  await mkdir(evidenceDir, { recursive: true });
  const evidencePath = path.join(evidenceDir, "preflight.json");
  const evidence = {
    worker: workerName,
    subdomain,
    callbackUrl,
    accountLabel: account.label,
    envVars: [...EMDASH_ENV_KEYS].map((key) => {
      const name = emdashBlock[key as string] as unknown;
      return typeof name === "string" ? name : key;
    }),
    runtime: config.worker.runtime ?? "static",
    ...(config.review === undefined ? {} : { reviewMode: config.review.mode }),
    iso_timestamp: new Date().toISOString(),
  };
  await writeFile(evidencePath, JSON.stringify(evidence, null, 2) + "\n");

  console.log("OAuth callback: " + callbackUrl);
  console.log(
    "The agency admin's GitHub account must carry the admin email (" + adminEnvName + ") as a verified email.",
  );

  return { callbackUrl, evidencePath, deployConfigPath };
}

const EXACT_VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;

export function assertEmdashPin(projectRoot: string): { emdash: string; cloudflare: string } {
  const pkgPath = path.join(path.resolve(projectRoot), "package.json");
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(pkgPath, "utf8")) as unknown;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError("EMDASH_PIN_INVALID", "package.json unreadable: " + message);
  }
  const deps = isRecord(parsed) && isRecord(parsed["dependencies"])
    ? (parsed["dependencies"] as Record<string, unknown>)
    : null;
  const emdash = deps?.["emdash"];
  const cloudflare = deps?.["@emdash-cms/cloudflare"];
  if (typeof emdash !== "string" || typeof cloudflare !== "string" || emdash === "" || cloudflare === "") {
    throw new CodedError("EMDASH_PIN_INVALID", "package.json dependencies must pin exact equal emdash and @emdash-cms/cloudflare versions");
  }
  if (!EXACT_VERSION.test(emdash) || !EXACT_VERSION.test(cloudflare)) {
    throw new CodedError(
      "EMDASH_PIN_INVALID",
      "emdash pin must be exact, got emdash=" + JSON.stringify(emdash) + " cloudflare=" + JSON.stringify(cloudflare),
    );
  }
  if (emdash !== cloudflare) {
    throw new CodedError(
      "EMDASH_PIN_INVALID",
      "emdash pin must be equal, got emdash=" + JSON.stringify(emdash) + " cloudflare=" + JSON.stringify(cloudflare),
    );
  }
  return { emdash, cloudflare };
}

// U4: gated launch section
// U4 owns runLaunch, recoverGateClose, and all gate/bringup/import logic.
// This U2 skeleton ends here; do not implement launch logic above this line.

import { registerSecret } from "../../_shared/libraries/secret-env";
import {
  accessHeaders,
  emdashHeadersValue,
  workerGatePlan,
} from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type {
  AccessCredentials,
  GatePlan,
  GateProof,
  GateRecord,
} from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type {
  CfRestClient,
  WorkerBuildRow,
  WorkerTriggerRow,
} from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { createWranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import projectDeploySchema from "../../dev-cf-workers-deploy/data/project-deploy.schema.json";
import type {
  BringUpHandoff,
  EmdashPreflightEvidence,
  PrepHandoff,
  ResolvedCloudflareAccount,
  ResolvedEmdashAccount,
} from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { resolveEmdashAccount } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import { resolveAccount } from "../../dev-cf-workers-deploy/scripts/libraries/env-resolver";
import { repoRoot } from "../../_shared/libraries/repo-paths";
import { commitExactFiles as commitExactFilesReal } from "../../dev-cf-workers-deploy/scripts/libraries/repo-provision";
import { assertImportPackageExists } from "./import";
import type { ImportReceipt, RunSiteImportInput } from "./import";

type ClaimSetupOpts = import("./setup-claim.playwright").ClaimSetupOpts;
type ClaimSetupResult = import("./setup-claim.playwright").ClaimSetupResult;

export interface LaunchDeps {
  runEmdashPreflight: (client: CfRestClient, account: ResolvedEmdashAccount, projectRoot: string) => Promise<EmdashPreflightEvidence>;
  openGate: (client: CfRestClient, plan: GatePlan, recordPath: string) => Promise<{ record: GateRecord; credentials: AccessCredentials }>;
  proveGate: (
    record: GateRecord,
    credentials: AccessCredentials,
    deps?: { fetch?: typeof globalThis.fetch; sleep?: (milliseconds: number) => Promise<void> },
  ) => Promise<GateProof>;
  closeGate: (client: CfRestClient, record: GateRecord, recordPath: string) => Promise<{ app_ids_absent: string[]; token_absent: boolean; closed_at: string }>;
  runPrep: (handoffPath: string) => Promise<unknown>;
  runBringUp: (handoffPath: string, deps?: BringUpDependencies) => Promise<unknown>;
  bringUpDeps?: BringUpDependencies;
  checkLiveness?: typeof checkLiveness;
  runSiteImport: (input: RunSiteImportInput) => Promise<ImportReceipt>;
  claimSetup: (siteUrl: string, headers: Record<string, string>, opts: ClaimSetupOpts) => Promise<ClaimSetupResult>;
  createCfRestClient: (account: ResolvedCloudflareAccount, dryRun: boolean) => CfRestClient;
  fetch?: typeof globalThis.fetch;
  sleep?: (milliseconds: number) => Promise<void>;
  commitExactFiles?: (input: { project_root: string; files: string[]; message: string; dry_run: boolean }) => Promise<string>;
  listHeadFiles?: (input: { project_root: string; files: string[] }) => Promise<string[]>;
}

export interface RunLaunchInput {
  projectRoot: string;
  registryPath: string;
  deployConfigPath: string;
  evidenceDir: string;
  handoffDir: string;
  conversionReceiptPath: string;
}

export interface RunLaunchResult {
  launchJsonPath: string;
}

export interface RecoverGateCloseInput {
  evidenceDir: string;
  recordPath: string;
  deployConfigPath: string;
  projectRoot?: string;
}

export interface DeployPlaceholderResult {
  versionId: string;
}

export interface RecoverGateCloseDeps {
  closeGate: LaunchDeps["closeGate"];
  createCfRestClient: () => CfRestClient | Promise<CfRestClient>;
  deployPlaceholder?: (input: { projectRoot: string; workerName: string }) => Promise<DeployPlaceholderResult>;
  readGateCredentials?: (recordPath: string) => Promise<AccessCredentials | null>;
  fetch?: typeof globalThis.fetch;
  sleep?: (milliseconds: number) => Promise<void>;
}

export interface RecoverGateCloseResult {
  closed: boolean;
  recovered: boolean;
}

export interface LaunchJson {
  version: 1;
  preflight?: { at: string };
  gate?: { recordPath: string; openedAt: string };
  prep?: { handoffPath: string; at: string };
  bringup?: { startedAt?: string; commit?: string; workerTag?: string; at?: string };
  claim?: { adminId: string; claimedAt: string; skipped: boolean };
  import?: { verification: string; receiptDigestValid: boolean; packageDigest: string; at: string };
  liveness?: { url: string; status_code: number; at: string };
  gateClose?: { closedAt: string };
  recovery?: { recoveredAt: string; placeholderDeploymentId: string; deletedTriggerUuids: string[]; buildPolls: number };
}

const LAUNCH_JSON_NAME = "launch.json";
const POST_CLOSE_WAIT_MS = 20_000;
const GATE_CREDENTIALS_NAME = "access-gate.credentials.json";
const PLACEHOLDER_MARKER = "emdash-launch-placeholder";
const PLACEHOLDER_MARKER_HEADER = "x-launch-placeholder";
const PLACEHOLDER_KIT_CONFIG = fileURLToPath(new URL("../kit/placeholder-worker/wrangler.jsonc", import.meta.url));
const RECOVERY_BUILD_POLL_INTERVAL_MS = 15_000;
const RECOVERY_BUILD_POLL_BUDGET_MS = 600_000;
const RECOVERY_PROBE_INTERVAL_MS = 15_000;
const RECOVERY_PROBE_BUDGET_MS = 300_000;
const TERMINAL_BUILD_OUTCOMES: ReadonlySet<string> = new Set(["success", "fail", "skipped", "cancelled", "terminated"]);
// Setup and admin-creating routes the recovery probes through the open gate:
// each must answer 404 or carry the placeholder marker.
const RECOVERY_PROBE_ROUTES: ReadonlyArray<{ method: string; path: string }> = [
  { method: "GET", path: "/_emdash/admin/setup" },
  { method: "GET", path: "/_emdash/api/setup/status" },
  { method: "POST", path: "/_emdash/api/setup" },
  { method: "POST", path: "/_emdash/api/setup/admin" },
];
const PREP_HANDOFF_NAME = "prep-handoff.json";
const BRING_UP_HANDOFF_NAME = "bring-up-handoff.json";
const CLIENT_ENV_NAME = ".env";
const CLAIM_ADMIN_NAME = "Agency Admin";
const COMMIT_MESSAGE = "emdash-launch: converted site";

const workerTagForLaunch = (scripts: Array<{ id: string; tag: string }>, workerName: string): string => {
  const found = scripts.find((entry) => entry.id === workerName);
  if (found === undefined) {
    throw new CodedError("LAUNCH_WORKER_NOT_FOUND", "worker " + JSON.stringify(workerName) + " not found in listWorkerScripts");
  }
  return found.tag;
};

export function toRepoRelativePath(absolutePath: string): string {
  const rel: string = path.relative(repoRoot(), path.resolve(absolutePath));
  if (rel === "" || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "handoff path escapes the repository: " + absolutePath);
  }
  return rel;
}

const readEnvFileValue = (envPath: string, key: string): string | null => {
  if (!existsSync(envPath)) return null;
  const content: string = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed: string = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    let rest: string = trimmed;
    if (rest.startsWith("export ")) rest = rest.slice("export ".length).trimStart();
    const eq: number = rest.indexOf("=");
    if (eq <= 0) continue;
    const found: string = rest.slice(0, eq).trim();
    if (found !== key) continue;
    let value: string = rest.slice(eq + 1).trim();
    if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return null;
};

const gateCredentialsPath = (recordPath: string): string => path.join(path.dirname(recordPath), GATE_CREDENTIALS_NAME);

const writeGateCredentials = async (recordPath: string, credentials: AccessCredentials): Promise<void> => {
  const credentialsPath: string = gateCredentialsPath(recordPath);
  registerSecret(credentials.clientId);
  registerSecret(credentials.clientSecret);
  await writeFile(credentialsPath, JSON.stringify({ client_id: credentials.clientId, client_secret: credentials.clientSecret }) + "\n");
  await chmod(credentialsPath, 0o600);
};

const deleteGateCredentials = async (recordPath: string): Promise<void> => {
  await rm(gateCredentialsPath(recordPath), { force: true });
};

const readGateCredentialsFromFile = async (recordPath: string): Promise<AccessCredentials | null> => {
  const credentialsPath: string = gateCredentialsPath(recordPath);
  if (!existsSync(credentialsPath)) return null;
  try {
    const parsed: unknown = JSON.parse(await readFile(credentialsPath, "utf8")) as unknown;
    if (!isRecord(parsed) || typeof parsed["client_id"] !== "string" || typeof parsed["client_secret"] !== "string") return null;
    const credentials: AccessCredentials = { clientId: parsed["client_id"] as string, clientSecret: parsed["client_secret"] as string };
    registerSecret(credentials.clientId);
    registerSecret(credentials.clientSecret);
    return credentials;
  } catch {
    return null;
  }
};

const readLaunchJson = async (launchJsonPath: string): Promise<LaunchJson> => {
  if (!existsSync(launchJsonPath)) return { version: 1 };
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(await readFile(launchJsonPath, "utf8")) as unknown;
  } catch {
    return { version: 1 };
  }
  if (!isRecord(parsed) || parsed["version"] !== 1) return { version: 1 };
  return { version: 1, ...(parsed as Omit<LaunchJson, "version">) } as LaunchJson;
};

const writeLaunchJson = async (launchJsonPath: string, data: LaunchJson): Promise<void> => {
  await mkdir(path.dirname(launchJsonPath), { recursive: true });
  await writeFile(launchJsonPath, JSON.stringify(data, null, 2) + "\n");
};

const envelopeData = (json: unknown): Record<string, unknown> | null => {
  if (!isRecord(json) || json["success"] !== true || !isRecord(json["data"])) return null;
  return json["data"] as Record<string, unknown>;
};

const parseJsonBody = (text: string): unknown => {
  if (text === "") return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

const listHeadFilesReal: NonNullable<LaunchDeps["listHeadFiles"]> = async ({ project_root, files }) => {
  if (files.length === 0) return [];
  const proc = Bun.spawn(["git", "ls-tree", "-r", "--name-only", "HEAD", "--", ...files], { cwd: project_root, stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  if (exitCode !== 0) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt listHeadFiles failed: " + stderr.slice(0, 200));
  }
  const tracked: Set<string> = new Set(stdout.split("\n").map((line) => line.trim()).filter((line) => line !== ""));
  return files.filter((file) => tracked.has(file));
};

const parseConversionReceipt = (receiptRaw: string, projectRoot: string): { writtenPaths: string[]; packagePath: string; removedPaths: string[] } => {
  let conversionParsed: unknown = null;
  try {
    conversionParsed = JSON.parse(receiptRaw) as unknown;
  } catch {
    throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt receipt is not valid JSON");
  }
  if (!isRecord(conversionParsed) || !Array.isArray(conversionParsed["written_paths"]) || (conversionParsed["written_paths"] as Array<unknown>).length === 0) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt receipt has no written_paths");
  }
  const writtenPaths: string[] = (conversionParsed["written_paths"] as Array<unknown>).filter((entry): entry is string => typeof entry === "string" && entry !== "");
  if (writtenPaths.length === 0) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt receipt written_paths are empty");
  }
  const packageRel: unknown = conversionParsed["packagePath"];
  if (typeof packageRel !== "string" || packageRel === "") {
    throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt receipt has no packagePath");
  }
  const packagePath: string = path.isAbsolute(packageRel) ? packageRel : path.resolve(projectRoot, packageRel);
  const removedPathsRaw: unknown = conversionParsed["removed_paths"];
  if (removedPathsRaw !== undefined && (!Array.isArray(removedPathsRaw) || (removedPathsRaw as Array<unknown>).some((entry) => typeof entry !== "string" || entry === ""))) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt receipt removed_paths must be an array of non-empty strings");
  }
  const removedPaths: string[] = Array.isArray(removedPathsRaw) ? (removedPathsRaw as Array<string>) : [];
  return { writtenPaths, packagePath, removedPaths };
};

const resolveLaunchAdmin = (registry: DeployAccountsRegistry, config: ProjectDeployConfig): { adminEmail: string } => {
  const accountEntry = registry.accounts.find((entry) => entry.label === config.account_label);
  const adminEnvName: unknown = accountEntry?.emdash?.admin_email_env;
  if (typeof adminEnvName !== "string" || adminEnvName === "") {
    throw new CodedError("LAUNCH_GUARD_FAILED", "gate:admin-email registry account " + JSON.stringify(config.account_label) + " has no emdash.admin_email_env");
  }
  const adminSecret = readSecret(adminEnvName);
  if (!adminSecret.ok) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "gate:admin-email env var " + adminEnvName + " is not set");
  }
  return { adminEmail: adminSecret.value };
};

const launchBaseUrl = (config: ProjectDeployConfig): string => {
  let base: string = config.worker.workers_dev_url;
  while (base.endsWith("/")) base = base.slice(0, -1);
  return base;
};

export async function runLaunch(input: RunLaunchInput, deps: LaunchDeps): Promise<RunLaunchResult> {
  const projectRoot: string = path.resolve(input.projectRoot);
  const registryPath: string = path.resolve(input.registryPath);
  const deployConfigPath: string = path.resolve(input.deployConfigPath);
  const evidenceDir: string = path.resolve(input.evidenceDir);
  const handoffDir: string = path.resolve(input.handoffDir);
  const conversionReceiptPath: string = path.resolve(input.conversionReceiptPath);
  const fetchImpl: typeof globalThis.fetch = deps.fetch ?? globalThis.fetch;
  const sleepImpl: (milliseconds: number) => Promise<void> = deps.sleep ?? Bun.sleep;
  const commitExactFilesImpl: NonNullable<LaunchDeps["commitExactFiles"]> = deps.commitExactFiles ?? commitExactFilesReal;
  const listHeadFilesImpl: NonNullable<LaunchDeps["listHeadFiles"]> = deps.listHeadFiles ?? listHeadFilesReal;
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(handoffDir, { recursive: true });
  const launchJsonPath: string = path.join(evidenceDir, LAUNCH_JSON_NAME);
  const registry = validateRegistry(parseYamlFile(await readFile(registryPath, "utf8"), registryPath));
  const config = validateDeployConfig(parseYamlFile(await readFile(deployConfigPath, "utf8"), deployConfigPath));
  const resolvedAccount: ResolvedCloudflareAccount = resolveAccount(registry, config);
  const emdashAccount: ResolvedEmdashAccount = resolveEmdashAccount(registry, config);
  const client: CfRestClient = deps.createCfRestClient(resolvedAccount, false);
  await deps.runEmdashPreflight(client, emdashAccount, projectRoot);
  assertEmdashPin(projectRoot);
  const preflightJson: LaunchJson = await readLaunchJson(launchJsonPath);
  preflightJson.preflight = { at: new Date().toISOString() };
  await writeLaunchJson(launchJsonPath, preflightJson);
  const workerTag: string = workerTagForLaunch(await client.listWorkerScripts(), config.worker.name);
  const { adminEmail } = resolveLaunchAdmin(registry, config);
  const base: string = launchBaseUrl(config);
  const prepHandoffPath: string = path.join(handoffDir, PREP_HANDOFF_NAME);
  const prepLogPath: string = path.join(evidenceDir, "prep.log");
  const prepHandoff: PrepHandoff = {
    $schema: "handoff-v1",
    id: "emdash-launch-" + config.worker.name + ":prep",
    objective: "emdash launch prep",
    inputs: {
      deploy_action: "prep",
      project_root: toRepoRelativePath(projectRoot),
      project_config_path: toRepoRelativePath(deployConfigPath),
      workspace: "emdash-launch",
      account_label: config.account_label,
      repo_owner: config.repo.owner,
      repo_name: config.repo.name,
      repo_id: config.repo.id,
      worker_name: config.worker.name,
      production_branch: config.worker.production_branch,
      compatibility_date: config.worker.compatibility_date,
      build_command: config.worker.build_command,
      output_dir: config.worker.output_dir,
      repo_subdirectory: config.worker.repo_subdirectory,
      workers_dev_url: config.worker.workers_dev_url,
      zone_id: config.worker.zone_id,
      custom_domains: config.worker.custom_domains,
      canonical_host: config.worker.canonical_host,
      runtime: "emdash",
      emdash_placement: { mode: "smart" },
      emdash_alert_inbox: adminEmail,
      ...(config.worker.emdash?.location === undefined ? {} : { emdash_location: config.worker.emdash.location }),
      ...(config.worker.liveness_routes === undefined ? {} : { liveness_routes: config.worker.liveness_routes }),
      ...(config.worker.build_poll_budget_seconds === undefined ? {} : { build_poll_budget_seconds: config.worker.build_poll_budget_seconds }),
    },
    outputs: { log_path: toRepoRelativePath(prepLogPath) },
  };
  await writeFile(prepHandoffPath, JSON.stringify(prepHandoff, null, 2) + String.fromCharCode(10));
  await deps.runPrep(toRepoRelativePath(prepHandoffPath));
  const prepJson: LaunchJson = await readLaunchJson(launchJsonPath);
  prepJson.prep = { handoffPath: prepHandoffPath, at: new Date().toISOString() };
  await writeLaunchJson(launchJsonPath, prepJson);
  const conversionRaw: string = await readFile(conversionReceiptPath, "utf8");
  const { writtenPaths, packagePath, removedPaths } = parseConversionReceipt(conversionRaw, projectRoot);
  assertImportPackageExists(packagePath);
  const trackedRemovals: string[] = removedPaths.length === 0 ? [] : await listHeadFilesImpl({ project_root: projectRoot, files: removedPaths });
  const recordPath: string = path.join(path.dirname(deployConfigPath), "access-gate.json");
  const plan: GatePlan = workerGatePlan(workerTag, adminEmail, config.worker.workers_dev_url);
  const opened = await deps.openGate(client, plan, recordPath);
  const record: GateRecord = opened.record;
  const credentials: AccessCredentials = opened.credentials;
  registerSecret(credentials.clientId);
  registerSecret(credentials.clientSecret);
  await writeGateCredentials(recordPath, credentials);
  const proof: GateProof = await deps.proveGate(record, credentials, { fetch: fetchImpl, sleep: sleepImpl });
  if (record.plan.kind !== "worker") {
    throw new CodedError("LAUNCH_GUARD_FAILED", "prove:worker-destination expected worker gate plan");
  }
  const expectedProbes: Array<{ method: string; path: string }> = [
    { method: "GET", path: "/" },
    { method: "GET", path: "/_emdash/admin/setup" },
    { method: "POST", path: "/_emdash/api/setup/admin" },
  ];
  for (const expected of expectedProbes) {
    const found = proof.checks.find((check) => {
      let pathname: string = "";
      try {
        pathname = new URL(check.url).pathname;
      } catch {
        pathname = "";
      }
      const hostOk: boolean = check.location_host !== null && check.location_host.endsWith(".cloudflareaccess.com");
      return check.method === expected.method && check.authed === false && check.verdict === "gated" && check.status === 302 && hostOk && pathname === expected.path;
    });
    if (found === undefined) {
      throw new CodedError("LAUNCH_GUARD_FAILED", "prove:anonymous-302 missing " + expected.method + " " + expected.path);
    }
  }
  if (record.app_ids.length === 0) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "prove:policies gate record has no app ids");
  }
  for (const appId of record.app_ids) {
    const app = await client.getAccessApp(appId);
    const destOk: boolean = app.destinations.some((dest) => dest.type === "worker" && (dest as { worker_id?: string }).worker_id === workerTag);
    if (!destOk) {
      throw new CodedError("LAUNCH_GUARD_FAILED", "prove:worker-destination app " + appId + " lacks worker destination");
    }
    const policies: unknown = app.policies;
    const hasAllow: boolean = Array.isArray(policies) && (policies as Array<unknown>).some((entry) => {
      if (!isRecord(entry) || entry["decision"] !== "allow" || !Array.isArray(entry["include"])) return false;
      const includes = entry["include"] as Array<unknown>;
      return includes.some((inc) => isRecord(inc) && isRecord(inc["email"]) && (inc["email"] as Record<string, unknown>)["email"] === adminEmail);
    });
    const hasToken: boolean = Array.isArray(policies) && (policies as Array<unknown>).some((entry) => {
      if (!isRecord(entry) || entry["decision"] !== "non_identity" || !Array.isArray(entry["include"])) return false;
      const includes = entry["include"] as Array<unknown>;
      return includes.some((inc) => isRecord(inc) && isRecord(inc["service_token"]) && (inc["service_token"] as Record<string, unknown>)["token_id"] === record.token_id);
    });
    if (!hasAllow || !hasToken) {
      throw new CodedError("LAUNCH_GUARD_FAILED", "prove:policies app " + appId + " lacks both policies");
    }
  }
  const gateJson: LaunchJson = await readLaunchJson(launchJsonPath);
  gateJson.gate = { recordPath, openedAt: record.created_at };
  await writeLaunchJson(launchJsonPath, gateJson);
  const commit: string = await commitExactFilesImpl({ project_root: projectRoot, files: writtenPaths.concat(trackedRemovals), message: COMMIT_MESSAGE, dry_run: false });
  const bringUpHandoffPath: string = path.join(handoffDir, BRING_UP_HANDOFF_NAME);
  const bringUpLogPath: string = path.join(evidenceDir, "bring-up.log");
  const bringUpHandoff: BringUpHandoff = {
    $schema: "handoff-v1",
    id: "emdash-launch-" + config.worker.name + ":bring-up",
    objective: "emdash launch bring-up",
    inputs: {
      deploy_action: "bring_up",
      project_root: toRepoRelativePath(projectRoot),
      project_config_path: toRepoRelativePath(deployConfigPath),
      registry_path: toRepoRelativePath(registryPath),
    },
    outputs: { log_path: toRepoRelativePath(bringUpLogPath) },
  };
  await writeFile(bringUpHandoffPath, JSON.stringify(bringUpHandoff, null, 2) + String.fromCharCode(10));
  const bringUpHeaders: Record<string, string> = accessHeaders(credentials);
  const bringupStarted: LaunchJson = await readLaunchJson(launchJsonPath);
  bringupStarted.bringup = { startedAt: new Date().toISOString() };
  await writeLaunchJson(launchJsonPath, bringupStarted);
  await deps.runBringUp(toRepoRelativePath(bringUpHandoffPath), { accessHeaders: bringUpHeaders, fetch: fetchImpl, ...(deps.bringUpDeps ?? {}) });
  const bringupJson: LaunchJson = await readLaunchJson(launchJsonPath);
  bringupJson.bringup = { startedAt: bringupStarted.bringup?.startedAt, commit, workerTag, at: new Date().toISOString() };
  await writeLaunchJson(launchJsonPath, bringupJson);
  const siteUrl: string = config.worker.workers_dev_url;
  const clientEnvPath: string = path.join(projectRoot, CLIENT_ENV_NAME);
  let claimToken: string | null = null;
  let claimAdminId: string | null = null;
  let claimSkipped: boolean = false;
  const existingClaimJson: LaunchJson = await readLaunchJson(launchJsonPath);
  // Reconcile: a saved .env token proves a prior claim even when launch.json
  // lost the record (rerun after a failed launch). Verify it and skip setup
  // instead of re-claiming against an already-admin'd site.
  const savedToken: string | null = readEnvFileValue(clientEnvPath, "EMDASH_TOKEN");
  if (savedToken !== null && savedToken !== "") {
    const gateHeaders: Record<string, string> = accessHeaders(credentials);
    let skipOk: boolean = false;
    let skipId: string = existingClaimJson.claim !== undefined ? existingClaimJson.claim.adminId : "reconciled";
    try {
      const meRes = await fetchImpl(base + "/_emdash/api/auth/me", { headers: { Authorization: "Bearer " + savedToken, ...gateHeaders }, redirect: "manual" });
      const meText: string = await meRes.text();
      const meData: Record<string, unknown> | null = envelopeData(parseJsonBody(meText));
      if (meRes.status === 200 && meData !== null && meData["role"] === 50) {
        skipOk = true;
        if (typeof meData["id"] === "string" && (meData["id"] as string) !== "") skipId = meData["id"] as string;
      }
    } catch {
      skipOk = false;
    }
    if (skipOk) {
      claimToken = savedToken;
      claimAdminId = skipId;
      claimSkipped = true;
      registerSecret(claimToken);
    }
  }
  if (!claimSkipped || claimToken === null || claimAdminId === null) {
    const preHeaders: Record<string, string> = accessHeaders(credentials);
    let statusRes: Response | null = null;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      try {
        const res: Response = await fetchImpl(base + "/_emdash/api/setup/status", { headers: preHeaders, redirect: "manual" });
        if (res.status === 200) {
          statusRes = res;
          break;
        }
      } catch {
        // Cold D1 answers 500 or drops while migrating; retry below.
      }
      if (attempt < 5) await sleepImpl(10_000);
    }
    const statusData: Record<string, unknown> | null = statusRes === null ? null : envelopeData(parseJsonBody(await statusRes.text()));
    if (statusRes === null || statusData === null || statusData["step"] !== "start") {
      throw new CodedError("LAUNCH_GUARD_FAILED", "claim:setup-status expected step start");
    }
    const claimHeaders: Record<string, string> = accessHeaders(credentials);
    const claimed: ClaimSetupResult = await deps.claimSetup(siteUrl, claimHeaders, { clientEnvPath, adminEmail, adminName: CLAIM_ADMIN_NAME, evidenceDir });
    claimToken = claimed.token;
    claimAdminId = claimed.adminId;
    claimSkipped = false;
    registerSecret(claimToken);
    const postHeaders: Record<string, string> = { Authorization: "Bearer " + claimToken, ...accessHeaders(credentials) };
    const meRes2 = await fetchImpl(base + "/_emdash/api/auth/me", { headers: postHeaders, redirect: "manual" });
    const meData2: Record<string, unknown> | null = envelopeData(parseJsonBody(await meRes2.text()));
    if (meRes2.status !== 200 || meData2 === null || meData2["role"] !== 50) {
      throw new CodedError("LAUNCH_GUARD_FAILED", "claim:verify-auth-me expected role 50");
    }
    const tokensRes = await fetchImpl(base + "/_emdash/api/admin/api-tokens", { headers: postHeaders, redirect: "manual" });
    const tokensData: Record<string, unknown> | null = envelopeData(parseJsonBody(await tokensRes.text()));
    const tokenItems: unknown = tokensData === null ? null : (tokensData["items"] ?? tokensData["tokens"] ?? tokensData["apiTokens"]);
    const hasAdminScope: boolean = Array.isArray(tokenItems) && (tokenItems as Array<unknown>).some((entry) => {
      if (!isRecord(entry) || !Array.isArray(entry["scopes"])) return false;
      const scopes = entry["scopes"] as Array<unknown>;
      return scopes.length === 1 && scopes[0] === "admin";
    });
    if (tokensRes.status !== 200 || !hasAdminScope) {
      throw new CodedError("LAUNCH_GUARD_FAILED", "claim:token-scopes expected exactly [admin]");
    }
  }
  const finalToken: string = claimToken as string;
  const finalAdminId: string = claimAdminId as string;
  const claimJson: LaunchJson = await readLaunchJson(launchJsonPath);
  claimJson.claim = { adminId: finalAdminId, claimedAt: new Date().toISOString(), skipped: claimSkipped };
  await writeLaunchJson(launchJsonPath, claimJson);
  const importHeaders: Record<string, string> = { Authorization: "Bearer " + finalToken, ...accessHeaders(credentials) };
  const usersRes = await fetchImpl(base + "/_emdash/api/admin/users?limit=100", { headers: importHeaders, redirect: "manual" });
  const usersData: Record<string, unknown> | null = envelopeData(parseJsonBody(await usersRes.text()));
  const userItems: unknown = usersData === null ? null : usersData["items"];
  const role50Count: number = Array.isArray(userItems) ? (userItems as Array<unknown>).filter((entry) => isRecord(entry) && entry["role"] === 50).length : -1;
  if (usersRes.status !== 200 || role50Count !== 1) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "import:users expected exactly one role-50 user");
  }
  const seedPath: string = path.join(projectRoot, "seed", "seed.json");
  let seedSlugs: string[] = [];
  try {
    const seedRaw: string = await readFile(seedPath, "utf8");
    const seedParsed: unknown = JSON.parse(seedRaw) as unknown;
    if (isRecord(seedParsed) && Array.isArray(seedParsed["collections"])) {
      const cols = seedParsed["collections"] as Array<unknown>;
      for (const col of cols) {
        if (isRecord(col) && typeof col["slug"] === "string" && (col["slug"] as string) !== "") seedSlugs.push(col["slug"] as string);
      }
    }
  } catch {
    throw new CodedError("LAUNCH_GUARD_FAILED", "import:seed seed.json unreadable");
  }
  if (seedSlugs.length === 0) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "import:seed seed.json has no collections");
  }
  const manifestRes = await fetchImpl(base + "/_emdash/api/manifest", { headers: importHeaders, redirect: "manual" });
  const manifestData: Record<string, unknown> | null = envelopeData(parseJsonBody(await manifestRes.text()));
  const manifestCols: unknown = manifestData === null ? null : manifestData["collections"];
  if (manifestRes.status !== 200 || !isRecord(manifestCols)) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "import:manifest manifest has no collections");
  }
  for (const slug of seedSlugs) {
    if (!Object.hasOwn(manifestCols as Record<string, unknown>, slug)) {
      throw new CodedError("LAUNCH_GUARD_FAILED", "import:manifest manifest lacks collection " + JSON.stringify(slug));
    }
  }
  const emdashHeaders: string = emdashHeadersValue(credentials);
  const siteImportInput: RunSiteImportInput = { projectRoot, siteUrl, packagePath, token: finalToken, emdashHeaders };
  const importReceipt: ImportReceipt = await deps.runSiteImport(siteImportInput);
  if (importReceipt.verification !== "verified" || importReceipt.receiptDigestValid !== true) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "import:receipt expected verified receipt");
  }
  const importJson: LaunchJson = await readLaunchJson(launchJsonPath);
  importJson.import = { verification: importReceipt.verification, receiptDigestValid: importReceipt.receiptDigestValid, packageDigest: importReceipt.packageDigest, at: new Date().toISOString() };
  await writeLaunchJson(launchJsonPath, importJson);
  await mkdir(path.join(projectRoot, ".emdash"), { recursive: true });
  await writeFile(path.join(projectRoot, ".emdash", "import-receipt.json"), JSON.stringify(importReceipt, null, 2) + "\n");
  const livenessCheck = await (deps.checkLiveness ?? checkLiveness)(
    config.worker.workers_dev_url,
    config.worker.liveness_routes ?? ["/"],
    "validation/workers-dev-liveness",
    {
      headers: accessHeaders(credentials),
      fetch: fetchImpl,
      timeoutMs: EMDASH_LIVENESS_TIMEOUT_MS,
      attempts: EMDASH_LIVENESS_ATTEMPTS,
    },
  );
  if (livenessCheck.skipped) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "liveness:post-import checkLiveness returned no probe evidence");
  }
  const livenessJson: LaunchJson = await readLaunchJson(launchJsonPath);
  livenessJson.liveness = { url: livenessCheck.url, status_code: livenessCheck.status_code, at: new Date().toISOString() };
  await writeLaunchJson(launchJsonPath, livenessJson);
  const smokeConfig = validateDeployConfig(parseYamlFile(await readFile(deployConfigPath, "utf8"), deployConfigPath));
  await persistConfigSyncSmoke(deployConfigPath, smokeConfig, {
    durability_model: smokeConfig.go_live.durability_model,
    workers_dev_post_go_live: smokeConfig.worker.workers_dev_post_go_live,
    smoke_target: livenessCheck.url,
    observed_at: new Date().toISOString(),
  });
  const closeCheck: LaunchJson = await readLaunchJson(launchJsonPath);
  if (closeCheck.import === undefined || closeCheck.import.verification !== "verified" || closeCheck.import.receiptDigestValid !== true) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "close:receipt close requires verified receipt");
  }
  const closure = await deps.closeGate(client, record, recordPath);
  await deleteGateCredentials(recordPath);
  await sleepImpl(POST_CLOSE_WAIT_MS);
  const setupPostRes = await fetchImpl(base + "/_emdash/api/setup/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", redirect: "manual" });
  const setupPostText: string = await setupPostRes.text();
  if (setupPostRes.status !== 400 || !setupPostText.includes("SETUP_COMPLETE")) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "post-close:setup-complete expected 400 SETUP_COMPLETE, got " + String(setupPostRes.status) + " " + setupPostText.slice(0, 80));
  }
  const adminRes = await fetchImpl(base + "/_emdash/admin", { redirect: "manual" });
  await adminRes.body?.cancel().catch(() => undefined);
  const loginLocation: string | null = adminRes.headers.get("location");
  if (adminRes.status !== 302 || loginLocation === null || !loginLocation.includes("/_emdash/admin/login")) {
    throw new CodedError("LAUNCH_GUARD_FAILED", "post-close:login-redirect expected 302 to login");
  }
  const closeJson: LaunchJson = await readLaunchJson(launchJsonPath);
  closeJson.gateClose = { closedAt: closure.closed_at };
  await writeLaunchJson(launchJsonPath, closeJson);
  return { launchJsonPath };
}

const ANSI_ESCAPE_PATTERN: RegExp = new RegExp(String.fromCharCode(27) + "\\[[0-9;]*m", "g");

const parsePlaceholderVersionId = (output: string): string | null => {
  const stripped: string = output.replace(ANSI_ESCAPE_PATTERN, "");
  const match: RegExpMatchArray | null = stripped.match(/^(?:Current )?Version ID:\s*(\S+)/m);
  return match === null ? null : match[1];
};

// TS 5.9.3 drops never-function narrowing (tsconfig pinned version); callers
// that need narrowing throw inline instead of through this helper.
const recoveryUnsafe = (step: string, detail: string): never => {
  throw new CodedError("LAUNCH_RECOVERY_UNSAFE", step + " " + detail);
};

// Returns the single deployment serving versionId at 100%, and only when it is
// also the newest deployment; anything else halts LAUNCH_RECOVERY_UNSAFE.
const assertPlaceholderServing = async (
  client: CfRestClient,
  workerName: string,
  versionId: string,
  expectedDeploymentId: string | null,
): Promise<string> => {
  let deployments: Array<{ id: string; created_on: string; versions?: Array<{ version_id: string; percentage: number }> }> = [];
  try {
    deployments = await client.listDeployments(workerName);
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    recoveryUnsafe("placeholder-serving-read", "could not list deployments for " + JSON.stringify(workerName) + ": " + message);
  }
  const carrying = deployments.filter((deployment) =>
    Array.isArray(deployment.versions) && deployment.versions.some((version) => version.version_id === versionId && version.percentage === 100),
  );
  const serving = carrying[0];
  if (carrying.length !== 1 || serving === undefined) {
    recoveryUnsafe("placeholder-serving", "no deployment serves the placeholder version at 100% for " + JSON.stringify(workerName));
  }
  const newest = deployments.reduce((a, b) => (a.created_on >= b.created_on ? a : b));
  if (newest.id !== serving.id) {
    recoveryUnsafe("placeholder-serving", "a newer deployment superseded the placeholder on " + JSON.stringify(workerName));
  }
  if (expectedDeploymentId !== null && serving.id !== expectedDeploymentId) {
    recoveryUnsafe("placeholder-serving", "the serving placeholder deployment changed on " + JSON.stringify(workerName));
  }
  return serving.id;
};

const triggerUuid = (row: WorkerTriggerRow): string => (typeof row.trigger_uuid === "string" && row.trigger_uuid !== "" ? row.trigger_uuid : String(row.uuid ?? ""));

// A workers.dev deployment takes seconds to propagate; a probe can still hit
// the previous version after the deployment read shows 100%. Retry until every
// route answers 404 or the marker, bounded by accumulated wait.
const assertRecoveryProbesInert = async (
  base: string,
  credentials: AccessCredentials,
  fetchImpl: typeof globalThis.fetch,
  sleepImpl: (milliseconds: number) => Promise<void>,
): Promise<void> => {
  let waitedMs = 0;
  for (;;) {
    const nonInert: string[] = [];
    for (const probe of RECOVERY_PROBE_ROUTES) {
      const response: Response = await fetchImpl(base + probe.path, {
        method: probe.method,
        headers: probe.method === "POST" ? { ...accessHeaders(credentials), "Content-Type": "application/json" } : accessHeaders(credentials),
        ...(probe.method === "POST" ? { body: "{}" } : {}),
        redirect: "manual",
      });
      await response.body?.cancel().catch(() => undefined);
      const status: number = response.status;
      if (status !== 404 && response.headers.get(PLACEHOLDER_MARKER_HEADER) !== PLACEHOLDER_MARKER) {
        nonInert.push(probe.method + " " + probe.path + " answered " + String(status));
      }
    }
    if (nonInert.length === 0) return;
    if (waitedMs >= RECOVERY_PROBE_BUDGET_MS) {
      recoveryUnsafe("placeholder-serving", "routes never answered inert after " + String(RECOVERY_PROBE_BUDGET_MS) + " ms: " + nonInert.join(","));
    }
    await sleepImpl(RECOVERY_PROBE_INTERVAL_MS);
    waitedMs += RECOVERY_PROBE_INTERVAL_MS;
  }
};

const defaultDeployPlaceholder = async (input: { projectRoot: string; workerName: string; deployConfigPath?: string; registryPath?: string }): Promise<DeployPlaceholderResult> => {
  const projectRoot: string = path.resolve(input.projectRoot);
  const deployConfigPath: string = input.deployConfigPath !== undefined
    ? input.deployConfigPath
    : path.join(projectRoot, "infrastructure", "project-deploy.yaml");
  const config = validateDeployConfig(parseYamlFile(await readFile(deployConfigPath, "utf8"), deployConfigPath));
  const registryPath: string = input.registryPath ?? discoverSiblingRegistry(deployConfigPath) ?? deployConfigPath;
  const registry = validateRegistry(parseYamlFile(await readFile(registryPath, "utf8"), registryPath));
  const account = resolveAccount(registry, config);
  const wrangler = createWranglerRunner(account, false, projectRoot);
  const output: string = await wrangler.text(
    ["deploy", "--config", PLACEHOLDER_KIT_CONFIG, "--name", input.workerName],
    "validation/launch-recovery-placeholder",
    "WRANGLER_DEPLOY_FAILED",
  );
  const versionId: string | null = parsePlaceholderVersionId(output);
  if (versionId === null) {
    throw new CodedError("LAUNCH_RECOVERY_UNSAFE", "placeholder-deploy wrangler output carried no Version ID for " + JSON.stringify(input.workerName));
  }
  return { versionId };
};

export async function recoverGateClose(input: RecoverGateCloseInput, deps: RecoverGateCloseDeps): Promise<RecoverGateCloseResult> {
  const evidenceDir: string = path.resolve(input.evidenceDir);
  const recordPath: string = path.resolve(input.recordPath);
  const launchJsonPath: string = path.join(evidenceDir, LAUNCH_JSON_NAME);
  const launchData: LaunchJson = await readLaunchJson(launchJsonPath);
  if (!existsSync(recordPath)) return { closed: false, recovered: false };
  let record: GateRecord;
  try {
    const raw: string = await readFile(recordPath, "utf8");
    record = JSON.parse(raw) as GateRecord;
  } catch {
    return { closed: false, recovered: false };
  }
  if (typeof record.closed_at === "string" && record.closed_at !== "") return { closed: false, recovered: false };
  const client: CfRestClient = await deps.createCfRestClient();

  // Verified imports and paths-kind gates retain the close-only recovery path.
  if (record.plan.kind !== "worker" || launchData.import?.verification === "verified") {
    const closure = await deps.closeGate(client, record, recordPath);
    await deleteGateCredentials(recordPath);
    const json: LaunchJson = await readLaunchJson(launchJsonPath);
    json.gateClose = { closedAt: closure.closed_at };
    await writeLaunchJson(launchJsonPath, json);
    return { closed: true, recovered: false };
  }

  const fetchImpl: typeof globalThis.fetch = deps.fetch ?? globalThis.fetch;
  const sleepImpl: (milliseconds: number) => Promise<void> = deps.sleep ?? ((ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms)));
  const credentials: AccessCredentials | null = await (deps.readGateCredentials ?? readGateCredentialsFromFile)(recordPath);
  if (credentials === null) {
    recoveryUnsafe("gate-credentials", "no access-gate.credentials.json beside the gate record; re-run recovery with credentials restored before closing");
  }
  const gateCredentials: AccessCredentials = credentials as AccessCredentials;
  const deployPlaceholderImpl = deps.deployPlaceholder;
  if (deployPlaceholderImpl === undefined) {
    throw new CodedError("LAUNCH_RECOVERY_UNSAFE", "placeholder-deploy no deployPlaceholder implementation; pass --project or inject the dep");
  }
  const deployPlaceholder = deployPlaceholderImpl;
  const deployConfigPath: string = path.resolve(input.deployConfigPath);
  const config = validateDeployConfig(parseYamlFile(await readFile(deployConfigPath, "utf8"), deployConfigPath));
  // workerTag is the hex builds tag; the placeholder deploy and the
  // deployments readback need the script name, config.worker.name.
  const scriptName: string = config.worker.name;
  const workerTag: string = record.plan.workerTag;
  const siteUrl: string = record.plan.baseUrl;
  const deployed = await deployPlaceholder({
    projectRoot: input.projectRoot ?? "",
    workerName: scriptName,
  });
  const placeholderDeploymentId: string = await assertPlaceholderServing(client, scriptName, deployed.versionId, null);
  const base: string = siteUrl.replace(/\/+$/, "");
  await assertRecoveryProbesInert(base, gateCredentials, fetchImpl, sleepImpl);

  const pendingNow = (row: WorkerBuildRow): boolean => !TERMINAL_BUILD_OUTCOMES.has(String(row.build_outcome ?? ""));
  const pendingIds = (rows: WorkerBuildRow[]): string[] => rows.filter(pendingNow).map((row) => String(row.build_uuid ?? row.uuid ?? "unknown"));

  await client.listWorkerBuilds(workerTag);

  const listed = await client.listWorkerTriggers(workerTag);
  const deleteUuids: string[] = [];
  const persistedTrigger: string | null = config.builds?.production_trigger_uuid ?? null;
  if (persistedTrigger !== null && persistedTrigger !== "") deleteUuids.push(persistedTrigger);
  for (const row of listed) {
    const uuid: string = triggerUuid(row);
    if (uuid !== "" && !deleteUuids.includes(uuid)) deleteUuids.push(uuid);
  }
  const deleteErrors: string[] = [];
  for (const uuid of deleteUuids) {
    try {
      await client.deleteBuildTrigger(uuid);
    } catch (error: unknown) {
      const message: string = error instanceof Error ? error.message : String(error);
      deleteErrors.push(uuid + ":" + message);
    }
  }
  const rereadUuids: string[] = (await client.listWorkerTriggers(workerTag)).map(triggerUuid).filter((uuid) => uuid !== "");
  if (rereadUuids.length > 0) {
    recoveryUnsafe("trigger-delete", "build triggers still listed after delete: " + rereadUuids.join(","));
  }
  if (deleteErrors.length > 0) {
    recoveryUnsafe("trigger-delete", "build trigger deletes failed: " + deleteErrors.join(","));
  }

  // Poll builds until every row is terminal; budget is accumulated wait so a
  // no-op sleep dep still exhausts it deterministically.
  let waitedMs = 0;
  let buildPolls = 0;
  for (;;) {
    const pending = pendingIds(await client.listWorkerBuilds(workerTag));
    buildPolls += 1;
    if (pending.length === 0) break;
    if (waitedMs >= RECOVERY_BUILD_POLL_BUDGET_MS) {
      recoveryUnsafe("build-quiescence", "builds still pending after " + String(RECOVERY_BUILD_POLL_BUDGET_MS) + " ms: " + pending.join(","));
    }
    await sleepImpl(RECOVERY_BUILD_POLL_INTERVAL_MS);
    waitedMs += RECOVERY_BUILD_POLL_INTERVAL_MS;
  }

  await assertPlaceholderServing(client, scriptName, deployed.versionId, placeholderDeploymentId);

  const finalClose = await deps.closeGate(client, record, recordPath);
  await deleteGateCredentials(recordPath);
  const recovered: LaunchJson = await readLaunchJson(launchJsonPath);
  recovered.gateClose = { closedAt: finalClose.closed_at };
  recovered.recovery = { recoveredAt: new Date().toISOString(), placeholderDeploymentId, deletedTriggerUuids: deleteUuids, buildPolls };
  await writeLaunchJson(launchJsonPath, recovered);

  if (config.builds !== undefined && config.builds.production_trigger_uuid !== undefined) {
    const nextConfig = { ...config, builds: { ...config.builds } } as ProjectDeployConfig & { builds: Record<string, unknown> };
    const nextBuilds: Record<string, unknown> = nextConfig.builds;
    delete nextBuilds["production_trigger_uuid"];
    // builds.provisioned is a marker asserting the full trigger quartet
    // (dependentRequired); with production_trigger_uuid gone it is
    // unsatisfiable, so the marker must go with it.
    if (nextBuilds["provisioned"] === true) {
      delete nextBuilds["provisioned"];
    }
    await writeYamlAtomic(deployConfigPath, nextConfig, projectDeploySchema);
  }
  return { closed: true, recovered: true };
}

export interface RunEmailReadyInput {
  projectRoot: string;
  registryPath: string;
  deployConfigPath: string;
}

export interface RunEmailReadyDeps {
  fetch?: typeof globalThis.fetch;
}

export async function runEmailReady(input: RunEmailReadyInput, deps?: RunEmailReadyDeps): Promise<void> {
  const projectRoot: string = path.resolve(input.projectRoot);
  const registryPath: string = path.resolve(input.registryPath);
  const deployConfigPath: string = path.resolve(input.deployConfigPath);
  const fetchImpl: typeof globalThis.fetch = deps?.fetch ?? globalThis.fetch;
  const registry = validateRegistry(parseYamlFile(await readFile(registryPath, "utf8"), registryPath));
  const config = validateDeployConfig(parseYamlFile(await readFile(deployConfigPath, "utf8"), deployConfigPath));
  const { adminEmail } = resolveLaunchAdmin(registry, config);
  const url: string = launchBaseUrl(config) + "/_emdash/api/settings/email";
  const envPath: string = path.join(projectRoot, CLIENT_ENV_NAME);
  const token: string | null = readEnvFileValue(envPath, "EMDASH_TOKEN");
  if (token === null || token === "") {
    throw new CodedError("EMAIL_READY_FAILED", "method=POST url=" + url + " status=none body=EMDASH_TOKEN missing in " + envPath);
  }
  registerSecret(token);
  let res: Response;
  try {
    res = await fetchImpl(url, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "X-EmDash-Request": "1",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ to: adminEmail }),
    });
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    throw new CodedError("EMAIL_READY_FAILED", "method=POST url=" + url + " status=none body=" + message);
  }
  const text: string = await res.text();
  const data: Record<string, unknown> | null = envelopeData(parseJsonBody(text));
  if (!res.ok || data === null || data["success"] !== true) {
    throw new CodedError("EMAIL_READY_FAILED", "method=POST url=" + url + " status=" + String(res.status) + " body=" + text.slice(0, 400));
  }
  console.log("email-ready: ok");
}

// ---------------------------------------------------------------------------
// CLI (R1): --preflight | --launch | --recover-gate-close | --email-ready.
// Appended without
// touching module logic above. The setup-claim driver loads through a
// dynamic import, keeping the default-browser-policy gate green.
// ---------------------------------------------------------------------------

import { runBringUp as runBringUpReal, runPrep as runPrepReal } from "../../dev-cf-workers-deploy/scripts/deploy-core";
import { closeGate as closeGateReal, openGate as openGateReal, proveGate as proveGateReal } from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import { createCfRestClient as createCfRestClientReal } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { runEmdashPreflight as runEmdashPreflightReal } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { redact as redactCli } from "../../_shared/libraries/secret-env";
import { runSiteImport as runSiteImportReal } from "./import";

export type LaunchCliMode = "preflight" | "launch" | "recover" | "email-ready";

export interface LaunchCliArgs {
  mode: LaunchCliMode;
  project: string;
  registry: string;
  deployConfig: string;
  evidenceDir: string;
  conversionReceipt: string;
  handoffs: string;
  compositionMaps: string;
}

export interface LaunchCliDeps extends Partial<LaunchDeps> {
  recoverClientFactory?: () => CfRestClient | Promise<CfRestClient>;
  deployPlaceholder?: (input: { projectRoot: string; workerName: string }) => Promise<DeployPlaceholderResult>;
  readGateCredentials?: (recordPath: string) => Promise<AccessCredentials | null>;
  sleep?: (milliseconds: number) => Promise<void>;
  fetch?: typeof globalThis.fetch;
}

export function parseArgs(argv: string[]): LaunchCliArgs {
  const args: LaunchCliArgs = { mode: "" as LaunchCliMode, project: "", registry: "", deployConfig: "", evidenceDir: "", conversionReceipt: "", handoffs: "", compositionMaps: "" };
  let modeCount = 0;
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    const take = (): string => {
      if (next === undefined || next.startsWith("--")) throw new CodedError("USAGE", "missing value for " + flag);
      i++;
      return next;
    };
    const takeMode = (mode: LaunchCliMode): void => {
      modeCount++;
      args.mode = mode;
    };
    if (flag === "--preflight") takeMode("preflight");
    else if (flag === "--launch") takeMode("launch");
    else if (flag === "--recover-gate-close") takeMode("recover");
    else if (flag === "--email-ready") takeMode("email-ready");
    else if (flag === "--project") args.project = take();
    else if (flag === "--registry") args.registry = take();
    else if (flag === "--deploy-config") args.deployConfig = take();
    else if (flag === "--evidence-dir") args.evidenceDir = take();
    else if (flag === "--conversion-receipt") args.conversionReceipt = take();
    else if (flag === "--handoffs") args.handoffs = take();
    else if (flag === "--composition-maps") args.compositionMaps = take();
    else if (flag.startsWith("--project=")) args.project = flag.slice("--project=".length);
    else if (flag.startsWith("--registry=")) args.registry = flag.slice("--registry=".length);
    else if (flag.startsWith("--deploy-config=")) args.deployConfig = flag.slice("--deploy-config=".length);
    else if (flag.startsWith("--evidence-dir=")) args.evidenceDir = flag.slice("--evidence-dir=".length);
    else if (flag.startsWith("--conversion-receipt=")) args.conversionReceipt = flag.slice("--conversion-receipt=".length);
    else if (flag.startsWith("--handoffs=")) args.handoffs = flag.slice("--handoffs=".length);
    else if (flag.startsWith("--composition-maps=")) args.compositionMaps = flag.slice("--composition-maps=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (modeCount !== 1) throw new CodedError("USAGE", "required: exactly one of --preflight, --launch, --recover-gate-close, --email-ready");
  if (args.mode === "preflight") {
    if (args.conversionReceipt !== "" || args.handoffs !== "") throw new CodedError("USAGE", "--conversion-receipt and --handoffs need --launch");
    if (args.project === "" || args.registry === "" || args.deployConfig === "" || args.evidenceDir === "" || args.compositionMaps === "") {
      throw new CodedError("USAGE", "required: --preflight --project <path> --registry <path> --deploy-config <path> --evidence-dir <dir> --composition-maps <dir>");
    }
  } else if (args.mode === "launch") {
    if (args.compositionMaps !== "") throw new CodedError("USAGE", "--composition-maps needs --preflight");
    if (args.project === "" || args.registry === "" || args.deployConfig === "" || args.evidenceDir === "" || args.conversionReceipt === "" || args.handoffs === "") {
      throw new CodedError("USAGE", "required: --launch --project <path> --registry <path> --deploy-config <path> --evidence-dir <dir> --conversion-receipt <path> --handoffs <dir>");
    }
  } else if (args.mode === "email-ready") {
    if (args.evidenceDir !== "" || args.conversionReceipt !== "" || args.handoffs !== "" || args.compositionMaps !== "") {
      throw new CodedError("USAGE", "--email-ready takes only --project, --registry, and --deploy-config");
    }
    if (args.project === "" || args.registry === "" || args.deployConfig === "") {
      throw new CodedError("USAGE", "required: --email-ready --project <path> --registry <path> --deploy-config <path>");
    }
  } else {
    if (args.conversionReceipt !== "" || args.handoffs !== "" || args.compositionMaps !== "") {
      throw new CodedError("USAGE", "--recover-gate-close takes only --deploy-config, --evidence-dir, and optional --project, --registry");
    }
    if (args.deployConfig === "" || args.evidenceDir === "") {
      throw new CodedError("USAGE", "required: --recover-gate-close --deploy-config <path> --evidence-dir <dir>");
    }
  }
  return args;
}

const REGISTRY_SIBLING_NAMES: string[] = ["deploy-registry.json", "deploy-registry.yaml", "deploy-registry.yml", "registry.json", "registry.yaml", "registry.yml"];

const discoverSiblingRegistry = (deployConfigPath: string): string | null => {
  const dir: string = path.dirname(path.resolve(deployConfigPath));
  for (const name of REGISTRY_SIBLING_NAMES) {
    const candidate: string = path.join(dir, name);
    if (existsSync(candidate)) return candidate;
  }
  return null;
};

export async function cliMain(argv: string[], deps?: LaunchCliDeps): Promise<void> {
  const args: LaunchCliArgs = parseArgs(argv);
  if (args.mode === "preflight") {
    const result = await runLaunchPreflight({
      projectRoot: path.resolve(args.project),
      registryPath: path.resolve(args.registry),
      deployConfigPath: path.resolve(args.deployConfig),
      evidenceDir: path.resolve(args.evidenceDir),
      compositionMapsDir: path.resolve(args.compositionMaps),
    });
    console.log("preflight: ok path=" + result.evidencePath);
    return;
  }
  if (args.mode === "launch") {
    const { claimSetup } = await import("./setup-claim.playwright");
    const real: LaunchDeps = {
      runEmdashPreflight: runEmdashPreflightReal,
      openGate: openGateReal,
      proveGate: proveGateReal,
      closeGate: closeGateReal,
      runPrep: (handoffPath: string): Promise<unknown> => runPrepReal(handoffPath),
      runBringUp: (handoffPath: string, bringDeps?: BringUpDependencies): Promise<unknown> =>
        runBringUpReal(handoffPath, bringDeps ?? {}),
      runSiteImport: runSiteImportReal,
      claimSetup,
      createCfRestClient: createCfRestClientReal,
    };
    const effective: LaunchDeps = { ...real, ...deps };
    const result = await runLaunch(
      {
        projectRoot: path.resolve(args.project),
        registryPath: path.resolve(args.registry),
        deployConfigPath: path.resolve(args.deployConfig),
        evidenceDir: path.resolve(args.evidenceDir),
        handoffDir: path.resolve(args.handoffs),
        conversionReceiptPath: path.resolve(args.conversionReceipt),
      },
      effective,
    );
    console.log("launch: ok path=" + result.launchJsonPath);
    return;
  }
  if (args.mode === "email-ready") {
    await runEmailReady(
      {
        projectRoot: path.resolve(args.project),
        registryPath: path.resolve(args.registry),
        deployConfigPath: path.resolve(args.deployConfig),
      },
      { fetch: deps?.fetch },
    );
    return;
  }
  const deployConfigAbs: string = path.resolve(args.deployConfig);
  const evidenceAbs: string = path.resolve(args.evidenceDir);
  const recordPath: string = path.join(path.dirname(deployConfigAbs), "access-gate.json");
  const registryOpt: string | null = args.registry === "" ? null : path.resolve(args.registry);
  const result = await recoverGateClose(
    { evidenceDir: evidenceAbs, recordPath, deployConfigPath: deployConfigAbs, projectRoot: args.project === "" ? undefined : path.resolve(args.project) },
    {
      closeGate: deps?.closeGate ?? closeGateReal,
      createCfRestClient: deps?.recoverClientFactory ?? (async (): Promise<CfRestClient> => {
        const registryPath: string | null = registryOpt ?? discoverSiblingRegistry(deployConfigAbs);
        if (registryPath === null) {
          throw new CodedError("USAGE", "recover needs --registry <path> (no deploy-registry beside the deploy config)");
        }
        const registry = validateRegistry(parseYamlFile(await readFile(registryPath, "utf8"), registryPath));
        const config = validateDeployConfig(parseYamlFile(await readFile(deployConfigAbs, "utf8"), deployConfigAbs));
        return createCfRestClientReal(resolveAccount(registry, config), false);
      }),
      deployPlaceholder: deps?.deployPlaceholder ?? (args.project === "" ? undefined : async (placeholderInput: { projectRoot: string; workerName: string }): Promise<DeployPlaceholderResult> => {
        return await defaultDeployPlaceholder({ ...placeholderInput, deployConfigPath: deployConfigAbs, registryPath: registryOpt ?? undefined });
      }),
      readGateCredentials: deps?.readGateCredentials,
      fetch: deps?.fetch,
      sleep: deps?.sleep,
    },
  );
  console.log("closed=" + String(result.closed));
}

if (import.meta.main) {
  try {
    await cliMain(process.argv.slice(2));
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    if (error instanceof DeployHalt) {
      console.error(redactCli(error.message));
      process.exit(1);
    }
    console.error("LAUNCH_FAILED: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}

