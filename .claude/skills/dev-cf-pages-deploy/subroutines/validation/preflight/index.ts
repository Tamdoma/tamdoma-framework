import path from "path";
import { DeploymentRun, DeployLog, ResolvedCloudflareAccount, SiteLedger } from "../../../scripts/libraries/contracts";
import { readJsonFile } from "../../../scripts/libraries/atomic-write";
import { treeHash } from "../../../../_shared/libraries/tree-hash";
import { halt } from "../../../scripts/libraries/halt-codes";
import { findLedgerSite, readLedger, readRecordedOutputHash } from "../../../scripts/libraries/ledger";
import { buildFreshness, buildRecordFileHash, ledgerBuildContract } from "../../../../_shared/libraries/build-record";
import { openCycleSite } from "../../../../../workspaces/seo/satellite-network/lib/update-cycle";
import type { NetworkLedger } from "../../../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { BUILD_DIST_PATH, BUILD_REPORT_PATH, BUILD_SUMMARY_PATH, DEPLOY_LOG_PATH, DOMAIN_PURCHASE_LOG_PATH } from "../../../scripts/libraries/paths";
import { assertWranglerVersion } from "../../../scripts/libraries/wrangler-runner";
import { redact } from "../../../../_shared/libraries/secret-env";
import { requestCloudflareWorkersApi, workersQuotaExhausted } from "../../../../_shared/libraries/cf-workers-deploy";

type BuildReport = {
  exclusions_applied?: string[];
};

type BuildSummary = {
  status: "ok" | "already_anonymized";
};

export type DomainPurchaseLog = {
  domain: string;
  cf_assigned_hosting_account_id: string;
  propagation_check: {
    all_resolved: boolean;
  };
};

type WorkerScriptRecord = {
  id?: string;
};

export const readDomainPurchaseLog = async (siteRoot: string): Promise<DomainPurchaseLog> => {
  const purchasePath = path.join(siteRoot, DOMAIN_PURCHASE_LOG_PATH);
  const purchase = await readJsonFile<DomainPurchaseLog | null>(purchasePath).catch(() =>
    halt("DOMAIN_NOT_READY", `missing ${DOMAIN_PURCHASE_LOG_PATH}`, "validation/preflight", { path: purchasePath }),
  );
  if (purchase === null || typeof purchase !== "object") halt("DOMAIN_NOT_READY", "domain purchase log is not an object", "validation/preflight", { path: purchasePath });
  if (typeof purchase.domain !== "string" || purchase.domain === "") halt("DOMAIN_NOT_READY", "domain purchase log has no domain name", "validation/preflight", { path: purchasePath });
  if (purchase.propagation_check?.all_resolved !== true) halt("DOMAIN_NOT_READY", "domain propagation is not complete", "validation/preflight", { path: purchasePath });
  if (typeof purchase.cf_assigned_hosting_account_id !== "string" || purchase.cf_assigned_hosting_account_id === "") {
    halt("DOMAIN_NOT_READY", "domain purchase log records no hosting account", "validation/preflight", { path: purchasePath });
  }
  return purchase;
};

export const assertBuildFresh = async (siteRoot: string, recordedHash: string | null): Promise<string> => {
  const summary = await readJsonFile<BuildSummary>(path.join(siteRoot, BUILD_SUMMARY_PATH));
  if (summary.status !== "ok" && summary.status !== "already_anonymized") {
    halt("STALE_BUILD_DETECTED", "anonymizer summary is not deployable", "validation/preflight", { status: summary.status });
  }
  const report = await readJsonFile<BuildReport>(path.join(siteRoot, BUILD_REPORT_PATH));
  const distHash = await treeHash(path.join(siteRoot, BUILD_DIST_PATH), report.exclusions_applied ?? []);
  if (!recordedHash) {
    halt("MISSING_RECORDED_HASH", "ledger phase_log has no completed per-site-dom-anonymize output_hash", "validation/preflight", { site_root: siteRoot });
  }
  if (recordedHash !== distHash) {
    halt("STALE_BUILD_DETECTED", "dist tree hash differs from recorded anonymize baseline", "validation/preflight", { recorded_hash: recordedHash, current_hash: distHash });
  }
  return distHash;
};

// D12 renderer contract: the build record replaces the anonymizer summary. Freshness
// is the current dist hash against both the record and the latest completed
// site-render output_hash, plus every recorded input hash (staleBuildInputs names
// each changed key, including site_url when the ledger domain moved).
export const assertRendererBuildFresh = async (siteRoot: string, recordedHash: string | null, siteUrl: string): Promise<string> => {
  // one-build-freshness-rule: the shared freshness read; this caller keeps
  // STALE_BUILD_DETECTED for both dist drift and input drift.
  const { record, distHash, changedInputs } = await buildFreshness(siteRoot, siteUrl);
  if (!recordedHash) {
    halt("MISSING_RECORDED_HASH", "ledger phase_log has no completed site-render output_hash", "validation/preflight", { site_root: siteRoot });
  }
  if (recordedHash !== distHash || record.dist_tree_hash !== distHash) {
    halt("STALE_BUILD_DETECTED", "dist tree hash differs from recorded build baseline", "validation/preflight", { recorded_hash: recordedHash, record_hash: record.dist_tree_hash, current_hash: distHash });
  }
  if (changedInputs.length > 0) {
    halt("STALE_BUILD_DETECTED", "build inputs changed since render: " + changedInputs.join(", "), "validation/preflight", { changed_inputs: changedInputs.join(","), site_root: siteRoot });
  }
  return distHash;
};

// site_url mirrors the render-sites writer: the ledger's planned/purchased domain name.
const rendererSiteUrl = (site: SiteLedger, siteId: string): string => {
  const name = site.domain?.name ?? halt("DOMAIN_NOT_READY", "no ledger domain name for " + siteId, "validation/preflight", { site_id: siteId });
  return "https://" + name.replace(/^https?:\/\//, "").replace(/\/+$/, "");
};

// The one access check for deploy and shutdown: the account-scoped Workers
// scripts list. A valid envelope passes even with an empty result; a denied
// read or a malformed success halts. Quota math stays in assertProjectQuota.
export const listWorkerScripts = async (
  account: ResolvedCloudflareAccount,
  retry: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number },
): Promise<WorkerScriptRecord[]> => {
  const response = await requestCloudflareWorkersApi<{ success?: boolean; result?: WorkerScriptRecord[] }>({
    url: `https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}/workers/scripts`,
    apiToken: account.resolved_api_token,
    method: "GET",
    retries: retry.retries,
    initialBackoffSeconds: retry.initialBackoffSeconds,
    maxBackoffSeconds: retry.maxBackoffSeconds,
  });
  if (!response.ok) {
    const redactedBody = redact(response.bodyText);
    if (workersQuotaExhausted(response.bodyText)) halt("CF_ACCOUNT_QUOTA_EXHAUSTED", redactedBody, "validation/preflight", { status: response.status });
    halt("WRANGLER_PROJECT_FAILED", redactedBody, "validation/preflight", { status: response.status });
  }
  const envelope = response.payload;
  if (envelope.success !== true || !Array.isArray(envelope.result)) {
    halt("WRANGLER_PROJECT_FAILED", "workers scripts list returned a malformed success envelope", "validation/preflight", { status: response.status });
  }
  return envelope.result;
};

export const assertProjectQuota = (projectList: WorkerScriptRecord[], run: DeploymentRun): DeployLog["quota_check"] => {
  const hardLimit = run.config.infrastructure.cf_account_project_hard_limit ?? 25;
  const warningThreshold = run.config.infrastructure.cf_account_quota_warn_threshold_pct ?? 80;
  const existing = projectList.some((project) => project.id === run.projectName);
  const projected = existing ? projectList.length : projectList.length + 1;
  if (!existing && projected > hardLimit) halt("CF_ACCOUNT_PROJECT_LIMIT_PROJECTED", "project hard limit would be exceeded", "validation/preflight", { hard_limit: hardLimit });
  const pct = hardLimit === 0 ? 100 : (projected / hardLimit) * 100;
  return {
    project_count: projectList.length,
    hard_limit: hardLimit,
    warn_threshold_pct: warningThreshold,
    warning: pct >= warningThreshold ? `project count ${projected}/${hardLimit} is at or above warning threshold` : null,
  };
};

export const runPreflight = async (run: DeploymentRun, requiredWranglerVersion: string): Promise<{ distHash: string; buildRecordHash: string | null; quotaCheck: DeployLog["quota_check"] }> => {
  const ledger = await readLedger(run.handoff.inputs.ledger_path);
  const site = findLedgerSite(ledger, run.handoff.inputs.site_id);
  const rendererContract = ledgerBuildContract(ledger) === "renderer";
  // Renderer-contract redeploy: a live site may re-enter deploying when an
  // update cycle entry is open for it (blueprint-route design.md, "Redeploy").
  const acceptable = site.current_state === "domain_ready"
    || (rendererContract && site.current_state === "live" && openCycleSite(ledger as unknown as NetworkLedger, site.site_id) !== null);
  if (!acceptable) halt("LEDGER_STATE_CONTRACT_VIOLATION", `expected domain_ready, got ${site.current_state}`, "validation/preflight", { expected_state: "domain_ready", actual_state: site.current_state });
  let quotaCheck: DeployLog["quota_check"] = { project_count: null, hard_limit: null, warn_threshold_pct: null, warning: null };
  if (!run.dryRun) {
    await assertWranglerVersion(requiredWranglerVersion);
    const scripts = await listWorkerScripts(run.account, {
      retries: run.config.infrastructure.cf_api_max_retries ?? 5,
      initialBackoffSeconds: run.config.infrastructure.cf_api_initial_backoff_seconds ?? 2,
      maxBackoffSeconds: run.config.infrastructure.cf_api_max_backoff_seconds ?? 60,
    });
    quotaCheck = assertProjectQuota(scripts, run);
  }
  const recordedHash = readRecordedOutputHash(ledger, run.handoff.inputs.site_id);
  const distHash = rendererContract
    ? await assertRendererBuildFresh(run.handoff.inputs.site_root, recordedHash, rendererSiteUrl(site, run.handoff.inputs.site_id))
    : await assertBuildFresh(run.handoff.inputs.site_root, recordedHash);
  const buildRecordHash = rendererContract ? await buildRecordFileHash(run.handoff.inputs.site_root) : null;
  return { distHash, buildRecordHash, quotaCheck };
};

// Shutdown preflight (plan D6): account and worker name come from the site
// receipt, so there is no ledger read, quota projection, or build freshness
// check. A receipt account id differing from the resolved account is refused
// before any check, including dry runs. Dry run skips the wrangler and API
// calls.
export const runShutdownPreflight = async (input: {
  account: ResolvedCloudflareAccount;
  requiredWranglerVersion: string;
  dryRun: boolean;
  expectedAccountId: string;
  cfApiRetry: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number };
}): Promise<void> => {
  if (input.expectedAccountId !== input.account.resolved_account_id) {
    halt("CF_ACCOUNT_FINGERPRINT_MISMATCH", "receipt account id differs from the resolved account", "validation/preflight", {
      expected_account_id: input.account.resolved_account_id,
      actual_account_id: input.expectedAccountId,
    });
  }
  if (input.dryRun) return;
  await assertWranglerVersion(input.requiredWranglerVersion);
  await listWorkerScripts(input.account, input.cfApiRetry);
};

export const existingSkippedDeployLog = async (run: DeploymentRun): Promise<DeployLog | null> => {
  const ledger = await readLedger(run.handoff.inputs.ledger_path);
  const site = findLedgerSite(ledger, run.handoff.inputs.site_id);
  if (site.current_state !== "deploying" || run.skipLiveness || run.dryRun) return null;
  const log = await readJsonFile<DeployLog>(path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH)).catch(() => null);
  const lastPhase = ledger.phase_log.at(-1);
  if (!log?.liveness_check.skipped) return null;
  if (log.site_id !== run.handoff.inputs.site_id || log.cf_account_id !== run.account.resolved_account_id) return null;
  if (!log.cf_worker_name || !log.live_url) return null;
  if (lastPhase?.phase !== "09-deploy" || lastPhase.status !== "failed" || lastPhase.error !== "LIVENESS_SKIPPED") return null;
  return log;
};
