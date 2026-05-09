import { mkdir, readFile, rename, rm, writeFile } from "fs/promises";
import path from "path";
import deployErrorSchema from "../data/deploy-error.schema.json";
import deployLogSchema from "../data/deploy-log.schema.json";
import { readJsonFile, writeJsonAtomic } from "./libraries/atomic-write";
import { DeploymentRun, DeployError, DeployLog, Handoff, NetworkConfig, WranglerInvocation } from "./libraries/contracts";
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

const parseHandoff = async (handoffPath: string): Promise<Handoff> => {
  const handoff = await readJsonFile<Handoff>(handoffPath);
  if (handoff.$schema !== "handoff-v1") halt("INVALID_HANDOFF", "expected handoff-v1", "phases/per-site");
  if (!handoff.inputs.site_id || !handoff.inputs.site_root || !handoff.inputs.network_config_path || !handoff.inputs.ledger_path) {
    halt("INVALID_HANDOFF", "missing required inputs", "phases/per-site");
  }
  if (!handoff.outputs.log_path) halt("INVALID_HANDOFF", "missing outputs.log_path", "phases/per-site");
  return handoff;
};

const readConfig = async (configPath: string): Promise<NetworkConfig> => {
  const config = await readJsonFile<NetworkConfig>(configPath);
  if (!config.infrastructure.cf_hosting_pool || config.infrastructure.cf_hosting_pool.length === 0) {
    halt("EMPTY_HOSTING_POOL", "infrastructure.cf_hosting_pool must contain at least one account", "validation/preflight");
  }
  return config;
};

const prepareRun = async (handoffPath: string): Promise<DeploymentRun> => {
  const handoff = await parseHandoff(handoffPath);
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
  if (!handoff.inputs?.site_root) return;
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
  await writeJsonAtomic(path.join(handoff.inputs.site_root, DEPLOY_ERROR_PATH), payload, deployErrorSchema);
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
