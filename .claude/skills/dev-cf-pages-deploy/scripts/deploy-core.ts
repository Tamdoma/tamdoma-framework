import { mkdir, readFile, rename, rm, writeFile } from "fs/promises";
import path from "path";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import deployErrorSchema from "../data/deploy-error.schema.json";
import deployLogSchema from "../data/deploy-log.schema.json";
import { readJsonFile, writeJsonAtomic } from "./libraries/atomic-write";
import { DeploymentRun, DeployError, DeployLog, Handoff, NetworkConfig, PitchDeployLog, PitchDeploymentRun, PitchHandoff, ResolvedCloudflareAccount, SatelliteHandoff, WranglerInvocation } from "./libraries/contracts";
import { createCfRestClient } from "./libraries/cf-rest";
import { resolveAccount } from "./libraries/env-resolver";
import { DeployHalt, halt } from "./libraries/halt-codes";
import { readLedger } from "./libraries/ledger";
import { BUILD_DIST_PATH, DEPLOY_DIR_PATH, DEPLOY_ERROR_PATH, DEPLOY_LOG_PATH } from "./libraries/paths";
import { renderProjectName } from "./libraries/project-name";
import { createWranglerRunner } from "./libraries/wrangler-runner";
import { pollDomainActive } from "../subroutines/connectors/cf-custom-domain";
import { deployPages, verifyProductionDeployment } from "../subroutines/connectors/wrangler-deploy";
import { ensureProject } from "../subroutines/connectors/wrangler-project";
import { pickHostingAccount } from "../subroutines/prep/pick-hosting-account";
import { checkLiveness } from "../subroutines/validation/liveness";
import { existingSkippedDeployLog, readDomainPurchaseLog, runPreflight } from "../subroutines/validation/preflight";
import { makeDeployLog, recordDeployFailure, transitionToDeploying, transitionToLive, updateDeployIndex } from "../subroutines/validation/post-deploy";

export { updateDeployIndex } from "../subroutines/validation/post-deploy";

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

const parseHandoff = async (handoffPath: string): Promise<SatelliteHandoff> => {
  const handoff = await readJsonFile<Handoff>(handoffPath);
  if (handoff.$schema !== "handoff-v1") halt("INVALID_HANDOFF", "expected handoff-v1", "phases/per-site");
  if (handoff.inputs.deploy_mode !== "satellite") halt("INVALID_HANDOFF", "expected deploy_mode satellite", "phases/per-site");
  if (!handoff.inputs.site_id || !handoff.inputs.site_root || !handoff.inputs.network_config_path || !handoff.inputs.ledger_path) {
    halt("INVALID_HANDOFF", "missing required inputs", "phases/per-site");
  }
  if (!handoff.outputs.log_path) halt("INVALID_HANDOFF", "missing outputs.log_path", "phases/per-site");
  return handoff;
};

const parsePitchHandoff = async (handoffPath: string): Promise<PitchHandoff> => {
  const handoff = await readJsonFile<Handoff>(handoffPath);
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

const prepareRun = async (handoffPath: string): Promise<DeploymentRun> => {
  const handoff = resolveSatelliteHandoffPaths(await parseHandoff(handoffPath));
  const config = await readConfig(handoff.inputs.network_config_path);
  const ledger = await readLedger(handoff.inputs.ledger_path);
  const picked = pickHostingAccount(config, ledger, handoff.inputs.site_id);
  const account = resolveAccount(picked);
  const distPath = path.join(handoff.inputs.site_root, BUILD_DIST_PATH);
  const projectName = renderProjectName(config.infrastructure.cf_pages_project_name_template ?? "<network_id>-<site_id>", config.network_id, handoff.inputs.site_id);
  const purchase = await readDomainPurchaseLog(handoff.inputs.site_root);
  if (purchase.cf_assigned_hosting_account_id !== account.resolved_account_id) {
    halt("DOMAIN_NOT_READY", "domain purchase log account differs from deploy account", "validation/preflight", {
      domain_account_id: purchase.cf_assigned_hosting_account_id,
      deploy_account_id: account.resolved_account_id,
    });
  }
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
    wrangler: createWranglerRunner(account, handoff.inputs.dry_run === true),
    wranglerVersion: await requiredWranglerVersion(),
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
  const targetPath = normalizePitchTargetPath(handoff);
  await verifyPitchArtifact(handoff.inputs.pitch_root, targetPath);
  const account = resolvePitchAccount(handoff);
  const config = pitchNetworkConfig(handoff.inputs.pitch_id);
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
  };
};

type ProjectRecord = {
  name?: string;
};

type DeploymentRecord = {
  id?: string;
};

const ensurePitchProject = async (run: PitchDeploymentRun): Promise<void> => {
  const projects = await run.wrangler.json<ProjectRecord[] | { result?: ProjectRecord[] }>(["pages", "project", "list", "--json"], "connectors/wrangler-project");
  const projectList = Array.isArray(projects) ? projects : projects.result ?? [];
  if (projectList.some((project) => project.name === run.projectName)) return;
  await run.wrangler.text(["pages", "project", "create", run.projectName, "--production-branch", "main"], "connectors/wrangler-project", "PROJECT_CREATE_FAILED");
};

const deployPitchPages = async (run: PitchDeploymentRun): Promise<string> => {
  const output = await run.wrangler.text([
    "pages",
    "deploy",
    run.distPath,
    "--project-name",
    run.projectName,
    "--branch",
    "main",
    "--commit-dirty=true",
  ], "connectors/wrangler-deploy", "WRANGLER_DEPLOY_FAILED", {
    retries: run.config.infrastructure.cf_api_max_retries ?? 5,
    initialBackoffSeconds: run.config.infrastructure.cf_api_initial_backoff_seconds ?? 2,
    maxBackoffSeconds: run.config.infrastructure.cf_api_max_backoff_seconds ?? 60,
  });
  const match = output.match(/deployment(?:\s+id)?:\s*([a-zA-Z0-9_-]+)/i);
  return match?.[1] ?? halt("DEPLOYMENT_PROMOTION_FAILED", "wrangler deploy output did not include a deployment id", "connectors/wrangler-deploy");
};

const verifyPitchProductionDeployment = async (run: PitchDeploymentRun, deploymentId: string): Promise<void> => {
  const deployments = await run.wrangler.json<DeploymentRecord[] | { result?: DeploymentRecord[] }>([
    "pages",
    "deployment",
    "list",
    "--project-name",
    run.projectName,
    "--environment=production",
    "--json",
  ], "connectors/wrangler-deploy", "DEPLOYMENT_PROMOTION_FAILED");
  const records = Array.isArray(deployments) ? deployments : deployments.result ?? [];
  if (!records.some((deployment) => deployment.id === deploymentId)) {
    halt("DEPLOYMENT_PROMOTION_FAILED", "fresh deployment id was not found in production deployment list", "connectors/wrangler-deploy", { deployment_id: deploymentId });
  }
};

const pollPitchDomainActive = async (run: PitchDeploymentRun): Promise<void> => {
  const client = createCfRestClient(run.account, run.config, false);
  await client.attachDomain(run.projectName, run.domain);
  const deadline = Date.now() + (run.config.infrastructure.liveness_check_timeout_seconds ?? 30) * 5 * 1000;
  do {
    const status = await client.domainStatus(run.projectName, run.domain);
    if (status === "active") return;
    await Bun.sleep(15000);
  } while (Date.now() < deadline);
  halt("CF_CUSTOM_DOMAIN_FAILED", "custom domain did not become active", "connectors/cf-custom-domain", { domain: run.domain });
};

const titleFromHtml = (html: string): string | null => {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1]?.trim() || null;
};

const checkPitchLiveness = async (run: PitchDeploymentRun): Promise<DeployLog["liveness_check"]> => {
  const url = pitchLiveUrl(run.domain, run.targetPath);
  const attempts = 5;
  const timeoutSeconds = run.config.infrastructure.liveness_check_timeout_seconds ?? 30;
  const backoffSeconds = run.config.infrastructure.liveness_check_backoff_seconds ?? 30;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const started = performance.now();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutSeconds * 1000) });
      const duration = Math.max(0, (performance.now() - started) / 1000);
      const contentType = response.headers.get("content-type") ?? "";
      if (response.status !== 200) halt("LIVENESS_HTTP_ERROR", `expected HTTP 200 from ${url}, got ${response.status}`, "validation/liveness", { status_code: response.status });
      if (!contentType.toLowerCase().includes("text/html")) halt("LIVENESS_HTTP_ERROR", `expected text/html from ${url}`, "validation/liveness", { status_code: response.status });
      const title = titleFromHtml(await response.text());
      if (title === null) halt("LIVENESS_HTTP_ERROR", `missing non-empty title from ${url}`, "validation/liveness", { status_code: response.status });
      return { skipped: false, attempts: attempt, status_code: response.status, url, title, duration_seconds: duration };
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("LIVENESS_HTTP_ERROR")) throw error;
      if (attempt < attempts) await Bun.sleep(backoffSeconds * 1000);
    }
  }
  halt("LIVENESS_CHECK_FAILED", `failed to fetch ${url}`, "validation/liveness", { url });
  throw new Error("unreachable");
};

const makePitchDeployLog = (run: PitchDeploymentRun, deploymentId: string, livenessCheck: DeployLog["liveness_check"]): PitchDeployLog => ({
  _schema_version: "1.0.0",
  _deploy_run_id: run.deployRunId,
  _deployer_skill_version: "1.0.0",
  _wrangler_version: run.wranglerVersion,
  pitch_id: run.handoff.inputs.pitch_id,
  pitch_deploy_mode: run.handoff.inputs.pitch_deploy_mode,
  cf_hosting_label: run.account.cf_hosting_label,
  cf_account_id: run.account.resolved_account_id,
  cf_account_id_env: run.account.account_id_env,
  cf_api_token_env: run.account.api_token_env,
  cf_pages_project_name: run.projectName,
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

const renameTerminalDeployDir = async (run: DeploymentRun): Promise<void> => {
  const failedDir = `${run.deployDir}.failed.${new Date().toISOString().replace(/[:]/g, "-")}`;
  await rename(run.deployDir, failedDir).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
};

const finishLivenessFollowUp = async (run: DeploymentRun, prior: DeployLog): Promise<DeployLog> => {
  const livenessCheck = await checkLiveness(run);
  const log = {
    ...prior,
    liveness_check: livenessCheck,
    iso_timestamp: new Date().toISOString(),
    deploy_at_actual: new Date().toISOString(),
    wrangler_invocations: run.wrangler.invocations,
  };
  const deployLogPath = path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH);
  await writeJsonAtomic(deployLogPath, log, deployLogSchema);
  await rm(path.join(run.handoff.inputs.site_root, DEPLOY_ERROR_PATH), { force: true });
  await transitionToLive(run, log, deployLogPath);
  await updateDeployIndex(run, deployLogPath, log);
  await writeFile(run.handoff.outputs.log_path, `DONE\nLog: ${deployLogPath}\n`);
  return log;
};

export const runPerSiteDeploy = async (handoffPath: string): Promise<DeployLog> => {
  let run: DeploymentRun | null = null;
  try {
    run = await prepareRun(handoffPath);
    await mkdir(run.deployDir, { recursive: true });
    const followUpLog = await existingSkippedDeployLog(run);
    if (followUpLog) return await finishLivenessFollowUp(run, followUpLog);
    const preflight = await runPreflight(run, run.wranglerVersion);
    run.quotaCheck = preflight.quotaCheck;
    await transitionToDeploying(run);
    await ensureProject(run);
    const deploymentId = await deployPages(run);
    await verifyProductionDeployment(run, deploymentId);
    await pollDomainActive(run);
    const livenessCheck = await checkLiveness(run);
    const log = makeDeployLog(run, deploymentId, preflight.distHash, livenessCheck);
    const deployLogPath = path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH);
    await writeJsonAtomic(deployLogPath, log, deployLogSchema);
    if (run.skipLiveness) halt("LIVENESS_SKIPPED", "operator requested liveness follow-up", "validation/liveness", { deploy_log_path: deployLogPath });
    await transitionToLive(run, log, deployLogPath);
    if (!run.dryRun) await updateDeployIndex(run, deployLogPath, log);
    await writeFile(run.handoff.outputs.log_path, `DONE\nLog: ${deployLogPath}\n`);
    return log;
  } catch (error) {
    if (error instanceof DeployHalt) {
      if (run) {
        await writeFailure(run, error, run.wrangler.invocations);
        await recordDeployFailure(run, error);
      } else {
        await writeEarlyFailure(handoffPath, error);
      }
      if (error.code !== "LIVENESS_SKIPPED" && run) await renameTerminalDeployDir(run);
    }
    throw error;
  }
};

export const runPerPitchDeploy = async (handoffPath: string): Promise<PitchDeployLog> => {
  const run = await preparePitchRun(handoffPath);
  await ensurePitchProject(run);
  const deploymentId = await deployPitchPages(run);
  await verifyPitchProductionDeployment(run, deploymentId);
  await pollPitchDomainActive(run);
  const livenessCheck = await checkPitchLiveness(run);
  const log = makePitchDeployLog(run, deploymentId, livenessCheck);
  const deployLogPath = path.join(run.handoff.inputs.pitch_root, "deploy", "pitch-deploy-log.json");
  await mkdir(path.dirname(deployLogPath), { recursive: true });
  await writeFile(deployLogPath, `${JSON.stringify(log, null, 2)}\n`);
  await mkdir(path.dirname(run.handoff.outputs.log_path), { recursive: true });
  await writeFile(run.handoff.outputs.log_path, `DONE\nLog: ${deployLogPath}\n`);
  return log;
};
