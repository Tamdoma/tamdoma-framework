#!/usr/bin/env bun
// predeploy-dilutor-swap.ts <network_id> <failed_url>
//
// Opens (or appends into) one update cycle on a never-deployed network so a
// dead dilutor URL is swapped through the existing dilutor_refresh machinery
// at --at content-review. Every never-deployed site gets an open
// baseline:'none' entry; citing sites carry one pending dilutor_refresh idea
// whose candidate_urls are the intersection of the citing pages' eligible
// URLs, minus the failed URL and every URL any citing page already links.
// All halts happen before the single updateNetworkLedger write. Exit 0 on
// success, 1 on failure, 2 on wrong args.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import {
  appendWithdrawal,
  type UpdateCycle,
  type UpdateIdea,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  readNetworkLedger,
  updateNetworkLedger,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { bodyLinks, parseMarkdownDocument } from './content-weaver-contract';
import {
  collectPendingSwapIdeas,
  coveredCitingSlugs,
  groupCitingPages,
  loadSwapContext,
  recordSwapIdeas,
  repeatsRejectedCandidates,
  selectSwapCandidates,
  singleBlockers,
  siteIdeas,
  uniqueIdeaId,
  type CitingPage,
  type ReshareRewrite,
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
  const failedUrl = args[1];
  if (!networkId || !failedUrl || args.length !== 2) {
    process.stderr.write('usage: predeploy-dilutor-swap.ts <network_id> <failed_url>\n');
    return 2;
  }

  // The withdrawal record is this run's first ledger write: it precedes
  // context load so the same run's eligibility subtraction already includes
  // it, and it survives every later halt or early return. An already listed
  // URL skips the write so a rerun leaves the ledger byte-identical.
  const priorLedger = await readNetworkLedger(networkId);
  const alreadyWithdrawn: boolean = (priorLedger.withdrawn_dilutors ?? []).some((entry) => entry.url === failedUrl);
  if (!alreadyWithdrawn) {
    await updateNetworkLedger(networkLedgerPath(networkId), (current) =>
      appendWithdrawal(current, failedUrl, new Date().toISOString())
    );
  }

  const ctx = await loadSwapContext(networkId);

  // One citing-page universe per (site, url): sitemap pages whose body links
  // url. The new-idea loop uses it for failed_url; collectPendingSwapIdeas
  // calls citingPagesFor for a mutable pending without slugs, where it must
  // reproduce the universe a fresh group would use for that replace_url.
  const citingSlugsFor = (siteId: string, url: string): { slug: string; links: Set<string> }[] => {
    const citing: { slug: string; links: Set<string> }[] = [];
    for (const page of ctx.sitemaps.get(siteId)!.pages) {
      const links = new Set(
        bodyLinks(
          parseMarkdownDocument(
            readFileSync(join(ctx.artifactRoot, siteId, '04-content', 'pages', page.slug + '.md'), 'utf8')
          ).body
        ).map((link) => link.target_url)
      );
      if (links.has(url)) citing.push({ slug: page.slug, links });
    }
    return citing;
  };
  const citingPagesFor = (siteId: string, url: string): CitingPage[] =>
    citingSlugsFor(siteId, url).map((citing) => {
      const eligible = ctx.eligibleByKey.get(siteId + '/' + citing.slug);
      if (eligible === undefined) halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + citing.slug);
      return { slug: citing.slug, eligible: [...eligible], linked: citing.links };
    });

  // Pending dilutor_refresh ideas without a valid choice re-enter the
  // selector beside this run's new ideas under plan.tally (rebuilt without
  // their lists); fixed pendings keep excluding via plan.fixed lists.
  const plan = collectPendingSwapIdeas(ctx, citingPagesFor);

  // Per never-deployed site: sitemap slugs whose body links failed_url.
  // Slugs a pending idea already covers group nothing new (a slugs-less
  // pending idea covers every citing page; mutable pendings keep covering
  // via plan.mutableIds even when their drained list reads empty); the rest
  // form citing-page groups, one SwapCandidateIdea each, carrying the raw
  // eligible intersection and the union of linked URLs. A missing
  // eligibility row halts. The shared selector assigns one list per idea
  // under the projected cap with per-site disjoint candidates (K7).
  const newIdeas: SwapCandidateIdea[] = [];
  const citingBySite = new Map<string, string[]>();
  for (const siteId of ctx.neverDeployed) {
    const citingSlugs = citingSlugsFor(siteId, failedUrl);
    if (citingSlugs.length === 0) continue;
    citingBySite.set(siteId, citingSlugs.map((page) => page.slug));
    const covered = coveredCitingSlugs(ctx.ledger, siteId, failedUrl, ctx.withdrawn, plan.mutableIds);
    if (covered === 'all') continue;
    const pages: CitingPage[] = citingSlugs
      .filter((citing) => !covered.has(citing.slug))
      .map((citing) => {
        const eligible = ctx.eligibleByKey.get(siteId + '/' + citing.slug);
        if (eligible === undefined) halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + citing.slug);
        return { slug: citing.slug, eligible: [...eligible], linked: citing.links };
      });
    if (pages.length === 0) continue;
    for (const group of groupCitingPages(siteId, failedUrl, pages, plan.tally)) {
      newIdeas.push({
        site_id: siteId,
        replace_url: failedUrl,
        slugs: group.slugs,
        eligible: group.eligible,
        linked: group.linked,
      });
    }
  }

  // Selector order: mutable pendings first (config/ledger order), then this
  // run's new ideas.
  const ideas: SwapCandidateIdea[] = [...plan.ideas, ...newIdeas];

  // The URL must belong to the network's dilutor space: eligible somewhere
  // on the raw (unsubtracted) union, cited on a never-deployed page, or
  // already withdrawn before this run.
  if (!alreadyWithdrawn && !ctx.boundUrls.has(failedUrl) && citingBySite.size === 0) {
    halt('PREDEPLOY_URL_NOT_BOUND', failedUrl);
  }

  // Fixed pendings' subtracted lists keep excluding; a mutable pending's
  // list never joins pendingBySite so the re-share can keep or re-pick its
  // stored URLs.
  const pendingBySite = new Map<string, string[][]>();
  for (const fixed of plan.fixed) {
    const lists = pendingBySite.get(fixed.site_id) ?? [];
    lists.push(fixed.urls);
    pendingBySite.set(fixed.site_id, lists);
  }
  const cycles = (ctx.ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
  // Taint forces the write so the drain lands even when this run plans no
  // idea, full drains included: a pending idea whose candidates are all
  // withdrawn must not survive the run still choosable — the write persists
  // the empty list and halts unreplaned (brief criterion 4).
  const taint = last !== null && last.sites.some((site) =>
    site.state === 'open' && site.ideas.some((entry) =>
      entry.idea.kind === 'dilutor_refresh' &&
      entry.outcome.status === 'pending' &&
      entry.idea.candidate_urls.some((url) => ctx.withdrawn.has(url))
    )
  );
  if (ideas.length === 0 && plan.ideas.length === 0 && !taint) {
    // Nothing to open anywhere: no citing site or full pending coverage.
    // Skip the ledger write; mode mirrors what recordSwapIdeas would report.
    process.stdout.write(JSON.stringify({
      network_id: ctx.networkId,
      cycle_id: last === null ? '' : last.cycle_id,
      mode: last !== null && last.sites.some((site) => site.state === 'open') ? 'append' : 'create',
      ideas: [],
      not_covered: ctx.deployedSites,
    }) + '\n');
    return 0;
  }

  const { byIndex, exhausted } = selectSwapCandidates(ideas, pendingBySite, plan.tally);
  if (exhausted.length > 0) {
    const blockers = singleBlockers(ideas, pendingBySite, plan.tally, plan.fixed);
    halt('PREDEPLOY_NO_CANDIDATES', exhausted.map((entry) => {
      // The raw fit count is the subtracted eligible list plus the URLs
      // withdrawal took from every page in the group.
      const lost = [...ctx.withdrawn].filter((url) =>
        entry.idea.slugs.every((slug) => (ctx.withdrawnByKey.get(entry.idea.site_id + '/' + slug) ?? []).includes(url))
      );
      const blockedBy = blockers.get(ideas.indexOf(entry.idea));
      return entry.idea.site_id + ' replace ' + entry.idea.replace_url +
        ' eligible_on_citing_pages=' + String(entry.counts.eligible_on_citing_pages + lost.length) +
        ' after_linked=' + String(entry.counts.after_linked) +
        ' after_cap=' + String(entry.counts.after_cap) +
        ' after_reserved=' + String(entry.counts.after_reserved) +
        ' pages=' + entry.idea.slugs.join(',') +
        (lost.length === 0 ? '' : ' withdrawn=' + lost.join(',')) +
        (blockedBy === undefined ? '' : ' blocked_by=' + blockedBy);
    }).join('; '));
  }
  // Result lists are looked up by combined-array index: a mutable pending's
  // slugs[0] can collide with a new group's lists key.
  const rewrites: ReshareRewrite[] = [];
  const planned = new Map<string, PlannedRefresh[]>();
  for (const [index, idea] of ideas.entries()) {
    const candidateUrls = byIndex.get(index)!;
    if (idea.pending !== undefined) {
      rewrites.push({
        site_id: idea.site_id,
        cycle_id: idea.pending.cycle_id,
        idea_id: idea.pending.idea_id,
        replace_url: idea.replace_url,
        slugs: idea.slugs,
        candidate_urls: candidateUrls,
      });
      continue;
    }
    const siteIdeasList = planned.get(idea.site_id) ?? [];
    siteIdeasList.push({
      kind: 'dilutor_refresh',
      idea_id: 'site-dilutor-' + sha256(idea.replace_url + '/' + idea.slugs[0]).slice(0, 8),
      replace_url: idea.replace_url,
      candidate_urls: candidateUrls,
      slugs: idea.slugs,
    });
    planned.set(idea.site_id, siteIdeasList);
  }

  const suggestionsHash = sha256('predeploy-dilutor-swap:' + failedUrl);

  const receipt = await recordSwapIdeas(ctx, {
    cycleName: 'predeploy-dilutor-swap',
    suggestionsHash,
    notCovered: ctx.deployedSites,
    rewrites,
    ideasFor: (siteId, current): UpdateIdea[] => {
      const ideas = planned.get(siteId) ?? [];
      if (ideas.length === 0) return [];
      const lockedWithdrawn = new Set((current.withdrawn_dilutors ?? []).map((entry) => entry.url));
      const cycles = (current.update_cycles as { sites: { site_id: string; state: string; ideas: { idea: UpdateIdea; outcome: { status: string } }[] }[] } | null | undefined) ?? [];
      const entry = cycles.flatMap((cycle) => cycle.sites).find((site) => site.site_id === siteId && site.state === 'open');
      const existingIdeas = entry === undefined ? [] : entry.ideas;
      return ideas
        .filter((idea) => {
          const covered = coveredCitingSlugs(current, siteId, idea.replace_url, lockedWithdrawn, plan.mutableIds);
          return covered !== 'all' && !idea.slugs.some((slug) => covered.has(slug));
        })
        .map((idea) => {
          if (repeatsRejectedCandidates(siteIdeas(current, siteId), idea, citingBySite.get(siteId)!)) {
            halt('REBALANCE_SAME_CANDIDATES', siteId + ' already holds a rejected idea for ' + idea.replace_url + ' pages=' + idea.slugs.join(',') + ' with the identical candidates');
          }
          return { ...idea, idea_id: uniqueIdeaId(existingIdeas, idea.idea_id) };
        });
    },
  });
  if (receipt.unreplanned.length > 0) {
    halt('PREDEPLOY_NO_CANDIDATES', receipt.unreplanned.map((entry) =>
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
