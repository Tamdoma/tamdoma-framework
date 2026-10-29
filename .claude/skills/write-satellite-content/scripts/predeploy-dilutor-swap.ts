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
  admitDilutorUrls,
  maySiteTakeUrl,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import type {
  UpdateIdea,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { bodyLinks, parseMarkdownDocument } from './content-weaver-contract';
import {
  loadSwapContext,
  recordSwapIdeas,
  uniqueIdeaId,
} from './dilutor-opener';

function halt(code: string, detail: string): never {
  throw new Error('HALT: ' + code + ': ' + detail);
}

export async function main(args: string[]): Promise<number> {
  const networkId = args[0];
  const failedUrl = args[1];
  if (!networkId || !failedUrl || args.length !== 2) {
    process.stderr.write('usage: predeploy-dilutor-swap.ts <network_id> <failed_url>\n');
    return 2;
  }

  const ctx = await loadSwapContext(networkId);

  // Per never-deployed site: sitemap slugs whose body links failed_url, then
  // the eligible URLs on every citing page in the first page's order, minus
  // failed_url, every URL any citing page already links and every URL the
  // citing site may not newly take. A citing site with an empty set halts;
  // a missing eligibility row halts first. Each site's new candidates join
  // the projected tally before the next site's list (K7).
  const citing = new Map<string, string[]>();
  for (const siteId of ctx.neverDeployed) {
    const citingSlugs: { slug: string; links: Set<string> }[] = [];
    for (const page of ctx.sitemaps.get(siteId)!.pages) {
      const links = new Set(
        bodyLinks(
          parseMarkdownDocument(
            readFileSync(join(ctx.artifactRoot, siteId, '04-content', 'pages', page.slug + '.md'), 'utf8')
          ).body
        ).map((link) => link.target_url)
      );
      if (links.has(failedUrl)) citingSlugs.push({ slug: page.slug, links });
    }
    if (citingSlugs.length === 0) continue;
    const linked = new Set(citingSlugs.flatMap((page) => [...page.links]));
    const candidates = [...(ctx.eligibleByKey.get(siteId + '/' + citingSlugs[0].slug) ?? halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + citingSlugs[0].slug))]
      .filter((url) => url !== failedUrl && !linked.has(url))
      .filter((url) => citingSlugs.every((page) => {
        const set = ctx.eligibleByKey.get(siteId + '/' + page.slug);
        if (set === undefined) halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + page.slug);
        return set.has(url);
      }))
      .filter((url) => maySiteTakeUrl(ctx.tally, siteId, url));
    if (candidates.length === 0) {
      halt('PREDEPLOY_NO_CANDIDATES', siteId + ' has no eligible replacement for ' + failedUrl);
    }
    citing.set(siteId, candidates);
    admitDilutorUrls(ctx.tally, siteId, candidates);
  }

  const suggestionsHash = sha256('predeploy-dilutor-swap:' + failedUrl);
  const baseIdeaId = 'site-dilutor-' + sha256(failedUrl).slice(0, 8);

  const receipt = await recordSwapIdeas(ctx, {
    cycleName: 'predeploy-dilutor-swap',
    suggestionsHash,
    notCovered: ctx.deployedSites,
    ideasFor: (siteId, current): UpdateIdea[] => {
      const candidates = citing.get(siteId);
      if (candidates === undefined) return [];
      const cycles = (current.update_cycles as { sites: { site_id: string; state: string; ideas: { idea: UpdateIdea; outcome: { status: string } }[] }[] } | null | undefined) ?? [];
      const entry = cycles.flatMap((cycle) => cycle.sites).find((site) => site.site_id === siteId && site.state === 'open');
      const existingIdeas = entry === undefined ? [] : entry.ideas;
      if (existingIdeas.some((idea) => idea.idea.kind === 'dilutor_refresh' && idea.idea.replace_url === failedUrl && idea.outcome.status === 'pending')) {
        return [];
      }
      return [{
        kind: 'dilutor_refresh',
        idea_id: uniqueIdeaId(existingIdeas, baseIdeaId),
        replace_url: failedUrl,
        candidate_urls: candidates,
      }];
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
