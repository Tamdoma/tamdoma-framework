import { appendFile, cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import { updateNetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import type { HaltCode, HandoffParseResult, RetirementMode, TeardownAction, TeardownHandoff } from "./contracts";
import { resolveShutdownRoutes } from "./link-resolution";
import type { ShutdownResolvedRoute } from "./link-resolution";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { readonly [key: string]: JsonValue };
type JsonObject = { readonly [key: string]: JsonValue };
type LedgerState = "none" | "stage_1_running" | "cooldown" | "stage_2_running" | "stage_2_failed" | "archived" | "aborted";
type HostingPlatform = "cloudflare_pages" | "cloudflare_workers";
type CfOperationName = "unbind_custom_domain" | "suspend_deploy_hooks" | "rename_project" | "delete_worker";
type CfOperationStatus = "succeeded" | "failed" | "not_supported_by_api";
type Stage = "stage_1" | "stage_2" | "abort" | "cancel_pending";

interface NetworkConfig {
  readonly network_id: string;
  readonly sites: readonly SiteConfig[];
}

interface SiteConfig {
  readonly site_id: string;
  readonly status: string;
  readonly domain?: string;
  readonly cf_pages_project?: string;
  readonly hosting_platform?: HostingPlatform;
  readonly cf_worker_name?: string;
}

interface Ledger {
  readonly network_id: string;
  readonly hosting_network_key?: string;
  readonly tear_down_state: LedgerState;
  readonly tear_down_initiated_at?: string;
  readonly tear_down_cooldown_days?: number;
  readonly tear_down_archive_path?: string;
  readonly stage_2_ready_at?: string;
  readonly link_removed_at_by_site?: Record<string, string>;
  readonly stage_2_progress?: readonly DomainProgress[];
}

interface DomainProgress {
  readonly site_id: string;
  readonly domain: string;
  readonly status: string;
}

interface Defaults {
  readonly tear_down_cooldown_days: number;
  readonly retirement_mode_default: RetirementMode;
  readonly archive_layout_version: number;
  readonly link_removal_build_mode: "surgical_edit";
  readonly abort_window_days: number;
}

interface PurchaseLog {
  readonly _schema_version?: string;
  readonly purchase_id: string;
  readonly site_id: string;
  readonly domain: string;
  readonly cf_assigned_hosting_account_id: string;
  readonly zone_id?: string;
  readonly auto_renew_returned?: boolean;
}

interface SiteReport {
  readonly site_id: string;
  readonly link_removed: boolean;
  readonly link_removed_at: string | null;
  readonly deploy_log_path: string | null;
}

interface DomainReport {
  readonly site_id: string;
  readonly domain: string;
  readonly purchase_id: string;
  readonly retirement_mode: RetirementMode;
  readonly auto_renew_status: "on" | "off" | "unknown";
  readonly warning: string | null;
}

interface CfOperationReport {
  readonly operation: CfOperationName;
  readonly status: CfOperationStatus;
  readonly manual_followup: {
    readonly required: boolean;
    readonly instructions: string;
    readonly residual_risk: string;
  } | null;
  readonly operator_acceptance: {
    readonly accepted: boolean;
    readonly accepted_at: string | null;
    readonly accepted_by: string | null;
  } | null;
}

interface CfProjectReport {
  readonly site_id: string;
  readonly hosting_platform: HostingPlatform;
  readonly project_name: string | null;
  readonly worker_name: string | null;
  readonly operations: readonly CfOperationReport[];
}

interface TearDownReport {
  readonly _schema_version: "1.1.0";
  readonly network_id: string;
  readonly stage: Stage;
  readonly status: "cooldown" | "archived" | "aborted" | "stage_2_failed";
  readonly archive_path: string;
  readonly snapshot_manifest_path: string;
  readonly started_at: string;
  readonly completed_at: string;
  readonly stage_2_ready_at: string | null;
  readonly expected_ranking_impact_window_days: {
    readonly value: number;
    readonly source: "research_default" | "operator_override";
  };
  readonly sites: readonly SiteReport[];
  readonly domains: readonly DomainReport[];
  readonly cf_pages_projects: readonly CfProjectReport[];
  readonly warnings: readonly string[];
}

interface TearDownLogEntry {
  readonly _schema_version: "1.0.0";
  readonly network_id: string;
  readonly stage: Stage;
  readonly event: string;
  readonly status: "started" | "completed" | "failed" | "refused";
  readonly timestamp: string;
  readonly context: JsonObject;
}

interface RuntimeContext {
  readonly handoff: TeardownHandoff;
  readonly networkRoot: string;
  readonly archiveRoot: string;
  readonly config: NetworkConfig;
  readonly ledger: Ledger;
  readonly defaults: Defaults;
  readonly now: Date;
}

interface SnapshotResult {
  readonly archivePath: string;
  readonly snapshotPath: string;
  readonly manifestPath: string;
  readonly manifest: string;
}

interface ConnectorRunResult {
  readonly stdout: string;
  readonly stderr: string;
}

interface ConnectorPaths {
  readonly handoffPath: string;
  readonly logPath: string;
}

interface LinkRemovalHandoff {
  readonly $schema: "handoff-v1";
  readonly inputs: {
    readonly mode: "link-removal-only";
    readonly site_id: string;
    readonly site_root: string;
    readonly deploy_log_path: string;
    readonly dry_run: boolean;
    readonly routes: readonly ShutdownResolvedRoute[];
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

interface LinkRestoreHandoff {
  readonly $schema: "handoff-v1";
  readonly inputs: {
    readonly mode: "restore-link";
    readonly site_id: string;
    readonly site_root: string;
    readonly deploy_log_path: string;
    readonly dry_run: boolean;
    readonly routes: readonly ShutdownResolvedRoute[];
    readonly restore_source_dist: string;
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

interface DomainRetirementHandoff {
  readonly $schema: "handoff-v1";
  readonly inputs: {
    readonly mode: "retire-domain";
    readonly site_id: string;
    readonly purchase_log_path: string;
    readonly retirement_mode: RetirementMode;
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

interface CfPagesArchiveHandoff {
  readonly $schema: "handoff-v1";
  readonly inputs: {
    readonly mode: "archive-project";
    readonly site_id: string;
    readonly project_name: string;
    readonly simulate_stage2_failure: boolean;
    readonly simulate_archive_partial_failure: boolean;
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

interface CfWorkerDeleteHandoff {
  readonly $schema: "handoff-v1";
  readonly inputs: {
    readonly mode: "delete-worker";
    readonly site_id: string;
    readonly worker_name: string;
    readonly cf_account_id: string;
    readonly cf_account_id_env: string;
    readonly cf_api_token_env: string;
    readonly hosting_network_key?: string;
    readonly simulate_stage2_failure: boolean;
    readonly simulate_archive_partial_failure: boolean;
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

export class TeardownHalt extends Error {
  readonly code: HaltCode;
  readonly context: JsonObject;

  constructor(code: HaltCode, detail: string, context: JsonObject = {}) {
    super(detail);
    this.name = "TeardownHalt";
    this.code = code;
    this.context = context;
  }
}

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(skillRoot, "..", "..", "..");
const defaultsPath = path.join(skillRoot, "data", "teardown-defaults.json");
const readmeTemplatePath = path.join(skillRoot, "kit", "archive-readme.template.md");
const defaultPageMeasureModule = path.join(repoRoot, ".claude", "skills", "_shared", "libraries", "page-measure.mjs");
const defaultDeployerEntryPoint = path.join(repoRoot, ".claude", "skills", "dev-cf-pages-deploy", "scripts", "run-per-site.ts");

const isRecord = (value: JsonValue): value is JsonObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isString = (value: JsonValue): value is string => typeof value === "string";
const isBoolean = (value: JsonValue): value is boolean => typeof value === "boolean";
const isNumber = (value: JsonValue): value is number => typeof value === "number";

const jsonStringifyStable = (value: JsonValue, indent = 0): string => {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => jsonStringifyStable(item, indent + 2)).join(",")}]`;
  const entries = Object.entries(value).sort(([left], [right]) => left.localeCompare(right));
  const pad = " ".repeat(indent);
  const childPad = " ".repeat(indent + 2);
  return `{\n${entries.map(([key, item]) => `${childPad}${JSON.stringify(key)}: ${jsonStringifyStable(item, indent + 2)}`).join(",\n")}\n${pad}}`;
};

const toJsonValue = (value: JsonValue): JsonValue => value;

const readJson = async <T>(filePath: string): Promise<T> =>
  JSON.parse(await readFile(filePath, "utf8")) as T;

const readConnectorJson = async <T>(filePath: string, connector: string, site: SiteConfig): Promise<T> => {
  const raw = await readFile(filePath, "utf8").then(
    (value) => value,
    (error: NodeJS.ErrnoException) => halt("CONNECTOR_FAILED", "connector output log is missing", { connector, site_id: site.site_id, log_path: filePath, error_code: error.code ?? "UNKNOWN" }),
  );
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    if (error instanceof SyntaxError) halt("CONNECTOR_FAILED", "connector output log is malformed", { connector, site_id: site.site_id, log_path: filePath, error_message: error.message });
    throw error;
  }
};

const writeTextAtomic = async (filePath: string, content: string): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tempPath, content);
  await rename(tempPath, filePath);
};

const writeJson = async (filePath: string, value: object): Promise<void> =>
  writeTextAtomic(filePath, `${JSON.stringify(value, null, 2)}\n`);

const runEntryPoint = async (entryPoint: string, args: readonly string[], env: NodeJS.ProcessEnv = process.env): Promise<ConnectorRunResult> =>
  new Promise((resolve, reject) => {
    const runner = entryPoint.endsWith(".mjs") ? "node" : process.execPath;
    const child = spawn(runner, [entryPoint, ...args], { cwd: repoRoot, env, stdio: ["ignore", "pipe", "pipe"] });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.on("error", (error) => reject(new TeardownHalt("CONNECTOR_FAILED", "connector entrypoint could not start", {
      entrypoint: entryPoint,
      error_name: error.name,
      error_message: error.message,
    })));
    child.on("close", (code) => {
      const result = { stdout: Buffer.concat(stdout).toString("utf8"), stderr: Buffer.concat(stderr).toString("utf8") };
      if (code === 0) {
        resolve(result);
        return;
      }
      reject(new TeardownHalt("CONNECTOR_FAILED", "connector entrypoint exited nonzero", {
        entrypoint: entryPoint,
        exit_code: code ?? -1,
        stderr: result.stderr,
      }));
    });
  });

const halt = (code: HaltCode, detail: string, context: JsonObject = {}): never => {
  throw new TeardownHalt(code, detail, context);
};

const requiredEntryPoint = async (envName: string): Promise<string> => {
  const entryPoint = process.env[envName] ?? "";
  if (entryPoint.length === 0) {
    halt("CONNECTOR_FAILED", "connector entrypoint env var is required until the peer leaf lands", { env_name: envName });
  }
  const resolved = path.resolve(entryPoint);
  const entryPointStat = await stat(resolved).then(
    (value) => value,
    (error: NodeJS.ErrnoException) => halt("CONNECTOR_FAILED", "connector entrypoint path is not readable", { env_name: envName, entrypoint: resolved, error_code: error.code ?? "UNKNOWN" }),
  );
  if (entryPointStat.isFile() === false) halt("CONNECTOR_FAILED", "connector entrypoint path is not a file", { env_name: envName, entrypoint: resolved });
  return resolved;
};

const parseAction = (value: JsonValue): TeardownAction | null => {
  if (value === "stage_1" || value === "stage_2" || value === "abort" || value === "cancel_pending" || value === "full") return value;
  return null;
};

const parseRetirementMode = (value: JsonValue | undefined): RetirementMode | undefined => {
  if (value === "let_expire" || value === "retain" || value === "transfer_out_pending") return value;
  return undefined;
};

const parseHandoffObject = (value: JsonValue): HandoffParseResult => {
  if (!isRecord(value) || value.$schema !== "handoff-v1") return { ok: false, code: "INVALID_HANDOFF", detail: "expected $schema handoff-v1" };
  const inputs = value.inputs;
  const outputs = value.outputs;
  if (!isRecord(inputs) || !isRecord(outputs)) return { ok: false, code: "INVALID_HANDOFF", detail: "missing inputs or outputs object" };
  const action = parseAction(inputs.action);
  if (action === null) return { ok: false, code: "INVALID_HANDOFF", detail: "inputs.action must be stage_1, stage_2, abort, cancel_pending, or full" };
  if (!isString(inputs.network_root) || inputs.network_root.length === 0) return { ok: false, code: "INVALID_HANDOFF", detail: "missing inputs.network_root" };
  if (!isString(inputs.archive_root) || inputs.archive_root.length === 0) return { ok: false, code: "INVALID_HANDOFF", detail: "missing inputs.archive_root" };
  if (!isString(outputs.log_path) || outputs.log_path.length === 0) return { ok: false, code: "INVALID_HANDOFF", detail: "missing outputs.log_path" };
  const retirementMode = parseRetirementMode(inputs.retirement_mode);
  if (inputs.retirement_mode !== undefined && retirementMode === undefined) return { ok: false, code: "INVALID_HANDOFF", detail: "invalid inputs.retirement_mode" };
  if (inputs.cooldown_days !== undefined && (!isNumber(inputs.cooldown_days) || inputs.cooldown_days < 0)) return { ok: false, code: "INVALID_HANDOFF", detail: "invalid inputs.cooldown_days" };
  const handoff: TeardownHandoff = {
    $schema: "handoff-v1",
    objective: isString(value.objective) ? value.objective : undefined,
    inputs: {
      action,
      network_root: inputs.network_root,
      archive_root: inputs.archive_root,
      network_id: isString(inputs.network_id) ? inputs.network_id : undefined,
      confirm: isBoolean(inputs.confirm) ? inputs.confirm : undefined,
      now: isString(inputs.now) ? inputs.now : undefined,
      cooldown_days: isNumber(inputs.cooldown_days) ? inputs.cooldown_days : undefined,
      retirement_mode: retirementMode,
      restore_link: isBoolean(inputs.restore_link) ? inputs.restore_link : undefined,
      dry_run: isBoolean(inputs.dry_run) ? inputs.dry_run : undefined,
      simulate_live_verify_failure: isBoolean(inputs.simulate_live_verify_failure) ? inputs.simulate_live_verify_failure : undefined,
      simulate_stage2_failure: isBoolean(inputs.simulate_stage2_failure) ? inputs.simulate_stage2_failure : undefined,
      simulate_archive_partial_failure: isBoolean(inputs.simulate_archive_partial_failure) ? inputs.simulate_archive_partial_failure : undefined,
    },
    outputs: { log_path: outputs.log_path },
  };
  return { ok: true, handoff };
};

const parseHandoff = async (handoffPath: string | undefined): Promise<TeardownHandoff> => {
  const resolvedHandoffPath: string = handoffPath ?? "";
  if (resolvedHandoffPath.trim() === "") halt("MISSING_INPUT" satisfies HaltCode, "handoff path argument is required");
  const raw = JSON.parse(await readFile(resolvedHandoffPath, "utf8")) as JsonValue;
  const parsed = parseHandoffObject(raw);
  if (parsed.ok === true) {
    const handoff = parsed.handoff;
    const needsConfirm = handoff.inputs.action === "stage_1" || handoff.inputs.action === "stage_2" || handoff.inputs.action === "full";
    if (needsConfirm && handoff.inputs.confirm !== true) halt("MISSING_CONFIRM" satisfies HaltCode, "stage 1 and stage 2 require explicit confirm");
    if (handoff.inputs.now !== undefined && process.env.TAMDOMA_TEARDOWN_FIXTURE_MODE !== "1") {
      halt("MISSING_FIXTURE_ENV" satisfies HaltCode, "inputs.now requires TAMDOMA_TEARDOWN_FIXTURE_MODE=1");
    }
    return handoff;
  }
  throw new TeardownHalt(parsed.code, parsed.detail);
};

const loadContext = async (handoff: TeardownHandoff): Promise<RuntimeContext> => {
  const networkRoot = resolveRepoPathField(handoff.inputs.network_root);
  const archiveRoot = resolveRepoPathField(handoff.inputs.archive_root);
  const resolvedHandoff: TeardownHandoff = {
    ...handoff,
    inputs: {
      ...handoff.inputs,
      network_root: networkRoot,
      archive_root: archiveRoot,
    },
    outputs: { log_path: resolveRepoPathField(handoff.outputs.log_path) },
  };
  const config = await readJson<NetworkConfig>(path.join(networkRoot, "network-config.json"));
  const ledger = await readJson<Ledger>(path.join(networkRoot, "ledger.json"));
  const defaults = await readJson<Defaults>(defaultsPath);
  const now = new Date(handoff.inputs.now ?? new Date().toISOString());
  if (Number.isNaN(now.getTime())) halt("INVALID_HANDOFF", "inputs.now must be ISO 8601 when provided");
  if (handoff.inputs.network_id !== undefined && handoff.inputs.network_id !== config.network_id) {
    halt("INVALID_HANDOFF", "inputs.network_id does not match network-config.json", { input_network_id: handoff.inputs.network_id, config_network_id: config.network_id });
  }
  if (ledger.network_id !== config.network_id) halt("INVALID_HANDOFF", "ledger network_id does not match network-config.json");
  return { handoff: resolvedHandoff, networkRoot, archiveRoot, config, ledger, defaults, now };
};

const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * 24 * 60 * 60 * 1000);

const timestampForPath = (date: Date): string => date.toISOString().replace(/[:.]/g, "-");

const allFiles = async (root: string): Promise<readonly string[]> => {
  const walk = async (current: string): Promise<readonly string[]> => {
    const entries = await readdir(current, { withFileTypes: true });
    const nested = await Promise.all(entries.map(async (entry) => {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) return walk(fullPath);
      if (entry.isFile()) return [fullPath];
      return [];
    }));
    return nested.flat();
  };
  return Array.from(await walk(root)).sort((left: string, right: string) => left.localeCompare(right));
};

const relativeManifestPath = (root: string, filePath: string): string =>
  path.relative(root, filePath).replace(/\\/g, "/");

const computeManifest = async (snapshotPath: string): Promise<string> => {
  const files = await allFiles(snapshotPath);
  const lines = await Promise.all(files.map(async (filePath) => {
    const bytes = await readFile(filePath);
    const hash = createHash("sha256").update(bytes).digest("hex");
    return `${hash}  ${relativeManifestPath(snapshotPath, filePath)}`;
  }));
  return `${lines.join("\n")}\n`;
};

const copySnapshot = async (source: string, destination: string): Promise<void> => {
  await rm(destination, { recursive: true, force: true });
  await mkdir(destination, { recursive: true });
  const entries = await readdir(source, { withFileTypes: true });
  for (const entry of entries) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (path.resolve(from).startsWith(path.resolve(destination))) continue;
    if (entry.isDirectory()) await cp(from, to, { recursive: true, force: false });
    if (entry.isFile()) await cp(from, to, { force: false });
  }
};

const readmeFromTemplate = async (context: RuntimeContext, snapshotPath: string, linkRows: readonly SiteReport[]): Promise<string> => {
  const template = await readFile(readmeTemplatePath, "utf8");
  const artifactMap = (await allFiles(snapshotPath)).map((filePath) => `- ${relativeManifestPath(snapshotPath, filePath)}`).join("\n");
  const linkRemoval = linkRows.length === 0
    ? "- No link removal deploys ran in this stage."
    : linkRows.map((row) => `- ${row.site_id}: ${row.link_removed_at ?? "not removed"}`).join("\n");
  return template
    .replaceAll("{{archive_layout_version}}", String(context.defaults.archive_layout_version))
    .replaceAll("{{framework_commit}}", "fixture-or-current-worktree")
    .replaceAll("{{network_id}}", context.config.network_id)
    .replaceAll("{{created_at}}", context.now.toISOString())
    .replaceAll("{{artifact_map}}", artifactMap)
    .replaceAll("{{link_removal_timestamps}}", linkRemoval);
};

const createSnapshot = async (context: RuntimeContext, archivePath?: string, linkRows: readonly SiteReport[] = []): Promise<SnapshotResult> => {
  const resolvedArchivePath = archivePath ?? path.join(context.archiveRoot, `${context.config.network_id}__${timestampForPath(context.now)}`);
  const snapshotPath = path.join(resolvedArchivePath, "snapshot");
  await mkdir(resolvedArchivePath, { recursive: true });
  await copySnapshot(context.networkRoot, snapshotPath);
  await writeTextAtomic(path.join(snapshotPath, "README.md"), await readmeFromTemplate(context, snapshotPath, linkRows));
  const manifest = await computeManifest(snapshotPath);
  const manifestPath = path.join(resolvedArchivePath, "manifest.snapshot.sha256");
  await writeTextAtomic(manifestPath, manifest);
  return { archivePath: resolvedArchivePath, snapshotPath, manifestPath, manifest };
};

const assertSnapshotUnchanged = async (archivePath: string): Promise<void> => {
  const manifestPath = path.join(archivePath, "manifest.snapshot.sha256");
  const expected = await readFile(manifestPath, "utf8");
  const actual = await computeManifest(path.join(archivePath, "snapshot"));
  if (expected !== actual) halt("SNAPSHOT_HASH_MISMATCH", "snapshot manifest drifted after stage 1", { manifest_path: manifestPath });
};

const snapshotFromArchive = async (archivePath: string): Promise<SnapshotResult> => ({
  archivePath,
  snapshotPath: path.join(archivePath, "snapshot"),
  manifestPath: path.join(archivePath, "manifest.snapshot.sha256"),
  manifest: await readFile(path.join(archivePath, "manifest.snapshot.sha256"), "utf8"),
});

const ledgerPath = (context: RuntimeContext): string => path.join(context.networkRoot, "ledger.json");

const updateLedger = async (context: RuntimeContext, patch: Partial<Ledger>): Promise<void> => {
  await updateNetworkLedger(ledgerPath(context), (ledger) => ({ ...ledger, ...patch }));
};

const appendLog = async (archivePath: string, entry: TearDownLogEntry): Promise<void> => {
  await appendFile(path.join(archivePath, "tear-down.log.jsonl"), `${JSON.stringify(entry)}\n`);
};

const reportMarkdown = (report: TearDownReport): string => [
  `# Tear-Down Report: ${report.network_id}`,
  "",
  `Stage: ${report.stage}`,
  `Status: ${report.status}`,
  `Archive: ${report.archive_path}`,
  `Completed: ${report.completed_at}`,
  "",
  "## Sites",
  ...report.sites.map((site) => `- ${site.site_id}: link_removed=${site.link_removed} at ${site.link_removed_at ?? "n/a"}`),
  "",
  "## Domains",
  ...report.domains.map((domain) => `- ${domain.site_id}: ${domain.domain} ${domain.retirement_mode} auto_renew=${domain.auto_renew_status}`),
  "",
  "## Warnings",
  ...(report.warnings.length === 0 ? ["- None"] : report.warnings.map((warning) => `- ${warning}`)),
  "",
].join("\n");

const writeReport = async (archivePath: string, report: TearDownReport): Promise<void> => {
  await writeJson(path.join(archivePath, "tear-down-report.json"), report);
  await writeTextAtomic(path.join(archivePath, "tear-down-report.md"), reportMarkdown(report));
};

const stageReportBase = (context: RuntimeContext, stage: Stage, statusValue: TearDownReport["status"], snapshot: SnapshotResult, sites: readonly SiteReport[], domains: readonly DomainReport[], projects: readonly CfProjectReport[], warnings: readonly string[]): TearDownReport => ({
  _schema_version: "1.1.0",
  network_id: context.config.network_id,
  stage,
  status: statusValue,
  archive_path: snapshot.archivePath,
  snapshot_manifest_path: snapshot.manifestPath,
  started_at: context.now.toISOString(),
  completed_at: context.now.toISOString(),
  stage_2_ready_at: statusValue === "cooldown" ? addDays(context.now, context.handoff.inputs.cooldown_days ?? context.defaults.tear_down_cooldown_days).toISOString() : context.ledger.stage_2_ready_at ?? null,
  expected_ranking_impact_window_days: { value: 45, source: "research_default" },
  sites,
  domains,
  cf_pages_projects: projects,
  warnings,
});

const siteRoot = (context: RuntimeContext, site: SiteConfig): string => path.join(context.networkRoot, "sites", site.site_id);

const connectorPaths = async (archivePath: string, name: string): Promise<ConnectorPaths> => {
  const handoffDir = path.join(archivePath, "_handoffs");
  const logDir = path.join(archivePath, "_connector-logs");
  await mkdir(handoffDir, { recursive: true });
  await mkdir(logDir, { recursive: true });
  return {
    handoffPath: path.join(handoffDir, `${name}.json`),
    logPath: path.join(logDir, `${name}.json`),
  };
};

const deployedSites = async (context: RuntimeContext): Promise<readonly SiteConfig[]> => {
  const checks = await Promise.all(context.config.sites.map(async (site) => {
    const deployLogPath = path.join(siteRoot(context, site), "09-deploy", "deploy_log.json");
    const deployLogExists = await stat(deployLogPath).then((value) => value.isFile(), () => false);
    return { site, deployLogExists };
  }));
  return checks.filter((check) => check.deployLogExists).map((check) => check.site);
};

export const buildDeployerHandoff = (context: RuntimeContext, site: SiteConfig, routes: readonly ShutdownResolvedRoute[], paths: ConnectorPaths): LinkRemovalHandoff => ({
  $schema: "handoff-v1",
  inputs: {
    mode: "link-removal-only",
    site_id: site.site_id,
    site_root: siteRoot(context, site),
    deploy_log_path: path.join(siteRoot(context, site), "09-deploy", "deploy_log.json"),
    dry_run: context.handoff.inputs.dry_run === true,
    routes,
  },
  outputs: { log_path: paths.logPath },
});

export const buildRestoreLinkHandoff = (context: RuntimeContext, site: SiteConfig, routes: readonly ShutdownResolvedRoute[], restoreSourceDist: string, paths: ConnectorPaths): LinkRestoreHandoff => ({
  $schema: "handoff-v1",
  inputs: {
    mode: "restore-link",
    site_id: site.site_id,
    site_root: siteRoot(context, site),
    deploy_log_path: path.join(siteRoot(context, site), "09-deploy", "deploy_log.json"),
    dry_run: context.handoff.inputs.dry_run === true,
    routes,
    restore_source_dist: restoreSourceDist,
  },
  outputs: { log_path: paths.logPath },
});

export const buildDomainRetirementHandoff = (
  context: RuntimeContext,
  site: SiteConfig,
  retirementMode: RetirementMode,
  paths: ConnectorPaths,
): DomainRetirementHandoff => ({
  $schema: "handoff-v1",
  inputs: {
    mode: "retire-domain",
    site_id: site.site_id,
    purchase_log_path: path.join(siteRoot(context, site), "08-domain", "purchase_log.json"),
    retirement_mode: retirementMode,
  },
  outputs: { log_path: paths.logPath },
});

export const buildCfPagesArchiveHandoff = (context: RuntimeContext, site: SiteConfig, paths: ConnectorPaths): CfPagesArchiveHandoff => ({
  $schema: "handoff-v1",
  inputs: {
    mode: "archive-project",
    site_id: site.site_id,
    project_name: site.cf_pages_project ?? `${context.config.network_id}-${site.site_id}`,
    simulate_stage2_failure: context.handoff.inputs.simulate_stage2_failure === true,
    simulate_archive_partial_failure: context.handoff.inputs.simulate_archive_partial_failure === true,
  },
  outputs: { log_path: paths.logPath },
});

const workerNameForSite = (context: RuntimeContext, site: SiteConfig): string =>
  site.cf_worker_name ?? `${context.config.network_id}-${site.site_id}`;

const workerDeployCredentialsForSite = async (context: RuntimeContext, site: SiteConfig): Promise<{ readonly cfAccountId: string; readonly cfAccountIdEnv: string; readonly cfApiTokenEnv: string }> => {
  const deployLog = await readJson<JsonObject>(path.join(siteRoot(context, site), "09-deploy", "deploy_log.json"));
  const cfAccountId = deployLog.cf_account_id;
  const cfAccountIdEnv = deployLog.cf_account_id_env;
  const cfApiTokenEnv = deployLog.cf_api_token_env;
  if (isString(cfAccountId) && isString(cfAccountIdEnv) && isString(cfApiTokenEnv)) {
    return { cfAccountId, cfAccountIdEnv, cfApiTokenEnv };
  }
  halt("CONNECTOR_FAILED", "worker deploy log is missing Cloudflare credential env names", { site_id: site.site_id });
  throw new Error("unreachable");
};

export const buildCfWorkerDeleteHandoff = async (context: RuntimeContext, site: SiteConfig, paths: ConnectorPaths): Promise<CfWorkerDeleteHandoff> => {
  const credentials = await workerDeployCredentialsForSite(context, site);
  return {
  $schema: "handoff-v1",
  inputs: {
    mode: "delete-worker",
    site_id: site.site_id,
    worker_name: workerNameForSite(context, site),
    cf_account_id: credentials.cfAccountId,
    cf_account_id_env: credentials.cfAccountIdEnv,
    cf_api_token_env: credentials.cfApiTokenEnv,
    hosting_network_key: context.ledger.hosting_network_key,
    simulate_stage2_failure: context.handoff.inputs.simulate_stage2_failure === true,
    simulate_archive_partial_failure: context.handoff.inputs.simulate_archive_partial_failure === true,
  },
  outputs: { log_path: paths.logPath },
  };
};

const removeClientPayload = async (context: RuntimeContext, snapshot: SnapshotResult, site: SiteConfig, entryPoint: string): Promise<SiteReport> => {
  const resolved = await resolveShutdownRoutes(siteRoot(context, site), path.join(siteRoot(context, site), "09-deploy", "deploy_log.json"));
  if (!resolved.ok) throw new TeardownHalt(resolved.code, resolved.detail, resolved.context);
  const paths = await connectorPaths(snapshot.archivePath, `deploy-link-removed__${site.site_id}`);
  const handoff = buildDeployerHandoff(context, site, resolved.routes, paths);
  await writeJson(paths.handoffPath, handoff);
  await runEntryPoint(entryPoint, [paths.handoffPath]);
  return readJson<SiteReport>(paths.logPath);
};

const restoreClientPayload = async (context: RuntimeContext, snapshot: SnapshotResult, site: SiteConfig, entryPoint: string): Promise<SiteReport> => {
  const resolved = await resolveShutdownRoutes(siteRoot(context, site), path.join(siteRoot(context, site), "09-deploy", "deploy_log.json"));
  if (!resolved.ok) throw new TeardownHalt(resolved.code, resolved.detail, resolved.context);
  const restoreSourceDist = path.join(snapshot.snapshotPath, "sites", site.site_id, "07-build", "dist");
  const restoreSourceExists = await stat(restoreSourceDist).then((value) => value.isDirectory(), () => false);
  if (!restoreSourceExists) {
    halt("INVALID_HANDOFF", "restore source dist is missing from snapshot", { site_id: site.site_id, restore_source_dist: restoreSourceDist });
  }
  const paths = await connectorPaths(snapshot.archivePath, `restore-link__${site.site_id}`);
  const handoff = buildRestoreLinkHandoff(context, site, resolved.routes, restoreSourceDist, paths);
  await writeJson(paths.handoffPath, handoff);
  await runEntryPoint(entryPoint, [paths.handoffPath]);
  return readJson<SiteReport>(paths.logPath);
};

interface PageMeasureModule {
  readonly launchIsolatedBrowser: () => Promise<unknown>;
  readonly openPage: (browser: unknown, url: string) => Promise<string>;
  readonly evalOnPage: (browser: unknown, target: string, expression: string) => Promise<unknown>;
  readonly closePage: (browser: unknown, target: string) => Promise<void>;
  readonly closeBrowser: (browser: unknown) => Promise<void>;
}

// liveVerify drives browser checks through page-measure helpers, which spawn
// bare `blepsis` ops internally. Tests point TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE
// at a stub module recording calls to TAMDOMA_TEARDOWN_PAGE_MEASURE_LOG and
// answering evalOnPage from TAMDOMA_TEARDOWN_BROWSER_EXPECT_PRESENT.
export const liveVerify = async (context: RuntimeContext, sites: readonly SiteConfig[]): Promise<void> => {
  const pageMeasure = await import(process.env.TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE ?? defaultPageMeasureModule) as PageMeasureModule;
  process.env.TAMDOMA_TEARDOWN_BROWSER_EXPECT_PRESENT = context.handoff.inputs.simulate_live_verify_failure === true ? "1" : "0";
  const browser = await pageMeasure.launchIsolatedBrowser();
  try {
    for (const site of sites) {
      const resolved = await resolveShutdownRoutes(siteRoot(context, site), path.join(siteRoot(context, site), "09-deploy", "deploy_log.json"));
      if (!resolved.ok) throw new TeardownHalt(resolved.code, resolved.detail, resolved.context);
      if (resolved.routes.length === 0) {
        halt("LIVE_VERIFY_FAILED", "no routes resolved for live verify", { site_id: site.site_id });
      }
      for (const route of resolved.routes) {
        const target = await pageMeasure.openPage(browser, route.live_url);
        try {
          for (const link of route.client_links) {
            const expression = `document.querySelector(\`a[href=${JSON.stringify(link.url)}]\`) !== null`;
            const present = await pageMeasure.evalOnPage(browser, target, expression);
            if (present === true) {
              halt("LIVE_VERIFY_FAILED", "client link anchor still appears after deploy", { site_id: site.site_id, url: route.live_url, href: link.url });
            }
          }
        } finally {
          await pageMeasure.closePage(browser, target);
        }
      }
    }
  } finally {
    await pageMeasure.closeBrowser(browser);
  }
};

const runStage1 = async (context: RuntimeContext): Promise<SnapshotResult> => {
  if (context.ledger.tear_down_state === "archived") halt("NETWORK_ALREADY_ARCHIVED", "fresh tear-down refused for archived network");
  const candidates = await deployedSites(context);
  if (candidates.length === 0) return runCancelPending(context);
  const deployerEntryPoint = path.resolve(process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT ?? defaultDeployerEntryPoint);
  await updateLedger(context, { tear_down_state: "stage_1_running" });
  const snapshot = await createSnapshot(context);
  const siteRows = await Promise.all(candidates.map(async (site) => removeClientPayload(context, snapshot, site, deployerEntryPoint)));
  await liveVerify(context, candidates);
  await writeTextAtomic(path.join(snapshot.snapshotPath, "README.md"), await readmeFromTemplate(context, snapshot.snapshotPath, siteRows));
  const refreshedManifest = await computeManifest(snapshot.snapshotPath);
  await writeTextAtomic(snapshot.manifestPath, refreshedManifest);
  const cooldownDays = context.handoff.inputs.cooldown_days ?? context.defaults.tear_down_cooldown_days;
  const stage2ReadyAt = addDays(context.now, cooldownDays).toISOString();
  const linkRemovedAtBySite = Object.fromEntries(siteRows.flatMap((site) => site.link_removed_at === null ? [] : [[site.site_id, site.link_removed_at]]));
  await updateLedger(context, {
    tear_down_state: "cooldown",
    tear_down_initiated_at: context.now.toISOString(),
    tear_down_cooldown_days: cooldownDays,
    tear_down_archive_path: snapshot.archivePath,
    stage_2_ready_at: stage2ReadyAt,
    link_removed_at_by_site: linkRemovedAtBySite,
  });
  const report = stageReportBase(context, "stage_1", "cooldown", snapshot, siteRows, [], [], []);
  await writeReport(snapshot.archivePath, report);
  await appendLog(snapshot.archivePath, { _schema_version: "1.0.0", network_id: context.config.network_id, stage: "stage_1", event: "cooldown_started", status: "completed", timestamp: context.now.toISOString(), context: { stage_2_ready_at: stage2ReadyAt } });
  return snapshot;
};

const purchaseLog = async (context: RuntimeContext, site: SiteConfig): Promise<PurchaseLog> =>
  readJson<PurchaseLog>(path.join(siteRoot(context, site), "08-domain", "purchase_log.json"));

const retireDomain = async (context: RuntimeContext, archivePath: string, site: SiteConfig, retirementMode: RetirementMode, entryPoint: string): Promise<DomainReport> => {
  const paths = await connectorPaths(archivePath, `retire-domain__${site.site_id}`);
  const handoff = buildDomainRetirementHandoff(context, site, retirementMode, paths);
  await writeJson(paths.handoffPath, handoff);
  await runEntryPoint(entryPoint, [paths.handoffPath]);
  return readConnectorJson<DomainReport>(paths.logPath, "retire_domain", site);
};

const archiveCfPagesProject = async (context: RuntimeContext, archivePath: string, site: SiteConfig, entryPoint: string): Promise<CfProjectReport> => {
  const paths = await connectorPaths(archivePath, `archive-cf-pages-project__${site.site_id}`);
  const handoff = buildCfPagesArchiveHandoff(context, site, paths);
  await writeJson(paths.handoffPath, handoff);
  await runEntryPoint(entryPoint, [paths.handoffPath]);
  return readConnectorJson<CfProjectReport>(paths.logPath, "archive_cf_pages_project", site);
};

const deleteCfWorker = async (context: RuntimeContext, archivePath: string, site: SiteConfig, entryPoint: string): Promise<CfProjectReport> => {
  const paths = await connectorPaths(archivePath, `delete-cf-worker__${site.site_id}`);
  const handoff = await buildCfWorkerDeleteHandoff(context, site, paths);
  await writeJson(paths.handoffPath, handoff);
  await runEntryPoint(entryPoint, [paths.handoffPath]);
  return readConnectorJson<CfProjectReport>(paths.logPath, "delete_cf_worker", site);
};

const hostingPlatformForSite = (site: SiteConfig): HostingPlatform =>
  site.hosting_platform ?? "cloudflare_pages";

const recordStage2ConnectorFailure = async (
  context: RuntimeContext,
  snapshot: SnapshotResult,
  domains: readonly DomainReport[],
  projects: readonly CfProjectReport[],
  failedSite: SiteConfig,
  connector: string,
  error: TeardownHalt,
): Promise<void> => {
  const warnings = domains.flatMap((domain) => domain.warning === null ? [] : [domain.warning]);
  const progress = [
    ...domains.map((domain) => ({ site_id: domain.site_id, domain: domain.domain, status: "retired" })),
    { site_id: failedSite.site_id, domain: failedSite.domain ?? failedSite.site_id, status: `${connector}_connector_failed` },
  ];
  await writeReport(snapshot.archivePath, stageReportBase(context, "stage_2", "stage_2_failed", snapshot, [], domains, projects, warnings));
  await appendLog(snapshot.archivePath, {
    _schema_version: "1.0.0",
    network_id: context.config.network_id,
    stage: "stage_2",
    event: "stage_2_connector_failed",
    status: "failed",
    timestamp: context.now.toISOString(),
    context: { connector, site_id: failedSite.site_id, ...error.context },
  });
  await updateLedger(context, { tear_down_state: "stage_2_failed", stage_2_progress: progress });
};

const runStage2 = async (context: RuntimeContext): Promise<SnapshotResult> => {
  const archivePath: string = context.ledger.tear_down_archive_path ?? "";
  if (archivePath === "") halt("INVALID_HANDOFF", "ledger missing tear_down_archive_path");
  if (context.ledger.tear_down_state !== "cooldown" && context.ledger.tear_down_state !== "stage_2_failed") {
    halt("INVALID_STATE", "stage 2 requires cooldown or stage_2_failed state", { tear_down_state: context.ledger.tear_down_state });
  }
  const initiatedAt = new Date(context.ledger.tear_down_initiated_at ?? "");
  const cooldownDays = context.ledger.tear_down_cooldown_days ?? context.defaults.tear_down_cooldown_days;
  const readyAt = addDays(initiatedAt, cooldownDays);
  if (context.now.getTime() < readyAt.getTime()) halt("COOLDOWN_NOT_ELAPSED", "stage 2 cannot start before cooldown elapses", { ready_at: readyAt.toISOString(), now: context.now.toISOString() });
  await assertSnapshotUnchanged(archivePath);
  const retirementMode = context.handoff.inputs.retirement_mode ?? context.defaults.retirement_mode_default;
  const domainRetirementEntryPoint = await requiredEntryPoint("TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT");
  const hasPagesSites = context.config.sites.some((site) => hostingPlatformForSite(site) === "cloudflare_pages");
  const hasWorkerSites = context.config.sites.some((site) => hostingPlatformForSite(site) === "cloudflare_workers");
  const cfPagesArchiveEntryPoint = hasPagesSites ? await requiredEntryPoint("TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT") : "";
  const cfWorkerDeleteEntryPoint = hasWorkerSites ? await requiredEntryPoint("TAMDOMA_TEARDOWN_CF_WORKERS_DELETE_ENTRYPOINT") : "";
  const snapshot = await snapshotFromArchive(archivePath);
  await updateLedger(context, { tear_down_state: "stage_2_running" });
  const domains: DomainReport[] = [];
  const projects: CfProjectReport[] = [];
  for (const site of context.config.sites) {
    try {
      domains.push(await retireDomain(context, archivePath, site, retirementMode, domainRetirementEntryPoint));
    } catch (error) {
      if (error instanceof TeardownHalt && error.code === "CONNECTOR_FAILED") await recordStage2ConnectorFailure(context, snapshot, domains, projects, site, "retire_domain", error);
      throw error;
    }
  }
  for (const site of context.config.sites) {
    try {
      projects.push(hostingPlatformForSite(site) === "cloudflare_workers"
        ? await deleteCfWorker(context, archivePath, site, cfWorkerDeleteEntryPoint)
        : await archiveCfPagesProject(context, archivePath, site, cfPagesArchiveEntryPoint));
    } catch (error) {
      if (error instanceof TeardownHalt && error.code === "CONNECTOR_FAILED") await recordStage2ConnectorFailure(context, snapshot, domains, projects, site, hostingPlatformForSite(site) === "cloudflare_workers" ? "delete_cf_worker" : "archive_cf_pages_project", error);
      throw error;
    }
  }
  const hasFailure = projects.some((project) => project.operations.some((operation) => operation.status === "failed"));
  const warnings = domains.flatMap((domain) => domain.warning === null ? [] : [domain.warning]);
  const statusValue = hasFailure ? "stage_2_failed" : "archived";
  const report = stageReportBase(context, "stage_2", statusValue, snapshot, [], domains, projects, warnings);
  await writeReport(archivePath, report);
  await appendLog(archivePath, { _schema_version: "1.0.0", network_id: context.config.network_id, stage: "stage_2", event: "stage_2_completed", status: hasFailure ? "failed" : "completed", timestamp: context.now.toISOString(), context: { failed: hasFailure } });
  await updateLedger(context, {
    tear_down_state: statusValue,
    stage_2_progress: domains.map((domain) => ({ site_id: domain.site_id, domain: domain.domain, status: statusValue })),
  });
  if (hasFailure) halt("STAGE_2_FAILED", "one or more hosting retirement operations failed", { archive_path: archivePath });
  return snapshot;
};

const runAbort = async (context: RuntimeContext): Promise<SnapshotResult> => {
  if (context.ledger.tear_down_state === "stage_2_running") halt("ABORT_REFUSED_STAGE_2_STARTED", "abort refused after stage 2 starts", { progress: JSON.stringify(context.ledger.stage_2_progress ?? []) });
  if (context.ledger.tear_down_state !== "cooldown") halt("INVALID_STATE", "abort requires cooldown state", { tear_down_state: context.ledger.tear_down_state });
  const archivePath: string = context.ledger.tear_down_archive_path ?? "";
  if (archivePath === "") halt("INVALID_HANDOFF", "ledger missing tear_down_archive_path");
  const snapshot = await snapshotFromArchive(archivePath);
  const deployerEntryPoint = context.handoff.inputs.restore_link === true
    ? path.resolve(process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT ?? defaultDeployerEntryPoint)
    : "";
  const siteRows = context.handoff.inputs.restore_link === true
    ? await Promise.all((await deployedSites(context)).map(async (site) => restoreClientPayload(context, snapshot, site, deployerEntryPoint)))
    : [];
  await updateLedger(context, { tear_down_state: "aborted" });
  const report = stageReportBase(context, "abort", "aborted", snapshot, siteRows, [], [], context.handoff.inputs.restore_link === true ? ["links restored from snapshot"] : []);
  await writeReport(archivePath, report);
  await appendLog(archivePath, { _schema_version: "1.0.0", network_id: context.config.network_id, stage: "abort", event: "cooldown_aborted", status: "completed", timestamp: context.now.toISOString(), context: { restore_link: context.handoff.inputs.restore_link === true, restored_sites: siteRows.map((site) => site.site_id).join(",") } });
  return snapshot;
};

const runCancelPending = async (context: RuntimeContext): Promise<SnapshotResult> => {
  const candidates = await deployedSites(context);
  if (candidates.length > 0) halt("INVALID_STATE", "cancel-pending requires every site to lack deploy logs");
  const snapshot = await createSnapshot(context);
  await updateLedger(context, { tear_down_state: "archived", tear_down_archive_path: snapshot.archivePath });
  const report = stageReportBase(context, "cancel_pending", "archived", snapshot, [], [], [], ["pending network archived without deployer invocation"]);
  await writeReport(snapshot.archivePath, report);
  await appendLog(snapshot.archivePath, { _schema_version: "1.0.0", network_id: context.config.network_id, stage: "cancel_pending", event: "pending_archived", status: "completed", timestamp: context.now.toISOString(), context: {} });
  return snapshot;
};

const routeAction = (context: RuntimeContext): TeardownAction => {
  if (context.handoff.inputs.action !== "full") return context.handoff.inputs.action;
  if (context.ledger.tear_down_state === "none") return "stage_1";
  if (context.ledger.tear_down_state === "cooldown" || context.ledger.tear_down_state === "stage_2_failed") return "stage_2";
  return "stage_1";
};

const writeFrameworkLog = async (handoff: TeardownHandoff, snapshot: SnapshotResult): Promise<void> => {
  const content = [
    "DONE",
    `Log: ${snapshot.archivePath}`,
    "",
    "## Summary",
    `Network tear-down action ${handoff.inputs.action} completed.`,
    "",
    "## Deliverables",
    `- ${snapshot.archivePath}`,
    `- ${snapshot.manifestPath}`,
    "",
  ].join("\n");
  await writeTextAtomic(handoff.outputs.log_path, content);
};

export const runTeardown = async (handoffPath: string | undefined): Promise<SnapshotResult> => {
  const handoff = await parseHandoff(handoffPath);
  const context = await loadContext(handoff);
  const action = routeAction(context);
  const snapshot = action === "stage_1"
    ? await runStage1(context)
    : action === "stage_2"
      ? await runStage2(context)
      : action === "abort"
        ? await runAbort(context)
        : await runCancelPending(context);
  await writeFrameworkLog(context.handoff, snapshot);
  process.stdout.write(`DONE\nLog: ${context.handoff.outputs.log_path}\n`);
  return snapshot;
};
