import { mkdir, rm } from "fs/promises";
import ledgerSchema from "../../../../workspaces/seo/satellite-network/schemas/ledger.schema.json";
import { canTransitionSiteState, type SiteState } from "../../../../workspaces/seo/satellite-network/lib/site-state";
import { Ledger, SiteLedger } from "./contracts";
import { halt } from "./halt-codes";
import { readJsonFile, writeJsonAtomic } from "./atomic-write";

export const readLedger = async (ledgerPath: string): Promise<Ledger> => readJsonFile<Ledger>(ledgerPath);
const upgradeLedgerForWrite = (ledger: Ledger): Ledger => ({ ...ledger, _schema_version: "0.3.0" });

export const readRecordedOutputHash = (ledger: Ledger, siteId: string): string | null =>
  ledger.phase_log
    .filter((entry) => entry.site_id === siteId && entry.phase === "per-site-dom-anonymize" && entry.status === "completed")
    .at(-1)?.output_hash ?? null;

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

const withLedgerLock = async <T>(ledgerPath: string, work: () => Promise<T>): Promise<T> => {
  const lockPath = `${ledgerPath}.lock`;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      await mkdir(lockPath, { recursive: false });
      try {
        return await work();
      } finally {
        await rm(lockPath, { recursive: true, force: true });
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      await Bun.sleep(50 * (attempt + 1));
    }
  }
  halt("LEDGER_ILLEGAL_TRANSITION", "ledger lock acquisition timed out", "validation/post-deploy", { ledger_path: ledgerPath });
  throw new Error("unreachable");
};

export const updateLedgerAtomic = async (
  ledgerPath: string,
  mutate: (ledger: Ledger) => Ledger,
): Promise<Ledger> =>
  withLedgerLock(ledgerPath, async () => {
    const next = upgradeLedgerForWrite(mutate(upgradeLedgerForWrite(await readLedger(ledgerPath))));
    await writeJsonAtomic(ledgerPath, next, ledgerSchema);
    return next;
  });
