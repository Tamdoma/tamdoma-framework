import path from "path";
import { readFile, writeFile } from "fs/promises";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import { writeLogFacts } from "../../../hooks/infrastructure/log-facts";
import { readJsonFile } from "./libraries/atomic-write";
import { DeployLog, EdgeCheck, SatelliteHandoff, SatelliteNetworkHandoff, Ledger } from "./libraries/contracts";
import { DeployHalt, halt } from "./libraries/halt-codes";
import { findLedgerSite, appendPhaseLog, readLedger, updateLedgerAtomic } from "./libraries/ledger";
import { BUILD_DIST_PATH, DEPLOY_LOG_PATH } from "./libraries/paths";
import { readDeployPending, reconcilePendingSite, runSingleSiteDeploy, SKILL_NAME } from "./deploy-core";
import { edgeFailureSummary } from "../subroutines/validation/edge-check";
import { SITEMAP_LOC_RE } from "../subroutines/validation/url-smoke";
import { buildFreshness, buildRecordFileHash, BuildRecordHalt, ledgerBuildContract } from "../../_shared/libraries/build-record";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { affectedSites, openCycleSite, siteOwesDeploy } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import { currentSnapshot, publishSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { assertValidSatelliteConfig } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import type { NetworkLedger, SatelliteNetworkConfig } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { runPerNetwork } from "../../cast-satellite-status-report/scripts/run-per-network";

type SiteOutcome = {
  site_id: string;
  status: "deployed" | "already_deployed" | "not_ready" | "failed";
  reason: string | null;
  edge: EdgeCheck | null;
};

const parseNetworkHandoff = async (handoffPath: string): Promise<SatelliteNetworkHandoff> => {
  const handoff = await readJsonFile<SatelliteNetworkHandoff>(handoffPath);
  if (handoff.$schema !== "handoff-v1") halt("INVALID_HANDOFF", "expected handoff-v1", "phases/per-network");
  if (handoff.inputs.deploy_mode !== "satellite-network") halt("INVALID_HANDOFF", "expected deploy_mode satellite-network", "phases/per-network");
  if (!handoff.inputs.network_config_path || !handoff.inputs.ledger_path || !handoff.inputs.network_root) {
    halt("INVALID_HANDOFF", "missing required inputs", "phases/per-network");
  }
  if (!handoff.outputs.log_path) halt("INVALID_HANDOFF", "missing outputs.log_path", "phases/per-network");
  return {
    ...handoff,
    inputs: {
      ...handoff.inputs,
      network_config_path: resolveRepoPathField(handoff.inputs.network_config_path),
      ledger_path: resolveRepoPathField(handoff.inputs.ledger_path),
      network_root: resolveRepoPathField(handoff.inputs.network_root),
    },
    outputs: { ...handoff.outputs, log_path: resolveRepoPathField(handoff.outputs.log_path) },
  };
};

const readNetworkConfig = async (configPath: string): Promise<SatelliteNetworkConfig> => {
  const config = await readJsonFile<unknown>(configPath);
  assertValidSatelliteConfig(config, configPath);
  return config;
};

const DEPLOYABLE_STATES: ReadonlySet<string> = new Set(["domain_ready", "live", "deploying"]);
const READY_DOMAIN_STATUSES: ReadonlySet<string> = new Set(["purchased", "configured"]);

const domainReadyForDeploy = (site: { domain: { status: string } | null }): boolean =>
  site.domain !== null && READY_DOMAIN_STATUSES.has(site.domain.status);

const lastCompletedDeployHash = (ledger: Ledger, siteId: string): string | null =>
  ledger.phase_log
    .filter((entry) => entry.site_id === siteId && entry.phase === "09-deploy" && entry.status === "completed")
    .at(-1)?.output_hash ?? null;

const siteRootFor = (networkRoot: string, siteId: string): string => path.join(networkRoot, siteId);

const siteHandoff = (handoff: SatelliteNetworkHandoff, siteId: string): SatelliteHandoff => {
  const siteRoot = siteRootFor(handoff.inputs.network_root, siteId);
  return {
    $schema: "handoff-v1",
    id: handoff.id + ":site:" + siteId,
    inputs: {
      deploy_mode: "satellite",
      site_id: siteId,
      site_root: siteRoot,
      network_root: handoff.inputs.network_root,
      network_config_path: handoff.inputs.network_config_path,
      ledger_path: handoff.inputs.ledger_path,
      ...(handoff.inputs.dry_run === undefined ? {} : { dry_run: handoff.inputs.dry_run }),
      ...(handoff.inputs.skip_liveness_check === undefined ? {} : { skip_liveness_check: handoff.inputs.skip_liveness_check }),
      ...(handoff.inputs.deploy_at_planned === undefined ? {} : { deploy_at_planned: handoff.inputs.deploy_at_planned }),
    },
    outputs: { log_path: path.join(siteRoot, "09-deploy", "deploy.log") },
  };
};

// Failed 09-deploy entries the site loop may already have written this run
// (runSingleSiteDeploy records its own). run-network appends one only when the
// site has no terminal deploy record yet.
const recordSiteDeployFailure = async (ledgerPath: string, siteId: string, code: string): Promise<void> => {
  const now = new Date().toISOString();
  await updateLedgerAtomic(ledgerPath, (ledger) => {
    const last = [...ledger.phase_log].reverse().find((entry) => entry.phase === "09-deploy" && entry.site_id === siteId);
    if (last?.status === "failed") return ledger;
    return appendPhaseLog(ledger, {
      phase: "09-deploy",
      site_id: siteId,
      started_at: now,
      completed_at: now,
      status: "failed",
      deliverables: [],
      error: code,
    }, now);
  });
};

// Rerun repair for an already-deployed renderer site that has no snapshot for
// its current build record (design, "Redeploy and reconciliation"). Publishes
// only when the recorded sources are still the ones that were deployed;
// anything else halts SNAPSHOT_SOURCE_CHANGED naming the changed input.
const republishMissingSnapshot = async (
  networkId: string,
  siteId: string,
  siteRoot: string,
  ledger: Ledger,
): Promise<void> => {
  const domainName = findLedgerSite(ledger, siteId).domain?.name
    ?? halt("DOMAIN_NOT_READY", "no ledger domain name for " + siteId, "phases/per-network", { site_id: siteId });
  const siteUrl = "https://" + domainName.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  // one-build-freshness-rule: the shared freshness read; this caller keeps
  // SNAPSHOT_SOURCE_CHANGED for both a broken record and changed inputs.
  const { record, distHash, changedInputs } = await buildFreshness(siteRoot, siteUrl).catch((error) => {
    const field = error instanceof BuildRecordHalt ? error.field : "build_record";
    return halt("SNAPSHOT_SOURCE_CHANGED", `cannot rebuild snapshot for ${siteId}: build record ${field}`, "phases/per-network", { site_id: siteId, input: field });
  });
  const deployLog = await readJsonFile<DeployLog>(path.join(siteRoot, DEPLOY_LOG_PATH)).catch(() => null);
  const recordHash = await buildRecordFileHash(siteRoot);
  const sourcesIntact = changedInputs.length === 0
    && record.dist_tree_hash === distHash
    && lastCompletedDeployHash(ledger, siteId) === distHash
    && deployLog !== null
    && deployLog._deployed_build_record_hash === recordHash;
  if (!sourcesIntact) {
    halt("SNAPSHOT_SOURCE_CHANGED", `snapshot sources changed for ${siteId}`, "phases/per-network", {
      site_id: siteId,
      changed_inputs: changedInputs.join(","),
    });
  }
  await publishSnapshot(networkId, siteId, siteRoot, {
    revision: recordHash,
    dist_tree_hash: distHash,
    version_id: deployLog?._deployment_id ?? null,
    deployed_at: new Date().toISOString(),
  });
};

// DeployHalt.message already carries "<CODE>: <detail>"; the context adds the
// halt's structured fields so codes like DEPLOY_RECONCILE_UNRELATED_VERSION
// still name their ids once the halt is captured into a per-site outcome.
const failureReason = (error: DeployHalt): string =>
  Object.keys(error.context).length === 0
    ? error.message
    : `${error.message} ${JSON.stringify(error.context)}`;

// Every indexable URL of the network: the <loc> values of each live or
// handed-off site's on-disk sitemap, in config order, one per line under the
// network root beside STATUS.html. The ledger is re-read here because the
// copy held during the deploy loop predates it. A live or handed-off site
// with no readable sitemap throws its read error: a short list that looks
// complete is worse than a failed run. No deduplication: a URL repeated
// within or across sitemaps stays in place.
const INDEXABLE_URLS_FILENAME = "indexable-urls.csv";
const LISTED_SITE_STATES: ReadonlySet<string> = new Set(["live", "handed_off"]);

const writeIndexableUrlsCsv = async (networkRoot: string, ledgerPath: string, config: SatelliteNetworkConfig): Promise<string> => {
  const freshLedger = await readLedger(ledgerPath);
  const urls: string[] = [];
  for (const configSite of config.sites) {
    const site = freshLedger.sites.find((entry) => entry.site_id === configSite.site_id);
    if (site === undefined || !LISTED_SITE_STATES.has(site.current_state)) continue;
    const sitemap = await readFile(path.join(siteRootFor(networkRoot, configSite.site_id), BUILD_DIST_PATH, "sitemap.xml"), "utf8");
    for (const match of sitemap.matchAll(SITEMAP_LOC_RE)) urls.push(match[1] as string);
  }
  const csvPath = path.join(networkRoot, INDEXABLE_URLS_FILENAME);
  await writeFile(csvPath, urls.map((url) => `${url}\n`).join(""));
  return csvPath;
};

export const runNetworkDeploy = async (handoffPath: string): Promise<SiteOutcome[]> => {
  const handoff = await parseNetworkHandoff(handoffPath);
  const config = await readNetworkConfig(handoff.inputs.network_config_path);
  const ledgerPath = handoff.inputs.ledger_path;
  const networkRoot = handoff.inputs.network_root;
  const dryRun = handoff.inputs.dry_run === true;
  const outcomes: SiteOutcome[] = [];
  const failedIds = new Set<string>();
  const captureSiteHalt = async (siteId: string, error: DeployHalt): Promise<void> => {
    if (!dryRun) await recordSiteDeployFailure(ledgerPath, siteId, error.code);
    failedIds.add(siteId);
    outcomes.push({ site_id: siteId, status: "failed", reason: failureReason(error), edge: null });
  };

  // Reconcile every pending holder first, in config order, including sites
  // outside affectedSites (design, "Redeploy and reconciliation"). A halted
  // reconcile is captured as that site's failed outcome; the run continues
  // with the remaining sites and ends NETWORK_INCOMPLETE naming it.
  const cleanedIds: Set<string> = new Set<string>();
  // A reconcile finish that ran the edge check is this run's edge evidence
  // for the site (deploy-edge-report criterion 3); reset/cleaned/recorded
  // finishes carry no edge.
  const reconcileEdges: Map<string, EdgeCheck> = new Map<string, EdgeCheck>();
  if (!dryRun) {
    for (const configSite of config.sites) {
      const pending = await readDeployPending(siteRootFor(networkRoot, configSite.site_id));
      if (pending !== null) {
        try {
          const { result, edge } = await reconcilePendingSite(siteHandoff(handoff, configSite.site_id), pending);
          if (result === "cleaned") cleanedIds.add(configSite.site_id);
          if (result === "finished" && edge !== null) reconcileEdges.set(configSite.site_id, edge);
        } catch (error) {
          if (!(error instanceof DeployHalt)) throw error;
          await captureSiteHalt(configSite.site_id, error);
        }
      }
    }
  }

  const ledger = await readLedger(ledgerPath);
  const networkLedger = ledger as unknown as NetworkLedger;
  const rendererContract = ledgerBuildContract(ledger) === "renderer";

  // A site owing a reset replacement deploy joins the affected set as a
  // candidate, in config order (design, "Redeploy and reconciliation").
  const affectedSet = new Set(affectedSites(networkLedger, config));
  const candidateIds = new Set(config.sites.map((entry) => entry.site_id).filter((siteId) => affectedSet.has(siteId) || siteOwesDeploy(ledger, siteId)));

  for (const configSite of config.sites) {
    const siteId = configSite.site_id;
    if (failedIds.has(siteId) || cleanedIds.has(siteId)) continue;
    const site = ledger.sites.find((entry) => entry.site_id === siteId);
    const candidate = candidateIds.has(siteId);
    if (candidate && (site === undefined || !domainReadyForDeploy(site) || !DEPLOYABLE_STATES.has(site.current_state))) {
      const reason = site === undefined
        ? "missing from ledger"
        : !domainReadyForDeploy(site)
          ? `domain not ready (${site.domain?.status ?? "none"})`
          : `state ${site.current_state}`;
      outcomes.push({ site_id: siteId, status: "not_ready", reason, edge: null });
      continue;
    }
    // Every live site with no open cycle gets the already-deployed
    // snapshot check: the last completed deploy hash equal to the current
    // dist means no deploy is needed, and a missing snapshot republishes
    // or halts SNAPSHOT_SOURCE_CHANGED (design, "Missing snapshot after
    // cleanup": a holder-only cleanup leaves the site invisible to
    // affectedSites, so the check cannot live inside the candidate set).
    // Holder-only cleanup skips this loop until the next run. Finished
    // sites keep their already_deployed reporting; debt bypasses the check.
    if (
      site?.current_state === "live"
      && openCycleSite(networkLedger, siteId) === null
      && !siteOwesDeploy(ledger, siteId)
      && (candidate || domainReadyForDeploy(site))
    ) {
      const siteRoot = siteRootFor(networkRoot, siteId);
      const distHash = await treeHash(path.join(siteRoot, BUILD_DIST_PATH), []);
      if (rendererContract && !dryRun) {
        const snapshot = await currentSnapshot(config.network_id, siteId);
        if (snapshot === null) {
          try {
            await republishMissingSnapshot(config.network_id, siteId, siteRoot, ledger);
          } catch (error) {
            if (!(error instanceof DeployHalt)) throw error;
            await captureSiteHalt(siteId, error);
            continue;
          }
        }
      }
      if (lastCompletedDeployHash(ledger, siteId) === distHash) {
        outcomes.push({ site_id: siteId, status: "already_deployed", reason: null, edge: reconcileEdges.get(siteId) ?? null });
        continue;
      }
    }
    if (!candidate) continue;
    try {
      const outcome = await runSingleSiteDeploy(siteHandoff(handoff, siteId), { network: true });
      outcomes.push({ site_id: siteId, status: "deployed", reason: null, edge: outcome.edge });
    } catch (error) {
      if (!(error instanceof DeployHalt)) throw error;
      await captureSiteHalt(siteId, error);
    }
  }

  const statusOutput = path.join(networkRoot, "STATUS.html");
  let statusNote = `STATUS: ${statusOutput}`;
  try {
    runPerNetwork({
      $schema: "handoff-v1",
      inputs: {
        mode: "per-network",
        network_id: config.network_id,
        network_root: networkRoot,
        network_config_path: handoff.inputs.network_config_path,
        ledger_path: ledgerPath,
      },
      outputs: {
        output_path: statusOutput,
        log_path: path.join(networkRoot, "09-network", "STATUS.log.json"),
      },
    });
  } catch (error) {
    // STATUS is evidence, not a deploy gate; the log records the failure
    // instead of claiming an artifact that does not exist.
    statusNote = `STATUS_RENDER_FAILED: ${error instanceof Error ? error.message : String(error)}`;
  }

  const pendingSites = outcomes.filter((outcome) => outcome.status === "failed" || outcome.status === "not_ready");
  const lines = outcomes.map((outcome) => {
    const edgeSummary = outcome.edge === null ? null : edgeFailureSummary(outcome.edge);
    const parenthetical = [outcome.reason, edgeSummary === null ? null : `edge: ${edgeSummary}`]
      .filter((part): part is string => part !== null)
      .join("; ");
    return `${outcome.site_id}: ${outcome.status}${parenthetical === "" ? "" : ` (${parenthetical})`}`;
  });
  if (pendingSites.length > 0) {
    await writeLogFacts(handoff.outputs.log_path, {
      skill: SKILL_NAME, outcome: "FAILED", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
    }, `FAILED\n${lines.join("\n")}\n${statusNote}\n`, handoff.id);
    halt("NETWORK_INCOMPLETE", `network deploy incomplete: ${pendingSites.map((outcome) => outcome.site_id).join(", ")}`, "phases/per-network", {
      sites: pendingSites.map((outcome) => `${outcome.site_id}:${outcome.reason ?? outcome.status}`).join(","),
    });
  }
  const indexableUrlsPath = dryRun ? null : await writeIndexableUrlsCsv(networkRoot, ledgerPath, config);
  await writeLogFacts(handoff.outputs.log_path, {
    skill: SKILL_NAME, outcome: "DONE", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
  }, `DONE\n${lines.join("\n")}\n${statusNote}\n${indexableUrlsPath === null ? "" : `INDEXABLE_URLS: ${indexableUrlsPath}\n`}`, handoff.id);
  return outcomes;
};

if (import.meta.main) {
  await runNetworkDeploy(path.resolve(process.argv[2]));
}
