// editorial-direction-complete gate: loads every affected site's
// editorial-direction.json through loadDirection, checks it covers each
// page kind the site's sitemap uses, and refuses two sites sharing a
// kind's normalized intent sequence. Expected sites come from
// affectedSites(ledger, config), never from the files on disk.
// Usage: check-editorial-direction.ts <network_config_path> <network_root> <network_id>

import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { loadDirection, intentsFor, normalizeFragment, type DirectionDoc } from './editorial-direction';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { affectedSites } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  assertValidSatelliteConfig,
  readNetworkLedger,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

interface DirectionFailure {
  site: string;
  otherSite?: string;
  file: string;
  field: string;
  code: string;
}

function formatFailure(failure: DirectionFailure): string {
  const sites = failure.otherSite === undefined ? failure.site : failure.site + ' site=' + failure.otherSite;
  return failure.code + ': site=' + sites + ' file=' + failure.file + ' field=' + failure.field + ' code=' + failure.code;
}

interface LoadedDirection {
  site: string;
  file: string;
  direction: DirectionDoc;
}

function loadSiteDirection(networkRoot: string, siteId: string): LoadedDirection | DirectionFailure {
  try {
    const sitemap = loadSitemap(join(networkRoot, siteId, '03-ia', 'sitemap.json'));
    const directionRel = siteId + '/04-content/editorial-direction.json';
    let direction: DirectionDoc;
    try {
      direction = loadDirection(join(networkRoot, directionRel));
    } catch (error) {
      if (!(error instanceof ArtifactLoadStop)) throw error;
      return { site: siteId, file: relative(networkRoot, error.file), field: error.field === '' ? 'file' : error.field, code: error.code };
    }
    for (const kind of new Set(sitemap.pages.map((page) => page.page_kind))) {
      if (intentsFor(direction, kind) === undefined) {
        return { site: siteId, file: directionRel, field: 'section_intents/' + kind, code: 'DIRECTION_INVALID' };
      }
    }
    return { site: siteId, file: directionRel, direction };
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    return { site: siteId, file: relative(networkRoot, error.file), field: error.field === '' ? 'file' : error.field, code: error.code };
  }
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
  for (const failure of failures) process.stdout.write(formatFailure(failure) + '\n');
  return failures.length > 0 ? 1 : 0;
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
