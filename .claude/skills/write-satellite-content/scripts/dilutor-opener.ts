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
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import type { Sitemap } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import {
  admitDilutorUrls,
  assertFitCurrent,
  configHash,
  eligibleBySlug,
  loadDilutorEligibility,
  pagesHash,
  projectedDilutorTally,
  type DilutorTally,
  type EligibilityFile,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { loadDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import type { DilutorsFile } from '../../arch-plan-satellite-network/scripts/link-allocator';
import type { SiteDrawResult } from '../../_shared/scripts/site-draws';
import { deployedSiteIds } from '../../../workspaces/seo/satellite-network/lib/deployed-set';
import {
  networkArtifactRoot,
  networkConfigPath,
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  addOpenCycleSite,
  appendCycleIdeas,
  openUpdateCycle,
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

  // Fit binding: config bytes, frozen citations bytes and the sitemap pages in
  // config order; a stale axis halts PLAN_FIT_STALE before any write.
  const sitemaps = new Map(
    config.sites.map((site) => [
      site.site_id,
      loadSitemap(join(artifactRoot, site.site_id, '03-ia', 'sitemap.json')),
    ])
  );
  assertFitCurrent(eligibility, {
    configHash: configHash(configRaw),
    citationsSha256: sha256(citationsBytes),
    pagesHash: pagesHash(
      config.sites.map((site) => ({
        site_id: site.site_id,
        sitemap: { pages: sitemaps.get(site.site_id)!.pages },
      })) as SiteDrawResult[]
    ),
  });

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
    eligibleByKey: eligibleBySlug(eligibility),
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
}

// The unique id rule both openers share: base plus -2, -3... against the
// idea ids the site's entry already holds.
export function uniqueIdeaId(existing: { idea: { idea_id: string } }[], base: string): string {
  const taken = new Set(existing.map((entry) => entry.idea.idea_id));
  let ideaId = base;
  for (let suffix = 2; taken.has(ideaId); suffix += 1) ideaId = base + '-' + String(suffix);
  return ideaId;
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

// Whether the site holds a pending idea on an open entry anywhere in the
// ledger's cycles (the same open-site condition the tally uses).
export function pendingIdeas(current: NetworkLedger, siteId: string): UpdateIdea[] {
  const cycles = (current.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  return cycles.flatMap((cycle) =>
    cycle.sites
      .filter((site) => site.site_id === siteId && site.state === 'open')
      .flatMap((site) =>
        site.ideas
          .filter((entry) => entry.outcome.status === 'pending')
          .map((entry) => entry.idea)
      )
  );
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
  };

  await updateNetworkLedger(networkLedgerPath(ctx.networkId), (current: NetworkLedger): NetworkLedger => {
    const cycles = (current.update_cycles as UpdateCycle[] | null | undefined) ?? [];
    const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
    let next = current;
    if (last !== null && last.sites.some((site) => site.state === 'open')) {
      receipt.mode = 'append';
      receipt.cycle_id = last.cycle_id;
      for (const siteId of ctx.neverDeployed) {
        const entry = last.sites.find((site) => site.site_id === siteId);
        if (entry === undefined) {
          next = addOpenCycleSite(next, last.cycle_id, {
            site_id: siteId,
            suggestions_sha256: opts.suggestionsHash,
            baseline: 'none',
            ideas: [],
            state: 'open',
          });
        }
        if (entry !== undefined && entry.state !== 'open') {
          receipt.not_covered.push(siteId);
          continue;
        }
        const ideas = opts.ideasFor(siteId, next);
        if (ideas.length === 0) continue;
        next = appendCycleIdeas(next, last.cycle_id, siteId, ideas);
        for (const idea of ideas) receipt.ideas.push({ site_id: siteId, idea_id: idea.idea_id });
      }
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
