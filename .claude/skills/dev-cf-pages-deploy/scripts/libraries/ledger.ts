import { updateNetworkLedger, type NetworkLedger } from "../../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { canTransitionSiteState, type SiteState } from "../../../../workspaces/seo/satellite-network/lib/site-state";
import { ledgerBuildContract, SITE_RENDER_PHASE, LEGACY_BUILD_PHASE } from "../../../_shared/libraries/build-record";
import { Ledger, SiteLedger } from "./contracts";
import { halt } from "./halt-codes";
import { readJsonFile } from "./atomic-write";

export const readLedger = async (ledgerPath: string): Promise<Ledger> => readJsonFile<Ledger>(ledgerPath);

// D12: renderer-contract sites bind to the latest completed site-render receipt;
// legacy sites bind to the per-site-dom-anonymize output hash. No fallback between contracts.
export const readRecordedOutputHash = (ledger: Ledger, siteId: string): string | null => {
  const phase = ledgerBuildContract(ledger) === "renderer" ? SITE_RENDER_PHASE : LEGACY_BUILD_PHASE;
  return ledger.phase_log
    .filter((entry) => entry.site_id === siteId && entry.phase === phase && entry.status === "completed")
    .at(-1)?.output_hash ?? null;
};

export const findLedgerSite = (ledger: Ledger, siteId: string): SiteLedger => {
  const site = ledger.sites.find((candidate) => candidate.site_id === siteId);
  return site ?? halt("INVALID_HANDOFF", `site not found in ledger: ${siteId}`, "validation/preflight", { site_id: siteId });
};

export const assertTransition = (from: string, to: string): void => {
  if (!canTransitionSiteState(from, to)) halt("LEDGER_ILLEGAL_TRANSITION", `${from} -> ${to}`, "validation/post-deploy", { from, to });
};

export const transitionSite = (ledger: Ledger, siteId: string, to: SiteState, now: string): Ledger => {
  const site = findLedgerSite(ledger, siteId);
  assertTransition(site.current_state, to);
  return {
    ...ledger,
    updated_at: now,
    sites: ledger.sites.map((candidate) =>
      candidate.site_id === siteId
        ? { ...candidate, current_state: to, last_updated_at: now }
        : candidate,
    ),
  };
};

export const updateSite = (ledger: Ledger, siteId: string, patch: Partial<SiteLedger>, now: string): Ledger => ({
  ...ledger,
  updated_at: now,
  sites: ledger.sites.map((candidate) =>
    candidate.site_id === siteId
      ? { ...candidate, ...patch, last_updated_at: now }
      : candidate,
  ),
});

export const appendPhaseLog = (
  ledger: Ledger,
  entry: {
    phase: string;
    site_id: string;
    started_at: string;
    completed_at: string | null;
    status: "started" | "completed" | "failed" | "skipped";
    deliverables: string[];
    error: string | null;
    input_hash?: string;
    output_hash?: string;
    event_type?: string;
  },
  now: string,
): Ledger => ({
  ...ledger,
  updated_at: now,
  phase_log: [
    ...ledger.phase_log,
    {
      phase: entry.phase,
      site_id: entry.site_id,
      started_at: entry.started_at,
      completed_at: entry.completed_at,
      status: entry.status,
      input_hash: entry.input_hash ?? "",
      output_hash: entry.output_hash ?? "",
      deliverables: entry.deliverables,
      error: entry.error,
      ...(entry.event_type !== undefined ? { event_type: entry.event_type } : {}),
    },
  ],
});

// The deploy Ledger contract is a structural subset of NetworkLedger; the schema gate
// inside updateNetworkLedger is what enforces document shape on write.
export const updateLedgerAtomic = async (
  ledgerPath: string,
  mutate: (ledger: Ledger) => Ledger,
): Promise<Ledger> => {
  const next = await updateNetworkLedger(ledgerPath, (ledger) => mutate(ledger as unknown as Ledger) as unknown as NetworkLedger);
  return next as unknown as Ledger;
};
