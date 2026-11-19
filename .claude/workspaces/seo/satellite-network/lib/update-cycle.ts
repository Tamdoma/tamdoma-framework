import type { NetworkLedger } from '../scripts/satellite-ledger';

export type UpdateIdea =
  | { kind: 'new_article'; idea_id: string; subject: string; title: string; slug: string; page_kind: 'article'; group: string; rationale: string }
  | { kind: 'new_article'; idea_id: string; subject: string; title: string; slug: string; page_kind: 'blog_post'; group: null; rationale: string }
  | { kind: 'refresh'; idea_id: string; slug: string; source_body_sha256: string; angle: string; rationale: string }
  | { kind: 'internal_link'; idea_id: string; slug: string; source_body_sha256: string; target_slug: string; anchor_text_options: string[] }
  | { kind: 'outbound_authority'; idea_id: string; slug: string; source_body_sha256: string; target_url: string; anchor_text_options: string[] }
  | { kind: 'dilutor_refresh'; idea_id: string; replace_url: string; candidate_urls: string[]; slugs?: string[] };
export type RejectReason = 'SOURCE_MISSING' | 'SOURCE_CHANGED' | 'TITLE_COLLISION' | 'NO_REPLACEMENT_CHOSEN';
export type IdeaOutcome =
  | { status: 'pending' }
  | { status: 'applied'; slugs: string[]; dilutor_url: string | null }
  | { status: 'rejected'; reason: RejectReason; detail: string };
export interface CycleIdea {
  idea: UpdateIdea;
  outcome: IdeaOutcome;
  planned_slug: string | null;
}
interface CycleSiteBase {
  site_id: string;
  suggestions_sha256: string;
  ideas: CycleIdea[];
  state: 'open' | 'deployed' | 'discarded';
}
// deployed entries carry the recorded baseline pair; a never-deployed site carries baseline: 'none' and no hashes
export type CycleSite =
  | (CycleSiteBase & { baseline_revision: string; baseline_dist_tree_hash: string })
  | (CycleSiteBase & { baseline: 'none' });
// One network-level dead-URL record; predeploy-dilutor-swap is the only
// writer. cycle_id is the last cycle's id when any of its sites is open,
// else null (a first-run withdrawal precedes any cycle).
export interface WithdrawnDilutor {
  url: string;
  withdrawn_at: string;
  cycle_id: string | null;
}

// Appends the URL to the ledger's withdrawn_dilutors, deduplicated by url,
// and drops the URL's dilutor_attestations row in the same write.
// Returns the same ledger object when the URL is already listed so a rerun
// write lands byte-identical. Creates no cycle.
export function appendWithdrawal(ledger: NetworkLedger, url: string, nowIso: string): NetworkLedger {
  const listed = ledger.withdrawn_dilutors ?? [];
  if (listed.some((entry) => entry.url === url)) return ledger;
  const last = lastCycle(ledger);
  const cycle_id = last !== null && last.sites.some((site) => site.state === 'open') ? last.cycle_id : null;
  return {
    ...ledger,
    withdrawn_dilutors: [...listed, { url, withdrawn_at: nowIso, cycle_id }],
    ...(ledger.dilutor_attestations !== undefined
      ? { dilutor_attestations: ledger.dilutor_attestations.filter((row) => row.url !== url) }
      : {})
  };
}

export interface DrainedIdea {
  idea_id: string;
  replace_url: string;
  lost: string[];
  remaining: string[];
  slugs?: string[];
}

// Removes the withdrawn URLs from the site's pending dilutor_refresh
// candidate lists; drained records every entry that lost at least one URL
// (remaining may be []). Returns the same site object when nothing drains.
export function drainPendingIdeaUrls(site: CycleSite, withdrawn: ReadonlySet<string>): { site: CycleSite; drained: DrainedIdea[] } {
  const drained: DrainedIdea[] = [];
  const ideas = site.ideas.map((entry) => {
    if (entry.idea.kind !== 'dilutor_refresh' || entry.outcome.status !== 'pending') return entry;
    const lost = entry.idea.candidate_urls.filter((url) => withdrawn.has(url));
    if (lost.length === 0) return entry;
    const remaining = entry.idea.candidate_urls.filter((url) => !withdrawn.has(url));
    drained.push({ idea_id: entry.idea.idea_id, replace_url: entry.idea.replace_url, lost, remaining, slugs: entry.idea.slugs });
    return { ...entry, idea: { ...entry.idea, candidate_urls: remaining } };
  });
  return drained.length === 0 ? { site, drained } : { site: { ...site, ideas }, drained };
}

export interface GateIntent {
  recorded_at: string;
  reason: string;
  discard_sites: string[];
  halt_sites: string[];
  sites: { site_id: string; build_record_hash: string; dist_tree_hash: string }[];
}
export interface UpdateCycle { cycle_id: string; opened_at: string; sites: CycleSite[]; gate_intent: GateIntent | null }
// stored as the ledger's top-level update_cycles: UpdateCycle[], oldest first

function halt(code: string, detail: string): never {
  throw new Error(`HALT: ${code}: ${detail}`);
}

function cycles(ledger: { sites: unknown; update_cycles?: unknown }): UpdateCycle[] {
  return (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
}

function withCycles(ledger: NetworkLedger, next: UpdateCycle[]): NetworkLedger {
  return { ...ledger, update_cycles: next };
}

function lastCycle(ledger: { sites: unknown; update_cycles?: unknown }): UpdateCycle | null {
  const list = cycles(ledger);
  return list.length === 0 ? null : list[list.length - 1];
}

function updateCycle(ledger: NetworkLedger, cycleId: string, update: (cycle: UpdateCycle) => UpdateCycle): NetworkLedger {
  const list = cycles(ledger);
  const index = list.findIndex((cycle) => cycle.cycle_id === cycleId);
  if (index < 0) halt('UPDATE_CYCLE_NOT_FOUND', `cycle=${cycleId}`);
  return withCycles(ledger, list.map((cycle, at) => (at === index ? update(cycle) : cycle)));
}

export function updateOpenSite(
  ledger: NetworkLedger,
  cycleId: string,
  siteId: string,
  update: (site: CycleSite) => CycleSite
): NetworkLedger {
  return updateCycle(ledger, cycleId, (cycle) => {
    const index = cycle.sites.findIndex((site) => site.site_id === siteId);
    if (index < 0 || cycle.sites[index].state !== 'open') halt('UPDATE_CYCLE_NOT_FOUND', `cycle=${cycleId} site=${siteId}`);
    return { ...cycle, sites: cycle.sites.map((site, at) => (at === index ? update(site) : site)) };
  });
}

function updateIdea(
  ledger: NetworkLedger,
  cycleId: string,
  siteId: string,
  ideaId: string,
  update: (entry: CycleIdea) => CycleIdea
): NetworkLedger {
  return updateOpenSite(ledger, cycleId, siteId, (site) => {
    const index = site.ideas.findIndex((entry) => entry.idea.idea_id === ideaId);
    if (index < 0) halt('UPDATE_CYCLE_NOT_FOUND', `cycle=${cycleId} site=${siteId} idea=${ideaId}`);
    return { ...site, ideas: site.ideas.map((entry, at) => (at === index ? update(entry) : entry)) };
  });
}

// no cycle: every config site in config order; else the last cycle's open sites in config order ([] when none)
export function affectedSites(ledger: { sites: unknown; update_cycles?: unknown }, config: { sites: Array<{ site_id: string }> }): string[] {
  const last = lastCycle(ledger);
  if (last === null) return config.sites.map((site) => site.site_id);
  const openIds = new Set(last.sites.filter((site) => site.state === 'open').map((site) => site.site_id));
  return config.sites.map((site) => site.site_id).filter((id) => openIds.has(id));
}

// the recorded baseline for a deployed entry, null for a never-deployed site
export function cycleBaseline(site: CycleSite): { revision: string; dist_tree_hash: string } | null {
  return 'baseline' in site ? null : { revision: site.baseline_revision, dist_tree_hash: site.baseline_dist_tree_hash };
}

// the last cycle's entry for the site when open
export function openCycleSite(ledger: NetworkLedger, siteId: string): { cycle_id: string; site: CycleSite } | null {
  const last = lastCycle(ledger);
  if (last === null) return null;
  const site = last.sites.find((entry) => entry.site_id === siteId);
  return site !== undefined && site.state === 'open' ? { cycle_id: last.cycle_id, site } : null;
}

// ideas with outcome applied from cycles where the site is deployed, then the non-rejected ideas of the site's open entry, in cycle order
export function effectiveIdeas(ledger: NetworkLedger, siteId: string): CycleIdea[] {
  const list = cycles(ledger);
  const last = list.length === 0 ? null : list[list.length - 1];
  const out: CycleIdea[] = [];
  for (const cycle of list) {
    const site = cycle.sites.find((entry) => entry.site_id === siteId);
    if (site === undefined) continue;
    if (site.state === 'deployed') {
      out.push(...site.ideas.filter((entry) => entry.outcome.status === 'applied'));
    } else if (site.state === 'open' && cycle === last) {
      out.push(...site.ideas.filter((entry) => entry.outcome.status !== 'rejected'));
    }
  }
  return out;
}

// halts UPDATE_CYCLE_OPEN when any site of the last cycle is open
export function openUpdateCycle(ledger: NetworkLedger, cycle: UpdateCycle): NetworkLedger {
  const last = lastCycle(ledger);
  if (last !== null && last.sites.some((site) => site.state === 'open')) {
    halt('UPDATE_CYCLE_OPEN', `cycle=${last.cycle_id}`);
  }
  return withCycles(ledger, [...cycles(ledger), cycle]);
}

// appends a site entry to the named cycle; halts UPDATE_CYCLE_SITE_EXISTS when the site already has an entry
export function addOpenCycleSite(ledger: NetworkLedger, cycleId: string, site: CycleSite): NetworkLedger {
  return updateCycle(ledger, cycleId, (cycle) => {
    if (cycle.sites.some((entry) => entry.site_id === site.site_id)) {
      halt('UPDATE_CYCLE_SITE_EXISTS', 'cycle=' + cycleId + ' site=' + site.site_id);
    }
    return { ...cycle, sites: [...cycle.sites, site] };
  });
}

// Rewrites a pending dilutor_refresh entry's candidate list in place, the
// swap-candidate-reshare write path: idea identity, slugs and outcome are
// untouched. Returns the same ledger object when the stored list already
// equals urls or the entry is not a pending dilutor_refresh; an unknown
// cycle, site or idea halts UPDATE_CYCLE_NOT_FOUND through updateIdea.
export function setIdeaCandidates(ledger: NetworkLedger, cycleId: string, siteId: string, ideaId: string, urls: string[]): NetworkLedger {
  const cycle = cycles(ledger).find((entry) => entry.cycle_id === cycleId);
  const entry = cycle?.sites.find((site) => site.site_id === siteId)?.ideas.find((held) => held.idea.idea_id === ideaId);
  if (entry !== undefined) {
    if (entry.idea.kind !== 'dilutor_refresh' || entry.outcome.status !== 'pending') return ledger;
    const stored = entry.idea.candidate_urls;
    if (stored.length === urls.length && stored.every((url, index) => url === urls[index])) return ledger;
  }
  return updateIdea(ledger, cycleId, siteId, ideaId, (held) => ({ ...held, idea: { ...held.idea, candidate_urls: urls } }));
}

// appends pending ideas to the site's open entry
export function appendCycleIdeas(ledger: NetworkLedger, cycleId: string, siteId: string, ideas: UpdateIdea[]): NetworkLedger {
  return updateOpenSite(ledger, cycleId, siteId, (site) => {
    return { ...site, ideas: [...site.ideas, ...ideas.map((idea): CycleIdea => ({ idea, outcome: { status: 'pending' }, planned_slug: null }))] };
  });
}

export function setIdeaOutcome(ledger: NetworkLedger, cycleId: string, siteId: string, ideaId: string, outcome: IdeaOutcome): NetworkLedger {
  return updateIdea(ledger, cycleId, siteId, ideaId, (entry) => ({ ...entry, outcome }));
}

// halts PLANNED_SLUG_CONFLICT when the idea is not new_article or already holds a different slug
export function setPlannedSlug(ledger: NetworkLedger, cycleId: string, siteId: string, ideaId: string, slug: string): NetworkLedger {
  return updateIdea(ledger, cycleId, siteId, ideaId, (entry) => {
    if (entry.idea.kind !== 'new_article' || (entry.planned_slug !== null && entry.planned_slug !== slug)) {
      halt('PLANNED_SLUG_CONFLICT', `cycle=${cycleId} site=${siteId} idea=${ideaId}`);
    }
    return { ...entry, planned_slug: slug };
  });
}

// written by update-discard's reject branch
export function setGateIntent(ledger: NetworkLedger, cycleId: string, intent: GateIntent | null): NetworkLedger {
  return updateCycle(ledger, cycleId, (cycle) => ({ ...cycle, gate_intent: intent }));
}

export function closeCycleSite(ledger: NetworkLedger, cycleId: string, siteId: string, state: 'deployed' | 'discarded'): NetworkLedger {
  return updateOpenSite(ledger, cycleId, siteId, (site) => ({ ...site, state }));
}
// the mutators are pure and run inside updateNetworkLedger; an unknown cycle, site or idea, or a site entry that is not open, halts UPDATE_CYCLE_NOT_FOUND

export const DEPLOY_RESET_SUPERSEDED_PREFIX = 'DEPLOY_RESET_SUPERSEDED:' as const;
export const deployResetError = (attemptId: string): string => DEPLOY_RESET_SUPERSEDED_PREFIX + attemptId;

// the marker distinguishes a reset-superseded attempt from reconcile-halt and
// deploy-failure records: a site owes a replacement deploy while a failed
// 09-deploy entry carrying it sits after the site's last completed 09-deploy
export const siteOwesDeploy = (
  ledger: { phase_log: { phase: string; site_id: string | null; status: string; error: string | null }[] },
  siteId: string
): boolean => {
  const entries = ledger.phase_log.filter((entry) => entry.phase === '09-deploy' && entry.site_id === siteId);
  let lastCompleted = -1;
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    if (entries[index].status === 'completed') { lastCompleted = index; break; }
  }
  return entries.slice(lastCompleted + 1).some(
    (entry) => entry.status === 'failed' && entry.error !== null && entry.error.startsWith(DEPLOY_RESET_SUPERSEDED_PREFIX)
  );
};
