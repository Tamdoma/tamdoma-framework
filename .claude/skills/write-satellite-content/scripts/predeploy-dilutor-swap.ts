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
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import {
  assertFitCurrent,
  configHash,
  eligibleBySlug,
  loadDilutorEligibility,
  pagesHash,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import type { SiteDrawResult } from '../../_shared/scripts/site-draws';
import { currentSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import {
  networkArtifactRoot,
  networkConfigPath,
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  addOpenCycleSite,
  appendCycleIdeas,
  openUpdateCycle,
  type CycleIdea,
  type CycleSite,
  type UpdateCycle,
  type UpdateIdea,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  readNetworkLedger,
  readSatelliteConfig,
  updateNetworkLedger,
  type NetworkLedger,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { bodyLinks, parseMarkdownDocument } from './content-weaver-contract';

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

  // Never-deployed: no published snapshot and no completed 09-deploy entry.
  const deployed = new Set(
    ledger.phase_log
      .filter((entry) => entry.phase === '09-deploy' && entry.status === 'completed')
      .map((entry) => entry.site_id)
  );
  const neverDeployed: string[] = [];
  const deployedSites: string[] = [];
  for (const site of config.sites) {
    if (deployed.has(site.site_id) || (await currentSnapshot(networkId, site.site_id)) !== null) {
      deployedSites.push(site.site_id);
    } else {
      neverDeployed.push(site.site_id);
    }
  }

  // Per never-deployed site: sitemap slugs whose body links failed_url, then
  // the eligible URLs on every citing page in the first page's order, minus
  // failed_url and every URL any citing page already links. A citing site
  // with an empty set halts; a missing eligibility row halts first.
  const eligibleByKey = eligibleBySlug(eligibility);
  const citing = new Map<string, string[]>();
  for (const siteId of neverDeployed) {
    const citingSlugs: { slug: string; links: Set<string> }[] = [];
    for (const page of sitemaps.get(siteId)!.pages) {
      const links = new Set(
        bodyLinks(
          parseMarkdownDocument(
            readFileSync(join(artifactRoot, siteId, '04-content', 'pages', page.slug + '.md'), 'utf8')
          ).body
        ).map((link) => link.target_url)
      );
      if (links.has(failedUrl)) citingSlugs.push({ slug: page.slug, links });
    }
    if (citingSlugs.length === 0) continue;
    const linked = new Set(citingSlugs.flatMap((page) => [...page.links]));
    const candidates = [...(eligibleByKey.get(siteId + '/' + citingSlugs[0].slug) ?? halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + citingSlugs[0].slug))]
      .filter((url) => url !== failedUrl && !linked.has(url))
      .filter((url) => citingSlugs.every((page) => {
        const set = eligibleByKey.get(siteId + '/' + page.slug);
        if (set === undefined) halt('PREDEPLOY_FIT_PAGE_MISSING', siteId + '/' + page.slug);
        return set.has(url);
      }));
    if (candidates.length === 0) {
      halt('PREDEPLOY_NO_CANDIDATES', siteId + ' has no eligible replacement for ' + failedUrl);
    }
    citing.set(siteId, candidates);
  }

  const suggestionsHash = sha256('predeploy-dilutor-swap:' + failedUrl);
  const baseIdeaId = 'site-dilutor-' + sha256(failedUrl).slice(0, 8);
  const receipt: { network_id: string; cycle_id: string; mode: 'create' | 'append'; ideas: { site_id: string; idea_id: string }[]; not_covered: string[] } = {
    network_id: networkId,
    cycle_id: '',
    mode: 'append',
    ideas: [],
    not_covered: [...deployedSites],
  };

  await updateNetworkLedger(networkLedgerPath(networkId), (current: NetworkLedger): NetworkLedger => {
    const cycles = (current.update_cycles as UpdateCycle[] | null | undefined) ?? [];
    const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
    let next = current;
    if (last !== null && last.sites.some((site) => site.state === 'open')) {
      // Append mode: the last cycle is open, so the swap joins it.
      receipt.mode = 'append';
      receipt.cycle_id = last.cycle_id;
      for (const siteId of neverDeployed) {
        const entry = last.sites.find((site) => site.site_id === siteId);
        if (entry === undefined) {
          next = addOpenCycleSite(next, last.cycle_id, {
            site_id: siteId,
            suggestions_sha256: suggestionsHash,
            baseline: 'none',
            ideas: [],
            state: 'open',
          });
        }
        if (entry !== undefined && entry.state !== 'open') {
          receipt.not_covered.push(siteId);
          continue;
        }
        const candidates = citing.get(siteId);
        if (candidates === undefined) continue;
        const existingIdeas: CycleIdea[] = entry === undefined ? [] : entry.ideas;
        if (existingIdeas.some((idea) => idea.idea.kind === 'dilutor_refresh' && idea.idea.replace_url === failedUrl && idea.outcome.status === 'pending')) {
          continue;
        }
        const taken = new Set(existingIdeas.map((idea) => idea.idea.idea_id));
        let ideaId = baseIdeaId;
        for (let suffix = 2; taken.has(ideaId); suffix += 1) ideaId = baseIdeaId + '-' + String(suffix);
        const idea: UpdateIdea = {
          kind: 'dilutor_refresh',
          idea_id: ideaId,
          replace_url: failedUrl,
          candidate_urls: candidates,
        };
        next = appendCycleIdeas(next, last.cycle_id, siteId, [idea]);
        receipt.ideas.push({ site_id: siteId, idea_id: ideaId });
      }
    } else {
      // Create mode: one new cycle, one open no-baseline entry per
      // never-deployed site in config order.
      receipt.mode = 'create';
      const now = new Date();
      const nowIso = now.toISOString();
      receipt.cycle_id = 'predeploy-dilutor-swap-' + nowIso.slice(0, 19).replace(/[-:]/g, '') + 'Z';
      const sites: CycleSite[] = neverDeployed.map((siteId) => {
        const candidates = citing.get(siteId);
        const ideas: CycleIdea[] = candidates === undefined
          ? []
          : [{
              idea: {
                kind: 'dilutor_refresh',
                idea_id: baseIdeaId,
                replace_url: failedUrl,
                candidate_urls: candidates,
              },
              outcome: { status: 'pending' },
              planned_slug: null,
            }];
        if (candidates !== undefined) receipt.ideas.push({ site_id: siteId, idea_id: baseIdeaId });
        return {
          site_id: siteId,
          suggestions_sha256: suggestionsHash,
          baseline: 'none',
          ideas,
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

  const order = new Map(config.sites.map((site, index) => [site.site_id, index]));
  receipt.not_covered.sort((left, right) => order.get(left)! - order.get(right)!);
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
