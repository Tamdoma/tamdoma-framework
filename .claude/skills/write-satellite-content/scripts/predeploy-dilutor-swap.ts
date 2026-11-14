#!/usr/bin/env bun
// predeploy-dilutor-swap.ts <network_id> <failed_url>
//
// Repairs one dead dilutor URL on never-deployed and live sites alike. Every
// read-only refusal runs before the first ledger write — the withdrawal —
// then the run opens (or appends into) one update cycle: never-deployed
// sites get baseline:'none' open entries while live citing sites get open
// entries carrying their deployed snapshot baseline or ideas appended into
// the open entry they already hold, each through the deployedEntryPlacement
// check republishSite shares. Citing sites carry one pending dilutor_refresh
// idea per citing-page group whose candidate_urls are the intersection of
// the citing pages' eligible URLs, minus the failed URL and every URL any
// citing page already links. The withdrawal is permanent network-wide: the
// URL is subtracted from eligibility everywhere and never offered again.
// Live-site placements recheck inside the locked write. Exit 0 on success,
// 1 on failure, 2 on wrong args.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import {
  affectedSites,
  appendWithdrawal,
  type UpdateCycle,
  type UpdateIdea,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  currentSnapshot,
  type SnapshotMeta,
} from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import {
  updateNetworkLedger,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { deployedEntryPlacement } from '../../admin-satellite-republish/scripts/republish';
import { bodyLinks, parseMarkdownDocument } from './content-weaver-contract';
import {
  collectPendingSwapIdeas,
  coveredCitingSlugs,
  groupCitingPages,
  loadSwapContext,
  needsSwapWrite,
  recordSwapIdeas,
  repeatsRejectedCandidates,
  selectSwapCandidates,
  singleBlockers,
  siteIdeas,
  uniqueIdeaId,
  type CitingPage,
  type ReshareRewrite,
  type SwapCandidateIdea,
  type SwapContext,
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

  // Read-only pass (D2): context load, the citing scan, every fit refusal
  // and every live-site precondition run before the first ledger write, so
  // a refused run leaves the ledger byte-identical.
  const ctx0 = await loadSwapContext(networkId);
  const alreadyWithdrawn = (ctx0.ledger.withdrawn_dilutors ?? []).some((entry) => entry.url === failedUrl);

  // One citing-page universe per (site, url): sitemap pages whose body links
  // url. The new-idea loop uses it for failed_url; collectPendingSwapIdeas
  // calls citingPagesFor for a mutable pending without slugs, where it must
  // reproduce the universe a fresh group would use for that replace_url.
  // Live and never-deployed sites share the body-link rule: a fit refresh
  // freezes the row without rewriting page bodies, so a live page can cite
  // a URL its current row no longer offers.
  const citingSlugsFor = (ctx: SwapContext) => (siteId: string, url: string): { slug: string; links: Set<string> }[] => {
    const sitemap = ctx.sitemaps.get(siteId);
    if (sitemap === undefined) return [];
    const citing: { slug: string; links: Set<string> }[] = [];
    for (const page of sitemap.pages) {
      // A sitemap page without a written page file links nothing.
      const file = join(ctx.artifactRoot, siteId, '04-content', 'pages', page.slug + '.md');
      if (!existsSync(file)) continue;
      const links = new Set(
        bodyLinks(
          parseMarkdownDocument(readFileSync(file, 'utf8')).body
        ).map((link) => link.target_url)
      );
      if (!links.has(url)) continue;
      if (ctx.eligibleByKey.get(siteId + '/' + page.slug) === undefined) {
        halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + page.slug);
      }
      citing.push({ slug: page.slug, links });
    }
    return citing;
  };
  const citingPagesFor = (ctx: SwapContext) => (siteId: string, url: string): CitingPage[] =>
    citingSlugsFor(ctx)(siteId, url).map((citing) => {
      const eligible = ctx.eligibleByKey.get(siteId + '/' + citing.slug);
      if (eligible === undefined) halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + citing.slug);
      return { slug: citing.slug, eligible: [...eligible], linked: citing.links };
    });

  // The citing scan covers every configured site, live sites included:
  // never-deployed citers get the standard idea path, deployed citers the
  // placement preconditions below. A site without a recorded sitemap cites
  // nothing.
  const citingBySite = new Map<string, { slug: string; links: Set<string> }[]>();
  for (const site of ctx0.config.sites) {
    const citing = citingSlugsFor(ctx0)(site.site_id, failedUrl);
    if (citing.length > 0) citingBySite.set(site.site_id, citing);
  }
  // The URL must belong to the network's dilutor space: eligible somewhere
  // on the raw (unsubtracted) union, cited on a configured page, or already
  // withdrawn before this run.
  if (!alreadyWithdrawn && !ctx0.boundUrls.has(failedUrl) && citingBySite.size === 0) {
    halt('PREDEPLOY_URL_NOT_BOUND', failedUrl);
  }

  // Live citing sites run the shared placement check (D11): sites holding
  // an open entry append and need no snapshot read; the rest get a
  // snapshot read and the baseline checks. Every deployed citer that is
  // not live is refused inside deployedEntryPlacement's own order
  // (SATELLITE_REPUBLISH_REFUSED precedes the snapshot and busy checks),
  // which is Q8's pre-write refusal for every non-live state. The captured
  // snapshots feed the locked recheck inside recordSwapIdeas.
  const liveCiting = [...citingBySite.keys()].filter((siteId) => ctx0.deployed.has(siteId));
  const liveSnapshots = new Map<string, { meta: SnapshotMeta; tree_root: string } | null>();
  const livePlacements = new Map<string, ReturnType<typeof deployedEntryPlacement>>();
  for (const siteId of liveCiting) {
    if (!ctx0.openEntrySites.has(siteId)) {
      liveSnapshots.set(siteId, await currentSnapshot(networkId, siteId));
    }
    livePlacements.set(
      siteId,
      deployedEntryPlacement(ctx0.ledger, networkId, siteId, liveSnapshots.get(siteId) ?? null)
    );
  }

  // The withdrawal record is the run's first ledger write (D2), after every
  // read-only refusal. It is permanent and deduplicated by url, so a rerun
  // leaves the ledger byte-identical.
  if (!alreadyWithdrawn) {
    await updateNetworkLedger(networkLedgerPath(networkId), (current) =>
      appendWithdrawal(current, failedUrl, new Date().toISOString())
    );
  }

  // Fresh context: the withdrawal joins the subtraction this run plans under.
  const ctx = await loadSwapContext(networkId);
  // Pending rules cover never-deployed sites plus every live site holding an
  // open entry; live citing sites add new-idea grouping below.
  const pendingSites = new Set<string>([
    ...ctx.neverDeployed,
    ...[...ctx0.deployed].filter((siteId) => ctx0.openEntrySites.has(siteId)),
  ]);

  // Pending dilutor_refresh ideas without a valid choice re-enter the
  // selector beside this run's new ideas under plan.tally (rebuilt without
  // their lists); fixed pendings keep excluding via plan.fixed lists.
  const plan = collectPendingSwapIdeas(ctx, citingPagesFor(ctx), pendingSites);

  // Per citing site (config order): sitemap slugs whose body links
  // failed_url. Slugs a pending idea already covers group nothing new (a
  // slugs-less pending idea covers every citing page; mutable pendings keep
  // covering via plan.mutableIds even when their drained list reads empty);
  // the rest form citing-page groups, one SwapCandidateIdea each, carrying
  // the raw eligible intersection and the union of linked URLs. The shared
  // selector assigns one list per idea under the projected cap with per-site
  // disjoint candidates (K7).
  const newIdeas: SwapCandidateIdea[] = [];
  for (const site of ctx.config.sites) {
    const siteId = site.site_id;
    const citing = citingBySite.get(siteId);
    if (citing === undefined) continue;
    const covered = coveredCitingSlugs(ctx.ledger, siteId, failedUrl, ctx.withdrawn, plan.mutableIds);
    if (covered === 'all') continue;
    const pages: CitingPage[] = citing
      .filter((page) => !covered.has(page.slug))
      .map((page) => {
        const eligible = ctx.eligibleByKey.get(siteId + '/' + page.slug);
        if (eligible === undefined) halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + page.slug);
        return { slug: page.slug, eligible: [...eligible], linked: page.links };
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
  const { byIndex, exhausted } = selectSwapCandidates(ideas, pendingBySite, plan.tally);
  // The raw fit count is the subtracted eligible list plus the URLs
  // withdrawal took from every page in the group.
  const exhaustDetail = (entry: (typeof exhausted)[number], blockers: ReadonlyMap<number, string>): string => {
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
  };
  // An exhausted existing live pending routes through the write path so
  // the ledger keeps its drained list before the unreplanned halt names
  // it (criterion 3's persisted-drain contract). Every other exhaustion —
  // fresh groups and never-deployed pendings — halts before the write
  // with only the withdrawal recorded.
  const exhaustedIndexes = new Set(
    exhausted.map((entry) => ideas.indexOf(entry.idea)).filter((index) => index >= 0)
  );
  const pendingExhausted = new Set(
    [...exhaustedIndexes].filter((index) => ideas[index].pending !== undefined && ctx.deployed.has(ideas[index].site_id))
  );
  if (exhausted.length > 0 && pendingExhausted.size === 0) {
    const blockers = singleBlockers(ideas, pendingBySite, plan.tally, plan.fixed);
    halt('PREDEPLOY_NO_CANDIDATES', exhausted.map((entry) => exhaustDetail(entry, blockers)).join('; '));
  }
  if (!needsSwapWrite(ctx, ideas, byIndex, pendingSites)) {
    process.stdout.write(JSON.stringify({
      network_id: ctx.networkId,
      cycle_id: last === null ? '' : last.cycle_id,
      mode: last !== null && last.sites.some((site) => site.state === 'open') ? 'append' : 'create',
      ideas: [],
      not_covered: ctx.neverDeployed.filter((siteId) => !ctx.openEntrySites.has(siteId)),
      drained: [],
      unreplanned: [],
      reshared: [],
      affected_sites: affectedSites(ctx.ledger, ctx.config),
      written: false,
      withdrawn_url: failedUrl,
      withdrawal_effect: 'permanent network-wide',
    }) + '\n');
    return 0;
  }
  // Result lists are looked up by combined-array index: a mutable pending's
  // slugs[0] can collide with a new group's lists key.
  const rewrites: ReshareRewrite[] = [];
  const planned = new Map<string, PlannedRefresh[]>();
  for (const [index, idea] of ideas.entries()) {
    if (exhaustedIndexes.has(index)) continue;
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
  const citingSlugsBySite = new Map(
    [...citingBySite].map(([siteId, citing]) => [siteId, citing.map((page) => page.slug)])
  );

  const receipt = await recordSwapIdeas(ctx, {
    cycleName: 'predeploy-dilutor-swap',
    suggestionsHash,
    notCovered: [],
    pendingSites,
    livePlacements,
    liveSnapshots,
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
          if (repeatsRejectedCandidates(siteIdeas(current, siteId), idea, citingSlugsBySite.get(siteId)!)) {
            halt('REBALANCE_SAME_CANDIDATES', siteId + ' already holds a rejected idea for ' + idea.replace_url + ' pages=' + idea.slugs.join(',') + ' with the identical candidates');
          }
          return { ...idea, idea_id: uniqueIdeaId(existingIdeas, idea.idea_id) };
        });
    },
  });
  // Cadence entries (live slugs-less pendings drained to none) are resolved
  // by content-review, not this halt. Exhausted entries that could not land
  // an append still name their counts here once the drain is persisted.
  const unreplanned = receipt.unreplanned.filter((entry) => !entry.cadence);
  const unreplannedPairs = new Set(unreplanned.map((entry) => entry.site_id + '\u0000' + entry.replace_url));
  const freshDetail = pendingExhausted.size === 0 ? '' : exhausted
    .filter((entry) => !unreplannedPairs.has(entry.idea.site_id + '\u0000' + entry.idea.replace_url))
    .map((entry) => exhaustDetail(entry, singleBlockers(ideas, pendingBySite, plan.tally, plan.fixed)))
    .join('; ');
  if (unreplanned.length > 0 || freshDetail !== '') {
    halt('PREDEPLOY_NO_CANDIDATES', [
      ...unreplanned.map((entry) =>
        entry.site_id + '/' + entry.idea_id + ' replace ' + entry.replace_url + ' lost=' + entry.lost.join(',')),
      ...(freshDetail === '' ? [] : [freshDetail]),
    ].join('; '));
  }

  process.stdout.write(JSON.stringify({
    ...receipt,
    withdrawn_url: failedUrl,
    withdrawal_effect: 'permanent network-wide',
  }) + '\n');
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
