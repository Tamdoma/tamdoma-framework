#!/usr/bin/env bun
/**
 * run-upgrade.ts -- the `upgrade` route runner.
 *
 * One CLI file with four subcommands:
 *   run               freeze -> scheduled-check -> recovery-point -> bump ->
 *                     checkpoint(bump) -> push -> checkpoint(push) -> go|no-go
 *   decide            apply a go|no-go decision to a record awaiting it
 *   record-db-restore record the operator-run d1 restore evidence
 *   unfreeze          close a recorded open access gate and prove the login path
 *
 * `run` holds the freeze service-token credentials in this one process from
 * freeze through go/no-go; they are never serialized into the record, the gate
 * record, or console output.
 *
 * Deps-injected like launch-core.ts: cliMain(argv, deps?) with real deps
 * assembled at the bottom behind import.meta.main.
 */

import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml, load as loadYaml } from "js-yaml";
import { readSecret, redact, registerSecret } from "../../_shared/libraries/secret-env";
import { writeJsonAtomic } from "../../_shared/libraries/atomic-write";
import {
  accessHeaders,
  closeGate as closeGateReal,
  openGate as openGateReal,
  pathFreezePlan,
  proveGate as proveGateReal,
} from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import type {
  AccessCredentials,
  GateClosure,
  GatePlan,
  GateProof,
  GateRecord,
} from "../../dev-cf-workers-deploy/scripts/libraries/access-gate";
import { resolveAccount } from "../../dev-cf-workers-deploy/scripts/libraries/env-resolver";
import { createCfRestClient as createCfRestClientReal } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import type { CfRestClient } from "../../dev-cf-workers-deploy/scripts/libraries/cf-rest";
import { createWranglerRunner as createWranglerRunnerReal } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import type { WranglerRunner } from "../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";
import {
  commitExactFiles as commitExactFilesReal,
  pushProductionBranch as pushProductionBranchReal,
  resolveTransportRemote as resolveTransportRemoteReal,
  verifyRemoteProductionCommit as verifyRemoteProductionCommitReal,
} from "../../dev-cf-workers-deploy/scripts/libraries/repo-provision";
import type { GitCommandRunner, GitCommandResult, TransportRemote } from "../../dev-cf-workers-deploy/scripts/libraries/repo-provision";
import { assertBuildCommit, checkLiveness, verifyDeployedSitemap } from "../../dev-cf-workers-deploy/scripts/deploy-core";
import {
  NOT_FOUND,
  readBackupObject,
  readRunRecord,
  uploadBackupObject as uploadBackupObjectReal,
} from "../../admin-emdash-fleet/scripts/libraries/backup-store";
import type {
  DeployAccountsRegistry,
  ProjectDeployConfig,
  ResolvedCloudflareAccount,
} from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import {
  UpgradeHalt,
  applyDecision,
  assertCanaryRecord,
  assertExactPair,
  dueScheduled,
  freezePlan,
  halt,
} from "./libraries/upgrade-plan";
import type {
  ScheduledItem,
  UpgradeAwaitingStep,
  UpgradeDecision,
  UpgradePackageJson,
  UpgradeRecord,
} from "./libraries/upgrade-plan";
import upgradeRecordSchemaJson from "../data/upgrade-record.schema.json";
import { fileURLToPath } from "node:url";

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const recordSchema: Record<string, unknown> = { ...(upgradeRecordSchemaJson as Record<string, unknown>) };
delete recordSchema.$id;

const RECORD_VERSION = "1.0.0";
const DEFAULT_WINDOW_MINUTES = 120;
const CHECKPOINT_POLL_MS = 30_000;
const CHECKPOINT_TIMEOUT_MS = 12 * 60 * 60 * 1000;
const BUILD_POLL_INTERVAL_MS = 15_000;
const BUILD_POLL_DEFAULT_BUDGET_SECONDS = 1200;
const FIRST_RESPONSE_BUDGET_MS = 120_000;
const FIRST_RESPONSE_RETRY_MS = 5_000;
const CONTENT_PAGE_LIMIT = 100;
const PLAYWRIGHT_FALLBACK_PIN = "1.63.0";

type JsonObject = Record<string, unknown>;

// The on-disk record: the library's UpgradeRecord plus the schema-owned
// fields. The schema allows bump as "none" or an object, so the commit pair
// nests inside bump (commit/pre_head); records written by earlier drafts and
// the test seeds carry top-level pre_bump_head/bump_commit, which bumpInfo()
// reads too. bump: "none" stores pre_head under recovery.pre_bump_head.
type BumpDetail = { commit: string; pre_head: string; bun_version?: string };
type RecordFile = Omit<UpgradeRecord, "bump"> & {
  workspace?: string;
  bump?: "none" | BumpDetail | null;
  unfreeze?: unknown;
  finished_at?: string | null;
  error?: { code: string; message: string } | null;
};

export type UpgradeRunnerResult = { stdout: string; stderr: string; exit_code: number };
export type UpgradeRunner = {
  text(args: string[]): Promise<UpgradeRunnerResult>;
  exportToFile(args: string[], outputPath: string): Promise<unknown>;
};

export type UpgradeSpawnInput = { cmd: string[]; cwd: string; env?: Record<string, string | undefined> };
export type UpgradeSpawn = (input: UpgradeSpawnInput) => Promise<UpgradeRunnerResult>;

export interface UpgradeDeps {
  client?: CfRestClient;
  createCfRestClient?: (account: ResolvedCloudflareAccount, dryRun: boolean) => CfRestClient;
  createWranglerRunner?: (account: ResolvedCloudflareAccount, dryRun: boolean, projectRoot: string) => WranglerRunner;
  runner?: UpgradeRunner;
  // Throwing runner used by backup-store calls that signal via exceptions.
  rawRunner?: WranglerRunner;
  openGate?: (client: CfRestClient, plan: GatePlan, recordPath: string) => Promise<{ record: GateRecord; credentials: AccessCredentials }>;
  proveGate?: (
    record: GateRecord,
    credentials: AccessCredentials,
    recordPath: string,
    deps?: { fetch?: typeof globalThis.fetch; sleep?: (milliseconds: number) => Promise<void> },
  ) => Promise<GateProof>;
  closeGate?: (client: CfRestClient, record: GateRecord, recordPath: string) => Promise<GateClosure>;
  commitExactFiles?: (input: { project_root: string; files: string[]; message: string; dry_run: boolean }) => Promise<string>;
  pushProductionBranch?: (input: { project_root: string; production_branch: string }) => Promise<boolean>;
  verifyRemoteProductionCommit?: (input: { project_root: string; production_branch: string; expected_commit: string }) => Promise<boolean>;
  resolveTransportRemote?: (input: {
    account: ResolvedCloudflareAccount;
    owner: string;
    name: string;
    project_root: string;
    production_branch: string;
  }) => Promise<TransportRemote>;
  fetch?: typeof globalThis.fetch;
  readSecret?: (envVar: string) => { ok: true; value: string } | { ok: false; envVar: string; remediation: string };
  readFile?: (filePath: string) => Promise<string>;
  writeJsonAtomic?: (filePath: string, value: unknown, schema: object) => Promise<void>;
  uploadBackupObject?: (key: string, filePath: string) => Promise<unknown>;
  readBackupObject?: (key: string) => Promise<string>;
  readBackupManifest?: () => Promise<{ deployed_commit: string }>;
  readCanaryRecord?: () => Promise<unknown>;
  writeCanaryRecord?: (record: JsonObject) => Promise<unknown>;
  spawn?: UpgradeSpawn;
  git?: GitCommandRunner;
  bunInstall?: () => Promise<unknown>;
  readBunVersion?: () => Promise<string>;
  runBackupSite?: () => Promise<{ run_id: string }>;
  runRestoreDrill?: (runId: string) => Promise<{ evidence_path: string }>;
  runFreezeCheck?: (input: { baseUrl: string; evidenceDir: string }) => Promise<{ trace_path: string }>;
  runMigrate?: (mode: "status" | "check") => Promise<{ exit_code: number; pending?: number; unknownApplied?: number }>;
  checkLiveness?: typeof checkLiveness;
  verifyDeployedSitemap?: typeof verifyDeployedSitemap;
  sleep?: (milliseconds: number) => Promise<void>;
  now?: () => Date;
}

// ---------------------------------------------------------------------------
// CLI parse
// ---------------------------------------------------------------------------

type Subcommand = "run" | "decide" | "record-db-restore" | "unfreeze";

interface CliArgs {
  mode: Subcommand;
  projectPath: string;
  workspace: string;
  deployConfig: string;
  registry: string;
  record: string;
  targetVersion: string;
  windowMinutes: number;
  canary: boolean;
  step: string;
  decision: string;
  undoBookmark: string;
}

const USAGE = "usage: run-upgrade.ts <run|decide|record-db-restore|unfreeze> [flags]";

const RUN_ALLOWED = new Set([
  "--project-path",
  "--workspace",
  "--deploy-config",
  "--registry",
  "--target-version",
  "--window-minutes",
  "--canary",
]);
const DECIDE_ALLOWED = new Set(["--project-path", "--workspace", "--deploy-config", "--registry", "--record", "--step", "--decision"]);
const RESTORE_ALLOWED = new Set(["--project-path", "--workspace", "--deploy-config", "--registry", "--record", "--undo-bookmark"]);
const UNFREEZE_ALLOWED = new Set(["--project-path", "--workspace", "--deploy-config", "--registry"]);

export function parseArgs(argv: string[]): CliArgs {
  const sub = argv[0];
  if (sub !== "run" && sub !== "decide" && sub !== "record-db-restore" && sub !== "unfreeze") {
    throw new CodedError("USAGE", USAGE);
  }
  const allowed = sub === "run" ? RUN_ALLOWED : sub === "decide" ? DECIDE_ALLOWED : sub === "record-db-restore" ? RESTORE_ALLOWED : UNFREEZE_ALLOWED;
  const args: CliArgs = {
    mode: sub,
    projectPath: "",
    workspace: "",
    deployConfig: "",
    registry: "",
    record: "",
    targetVersion: "",
    windowMinutes: DEFAULT_WINDOW_MINUTES,
    canary: false,
    step: "",
    decision: "",
    undoBookmark: "",
  };
  const assign = (flag: string, value: string): void => {
    if (flag === "--project-path") args.projectPath = value;
    else if (flag === "--workspace") args.workspace = value;
    else if (flag === "--deploy-config") args.deployConfig = value;
    else if (flag === "--registry") args.registry = value;
    else if (flag === "--record") args.record = value;
    else if (flag === "--target-version") args.targetVersion = value;
    else if (flag === "--window-minutes") {
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new CodedError("USAGE", "--window-minutes must be a positive integer");
      }
      args.windowMinutes = parsed;
    } else if (flag === "--step") args.step = value;
    else if (flag === "--decision") args.decision = value;
    else if (flag === "--undo-bookmark") args.undoBookmark = value;
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag) + "; " + USAGE);
  };
  for (let i = 1; i < argv.length; i++) {
    const raw = argv[i] as string;
    let flag = raw;
    let inline: string | null = null;
    const eq = raw.indexOf("=");
    if (raw.startsWith("--") && eq > 2) {
      inline = raw.slice(eq + 1);
      flag = raw.slice(0, eq);
    }
    if (!allowed.has(flag)) {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(raw) + "; " + USAGE);
    }
    if (flag === "--canary") {
      if (inline !== null) throw new CodedError("USAGE", "--canary takes no value");
      args.canary = true;
      continue;
    }
    if (inline !== null) {
      assign(flag, inline);
      continue;
    }
    const next = argv[i + 1] as string | undefined;
    if (next === undefined || next.startsWith("--")) {
      throw new CodedError("USAGE", "missing value for " + flag);
    }
    i++;
    assign(flag, next);
  }
  const need = (detail: string): never => {
    throw new CodedError("USAGE", sub + " requires " + detail);
  };
  if (sub === "run") {
    if (args.projectPath === "") need("--project-path <path>");
    if (args.workspace === "") need("--workspace <ws>");
    if (args.deployConfig === "") need("--deploy-config <path>");
    if (args.registry === "") need("--registry <path>");
  } else if (sub === "decide") {
    if (args.step !== "bump" && args.step !== "push") need("--step bump|push");
    if (args.decision !== "go" && args.decision !== "no-go") need("--decision go|no-go");
    if (args.record === "" && (args.projectPath === "" || args.workspace === "")) {
      need("--record <path> or --project-path <p> --workspace <ws>");
    }
  } else if (sub === "record-db-restore") {
    if (args.undoBookmark === "") need("--undo-bookmark <bookmark>");
    if (args.record === "" && (args.projectPath === "" || args.workspace === "")) {
      need("--record <path> or --project-path <p> --workspace <ws>");
    }
  } else if (args.deployConfig === "") {
    need("--deploy-config <path>");
  }
  return args;
}

// ---------------------------------------------------------------------------
// Record IO
// ---------------------------------------------------------------------------

const recordDirFor = (projectPath: string, workspace: string): string =>
  path.join(projectPath, ".spec", "workspaces", workspace, "infrastructure");

const gateRecordPathFor = (deployConfigPath: string): string =>
  path.join(path.dirname(deployConfigPath), "access-gate.json");

const listRecordFiles = async (recordDir: string): Promise<string[]> => {
  if (!existsSync(recordDir)) return [];
  const names = await readdir(recordDir);
  return names.filter((name) => name.startsWith("upgrade-") && name.endsWith(".json")).sort();
};

const readRecordFile = async (recordPath: string): Promise<RecordFile | null> => {
  try {
    const parsed: unknown = JSON.parse(await readFile(recordPath, "utf8"));
    return isRecord(parsed) ? (parsed as RecordFile) : null;
  } catch {
    return null;
  }
};

const readRecordFileOrHalt = async (recordPath: string): Promise<RecordFile> => {
  const record = await readRecordFile(recordPath);
  if (record === null) {
    throw new CodedError("UPGRADE_RECORD_MISSING", "upgrade record unreadable: " + recordPath);
  }
  return record;
};

// Fresh records carry record_version 1.0.0 and validate against
// upgrade-record.schema.json on every write. Older/seeded records predate the
// schema; they stay writable unvalidated.
const writeRecordFile = async (deps: UpgradeDeps, recordPath: string, record: RecordFile): Promise<void> => {
  const writer = deps.writeJsonAtomic ?? writeJsonAtomic;
  const schema: object = record.record_version === RECORD_VERSION ? recordSchema : {};
  await writer(recordPath, record, schema);
};

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value !== "") return value;
  }
  return null;
};

const bumpInfo = (record: RecordFile): { preHead: string | null; commit: string | null } => {
  const top = record as JsonObject;
  const bump: JsonObject | null = isRecord(record.bump) ? record.bump : null;
  const recovery = isRecord(record.recovery) ? record.recovery : null;
  return {
    preHead: pickString(
      bump === null ? undefined : bump["pre_bump_head"],
      bump === null ? undefined : bump["pre_head"],
      recovery === null ? undefined : recovery["pre_bump_head"],
      top["pre_bump_head"],
    ),
    commit: pickString(
      bump === null ? undefined : bump["bump_commit"],
      bump === null ? undefined : bump["commit"],
      top["bump_commit"],
    ),
  };
};

const safeMessage = (error: unknown): string => redact(error instanceof Error ? error.message : String(error));

const codedEntry = (error: unknown): { code: string; message: string } => {
  const code = (error as { code?: unknown })?.code;
  return { code: typeof code === "string" ? code : "UPGRADE_STEP_FAILED", message: safeMessage(error) };
};

const parseJsonSafe = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

// ---------------------------------------------------------------------------
// Config + registry (validate once, then trust the parsed types)
// ---------------------------------------------------------------------------

const loadYamlFile = async (filePath: string, deps: UpgradeDeps): Promise<unknown> => {
  const reader = deps.readFile ?? ((p: string): Promise<string> => readFile(p, "utf8"));
  let parsed: unknown;
  try {
    parsed = loadYaml(await reader(filePath));
  } catch (error: unknown) {
    throw new CodedError("UPGRADE_CONFIG_INVALID", filePath + " is not valid YAML/JSON: " + safeMessage(error));
  }
  return parsed;
};

const loadRegistry = async (registryPath: string, deps: UpgradeDeps): Promise<DeployAccountsRegistry> => {
  const raw = await loadYamlFile(registryPath, deps);
  if (!isRecord(raw) || raw["_schema_version"] !== "1.0.0" || !Array.isArray(raw["accounts"])) {
    throw new CodedError("UPGRADE_CONFIG_INVALID", "registry must be a deploy-accounts 1.0.0 document");
  }
  return raw as unknown as DeployAccountsRegistry;
};

const loadConfig = async (deployConfigPath: string, deps: UpgradeDeps): Promise<ProjectDeployConfig> => {
  const raw = await loadYamlFile(deployConfigPath, deps);
  if (!isRecord(raw) || raw["_schema_version"] !== "4.0.0" || !isRecord(raw["worker"]) || typeof raw["account_label"] !== "string") {
    throw new CodedError("UPGRADE_CONFIG_INVALID", "deploy config must be a project-deploy 4.0.0 document");
  }
  return raw as unknown as ProjectDeployConfig;
};

const resolveSecretValue = (deps: UpgradeDeps, envVar: string, label: string): string => {
  const reader = deps.readSecret ?? readSecret;
  const secret = reader(envVar);
  if (!secret.ok) {
    throw new CodedError("UPGRADE_ENV_MISSING", label + " env var " + envVar + " is not set or empty");
  }
  return secret.value;
};

const resolveAdminEmail = (registry: DeployAccountsRegistry, config: ProjectDeployConfig, deps: UpgradeDeps): string => {
  const account = registry.accounts.find((entry) => entry.label === config.account_label);
  const envName = account?.emdash?.admin_email_env;
  if (typeof envName !== "string" || envName === "") {
    throw new CodedError("UPGRADE_ENV_MISSING", "registry account " + JSON.stringify(config.account_label) + " has no emdash.admin_email_env");
  }
  return resolveSecretValue(deps, envName, "admin email");
};

// ---------------------------------------------------------------------------
// Run context: lazy resolvers for client, runner, bucket upload
// ---------------------------------------------------------------------------

interface RunContext {
  args: CliArgs;
  deps: UpgradeDeps;
  projectRoot: string;
  recordDir: string;
  gateRecordPath: string;
  config: ProjectDeployConfig;
  registry: DeployAccountsRegistry;
  baseUrl: string;
  now: () => Date;
  sleep: (ms: number) => Promise<void>;
  fetchImpl: typeof globalThis.fetch;
  account: ResolvedCloudflareAccount | null;
  client: CfRestClient | null;
  runner: UpgradeRunner | null;
  emdashToken: string | null;
}

const resolveRunAccount = (ctx: RunContext): ResolvedCloudflareAccount => {
  if (ctx.account === null) ctx.account = resolveAccount(ctx.registry, ctx.config);
  return ctx.account;
};

const getClient = (ctx: RunContext): CfRestClient => {
  if (ctx.deps.client !== undefined) return ctx.deps.client;
  if (ctx.client === null) {
    const factory = ctx.deps.createCfRestClient ?? createCfRestClientReal;
    ctx.client = factory(resolveRunAccount(ctx), false);
  }
  return ctx.client;
};

const getRunner = (ctx: RunContext): UpgradeRunner => {
  if (ctx.deps.runner !== undefined) return ctx.deps.runner;
  if (ctx.runner === null) {
    const factory = ctx.deps.createWranglerRunner ?? createWranglerRunnerReal;
    const real = factory(resolveRunAccount(ctx), false, ctx.projectRoot);
    ctx.runner = {
      text: async (args: string[]): Promise<UpgradeRunnerResult> => {
        try {
          return { stdout: await real.text(args, "upgrade"), stderr: "", exit_code: 0 };
        } catch (error: unknown) {
          return { stdout: "", stderr: safeMessage(error), exit_code: 1 };
        }
      },
      exportToFile: (args: string[], outputPath: string) => real.exportToFile(args, outputPath),
    };
  }
  return ctx.runner;
};

// backup-store APIs signal missing objects via thrown DeployHalt. getRunner
// converts errors into result objects, which would make objectExists always
// true; the raw throwing runner is required here.
const getRawRunner = (ctx: RunContext): WranglerRunner =>
  (ctx.deps.rawRunner ?? (ctx.deps.createWranglerRunner ?? createWranglerRunnerReal)(resolveRunAccount(ctx), false, ctx.projectRoot)) as WranglerRunner;

const backupBucket = (ctx: RunContext): string => {
  const account = resolveRunAccount(ctx);
  const envName = account.emdash?.backup_bucket_env;
  if (typeof envName !== "string" || envName === "") {
    throw new CodedError("UPGRADE_ENV_MISSING", "registry account has no emdash.backup_bucket_env");
  }
  return resolveSecretValue(ctx.deps, envName, "backup bucket");
};

const boundUpload = (ctx: RunContext): ((key: string, filePath: string) => Promise<unknown>) =>
  ctx.deps.uploadBackupObject
    ?? ((key: string, filePath: string) => uploadBackupObjectReal(getRawRunner(ctx), backupBucket(ctx), key, filePath));

const boundReadObject = (ctx: RunContext): ((key: string) => Promise<string>) =>
  ctx.deps.readBackupObject
    ?? ((key: string) => readBackupObject(getRawRunner(ctx), backupBucket(ctx), key));

const getEmdashToken = (ctx: RunContext): string => {
  if (ctx.emdashToken === null) {
    ctx.emdashToken = resolveSecretValue(ctx.deps, "EMDASH_TOKEN", "EMDASH_TOKEN");
    registerSecret(ctx.emdashToken);
  }
  return ctx.emdashToken;
};

// Best-effort mirror of the upgrade record into the backup bucket at
// _runner/upgrades/<target>/<worker>.json. Seed records without worker/target
// skip; failures warn instead of halting the run.
const mirrorRecord = async (ctx: RunContext, record: RecordFile): Promise<void> => {
  if (typeof record.worker !== "string" || record.worker === "" || typeof record.target_version !== "string" || record.target_version === "") {
    return;
  }
  const dir = await mkdtemp(path.join(os.tmpdir(), "upgrade-mirror-"));
  try {
    const file = path.join(dir, "record.json");
    await writeFile(file, JSON.stringify(record, null, 2) + "\n");
    await boundUpload(ctx)(`_runner/upgrades/${record.target_version}/${record.worker}.json`, file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

const saveRecord = async (ctx: RunContext, recordPath: string, record: RecordFile): Promise<void> => {
  await writeRecordFile(ctx.deps, recordPath, record);
  try {
    await mirrorRecord(ctx, record);
  } catch (error: unknown) {
    console.warn("upgrade: bucket mirror failed: " + safeMessage(error));
  }
};

// ---------------------------------------------------------------------------
// decide / record-db-restore / unfreeze
// ---------------------------------------------------------------------------

const findRecord = async (recordDir: string, awaitingOnly: boolean): Promise<string> => {
  const names = await listRecordFiles(recordDir);
  for (let i = names.length - 1; i >= 0; i--) {
    const recordPath = path.join(recordDir, names[i] as string);
    if (!awaitingOnly) return recordPath;
    const record = await readRecordFile(recordPath);
    if (record !== null && (record.awaiting === "bump" || record.awaiting === "push")) return recordPath;
  }
  throw new CodedError(
    "UPGRADE_RECORD_MISSING",
    (awaitingOnly ? "no upgrade record awaiting a decision under " : "no upgrade records under ") + recordDir,
  );
};

const resolveRecordPath = async (args: CliArgs, newest: boolean): Promise<string> => {
  if (args.record !== "") return path.resolve(args.record);
  const recordDir = recordDirFor(path.resolve(args.projectPath), args.workspace);
  return findRecord(recordDir, !newest);
};

const cmdDecide = async (args: CliArgs, deps: UpgradeDeps): Promise<void> => {
  const recordPath = await resolveRecordPath(args, false);
  const record = await readRecordFileOrHalt(recordPath);
  const now = deps.now ?? (() => new Date());
  const decided = applyDecision(record as UpgradeRecord, args.step as UpgradeAwaitingStep, args.decision as UpgradeDecision, now()) as RecordFile;
  await writeRecordFile(deps, recordPath, decided);
  console.log("decide: " + args.step + " " + args.decision + " record=" + recordPath);
};

const cmdRecordDbRestore = async (args: CliArgs, deps: UpgradeDeps): Promise<void> => {
  const recordPath = await resolveRecordPath(args, true);
  const record = await readRecordFileOrHalt(recordPath);
  const now = deps.now ?? (() => new Date());
  (record as JsonObject)["db_restore"] = { ran: true, undo_bookmark: args.undoBookmark, recorded_at: now().toISOString() };
  await writeRecordFile(deps, recordPath, record);
  console.log("record-db-restore: undo_bookmark recorded record=" + recordPath);
};

const assertLoginChecks = async (fetchImpl: typeof globalThis.fetch, host: string): Promise<JsonObject> => {
  const base = "https://" + host;
  const adminRes = await fetchImpl(base + "/_emdash/admin", { redirect: "manual" });
  await adminRes.body?.cancel().catch(() => undefined);
  const location = adminRes.headers.get("location") ?? "";
  if (adminRes.status !== 302 || !location.includes("/_emdash/admin/login")) {
    throw new CodedError(
      "UPGRADE_UNFREEZE_PROOF_FAILED",
      "anonymous GET /_emdash/admin expected 302 to /_emdash/admin/login, got " + String(adminRes.status) + " location " + JSON.stringify(location),
    );
  }
  const loginRes = await fetchImpl(base + "/_emdash/admin/login", { redirect: "manual" });
  await loginRes.body?.cancel().catch(() => undefined);
  if (loginRes.status !== 200) {
    throw new CodedError("UPGRADE_UNFREEZE_PROOF_FAILED", "anonymous GET /_emdash/admin/login expected 200, got " + String(loginRes.status));
  }
  return { admin_status: 302, login_status: 200 };
};

const gateHost = (record: GateRecord): string =>
  record.plan.kind === "paths" ? record.plan.host : new URL(record.plan.baseUrl).host;

const readGateRecord = async (gateRecordPath: string, deps: UpgradeDeps): Promise<GateRecord | null> => {
  if (!existsSync(gateRecordPath)) return null;
  const reader = deps.readFile ?? ((p: string): Promise<string> => readFile(p, "utf8"));
  try {
    return JSON.parse(await reader(gateRecordPath)) as GateRecord;
  } catch {
    return null;
  }
};

const cmdUnfreeze = async (args: CliArgs, deps: UpgradeDeps): Promise<void> => {
  const deployConfigPath = path.resolve(args.deployConfig);
  const gateRecordPath = gateRecordPathFor(deployConfigPath);
  const record = await readGateRecord(gateRecordPath, deps);
  if (record === null) {
    throw new CodedError("UPGRADE_RECORD_MISSING", "no readable gate record at " + gateRecordPath);
  }
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const client = deps.client ?? await (async (): Promise<CfRestClient> => {
    if (args.registry === "") {
      throw new CodedError("USAGE", "unfreeze needs --registry <path> to build the Cloudflare client");
    }
    const registry = await loadRegistry(path.resolve(args.registry), deps);
    const config = await loadConfig(deployConfigPath, deps);
    const factory = deps.createCfRestClient ?? createCfRestClientReal;
    return factory(resolveAccount(registry, config), false);
  })();
  const wasOpen = record.closed_at === null;
  if (wasOpen) {
    const closeGate = deps.closeGate ?? closeGateReal;
    await closeGate(client, record, gateRecordPath);
  }
  const proof = await assertLoginChecks(fetchImpl, gateHost(record));
  console.log("unfreeze: closed=" + String(wasOpen) + " host=" + gateHost(record) + " login=" + JSON.stringify(proof));
};

// ---------------------------------------------------------------------------
// run steps
// ---------------------------------------------------------------------------

const runnerText = async (ctx: RunContext, args: string[]): Promise<string> => {
  const result = await getRunner(ctx).text(args);
  if (result.exit_code !== 0) {
    throw new CodedError("UPGRADE_RECOVERY_FAILED", "command failed: " + args.join(" ") + ": " + result.stderr.slice(0, 400));
  }
  return result.stdout;
};

const parseBookmark = (text: string): string => {
  const json = parseJsonSafe(text);
  if (isRecord(json)) {
    for (const key of ["bookmark", "Bookmark", "undo_bookmark"]) {
      const value = json[key];
      if (typeof value === "string" && value !== "") return value;
    }
  }
  const match = text.match(/bookmark[:\s"']+([A-Za-z0-9._-]+)/i);
  if (match !== null && typeof match[1] === "string") return match[1];
  throw new CodedError("UPGRADE_RECOVERY_FAILED", "d1 time-travel info produced no bookmark");
};

const fetchJson = async (ctx: RunContext, url: string, headers: Record<string, string>): Promise<Record<string, unknown>> => {
  const res = await ctx.fetchImpl(url, { headers, redirect: "manual" });
  const text = await res.text();
  const parsed = parseJsonSafe(text);
  if (res.status !== 200 || !isRecord(parsed) || !isRecord(parsed["data"])) {
    throw new CodedError("UPGRADE_API_FAILED", url + " returned HTTP " + String(res.status));
  }
  return parsed["data"] as Record<string, unknown>;
};

const fetchContentAll = async (
  ctx: RunContext,
  collection: string,
  status: string,
  headers: Record<string, string>,
): Promise<ScheduledItem[]> => {
  const items: ScheduledItem[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 100; page++) {
    const params = new URLSearchParams({ status, limit: String(CONTENT_PAGE_LIMIT) });
    if (cursor !== null) params.set("cursor", cursor);
    const data = await fetchJson(
      ctx,
      `${ctx.baseUrl}/_emdash/api/content/${encodeURIComponent(collection)}?${params.toString()}`,
      headers,
    );
    const pageItems = data["items"];
    if (Array.isArray(pageItems)) items.push(...(pageItems as ScheduledItem[]));
    const next = data["next_cursor"] ?? data["nextCursor"] ?? data["cursor"];
    if (typeof next !== "string" || next === "" || next === cursor) return items;
    cursor = next;
  }
  return items;
};

const scheduledCheck = async (ctx: RunContext, credentials: AccessCredentials): Promise<{ collections: string[]; due: number }> => {
  const headers: Record<string, string> = { ...accessHeaders(credentials), Authorization: "Bearer " + getEmdashToken(ctx) };
  const manifest = await fetchJson(ctx, ctx.baseUrl + "/_emdash/api/manifest", headers);
  const collectionsRaw = manifest["collections"];
  const collections = isRecord(collectionsRaw) ? Object.keys(collectionsRaw).sort() : [];
  const items: ScheduledItem[] = [];
  for (const collection of collections) {
    for (const status of ["scheduled", "published"]) {
      items.push(...(await fetchContentAll(ctx, collection, status, headers)));
    }
  }
  // Due-ness is a wall-clock judgment: operators schedule content against
  // real time, and the test fixtures are generated relative to real now.
  const due = dueScheduled(items, new Date(), ctx.args.windowMinutes);
  return { collections, due: due.length };
};

const newestDeployment = (deployments: Array<{ id: string; created_on: string }>): string | null => {
  let newest: { id: string; created_on: string } | null = null;
  for (const deployment of deployments) {
    if (newest === null || deployment.created_on > newest.created_on) newest = deployment;
  }
  return newest?.id ?? null;
};

const recoveryPoint = async (ctx: RunContext, collections: string[]): Promise<JsonObject> => {
  const dbName = ctx.config.worker.emdash?.d1_database_name;
  if (typeof dbName !== "string" || dbName === "") {
    throw new CodedError("UPGRADE_CONFIG_INVALID", "deploy config worker.emdash.d1_database_name is required for the recovery point");
  }
  const bookmark = parseBookmark(await runnerText(ctx, ["d1", "time-travel", "info", dbName, "--json"]));
  const dir = await mkdtemp(path.join(os.tmpdir(), "upgrade-d1-"));
  const exportPath = path.join(dir, "d1.sql");
  await getRunner(ctx).exportToFile(["d1", "export", dbName, "--remote", "--output", exportPath], exportPath);
  const ts = ctx.now().toISOString().replace(/[:.]/g, "-");
  const exportKey = `sites/${ctx.config.worker.name}/upgrade-${ts}/d1.sql`;
  await boundUpload(ctx)(exportKey, exportPath);
  await rm(dir, { recursive: true, force: true });
  const deployments = await getClient(ctx).listDeployments(ctx.config.worker.name);
  return { bookmark, export_key: exportKey, active_worker_version: newestDeployment(deployments), collections };
};

const loadPackageJson = async (projectRoot: string, deps: UpgradeDeps): Promise<UpgradePackageJson> => {
  const reader = deps.readFile ?? ((p: string): Promise<string> => readFile(p, "utf8"));
  const parsed: unknown = JSON.parse(await reader(path.join(projectRoot, "package.json")));
  if (!isRecord(parsed)) throw new CodedError("UPGRADE_CONFIG_INVALID", "package.json is not an object");
  return parsed as UpgradePackageJson;
};

const pinnedVersion = (pkg: UpgradePackageJson): string | null => {
  const pin = pkg.dependencies?.["emdash"] ?? pkg.devDependencies?.["emdash"];
  return typeof pin === "string" && pin !== "" ? pin : null;
};

const playwrightPin = async (deps: UpgradeDeps): Promise<string> => {
  const reader = deps.readFile ?? ((p: string): Promise<string> => readFile(p, "utf8"));
  try {
    const parsed: unknown = JSON.parse(await reader(fileURLToPath(new URL("../../../../package.json", import.meta.url))));
    if (isRecord(parsed) && isRecord(parsed["devDependencies"])) {
      const pin = parsed["devDependencies"]["@playwright/test"];
      if (typeof pin === "string" && pin !== "") return pin;
    }
  } catch {
    // fall through to the pinned default
  }
  return PLAYWRIGHT_FALLBACK_PIN;
};

const defaultSpawn: UpgradeSpawn = async (input) => {
  const proc = Bun.spawn({
    cmd: input.cmd,
    cwd: input.cwd,
    env: { ...process.env, ...(input.env ?? {}) },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exit_code: exitCode, stdout: redact(stdout), stderr: redact(stderr) };
};

const spawnOrThrow = async (
  ctx: RunContext,
  cmd: string[],
  label: string,
  env?: Record<string, string | undefined>,
): Promise<UpgradeRunnerResult> => {
  const spawn = ctx.deps.spawn ?? defaultSpawn;
  const result = await spawn({ cmd, cwd: ctx.projectRoot, env });
  if (result.exit_code !== 0) {
    throw new CodedError("UPGRADE_STEP_FAILED", label + " exited " + String(result.exit_code) + ": " + result.stderr.slice(0, 400));
  }
  return result;
};

const bunInstall = async (ctx: RunContext): Promise<void> => {
  if (ctx.deps.bunInstall !== undefined) {
    await ctx.deps.bunInstall();
    return;
  }
  await spawnOrThrow(ctx, ["bun", "install"], "bun install");
};

// The freeze-check spec lives in this skill; it runs with the client repo's
// node_modules, so @playwright/test must be a client devDependency. Adds the
// framework-pinned version and installs when absent. Returns the package.json
// that reflects the on-disk state.
const ensurePlaywright = async (ctx: RunContext, pkg: UpgradePackageJson): Promise<UpgradePackageJson> => {
  const existing = pkg.dependencies?.["@playwright/test"] ?? pkg.devDependencies?.["@playwright/test"];
  if (typeof existing === "string" && existing !== "") return pkg;
  const next: UpgradePackageJson = {
    ...pkg,
    dependencies: pkg.dependencies === undefined ? undefined : { ...pkg.dependencies },
    devDependencies: { ...(pkg.devDependencies ?? {}), "@playwright/test": await playwrightPin(ctx.deps) },
  };
  await writeFile(path.join(ctx.projectRoot, "package.json"), JSON.stringify(next, null, 2) + "\n");
  await bunInstall(ctx);
  return next;
};

const runFreezeCheck = async (ctx: RunContext, phase: string): Promise<{ trace_path: string }> => {
  const evidenceDir = path.join(ctx.recordDir, "freeze-check-" + phase);
  if (ctx.deps.runFreezeCheck !== undefined) {
    return ctx.deps.runFreezeCheck({ baseUrl: ctx.baseUrl, evidenceDir });
  }
  await mkdir(evidenceDir, { recursive: true });
  const specTarget = path.join(evidenceDir, "freeze-check.spec.ts");
  await cp(fileURLToPath(new URL("./freeze-check.spec.ts", import.meta.url)), specTarget);
  const result = await spawnOrThrow(
    ctx,
    ["bun", specTarget, "--base-url", ctx.baseUrl, "--evidence-dir", evidenceDir],
    "freeze-check",
    { FREEZE_CHECK_BASE_URL: ctx.baseUrl, FREEZE_CHECK_EVIDENCE_DIR: evidenceDir },
  );
  const trace = result.stdout.match(/trace=(\S+)/)?.[1] ?? path.join(evidenceDir, "freeze-check-trace.zip");
  return { trace_path: trace };
};

const defaultGit: GitCommandRunner = async (args, cwd): Promise<GitCommandResult> => defaultSpawn({ cmd: ["git", ...args], cwd });

const gitFor = (ctx: RunContext): GitCommandRunner => ctx.deps.git ?? defaultGit;

const gitHead = async (ctx: RunContext): Promise<string> => {
  const result = await gitFor(ctx)(["rev-parse", "HEAD"], ctx.projectRoot);
  if (result.exit_code !== 0) {
    throw new CodedError("UPGRADE_GIT_FAILED", "git rev-parse HEAD failed: " + result.stderr.slice(0, 400));
  }
  return result.stdout.trim();
};

const makeRunMigrate = (ctx: RunContext): NonNullable<UpgradeDeps["runMigrate"]> =>
  ctx.deps.runMigrate ?? (async (mode: "status" | "check") => {
    const account = resolveRunAccount(ctx);
    const d1 = ctx.config.worker.emdash?.resources?.d1_database_id ?? ctx.config.worker.emdash?.d1_database_name ?? "";
    const result = await (ctx.deps.spawn ?? defaultSpawn)({
      cmd: [
        path.join(ctx.projectRoot, "node_modules", ".bin", "emdash"),
        "migrate",
        mode === "status" ? "--status" : "--check",
        "--json",
        "--from-config",
        "--d1",
        d1,
      ],
      cwd: ctx.projectRoot,
      env: { CLOUDFLARE_API_TOKEN: account.resolved_api_token, CLOUDFLARE_ACCOUNT_ID: account.resolved_account_id },
    });
    // emdash migrate prints human banner lines before its JSON payload on
    // stdout, so scan lines from the end for the first parseable object.
    const parsed = parseJsonSafe(result.stdout)
      ?? result.stdout.split("\n").map((line) => parseJsonSafe(line)).filter(isRecord).at(-1) ?? null;
    const data = isRecord(parsed) && isRecord(parsed["data"]) ? parsed["data"] : parsed;
    // emdash reports pending/unknownApplied as migration-name arrays; a bare
    // count is also accepted.
    const num = (key: string): number | undefined => {
      if (!isRecord(data)) return undefined;
      const value = data[key];
      if (typeof value === "number") return value;
      if (Array.isArray(value)) return value.length;
      return undefined;
    };
    return { exit_code: result.exit_code, pending: num("pending"), unknownApplied: num("unknownApplied") };
  });

// ---------------------------------------------------------------------------
// checkpoint
// ---------------------------------------------------------------------------

const waitDecision = async (ctx: RunContext, recordPath: string, record: RecordFile, step: UpgradeAwaitingStep): Promise<UpgradeDecision> => {
  record.awaiting = step;
  await saveRecord(ctx, recordPath, record);
  const deadline = ctx.now().getTime() + CHECKPOINT_TIMEOUT_MS;
  for (;;) {
    const disk = await readRecordFile(recordPath);
    const entry = disk === null || disk.decisions === undefined ? undefined : disk.decisions[step];
    if (entry !== undefined) {
      if (disk !== null) Object.assign(record, disk);
      return entry.decision;
    }
    if (ctx.now().getTime() >= deadline) {
      halt("UPGRADE_DECISION_TIMEOUT", "no operator decision recorded for " + step + " within the checkpoint budget", "upgrade", { step });
    }
    await ctx.sleep(CHECKPOINT_POLL_MS);
  }
};

// ---------------------------------------------------------------------------
// push path and smoke (failures recorded, never thrown)
// ---------------------------------------------------------------------------

const recordStep = async (out: JsonObject, key: string, fn: () => Promise<JsonObject>): Promise<void> => {
  try {
    out[key] = await fn();
  } catch (error: unknown) {
    const context = error instanceof DeployHalt ? error.context : {};
    out[key] = { ok: false, code: codedEntry(error).code, error: safeMessage(error), ...context };
  }
};

const resolveRemote = (ctx: RunContext): Promise<TransportRemote> => {
  const resolver = ctx.deps.resolveTransportRemote ?? resolveTransportRemoteReal;
  return resolver({
    account: resolveRunAccount(ctx),
    owner: ctx.config.repo.owner,
    name: ctx.config.repo.name,
    project_root: ctx.projectRoot,
    production_branch: ctx.config.worker.production_branch,
  });
};

const smokeChecks = async (ctx: RunContext, credentials: AccessCredentials | null, expectedCollections: string[]): Promise<JsonObject> => {
  const out: JsonObject = {};
  await recordStep(out, "liveness", async () => {
    const liveness = ctx.deps.checkLiveness ?? checkLiveness;
    const routes = ctx.config.worker.liveness_routes ?? [];
    const evidence = await liveness(ctx.baseUrl, routes, "upgrade/smoke");
    return { ok: true, evidence };
  });
  await recordStep(out, "sitemap", async () => {
    const sitemap = ctx.deps.verifyDeployedSitemap ?? verifyDeployedSitemap;
    const evidence = await sitemap(ctx.baseUrl, ctx.config.worker.canonical_host, "upgrade/smoke");
    return { ok: true, evidence };
  });
  await recordStep(out, "admin_redirect", async () => {
    const headers = credentials === null ? {} : accessHeaders(credentials);
    const res = await ctx.fetchImpl(ctx.baseUrl + "/_emdash/admin", { headers, redirect: "manual" });
    await res.body?.cancel().catch(() => undefined);
    const location = res.headers.get("location") ?? "";
    if (res.status !== 302 || !location.includes("/_emdash/admin/login")) {
      return { ok: false, status: res.status, location };
    }
    return { ok: true, status: res.status, location };
  });
  await recordStep(out, "manifest", async () => {
    if (credentials === null) return { ok: false, skipped: "no gate credentials" };
    const headers = { ...accessHeaders(credentials), Authorization: "Bearer " + getEmdashToken(ctx) };
    const manifest = await fetchJson(ctx, ctx.baseUrl + "/_emdash/api/manifest", headers);
    const cols = isRecord(manifest["collections"]) ? Object.keys(manifest["collections"]).sort() : [];
    const match = cols.join("\n") === [...expectedCollections].sort().join("\n");
    return { ok: match, collections: cols };
  });
  await recordStep(out, "freeze_check", async () => ({ ok: true, ...(await runFreezeCheck(ctx, "post")) }));
  return out;
};

const pushPath = async (
  ctx: RunContext,
  opts: { expectedCommit: string; migrateCheck: boolean; credentials: AccessCredentials | null; manifestCollections: string[] },
): Promise<JsonObject> => {
  const out: JsonObject = { expected_commit: opts.expectedCommit };
  const productionBranch = ctx.config.worker.production_branch;
  const push = ctx.deps.pushProductionBranch ?? (async (input: { project_root: string; production_branch: string }) =>
    pushProductionBranchReal({
      project_root: input.project_root,
      production_branch: input.production_branch,
      remote: await resolveRemote(ctx),
      dry_run: false,
      git: gitFor(ctx),
    }));
  const verify = ctx.deps.verifyRemoteProductionCommit ?? (async (input: { project_root: string; production_branch: string; expected_commit: string }) =>
    verifyRemoteProductionCommitReal({
      project_root: input.project_root,
      production_branch: input.production_branch,
      remote: await resolveRemote(ctx),
      expected_commit: input.expected_commit,
      dry_run: false,
      git: gitFor(ctx),
    }));
  await recordStep(out, "push", async () => ({ ok: true, pushed: await push({ project_root: ctx.projectRoot, production_branch: productionBranch }) }));
  await recordStep(out, "verify_remote", async () => ({
    ok: await verify({ project_root: ctx.projectRoot, production_branch: productionBranch, expected_commit: opts.expectedCommit }),
  }));
  await recordStep(out, "build", async () => {
    const triggerUuid = ctx.config.builds.production_trigger_uuid;
    if (triggerUuid === undefined) {
      throw new CodedError("UPGRADE_CONFIG_INVALID", "deploy config has no builds.production_trigger_uuid");
    }
    const client = getClient(ctx);
    const buildUuid = await client.triggerBuild(triggerUuid, productionBranch, opts.expectedCommit);
    const deadline = ctx.now().getTime() + (ctx.config.worker.build_poll_budget_seconds ?? BUILD_POLL_DEFAULT_BUDGET_SECONDS) * 1000;
    let status: string = "pending";
    while (status === "pending" && ctx.now().getTime() < deadline) {
      status = await client.buildStatus(buildUuid);
      if (status === "pending") await ctx.sleep(BUILD_POLL_INTERVAL_MS);
    }
    if (status === "success") await assertBuildCommit(client, buildUuid, opts.expectedCommit, false);
    return { ok: status === "success", build_uuid: buildUuid, status };
  });
  const runMigrate = makeRunMigrate(ctx);
  await recordStep(out, "migrate_status", async () => {
    const res = await runMigrate("status");
    return { ok: res.exit_code === 0, exit_code: res.exit_code, pending: res.pending ?? null, unknownApplied: res.unknownApplied ?? null };
  });
  await recordStep(out, "first_response", async () => {
    const deadline = ctx.now().getTime() + FIRST_RESPONSE_BUDGET_MS;
    let lastError = "no response";
    while (ctx.now().getTime() < deadline) {
      try {
        const res = await ctx.fetchImpl(ctx.baseUrl + "/", { redirect: "manual" });
        await res.body?.cancel().catch(() => undefined);
        if (res.status === 200) return { ok: true, status: res.status };
        lastError = "HTTP " + String(res.status);
      } catch (error: unknown) {
        lastError = safeMessage(error);
      }
      await ctx.sleep(FIRST_RESPONSE_RETRY_MS);
    }
    return { ok: false, error: lastError };
  });
  if (opts.migrateCheck) {
    await recordStep(out, "migrate_check", async () => {
      const res = await runMigrate("check");
      const ok = res.exit_code === 0 && res.pending === 0 && res.unknownApplied === 0;
      return { ok, exit_code: res.exit_code, pending: res.pending ?? null, unknownApplied: res.unknownApplied ?? null };
    });
  }
  await recordStep(out, "smoke", async () => smokeChecks(ctx, opts.credentials, opts.manifestCollections));
  return out;
};

// ---------------------------------------------------------------------------
// terminal sequences
// ---------------------------------------------------------------------------

const closeFreeze = async (ctx: RunContext): Promise<JsonObject> => {
  const gateRecord = await readGateRecord(ctx.gateRecordPath, ctx.deps);
  if (gateRecord === null) return { skipped: "no gate record" };
  let closure: JsonObject = { closed_at: gateRecord.closed_at };
  if (gateRecord.closed_at === null) {
    const closeGate = ctx.deps.closeGate ?? closeGateReal;
    const proof = await closeGate(getClient(ctx), gateRecord, ctx.gateRecordPath);
    closure = { closed_at: proof.closed_at };
  }
  const login = await assertLoginChecks(ctx.fetchImpl, gateHost(gateRecord));
  return { ...closure, login };
};

const goSequence = async (ctx: RunContext, recordPath: string, record: RecordFile, expectedCommit: string): Promise<void> => {
  const results = isRecord(record.results) ? record.results : {};
  // git push does not move the local refs/remotes/<remote>/<branch> ref, and
  // backup-site's deployed-commit inference reads origin/<branch> history —
  // with a stale ref the manifest reports the pre-push tip, which the drill
  // commit check rejects. The expected commit was pushed and verified, so pin
  // the local tracking ref to it before the backup reads history.
  const trackingRemote = await (ctx.deps.resolveTransportRemote ?? resolveTransportRemoteReal)({
    account: resolveRunAccount(ctx),
    owner: ctx.config.repo.owner,
    name: ctx.config.repo.name,
    project_root: ctx.projectRoot,
    production_branch: ctx.config.worker.production_branch,
  }).then((resolved) => (resolved.mode === "configured" ? resolved.name : "origin"));
  await recordStep(results, "update_remote_ref", async () => {
    const result = await gitFor(ctx)(["update-ref", "refs/remotes/" + trackingRemote + "/" + ctx.config.worker.production_branch, expectedCommit], ctx.projectRoot);
    return { ok: result.exit_code === 0 };
  });
  const runBackup = ctx.deps.runBackupSite ?? (async () => {
    const script = fileURLToPath(new URL("../../admin-emdash-fleet/scripts/backup-site.ts", import.meta.url));
    const res = await spawnOrThrow(ctx, ["bun", script, "--workspace", ctx.args.workspace], "backup-site");
    const lastLine = res.stdout.trim().split("\n").pop() ?? "";
    const parsed = parseJsonSafe(lastLine);
    const runId = isRecord(parsed) && typeof parsed["run_id"] === "string" ? parsed["run_id"] : "";
    if (runId === "") throw new CodedError("UPGRADE_STEP_FAILED", "backup-site produced no run_id");
    return { run_id: runId };
  });
  const backup = await runBackup();
  results["backup"] = backup;
  const readManifest = ctx.deps.readBackupManifest ?? (async () => {
    const runRecord = await readRunRecord(getRunner(ctx) as unknown as WranglerRunner, backupBucket(ctx), ctx.config.worker.name);
    if (runRecord === null || runRecord.manifest_key === null) {
      throw new CodedError("UPGRADE_STEP_FAILED", "no backup run record manifest for " + ctx.config.worker.name);
    }
    const manifest: unknown = JSON.parse(await boundReadObject(ctx)(runRecord.manifest_key));
    const commit = isRecord(manifest) && typeof manifest["deployed_commit"] === "string" ? manifest["deployed_commit"] : "";
    return { deployed_commit: commit };
  });
  const manifest = await readManifest();
  results["backup_manifest"] = { deployed_commit: manifest.deployed_commit };
  if (manifest.deployed_commit !== expectedCommit) {
    record.results = results;
    await saveRecord(ctx, recordPath, record);
    halt("UPGRADE_DRILL_COMMIT_MISMATCH", "backup manifest deployed_commit differs from the expected commit", "upgrade", {
      expected_commit: expectedCommit,
      deployed_commit: manifest.deployed_commit,
    });
  }
  record["unfreeze"] = await closeFreeze(ctx);
  const drill = ctx.deps.runRestoreDrill ?? (async (runId: string) => {
    const script = fileURLToPath(new URL("../../admin-emdash-fleet/scripts/run-restore-drill.ts", import.meta.url));
    const res = await spawnOrThrow(ctx, ["bun", script, "--workspace", ctx.args.workspace, "--run-id", runId], "restore-drill");
    const match = res.stdout.match(/evidence\s+(\S+restore-drill-\S+\.json)/);
    return { evidence_path: match?.[1] ?? "" };
  });
  results["restore_drill"] = await drill(backup.run_id);
  record.results = results;
};

const rollbackSequence = async (
  ctx: RunContext,
  recordPath: string,
  record: RecordFile,
  credentials: AccessCredentials | null,
  manifestCollections: string[],
): Promise<void> => {
  const { preHead, commit } = bumpInfo(record);
  if (commit === null || preHead === null || commit === preHead) {
    record.status = "rollback_refused";
    await saveRecord(ctx, recordPath, record);
    throw new CodedError(
      "UPGRADE_ROLLBACK_REFUSED",
      "rollback requires a bump_commit that differs from pre_bump_head; restore manually if needed and close the freeze with: run-upgrade.ts unfreeze",
    );
  }
  const git = gitFor(ctx);
  const revert = await git(["revert", "--no-edit", commit], ctx.projectRoot);
  if (revert.exit_code !== 0) {
    throw new CodedError("UPGRADE_GIT_FAILED", "git revert failed: " + revert.stderr.slice(0, 400));
  }
  const revertHead = await gitHead(ctx);
  const bookmark = isRecord(record.recovery) && typeof record.recovery["bookmark"] === "string" ? record.recovery["bookmark"] : null;
  const rollback: JsonObject = {
    reverted_commit: commit,
    revert_head: revertHead,
    push: await pushPath(ctx, { expectedCommit: revertHead, migrateCheck: false, credentials, manifestCollections }),
  };
  record.db_restore = "not_run";
  // Time Travel restore is operator-run by design; this runner never executes it.
  const ttArgs = ["d1", "time-travel", "restore"];
  rollback["time_travel_instructions"] =
    "database restore was not run; if the rollback must undo data changes run wrangler "
    + ttArgs.join(" ")
    + " <db> --bookmark "
    + (bookmark ?? "<bookmark>")
    + " manually, then run-upgrade.ts record-db-restore --undo-bookmark <b>";
  record.rollback = rollback;
  console.log(rollback["time_travel_instructions"]);
  record["unfreeze"] = await closeFreeze(ctx);
  record.status = "rolled_back";
};

// ---------------------------------------------------------------------------
// run entry
// ---------------------------------------------------------------------------

const bumpWork = async (ctx: RunContext, record: RecordFile, target: string, pkg: UpgradePackageJson): Promise<"none" | "committed"> => {
  assertExactPair(pkg, target);
  const head = await gitHead(ctx);
  if (pinnedVersion(pkg) === target) {
    record.bump = "none";
    record.recovery = { ...(isRecord(record.recovery) ? record.recovery : {}), pre_bump_head: head };
    return "none";
  }
  const next: UpgradePackageJson = { ...pkg };
  for (const name of ["emdash", "@emdash-cms/cloudflare"] as const) {
    if (next.dependencies !== undefined && typeof next.dependencies[name] === "string") {
      next.dependencies = { ...next.dependencies, [name]: target };
    }
    if (next.devDependencies !== undefined && typeof next.devDependencies[name] === "string") {
      next.devDependencies = { ...next.devDependencies, [name]: target };
    }
  }
  await writeFile(path.join(ctx.projectRoot, "package.json"), JSON.stringify(next, null, 2) + "\n");
  await bunInstall(ctx);
  const commitDep = ctx.deps.commitExactFiles ?? ((input: { project_root: string; files: string[]; message: string; dry_run: boolean }) =>
    commitExactFilesReal({ ...input, git: gitFor(ctx) }));
  const bumpCommit = await commitDep({
    project_root: ctx.projectRoot,
    files: ["package.json", "bun.lock"],
    message: "emdash-upgrade: bump to " + target,
    dry_run: false,
  });
  if (bumpCommit === head) {
    record.bump = { commit: bumpCommit, pre_head: head };
    halt("UPGRADE_BUMP_NO_CHANGE", "commitExactFiles returned the pre-bump HEAD; the bump produced no commit", "upgrade", { target });
  }
  const detail: BumpDetail = { commit: bumpCommit, pre_head: head };
  const configuredBun = ctx.config.worker.emdash?.bun_version;
  const readBun = ctx.deps.readBunVersion ?? (async () => {
    const res = await (ctx.deps.spawn ?? defaultSpawn)({ cmd: ["bun", "--version"], cwd: ctx.projectRoot });
    return res.stdout.trim();
  });
  const installedBun = await readBun();
  if (typeof configuredBun === "string" && installedBun !== "" && installedBun !== configuredBun) {
    const emdash = ctx.config.worker.emdash;
    const nextConfig = {
      ...ctx.config,
      worker: { ...ctx.config.worker, emdash: { ...(emdash as unknown as JsonObject), bun_version: installedBun } },
    } as ProjectDeployConfig;
    await writeFile(path.resolve(ctx.args.deployConfig), dumpYaml(nextConfig, { lineWidth: 120, noRefs: true }));
    ctx.config = nextConfig;
    const triggerUuid = ctx.config.builds.production_trigger_uuid;
    if (triggerUuid !== undefined) {
      await getClient(ctx).setTriggerBuildVariables(triggerUuid, { BUN_VERSION: installedBun });
    }
    detail.bun_version = installedBun;
  }
  record.bump = detail;
  return "committed";
};

const noopVerification = async (ctx: RunContext, credentials: AccessCredentials | null, collections: string[]): Promise<JsonObject> => {
  const out: JsonObject = {};
  await recordStep(out, "migrate_check", async () => {
    const res = await makeRunMigrate(ctx)("check");
    return {
      ok: res.exit_code === 0 && res.pending === 0 && res.unknownApplied === 0,
      exit_code: res.exit_code,
      pending: res.pending ?? null,
      unknownApplied: res.unknownApplied ?? null,
    };
  });
  await recordStep(out, "smoke", async () => smokeChecks(ctx, credentials, collections));
  return out;
};

const abortBumpNoGo = async (ctx: RunContext, recordPath: string, record: RecordFile): Promise<never> => {
  const { preHead, commit } = bumpInfo(record);
  const rollback: JsonObject = { step: "bump" };
  if (commit !== null && preHead !== null && (await gitHead(ctx)) === commit) {
    const reset = await gitFor(ctx)(["reset", "--keep", preHead], ctx.projectRoot);
    rollback["reset"] = { exit_code: reset.exit_code };
    if (reset.exit_code !== 0) rollback["reset_error"] = safeMessage(reset.stderr);
  }
  record.rollback = rollback;
  record["unfreeze"] = await closeFreeze(ctx);
  record.status = "aborted";
  await saveRecord(ctx, recordPath, record);
  throw new CodedError("UPGRADE_NO_GO", "operator declined the bump checkpoint; tree reset and freeze closed");
};

const finalizeRun = async (ctx: RunContext, recordPath: string, record: RecordFile): Promise<void> => {
  record.status = "success";
  record.closed = true;
  record.finished_at = ctx.now().toISOString();
  await saveRecord(ctx, recordPath, record);
  if (!ctx.args.canary) return;
  const writeCanary = ctx.deps.writeCanaryRecord ?? (async (value: JsonObject) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "upgrade-canary-"));
    try {
      const file = path.join(dir, "canary.json");
      await writeFile(file, JSON.stringify(value, null, 2) + "\n");
      await boundUpload(ctx)(`_runner/upgrades/${record.target_version}/canary.json`, file);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  await writeCanary({
    status: "success",
    target_version: record.target_version,
    worker: record.worker,
    finished_at: record.finished_at,
    record_path: recordPath,
  });
};

const cmdRun = async (args: CliArgs, deps: UpgradeDeps): Promise<void> => {
  const projectRoot = path.resolve(args.projectPath);
  const deployConfigPath = path.resolve(args.deployConfig);
  const config = await loadConfig(deployConfigPath, deps);
  const registry = await loadRegistry(path.resolve(args.registry), deps);
  const recordDir = recordDirFor(projectRoot, args.workspace);
  const pkg = await loadPackageJson(projectRoot, deps);
  const target = args.targetVersion !== ""
    ? args.targetVersion
    : pinnedVersion(pkg) ?? (() => { throw new CodedError("USAGE", "run requires --target-version when package.json has no emdash pin"); })();
  const ctx: RunContext = {
    args,
    deps,
    projectRoot,
    recordDir,
    gateRecordPath: gateRecordPathFor(deployConfigPath),
    config,
    registry,
    baseUrl: "https://" + freezePlan(config).host,
    now: deps.now ?? (() => new Date()),
    sleep: deps.sleep ?? Bun.sleep,
    fetchImpl: deps.fetch ?? globalThis.fetch,
    account: null,
    client: deps.client ?? null,
    runner: deps.runner ?? null,
    emdashToken: null,
  };

  // Resume: an existing upgrade-<target>-*.json awaiting a decision continues
  // at that checkpoint; nothing before it reruns.
  const names = await listRecordFiles(recordDir);
  for (let i = names.length - 1; i >= 0; i--) {
    const name = names[i] as string;
    if (!name.startsWith("upgrade-" + target + "-")) continue;
    const candidate = await readRecordFile(path.join(recordDir, name));
    if (candidate !== null && (candidate.awaiting === "bump" || candidate.awaiting === "push")) {
      return resumeRun(ctx, path.join(recordDir, name), candidate);
    }
  }

  // Fresh run: non-canary requires a successful canary record in the bucket.
  if (!args.canary) {
    const readCanary = deps.readCanaryRecord ?? (async () => {
      try {
        return parseJsonSafe(await boundReadObject(ctx)(`_runner/upgrades/${target}/canary.json`));
      } catch (error: unknown) {
        if (error instanceof DeployHalt && NOT_FOUND.test(error.message)) return null;
        throw error;
      }
    });
    const checkCanary: (record: unknown) => asserts record is UpgradeRecord = assertCanaryRecord;
    checkCanary(await readCanary());
  }
  const adminEmail = resolveAdminEmail(registry, config, deps);
  const plan = freezePlan(config);
  const gatePlan = pathFreezePlan(plan.host, plan.allowPaths, plan.bypassPaths, adminEmail, config);

  const ts = ctx.now().toISOString().replace(/[:.]/g, "-");
  const recordPath = path.join(recordDir, `upgrade-${target}-${ts}.json`);
  const record: RecordFile = {
    record_version: RECORD_VERSION,
    target_version: target,
    worker: config.worker.name,
    workspace: args.workspace,
    window_minutes: args.windowMinutes,
    canary: args.canary,
    started_at: ctx.now().toISOString(),
    status: "running",
    closed: false,
    awaiting: null,
    decisions: {},
  };
  try {
    await saveRecord(ctx, recordPath, record);
    const openGate = deps.openGate ?? openGateReal;
    const opened = await openGate(getClient(ctx), gatePlan, ctx.gateRecordPath);
    const credentials = opened.credentials;
    registerSecret(credentials.clientId);
    registerSecret(credentials.clientSecret);
    record.freeze = {
      record_path: ctx.gateRecordPath,
      created_at: opened.record.created_at,
      app_ids: opened.record.app_ids,
      token_id: opened.record.token_id,
    };
    await saveRecord(ctx, recordPath, record);
    const proveGate = deps.proveGate ?? proveGateReal;
    record.prove = await proveGate(opened.record, credentials, ctx.gateRecordPath, { fetch: ctx.fetchImpl, sleep: ctx.sleep });
    await saveRecord(ctx, recordPath, record);
    const pkgAfter = await ensurePlaywright(ctx, pkg);
    const freezeCheck = await runFreezeCheck(ctx, "pre");
    (record.freeze as JsonObject)["trace_path"] = freezeCheck.trace_path;
    await saveRecord(ctx, recordPath, record);

    const scheduled = await scheduledCheck(ctx, credentials);
    record.scheduled = scheduled;
    if (scheduled.due > 0) {
      await saveRecord(ctx, recordPath, record);
      halt(
        "UPGRADE_SCHEDULED_DUE",
        scheduled.due + " scheduled item(s) fall inside the upgrade window; freeze stays open, reschedule or wait",
        "upgrade",
        { due: scheduled.due },
      );
    }
    await saveRecord(ctx, recordPath, record);

    record.recovery = await recoveryPoint(ctx, scheduled.collections);
    await saveRecord(ctx, recordPath, record);

    const bumpResult = await bumpWork(ctx, record, target, pkgAfter);
    await saveRecord(ctx, recordPath, record);

    if (bumpResult === "none") {
      record.results = await noopVerification(ctx, credentials, scheduled.collections);
      await saveRecord(ctx, recordPath, record);
      const verification = record.results as JsonObject;
      const checks: JsonObject[] = [verification["migrate_check"] as JsonObject, ...Object.values(verification["smoke"] as Record<string, JsonObject>)];
      if (checks.some((check) => check["ok"] !== true)) {
        throw new CodedError("UPGRADE_VERIFICATION_FAILED", "no-op verification failed; freeze stays open for unfreeze, see results in " + recordPath);
      }
      const { preHead } = bumpInfo(record);
      await goSequence(ctx, recordPath, record, preHead ?? "");
      await finalizeRun(ctx, recordPath, record);
      console.log("upgrade: no-op, target already pinned record=" + recordPath);
      return;
    }

    const bumpDecision = await waitDecision(ctx, recordPath, record, "bump");
    if (bumpDecision === "no-go") {
      await abortBumpNoGo(ctx, recordPath, record);
    }

    const { commit } = bumpInfo(record);
    record.push = await pushPath(ctx, {
      expectedCommit: commit ?? "",
      migrateCheck: true,
      credentials,
      manifestCollections: scheduled.collections,
    });
    await saveRecord(ctx, recordPath, record);

    const pushDecision = await waitDecision(ctx, recordPath, record, "push");
    if (pushDecision === "no-go") {
      await rollbackSequence(ctx, recordPath, record, credentials, scheduled.collections);
      await saveRecord(ctx, recordPath, record);
      throw new CodedError("UPGRADE_NO_GO", "operator declined the push checkpoint; bump reverted and freeze closed");
    }

    const { preHead, commit: expectedCommit } = bumpInfo(record);
    await goSequence(ctx, recordPath, record, expectedCommit ?? preHead ?? "");
    await finalizeRun(ctx, recordPath, record);
    console.log("upgrade: ok target=" + target + " record=" + recordPath);
  } catch (error: unknown) {
    const entry = codedEntry(error);
    record.error = entry;
    if (record.status === "running") record.status = "halted";
    if (entry.code !== "UPGRADE_DECISION_TIMEOUT") record.awaiting = null;
    try {
      await saveRecord(ctx, recordPath, record);
    } catch {
      // Never mask the original halt with a record-write failure.
    }
    throw error;
  }
};

const resumeRun = async (ctx: RunContext, recordPath: string, record: RecordFile): Promise<void> => {
  const step = record.awaiting;
  if (step !== "bump" && step !== "push") {
    throw new CodedError("UPGRADE_RECORD_MISSING", "record at " + recordPath + " is not awaiting a decision");
  }
  const collections = isRecord(record.scheduled) && Array.isArray(record.scheduled["collections"])
    ? (record.scheduled["collections"] as string[])
    : [];
  try {
    const decision = await waitDecision(ctx, recordPath, record, step);
    if (step === "bump") {
      if (decision === "no-go") {
        await abortBumpNoGo(ctx, recordPath, record);
      }
      const { commit } = bumpInfo(record);
      record.push = await pushPath(ctx, {
        expectedCommit: commit ?? "",
        migrateCheck: true,
        credentials: null,
        manifestCollections: collections,
      });
      await saveRecord(ctx, recordPath, record);
      const pushDecision = await waitDecision(ctx, recordPath, record, "push");
      if (pushDecision === "no-go") {
        await rollbackSequence(ctx, recordPath, record, null, collections);
        await saveRecord(ctx, recordPath, record);
        throw new CodedError("UPGRADE_NO_GO", "operator declined the resumed push checkpoint; bump reverted and freeze closed");
      }
      const { preHead, commit: expected } = bumpInfo(record);
      await goSequence(ctx, recordPath, record, expected ?? preHead ?? "");
      record.status = "success";
      record.closed = true;
      record.finished_at = ctx.now().toISOString();
      await saveRecord(ctx, recordPath, record);
      console.log("upgrade: ok (resumed) record=" + recordPath);
      return;
    }
    if (decision === "no-go") {
      await rollbackSequence(ctx, recordPath, record, null, collections);
      await saveRecord(ctx, recordPath, record);
      throw new CodedError("UPGRADE_NO_GO", "operator declined the resumed push checkpoint; rollback finished");
    }
    const { preHead, commit } = bumpInfo(record);
    await goSequence(ctx, recordPath, record, commit ?? preHead ?? "");
    record.status = "success";
    record.closed = true;
    record.finished_at = ctx.now().toISOString();
    await saveRecord(ctx, recordPath, record);
    console.log("upgrade: ok (resumed) record=" + recordPath);
  } catch (error: unknown) {
    const entry = codedEntry(error);
    record.error = entry;
    if (record.status === "running" || record.status === undefined) record.status = "halted";
    if (entry.code !== "UPGRADE_DECISION_TIMEOUT") record.awaiting = null;
    try {
      await writeRecordFile(ctx.deps, recordPath, record);
    } catch {
      // Never mask the original halt with a record-write failure.
    }
    throw error;
  }
};

// ---------------------------------------------------------------------------
// entry
// ---------------------------------------------------------------------------

export async function cliMain(argv: string[], deps: UpgradeDeps = {}): Promise<void> {
  const args = parseArgs(argv);
  if (args.mode === "decide") return cmdDecide(args, deps);
  if (args.mode === "record-db-restore") return cmdRecordDbRestore(args, deps);
  if (args.mode === "unfreeze") return cmdUnfreeze(args, deps);
  return cmdRun(args, deps);
}

if (import.meta.main) {
  try {
    await cliMain(process.argv.slice(2));
  } catch (error: unknown) {
    const code = (error as { code?: unknown })?.code;
    if (error instanceof CodedError || error instanceof UpgradeHalt || error instanceof DeployHalt || typeof code === "string") {
      console.error(redact(error instanceof Error ? error.message : String(error)));
      process.exit(code === "USAGE" ? 2 : 1);
    }
    console.error("UPGRADE_FAILED: " + redact(error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
