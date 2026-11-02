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
  admitDilutorUrls,
  DILUTOR_MAX_SITES_PER_URL,
  dilutorKeepers,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import type { UpdateCycle, UpdateIdea } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { bodyLinks, parseMarkdownDocument } from './content-weaver-contract';
import {
  loadSwapContext,
  pendingIdeas,
  recordSwapIdeas,
  selectSwapCandidates,
  siteIdeas,
  uniqueIdeaId,
  type SwapCandidateIdea,
} from './dilutor-opener';

function halt(code: string, detail: string): never {
  throw new Error('HALT: ' + code + ': ' + detail);
}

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
  // order). A pair whose site already holds a pending idea for the URL opens
  // nothing new; the shared selector assigns one disjoint list per idea
  // under the projected cap (K7).
  const ideas: SwapCandidateIdea[] = [];
  for (const siteId of ctx.neverDeployed) {
    for (const target of targets.values()) {
      if (!target.sites.includes(siteId)) continue;
      const url = target.url;
      if (
        pendingIdeas(ctx.ledger, siteId).some(
          (idea) => idea.kind === 'dilutor_refresh' && idea.replace_url === url
        )
      ) {
        continue;
      }
      // Citing pages are the dilutors.json rows carrying the URL. A missing
      // eligibility row halts before any write; a missing page file links
      // nothing and only the eligibility set gates.
      const dilutors = ctx.savedDilutors.get(siteId)!;
      const citingSlugs = dilutors.pages
        .filter((page) => page.dilutors.some((entry) => entry.url === url))
        .map((page) => page.slug);
      const linked = new Set<string>();
      for (const slug of citingSlugs) {
        const file = join(ctx.artifactRoot, siteId, '04-content', 'pages', slug + '.md');
        if (!existsSync(file)) continue;
        for (const link of bodyLinks(parseMarkdownDocument(readFileSync(file, 'utf8')).body)) {
          linked.add(link.target_url);
        }
      }
      const firstSet = ctx.eligibleByKey.get(siteId + '/' + citingSlugs[0]);
      if (firstSet === undefined) {
        halt('REBALANCE_FIT_PAGE_MISSING', siteId + '/' + citingSlugs[0]);
      }
      const eligible = [...firstSet]
        .filter((candidate) =>
          citingSlugs.every((slug) => {
            const set = ctx.eligibleByKey.get(siteId + '/' + slug);
            if (set === undefined) halt('REBALANCE_FIT_PAGE_MISSING', siteId + '/' + slug);
            return set.has(candidate);
          })
        );
      ideas.push({ site_id: siteId, replace_url: url, eligible, linked });
    }
  }

  const pendingBySite = new Map(ideas.map((idea) => [
    idea.site_id,
    pendingIdeas(ctx.ledger, idea.site_id)
      .filter((pending) => pending.kind === 'dilutor_refresh')
      .map((pending) => pending.candidate_urls),
  ]));
  const { lists, exhausted } = selectSwapCandidates(ideas, pendingBySite, ctx.tally);
  if (exhausted.length > 0) {
    halt('REBALANCE_NO_CANDIDATES', exhausted.map((entry) =>
      entry.idea.site_id + ' replace ' + entry.idea.replace_url +
      ' eligible_on_citing_pages=' + String(entry.counts.eligible_on_citing_pages) +
      ' after_linked=' + String(entry.counts.after_linked) +
      ' after_cap=' + String(entry.counts.after_cap) +
      ' after_reserved=' + String(entry.counts.after_reserved)
    ).join('; '));
  }
  const planned = new Map<string, UpdateIdea[]>();
  for (const idea of ideas) {
    admitDilutorUrls(ctx.tally, idea.site_id, lists.get(idea.site_id + '/' + idea.replace_url)!);
    const siteIdeasList = planned.get(idea.site_id) ?? [];
    siteIdeasList.push({
      kind: 'dilutor_refresh',
      idea_id: 'site-dilutor-' + sha256(idea.replace_url).slice(0, 8),
      replace_url: idea.replace_url,
      candidate_urls: lists.get(idea.site_id + '/' + idea.replace_url)!,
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
      const existing = siteIdeas(current, siteId);
      return ideas
        .filter(
          (idea) =>
            !pendingIdeas(current, siteId).some(
              (held) => held.kind === 'dilutor_refresh' && held.replace_url === idea.replace_url
            )
        )
        .map((idea) => {
          // A rejected idea for the same URL with the identical candidate
          // list means the repair already failed once; widen fit first.
          const repeated = existing.some(
            (held) =>
              held.idea.kind === 'dilutor_refresh' &&
              held.idea.replace_url === idea.replace_url &&
              held.outcome.status === 'rejected' &&
              held.idea.candidate_urls.length === idea.candidate_urls.length &&
              held.idea.candidate_urls.every((candidate, index) => candidate === idea.candidate_urls[index])
          );
          if (repeated) {
            halt('REBALANCE_SAME_CANDIDATES', siteId + ' already holds a rejected idea for ' + idea.replace_url + ' with the identical candidates');
          }
          return { ...idea, idea_id: uniqueIdeaId(existing.map((held) => ({ idea: held.idea })), idea.idea_id) };
        });
    },
  });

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
