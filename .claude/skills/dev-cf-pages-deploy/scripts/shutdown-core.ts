import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import deployErrorSchema from "../data/deploy-error.schema.json";
import deployLogSchema from "../data/deploy-log.schema.json";
import { readJsonFile, writeJsonAtomic } from "./libraries/atomic-write";
import { DeployError, DeployLog, NetworkConfig, ShutdownHandoff, ShutdownRoute, ShutdownSiteReport, WranglerInvocation } from "./libraries/contracts";
import { resolveAccount } from "./libraries/env-resolver";
import { DeployHalt, halt } from "./libraries/halt-codes";
import { BUILD_DIST_PATH, DEPLOY_ERROR_PATH } from "./libraries/paths";
import { createWranglerRunner } from "./libraries/wrangler-runner";
import { directoryExists, treeHash } from "../../_shared/libraries/tree-hash";
import { renderWorkersStaticAssetsConfig } from "../../_shared/libraries/cf-workers-deploy";
import { checkLiveness } from "../subroutines/validation/liveness";
import { checkUrlSmoke } from "../subroutines/validation/url-smoke";
import { runShutdownPreflight } from "../subroutines/validation/preflight";

const SHUTDOWN_COMPATIBILITY_DATE = "2026-06-14";
const SHUTDOWN_RETRY = { retries: 5, initialBackoffSeconds: 2, maxBackoffSeconds: 60 };

const isNonEmptyString = (value: unknown): value is string => typeof value === "string" && value.length > 0;

const requiredWranglerVersion = async (): Promise<string> =>
  (await readFile(new URL("../data/wrangler-version.txt", import.meta.url), "utf8")).trim();

// Shutdown has no network config: liveness reads only these fields with its own
// defaults, and dry run returns before touching the config.
const shutdownLivenessConfig = (): NetworkConfig => ({
  network_id: "shutdown",
  infrastructure: {
    cf_hosting_pool: [],
  },
});

const assertRoute = (route: unknown): ShutdownRoute => {
  const value = route as ShutdownRoute;
  if (
    !isNonEmptyString(value?.slug) ||
    !isNonEmptyString(value?.route_path) ||
    !isNonEmptyString(value?.dist_file) ||
    !isNonEmptyString(value?.live_url) ||
    !Array.isArray(value?.client_links) ||
    value.client_links.length === 0 ||
    value.client_links.some((link) => !isNonEmptyString(link?.url) || !isNonEmptyString(link?.anchor_text) || (link?.position !== "footer" && link?.position !== "body"))
  ) {
    halt("INVALID_HANDOFF", "malformed shutdown route", "phases/shutdown", { slug: isNonEmptyString(value?.slug) ? value.slug : null });
  }
  return value;
};

const parseShutdownHandoff = async (handoffPath: string): Promise<ShutdownHandoff> => {
  const handoff = await readJsonFile<ShutdownHandoff>(handoffPath);
  if (handoff.$schema !== "handoff-v1") halt("INVALID_HANDOFF", "expected handoff-v1", "phases/shutdown");
  const inputs = (handoff.inputs ?? {}) as ShutdownHandoff["inputs"] & { mode?: unknown; deploy_mode?: unknown };
  if (inputs.mode !== undefined && inputs.deploy_mode !== undefined) {
    halt("INVALID_HANDOFF", "handoff carries both mode and deploy_mode", "phases/shutdown");
  }
  if (inputs.mode === undefined) halt("INVALID_HANDOFF", "missing inputs.mode", "phases/shutdown");
  if (inputs.mode !== "link-removal-only" && inputs.mode !== "restore-link") {
    halt("SHUTDOWN_UNKNOWN_MODE", "unknown shutdown mode", "phases/shutdown", { mode: String(inputs.mode) });
  }
  if (!isNonEmptyString(inputs.site_id) || !isNonEmptyString(inputs.site_root) || !isNonEmptyString(inputs.deploy_log_path)) {
    halt("INVALID_HANDOFF", "missing required shutdown inputs", "phases/shutdown");
  }
  if (!Array.isArray(inputs.routes) || inputs.routes.length === 0) {
    halt("INVALID_HANDOFF", "routes must be a non-empty list", "phases/shutdown");
  }
  const routes = inputs.routes.map(assertRoute);
  if (!isNonEmptyString(handoff.outputs?.log_path)) halt("INVALID_HANDOFF", "missing outputs.log_path", "phases/shutdown");
  if (inputs.mode === "restore-link") {
    if (!isNonEmptyString(inputs.restore_source_dist)) {
      halt("INVALID_HANDOFF", "restore-link requires restore_source_dist", "phases/shutdown");
    }
    if (!(await directoryExists(resolveRepoPathField(inputs.restore_source_dist!)))) {
      halt("INVALID_HANDOFF", "restore_source_dist is not an existing directory", "phases/shutdown", { restore_source_dist: inputs.restore_source_dist ?? null });
    }
  }
  return {
    ...handoff,
    inputs: {
      ...handoff.inputs,
      site_root: resolveRepoPathField(handoff.inputs.site_root),
      deploy_log_path: resolveRepoPathField(handoff.inputs.deploy_log_path),
      routes,
      ...(handoff.inputs.restore_source_dist === undefined ? {} : { restore_source_dist: resolveRepoPathField(handoff.inputs.restore_source_dist) }),
    },
    outputs: { log_path: resolveRepoPathField(handoff.outputs.log_path) },
  };
};

const RECEIPT_REQUIRED_FIELDS = [
  "_deployed_dist_tree_hash",
  "domain",
  "live_url",
  "hosting_platform",
  "cf_hosting_label",
  "cf_account_id",
  "cf_account_id_env",
  "cf_api_token_env",
  "cf_worker_name",
] as const;

const readReceipt = async (deployLogPath: string): Promise<DeployLog> => {
  const receipt = await readJsonFile<DeployLog>(deployLogPath).catch(() => null);
  if (receipt === null) {
    halt("INVALID_DEPLOY_LOG", "deploy log is missing or unreadable", "phases/shutdown", { deploy_log_path: deployLogPath });
  }
  const missing = RECEIPT_REQUIRED_FIELDS.filter((field) => !isNonEmptyString((receipt as unknown as Record<string, unknown>)[field]));
  if (missing.length > 0) {
    halt("INVALID_DEPLOY_LOG", "deploy log is missing required receipt fields", "phases/shutdown", {
      deploy_log_path: deployLogPath,
      missing_fields: missing.join(","),
    });
  }
  return receipt as DeployLog;
};

const stripTags = (html: string): string => html.replace(/<[^>]*>/g, "");

const removeClientAnchors = async (workDist: string, routes: ShutdownRoute[]): Promise<void> => {
  for (const route of routes) {
    const filePath = path.join(workDist, route.dist_file);
    if (path.relative(workDist, filePath).startsWith("..")) {
      halt("INVALID_HANDOFF", "route dist_file escapes the work copy", "phases/shutdown", { slug: route.slug, dist_file: route.dist_file });
    }
    const original = await readFile(filePath, "utf8").catch((error: NodeJS.ErrnoException) =>
      halt("INVALID_HANDOFF", "route dist file missing from work copy", "phases/shutdown", {
        slug: route.slug,
        dist_file: route.dist_file,
        error_code: error.code ?? "UNKNOWN",
      }));
    const urls = new Set(route.client_links.map((link) => link.url));
    let removed = 0;
    const edited = original.replace(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a\s*>/gi, (match: string, doubleQuoted: string | undefined, singleQuoted: string | undefined, inner: string) => {
      const href = doubleQuoted ?? singleQuoted ?? "";
      if (!urls.has(href)) return match;
      removed += 1;
      return stripTags(inner);
    });
    if (removed === 0) {
      halt("INVALID_HANDOFF", "no matching client anchors found on route", "phases/shutdown", { slug: route.slug });
    }
    await writeFile(filePath, edited);
  }
};

export const runShutdownDeploy = async (handoffPath: string): Promise<ShutdownSiteReport> => {
  const deployRunId = `shutdown-deploy-${Date.now()}-${process.pid}`;
  let siteRoot: string | null = null;
  let workRoot: string | null = null;
  let dryRun = false;
  let invocations: WranglerInvocation[] = [];
  let accountLabel: string | null = null;
  let accountId: string | null = null;
  try {
    const handoff = await parseShutdownHandoff(handoffPath);
    const inputs = handoff.inputs;
    siteRoot = inputs.site_root;
    const receipt = await readReceipt(inputs.deploy_log_path);
    accountLabel = receipt.cf_hosting_label;
    accountId = receipt.cf_account_id;
    const account = resolveAccount({
      cf_hosting_label: receipt.cf_hosting_label,
      account_id: receipt.cf_account_id,
      account_id_env: receipt.cf_account_id_env,
      api_token_env: receipt.cf_api_token_env,
    });
    dryRun = inputs.dry_run === true;
    const wrangler = createWranglerRunner(account, dryRun);
    invocations = wrangler.invocations;
    const wranglerVersion = await requiredWranglerVersion();
    await runShutdownPreflight({
      account,
      requiredWranglerVersion: wranglerVersion,
      dryRun,
      expectedAccountId: receipt.cf_account_id,
      cfApiRetry: SHUTDOWN_RETRY,
    });

    const safeSiteId = inputs.site_id.replace(/[^a-zA-Z0-9-]/g, "-");
    workRoot = await mkdtemp(path.join(tmpdir(), `shutdown-${safeSiteId}-`));
    const workDist = path.join(workRoot, "dist");
    if (inputs.mode === "link-removal-only") {
      const sourceDist = path.join(inputs.site_root, BUILD_DIST_PATH);
      if (!(await directoryExists(sourceDist))) {
        halt("INVALID_HANDOFF", "site dist is missing", "phases/shutdown", { site_root: inputs.site_root });
      }
      const baselineHash = await treeHash(sourceDist, []);
      if (baselineHash !== receipt._deployed_dist_tree_hash) {
        halt("SHUTDOWN_BASELINE_MISMATCH", "dist tree hash differs from deployed receipt baseline", "phases/shutdown", {
          deployed_hash: receipt._deployed_dist_tree_hash,
          current_hash: baselineHash,
        });
      }
      await cp(sourceDist, workDist, { recursive: true });
      await removeClientAnchors(workDist, inputs.routes);
    } else {
      const sourceDist = inputs.restore_source_dist as string;
      await cp(sourceDist, workDist, { recursive: true });
      const snapshotHash = await treeHash(sourceDist, []);
      const copyHash = await treeHash(workDist, []);
      if (copyHash !== snapshotHash) {
        halt("SHUTDOWN_BASELINE_MISMATCH", "restored work copy hash differs from snapshot tree", "phases/shutdown", {
          snapshot_hash: snapshotHash,
          work_copy_hash: copyHash,
        });
      }
    }
    const workHash = await treeHash(workDist, []);
    const configPath = path.join(workRoot, "wrangler.jsonc");
    await writeFile(configPath, `${JSON.stringify(renderWorkersStaticAssetsConfig({
      workerName: receipt.cf_worker_name as string,
      compatibilityDate: SHUTDOWN_COMPATIBILITY_DATE,
      assetsDirectory: workDist,
      customDomains: [receipt.domain],
      workersDev: false,
      htmlHandling: "drop-trailing-slash",
    }), null, 2)}\n`);
    const deployStdout = await wrangler.text(["deploy", "--config", configPath], "connectors/wrangler-deploy", "WRANGLER_DEPLOY_FAILED", SHUTDOWN_RETRY);
    const deploymentId = deployStdout.match(/Current Version ID: (\S+)/)?.[1] ?? null;
    const { livenessCheck, addresses } = await checkLiveness({ domain: receipt.domain, url: receipt.live_url, config: shutdownLivenessConfig(), dryRun });
    const urlSmoke = await checkUrlSmoke({ distPath: workDist, origin: `https://${receipt.domain}`, config: shutdownLivenessConfig(), dryRun, addresses });
    const now = new Date().toISOString();
    const linkRemoved = inputs.mode === "link-removal-only";
    // Shutdown never runs the edge check: the rewritten receipt drops a
    // carried edge_check rather than passing the original attempt's answer
    // off as evidence of the rewritten deploy (deploy-edge-report D10).
    const { edge_check: _dropped, ...receiptBase } = receipt;
    const rewritten: DeployLog = {
      ...receiptBase,
      dry_run: dryRun,
      _deploy_run_id: deployRunId,
      _wrangler_version: wranglerVersion,
      _deployment_id: deploymentId,
      _deployed_dist_tree_hash: workHash,
      deploy_at_actual: now,
      liveness_check: livenessCheck,
      url_smoke: urlSmoke,
      wrangler_invocations: wrangler.invocations,
      iso_timestamp: now,
      link_removed: linkRemoved,
      link_removed_at: linkRemoved ? now : null,
    };
    await writeJsonAtomic(inputs.deploy_log_path, rewritten, deployLogSchema);
    const report: ShutdownSiteReport = {
      site_id: inputs.site_id,
      link_removed: linkRemoved,
      link_removed_at: linkRemoved ? now : null,
      deploy_log_path: inputs.deploy_log_path,
    };
    await mkdir(path.dirname(handoff.outputs.log_path), { recursive: true });
    const tempLogPath = `${handoff.outputs.log_path}.${process.pid}.tmp`;
    await writeFile(tempLogPath, `${JSON.stringify(report, null, 2)}\n`);
    await rename(tempLogPath, handoff.outputs.log_path);
    return report;
  } catch (error) {
    if (error instanceof DeployHalt) {
      if (siteRoot === null) {
        const raw = await readJsonFile<{ inputs?: { site_root?: unknown } }>(handoffPath).catch(() => null);
        if (isNonEmptyString(raw?.inputs?.site_root)) siteRoot = resolveRepoPathField(raw.inputs.site_root);
      }
      if (siteRoot !== null) {
        const payload: DeployError = {
          _schema_version: "1.0.0",
          error_code: error.code,
          error_message: error.message,
          wrangler_invocations: invocations,
          _deploy_run_id: deployRunId,
          iso_timestamp: new Date().toISOString(),
          cf_hosting_label: accountLabel,
          cf_account_id: accountId,
          phase: error.phase,
        };
        await writeJsonAtomic(path.join(siteRoot, DEPLOY_ERROR_PATH), payload, deployErrorSchema);
      }
    }
    throw error;
  } finally {
    if (workRoot !== null && !dryRun) await rm(workRoot, { recursive: true, force: true });
  }
};
