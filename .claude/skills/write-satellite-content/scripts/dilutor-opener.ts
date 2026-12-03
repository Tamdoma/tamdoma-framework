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
  recordedFitSites,
} from '../../_shared/scripts/site-draws';
import { deployedSiteIds } from '../../../workspaces/seo/satellite-network/lib/deployed-set';
import type { SnapshotMeta } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import {
  networkArtifactRoot,
  networkConfigPath,
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  addOpenCycleSite,
  affectedSites,
  appendCycleIdeas,
  drainPendingIdeaUrls,
  openUpdateCycle,
  setIdeaCandidates,
  updateOpenSite,
  type CycleIdea,
  type CycleSite,
  type UpdateCycle,
  type UpdateIdea,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { deployedEntryPlacement } from '../../admin-satellite-republish/scripts/republish';
import { bodyLinks, parseMarkdownDocument } from './content-weaver-contract';
import { resolveDilutorEntry } from './update-units';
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
  config: SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } };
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
  // Site_ids holding a state:'open' entry in the last cycle, from the ledger.
  openEntrySites: ReadonlySet<string>;
  // Every configured site's parsed dilutors.json; absent file -> absent key.
  savedDilutors: Map<string, DilutorsFile>;
  // Saved carriers + pending refresh candidates; callers admit same-run
  // candidate lists into it before computing the next site's (K2/K7).
  tally: DilutorTally;
}

export async function loadSwapContext(networkId: string): Promise<SwapContext> {
  const artifactRoot = networkArtifactRoot(networkId);
  const config = (await readSatelliteConfig(networkId)) as SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } };
  const ledger = await readNetworkLedger(networkId);
  const eligibility = loadDilutorEligibility(join(artifactRoot, '00-network', 'dilutor-eligibility.json'));
  const citationsBytes = readFileSync(join(artifactRoot, '00-network', 'citations.json'));
  const configRaw = JSON.parse(readFileSync(networkConfigPath(networkId), 'utf8')) as unknown;

  // Fit binding: config bytes, frozen citations bytes and the recorded
  // sitemap page set — swap and rebalance only run on a recorded network
  // (replan-fit-selection). A stale axis halts PLAN_FIT_STALE before any
  // write, so prospective-only evidence refuses until the plan commits.
  const recordedSites = recordedFitSites(config, artifactRoot);
  const sitemaps = new Map(
    recordedSites
      .filter((site) => site.sitemap !== undefined)
      .map((site) => [site.site_id, site.sitemap as Sitemap])
  );
  assertFitCurrent(eligibility, {
    configHash: configHash(configRaw),
    citationsSha256: sha256(citationsBytes),
    pagesHash: pagesHash(recordedSites),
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
  const lastLoaded = (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const openEntrySites = new Set(
    lastLoaded.length === 0
      ? []
      : lastLoaded[lastLoaded.length - 1].sites
          .filter((site) => site.state === 'open')
          .map((site) => site.site_id)
  );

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
    openEntrySites,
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
  // cadence marks a live site's slugs-less (cadence) idea left without
  // candidates; content-review resolves it through the dilutor_choice
  // contract, so swap callers exclude it from the halt.
  unreplanned: { site_id: string; idea_id: string; replace_url: string; lost: string[]; slugs?: string[]; cadence: boolean }[];
  // Open-entry site ids on the post-write ledger, in config order.
  affected_sites: string[];
  // Re-share rewrites that landed: every opts.rewrites entry whose mutable
  // pending's list was persisted (from = raw stored list pre-drain).
  reshared: { site_id: string; idea_id: string; from: string[]; to: string[] }[];
  // false when the locked ledger came back unchanged (no rewrite, append,
  // drain or new entry landed).
  written: boolean;
}

// A re-share rewrite request recordSwapIdeas applies inside the locked
// write: the mutable pending's final list as the selector returned it.
export interface ReshareRewrite {
  site_id: string;
  cycle_id: string;
  idea_id: string;
  replace_url: string;
  slugs?: string[];
  candidate_urls: string[];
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
  // swap-candidate-reshare D2: an existing open-cycle entry re-entering the
  // selector. `stored` is its candidate list after withdrawal subtraction;
  // the run rewrites that entry's list to the one the selector returns.
  pending?: { cycle_id: string; idea_id: string; stored: string[] };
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
  // The same lists keyed by ideas index: mutable ideas must be keyed by
  // identity since their slugs[0] can collide with a new group's key.
  byIndex: Map<number, string[]>;
  exhausted: SwapCandidateExhausted[];
}

// Deterministic Dinic over idea -> (site,url) -> url-slot -> sink. Idea order
// and each idea's eligible order fix adjacency, so the run's assignment is
// reproducible. A carrier site edges straight to the sink, spending none of
// the URL's `cap - |carriers|` slots; the (site,url) node's single unit of
// flow keeps a site's ideas on disjoint URLs.
//
// Re-share: `held` defers a mutable idea's non-stored edges. The matching
// runs on stored URLs first so a mutable keeps the offers it already holds
// whenever a joint assignment exists; the deferred edges then join and the
// continued blocking flow may still displace a mutable pick like any other.
function passOneMatching(
  ideas: SwapCandidateIdea[],
  pools: string[][],
  tally: DilutorTally,
  held: ReadonlyMap<number, ReadonlySet<string>>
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
  const addPoolEdges = (index: number, urls: Iterable<string>): void => {
    const idea = ideas[index];
    for (const url of urls) {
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
  };
  for (const [index] of ideas.entries()) {
    const deferred = held.get(index);
    addPoolEdges(index, deferred === undefined ? pools[index] : pools[index].filter((url) => !deferred.has(url)));
  }
  // Dinic: BFS levels then DFS blocking flow until the source saturates.
  const level = new Array<number>(graph.length);
  const it = new Array<number>(graph.length);
  const bfs = (): boolean => {
    // Stage-2 pool edges add nodes past the first allocation; regrow here.
    level.length = graph.length;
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
  const block = (): void => {
    while (bfs()) {
      it.length = graph.length;
      it.fill(0);
      while (dfs(src, Number.POSITIVE_INFINITY) > 0) {
        // keep pushing while an augmenting path exists
      }
    }
  };
  block();
  // Second stage: uncovered mutable ideas gain their deferred pool edges and
  // the blocking flow continues, still able to reroute earlier picks.
  for (const [index, deferred] of held) {
    if (deferred.size === 0) continue;
    addPoolEdges(index, pools[index].filter((url) => deferred.has(url)));
  }
  block();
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

  const pools = ideas.map((_, index) => {
    const pool = poolOf(index);
    // Re-share: a mutable idea's pool leads with its stored list so the
    // blocking flow keeps earlier offers whenever a joint assignment
    // exists; a reran opener reproduces the stored list byte-for-byte.
    const stored = ideas[index].pending?.stored;
    if (stored === undefined || stored.length === 0) return pool;
    const first = new Set(stored);
    return [...pool.filter((url) => first.has(url)), ...pool.filter((url) => !first.has(url))];
  });
  const takeable = pools.map((pool, index) =>
    pool.filter((url) => maySiteTakeUrl(tally, ideas[index].site_id, url))
  );
  const held = new Map<number, ReadonlySet<string>>();
  for (const [index, idea] of ideas.entries()) {
    const stored = idea.pending?.stored;
    if (stored === undefined || stored.length === 0) continue;
    const kept = new Set(stored);
    held.set(index, new Set(takeable[index].filter((url) => !kept.has(url))));
  }
  const picks = passOneMatching(ideas, takeable, tally, held);
  const reserved = new Set<string>();
  for (const url of picks.values()) reserved.add(url);

  const lists = new Map<string, string[]>();
  const byIndex = new Map<number, string[]>();
  const exhausted: SwapCandidateExhausted[] = [];
  const working: DilutorTally = new Map([...tally].map(([url, sites]) => [url, new Set(sites)]));
  const listOf = new Map<number, string[]>();
  for (const [index, url] of picks) {
    listOf.set(index, [url]);
    admitDilutorUrls(working, ideas[index].site_id, [url]);
  }
  for (const [index, idea] of ideas.entries()) {
    if (!picks.has(index)) exhausted.push({ idea, counts: countsOf(index, reserved) });
  }
  // Pass 2 extends covered ideas round-robin while leftover capacity
  // remains; an uncovered idea's exhaustion no longer suppresses the lists
  // the run did cover (withdrawn-dilutor-drop: exhaustion of a withdrawn
  // idea is a plannable empty-candidate outcome downstream).
  for (;;) {
    let extended = false;
    for (const [index, idea] of ideas.entries()) {
      if (!picks.has(index)) continue;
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
    const ordered =
      ideas[index].pending === undefined
        ? list
        : [
            ...ideas[index].eligible.filter((url) => list.includes(url)),
            ...list.filter((url) => !ideas[index].eligible.includes(url)),
          ];
    lists.set(ideas[index].site_id + '/' + ideas[index].replace_url + '/' + ideas[index].slugs[0], ordered);
    byIndex.set(index, ordered);
  }
  return { lists, byIndex, exhausted };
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
  citingSlugs: string[],
  withdrawn?: ReadonlySet<string>
): boolean {
  // withdrawn-dilutor-drop: a withdrawn replace_url opens a fresh lane;
  // the earlier rejection predates the withdrawal and never refuses it.
  if (withdrawn?.has(idea.replace_url) === true) return false;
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
// An idea drained to no candidates stops covering. Re-share: an idea whose
// id is in coveringIds covers even with an empty list — a mutable idea
// re-entering the selector still owns its slugs, so the caller emits no
// duplicate group idea for what the re-share already represents.
export function coveredCitingSlugs(current: NetworkLedger, siteId: string, replaceUrl: string, withdrawn: ReadonlySet<string> = new Set(), coveringIds?: ReadonlySet<string>): ReadonlySet<string> | 'all' {
  const covered = new Set<string>();
  for (const idea of pendingIdeas(current, siteId, withdrawn)) {
    if (idea.kind !== 'dilutor_refresh' || idea.replace_url !== replaceUrl) continue;
    if (idea.candidate_urls.length === 0 && !coveringIds?.has(idea.idea_id)) continue;
    if (idea.slugs === undefined) return 'all';
    for (const slug of idea.slugs) covered.add(slug);
  }
  return covered;
}

// Every pending dilutor_refresh the run may re-share, plus the fixed
// pendings whose lists keep excluding. Never-deployed sites in config order,
// open cycle entries in ledger idea order (D1's selector order: mutables
// precede the run's new ideas, which callers append after this result).
export interface PendingSwapPlan {
  // Mutable entries as selector ideas (idea.pending set, stored = the
  // withdrawal-subtracted list).
  ideas: SwapCandidateIdea[];
  // Fixed pendings keep excluding and keep their tally reservations.
  fixed: { site_id: string; cycle_id: string; idea_id: string; replace_url: string; urls: string[] }[];
  // Ids of the mutable entries: the coveredCitingSlugs coveringIds argument
  // and the rewrites' identity set.
  mutableIds: ReadonlySet<string>;
  // ctx.tally rebuilt without the mutable lists; selectors run under it.
  tally: DilutorTally;
}

// Collects the open-entry pending dilutor_refresh ideas of every site in
// pendingSites (config order) and splits them mutable vs fixed (D1): a
// pending is mutable when resolveDilutorEntry on the entry whose candidate
// list is the withdrawal-subtracted one finds no valid choice file. Live
// sites (deployed-dilutor-swap D6): a pending without slugs is always fixed
// — its subtracted list keeps excluding and reserving, never re-shared —
// and so is a slugs pending already drained to nothing. Mutable ideas
// re-enter the selector: idea.slugs groups recompute eligibility and linked
// URLs over their recorded slugs; a slugs-less idea takes the caller's
// citingPagesFor (the caller supplies the citing-page universe a fresh group
// would use for that replace_url). The returned tally omits only the
// mutable lists; fixed pendings stay reserved in it and in `fixed`.
export function collectPendingSwapIdeas(
  ctx: SwapContext,
  citingPagesFor: (siteId: string, replaceUrl: string) => CitingPage[],
  pendingSites: ReadonlySet<string>
): PendingSwapPlan {
  const ideas: SwapCandidateIdea[] = [];
  const fixed: PendingSwapPlan['fixed'] = [];
  const mutableIds = new Set<string>();
  const omit = new Set<string>();
  const cycles = (ctx.ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const bodyOf = (siteId: string) => (slug: string): string | null => {
    const file = join(ctx.artifactRoot, siteId, '04-content', 'pages', slug + '.md');
    if (!existsSync(file)) return null;
    try {
      return parseMarkdownDocument(readFileSync(file, 'utf8')).body;
    } catch {
      return null;
    }
  };
  for (const siteId of ctx.config.sites.map((site) => site.site_id).filter((id) => pendingSites.has(id))) {
    const readBody = bodyOf(siteId);
    const live = ctx.deployed.has(siteId);
    for (const cycle of cycles) {
      for (const site of cycle.sites) {
        if (site.site_id !== siteId || site.state !== 'open') continue;
        for (const entry of site.ideas) {
          if (entry.idea.kind !== 'dilutor_refresh' || entry.outcome.status !== 'pending') continue;
          const subtracted = entry.idea.candidate_urls.filter((url) => !ctx.withdrawn.has(url));
          const fixedEntry = {
            site_id: siteId,
            cycle_id: cycle.cycle_id,
            idea_id: entry.idea.idea_id,
            replace_url: entry.idea.replace_url,
            urls: subtracted,
          };
          // Live-site rule: a slugs-less (cadence) pending is always
          // fixed. Grouped pendings follow the never-deployed rule — a
          // mutable list drained to no candidate re-enters the selector
          // on the group's current fit rows.
          if (live && entry.idea.slugs === undefined) {
            fixed.push(fixedEntry);
            continue;
          }
          const probed: CycleIdea = {
            ...entry,
            idea: { ...entry.idea, candidate_urls: subtracted },
          };
          const resolved = resolveDilutorEntry(
            join(ctx.artifactRoot, siteId, '04-content'),
            cycle.cycle_id,
            probed,
            readBody
          );
          if (resolved.choice !== null) {
            fixed.push(fixedEntry);
            continue;
          }
          mutableIds.add(entry.idea.idea_id);
          omit.add(siteId + '\u0000' + entry.idea.idea_id);
          const pages: CitingPage[] =
            entry.idea.slugs !== undefined
              ? entry.idea.slugs.map((slug) => {
                  const body = readBody(slug);
                  return {
                    slug,
                    eligible: [...(ctx.eligibleByKey.get(siteId + '/' + slug) ?? [])],
                    linked: new Set(body === null ? [] : bodyLinks(body).map((link) => link.target_url)),
                  };
                })
              : citingPagesFor(siteId, entry.idea.replace_url);
          const eligible =
            pages.length === 0
              ? []
              : pages[0].eligible.filter((url) => pages.every((page) => page.eligible.includes(url)));
          const linked = new Set(pages.flatMap((page) => [...page.linked]));
          ideas.push({
            site_id: siteId,
            replace_url: entry.idea.replace_url,
            slugs: pages.map((page) => page.slug),
            eligible,
            linked,
            pending: { cycle_id: cycle.cycle_id, idea_id: entry.idea.idea_id, stored: subtracted },
          });
        }
      }
    }
  }
  const tally = projectedDilutorTally({
    savedFiles: ctx.config.sites.map((site) => ({
      site_id: site.site_id,
      urls: new Set(
        (ctx.savedDilutors.get(site.site_id)?.pages ?? []).flatMap((page) =>
          page.dilutors.map((entry) => entry.url)
        )
      ),
    })),
    cycles,
    omit,
  });
  return { ideas, fixed, mutableIds, tally };
}

// Diagnostic for an exhausted run (D5): reruns the selector with each fixed
// pending's reservation freed — its lists leave pendingBySite and its URLs
// leave the tally — and names the first fixed pending whose list alone
// covers the exhausted idea. Mutable pendings never appear: their slot is
// freed by the re-share itself. Returns idea index -> 'site_id/idea_id'.
export function singleBlockers(
  ideas: SwapCandidateIdea[],
  pendingBySite: ReadonlyMap<string, string[][]>,
  tally: DilutorTally,
  fixed: PendingSwapPlan['fixed']
): Map<number, string> {
  const base = selectSwapCandidates(ideas, pendingBySite, tally);
  const blockers = new Map<number, string>();
  const exhaustedIndex = new Set(
    base.exhausted.map((entry) => ideas.indexOf(entry.idea)).filter((index) => index >= 0)
  );
  if (exhaustedIndex.size === 0) return blockers;
  for (const pending of fixed) {
    const freed = new Set(pending.urls);
    const narrowed = new Map<string, string[][]>(
      [...pendingBySite].map(([siteId, lists]): [string, string[][]] => {
        if (siteId !== pending.site_id) return [siteId, lists];
        const at = lists.findIndex((list) => list.join('\u0000') === pending.urls.join('\u0000'));
        return [siteId, at < 0 ? lists : lists.filter((_, index) => index !== at)];
      })
    );
    const lighter: DilutorTally = new Map(
      [...tally].map(([url, sites]) => [
        url,
        new Set(freed.has(url) ? [...sites].filter((siteId) => siteId !== pending.site_id) : [...sites]),
      ])
    );
    const rerun = selectSwapCandidates(ideas, narrowed, lighter);
    const stillExhausted = new Set(rerun.exhausted.map((entry) => entry.idea));
    for (const index of exhaustedIndex) {
      if (!blockers.has(index) && !stillExhausted.has(ideas[index])) {
        blockers.set(index, pending.site_id + '/' + pending.idea_id);
      }
    }
    if (blockers.size === exhaustedIndex.size) break;
  }
  return blockers;
}

export function needsSwapWrite(
  ctx: SwapContext,
  ideas: SwapCandidateIdea[],
  selected: ReadonlyMap<number, string[]>,
  pendingSites: ReadonlySet<string>
): boolean {
  const cycles = (ctx.ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
  const missingOpenEntries = last !== null && last.sites.some((site) => site.state === 'open') &&
    ctx.neverDeployed.some((siteId) => !last.sites.some((site) => site.site_id === siteId));
  // Taint scan is scoped to pendingSites so a live site's tainted pending
  // outside the caller's coverage (rebalance) never forces a write.
  const taint = last !== null && last.sites.some((site) =>
    site.state === 'open' && pendingSites.has(site.site_id) && site.ideas.some((entry) =>
      entry.idea.kind === 'dilutor_refresh' && entry.outcome.status === 'pending' &&
      entry.idea.candidate_urls.some((url) => ctx.withdrawn.has(url))
    )
  );
  return missingOpenEntries || taint || ideas.some((idea, index) => {
    if (idea.pending === undefined) return true;
    const urls = selected.get(index)!;
    const stored = idea.pending.stored;
    return urls.length !== stored.length || urls.some((url, at) => url !== stored[at]);
  });
}

// The single ledger write both openers share. ideasFor runs inside the
// mutate callback against the locked ledger and returns the UpdateIdea[] to
// append for a site ([] appends nothing); it may halt to veto the write.
// notCovered seeds the receipt (deployed carriers for rebalance, [] for
// predeploy); never-deployed sites with an entry that is not open join it
// there. pendingSites gates which open entries drain. livePlacements holds
// the caller's pre-write placement result for every live site the run
// covers; the locked recheck reruns deployedEntryPlacement per entry and
// throws to veto the write, then the results drive live row writes:
// 'append' sites append ideas, 'add' sites get a deployed-baseline row in
// the open cycle, 'open'/'new' get one in a new cycle (create mode).
export async function recordSwapIdeas(
  ctx: SwapContext,
  opts: {
    cycleName: string;
    suggestionsHash: string;
    notCovered: string[];
    pendingSites: ReadonlySet<string>;
    // Pre-write placement per covered live site; rechecked against the
    // locked ledger inside the write (deployed-dilutor-swap C1).
    livePlacements?: ReadonlyMap<string, ReturnType<typeof deployedEntryPlacement>>;
    // Snapshots captured pre-write for live citing sites lacking an open
    // entry; the locked recheck and 'add' row baselines read these.
    liveSnapshots?: ReadonlyMap<string, { meta: SnapshotMeta; tree_root: string } | null>;
    ideasFor: (siteId: string, current: NetworkLedger) => UpdateIdea[];
    // Re-share rewrites applied between the drain and the appends (D6).
    rewrites?: ReshareRewrite[];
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
    reshared: [],
    affected_sites: [],
    written: false,
  };

  const written = await updateNetworkLedger(networkLedgerPath(ctx.networkId), (current: NetworkLedger): NetworkLedger => {
    const cycles = (current.update_cycles as UpdateCycle[] | null | undefined) ?? [];
    const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
    let next = current;
    // Locked recheck: every covered live site's placement is rerun against
    // the locked ledger so a state change since the read pass vetoes the
    // write. 'add' needs the snapshot the caller captured; 'append' sites
    // hold open entries so they take no snapshot read.
    const lockedPlacements = new Map<string, ReturnType<typeof deployedEntryPlacement>>();
    for (const [siteId] of opts.livePlacements ?? []) {
      lockedPlacements.set(
        siteId,
        deployedEntryPlacement(current, ctx.networkId, siteId, opts.liveSnapshots?.get(siteId) ?? null)
      );
    }
    if (last !== null && last.sites.some((site) => site.state === 'open')) {
      receipt.mode = 'append';
      receipt.cycle_id = last.cycle_id;
      // Drain first: every open entry of the last cycle in pendingSites
      // loses its withdrawn candidates before the run's ideas append, so a
      // run that plans nothing still persists the drain. Entries on sites
      // outside pendingSites are never touched. Drained-empty entries stop
      // covering; only a same-replace_url idea appended this run replans one.
      const withdrawnSet = new Set((current.withdrawn_dilutors ?? []).map((entry) => entry.url));
      const drainedEmpty: { site_id: string; idea_id: string; replace_url: string; lost: string[]; slugs?: string[] }[] = [];
      for (const site of last.sites) {
        if (site.state !== 'open' || !opts.pendingSites.has(site.site_id)) continue;
        const { site: drainedSite, drained } = drainPendingIdeaUrls(site, withdrawnSet);
        if (drained.length === 0) continue;
        next = updateOpenSite(next, last.cycle_id, site.site_id, () => drainedSite);
        for (const entry of drained) {
          receipt.drained.push({ site_id: site.site_id, idea_id: entry.idea_id, replace_url: entry.replace_url, lost: entry.lost });
          if (entry.remaining.length === 0) {
            drainedEmpty.push({ site_id: site.site_id, idea_id: entry.idea_id, replace_url: entry.replace_url, lost: entry.lost, slugs: entry.slugs });
          }
        }
      }
      const replannedPairs = new Set<string>();
      // Re-share rewrites land after the drain and before the appends: the
      // same refusal appends get (an identical rejected list for the group
      // halts the write), and a rewrite equal to the stored list skips.
      for (const rewrite of opts.rewrites ?? []) {
        if (rewrite.cycle_id !== last.cycle_id) continue;
        const site = last.sites.find((entry) => entry.site_id === rewrite.site_id);
        const entry = site?.ideas.find((held) => held.idea.idea_id === rewrite.idea_id);
        if (site === undefined || site.state !== 'open' || entry === undefined) continue;
        if (entry.idea.kind !== 'dilutor_refresh' || entry.outcome.status !== 'pending') continue;
        const slugs = rewrite.slugs ?? [];
        if (repeatsRejectedCandidates(siteIdeas(next, rewrite.site_id), { replace_url: rewrite.replace_url, slugs, candidate_urls: rewrite.candidate_urls }, slugs, withdrawnSet)) {
          throw new Error('HALT: REBALANCE_SAME_CANDIDATES: ' + rewrite.site_id + ' already holds a rejected idea for ' + rewrite.replace_url + ' pages=' + slugs.join(',') + ' with the identical candidates');
        }
        // A rewrite attempt counts as replanned even when its list equals
        // the stored one (an already-drained empty mutable re-selecting
        // empty): the drained-empty record must not join unreplanned.
        replannedPairs.add(rewrite.site_id + '/' + rewrite.replace_url);
        const before = next;
        next = setIdeaCandidates(next, last.cycle_id, rewrite.site_id, rewrite.idea_id, rewrite.candidate_urls);
        if (next !== before) {
          receipt.reshared.push({
            site_id: rewrite.site_id,
            idea_id: rewrite.idea_id,
            from: entry.idea.candidate_urls,
            to: rewrite.candidate_urls,
          });
        }
      }
      // Sites the run may write: never-deployed sites plus every covered
      // live site (locked placements), in config order. A never-deployed
      // site keeps the baseline:'none' path; a live 'append' site appends
      // ideas as today and a live 'add' site gains a deployed-baseline row.
      const loopSites = ctx.config.sites
        .map((site) => site.site_id)
        .filter((siteId) => ctx.neverDeployed.includes(siteId) || lockedPlacements.has(siteId));
      for (const siteId of loopSites) {
        const entry = last.sites.find((site) => site.site_id === siteId);
        const locked = lockedPlacements.get(siteId);
        if (locked === undefined && entry !== undefined && entry.state !== 'open') {
          receipt.not_covered.push(siteId);
          continue;
        }
        // ideasFor sees the drained ledger before the site's empty entry
        // exists, so per-site ideas still append to the row added here.
        const ideas = opts.ideasFor(siteId, next);
        if (entry === undefined) {
          const row: CycleSite = locked !== undefined && locked.kind === 'add'
            ? {
                site_id: siteId,
                suggestions_sha256: opts.suggestionsHash,
                baseline_revision: opts.liveSnapshots!.get(siteId)!.meta.revision,
                baseline_dist_tree_hash: opts.liveSnapshots!.get(siteId)!.meta.dist_tree_hash,
                ideas: [],
                state: 'open',
              }
            : {
                site_id: siteId,
                suggestions_sha256: opts.suggestionsHash,
                baseline: 'none',
                ideas: [],
                state: 'open',
              };
          next = addOpenCycleSite(next, last.cycle_id, row);
        }
        const drainedOut = drainedEmpty.filter((record) =>
          record.site_id === siteId && !replannedPairs.has(siteId + '/' + record.replace_url) &&
          (record.slugs !== undefined || !ctx.deployed.has(siteId))
        );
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
      receipt.unreplanned = drainedEmpty
        .filter((record) =>
          opts.pendingSites.has(record.site_id) && !replannedPairs.has(record.site_id + '/' + record.replace_url)
        )
        .map((record) => ({
          ...record,
          cadence: record.slugs === undefined && ctx.deployed.has(record.site_id),
        }));
      receipt.written = next !== current;
    } else {
      receipt.mode = 'create';
      const now = new Date();
      const nowIso = now.toISOString();
      receipt.cycle_id = opts.cycleName + '-' + nowIso.slice(0, 19).replace(/[-:]/g, '') + 'Z';
      // Never-deployed baseline:'none' rows plus live 'open'/'new' rows
      // carrying the deployed baseline, all in config order.
      const sites: CycleSite[] = ctx.config.sites
        .map((site) => site.site_id)
        .filter((siteId) => ctx.neverDeployed.includes(siteId) || lockedPlacements.has(siteId))
        .map((siteId) => {
          const ideas = opts.ideasFor(siteId, next);
          for (const idea of ideas) receipt.ideas.push({ site_id: siteId, idea_id: idea.idea_id });
          const locked = lockedPlacements.get(siteId);
          const rows = ideas.map((idea) => ({ idea, outcome: { status: 'pending' as const }, planned_slug: null }));
          return locked !== undefined && (locked.kind === 'open' || locked.kind === 'new')
            ? {
                site_id: siteId,
                suggestions_sha256: opts.suggestionsHash,
                baseline_revision: locked.baseline.revision,
                baseline_dist_tree_hash: locked.baseline.dist_tree_hash,
                ideas: rows,
                state: 'open' as const,
              }
            : {
                site_id: siteId,
                suggestions_sha256: opts.suggestionsHash,
                baseline: 'none' as const,
                ideas: rows,
                state: 'open' as const,
              };
        });
      next = openUpdateCycle(next, {
        cycle_id: receipt.cycle_id,
        opened_at: nowIso,
        sites,
        gate_intent: null,
      });
      receipt.written = next !== current;
    }
    return next;
  });
  receipt.affected_sites = affectedSites(written, ctx.config);

  const order = new Map(ctx.config.sites.map((site, index) => [site.site_id, index]));
  receipt.not_covered.sort((left, right) => order.get(left)! - order.get(right)!);
  return receipt;
}
