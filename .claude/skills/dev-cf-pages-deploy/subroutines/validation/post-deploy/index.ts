import { createHash } from "crypto";
import { mkdir, readFile, rm } from "fs/promises";
import path from "path";
import deployIndexSchema from "../../../data/deploy-index.schema.json";
import { writeJsonAtomic } from "../../../scripts/libraries/atomic-write";
import { DeploymentRun, DeployIndex, DeployLog, EdgeCheck } from "../../../scripts/libraries/contracts";
import { DeployHalt, halt } from "../../../scripts/libraries/halt-codes";
import { appendPhaseLog, findLedgerSite, transitionSite, updateLedgerAtomic, updateSite } from "../../../scripts/libraries/ledger";
import { DEPLOY_INDEX_PATH } from "../../../scripts/libraries/paths";

const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

type LegacyDeployIndex = {
  _schema_version: "1.0.0";
  network_id: string;
  updated_at: string;
  sites: Array<{
    site_id: string;
    state: string;
    cf_hosting_label: string;
    cf_account_id: string;
    cf_pages_project_name: string;
    live_url: string;
    deploy_log_path: string;
  }>;
};

type RawDeployIndex = {
  _schema_version: string;
  network_id: string;
  updated_at: string;
  sites: Array<LegacyDeployIndex["sites"][number] | DeployIndex["sites"][number]>;
};

type ParsedDeployIndex =
  | { kind: "current"; index: DeployIndex }
  | { kind: "legacy"; index: LegacyDeployIndex }
  | { kind: "unsupported"; schemaVersion: string };

const parseDeployIndex = (original: string, indexPath: string): ParsedDeployIndex => {
  try {
    const index = JSON.parse(original) as RawDeployIndex;
    if (index._schema_version === "1.1.0") return { kind: "current", index: index as DeployIndex };
    if (index._schema_version === "1.0.0") return { kind: "legacy", index: index as LegacyDeployIndex };
    return { kind: "unsupported", schemaVersion: index._schema_version };
  } catch {
    halt("DEPLOY_INDEX_CORRUPTED", "deploy-index is not valid JSON", "validation/post-deploy", { index_path: indexPath });
    throw new Error("unreachable");
  }
};

const upgradeDeployIndexForWrite = (parsed: ParsedDeployIndex): DeployIndex => {
  if (parsed.kind === "current") return parsed.index;
  if (parsed.kind === "unsupported") {
    halt("DEPLOY_INDEX_CORRUPTED", "deploy-index has unsupported schema version", "validation/post-deploy", {
      schema_version: parsed.schemaVersion,
    });
    throw new Error("unreachable");
  }
  return {
    ...parsed.index,
    _schema_version: "1.1.0",
    sites: parsed.index.sites.map((site) => ({
      ...site,
      hosting_platform: "cloudflare_pages",
      cf_worker_name: null,
    })),
  };
};

const withIndexLock = async (indexPath: string, work: () => Promise<void>): Promise<void> => {
  const lockPath = `${indexPath}.lock`;
  await mkdir(path.dirname(indexPath), { recursive: true });
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      await mkdir(lockPath, { recursive: false });
      try {
        await work();
      } finally {
        await rm(lockPath, { recursive: true, force: true });
      }
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      await Bun.sleep(50 * (attempt + 1));
    }
  }
  halt("DEPLOY_INDEX_CORRUPTED", "deploy-index lock acquisition timed out", "validation/post-deploy", { lock_path: lockPath });
};

export const makeDeployLog = (
  run: DeploymentRun,
  deploymentId: string | null,
  distHash: string,
  livenessCheck: DeployLog["liveness_check"],
  urlSmoke: DeployLog["url_smoke"],
  edgeCheck: EdgeCheck,
): DeployLog => ({
  _schema_version: "1.1.0",
  _deploy_run_id: run.deployRunId,
  _deployer_skill_version: "1.0.0",
  _wrangler_version: run.wranglerVersion,
  _deploy_log_parser_version: "1.0.0",
  site_id: run.handoff.inputs.site_id,
  network_id: run.config.network_id,
  dry_run: run.dryRun,
  cf_hosting_label: run.account.cf_hosting_label,
  cf_account_id: run.account.resolved_account_id,
  cf_account_id_env: run.account.account_id_env,
  cf_api_token_env: run.account.api_token_env,
  hosting_platform: "cloudflare_workers",
  cf_pages_project_name: null,
  cf_worker_name: run.projectName,
  _deployment_id: deploymentId,
  cf_pages_preview_url: null,
  domain: run.domain,
  live_url: `https://${run.domain}/`,
  _deployed_dist_tree_hash: distHash,
  deploy_at_planned: run.handoff.inputs.deploy_at_planned ?? null,
  deploy_at_actual: run.startedAt,
  quota_check: run.quotaCheck,
  liveness_check: livenessCheck,
  url_smoke: urlSmoke,
  edge_check: edgeCheck,
  wrangler_invocations: run.wrangler.invocations,
  iso_timestamp: run.startedAt,
});

export const updateDeployIndex = async (run: DeploymentRun, deployLogPath: string, log: DeployLog): Promise<void> => {
  const indexPath = path.join(run.handoff.inputs.network_root ?? path.dirname(run.handoff.inputs.ledger_path), DEPLOY_INDEX_PATH);
  await withIndexLock(indexPath, async () => {
    const original = await readFile(indexPath, "utf8").catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return "";
      throw error;
    });
    const existing: DeployIndex = original === ""
      ? {
        _schema_version: "1.1.0" as const,
        network_id: run.config.network_id,
        updated_at: run.startedAt,
        sites: [],
      }
      : upgradeDeployIndexForWrite(parseDeployIndex(original, indexPath));
    const version = sha256(original);
    const siteEntry = {
      site_id: run.handoff.inputs.site_id,
      state: "live",
      cf_hosting_label: log.cf_hosting_label,
      cf_account_id: log.cf_account_id,
      hosting_platform: log.hosting_platform,
      cf_pages_project_name: log.cf_pages_project_name,
      cf_worker_name: log.cf_worker_name,
      live_url: log.live_url,
      deploy_log_path: deployLogPath,
    };
    const index = {
      ...existing,
      updated_at: new Date().toISOString(),
      sites: [...existing.sites.filter((site) => site.site_id !== siteEntry.site_id), siteEntry],
    };
    const current = await readFile(indexPath, "utf8").catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return "";
      throw error;
    });
    if (sha256(current) !== version) halt("DEPLOY_INDEX_CORRUPTED", "deploy-index changed during update", "validation/post-deploy", { index_path: indexPath });
    await writeJsonAtomic(indexPath, index, deployIndexSchema);
  });
};

export const transitionToDeploying = async (run: DeploymentRun): Promise<void> => {
  if (run.dryRun) return;
  await updateLedgerAtomic(run.handoff.inputs.ledger_path, (ledger) =>
    appendPhaseLog(
      transitionSite(ledger, run.handoff.inputs.site_id, "deploying", run.startedAt),
      {
        phase: "09-deploy",
        site_id: run.handoff.inputs.site_id,
        started_at: run.startedAt,
        completed_at: null,
        status: "started",
        deliverables: [],
        error: null,
      },
      run.startedAt,
    ),
  );
};

export const transitionToLive = async (run: DeploymentRun, log: DeployLog, deployLogPath: string): Promise<void> => {
  if (run.dryRun) return;
  const now = new Date().toISOString();
  await updateLedgerAtomic(run.handoff.inputs.ledger_path, (ledger) => {
    const liveLedger = transitionSite(ledger, run.handoff.inputs.site_id, "live", now);
    const patched = updateSite(liveLedger, run.handoff.inputs.site_id, {
      cf_hosting_label: log.cf_hosting_label,
      cf_account_id: log.cf_account_id,
      cf_account_id_env: log.cf_account_id_env,
      cf_api_token_env: log.cf_api_token_env,
      hosting_platform: log.hosting_platform,
      cf_pages_project_name: log.cf_pages_project_name,
      cf_worker_name: log.cf_worker_name,
      _deployed_dist_tree_hash: log._deployed_dist_tree_hash,
      live_url: log.live_url,
      deploy_log: deployLogPath,
    }, now);
    return appendPhaseLog(patched, {
      phase: "09-deploy",
      site_id: run.handoff.inputs.site_id,
      started_at: run.startedAt,
      completed_at: now,
      status: "completed",
      deliverables: [deployLogPath],
      error: null,
      output_hash: log._deployed_dist_tree_hash,
    }, now);
  });
};

// A pending attempt owns recovery: once deploy_pending.json exists, a halt
// leaves the site deploying and records DEPLOY_PENDING_RECONCILIATION so the
// next network run reconciles instead of redeploying blind. Earlier halts
// reset to the state the site held before this run's deploying transition.
export const recordDeployFailure = async (run: DeploymentRun, error: DeployHalt): Promise<void> => {
  if (run.dryRun) return;
  const pending = run.pending;
  const now = new Date().toISOString();
  await updateLedgerAtomic(run.handoff.inputs.ledger_path, (ledger) => {
    const site = findLedgerSite(ledger, run.handoff.inputs.site_id);
    const reset = pending === null && error.code !== "LIVENESS_SKIPPED" && site.current_state === "deploying"
      ? transitionSite(ledger, run.handoff.inputs.site_id, run.priorState ?? "domain_ready", now)
      : ledger;
    return appendPhaseLog(reset, {
      phase: "09-deploy",
      site_id: run.handoff.inputs.site_id,
      started_at: run.startedAt,
      completed_at: now,
      status: "failed",
      deliverables: [],
      error: pending === null ? error.code : "DEPLOY_PENDING_RECONCILIATION",
    }, now);
  });
};
