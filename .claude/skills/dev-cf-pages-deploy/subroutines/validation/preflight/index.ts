import { readFile } from "fs/promises";
import path from "path";
import { DeploymentRun, DeployLog, ResolvedCloudflareAccount } from "../../../scripts/libraries/contracts";
import { readJsonFile } from "../../../scripts/libraries/atomic-write";
import { treeHash } from "../../../scripts/libraries/dist-tree-hash";
import { halt } from "../../../scripts/libraries/halt-codes";
import { findLedgerSite, readLedger } from "../../../scripts/libraries/ledger";
import { BUILD_DIST_PATH, BUILD_REPORT_PATH, BUILD_SUMMARY_PATH, DEPLOY_LOG_PATH, DOMAIN_PURCHASE_LOG_PATH } from "../../../scripts/libraries/paths";
import { assertWranglerVersion } from "../../../scripts/libraries/wrangler-runner";

type BuildReport = {
  output_dist_hash?: string;
  dist_tree_hash?: string;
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

type ProjectRecord = {
  name?: string;
};

export const readDomainPurchaseLog = async (siteRoot: string): Promise<DomainPurchaseLog> => {
  const purchasePath = path.join(siteRoot, DOMAIN_PURCHASE_LOG_PATH);
  const purchase = await readJsonFile<DomainPurchaseLog>(purchasePath).catch(() =>
    halt("DOMAIN_NOT_READY", `missing ${DOMAIN_PURCHASE_LOG_PATH}`, "validation/preflight", { path: purchasePath }),
  );
  if (!purchase.propagation_check.all_resolved) halt("DOMAIN_NOT_READY", "domain propagation is not complete", "validation/preflight", { path: purchasePath });
  return purchase;
};

export const assertBuildFresh = async (siteRoot: string): Promise<string> => {
  const summary = await readJsonFile<BuildSummary>(path.join(siteRoot, BUILD_SUMMARY_PATH));
  if (summary.status !== "ok" && summary.status !== "already_anonymized") {
    halt("STALE_BUILD_DETECTED", "anonymizer summary is not deployable", "validation/preflight", { status: summary.status });
  }
  const report = await readJsonFile<BuildReport>(path.join(siteRoot, BUILD_REPORT_PATH));
  const distHash = await treeHash(path.join(siteRoot, BUILD_DIST_PATH), report.exclusions_applied ?? []);
  const recordedHash = report.output_dist_hash ?? report.dist_tree_hash;
  if (recordedHash && recordedHash !== distHash) {
    halt("STALE_BUILD_DETECTED", "dist tree hash differs from build summary", "validation/preflight", { recorded_hash: recordedHash, current_hash: distHash });
  }
  return distHash;
};

export const assertHeadersNoindex = async (siteRoot: string): Promise<void> => {
  const headersPath = path.join(siteRoot, BUILD_DIST_PATH, "_headers");
  const headers = await readFile(headersPath, "utf8").catch(() =>
    halt("MISSING_HEADERS_NOINDEX_RULE", "missing dist/_headers", "validation/preflight", { path: headersPath }),
  );
  let target = "";
  for (const line of headers.split(/\r?\n/)) {
    if (line.trim() === "") continue;
    if (!/^\s/.test(line)) {
      target = line.trim();
    } else if (/pages\.dev/i.test(target) && /^X-Robots-Tag:\s*noindex\b/i.test(line.trim())) {
      return;
    }
  }
  halt("MISSING_HEADERS_NOINDEX_RULE", "dist/_headers lacks pages.dev scoped X-Robots-Tag noindex", "validation/preflight", { path: headersPath });
};

export const assertWhoami = async (run: DeploymentRun, account: ResolvedCloudflareAccount): Promise<void> => {
  const whoami = await run.wrangler.json<{ account_id?: string; account?: { id?: string } }>(["whoami", "--json"], "validation/preflight");
  const actual = whoami.account_id ?? whoami.account?.id;
  if (actual !== account.resolved_account_id) {
    halt("CF_ACCOUNT_FINGERPRINT_MISMATCH", "wrangler token resolves to a different account", "validation/preflight", {
      expected_account_id: account.resolved_account_id,
      actual_account_id: actual ?? null,
    });
  }
};

export const assertProjectQuota = async (run: DeploymentRun): Promise<DeployLog["quota_check"]> => {
  const projects = await run.wrangler.json<ProjectRecord[] | { result?: ProjectRecord[] }>(["pages", "project", "list", "--json"], "validation/preflight");
  const projectList = Array.isArray(projects) ? projects : projects.result ?? [];
  const hardLimit = run.config.infrastructure.cf_account_project_hard_limit ?? 25;
  const warningThreshold = run.config.infrastructure.cf_account_quota_warn_threshold_pct ?? 80;
  const existing = projectList.some((project) => project.name === run.projectName);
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

export const runPreflight = async (run: DeploymentRun, requiredWranglerVersion: string): Promise<{ distHash: string; quotaCheck: DeployLog["quota_check"] }> => {
  const ledger = await readLedger(run.handoff.inputs.ledger_path);
  const site = findLedgerSite(ledger, run.handoff.inputs.site_id);
  if (site.current_state !== "built") halt("LEDGER_STATE_NOT_BUILT", site.current_state, "validation/preflight", { current_state: site.current_state });
  let quotaCheck: DeployLog["quota_check"] = { project_count: null, hard_limit: null, warn_threshold_pct: null, warning: null };
  if (!run.dryRun) {
    await assertWranglerVersion(requiredWranglerVersion);
    await assertWhoami(run, run.account);
    quotaCheck = await assertProjectQuota(run);
  }
  const distHash = await assertBuildFresh(run.handoff.inputs.site_root);
  await assertHeadersNoindex(run.handoff.inputs.site_root);
  return { distHash, quotaCheck };
};

export const existingSkippedDeployLog = async (run: DeploymentRun): Promise<DeployLog | null> => {
  const ledger = await readLedger(run.handoff.inputs.ledger_path);
  const site = findLedgerSite(ledger, run.handoff.inputs.site_id);
  if (site.current_state !== "deploying" || run.skipLiveness || run.dryRun) return null;
  const log = await readJsonFile<DeployLog>(path.join(run.handoff.inputs.site_root, DEPLOY_LOG_PATH)).catch(() => null);
  const lastPhase = ledger.phase_log.at(-1);
  if (!log?.liveness_check.skipped) return null;
  if (log.site_id !== run.handoff.inputs.site_id || log.cf_account_id !== run.account.resolved_account_id) return null;
  if (!log.cf_pages_project_name || !log.live_url) return null;
  if (lastPhase?.phase !== "09-deploy" || lastPhase.status !== "failed" || lastPhase.error !== "LIVENESS_SKIPPED") return null;
  return log;
};
