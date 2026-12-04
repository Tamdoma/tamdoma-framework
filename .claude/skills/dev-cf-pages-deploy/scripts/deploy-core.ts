import { existsSync } from "fs";
import { mkdir, readFile, rename, rm, writeFile } from "fs/promises";
import path from "path";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import { writeLogFacts } from "../../../hooks/infrastructure/log-facts";
import deployErrorSchema from "../data/deploy-error.schema.json";
import deployLogSchema from "../data/deploy-log.schema.json";
import { readJsonFile, writeJsonAtomic } from "./libraries/atomic-write";
import { DeploymentRun, DeployError, DeployLog, DeployPending, EdgeCheck, Handoff, NetworkConfig, PitchDeployLog, PitchDeploymentRun, PitchHandoff, ResolvedCloudflareAccount, SatelliteHandoff, SiteDeployOutcome, WranglerInvocation } from "./libraries/contracts";
import { resolveAccount } from "./libraries/env-resolver";
import { DeployHalt, halt } from "./libraries/halt-codes";
import { appendPhaseLog, findLedgerSite, readLedger, transitionSite, updateLedgerAtomic } from "./libraries/ledger";
import { BUILD_DIST_PATH, DEPLOY_DIR_PATH, DEPLOY_ERROR_PATH, DEPLOY_LOG_PATH, DEPLOY_PENDING_PATH } from "./libraries/paths";
import { buildRecordFileHash, ledgerBuildContract, parseBuildRecord } from "../../_shared/libraries/build-record";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { currentSnapshot, publishSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { closeCycleSite, cycleBaseline, deployResetError, openCycleSite, siteOwesDeploy } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import type { NetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { renderProjectName } from "./libraries/project-name";
import { createWranglerRunner } from "./libraries/wrangler-runner";
import { renderWorkersStaticAssetsConfig } from "../../_shared/libraries/cf-workers-deploy";
import { checkLiveness } from "../subroutines/validation/liveness";
import { checkEdge, edgeFailureSummary } from "../subroutines/validation/edge-check";
import { checkUrlSmoke } from "../subroutines/validation/url-smoke";
import { existingSkippedDeployLog, readDomainPurchaseLog, runPreflight } from "../subroutines/validation/preflight";
import { makeDeployLog, recordDeployFailure, transitionToDeploying, transitionToLive, updateDeployIndex } from "../subroutines/validation/post-deploy";

export { updateDeployIndex } from "../subroutines/validation/post-deploy";
export { runShutdownDeploy } from "./shutdown-core";

// The dispatched skill every outputs.log_path write reports facts under.
export const SKILL_NAME = "dev-cf-pages-deploy";

const DEFAULT_WORKERS_COMPATIBILITY_DATE = "2026-06-14";

const emptyQuotaCheck = (): DeployLog["quota_check"] => ({
  project_count: null,
  hard_limit: null,
  warn_threshold_pct: null,
  warning: null,
});

const requiredWranglerVersion = async (): Promise<string> =>
  (await readFile(new URL("../data/wrangler-version.txt", import.meta.url), "utf8")).trim();

const readRequiredText = async (filePath: string, label: string): Promise<string> => {
  try {
    return await readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      halt("INVALID_HANDOFF", `missing ${label}: ${filePath}`, "validation/pitch-preflight", { path: filePath });
    }
    throw error;
  }
};

const pitchNetworkConfig = (pitchId: string): NetworkConfig => ({
  network_id: `pitch-${pitchId}`,
  infrastructure: {
    cf_hosting_pool: [],
  },
});

const resolveWorkersCompatibilityDate = (config: NetworkConfig): string =>
  config.infrastructure.cf_workers_compatibility_date ?? config.infrastructure.cf_pages_compatibility_date ?? DEFAULT_WORKERS_COMPATIBILITY_DATE;

const normalizePitchTargetPath = (handoff: PitchHandoff): string => {
  if (handoff.inputs.pitch_deploy_mode === "subdomain") return "/";
  const rawPath = handoff.inputs.target_path ?? halt("INVALID_HANDOFF", "subfolder pitch deploy requires target_path", "phases/per-pitch");
  if (!rawPath.startsWith("/") || rawPath.includes("://") || rawPath.includes("?") || rawPath.includes("#")) {
    halt("INVALID_HANDOFF", "subfolder pitch target_path must be an absolute URL path without query or fragment", "phases/per-pitch", { target_path: rawPath });
  }
  const normalized = rawPath.endsWith("/") ? rawPath : `${rawPath}/`;
  if (normalized === "/") halt("INVALID_HANDOFF", "subfolder pitch target_path must not be root", "phases/per-pitch", { target_path: rawPath });
  if (normalized.split("/").filter(Boolean).some((segment) => segment === "." || segment === "..")) {
    halt("INVALID_HANDOFF", "subfolder pitch target_path must not contain dot segments", "phases/per-pitch", { target_path: rawPath });
  }
  return normalized;
};

const pitchLiveUrl = (domain: string, targetPath: string): string => `https://${domain}${targetPath}`;
const wranglerConfigPath = (deployDir: string): string => path.join(deployDir, "wrangler.jsonc");

// The single-site reply names this run's failing edge after the log path
// (deploy-edge-report criterion 3); a passing, skipped or never-run edge
// leaves the two-line body byte-exact.
const deployDoneBody = (deployLogPath: string, domain: string, edge: EdgeCheck | null): string => {
  const summary = edge === null ? null : edgeFailureSummary(edge);
  return `DONE\nLog: ${deployLogPath}\n${summary === null ? "" : `Edge: ${domain} ${summary}\n`}`;
};

const isWorkersDevHost = (host: string): boolean => host.toLowerCase().endsWith(".workers.dev");

const assertSatelliteHandoff = (handoff: SatelliteHandoff): SatelliteHandoff => {
  if (handoff.$schema !== "handoff-v1") halt("INVALID_HANDOFF", "expected handoff-v1", "phases/per-site");
  if (handoff.inputs.deploy_mode !== "satellite") halt("INVALID_HANDOFF", "expected deploy_mode satellite", "phases/per-site");
  if (!handoff.inputs.site_id || !handoff.inputs.site_root || !handoff.inputs.network_config_path || !handoff.inputs.ledger_path) {
    halt("INVALID_HANDOFF", "missing required inputs", "phases/per-site");
  }
  if (!handoff.outputs.log_path) halt("INVALID_HANDOFF", "missing outputs.log_path", "phases/per-site");
  return handoff;
};

const parseHandoff = async (handoffPath: string): Promise<SatelliteHandoff> =>
  assertSatelliteHandoff(await readJsonFile<SatelliteHandoff>(handoffPath));

const parsePitchHandoff = async (handoffPath: string): Promise<PitchHandoff> => {
  const handoff = await readJsonFile<PitchHandoff>(handoffPath);
  if (handoff.$schema !== "handoff-v1") halt("INVALID_HANDOFF", "expected handoff-v1", "phases/per-pitch");
  if (handoff.inputs.deploy_mode !== "pitch") halt("INVALID_HANDOFF", "expected deploy_mode pitch", "phases/per-pitch");
  if (
    !handoff.inputs.pitch_id ||
    !handoff.inputs.pitch_root ||
    !handoff.inputs.pitch_deploy_mode ||
    !handoff.inputs.target_project_name ||
    !handoff.inputs.hosting_account_label ||
    !handoff.inputs.cf_account_id_env ||
    !handoff.inputs.cf_api_token_env ||
    !handoff.inputs.target_host
  ) {
    halt("INVALID_HANDOFF", "missing required pitch inputs", "phases/per-pitch");
  }
  if (!handoff.outputs.log_path) halt("INVALID_HANDOFF", "missing outputs.log_path", "phases/per-pitch");
  return handoff;
};

const readConfig = async (configPath: string): Promise<NetworkConfig> => {
  const config = await readJsonFile<NetworkConfig>(configPath);
  if (!config.infrastructure.cf_hosting_pool || config.infrastructure.cf_hosting_pool.length === 0) {
    halt("EMPTY_HOSTING_POOL", "infrastructure.cf_hosting_pool must contain at least one account", "validation/preflight");
  }
  return config;
};

const resolveSatelliteHandoffPaths = (handoff: SatelliteHandoff): SatelliteHandoff => ({
  ...handoff,
  inputs: {
    ...handoff.inputs,
    site_root: resolveRepoPathField(handoff.inputs.site_root),
    ...(handoff.inputs.network_root === undefined ? {} : { network_root: resolveRepoPathField(handoff.inputs.network_root) }),
    network_config_path: resolveRepoPathField(handoff.inputs.network_config_path),
    ledger_path: resolveRepoPathField(handoff.inputs.ledger_path),
  },
  outputs: {
    ...handoff.outputs,
    log_path: resolveRepoPathField(handoff.outputs.log_path),
  },
});

const resolvePitchHandoffPaths = (handoff: PitchHandoff): PitchHandoff => ({
  ...handoff,
  inputs: {
    ...handoff.inputs,
    pitch_root: resolveRepoPathField(handoff.inputs.pitch_root),
    ...(handoff.inputs.pitch_ledger_path === undefined ? {} : { pitch_ledger_path: resolveRepoPathField(handoff.inputs.pitch_ledger_path) }),
  },
  outputs: {
    ...handoff.outputs,
    log_path: resolveRepoPathField(handoff.outputs.log_path),
  },
});

const prepareRun = async (handoffInput: string | SatelliteHandoff, networkMode: boolean): Promise<DeploymentRun> => {
  const handoff = resolveSatelliteHandoffPaths(typeof handoffInput === "string" ? await parseHandoff(handoffInput) : assertSatelliteHandoff(handoffInput));
  const config = await readConfig(handoff.inputs.network_config_path);
  const ledger = await readLedger(handoff.inputs.ledger_path);
  const site = findLedgerSite(ledger, handoff.inputs.site_id);
  const purchase = await readDomainPurchaseLog(handoff.inputs.site_root);
  const purchaseAccountId = purchase.cf_assigned_hosting_account_id;
  const poolEntry = config.infrastructure.cf_hosting_pool.find((entry) => entry.account_id === purchaseAccountId)
    ?? halt("POOL_ACCOUNT_DRIFT", `purchase log account ${purchaseAccountId} is absent from the hosting pool`, "validation/preflight", { purchase_account_id: purchaseAccountId });
  const account = resolveAccount(poolEntry);
  if (account.resolved_account_id !== purchaseAccountId) {
    halt("POOL_ACCOUNT_DRIFT", `resolved account ${account.resolved_account_id} differs from purchase log account ${purchaseAccountId}`, "validation/preflight", {
      purchase_account_id: purchaseAccountId,
      resolved_account_id: account.resolved_account_id,
    });
  }
  if (site.cf_account_id !== undefined && site.cf_account_id !== purchaseAccountId) {
    halt("POOL_ACCOUNT_DRIFT", `ledger account ${site.cf_account_id} differs from purchase log account ${purchaseAccountId}`, "validation/preflight", {
      purchase_account_id: purchaseAccountId,
      ledger_account_id: site.cf_account_id,
    });
  }
  const distPath = path.join(handoff.inputs.site_root, BUILD_DIST_PATH);
  const projectName = renderProjectName(config.infrastructure.cf_worker_name_template ?? config.infrastructure.cf_pages_project_name_template ?? "<network_id>-<site_id>", config.network_id, handoff.inputs.site_id);
  return {
    handoff,
    config,
    account,
    projectName,
    domain: purchase.domain,
    distPath,
    deployDir: path.join(handoff.inputs.site_root, DEPLOY_DIR_PATH),
    deployRunId: `deploy-${Date.now()}-${process.pid}`,
    startedAt: new Date().toISOString(),
    dryRun: handoff.inputs.dry_run === true,
    skipLiveness: handoff.inputs.skip_liveness_check === true,
    ledger,
    networkMode,
    priorState: null,
    pending: null,
    activatedVersionId: null,
    wrangler: createWranglerRunner(account, handoff.inputs.dry_run === true),
    wranglerVersion: await requiredWranglerVersion(),
    compatibilityDate: resolveWorkersCompatibilityDate(config),
    quotaCheck: emptyQuotaCheck(),
  };
};

const resolvePitchAccount = (handoff: PitchHandoff): ResolvedCloudflareAccount =>
  resolveAccount({
    cf_hosting_label: handoff.inputs.hosting_account_label,
    account_id: handoff.inputs.cf_account_id_env,
    account_id_env: handoff.inputs.cf_account_id_env,
    api_token_env: handoff.inputs.cf_api_token_env,
  });

const verifyPitchArtifact = async (pitchRoot: string, targetPath: string): Promise<void> => {
  const targetSegments = targetPath === "/" ? [] : targetPath.split("/").filter(Boolean);
  const indexHtml = await readRequiredText(path.join(pitchRoot, ...targetSegments, "index.html"), "pitch index.html");
  const lowerHtml = indexHtml.toLowerCase();
  if (!lowerHtml.includes('name="robots"') || !lowerHtml.includes("noindex") || !lowerHtml.includes("nofollow")) {
    halt("INVALID_HANDOFF", "pitch index.html must include noindex,nofollow robots metadata", "validation/pitch-preflight");
  }
  const headers = await readRequiredText(path.join(pitchRoot, "_headers"), "pitch _headers");
  if (!headers.toLowerCase().includes("x-robots-tag: noindex, nofollow")) {
    halt("INVALID_HANDOFF", "pitch _headers must include X-Robots-Tag: noindex, nofollow", "validation/pitch-preflight");
  }
};

const preparePitchRun = async (handoffPath: string): Promise<PitchDeploymentRun> => {
  const handoff = resolvePitchHandoffPaths(await parsePitchHandoff(handoffPath));
  if (
    isWorkersDevHost(handoff.inputs.target_host)
    && handoff.inputs.target_host.toLowerCase().split(".")[0] !== handoff.inputs.target_project_name.toLowerCase()
  ) {
    halt(
      "INVALID_HANDOFF",
      "workers.dev host first label must match target_project_name",
      "validation/pitch-preflight",
      { target_host: handoff.inputs.target_host, target_project_name: handoff.inputs.target_project_name },
    );
  }
  const targetPath = normalizePitchTargetPath(handoff);
  await verifyPitchArtifact(handoff.inputs.pitch_root, targetPath);
  const account = resolvePitchAccount(handoff);
  const config = pitchNetworkConfig(handoff.inputs.pitch_id);
  const compatibilityDate = handoff.inputs.cf_workers_compatibility_date ?? resolveWorkersCompatibilityDate(config);
  return {
    handoff,
    config,
    account,
    projectName: handoff.inputs.target_project_name,
    domain: handoff.inputs.target_host,
    targetPath,
    distPath: handoff.inputs.pitch_root,
    deployRunId: `pitch-deploy-${Date.now()}-${process.pid}`,
    startedAt: new Date().toISOString(),
    wrangler: createWranglerRunner(account, false),
    wranglerVersion: await requiredWranglerVersion(),
    compatibilityDate,
  };
};

const writeWorkersWranglerConfig = async (
  outputPath: string,
  input: { workerName: string; compatibilityDate: string; assetsDirectory: string; customDomains: string[]; isWorkersDev: boolean; htmlHandling?: "drop-trailing-slash" },
): Promise<void> => {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(renderWorkersStaticAssetsConfig({
    workerName: input.workerName,
    compatibilityDate: input.compatibilityDate,
    assetsDirectory: input.assetsDirectory,
    customDomains: input.isWorkersDev ? [] : input.customDomains,
    workersDev: input.isWorkersDev,
    htmlHandling: input.htmlHandling,
  }), null, 2)}\n`);
};

const wranglerRetry = (config: NetworkConfig): { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number } => ({
  retries: config.infrastructure.cf_api_max_retries ?? 5,
  initialBackoffSeconds: config.infrastructure.cf_api_initial_backoff_seconds ?? 2,
  maxBackoffSeconds: config.infrastructure.cf_api_max_backoff_seconds ?? 60,
});

const deployWorker = async (
  run: DeploymentRun | PitchDeploymentRun,
  configPath: string,
): Promise<string> =>
  run.wrangler.text(["deploy", "--config", configPath], "connectors/wrangler-deploy", "WRANGLER_DEPLOY_FAILED", wranglerRetry(run.config));

// Redeploy of a live Worker goes through the versions pipeline because
// wrangler 4.54.0 deploy carries no --tag: upload tags the attempt, deploy
// activates it, and reconciliation reads the tag back (design, "Redeploy").
const uploadWorkerVersion = async (run: DeploymentRun, configPath: string, attemptId: string): Promise<string> => {
  const stdout = await run.wrangler.text(
    ["versions", "upload", "--config", configPath, "--tag", attemptId, "--message", attemptId],
    "connectors/wrangler-deploy",
    "WRANGLER_DEPLOY_FAILED",
    wranglerRetry(run.config),
  );
  return stdout.match(/Worker Version ID: (\S+)/)?.[1]
    ?? halt("WRANGLER_DEPLOY_FAILED", "versions upload returned no Worker Version ID", "connectors/wrangler-deploy");
};

const activateWorkerVersion = async (run: DeploymentRun, versionId: string, attemptId: string): Promise<void> => {
  await run.wrangler.text(
    ["versions", "deploy", versionId + "@100%", "--name", run.projectName, "--yes", "--message", attemptId],
    "connectors/wrangler-deploy",
    "WRANGLER_DEPLOY_FAILED",
    wranglerRetry(run.config),
  );
};

const deployedVersionId = (stdout: string): string | null => stdout.match(/Current Version ID: (\S+)/)?.[1] ?? null;

const makePitchDeployLog = (run: PitchDeploymentRun, deploymentId: string | null, livenessCheck: DeployLog["liveness_check"]): PitchDeployLog => ({
  _schema_version: "1.1.0",
  _deploy_run_id: run.deployRunId,
  _deployer_skill_version: "1.0.0",
  _wrangler_version: run.wranglerVersion,
  pitch_id: run.handoff.inputs.pitch_id,
  pitch_deploy_mode: run.handoff.inputs.pitch_deploy_mode,
  cf_hosting_label: run.account.cf_hosting_label,
  cf_account_id: run.account.resolved_account_id,
  cf_account_id_env: run.account.account_id_env,
  cf_api_token_env: run.account.api_token_env,
  hosting_platform: "cloudflare_workers",
  cf_pages_project_name: null,
  cf_worker_name: run.projectName,
  _deployment_id: deploymentId,
  target_host: run.domain,
  target_path: run.targetPath,
  live_url: pitchLiveUrl(run.domain, run.targetPath),
  deploy_at_actual: new Date().toISOString(),
  liveness_check: livenessCheck,
  wrangler_invocations: run.wrangler.invocations,
  iso_timestamp: new Date().toISOString(),
});

const writeFailure = async (
  run: DeploymentRun,
  error: DeployHalt,
  invocations: WranglerInvocation[],
): Promise<void> => {
  const payload: DeployError = {
    _schema_version: "1.0.0",
    error_code: error.code,
    error_message: error.message,
    wrangler_invocations: invocations,
    _deploy_run_id: run.deployRunId,
    iso_timestamp: new Date().toISOString(),
    cf_hosting_label: run.account?.cf_hosting_label ?? null,
    cf_account_id: run.account?.resolved_account_id ?? null,
    phase: error.phase,
  };
  await writeJsonAtomic(path.join(run.handoff.inputs.site_root, DEPLOY_ERROR_PATH), payload, deployErrorSchema);
};

const writeEarlyFailure = async (handoffPath: string, error: DeployHalt): Promise<void> => {
  const handoff = await readJsonFile<Handoff>(handoffPath);
  if (handoff.inputs.deploy_mode !== "satellite" || !handoff.inputs.site_root) return;
  const siteRoot = resolveRepoPathField(handoff.inputs.site_root);
  const payload: DeployError = {
    _schema_version: "1.0.0",
    error_code: error.code,
    error_message: error.message,
    wrangler_invocations: [],
    _deploy_run_id: `deploy-${Date.now()}-${process.pid}`,
    iso_timestamp: new Date().toISOString(),
    cf_hosting_label: null,
    cf_account_id: null,
    phase: error.phase,
  };
  await writeJsonAtomic(path.join(siteRoot, DEPLOY_ERROR_PATH), payload, deployErrorSchema);
};

// A mutating wrangler call marks the point of no return for 09-deploy cleanup:
// a halt before any upload leaves the dir (and the ledger deploy_log path it
// names) in place; a halt after upload may still retire it like today.
const uploadAttempted = (run: DeploymentRun): boolean =>
  run.wrangler.invocations.some(
    (invocation) =>
      invocation.args[0] === "deploy" ||
      (invocation.args[0] === "versions" && invocation.args[1] === "upload"),
  );

const renameTerminalDeployDir = async (run: DeploymentRun): Promise<void> => {
  const stamp = new Date().toISOString().replace(/[:]/g, "-");
  for (let attempt = 0; ; attempt += 1) {
    const failedDir = attempt === 0 ? `${run.deployDir}.failed.${stamp}` : `${run.deployDir}.failed.${stamp}.${attempt}`;
    try {
      await rename(run.deployDir, failedDir);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") return;
      if ((code === "ENOTEMPTY" || code === "EEXIST") && attempt < 100) continue;
      throw error;
    }
  }
};

const finishLivenessFollowUp = async (run: DeploymentRun, prior: DeployLog): Promise<SiteDeployOutcome> => {
  const { livenessCheck, addresses } = await checkLiveness({ domain: run.domain, url: `https://${run.domain}/`, config: run.config, skipLiveness: run.skipLiveness, dryRun: run.dryRun });
  const urlSmoke = await checkUrlSmoke({ distPath: run.distPath, origin: `https://${run.domain}`, config: run.config, dryRun: run.dryRun, addresses });
  const edge = await checkEdge({ domain: run.domain, apexAddresses: addresses, config: run.config, skipLiveness: run.skipLiveness, dryRun: run.dryRun });
  const log = {
    ...prior,
    liveness_check: livenessCheck,
    url_smoke: urlSmoke,
    edge_check: edge,
    iso_timestamp: new Date().toISOString(),
    deploy_at_actual: new Date().toISOString(),
    wrangler_invocations: run.wrangler.invocations,
  };
  const deployLogPath = path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH);
  await writeJsonAtomic(deployLogPath, log, deployLogSchema);
  await rm(path.join(run.handoff.inputs.site_root, DEPLOY_ERROR_PATH), { force: true });
  await transitionToLive(run, log, deployLogPath);
  await updateDeployIndex(run, deployLogPath, log);
  await writeLogFacts(run.handoff.outputs.log_path, {
    skill: SKILL_NAME, outcome: "DONE", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
  }, deployDoneBody(deployLogPath, run.domain, edge), run.handoff.id);
  return { log, edge };
};

export const readDeployPending = async (siteRoot: string): Promise<DeployPending | null> => {
  const pendingPath = path.join(siteRoot, DEPLOY_PENDING_PATH);
  if (!existsSync(pendingPath)) return null;
  return readJsonFile<DeployPending>(pendingPath);
};

const writeDeployPending = async (run: DeploymentRun, pending: DeployPending): Promise<void> => {
  const pendingPath = path.join(run.handoff.inputs.site_root, DEPLOY_PENDING_PATH);
  await writeFile(`${pendingPath}.${process.pid}.tmp`, `${JSON.stringify(pending, null, 2)}\n`);
  await rename(`${pendingPath}.${process.pid}.tmp`, pendingPath);
  run.pending = pending;
};

// Hash-identical update (design, "Redeploy"): the approved dist equals the open
// cycle entry's baseline, so no wrangler call runs; the deploy publishes the
// snapshot and closes the entry. Returns the recorded deploy log, or null when
// the site is not in that state.
const maybeHashIdenticalUpdate = async (run: DeploymentRun): Promise<DeployLog | null> => {
  const ledger = run.ledger as unknown as NetworkLedger;
  if (ledgerBuildContract(run.ledger) !== "renderer") return null;
  const site = findLedgerSite(run.ledger, run.handoff.inputs.site_id);
  if (site.current_state !== "live") return null;
  const openEntry = openCycleSite(ledger, site.site_id);
  if (openEntry === null) return null;
  // A site owing a replacement deploy always takes the real path (design,
  // "Redeploy and reconciliation"): the marker survives until a completed
  // deploy entry follows it.
  if (siteOwesDeploy(ledger, site.site_id)) return null;
  const distHash = await treeHash(run.distPath, []);
  const baseline = cycleBaseline(openEntry.site);
  if (baseline === null || baseline.dist_tree_hash !== distHash) return null;
  const buildRecordHash = await buildRecordFileHash(run.handoff.inputs.site_root);
  const priorLog = await readJsonFile<DeployLog>(path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH)).catch(() => null);
  // The hash-identical shortcut is still a success path: the smoke verifies
  // the live serving surface before the cycle closes (brief criterion 5).
  await checkUrlSmoke({ distPath: run.distPath, origin: `https://${run.domain}`, config: run.config, dryRun: run.dryRun });
  const snapshot = await currentSnapshot(run.config.network_id, site.site_id);
  if (snapshot === null || snapshot.meta.revision !== buildRecordHash) {
    await publishSnapshot(run.config.network_id, site.site_id, run.handoff.inputs.site_root, {
      revision: buildRecordHash,
      dist_tree_hash: distHash,
      version_id: priorLog?._deployment_id ?? null,
      deployed_at: new Date().toISOString(),
    });
  }
  await updateLedgerAtomic(run.handoff.inputs.ledger_path, (current) =>
    closeCycleSite(current as unknown as NetworkLedger, openEntry.cycle_id, site.site_id, "deployed") as unknown as typeof current);
  if (priorLog !== null) return priorLog;
  return halt("INVALID_DEPLOY_LOG", "hash-identical update has no deploy log to report", "phases/per-network", { site_id: site.site_id });
};

// Finishing steps after an attempt activated, keyed by attempt_id and shared
// by the normal path and reconciliation (design, "Redeploy and
// reconciliation"). Each step checks before it writes so a crash rerun never
// repeats a completed step: log, live transition, snapshot, cycle close, then
// the pending file goes last.
const finishActivatedDeploy = async (run: DeploymentRun, pending: DeployPending, versionId: string | null): Promise<SiteDeployOutcome> => {
  const deployLogPath = path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH);
  const deployErrorPath = path.join(run.handoff.inputs.site_root, DEPLOY_ERROR_PATH);
  const priorLog = await readJsonFile<DeployLog>(deployLogPath).catch(() => null);
  // A log written under skip_liveness_check does not count as recorded (plan
  // D7, review B-F3): the rerun performs liveness, or re-halts LIVENESS_SKIPPED
  // when the flag is still passed.
  const recorded = priorLog !== null
    && priorLog.liveness_check.skipped !== true
    && priorLog._deployment_id === versionId
    && priorLog.url_smoke?.skipped === false
    && priorLog.url_smoke.urls_checked > 0
    && (pending.attempted_build_record_hash === "" || priorLog._deployed_build_record_hash === pending.attempted_build_record_hash);
  let log = priorLog;
  let edge: EdgeCheck | null = null;
  if (!recorded) {
    const { livenessCheck, addresses } = await checkLiveness({ domain: run.domain, url: `https://${run.domain}/`, config: run.config, skipLiveness: run.skipLiveness, dryRun: run.dryRun });
    const urlSmoke: DeployLog["url_smoke"] = run.skipLiveness
      ? { skipped: true, reason: "operator requested liveness follow-up" }
      : await checkUrlSmoke({ distPath: run.distPath, origin: `https://${run.domain}`, config: run.config, dryRun: run.dryRun, addresses });
    edge = await checkEdge({ domain: run.domain, apexAddresses: addresses, config: run.config, skipLiveness: run.skipLiveness, dryRun: run.dryRun });
    log = {
      ...makeDeployLog(run, versionId, pending.attempted_dist_tree_hash, livenessCheck, urlSmoke, edge),
      _deployed_build_record_hash: pending.attempted_build_record_hash === "" ? null : pending.attempted_build_record_hash,
    };
    await writeJsonAtomic(deployLogPath, log, deployLogSchema);
    if (run.skipLiveness) halt("LIVENESS_SKIPPED", "operator requested liveness follow-up", "validation/liveness", { deploy_log_path: deployLogPath });
    if (run.networkMode) await rm(deployErrorPath, { force: true });
  }
  const settledLog = log ?? halt("INVALID_DEPLOY_LOG", "deploy log vanished during finish", "phases/per-network", { site_id: run.handoff.inputs.site_id });
  if (!run.dryRun) {
    const ledger = await readLedger(run.handoff.inputs.ledger_path);
    const siteState = findLedgerSite(ledger, run.handoff.inputs.site_id).current_state;
    if (siteState === "deploying") await transitionToLive(run, settledLog, deployLogPath);
    if (run.networkMode && pending.attempted_build_record_hash !== "") {
      const snapshot = await currentSnapshot(run.config.network_id, run.handoff.inputs.site_id);
      if (snapshot === null || snapshot.meta.revision !== pending.attempted_build_record_hash) {
        await publishSnapshot(run.config.network_id, run.handoff.inputs.site_id, run.handoff.inputs.site_root, {
          revision: pending.attempted_build_record_hash,
          dist_tree_hash: pending.attempted_dist_tree_hash,
          version_id: versionId,
          deployed_at: new Date().toISOString(),
        });
      }
      const openEntry = openCycleSite(ledger as unknown as NetworkLedger, run.handoff.inputs.site_id);
      if (openEntry !== null) {
        await updateLedgerAtomic(run.handoff.inputs.ledger_path, (current) =>
          closeCycleSite(current as unknown as NetworkLedger, openEntry.cycle_id, run.handoff.inputs.site_id, "deployed") as unknown as typeof current);
      }
    }
    await updateDeployIndex(run, deployLogPath, settledLog);
    if (run.pending !== null) {
      await rm(path.join(run.handoff.inputs.site_root, DEPLOY_PENDING_PATH), { force: true });
      run.pending = null;
    }
  }
  await writeLogFacts(run.handoff.outputs.log_path, {
    skill: SKILL_NAME, outcome: "DONE", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
  }, deployDoneBody(deployLogPath, run.domain, edge), run.handoff.id);
  return { log: settledLog, edge };
};

// One satellite site deploy, shared by run-per-site.ts (networkMode off) and
// scripts/run-network.ts (networkMode on). Network mode adds the pending
// record, the versions-pipeline redeploy path for live sites, and the
// snapshot/cycle finishing steps; per-site behavior is unchanged.
export const runSingleSiteDeploy = async (
  handoffInput: string | SatelliteHandoff,
  options: { network?: boolean } = {},
): Promise<SiteDeployOutcome> => {
  const networkMode = options.network === true;
  let run: DeploymentRun | null = null;
  try {
    run = await prepareRun(handoffInput, networkMode);
    await mkdir(run.deployDir, { recursive: true });
    const followUpLog = await existingSkippedDeployLog(run);
    if (followUpLog) return await finishLivenessFollowUp(run, followUpLog);
    if (networkMode && !run.dryRun) {
      const identical = await maybeHashIdenticalUpdate(run);
      if (identical !== null) {
        await writeLogFacts(run.handoff.outputs.log_path, {
          skill: SKILL_NAME, outcome: "DONE", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
        }, `DONE\nLog: ${path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH)}\n`, run.handoff.id);
        return { log: identical, edge: null };
      }
    }
    const preflight = await runPreflight(run, run.wranglerVersion);
    run.quotaCheck = preflight.quotaCheck;
    const siteId = run.handoff.inputs.site_id;
    run.priorState = run.ledger.sites.find((site) => site.site_id === siteId)?.current_state === "live" ? "live" : "domain_ready";
    const attemptId = crypto.randomUUID();
    if (networkMode && !run.dryRun) {
      await writeDeployPending(run, {
        attempt_id: attemptId,
        prior_state: run.priorState,
        // The Worker is the predecessor source: a live redeploy's prior
        // version is the active deployment, not a possibly stale deploy log.
        previous_version_id: run.priorState === "live"
          ? (await readActiveDeployment(run, run.projectName))?.version_id ?? null
          : null,
        attempted_dist_tree_hash: preflight.distHash,
        attempted_build_record_hash: preflight.buildRecordHash ?? "",
        worker_name: run.projectName,
        started_at: run.startedAt,
        uploaded_version_id: null,
      });
    }
    await transitionToDeploying(run);
    const configPath = wranglerConfigPath(run.deployDir);
    await writeWorkersWranglerConfig(configPath, {
      workerName: run.projectName,
      compatibilityDate: run.compatibilityDate,
      assetsDirectory: run.distPath,
      customDomains: [run.domain],
      isWorkersDev: false,
      htmlHandling: "drop-trailing-slash",
    });
    if (networkMode && run.priorState === "live") {
      const uploadedId = await uploadWorkerVersion(run, configPath, attemptId);
      await writeDeployPending(run, { ...run.pending as DeployPending, uploaded_version_id: uploadedId });
      await activateWorkerVersion(run, uploadedId, attemptId);
      run.activatedVersionId = uploadedId;
      return await finishActivatedDeploy(run, run.pending as DeployPending, uploadedId);
    }
    const deployStdout = await deployWorker(run, configPath);
    run.activatedVersionId = deployedVersionId(deployStdout);
    if (networkMode && !run.dryRun && run.activatedVersionId !== null) {
      await writeDeployPending(run, { ...run.pending as DeployPending, uploaded_version_id: run.activatedVersionId });
    }
    if (networkMode && run.pending !== null) {
      return await finishActivatedDeploy(run, run.pending, run.activatedVersionId ?? run.pending.uploaded_version_id);
    }
    const { livenessCheck, addresses } = await checkLiveness({ domain: run.domain, url: `https://${run.domain}/`, config: run.config, skipLiveness: run.skipLiveness, dryRun: run.dryRun });
    const urlSmoke: DeployLog["url_smoke"] = run.skipLiveness
      ? { skipped: true, reason: "operator requested liveness follow-up" }
      : await checkUrlSmoke({ distPath: run.distPath, origin: `https://${run.domain}`, config: run.config, dryRun: run.dryRun, addresses });
    const edge = await checkEdge({ domain: run.domain, apexAddresses: addresses, config: run.config, skipLiveness: run.skipLiveness, dryRun: run.dryRun });
    const log = makeDeployLog(run, run.activatedVersionId, preflight.distHash, livenessCheck, urlSmoke, edge);
    const deployLogPath = path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH);
    await writeJsonAtomic(deployLogPath, log, deployLogSchema);
    if (run.skipLiveness) halt("LIVENESS_SKIPPED", "operator requested liveness follow-up", "validation/liveness", { deploy_log_path: deployLogPath });
    await transitionToLive(run, log, deployLogPath);
    if (!run.dryRun) await updateDeployIndex(run, deployLogPath, log);
    await writeLogFacts(run.handoff.outputs.log_path, {
      skill: SKILL_NAME, outcome: "DONE", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
    }, deployDoneBody(deployLogPath, run.domain, edge), run.handoff.id);
    return { log, edge };
  } catch (error) {
    if (error instanceof DeployHalt) {
      if (run) {
        await writeFailure(run, error, run.wrangler.invocations);
        await recordDeployFailure(run, error);
      } else if (typeof handoffInput === "string") {
        await writeEarlyFailure(handoffInput, error);
      }
      if (error.code !== "LIVENESS_SKIPPED" && run && run.pending === null && uploadAttempted(run)) await renameTerminalDeployDir(run);
    }
    throw error;
  }
};

export const runPerSiteDeploy = async (handoffPath: string): Promise<DeployLog> => (await runSingleSiteDeploy(handoffPath)).log;

type ActiveDeployment = { version_id: string; percentage: number } | null;

const readActiveDeployment = async (run: DeploymentRun, workerName: string): Promise<ActiveDeployment> => {
  try {
    const status = await run.wrangler.json<{ versions?: { version_id?: string; percentage?: number }[] }>(
      ["deployments", "status", "--name", workerName, "--json"], "phases/per-network");
    const version = status.versions?.[0];
    if (version === undefined || typeof version.version_id !== "string") return null;
    return { version_id: version.version_id, percentage: version.percentage ?? 100 };
  } catch (error) {
    // Wrangler exits non-zero when a Worker has no deployments (or does not
    // exist: API code 10007); that absence is data, not a crash.
    if (
      error instanceof DeployHalt &&
      (error.message.includes("no deployments") || error.message.includes("[code: 10007]"))
    ) {
      return null;
    }
    throw error;
  }
};

const readVersionTag = async (run: DeploymentRun, workerName: string, versionId: string): Promise<string | null> => {
  const view = await run.wrangler.json<{ annotations?: Record<string, string | null> }>(
    ["versions", "view", versionId, "--name", workerName, "--json"], "phases/per-network");
  return view.annotations?.["workers/tag"] ?? null;
};

// The attempt is superseded or never activated: reset the site to its
// recorded prior state and clear the pending record so the normal loop
// deploys it fresh. A superseded activation (debt) names the attempt in the
// failed entry's error, marking the site as owing a replacement deploy
// (siteOwesDeploy); an attempt that never activated keeps the plain
// reconciliation record — the Worker still serves the last completed deploy.
const resetPendingAttempt = async (run: DeploymentRun, pending: DeployPending, debt: boolean): Promise<void> => {
  const now = new Date().toISOString();
  await updateLedgerAtomic(run.handoff.inputs.ledger_path, (ledger) => {
    const site = findLedgerSite(ledger, run.handoff.inputs.site_id);
    const next = site.current_state === pending.prior_state
      ? ledger
      : transitionSite(ledger, run.handoff.inputs.site_id, pending.prior_state, now);
    return appendPhaseLog(next, {
      phase: "09-deploy",
      site_id: run.handoff.inputs.site_id,
      started_at: pending.started_at,
      completed_at: now,
      status: "failed",
      deliverables: [],
      error: debt ? deployResetError(pending.attempt_id) : "DEPLOY_PENDING_RECONCILIATION",
    }, now);
  });
  await rm(path.join(run.handoff.inputs.site_root, DEPLOY_PENDING_PATH), { force: true });
};

// Reconcile one deploy_pending.json holder against the real Worker state
// (design, "Redeploy and reconciliation"). The tag is the redeploy identity; a
// first publication is identified by its recorded version id, and one that
// recorded none resets and deploys again rather than adopting the active
// version.
export const reconcilePendingSite = async (
  handoffInput: string | SatelliteHandoff,
  pending: DeployPending,
): Promise<{ result: "finished" | "reset" | "cleaned"; edge: EdgeCheck | null }> => {
  const run = await prepareRun(handoffInput, true);
  run.pending = pending;
  const siteId = run.handoff.inputs.site_id;
  const recordReconcileHalt = async (error: DeployHalt): Promise<void> => {
    const now = new Date().toISOString();
    await writeFailure(run, error, run.wrangler.invocations);
    // Plan D7 convention, shared with recordDeployFailure: post-pending halts
    // record DEPLOY_PENDING_RECONCILIATION in the ledger; the specific code
    // stays in deploy_error.json (writeFailure above).
    await updateLedgerAtomic(run.handoff.inputs.ledger_path, (ledger) =>
      appendPhaseLog(ledger, {
        phase: "09-deploy",
        site_id: siteId,
        started_at: pending.started_at,
        completed_at: now,
        status: "failed",
        deliverables: [],
        error: "DEPLOY_PENDING_RECONCILIATION",
      }, now));
  };
  try {
    const active = await readActiveDeployment(run, pending.worker_name);
    const activated = async (): Promise<{ result: "finished" | "reset" | "cleaned"; edge: EdgeCheck | null }> => {
      const activeVersionId = (active as { version_id: string }).version_id;
      const distNow = await treeHash(run.distPath, []);
      const recordNow = pending.attempted_build_record_hash === ""
        ? ""
        : await buildRecordFileHash(run.handoff.inputs.site_root);
      if (distNow !== pending.attempted_dist_tree_hash || recordNow !== pending.attempted_build_record_hash) {
        // Changed inputs: the attempt is superseded. The one cleanup
        // exception is a live site with no open cycle whose deploy log
        // already names this attempt's active version — the finish already
        // recorded the activation, so the holder is only stale bookkeeping
        // (design, R3 and "Missing snapshot after cleanup": no snapshot
        // prerequisite — a missing snapshot is validated on the next run).
        const deployLogPath = path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH);
        const priorLog = await readJsonFile<DeployLog>(deployLogPath).catch(() => null);
        const ledger = await readLedger(run.handoff.inputs.ledger_path);
        if (
          priorLog?._deployment_id === activeVersionId
          && findLedgerSite(ledger, siteId).current_state === "live"
          && openCycleSite(ledger as unknown as NetworkLedger, siteId) === null
        ) {
          await rm(path.join(run.handoff.inputs.site_root, DEPLOY_PENDING_PATH), { force: true });
          run.pending = null;
          return { result: "cleaned", edge: null };
        }
        await resetPendingAttempt(run, pending, true);
        return { result: "reset", edge: null };
      }
      const finish = await finishActivatedDeploy(run, pending, activeVersionId);
      return { result: "finished", edge: finish.edge };
    };
    if (active === null) {
      await resetPendingAttempt(run, pending, false);
      return { result: "reset", edge: null };
    }
    if (pending.previous_version_id !== null) {
      const tag = active.percentage === 100 ? await readVersionTag(run, pending.worker_name, active.version_id) : null;
      if (tag === pending.attempt_id) return await activated();
      if (active.version_id === pending.previous_version_id) {
        await resetPendingAttempt(run, pending, false);
        return { result: "reset", edge: null };
      }
      halt("DEPLOY_RECONCILE_UNRELATED_VERSION", "active version is neither the pending attempt nor its predecessor", "phases/per-network", {
        site_id: siteId,
        worker_name: pending.worker_name,
        active_version_id: active.version_id,
        expected_attempt: pending.attempt_id,
        previous_version_id: pending.previous_version_id,
      });
    }
    if (pending.uploaded_version_id !== null) {
      if (active.version_id === pending.uploaded_version_id) return await activated();
      halt("DEPLOY_RECONCILE_UNRESOLVED", "first publication recorded a version id but a different version is active", "phases/per-network", {
        site_id: siteId,
        worker_name: pending.worker_name,
        active_version_id: active.version_id,
        recorded_version_id: pending.uploaded_version_id,
      });
    }
    await resetPendingAttempt(run, pending, false);
    return { result: "reset", edge: null };
  } catch (error) {
    if (error instanceof DeployHalt) await recordReconcileHalt(error);
    throw error;
  }
};

export const runPerPitchDeploy = async (handoffPath: string): Promise<PitchDeployLog> => {
  const run = await preparePitchRun(handoffPath);
  const deployDir = path.join(run.handoff.inputs.pitch_root, "deploy");
  const configPath = wranglerConfigPath(deployDir);
  await writeWorkersWranglerConfig(configPath, {
    workerName: run.projectName,
    compatibilityDate: run.compatibilityDate,
    assetsDirectory: run.distPath,
    customDomains: [run.domain],
    isWorkersDev: isWorkersDevHost(run.domain),
  });
  await deployWorker(run, configPath);
  const { livenessCheck } = await checkLiveness({ domain: run.domain, url: pitchLiveUrl(run.domain, run.targetPath), config: run.config });
  const log = makePitchDeployLog(run, null, livenessCheck);
  const deployLogPath = path.join(run.handoff.inputs.pitch_root, "deploy", "pitch-deploy-log.json");
  await mkdir(path.dirname(deployLogPath), { recursive: true });
  await writeFile(deployLogPath, `${JSON.stringify(log, null, 2)}\n`);
  await writeLogFacts(run.handoff.outputs.log_path, {
    skill: SKILL_NAME, outcome: "DONE", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
  }, `DONE\nLog: ${deployLogPath}\n`, run.handoff.id);
  return log;
};
