// domain-ready-command D1: finishes every planned site that is purchased
// (new mode) or adoptable (existing mode) but not yet at domain_ready. It
// takes the same handoff as purchase-domains.ts and never spends:
//
// - the only outside calls are one GET /zones lookup and one NS read per
//   public resolver per site per run (adoptExistingZone), with no poll and
//   no zone creation;
// - a site already in a domain-ready state is skipped with no read;
// - every per-site halt is site-scoped and the run ends NETWORK_INCOMPLETE
//   naming each failed site and code;
// - writes land only after the lookup and NS check pass: terminal log,
//   then (existing mode) the domain record, then the state write;
// - the index is rebuilt over every ledger site after the loop, then each
//   written site is re-read and validated (D6).

import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import { writeLogFacts } from "../../../hooks/infrastructure/log-facts";
import { readJsonFile } from "../../dev-cf-pages-deploy/scripts/libraries/atomic-write";
import { resolveSecret, SecretHalt } from "../../_shared/libraries/secret-env";
import { ledgerBuildContract } from "../../_shared/libraries/build-record";
import { cloudflareTransport } from "../../_shared/libraries/cf-transport";
import {
  assertValidSatelliteConfig,
  writeSiteDomainAt,
  writeSiteStateAt,
  type NetworkLedger,
  type SatelliteNetworkConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { canTransitionSiteState } from "../../../workspaces/seo/satellite-network/lib/site-state";
import type { CfHostingPoolEntry } from "../../dev-cf-pages-deploy/scripts/libraries/contracts";
import {
  DomainPurchaseHalt,
  acquirePurchaseLock,
  adoptExistingZone,
  buildAdoptionPurchaseLog,
  readLivePurchaseLog,
  rebuildPurchaseIndex,
  releasePurchaseLock,
  validateTerminalPurchaseLog,
  writeLivePurchaseLog,
  type FetchLike,
  type SiteOutcome,
  type TerminalPurchaseLog,
} from "../libraries/domain-purchase-core";
import type { CloudflareTransport } from "../../_shared/libraries/cf-transport";
import { DOMAIN_READY_STATES, assignedHostingAccounts, sitesNeedingPurchase } from "../libraries/purchase-approval";

const SKILL_NAME = "dev-cf-domain-purchase";

export interface RunDomainReadyOptions {
  configPath: string;
  ledgerPath: string;
  networkRoot: string;
  siteId?: string;
  fetcher?: FetchLike;
  resolveToken?: (account: CfHostingPoolEntry) => Promise<string>;
  queryDns?: CloudflareTransport["queryDns"];
  now?: () => string;
}

const failedOutcome = (siteId: string, halt: Pick<DomainPurchaseHalt, "code" | "message" | "context">): SiteOutcome =>
  ({ site_id: siteId, result: "failed", code: halt.code, message: halt.message, context: halt.context });

type DomainReadyResult = { ok: true; site_outcomes: SiteOutcome[] };

export async function runDomainReady(options: RunDomainReadyOptions): Promise<DomainReadyResult> {
  const { configPath, ledgerPath } = options;
  const config = await readJsonFile<unknown>(configPath);
  assertValidSatelliteConfig(config, configPath);
  const now = options.now ?? (() => new Date().toISOString());
  const lockPath = join(dirname(ledgerPath), "purchase-domains.lock");

  acquirePurchaseLock(lockPath, now);
  try {
    return await finishSites(options, config, now);
  } finally {
    releasePurchaseLock(lockPath);
  }
}

async function finishSites(options: RunDomainReadyOptions, config: SatelliteNetworkConfig, now: () => string): Promise<DomainReadyResult> {
  const { ledgerPath, networkRoot } = options;
  const fetcher: FetchLike = options.fetcher ?? (cloudflareTransport().fetch as unknown as FetchLike);
  const resolveToken = options.resolveToken ?? (async (account: CfHostingPoolEntry) => resolveSecret(account.api_token_env));
  const queryDns = options.queryDns ?? cloudflareTransport().queryDns;
  const ledger = JSON.parse(await readFile(ledgerPath, "utf8")) as NetworkLedger;

  try {
    if (ledgerBuildContract(ledger as NetworkLedger & { _schema_version: '0.3.0' | '0.4.0' }) !== "renderer") {
      throw new DomainPurchaseHalt("PURCHASE_LEGACY_CONTRACT", `The ledger build contract for schema ${String(ledger._schema_version)} has no purchase lane; the domain-ready command serves the renderer contract only.`, { file: ledgerPath, schema_version: String(ledger._schema_version) });
    }
  } catch (error) {
    if (error instanceof DomainPurchaseHalt) throw error;
    throw new DomainPurchaseHalt("PURCHASE_LEGACY_CONTRACT", `The ledger schema version ${String(ledger._schema_version)} has no purchase lane; the domain-ready command serves the renderer contract only.`, { file: ledgerPath, schema_version: String(ledger._schema_version) });
  }

  const needing = sitesNeedingPurchase(ledger, config);
  const workSet = options.siteId === undefined ? needing : needing.filter((site) => site.site_id === options.siteId);
  if (options.siteId !== undefined && workSet.length === 0) {
    throw new DomainPurchaseHalt("SATELLITE_SITE_NOT_FOUND", `No site '${options.siteId}' carries a planned domain on this ledger.`, { site_id: options.siteId, network_id: ledger.network_id });
  }

  let accounts: Map<string, CfHostingPoolEntry> | null = null;
  const accountFor = (siteId: string): CfHostingPoolEntry => {
    accounts ??= assignedHostingAccounts(config, ledger, needing.map((site) => site.site_id));
    return accounts.get(siteId) as CfHostingPoolEntry;
  };
  const poolEntry = (accountId: string, siteId: string): CfHostingPoolEntry => {
    const entry = (config.infrastructure?.cf_hosting_pool ?? []).find((pool) => pool.account_id === accountId);
    if (entry === undefined) {
      throw new DomainPurchaseHalt("PURCHASE_ACCOUNT_UNASSIGNED", "The purchase log names a hosting account outside the configured pool.", { site_id: siteId, account_id: accountId });
    }
    return entry;
  };
  const lookup = async (account: CfHostingPoolEntry, domain: string) => {
    const adopted = await adoptExistingZone(fetcher, await resolveToken(account), account.account_id, domain, queryDns);
    if (!adopted.ok) throw adopted.error;
    return adopted.value;
  };
  const writeTerminal = (logPath: string, log: TerminalPurchaseLog): void => {
    const validated = validateTerminalPurchaseLog(log);
    if (!validated.ok) throw validated.error;
    writeLivePurchaseLog(logPath, log);
  };

  const logPathFor = (siteId: string): string => join(networkRoot, siteId, "08-domain", "purchase_log.json");
  const indexPath = join(networkRoot, "09-network", "purchase-index.json");
  const ledgerSiteIds = ledger.sites.map((site) => site.site_id);
  const siteOutcomes: SiteOutcome[] = [];
  const written = new Map<string, "purchased" | "configured">();

  try {
    for (const site of workSet) {
      try {
        if (DOMAIN_READY_STATES.has(site.current_state)) {
          siteOutcomes.push({ site_id: site.site_id, result: "done" });
          continue;
        }
        if (!canTransitionSiteState(site.current_state, "domain_ready")) {
          throw new DomainPurchaseHalt("SATELLITE_ILLEGAL_SITE_TRANSITION", `Site state '${site.current_state}' cannot reach domain_ready.`, { site_id: site.site_id, current_state: site.current_state, target_state: "domain_ready" });
        }
        const logPath = logPathFor(site.site_id);
        const log = readLivePurchaseLog(logPath);
        const domain = site.domain.name;
        if (log !== null && (log.domain !== domain || (site.domain.mode === "existing" && log.approval !== undefined))) {
          throw new DomainPurchaseHalt("PURCHASE_LOG_OCCUPIED", `The live log records ${log.domain}, status ${log.status}, cost ${log.approval?.registration_cost ?? "none"}; the plan names ${domain} (${site.domain.mode} mode). Next: move the log to 08-domain/superseded-${log.domain}-<utc>.json and rerun.`, { site_id: site.site_id, file: logPath, domain: log.domain, status: log.status, planned_domain: domain, mode: site.domain.mode });
        }

        if (site.domain.mode === "existing") {
          const account = accountFor(site.site_id);
          const { zone, propagation } = await lookup(account, domain);
          writeTerminal(logPath, buildAdoptionPurchaseLog({
            purchase_run_id: `domain-ready-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`,
            network_id: ledger.network_id,
            site_id: site.site_id,
            domain,
            account_id: account.account_id,
            account_label: account.cf_hosting_label,
            zone,
            propagation,
            phase_log: [{ phase: "domain-ready", status: "completed", timestamp: now() }],
          }));
          await writeSiteDomainAt(ledgerPath, site.site_id, { mode: "existing", name: domain, status: "configured" }, now());
          await writeSiteStateAt(ledgerPath, site.site_id, "domain_ready", now());
          written.set(site.site_id, "configured");
          siteOutcomes.push({ site_id: site.site_id, result: "done" });
          continue;
        }

        if (log === null) {
          throw new DomainPurchaseHalt("PURCHASE_LOG_MISSING", `No purchase log exists for ${domain}. Next: run scripts/purchase-domains.ts first, then rerun.`, { site_id: site.site_id, file: logPath, step: "run scripts/purchase-domains.ts first" });
        }
        if (log.status === "failed") {
          throw new DomainPurchaseHalt("CF_REGISTRATION_REJECTED", `The last recorded registration for ${domain} failed. Next: review the cause, move 08-domain/purchase_log.json to 08-domain/superseded-${domain}-<utc>.json, run scripts/purchase-domains.ts.`, { site_id: site.site_id, domain, _purchase_run_id: log._purchase_run_id });
        }
        if (log.status === "planned" || log.status === "approved" || log.status === "registering") {
          throw new DomainPurchaseHalt("CF_REGISTRATION_PENDING", `The registration for ${domain} is not confirmed (log status ${log.status}). Next: run scripts/purchase-domains.ts, then rerun.`, { site_id: site.site_id, domain, status: log.status, step: "run scripts/purchase-domains.ts" });
        }
        if (site.domain.status !== "purchased") {
          throw new DomainPurchaseHalt("POST_PURCHASE_VALIDATION_FAILED", "The ledger does not record the domain as purchased. Run scripts/purchase-domains.ts to reconcile the confirmed registration, then rerun.", {
            site_id: site.site_id,
            domain,
            domain_status: site.domain.status,
            step: "run scripts/purchase-domains.ts"
          });
        }
        if (log.status === "registered" || log.status === "zone_ready") {
          const { zone, propagation } = await lookup(poolEntry(log.cf_assigned_hosting_account_id, site.site_id), domain);
          writeTerminal(logPath, {
            ...log,
            status: "domain_ready",
            zone: { branch: "explicit", id: zone.id, name_servers: zone.name_servers },
            propagation_check: propagation,
            phase_log: [...log.phase_log, { phase: "domain-ready", status: "completed", timestamp: now() }],
          });
        }
        await writeSiteStateAt(ledgerPath, site.site_id, "domain_ready", now());
        written.set(site.site_id, "purchased");
        siteOutcomes.push({ site_id: site.site_id, result: "done" });
      } catch (error) {
        if (error instanceof DomainPurchaseHalt) {
          siteOutcomes.push(failedOutcome(site.site_id, error));
          continue;
        }
        if (error instanceof SecretHalt) {
          siteOutcomes.push(failedOutcome(site.site_id, {
            code: error.code,
            message: error.message,
            context: { env_var: error.envVar, remediation: error.remediation }
          }));
          continue;
        }
        throw error;
      }
    }
  } finally {
    rebuildPurchaseIndex(networkRoot, ledger.network_id, ledgerSiteIds, indexPath);
  }

  // D6: re-read every site written this run from disk.
  const ledgerAfter = JSON.parse(await readFile(ledgerPath, "utf8")) as NetworkLedger;
  const index = JSON.parse(await readFile(indexPath, "utf8")) as { sites: Array<{ site_id: string; status: string }> };
  const finalOutcomes = siteOutcomes.map((outcome): SiteOutcome => {
    const domainStatus = written.get(outcome.site_id);
    if (domainStatus === undefined) return outcome;
    const log = readLivePurchaseLog(logPathFor(outcome.site_id));
    const row = ledgerAfter.sites.find((site) => site.site_id === outcome.site_id);
    const valid = log !== null
      && log.status === "domain_ready"
      && validateTerminalPurchaseLog({ ...log, status: "domain_ready" }).ok
      && row?.current_state === "domain_ready"
      && row.domain?.status === domainStatus
      && index.sites.some((entry) => entry.site_id === outcome.site_id && entry.status === "domain_ready");
    return valid
      ? outcome
      : failedOutcome(outcome.site_id, new DomainPurchaseHalt("POST_PURCHASE_VALIDATION_FAILED", `The written log, ledger row or index row for ${outcome.site_id} does not read domain_ready with domain status ${domainStatus}.`, { site_id: outcome.site_id, expected_domain_status: domainStatus }));
  });

  const failed = finalOutcomes.filter((outcome) => outcome.result === "failed");
  if (failed.length > 0) {
    const siteHalts = failed.map((outcome) => `${outcome.site_id}: ${outcome.code ?? "UNKNOWN"}`).join("; ");
    const halt = new DomainPurchaseHalt("NETWORK_INCOMPLETE", `Domain-ready finished with sites lacking a ready domain (${siteHalts}).`, { sites: failed.map((outcome) => outcome.site_id).join(","), pending_count: failed.length, site_halts: siteHalts });
    halt.site_outcomes = finalOutcomes;
    throw halt;
  }
  return { ok: true, site_outcomes: finalOutcomes };
}

interface DomainReadyHandoff {
  $schema?: string;
  id: string;
  inputs?: {
    network_config_path?: string;
    ledger_path?: string;
    network_root?: string;
    site_id?: string;
  };
  outputs?: { log_path?: string };
}

const parseHandoff = async (handoffPath: string): Promise<{ configPath: string; ledgerPath: string; networkRoot: string; siteId?: string; logPath: string; handoffId: string }> => {
  const handoff = await readJsonFile<DomainReadyHandoff>(handoffPath);
  if (handoff.$schema !== "handoff-v1") throw new DomainPurchaseHalt("INVALID_HANDOFF", "expected handoff-v1", {});
  const inputs = handoff.inputs ?? {};
  if (!inputs.network_config_path || !inputs.ledger_path || !inputs.network_root) {
    throw new DomainPurchaseHalt("INVALID_HANDOFF", "missing required inputs: network_config_path, ledger_path, network_root", {});
  }
  if (!handoff.outputs?.log_path) throw new DomainPurchaseHalt("INVALID_HANDOFF", "missing outputs.log_path", {});
  return {
    configPath: resolveRepoPathField(inputs.network_config_path),
    ledgerPath: resolveRepoPathField(inputs.ledger_path),
    networkRoot: resolveRepoPathField(inputs.network_root),
    siteId: inputs.site_id,
    logPath: resolveRepoPathField(handoff.outputs.log_path),
    handoffId: handoff.id,
  };
};

if (import.meta.main) {
  const handoffPath = process.argv[2];
  if (handoffPath === undefined) {
    console.error("usage: domain-ready.ts <handoff.json>");
    process.exit(1);
  }
  const resolved = await parseHandoff(handoffPath);
  try {
    const result = await runDomainReady({
      configPath: resolved.configPath,
      ledgerPath: resolved.ledgerPath,
      networkRoot: resolved.networkRoot,
      siteId: resolved.siteId,
    });
    await writeLogFacts(resolved.logPath, {
      skill: SKILL_NAME,
      outcome: "DONE",
      coverage: { kind: "complete" },
      units: [],
      inventory: [],
      local_plans: [],
    }, JSON.stringify({
      summary: "domain-ready: every planned site is domain_ready",
      site_outcomes: result.site_outcomes,
    }, null, 2), resolved.handoffId);
  } catch (error) {
    const halt = error instanceof DomainPurchaseHalt ? error : null;
    await writeLogFacts(resolved.logPath, {
      skill: SKILL_NAME,
      outcome: "FAILED",
      coverage: { kind: "complete" },
      units: [],
      inventory: [],
      local_plans: [],
    }, JSON.stringify({
      summary: halt === null ? `domain-ready: ${String(error)}` : `domain-ready: ${halt.message}`,
      site_outcomes: halt?.site_outcomes ?? [],
    }, null, 2), resolved.handoffId);
    throw error;
  }
}
