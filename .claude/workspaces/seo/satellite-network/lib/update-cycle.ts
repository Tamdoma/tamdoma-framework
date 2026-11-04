import type { NetworkLedger, SatelliteNetworkConfig } from '../scripts/satellite-ledger';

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

function cycles(ledger: NetworkLedger): UpdateCycle[] {
  return (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
}

function withCycles(ledger: NetworkLedger, next: UpdateCycle[]): NetworkLedger {
  return { ...ledger, update_cycles: next };
}

function lastCycle(ledger: NetworkLedger): UpdateCycle | null {
  const list = cycles(ledger);
  return list.length === 0 ? null : list[list.length - 1];
}

function updateCycle(ledger: NetworkLedger, cycleId: string, update: (cycle: UpdateCycle) => UpdateCycle): NetworkLedger {
  const list = cycles(ledger);
  const index = list.findIndex((cycle) => cycle.cycle_id === cycleId);
  if (index < 0) halt('UPDATE_CYCLE_NOT_FOUND', `cycle=${cycleId}`);
  return withCycles(ledger, list.map((cycle, at) => (at === index ? update(cycle) : cycle)));
}

function updateOpenSite(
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
export function affectedSites(ledger: NetworkLedger, config: SatelliteNetworkConfig): string[] {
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
