// purchase-command D15: the billable entry point. It takes the standard
// satellite handoff ({network_config_path, ledger_path, network_root,
// optional site_id}, outputs.log_path) and buys every approved pending
// new-mode domain, exactly as the leaf design reads:
//
// - the ledger's recorded purchase_approval is the sole approval; it is
//   checked before any site spends money (checkPurchaseApproval);
// - immediately before each POST the planned name is rechecked against the
//   live domain-check shape (result.domains[]) and the recorded caps, with
//   prior spend summed from every live purchase log plus 08-domain/
//   superseded-*.json files whose status is not failed;
// - the purchase log is written 'registering' before each POST, so a crash
//   mid-request never loses the spend;
// - reruns read the log: 'registering' reconciles through the status GET,
//   terminal logs only finish the ledger write, 'failed' halts naming its
//   run, and a log naming another domain or account is PURCHASE_LOG_OCCUPIED;
// - 'registered' is written only when the workflow is completed:true, in
//   state 'succeeded', and context.domain_name is the requested name;
// - the command's ledger write is domain.status: purchased; the route runs
//   zone/NS/activation then write-site-state domain_ready (criterion C7(c));
// - the network index is rebuilt from the live logs at the end of each run;
// - one purchase-domains.lock beside the ledger serializes the network.

import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import { writeLogFacts } from "../../../hooks/infrastructure/log-facts";
import { readJsonFile } from "../../dev-cf-pages-deploy/scripts/libraries/atomic-write";
import { resolveSecret } from "../../_shared/libraries/secret-env";
import { ledgerBuildContract } from "../../_shared/libraries/build-record";
import { cloudflareTransport } from "../../_shared/libraries/cf-transport";
import {
  assertValidSatelliteConfig,
  updateNetworkLedger,
  type NetworkLedger,
  type PurchaseApproval,
  type SatelliteNetworkConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { canTransitionSiteState } from "../../../workspaces/seo/satellite-network/lib/site-state";
import type { CfHostingPoolEntry } from "../../dev-cf-pages-deploy/scripts/libraries/contracts";
import {
  DomainPurchaseHalt,
  type SiteOutcome,
  acquirePurchaseLock,
  assertPlannedDomainRegistrable,
  assertPurchaseTotalsWithinCaps,
  assertPurchaseWithinCaps,
  cfApiRequest,
  parseDomainCheckDomains,
  parseRegistrationStatus,
  readLivePurchaseLog,
  rebuildPurchaseIndex,
  registrationSucceeded,
  releasePurchaseLock,
  sumPriorSpend,
  writeLivePurchaseLog,
  type CfApiError,
  type FetchLike,
  type LivePurchaseLog,
  type ParsedRegistrationStatus,
  type PurchaseTotalSelection,
} from "../libraries/domain-purchase-core";
import {
  checkEarlyDomains,
  earlyCheckProblemLines,
  liveLogSiteIds,
  type EarlyCheckInput,
  type EarlyCheckResult,
} from "../libraries/early-check";
import {
  DOMAIN_READY_STATES,
  DOMAIN_READY_STATUSES,
  assignedHostingAccounts,
  checkPurchaseApproval,
  siteDomainReady,
  sitesNeedingPurchase,
} from "../libraries/purchase-approval";

const SKILL_NAME = "dev-cf-domain-purchase";
const POLL_ATTEMPTS = 5;
const POLL_BACKOFF_MS = 15_000;

const realSleep = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export interface RunPurchaseOptions {
  configPath: string;
  ledgerPath: string;
  networkRoot: string;
  siteId?: string;
  fetcher?: FetchLike;
  earlyCheck?: (input: EarlyCheckInput) => Promise<EarlyCheckResult>;
  resolveToken?: (account: CfHostingPoolEntry) => Promise<string>;
  sleep?: (milliseconds: number) => Promise<void>;
  now?: () => string;
}

type PurchaseAttempt = Record<string, unknown>;

type RegistrationOutcome =
  | { kind: "succeeded"; status: ParsedRegistrationStatus; attempts: PurchaseAttempt[] }
  | { kind: "failed"; status: ParsedRegistrationStatus; attempts: PurchaseAttempt[] }
  | { kind: "action_required"; status: ParsedRegistrationStatus; attempts: PurchaseAttempt[] }
  | { kind: "pending"; attempts: PurchaseAttempt[] };

const httpStatus = (error: CfApiError): number => ("status" in error ? error.status : 0);
const errorDetail = (error: CfApiError): string => ("message" in error ? error.message : error.kind);

// The bounded status poll. Every read lands in attempts; non-2xx, transport
// errors, unreadable envelopes and unknown states stay 'registering' until
// the bound is spent, then report pending. Only the recorded success shape
// reports succeeded (criterion 1).
async function pollRegistration(
  fetcher: FetchLike,
  token: string,
  accountId: string,
  domain: string,
  sleep: (milliseconds: number) => Promise<void>,
  now: () => string,
  attempts: PurchaseAttempt[],
): Promise<RegistrationOutcome> {
  const endpoint = `/accounts/${accountId}/registrar/registrations/${encodeURIComponent(domain)}/registration-status`;
  for (let round = 0; round < POLL_ATTEMPTS; round += 1) {
    const reply = await cfApiRequest<unknown>(fetcher, token, accountId, endpoint, "registrar-registration-status", { method: "GET" });
    if (!reply.ok) {
      attempts.push({ kind: "registration-status", at: now(), http_status: httpStatus(reply.error), error: reply.error.kind, response_error: reply.error });
    } else {
      const parsed = parseRegistrationStatus(reply.value);
      attempts.push({ kind: "registration-status", at: now(), raw_reply: reply.value, ...(parsed.ok ? { reply_state: parsed.value.state } : { error: "CF_REPLY_UNREADABLE" }) });
      if (parsed.ok) {
        if (registrationSucceeded(parsed.value, domain)) {
          return { kind: "succeeded", status: parsed.value, attempts };
        }
        if (parsed.value.state === "failed") {
          return { kind: "failed", status: parsed.value, attempts };
        }
        if (parsed.value.state === "action_required") {
          return { kind: "action_required", status: parsed.value, attempts };
        }
      }
    }
    if (round + 1 < POLL_ATTEMPTS) await sleep(POLL_BACKOFF_MS);
  }
  return { kind: "pending", attempts };
}

// renewal-at-approval Q2: one constant is the whole auto-renew ask. The
// POST body sends it and every registration_response the run writes
// records it, so the logged request always equals what was sent.
const REGISTRATION_AUTO_RENEW = true;

const registrationResponse = (terminalStatus: 'succeeded' | 'failed' | 'action_required' | 'timeout', attempts: PurchaseAttempt[]): NonNullable<LivePurchaseLog['registration_response']> => ({
  terminal_status: terminalStatus,
  attempts,
  auto_renew_requested: REGISTRATION_AUTO_RENEW,
});

// Map a poll outcome to the log and the run outcome. 'registered' and
// 'failed' rewrite the log; pending and action_required leave the log
// 'registering' (updated in place with attempts) and throw their codes.
function settleOutcome(
  outcome: RegistrationOutcome,
  log: LivePurchaseLog,
  logPath: string,
  now: () => string,
): "registered" {
  if (outcome.kind === "succeeded") {
    writeLivePurchaseLog(logPath, {
      ...log,
      status: "registered",
      registration_response: registrationResponse("succeeded", outcome.attempts),
      phase_log: [...log.phase_log, { phase: "register", status: "completed", timestamp: now() }],
    });
    return "registered";
  }
  if (outcome.kind === "failed") {
    const error = outcome.status.error;
    writeLivePurchaseLog(logPath, {
      ...log,
      status: "failed",
      registration_response: registrationResponse("failed", outcome.attempts),
      phase_log: [...log.phase_log, { phase: "register", status: "failed", timestamp: now(), halt_reason: "CF_REGISTRATION_REJECTED" }],
    });
    const cause = [error?.code, error?.message].filter((part): part is string => typeof part === "string" && part.length > 0).join(": ");
    throw new DomainPurchaseHalt("CF_REGISTRATION_REJECTED", `The registrar workflow for ${log.domain} failed.${cause.length > 0 ? ` Cause: ${cause}.` : ""} The remaining sites of this run were not run. Next: review the cause, move 08-domain/purchase_log.json to 08-domain/superseded-${log.domain}-<utc>.json, rerun.`, { site_id: log.site_id, domain: log.domain, error_code: error?.code ?? "", _purchase_run_id: log._purchase_run_id });
  }
  if (outcome.kind === "action_required") {
    const action = typeof outcome.status.context.action === "string" ? outcome.status.context.action : "";
    writeLivePurchaseLog(logPath, {
      ...log,
      registration_response: registrationResponse("action_required", outcome.attempts),
      phase_log: [...log.phase_log, { phase: "register", status: "failed", timestamp: now(), halt_reason: "CF_REGISTRATION_ACTION_REQUIRED" }],
    });
    throw new DomainPurchaseHalt("CF_REGISTRATION_ACTION_REQUIRED", `The registrar workflow for ${log.domain} needs operator action${action ? `: ${action}` : ""}.`, { site_id: log.site_id, domain: log.domain, action });
  }
  writeLivePurchaseLog(logPath, {
    ...log,
    registration_response: registrationResponse("timeout", outcome.attempts),
    phase_log: [...log.phase_log, { phase: "register", status: "failed", timestamp: now(), halt_reason: "CF_REGISTRATION_PENDING" }],
  });
  const last = outcome.attempts.at(-1);
  throw new DomainPurchaseHalt("CF_REGISTRATION_PENDING", `The registration request for ${log.domain} is unconfirmed; the log stays registering and the next run reconciles it.`, { site_id: log.site_id, domain: log.domain, last_raw_state: String(last?.reply_state ?? last?.error ?? "unknown") });
}

// The recorded cause of a 'failed' log: the newest attempt whose raw reply
// parses to state 'failed' carries the registrar's error object. Attempts
// that do not parse are skipped; a log with no failed read reports null.
function readFailedCause(log: LivePurchaseLog): { code: string | null; message: string | null } | null {
  const attempts = log.registration_response?.attempts ?? [];
  for (let index = attempts.length - 1; index >= 0; index -= 1) {
    const parsed = parseRegistrationStatus(attempts[index].raw_reply);
    if (parsed.ok && parsed.value.state === "failed") return parsed.value.error;
  }
  return null;
}

function failedOutcome(siteId: string, halt: DomainPurchaseHalt): SiteOutcome {
  return { site_id: siteId, result: "failed", code: halt.code, message: halt.message, context: halt.context };
}

// Reconcile a live 'registering' log: the POST already happened on an earlier
// run, so the status GET is the only call. A failed or unreadable first read
// halts pending immediately (the request is unconfirmed; do not re-bill).
async function reconcileRegistering(
  log: LivePurchaseLog,
  logPath: string,
  fetcher: FetchLike,
  token: string,
  sleep: (milliseconds: number) => Promise<void>,
  now: () => string,
): Promise<"registered"> {
  const endpoint = `/accounts/${log.cf_assigned_hosting_account_id}/registrar/registrations/${encodeURIComponent(log.domain)}/registration-status`;
  const first = await cfApiRequest<unknown>(fetcher, token, log.cf_assigned_hosting_account_id, endpoint, "registrar-registration-status", { method: "GET" });
  const attempts: PurchaseAttempt[] = [...(log.registration_response?.attempts ?? [])];
  if (!first.ok) {
    attempts.push({ kind: "registration-status", at: now(), http_status: httpStatus(first.error), error: first.error.kind, response_error: first.error });
    return settleOutcome({ kind: "pending", attempts }, log, logPath, now);
  }
  const parsed = parseRegistrationStatus(first.value);
  attempts.push({ kind: "registration-status", at: now(), raw_reply: first.value, ...(parsed.ok ? { reply_state: parsed.value.state } : { error: "CF_REPLY_UNREADABLE" }) });
  if (!parsed.ok) {
    return settleOutcome({ kind: "pending", attempts }, log, logPath, now);
  }
  if (parsed.value.state === "succeeded" && registrationSucceeded(parsed.value, log.domain)) {
    return settleOutcome({ kind: "succeeded", status: parsed.value, attempts }, log, logPath, now);
  }
  if (parsed.value.state === "failed") {
    return settleOutcome({ kind: "failed", status: parsed.value, attempts }, log, logPath, now);
  }
  if (parsed.value.state === "action_required") {
    return settleOutcome({ kind: "action_required", status: parsed.value, attempts }, log, logPath, now);
  }
  const outcome = await pollRegistration(fetcher, token, log.cf_assigned_hosting_account_id, log.domain, sleep, now, attempts);
  return settleOutcome(outcome, log, logPath, now);
}

export async function runPurchase(options: RunPurchaseOptions): Promise<{ ok: true; unready: string[]; site_outcomes: SiteOutcome[] }> {
  const { configPath, ledgerPath, networkRoot } = options;
  const fetcher: FetchLike = options.fetcher ?? (cloudflareTransport().fetch as unknown as FetchLike);
  const resolveToken = options.resolveToken ?? (async (account: CfHostingPoolEntry) => resolveSecret(account.api_token_env));
  const sleep = options.sleep ?? realSleep;
  const now = options.now ?? (() => new Date().toISOString());

  const configParsed = await readJsonFile<unknown>(configPath);
  assertValidSatelliteConfig(configParsed, configPath);
  const config: SatelliteNetworkConfig = configParsed;
  const ledger = JSON.parse(await readFile(ledgerPath, "utf8")) as NetworkLedger;

  // D12: the command serves only the renderer contract.
  try {
    if (ledgerBuildContract(ledger as NetworkLedger & { _schema_version: '0.3.0' | '0.4.0' }) !== "renderer") {
      throw new DomainPurchaseHalt("PURCHASE_LEGACY_CONTRACT", `The ledger build contract for schema ${String(ledger._schema_version)} has no purchase lane; the purchase command serves the renderer contract only.`, { file: ledgerPath, schema_version: String(ledger._schema_version) });
    }
  } catch (error) {
    if (error instanceof DomainPurchaseHalt) throw error;
    throw new DomainPurchaseHalt("PURCHASE_LEGACY_CONTRACT", `The ledger schema version ${String(ledger._schema_version)} has no purchase lane; the purchase command serves the renderer contract only.`, { file: ledgerPath, schema_version: String(ledger._schema_version) });
  }

  const needing = sitesNeedingPurchase(ledger, config);
  const workSet = options.siteId === undefined ? needing : needing.filter((site) => site.site_id === options.siteId);
  if (options.siteId !== undefined && workSet.length === 0) {
    throw new DomainPurchaseHalt("SATELLITE_SITE_NOT_FOUND", `No site '${options.siteId}' carries a planned domain on this ledger.`, { site_id: options.siteId, network_id: ledger.network_id });
  }

  const indexPath = join(networkRoot, "09-network", "purchase-index.json");
  const ledgerSiteIds = ledger.sites.map((site) => site.site_id);
  const markPurchased = async (siteId: string): Promise<void> => {
    await updateNetworkLedger(ledgerPath, (current) => ({
      ...current,
      sites: current.sites.map((row) =>
        row.site_id === siteId && row.domain !== null && !DOMAIN_READY_STATUSES.has(row.domain.status)
          ? { ...row, domain: { ...row.domain, status: "purchased" as const }, last_updated_at: now() }
          : row),
      updated_at: now(),
    }));
  };

  if (workSet.length === 0) {
    rebuildPurchaseIndex(networkRoot, ledger.network_id, ledgerSiteIds, indexPath);
    return { ok: true, unready: [], site_outcomes: [] };
  }

  // Whether any site still needs purchase work decides the approval read:
  // an all-ready surface exits without one (no approval demanded for a fully
  // ready network).
  const anyUnready = workSet.some((site) => !siteDomainReady(site));
  let approval: PurchaseApproval | null = null;
  if (anyUnready) {
    const approvalCheck = checkPurchaseApproval(ledger.purchase_approval ?? null, ledger, config);
    if (!approvalCheck.ok) throw approvalCheck.error;
    approval = approvalCheck.value;
  }

  // The assigned-account map is built lazily so an all-ready surface never
  // demands a hosting pool it does not need.
  let accounts: Map<string, CfHostingPoolEntry> | null = null;
  const accountFor = (siteId: string): CfHostingPoolEntry => {
    accounts ??= assignedHostingAccounts(config, ledger, needing.map((site) => site.site_id));
    return accounts.get(siteId) as CfHostingPoolEntry;
  };
  const tokenForLog = async (log: LivePurchaseLog): Promise<string> => {
    const entry = (config.infrastructure?.cf_hosting_pool ?? []).find((pool) => pool.account_id === log.cf_assigned_hosting_account_id);
    if (entry === undefined) {
      throw new DomainPurchaseHalt("PURCHASE_ACCOUNT_UNASSIGNED", "The purchase log names a hosting account outside the configured pool.", { site_id: log.site_id, account_id: log.cf_assigned_hosting_account_id });
    }
    return resolveToken(entry);
  };

  const lockPath = join(dirname(ledgerPath), "purchase-domains.lock");
  const siteOutcomes: SiteOutcome[] = [];
  // D17/route halts list: run-scoped halts stop the run and surface with
  // their own code; every other halt is site-scoped, recorded per site, and
  // surfaces only through the NETWORK_INCOMPLETE aggregate.
  const RUN_SCOPED_HALTS: ReadonlySet<string> = new Set([
    "PURCHASE_LEGACY_CONTRACT",
    "PURCHASE_APPROVAL_MISSING",
    "PURCHASE_APPROVAL_STALE",
    "PURCHASE_LOCK_HELD",
    "PURCHASE_LOG_INVALID",
    "PURCHASE_LOG_MISSING",
    "PURCHASE_LOG_OCCUPIED",
    "PURCHASE_COST_UNKNOWN",
    "CF_BILLING_CURRENCY_MISMATCH",
    "CF_REGISTRATION_REJECTED",
    "NETWORK_TOTAL_SPEND_CAP_EXCEEDED",
    "SATELLITE_ILLEGAL_SITE_TRANSITION",
    "PURCHASE_CAPS_MISSING",
  ]);
  let thrown: unknown;
  let rebuildErr: unknown;
  acquirePurchaseLock(lockPath, now);
  try {
    // preflight-before-spend: when the work set holds a pending new-mode
    // site, availability and the caps totals are verified once before the
    // first billable call; every halt lands here with the whole work set
    // not_run on site_outcomes.
    const pendingNew = workSet.some((site) => !siteDomainReady(site) && site.domain.mode === "new");
    if (pendingNew) {
      try {
        if (approval === null || approval.max_network_spend === undefined || approval.max_account_spend === undefined) {
          throw new DomainPurchaseHalt("PURCHASE_CAPS_MISSING", "Recorded purchase approval carries no spend caps for a new-mode purchase.", {});
        }
        const earlyCheck = options.earlyCheck ?? ((input: EarlyCheckInput) => checkEarlyDomains(input, { fetcher, expectedCurrency: approval.currency }));
        const early = await earlyCheck({ ledger, config, liveLogSiteIds: liveLogSiteIds(networkRoot, ledger, config), siteId: options.siteId });
        if (!early.ok) {
          throw new DomainPurchaseHalt("EARLY_CHECK_FAILED", earlyCheckProblemLines(early.problems, "manual").join(" "), { problems: early.problems.length });
        }
        const selections: PurchaseTotalSelection[] = early.verified.flatMap((row) =>
          row.site_ids.map((siteId) => {
            const account = accountFor(siteId) as CfHostingPoolEntry | undefined;
            if (account === undefined) {
              throw new DomainPurchaseHalt("PURCHASE_ACCOUNT_UNASSIGNED", "No Cloudflare hosting pool entry can serve this verified site.", { site_id: siteId, network_id: ledger.network_id });
            }
            return { site_id: siteId, account_id: account.account_id, registration_cost: row.registration_cost, renewal_cost: row.renewal_cost, currency: row.currency };
          }));
        const totals = assertPurchaseTotalsWithinCaps(selections, sumPriorSpend(networkRoot, ledgerSiteIds, approval.currency), { max_network_spend: approval.max_network_spend, max_account_spend: approval.max_account_spend });
        if (!totals.ok) throw totals.error;
      } catch (error) {
        if (error instanceof DomainPurchaseHalt) {
          for (const site of workSet) {
            siteOutcomes.push({ site_id: site.site_id, result: "not_run" });
          }
          error.site_outcomes = [...siteOutcomes];
        }
        throw error;
      }
    }
    for (const site of workSet) {
      try {
        const logPath = join(networkRoot, site.site_id, "08-domain", "purchase_log.json");
        const log = readLivePurchaseLog(logPath);

        if (siteDomainReady(site) && DOMAIN_READY_STATES.has(site.current_state)) {
          // The site sits past the purchase phase entirely: ready, done, and
          // owed nothing but a skip (a missing log is downstream history).
          siteOutcomes.push({ site_id: site.site_id, result: "done" });
          continue;
        }

        if (!canTransitionSiteState(site.current_state, "domain_ready")) {
          throw new DomainPurchaseHalt("SATELLITE_ILLEGAL_SITE_TRANSITION", `Site state '${site.current_state}' cannot reach domain_ready, so the purchase would strand spend.`, { site_id: site.site_id, current_state: site.current_state, target_state: "domain_ready" });
        }

        const account = accountFor(site.site_id);
        if (log !== null && (log.domain !== site.domain.name || (log.status !== "failed" && log.cf_assigned_hosting_account_id !== account.account_id))) {
          const step: string = log.domain !== site.domain.name
            ? `move the log to 08-domain/superseded-${log.domain}-<utc>.json and rerun; its non-failed cost remains counted on ${log.cf_assigned_hosting_account_id}`
            : `keep the log, restore the site's assignment to ${log.cf_assigned_hosting_account_id} through its ledger label or config override, and rerun; if approval names ${account.account_id}, re-approve at the gate first`;
          throw new DomainPurchaseHalt("PURCHASE_LOG_OCCUPIED", `The live log records ${log.domain} on ${log.cf_assigned_hosting_account_id}, status ${log.status}, cost ${log.approval?.registration_cost ?? "unknown"}; the plan names ${site.domain.name} on ${account.account_id}. Next: ${step}.`, {
            site_id: site.site_id,
            file: logPath,
            domain: log.domain,
            cf_assigned_hosting_account_id: log.cf_assigned_hosting_account_id,
            assigned_account_id: account.account_id,
            status: log.status,
            registration_cost: log.approval?.registration_cost ?? "unknown",
            step,
          });
        }

        if (site.domain.mode === "existing") {
          // C3: existing-mode adoption stays in adoptExistingZone; this
          // command only finishes the ledger write for an already-adopted
          // site and never POSTs for it.
          if (log !== null && log.status === "domain_ready" && log.zone?.branch === "adopted") {
            await markPurchased(site.site_id);
          }
          siteOutcomes.push({ site_id: site.site_id, result: "done" });
          continue;
        }

        if (log !== null) {
          if (log.status === "failed") {
            // D3/D4: a stale 'failed' log is site-scoped: this site is
            // recorded failed with the cause read back from the log, and
            // the rest of the run proceeds.
            const cause = readFailedCause(log);
            const causeText = [cause?.code, cause?.message].filter((part): part is string => typeof part === "string" && part.length > 0).join(": ");
            const halt = new DomainPurchaseHalt("CF_REGISTRATION_REJECTED", `The last recorded registration run for ${log.domain} failed and the log was not superseded. ${causeText.length > 0 ? causeText : "cause not recorded in this log"}. Next: review the cause, move 08-domain/purchase_log.json to 08-domain/superseded-${log.domain}-<utc>.json, rerun.`, { site_id: site.site_id, domain: log.domain, error_code: cause?.code ?? "", _purchase_run_id: log._purchase_run_id });
            siteOutcomes.push(failedOutcome(site.site_id, halt));
            continue;
          }
          if (log.status === "registered" || log.status === "zone_ready" || log.status === "domain_ready") {
            await markPurchased(site.site_id);
            siteOutcomes.push({ site_id: site.site_id, result: "done" });
            continue;
          }
          if (log.status === "registering") {
            const token = await tokenForLog(log);
            await reconcileRegistering(log, logPath, fetcher, token, sleep, now);
            await markPurchased(site.site_id);
            siteOutcomes.push({ site_id: site.site_id, result: "done" });
            continue;
          }
          // 'planned'/'approved' logs are pre-POST artifacts; the fresh path
          // overwrites them after the same preconditions.
        } else if (DOMAIN_READY_STATUSES.has(site.domain.status)) {
          // A purchased/configured site that failed siteDomainReady is a
          // contradictory record; apply the missing-log rule.
          throw new DomainPurchaseHalt("PURCHASE_LOG_MISSING", `The ledger records ${site.domain.name} as purchased/configured but no purchase log exists.`, { site_id: site.site_id, file: logPath, step: "restore the purchase log (or write one with the invoiced approval.registration_cost) and rerun" });
        }

        if (approval === null) {
          throw new DomainPurchaseHalt("PURCHASE_APPROVAL_MISSING", "A pending new-mode site has no recorded purchase approval.", { site_id: site.site_id });
        }
        if (approval.max_network_spend === undefined || approval.max_account_spend === undefined) {
          throw new DomainPurchaseHalt("PURCHASE_CAPS_MISSING", "Recorded purchase approval carries no spend caps for a new-mode purchase.", { site_id: site.site_id });
        }

        const domain = site.domain.name;
        const token = await resolveToken(account);

        // Immediately before the POST: the live domain-check shape decides,
        // then the caps step against spend summed from every purchase log.
        const check = await cfApiRequest<unknown>(fetcher, token, account.account_id, `/accounts/${account.account_id}/registrar/domain-check`, "registrar-domain-check", { method: "POST", body: JSON.stringify({ domains: [domain] }) });
        if (!check.ok) {
          throw new DomainPurchaseHalt(check.error.kind === "network-error" ? "CF_REGISTRATION_NETWORK_FAILURE" : "CF_REGISTRAR_OUTAGE", `Registrar domain-check for ${domain} failed (${errorDetail(check.error)}).`, { site_id: site.site_id, domain, account_id: account.account_id, http_status: httpStatus(check.error) });
        }
        const entry = parseDomainCheckDomains(check.value).find((candidate) => candidate.name === domain);
        if (entry === undefined) {
          throw new DomainPurchaseHalt("PLANNED_DOMAIN_UNAVAILABLE", `The domain-check reply does not name the planned domain ${domain}.`, { site_id: site.site_id, domain, reason: "absent_from_reply" });
        }
        const registrable = assertPlannedDomainRegistrable(site.site_id, entry, approval.currency);
        if (!registrable.ok) throw registrable.error;
        const quote = registrable.value;

        const prior = sumPriorSpend(networkRoot, ledgerSiteIds, approval.currency);
        const capped = assertPurchaseWithinCaps(prior, quote, account.account_id, { max_network_spend: approval.max_network_spend, max_account_spend: approval.max_account_spend });
        if (!capped.ok) throw capped.error;

        // The spend record lands before the POST: status registering with
        // the quoted cost, so a crash mid-request never bills invisibly.
        const runId = `purchase-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;
        const liveLog: LivePurchaseLog = {
          ...(log ?? {
            _schema_version: "1.0.0" as const,
            network_id: ledger.network_id,
            site_id: site.site_id,
            domain,
            cf_assigned_hosting_account_id: account.account_id,
            cf_assigned_hosting_account_label: account.cf_hosting_label,
            slug_type: "operator-supplied" as const,
          }),
          _purchase_run_id: runId,
          status: "registering",
          approval: {
            approved_at: approval.approved_at,
            approved_by: `gate:${approval.gate_handoff_id}`,
            registration_cost: quote.registration_cost,
            renewal_cost: quote.renewal_cost,
            currency: quote.currency,
          },
          phase_log: [...(log?.phase_log ?? []), { phase: "register", status: "started" as const, timestamp: now() }],
        };
        writeLivePurchaseLog(logPath, liveLog);

        // One POST, no retry: the request is unconfirmed after any failure,
        // and the status poll — not a second POST — decides what happened.
        const attempts: PurchaseAttempt[] = [...(liveLog.registration_response?.attempts ?? [])];
        const post = await cfApiRequest<unknown>(fetcher, token, account.account_id, `/accounts/${account.account_id}/registrar/registrations`, "registrar-registration", { method: "POST", body: JSON.stringify({ domain_name: domain, auto_renew: REGISTRATION_AUTO_RENEW }) });
        if (post.ok) {
          const parsed = parseRegistrationStatus(post.value);
          attempts.push({
            kind: "registration-post",
            at: now(),
            raw_reply: post.value,
            ...(parsed.ok ? { reply_state: parsed.value.state } : { error: "CF_REPLY_UNREADABLE" }),
          });

        } else {
          attempts.push({ kind: "registration-post", at: now(), http_status: httpStatus(post.error), error: post.error.kind, response_error: post.error });
        }
        const outcome = await pollRegistration(fetcher, token, account.account_id, domain, sleep, now, attempts);
        settleOutcome(outcome, liveLog, logPath, now);
        await markPurchased(site.site_id);
        siteOutcomes.push({ site_id: site.site_id, result: "done" });
      } catch (error) {
        if (error instanceof DomainPurchaseHalt) {
          if (RUN_SCOPED_HALTS.has(error.code)) {
            // Run-scoped: record this site's failure, mark the rest not_run,
            // carry every outcome on the halt, and stop the run now.
            siteOutcomes.push(failedOutcome(site.site_id, error));
            for (const rest of workSet.slice(workSet.indexOf(site) + 1)) {
              siteOutcomes.push({ site_id: rest.site_id, result: "not_run" });
            }
            error.site_outcomes = [...siteOutcomes];
            throw error;
          }
          siteOutcomes.push(failedOutcome(site.site_id, error));
          continue;
        }
        throw error;
      }
    }
  } catch (error) {
    thrown = error;
    throw error;
  } finally {
    releasePurchaseLock(lockPath);
    // D16: the index is rebuilt from the live logs at the end of every run,
    // so a corrupt log surfaces PURCHASE_LOG_INVALID naming its file. An
    // in-flight error keeps its own outcomes and still reports a distinct
    // rebuild failure; a rebuild failure alone surfaces unchanged.
    try {
      rebuildPurchaseIndex(networkRoot, ledger.network_id, ledgerSiteIds, indexPath);
    } catch (error) {
      if (thrown === undefined) {
        rebuildErr = error;
      } else if (thrown instanceof DomainPurchaseHalt) {
        thrown.context.purchase_index_error = `${indexPath}: ${String(error)}`;
        thrown.message += ` The purchase index rebuild also failed: ${indexPath}: ${String(error)}.`;
      } else if (thrown instanceof Error) {
        (thrown as Error & { cause?: unknown }).cause = error;
      }
    }
  }
  if (rebuildErr !== undefined) {
    throw rebuildErr;
  }

  const unready = siteOutcomes.filter((o) => o.result === "failed").map((o) => o.site_id);
  if (unready.length > 0) {
    const siteHalts = siteOutcomes.filter((o) => o.result === "failed").map((o) => {
      const errorCode = typeof o.context?.error_code === "string" && o.context.error_code.length > 0 ? ` (${o.context.error_code})` : "";
      return `${o.site_id}: ${o.code ?? "UNKNOWN"}${errorCode}`;
    }).join("; ");
    const halt = new DomainPurchaseHalt("NETWORK_INCOMPLETE", `Purchase finished with sites lacking a ready domain (${siteHalts}).`, { sites: unready.join(","), pending_count: unready.length, site_halts: siteHalts });
    halt.site_outcomes = siteOutcomes;
    throw halt;
  }
  return { ok: true, unready: [], site_outcomes: siteOutcomes };
}

interface PurchaseHandoff {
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
  const handoff = await readJsonFile<PurchaseHandoff>(handoffPath);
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
    console.error("usage: purchase-domains.ts <handoff.json>");
    process.exit(1);
  }
  const resolved = await parseHandoff(handoffPath);
  try {
    const result = await runPurchase({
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
      summary: `purchased all approved pending domains; unready: ${result.unready.join(",") || "none"}`,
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
      summary: halt === null ? String(error) : halt.message,
      site_outcomes: halt?.site_outcomes ?? [],
    }, null, 2), resolved.handoffId);
    throw error;
  }
}
