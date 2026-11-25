// editorial-direction-complete gate: loads every affected site's
// editorial-direction.json through loadDirection, checks it covers each
// page kind the site's sitemap uses, and refuses two sites sharing a
// kind's normalized intent sequence. Expected sites come from
// affectedSites(ledger, config), never from the files on disk.
// Usage: check-editorial-direction.ts <network_config_path> <network_root> <network_id>

import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { loadDirection, intentsFor, normalizeFragment, type DirectionDoc } from './editorial-direction';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import type { Sitemap } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import { loadPersona } from '../../arch-define-entity/scripts/persona-contract';
import { FACTS_FILENAME, loadTopicFacts, type TopicFactsPage } from '../../arch-discover-providers/scripts/topic-facts';
import { loadDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import { readPlanCitations } from '../../_shared/scripts/site-draws';
import { effectiveSiteGeography, siteRegionNames } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { affectedSites, openCycleSite } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  assertValidSatelliteConfig,
  readNetworkLedger,
  type NetworkLedger,
  type SatelliteNetworkConfig,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  buildSiteProperNounAllowlist,
  loadProvidersDossier,
  normalizeSuppliedFacts,
  unknownProperNouns,
  type DossierGeography,
  type SuppliedFacts,
} from './content-weaver-contract';
import { pageBriefAllowlist } from './page-brief';
import { plannedDirectionPages } from './prepare-briefs';

type DirectionFailure = {
  site: string;
  file: string;
  field: string;
} & ({ code: string; otherSite?: string } | { noun: string; otherSite?: never });

function formatFailure(failure: DirectionFailure): string {
  const sites: string = failure.otherSite === undefined ? failure.site : failure.site + ' site=' + failure.otherSite;
  const location: string = ': site=' + sites + ' file=' + failure.file + ' field=' + failure.field;
  return 'noun' in failure
    ? 'DIRECTION_INVALID' + location + ' code=DIRECTION_UNLANDABLE_FACT noun=' + JSON.stringify(failure.noun)
      + ' operator: for a real service-area region, edit geography.service_area in the network config'
    : failure.code + location + ' code=' + failure.code;
}

function artifactFailure(networkRoot: string, site: string, error: ArtifactLoadStop): DirectionFailure {
  return { site, file: relative(networkRoot, error.file), field: error.field === '' ? 'file' : error.field, code: error.code };
}

interface LoadedDirection {
  site: string;
  file: string;
  direction: DirectionDoc;
  sitemap: Sitemap;
}

function loadSiteDirection(networkRoot: string, siteId: string): LoadedDirection | DirectionFailure {
  try {
    const sitemap: Sitemap = loadSitemap(join(networkRoot, siteId, '03-ia', 'sitemap.json'));
    const directionRel: string = siteId + '/04-content/editorial-direction.json';
    const direction: DirectionDoc = loadDirection(join(networkRoot, directionRel));
    for (const kind of new Set(sitemap.pages.map((page) => page.page_kind))) {
      if (intentsFor(direction, kind) === undefined) {
        return { site: siteId, file: directionRel, field: 'section_intents/' + kind, code: 'DIRECTION_INVALID' };
      }
    }
    return { site: siteId, file: directionRel, direction, sitemap };
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    return artifactFailure(networkRoot, siteId, error);
  }
}

function requiredFactFailures(
  networkRoot: string,
  config: SatelliteNetworkConfig,
  ledger: NetworkLedger,
  loaded: LoadedDirection[],
): DirectionFailure[] {
  const sites: LoadedDirection[] = loaded.filter(({ direction }) => direction.required_facts.length > 0);
  if (sites.length === 0) return [];

  const dossier: ReturnType<typeof loadProvidersDossier> = loadProvidersDossier(join(networkRoot, '00-network', 'providers.json'));
  const citationsPath: string = join(networkRoot, '00-network', 'citations.json');
  const citations: ReturnType<typeof readPlanCitations> = existsSync(citationsPath) ? readPlanCitations(citationsPath) : [];
  const factsPath: string = join(networkRoot, '00-network', FACTS_FILENAME);
  let topicFacts: Map<string, TopicFactsPage>;
  try {
    topicFacts = existsSync(factsPath)
      ? new Map(loadTopicFacts(factsPath).pages.map((page) => [page.site_id + '/' + page.slug, page]))
      : new Map();
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    return sites.map(({ site }) => artifactFailure(networkRoot, site, error));
  }

  return sites.flatMap(({ site, file, direction, sitemap }): DirectionFailure[] => {
    try {
      const persona: ReturnType<typeof loadPersona> = loadPersona(join(networkRoot, site, '01-persona', 'persona.json'));
      const dilutors: ReturnType<typeof loadDilutors> = loadDilutors(join(networkRoot, site, '04-content', 'dilutors.json'));
      const { city } = effectiveSiteGeography(config, site);
      const geography: DossierGeography | null = dossier.geographies.find((entry) => entry.target_city === city) ?? null;
      const siteConfig: { supplied_facts?: SuppliedFacts } =
        config.sites.find((entry) => entry.site_id === site) as { supplied_facts?: SuppliedFacts };
      const suppliedFacts: SuppliedFacts | undefined = normalizeSuppliedFacts(siteConfig.supplied_facts);
      const inputs: Parameters<typeof pageBriefAllowlist>[1] = {
        sitemap,
        allowlist: buildSiteProperNounAllowlist(dossier.client.name, city, geography, persona, suppliedFacts),
        dilutorsBySlug: new Map(dilutors.pages.map((page) => [page.slug, page.dilutors])),
        citations,
        regions: siteRegionNames(config, site),
      };
      const allowlists: string[][] = plannedDirectionPages(networkRoot, site, sitemap, openCycleSite(ledger, site))
        .map((page) => pageBriefAllowlist(site, inputs, page, topicFacts));
      return direction.required_facts.flatMap((fact, index): DirectionFailure[] => {
        const missing: Set<string> = new Set();
        for (const allowlist of allowlists) {
          for (const noun of unknownProperNouns(fact, allowlist)) missing.add(noun);
        }
        return [...missing].map((noun) => ({ site, file, field: 'required_facts/' + index, noun }));
      });
    } catch (error) {
      if (!(error instanceof ArtifactLoadStop)) throw error;
      return [artifactFailure(networkRoot, site, error)];
    }
  });
}

export async function main(args: string[]): Promise<number> {
  if (args.length !== 3) {
    process.stderr.write('usage: check-editorial-direction.ts <network_config_path> <network_root> <network_id>\n');
    return 2;
  }
  const configPath = resolveRepoPathField(args[0]);
  const networkRoot = resolveRepoPathField(args[1]);
  const networkId = args[2];
  const config: unknown = JSON.parse(readFileSync(configPath, 'utf8'));
  try {
    assertValidSatelliteConfig(config, configPath);
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('HALT: ')) throw error;
    // The gate reports failures as DIRECTION_INVALID lines, never as halts.
    process.stdout.write('DIRECTION_INVALID: ' + error.message.slice('HALT: '.length) + '\n');
    return 1;
  }
  const ledger = await readNetworkLedger(networkId);
  const failures: DirectionFailure[] = [];
  const loaded: LoadedDirection[] = [];
  for (const siteId of affectedSites(ledger, config)) {
    const result = loadSiteDirection(networkRoot, siteId);
    if ('direction' in result) loaded.push(result);
    else failures.push(result);
  }
  // A pair whose normalized intent sequence for one kind is equal refuses:
  // the earlier site's intents are the collision target.
  for (let i = 0; i < loaded.length; i += 1) {
    for (let j = i + 1; j < loaded.length; j += 1) {
      const earlier = loaded[i];
      const later = loaded[j];
      for (const kind of Object.keys(earlier.direction.section_intents)) {
        const first = intentsFor(earlier.direction, kind);
        const second = intentsFor(later.direction, kind);
        if (first === undefined || second === undefined) continue;
        if (first.map(normalizeFragment).join('\n') === second.map(normalizeFragment).join('\n')) {
          failures.push({ site: earlier.site, otherSite: later.site, file: later.file, field: 'section_intents/' + kind, code: 'DIRECTION_INVALID' });
        }
      }
    }
  }
  failures.push(...requiredFactFailures(networkRoot, config, ledger, loaded));
  for (const failure of failures) process.stdout.write(formatFailure(failure) + '\n');
  return failures.length > 0 ? 1 : 0;
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
