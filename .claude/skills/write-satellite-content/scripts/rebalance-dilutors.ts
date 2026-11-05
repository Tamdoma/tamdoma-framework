#!/usr/bin/env bun
// rebalance-dilutors.ts <network_id>
//
// Opens (or appends into) one update cycle on a network so every dilutor URL
// carried by more than DILUTOR_MAX_SITES_PER_URL sites gets one pending
// dilutor_refresh idea on each never-deployed non-keeper carrier, re-entering
// the existing dilutor_refresh machinery at --at content-review. Citing pages
// are the site's dilutors.json rows for the URL (the same measure verify
// uses); candidates are URLs eligible on every citing page, not linked on
// those pages, and newly takeable under the projected tally each site's new
// lists join before the next site's. All halts happen before the single
// updateNetworkLedger write. Exit 0 on success, 1 on failure, 2 on wrong args.
import { existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import {
  DILUTOR_MAX_SITES_PER_URL,
  dilutorKeepers,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import type { UpdateCycle, UpdateIdea } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { bodyLinks, parseMarkdownDocument } from './content-weaver-contract';
import {
  coveredCitingSlugs,
  groupCitingPages,
  loadSwapContext,
  pendingIdeas,
  recordSwapIdeas,
  repeatsRejectedCandidates,
  selectSwapCandidates,
  siteIdeas,
  uniqueIdeaId,
  type CitingPage,
  type SwapCandidateIdea,
} from './dilutor-opener';

function halt(code: string, detail: string): never {
  throw new Error('HALT: ' + code + ': ' + detail);
}

// The ideas this opener emits: grouped dilutor_refresh ideas always carry
// their citing-page group's slugs.
type PlannedRefresh = Extract<UpdateIdea, { kind: 'dilutor_refresh' }> & { slugs: string[] };

export async function main(args: string[]): Promise<number> {
  const networkId = args[0];
  if (!networkId || args.length !== 1) {
    process.stderr.write('usage: rebalance-dilutors.ts <network_id>\n');
    return 2;
  }

  const ctx = await loadSwapContext(networkId);
  const configOrder = ctx.config.sites.map((site) => site.site_id);

  // Over-cap URLs and their keepers, measured on saved dilutors.json files
  // (the same carriers verify measures). First-seen order, config order.
  const carriersByUrl = new Map<string, Set<string>>();
  for (const siteId of configOrder) {
    const file = ctx.savedDilutors.get(siteId);
    if (file === undefined) continue;
    for (const page of file.pages) {
      for (const entry of page.dilutors) {
        let carriers = carriersByUrl.get(entry.url);
        if (carriers === undefined) {
          carriers = new Set();
          carriersByUrl.set(entry.url, carriers);
        }
        carriers.add(siteId);
      }
    }
  }
  const targets = new Map<string, { url: string; keepers: Set<string>; sites: string[] }>();
  for (const [url, carriers] of carriersByUrl) {
    if (carriers.size <= DILUTOR_MAX_SITES_PER_URL) continue;
    const keepers = new Set(dilutorKeepers(carriers, ctx.deployed, configOrder));
    const sites = ctx.neverDeployed.filter((siteId) => carriers.has(siteId) && !keepers.has(siteId));
    if (sites.length > 0) targets.set(url, { url, keepers, sites });
  }

  // Plan each site's ideas site-then-URL (config order, then first-seen URL
  // order). Slugs a pending idea already covers group nothing new (a
  // slugs-less pending idea covers every citing page); the rest form
  // citing-page groups, one SwapCandidateIdea each, and the shared selector
  // assigns one disjoint list per idea under the projected cap (K7).
  const ideas: SwapCandidateIdea[] = [];
  const citingByPair = new Map<string, string[]>();
  for (const siteId of ctx.neverDeployed) {
    for (const target of targets.values()) {
      if (!target.sites.includes(siteId)) continue;
      const url = target.url;
      const covered = coveredCitingSlugs(ctx.ledger, siteId, url, ctx.withdrawn);
      if (covered === 'all') continue;
      // Citing pages are the dilutors.json rows carrying the URL. A missing
      // eligibility row halts before any write; a missing page file links
      // nothing and only the eligibility set gates.
      const dilutors = ctx.savedDilutors.get(siteId)!;
      const citingSlugs = dilutors.pages
        .filter((page) => page.dilutors.some((entry) => entry.url === url))
        .map((page) => page.slug);
      citingByPair.set(siteId + '/' + url, citingSlugs);
      const uncovered = citingSlugs.filter((slug) => !covered.has(slug));
      if (uncovered.length === 0) continue;
      const pages: CitingPage[] = uncovered.map((slug) => {
        const eligible = ctx.eligibleByKey.get(siteId + '/' + slug);
        if (eligible === undefined) halt('REBALANCE_FIT_PAGE_MISSING', siteId + '/' + slug);
        const file = join(ctx.artifactRoot, siteId, '04-content', 'pages', slug + '.md');
        const linked = new Set<string>();
        if (existsSync(file)) {
          for (const link of bodyLinks(parseMarkdownDocument(readFileSync(file, 'utf8')).body)) {
            linked.add(link.target_url);
          }
        }
        return { slug, eligible: [...eligible], linked };
      });
      for (const group of groupCitingPages(siteId, url, pages, ctx.tally)) {
        ideas.push({
          site_id: siteId,
          replace_url: url,
          slugs: group.slugs,
          eligible: group.eligible,
          linked: group.linked,
        });
      }
    }
  }

  const pendingBySite = new Map(ideas.map((idea) => [
    idea.site_id,
    pendingIdeas(ctx.ledger, idea.site_id, ctx.withdrawn)
      .filter((pending) => pending.kind === 'dilutor_refresh')
      .map((pending) => pending.candidate_urls),
  ]));
  const cycles = (ctx.ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
  // Taint forces the write so the drain lands even when this run plans no
  // idea, but only while a drained idea keeps a candidate: an idea drained
  // to empty is recorded by the next write, since persisting it here could
  // only halt unreplaned.
  const taint = last !== null && last.sites.some((site) =>
    site.state === 'open' && site.ideas.some((entry) =>
      entry.idea.kind === 'dilutor_refresh' &&
      entry.outcome.status === 'pending' &&
      entry.idea.candidate_urls.some((url) => ctx.withdrawn.has(url)) &&
      entry.idea.candidate_urls.some((url) => !ctx.withdrawn.has(url))
    )
  );
  if (ideas.length === 0 && !taint) {
    // Nothing to open anywhere: full pending coverage or no targets. Skip
    // the ledger write; mode mirrors what recordSwapIdeas would report.
    process.stdout.write(JSON.stringify({
      network_id: ctx.networkId,
      cycle_id: last === null ? '' : last.cycle_id,
      mode: last !== null && last.sites.some((site) => site.state === 'open') ? 'append' : 'create',
      ideas: [],
      not_covered: ctx.deployedSites.filter((siteId) =>
        [...carriersByUrl.values()].some((carriers) => carriers.size > DILUTOR_MAX_SITES_PER_URL && carriers.has(siteId))
      ),
    }) + '\n');
    return 0;
  }

  const { lists, exhausted } = selectSwapCandidates(ideas, pendingBySite, ctx.tally);
  if (exhausted.length > 0) {
    halt('REBALANCE_NO_CANDIDATES', exhausted.map((entry) => {
      // The raw fit count is the subtracted eligible list plus the URLs
      // withdrawal took from every page in the group.
      const lost = [...ctx.withdrawn].filter((url) =>
        entry.idea.slugs.every((slug) => (ctx.withdrawnByKey.get(entry.idea.site_id + '/' + slug) ?? []).includes(url))
      );
      return entry.idea.site_id + ' replace ' + entry.idea.replace_url +
        ' eligible_on_citing_pages=' + String(entry.counts.eligible_on_citing_pages + lost.length) +
        ' after_linked=' + String(entry.counts.after_linked) +
        ' after_cap=' + String(entry.counts.after_cap) +
        ' after_reserved=' + String(entry.counts.after_reserved) +
        ' pages=' + entry.idea.slugs.join(',') +
        (lost.length === 0 ? '' : ' withdrawn=' + lost.join(','));
    }).join('; '));
  }
  const planned = new Map<string, PlannedRefresh[]>();
  for (const idea of ideas) {
    const key = idea.site_id + '/' + idea.replace_url + '/' + idea.slugs[0];
    const siteIdeasList = planned.get(idea.site_id) ?? [];
    siteIdeasList.push({
      kind: 'dilutor_refresh',
      idea_id: 'site-dilutor-' + sha256(idea.replace_url + '/' + idea.slugs[0]).slice(0, 8),
      replace_url: idea.replace_url,
      candidate_urls: lists.get(key)!,
      slugs: idea.slugs,
    });
    planned.set(idea.site_id, siteIdeasList);
  }

  const receipt = await recordSwapIdeas(ctx, {
    cycleName: 'rebalance-dilutors',
    suggestionsHash: sha256('rebalance-dilutors'),
    notCovered: ctx.deployedSites.filter((siteId) =>
      [...carriersByUrl.values()].some((carriers) => carriers.size > DILUTOR_MAX_SITES_PER_URL && carriers.has(siteId))
    ),
    ideasFor: (siteId: string, current: NetworkLedger): UpdateIdea[] => {
      const ideas = planned.get(siteId) ?? [];
      if (ideas.length === 0) return [];
      const lockedWithdrawn = new Set((current.withdrawn_dilutors ?? []).map((entry) => entry.url));
      const existing = siteIdeas(current, siteId);
      return ideas
        .filter((idea) => {
          const covered = coveredCitingSlugs(current, siteId, idea.replace_url, lockedWithdrawn);
          return covered !== 'all' && !idea.slugs.some((slug) => covered.has(slug));
        })
        .map((idea) => {
          // A rejected idea for the same page group with the identical
          // candidate list means the repair already failed once; widen fit
          // first. A slugs-less rejected idea counts as every citing page.
          if (repeatsRejectedCandidates(existing, idea, citingByPair.get(siteId + '/' + idea.replace_url)!)) {
            halt('REBALANCE_SAME_CANDIDATES', siteId + ' already holds a rejected idea for ' + idea.replace_url + ' pages=' + idea.slugs.join(',') + ' with the identical candidates');
          }
          return { ...idea, idea_id: uniqueIdeaId(existing.map((held) => ({ idea: held.idea })), idea.idea_id) };
        });
    },
  });
  if (receipt.unreplanned.length > 0) {
    halt('REBALANCE_NO_CANDIDATES', receipt.unreplanned.map((entry) =>
      entry.site_id + ' replace ' + entry.replace_url + ' lost=' + entry.lost.join(',')
    ).join('; '));
  }

  process.stdout.write(JSON.stringify(receipt) + '\n');
  return 0;
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
      process.exitCode = 1;
    });
}
