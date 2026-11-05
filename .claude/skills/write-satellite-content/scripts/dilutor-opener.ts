// dilutor-opener.ts: the cycle-opening code the dilutor swap CLIs share.
// loadSwapContext runs the load+assert block both openers need — config,
// ledger, eligibility with its fit binding, per-site sitemaps, the
// deployed/never-deployed split and a projected tally seeded from every
// configured site's saved dilutors.json plus pending refresh candidates.
// recordSwapIdeas runs the single updateNetworkLedger write: append into the
// last open cycle or create one with a baseline:'none' open row per
// never-deployed site, and append the caller's planned ideas per site.

import { existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import type { Sitemap } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import {
  admitDilutorUrls,
  assertFitCurrent,
  configHash,
  DILUTOR_MAX_SITES_PER_URL,
  eligibleBySlug,
  loadDilutorEligibility,
  maySiteTakeUrl,
  pagesHash,
  projectedDilutorTally,
  type DilutorTally,
  type EligibilityFile,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { loadDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import type { DilutorsFile } from '../../arch-plan-satellite-network/scripts/link-allocator';
import {
  drawSeedHash,
  fitPageSelection,
} from '../../_shared/scripts/site-draws';
import { deployedSiteIds } from '../../../workspaces/seo/satellite-network/lib/deployed-set';
import {
  networkArtifactRoot,
  networkConfigPath,
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  addOpenCycleSite,
  appendCycleIdeas,
  drainPendingIdeaUrls,
  openUpdateCycle,
  updateOpenSite,
  type CycleSite,
  type UpdateCycle,
  type UpdateIdea,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  readNetworkLedger,
  readSatelliteConfig,
  updateNetworkLedger,
  type NetworkLedger,
  type SatelliteNetworkConfig,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export interface SwapContext {
  networkId: string;
  artifactRoot: string;
  config: SatelliteNetworkConfig;
  ledger: NetworkLedger;
  eligibility: EligibilityFile;
  eligibleByKey: Map<string, Set<string>>;
  // Raw eligibility union before withdrawal subtraction: the bound check a
  // rerun must never trip on a withdrawn URL.
  boundUrls: Set<string>;
  // Every URL the ledger's withdrawn_dilutors records.
  withdrawn: ReadonlySet<string>;
  // Per eligibility key, the URLs subtraction removed (halt detail).
  withdrawnByKey: ReadonlyMap<string, string[]>;
  sitemaps: Map<string, Sitemap>;
  deployed: ReadonlySet<string>;
  neverDeployed: string[];
  deployedSites: string[];
  // Every configured site's parsed dilutors.json; absent file -> absent key.
  savedDilutors: Map<string, DilutorsFile>;
  // Saved carriers + pending refresh candidates; callers admit same-run
  // candidate lists into it before computing the next site's (K2/K7).
  tally: DilutorTally;
}

export async function loadSwapContext(networkId: string): Promise<SwapContext> {
  const artifactRoot = networkArtifactRoot(networkId);
  const config = await readSatelliteConfig(networkId);
  const ledger = await readNetworkLedger(networkId);
  const eligibility = loadDilutorEligibility(join(artifactRoot, '00-network', 'dilutor-eligibility.json'));
  const citationsBytes = readFileSync(join(artifactRoot, '00-network', 'citations.json'));
  const configRaw = JSON.parse(readFileSync(networkConfigPath(networkId), 'utf8')) as unknown;

  // Fit binding: config bytes, frozen citations bytes and the fit page
  // selection — the recorded sitemap page set once the ledger carries a
  // completed network-plan entry, the live draw otherwise. A stale axis
  // halts PLAN_FIT_STALE before any write.
  const selection = await fitPageSelection({
    config,
    config_hash: drawSeedHash(ledger, configHash(configRaw), networkLedgerPath(networkId)),
    artifact_root: artifactRoot,
    ledger,
  });
  const sitemaps = new Map(
    selection.sites
      .filter((site) => site.sitemap !== undefined)
      .map((site) => [site.site_id, site.sitemap as Sitemap])
  );
  assertFitCurrent(eligibility, {
    configHash: configHash(configRaw),
    citationsSha256: sha256(citationsBytes),
    pagesHash: pagesHash(selection.sites),
  });

  // Withdrawal subtraction (dead-url-withdrawals D4): the raw key ->
  // eligible map is the bound set and the base for the effective sets; every
  // downstream reader sees eligibility minus the ledger's withdrawn URLs.
  const rawByKey = eligibleBySlug(eligibility);
  const boundUrls = new Set<string>();
  for (const urls of rawByKey.values()) {
    for (const url of urls) boundUrls.add(url);
  }
  const withdrawn = new Set((ledger.withdrawn_dilutors ?? []).map((entry) => entry.url));
  const eligibleByKey = new Map<string, Set<string>>();
  const withdrawnByKey = new Map<string, string[]>();
  for (const [key, urls] of rawByKey) {
    const lost = [...urls].filter((url) => withdrawn.has(url));
    if (lost.length > 0) withdrawnByKey.set(key, lost);
    eligibleByKey.set(key, new Set([...urls].filter((url) => !withdrawn.has(url))));
  }

  const deployed = await deployedSiteIds(networkId, config, ledger);
  const neverDeployed: string[] = [];
  const deployedSites: string[] = [];
  for (const site of config.sites) {
    if (deployed.has(site.site_id)) {
      deployedSites.push(site.site_id);
    } else {
      neverDeployed.push(site.site_id);
    }
  }

  // A configured site without the file carries nothing; an unreadable file
  // halts through loadDilutors.
  const savedDilutors = new Map<string, DilutorsFile>();
  for (const site of config.sites) {
    const file = join(artifactRoot, site.site_id, '04-content', 'dilutors.json');
    if (existsSync(file)) savedDilutors.set(site.site_id, loadDilutors(file));
  }
  const tally = projectedDilutorTally({
    savedFiles: config.sites.map((site) => ({
      site_id: site.site_id,
      urls: new Set(
        (savedDilutors.get(site.site_id)?.pages ?? []).flatMap((page) =>
          page.dilutors.map((entry) => entry.url)
        )
      ),
    })),
    cycles: (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [],
  });

  return {
    networkId,
    artifactRoot,
    config,
    ledger,
    eligibility,
    eligibleByKey,
    boundUrls,
    withdrawn,
    withdrawnByKey,
    sitemaps,
    deployed,
    neverDeployed,
    deployedSites,
    savedDilutors,
    tally,
  };
}

export interface SwapIdeaReceipt {
  network_id: string;
  cycle_id: string;
  mode: 'create' | 'append';
  ideas: { site_id: string; idea_id: string }[];
  not_covered: string[];
  // Pending dilutor_refresh entries the write drained of withdrawn URLs.
  drained: { site_id: string; idea_id: string; replace_url: string; lost: string[] }[];
  // Drained to empty and not replanned: the caller halts naming these.
  unreplanned: { site_id: string; idea_id: string; replace_url: string; lost: string[] }[];
}

// The unique id rule both openers share: base plus -2, -3... against the
// idea ids the site's entry already holds.
export function uniqueIdeaId(existing: { idea: { idea_id: string } }[], base: string): string {
  const taken = new Set(existing.map((entry) => entry.idea.idea_id));
  let ideaId = base;
  for (let suffix = 2; taken.has(ideaId); suffix += 1) ideaId = base + '-' + String(suffix);
  return ideaId;
}

// One run's idea for the shared candidate selector: the site, the URL it
// replaces, its citing-page group slugs, its eligible URLs in the first
// citing page's eligibility order (the caller intersects every citing
// page), and the URLs already linked on its citing pages.
export interface SwapCandidateIdea {
  site_id: string;
  replace_url: string;
  slugs: string[];
  eligible: string[];
  linked: ReadonlySet<string>;
}

// One page citing the over-cap URL a dilutor refresh idea replaces.
export interface CitingPage {
  slug: string;
  eligible: string[];
  linked: ReadonlySet<string>;
}

export interface CitingGroup {
  slugs: string[];
  // Raw per-page eligibility intersection, replace_url included.
  eligible: string[];
  // Union over member pages.
  linked: ReadonlySet<string>;
}

// D1: group a site's citing pages per over-cap URL by first-fit over
// filtered eligibility. A page's filtered set is eligible minus
// replace_url, minus its linked URLs, minus URLs maySiteTakeUrl rejects; it
// joins the first earlier group whose filtered intersection with it stays
// non-empty, else starts a new group. The group's exposed eligible is the
// raw member intersection in first-page order.
export function groupCitingPages(
  siteId: string,
  replaceUrl: string,
  pages: CitingPage[],
  tally: DilutorTally
): CitingGroup[] {
  interface Working {
    slugs: string[];
    eligible: string[];
    linked: Set<string>;
    filtered: Set<string>;
  }
  const groups: Working[] = [];
  for (const page of pages) {
    const filtered = new Set(
      page.eligible.filter(
        (url) => url !== replaceUrl && !page.linked.has(url) && maySiteTakeUrl(tally, siteId, url)
      )
    );
    const target = groups.find((group) => [...group.filtered].some((url) => filtered.has(url)));
    if (target === undefined) {
      groups.push({ slugs: [page.slug], eligible: [...page.eligible], linked: new Set(page.linked), filtered });
    } else {
      target.slugs.push(page.slug);
      target.eligible = target.eligible.filter((url) => page.eligible.includes(url));
      for (const url of page.linked) target.linked.add(url);
      target.filtered = new Set([...target.filtered].filter((url) => filtered.has(url)));
    }
  }
  return groups.map(({ filtered: _filtered, ...group }) => group);
}

export interface SwapCandidateCounts {
  eligible_on_citing_pages: number;
  after_linked: number;
  after_cap: number;
  after_reserved: number;
}

export interface SwapCandidateExhausted {
  idea: SwapCandidateIdea;
  counts: SwapCandidateCounts;
}

export interface SwapCandidateResult {
  // Keyed `${site_id}/${replace_url}/${slugs[0]}` for every idea the run
  // could cover.
  lists: Map<string, string[]>;
  exhausted: SwapCandidateExhausted[];
}

// Deterministic Dinic over idea -> (site,url) -> url-slot -> sink. Idea order
// and each idea's eligible order fix adjacency, so the run's assignment is
// reproducible. A carrier site edges straight to the sink, spending none of
// the URL's `cap - |carriers|` slots; the (site,url) node's single unit of
// flow keeps a site's ideas on disjoint URLs.
function passOneMatching(
  ideas: SwapCandidateIdea[],
  pools: string[][],
  tally: DilutorTally
): Map<number, string> {
  const pairId = new Map<string, number>();
  const slotId = new Map<string, number>();
  interface Edge {
    to: number;
    rev: number;
    cap: number;
  }
  const graph: Edge[][] = [];
  const node = (): number => {
    graph.push([]);
    return graph.length - 1;
  };
  const addEdge = (from: number, to: number, cap: number): void => {
    graph[from].push({ to, rev: graph[to].length, cap });
    graph[to].push({ to: from, rev: graph[from].length - 1, cap: 0 });
  };
  const src = node();
  const ideaNodes = ideas.map(() => node());
  const sink = node();
  for (const ideaNode of ideaNodes) addEdge(src, ideaNode, 1);
  for (const [index, idea] of ideas.entries()) {
    for (const url of pools[index]) {
      const pairKey = idea.site_id + '\u0000' + url;
      let pair = pairId.get(pairKey);
      if (pair === undefined) {
        pair = node();
        pairId.set(pairKey, pair);
        const carriers = tally.get(url);
        if (carriers !== undefined && carriers.has(idea.site_id)) {
          // Carrier reuse spends no capacity: bypass the shared slots.
          addEdge(pair, sink, 1);
        } else {
          let slot = slotId.get(url);
          if (slot === undefined) {
            slot = node();
            slotId.set(url, slot);
            addEdge(slot, sink, DILUTOR_MAX_SITES_PER_URL - (carriers?.size ?? 0));
          }
          addEdge(pair, slot, 1);
        }
      }
      addEdge(ideaNodes[index], pair, 1);
    }
  }
  // Dinic: BFS levels then DFS blocking flow until the source saturates.
  const level = new Array<number>(graph.length);
  const it = new Array<number>(graph.length);
  const bfs = (): boolean => {
    level.fill(-1);
    level[src] = 0;
    const queue = [src];
    for (let head = 0; head < queue.length; head += 1) {
      for (const edge of graph[queue[head]]) {
        if (edge.cap > 0 && level[edge.to] < 0) {
          level[edge.to] = level[queue[head]] + 1;
          queue.push(edge.to);
        }
      }
    }
    return level[sink] >= 0;
  };
  const dfs = (at: number, flow: number): number => {
    if (at === sink) return flow;
    for (; it[at] < graph[at].length; it[at] += 1) {
      const edge = graph[at][it[at]];
      if (edge.cap > 0 && level[edge.to] === level[at] + 1) {
        const pushed = dfs(edge.to, Math.min(flow, edge.cap));
        if (pushed > 0) {
          edge.cap -= pushed;
          graph[edge.to][edge.rev].cap += pushed;
          return pushed;
        }
      }
    }
    return 0;
  };
  while (bfs()) {
    it.fill(0);
    while (dfs(src, Number.POSITIVE_INFINITY) > 0) {
      // keep pushing while an augmenting path exists
    }
  }
  const picks = new Map<number, string>();
  const pairUrlById = new Map<number, string>();
  for (const [key, id] of pairId) pairUrlById.set(id, key.split('\u0000')[1]);
  for (const [index] of ideas.entries()) {
    // A covered idea saturates exactly one edge to a (site,url) pair node;
    // the src residual edge is ignored.
    const edge = graph[ideaNodes[index]].find((candidate) => pairUrlById.has(candidate.to) && candidate.cap === 0);
    if (edge !== undefined) picks.set(index, pairUrlById.get(edge.to)!);
  }
  return picks;
}

// The shared candidate selector (design Q3): pass 1 gives every idea one
// candidate whenever an assignment exists under the projected site cap,
// charged per new (site, URL) carrier with a site's pending and same-run
// ideas never sharing a URL; pass 2 extends every list round-robin from
// leftover capacity, reserving each offer in the working tally. Exhausted
// ideas carry the count after each filter for the caller's halt.
export function selectSwapCandidates(
  ideas: SwapCandidateIdea[],
  pendingBySite: ReadonlyMap<string, string[][]>,
  tally: DilutorTally
): SwapCandidateResult {
  const pendingSets = new Map<string, Set<string>>();
  for (const idea of ideas) {
    if (!pendingSets.has(idea.site_id)) {
      pendingSets.set(idea.site_id, new Set((pendingBySite.get(idea.site_id) ?? []).flat()));
    }
  }
  const poolOf = (index: number): string[] => {
    const idea = ideas[index];
    const pending = pendingSets.get(idea.site_id)!;
    return idea.eligible.filter(
      (url) => url !== idea.replace_url && !idea.linked.has(url) && !pending.has(url)
    );
  };
  const countsOf = (index: number, reserved: ReadonlySet<string>): SwapCandidateCounts => {
    const idea = ideas[index];
    const pending = pendingSets.get(idea.site_id)!;
    const eligible = idea.eligible.length;
    const afterLinked = idea.eligible.filter(
      (url) => url !== idea.replace_url && !idea.linked.has(url)
    );
    const afterCap = afterLinked.filter(
      (url) => !pending.has(url) && maySiteTakeUrl(tally, idea.site_id, url)
    );
    return {
      eligible_on_citing_pages: eligible,
      after_linked: afterLinked.length,
      after_cap: afterCap.length,
      after_reserved: afterCap.filter((url) => !reserved.has(url)).length,
    };
  };

  const pools = ideas.map((_, index) => poolOf(index));
  const takeable = pools.map((pool, index) =>
    pool.filter((url) => maySiteTakeUrl(tally, ideas[index].site_id, url))
  );
  const picks = passOneMatching(ideas, takeable, tally);
  const reserved = new Set<string>();
  for (const url of picks.values()) reserved.add(url);

  const lists = new Map<string, string[]>();
  const exhausted: SwapCandidateExhausted[] = [];
  const working: DilutorTally = new Map([...tally].map(([url, sites]) => [url, new Set(sites)]));
  const listOf = new Map<number, string[]>();
  for (const [index, url] of picks) {
    listOf.set(index, [url]);
    admitDilutorUrls(working, ideas[index].site_id, [url]);
  }
  if (picks.size === ideas.length) {
    // Pass 2: extend lists round-robin while leftover capacity remains.
    for (;;) {
      let extended = false;
      for (const [index, idea] of ideas.entries()) {
        const list = listOf.get(index)!;
        const next = takeable[index].find(
          (url) =>
            !list.includes(url) &&
            maySiteTakeUrl(working, idea.site_id, url) &&
            !ideas.some(
              (other, otherIndex) =>
                otherIndex !== index &&
                other.site_id === idea.site_id &&
                (listOf.get(otherIndex) ?? []).includes(url)
            )
        );
        if (next === undefined) continue;
        list.push(next);
        admitDilutorUrls(working, idea.site_id, [next]);
        extended = true;
      }
      if (!extended) break;
    }
    for (const [index, list] of listOf) {
      lists.set(ideas[index].site_id + '/' + ideas[index].replace_url + '/' + ideas[index].slugs[0], list);
    }
  } else {
    for (const [index, idea] of ideas.entries()) {
      if (!picks.has(index)) exhausted.push({ idea, counts: countsOf(index, reserved) });
    }
  }
  return { lists, exhausted };
}

// Every idea the site holds anywhere in the ledger's cycles, newest last.
// Outcome-bearing checks (pending skip, identical rejected list) run on the
// locked ledger inside the mutate callback so they cannot go stale.
export function siteIdeas(current: NetworkLedger, siteId: string): { cycle_id: string; idea: UpdateIdea; outcome: { status: string } }[] {
  const cycles = (current.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  return cycles.flatMap((cycle) =>
    cycle.sites
      .filter((site) => site.site_id === siteId)
      .flatMap((site) => site.ideas.map((entry) => ({ cycle_id: cycle.cycle_id, idea: entry.idea, outcome: entry.outcome })))
  );
}

export function repeatsRejectedCandidates(
  existing: ReturnType<typeof siteIdeas>,
  idea: { replace_url: string; slugs: string[]; candidate_urls: string[] },
  citingSlugs: string[]
): boolean {
  return existing.some((held) =>
    held.idea.kind === 'dilutor_refresh' &&
    held.idea.replace_url === idea.replace_url &&
    held.outcome.status === 'rejected' &&
    (held.idea.slugs ?? citingSlugs).length === idea.slugs.length &&
    (held.idea.slugs ?? citingSlugs).every((slug) => idea.slugs.includes(slug)) &&
    held.idea.candidate_urls.length === idea.candidate_urls.length &&
    held.idea.candidate_urls.every((candidate, index) => candidate === idea.candidate_urls[index])
  );
}

// Whether the site holds a pending idea on an open entry anywhere in the
// ledger's cycles (the same open-site condition the tally uses). A
// dilutor_refresh's candidate list is returned minus the withdrawn URLs.
export function pendingIdeas(current: NetworkLedger, siteId: string, withdrawn: ReadonlySet<string> = new Set()): UpdateIdea[] {
  const cycles = (current.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  return cycles.flatMap((cycle) =>
    cycle.sites
      .filter((site) => site.site_id === siteId && site.state === 'open')
      .flatMap((site) =>
        site.ideas
          .filter((entry) => entry.outcome.status === 'pending')
          .map((entry) => {
            if (entry.idea.kind !== 'dilutor_refresh') return entry.idea;
            return { ...entry.idea, candidate_urls: entry.idea.candidate_urls.filter((url) => !withdrawn.has(url)) };
          })
      )
  );
}

// Citing slugs a site's open-entry pending dilutor_refresh ideas already
// cover for replace_url: a pending idea without `slugs` covers every slug.
// An idea drained to no candidates stops covering.
export function coveredCitingSlugs(current: NetworkLedger, siteId: string, replaceUrl: string, withdrawn: ReadonlySet<string> = new Set()): ReadonlySet<string> | 'all' {
  const covered = new Set<string>();
  for (const idea of pendingIdeas(current, siteId, withdrawn)) {
    if (idea.kind !== 'dilutor_refresh' || idea.replace_url !== replaceUrl) continue;
    if (idea.candidate_urls.length === 0) continue;
    if (idea.slugs === undefined) return 'all';
    for (const slug of idea.slugs) covered.add(slug);
  }
  return covered;
}

// The single ledger write both openers share. ideasFor runs inside the
// mutate callback against the locked ledger and returns the UpdateIdea[] to
// append for a site ([] appends nothing); it may halt to veto the write.
// notCovered seeds the receipt (deployed carriers for rebalance, every
// deployed site for predeploy); open-entry sites with an entry that is not
// open join it there.
export async function recordSwapIdeas(
  ctx: SwapContext,
  opts: {
    cycleName: string;
    suggestionsHash: string;
    notCovered: string[];
    ideasFor: (siteId: string, current: NetworkLedger) => UpdateIdea[];
  }
): Promise<SwapIdeaReceipt> {
  const receipt: SwapIdeaReceipt = {
    network_id: ctx.networkId,
    cycle_id: '',
    mode: 'append',
    ideas: [],
    not_covered: [...opts.notCovered],
    drained: [],
    unreplanned: [],
  };

  await updateNetworkLedger(networkLedgerPath(ctx.networkId), (current: NetworkLedger): NetworkLedger => {
    const cycles = (current.update_cycles as UpdateCycle[] | null | undefined) ?? [];
    const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
    let next = current;
    if (last !== null && last.sites.some((site) => site.state === 'open')) {
      receipt.mode = 'append';
      receipt.cycle_id = last.cycle_id;
      // Drain first: every open entry of the last cycle loses its withdrawn
      // candidates before the run's ideas append, so a run that plans
      // nothing still persists the drain. Drained-empty entries stop
      // covering; only a same-replace_url idea appended this run replans one.
      const withdrawnSet = new Set((current.withdrawn_dilutors ?? []).map((entry) => entry.url));
      const drainedEmpty: { site_id: string; idea_id: string; replace_url: string; lost: string[] }[] = [];
      for (const site of last.sites) {
        if (site.state !== 'open') continue;
        const { site: drainedSite, drained } = drainPendingIdeaUrls(site, withdrawnSet);
        if (drained.length === 0) continue;
        next = updateOpenSite(next, last.cycle_id, site.site_id, () => drainedSite);
        for (const entry of drained) {
          receipt.drained.push({ site_id: site.site_id, idea_id: entry.idea_id, replace_url: entry.replace_url, lost: entry.lost });
          if (entry.remaining.length === 0) {
            drainedEmpty.push({ site_id: site.site_id, idea_id: entry.idea_id, replace_url: entry.replace_url, lost: entry.lost });
          }
        }
      }
      const replannedPairs = new Set<string>();
      for (const siteId of ctx.neverDeployed) {
        const entry = last.sites.find((site) => site.site_id === siteId);
        if (entry !== undefined && entry.state !== 'open') {
          receipt.not_covered.push(siteId);
          continue;
        }
        // ideasFor sees the drained ledger before the site's empty entry
        // exists, so per-site ideas still append to the row added here.
        const ideas = opts.ideasFor(siteId, next);
        if (entry === undefined) {
          next = addOpenCycleSite(next, last.cycle_id, {
            site_id: siteId,
            suggestions_sha256: opts.suggestionsHash,
            baseline: 'none',
            ideas: [],
            state: 'open',
          });
        }
        const drainedOut = drainedEmpty.filter((record) => record.site_id === siteId);
        const appending = drainedOut.length === 0
          ? ideas
          : ideas.filter((idea) => idea.kind === 'dilutor_refresh' && drainedOut.some((record) => record.replace_url === idea.replace_url));
        if (appending.length === 0) continue;
        next = appendCycleIdeas(next, last.cycle_id, siteId, appending);
        for (const idea of appending) {
          receipt.ideas.push({ site_id: siteId, idea_id: idea.idea_id });
          if (idea.kind === 'dilutor_refresh') replannedPairs.add(siteId + '/' + idea.replace_url);
        }
      }
      receipt.unreplanned = drainedEmpty.filter((record) =>
        ctx.neverDeployed.includes(record.site_id) && !replannedPairs.has(record.site_id + '/' + record.replace_url)
      );
    } else {
      receipt.mode = 'create';
      const now = new Date();
      const nowIso = now.toISOString();
      receipt.cycle_id = opts.cycleName + '-' + nowIso.slice(0, 19).replace(/[-:]/g, '') + 'Z';
      const sites: CycleSite[] = ctx.neverDeployed.map((siteId) => {
        const ideas = opts.ideasFor(siteId, next);
        for (const idea of ideas) receipt.ideas.push({ site_id: siteId, idea_id: idea.idea_id });
        return {
          site_id: siteId,
          suggestions_sha256: opts.suggestionsHash,
          baseline: 'none',
          ideas: ideas.map((idea) => ({ idea, outcome: { status: 'pending' as const }, planned_slug: null })),
          state: 'open',
        };
      });
      next = openUpdateCycle(next, {
        cycle_id: receipt.cycle_id,
        opened_at: nowIso,
        sites,
        gate_intent: null,
      });
    }
    return next;
  });

  const order = new Map(ctx.config.sites.map((site, index) => [site.site_id, index]));
  receipt.not_covered.sort((left, right) => order.get(left)! - order.get(right)!);
  return receipt;
}
