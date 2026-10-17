// chrome-copy-complete gate: loads every affected site's chrome.json through
// parseChromeJson with the sitemap's section roots. Expected sites come from
// affectedSites(ledger, config), never from the files on disk.
// Usage: check-chrome-set.ts <network_config_path> <network_root> <network_id>

import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { ChromeCopyHalt, parseChromeJson, sectionRoots } from '../../_shared/libraries/chrome-copy';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { affectedSites } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  assertValidSatelliteConfig,
  readNetworkLedger,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

interface ChromeSetFailure {
  site: string;
  file: string;
  field: string;
  code: string;
}

function formatFailure(failure: ChromeSetFailure): string {
  return 'CHROME_SET_INVALID: site=' + failure.site + ' file=' + failure.file + ' field=' + failure.field + ' code=' + failure.code;
}

function checkSite(networkRoot: string, siteId: string): ChromeSetFailure | null {
  const chromeRel = siteId + '/04-content/chrome.json';
  let roots: string[];
  try {
    const sitemap = loadSitemap(join(networkRoot, siteId, '03-ia', 'sitemap.json'));
    roots = sectionRoots(sitemap.pages, sitemap.site_type).map((root) => root.route);
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    return { site: siteId, file: relative(networkRoot, error.file), field: error.field === '' ? 'file' : error.field, code: error.code };
  }
  const chromeFile = join(networkRoot, chromeRel);
  if (!existsSync(chromeFile)) return { site: siteId, file: chromeRel, field: 'file', code: 'CHROME_COPY_MISSING' };
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(chromeFile, 'utf8'));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return { site: siteId, file: chromeRel, field: 'root', code: 'CHROME_COPY_INVALID' };
  }
  try {
    parseChromeJson(value, siteId, roots);
  } catch (error) {
    if (!(error instanceof ChromeCopyHalt)) throw error;
    return { site: siteId, file: chromeRel, field: error.field, code: error.code };
  }
  return null;
}

export async function main(args: string[]): Promise<number> {
  if (args.length !== 3) {
    process.stderr.write('usage: check-chrome-set.ts <network_config_path> <network_root> <network_id>\n');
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
    // The gate reports failures as CHROME_SET_INVALID lines, never as halts.
    process.stdout.write('CHROME_SET_INVALID: ' + error.message.slice('HALT: '.length) + '\n');
    return 1;
  }
  const ledger = await readNetworkLedger(networkId);
  const failures: ChromeSetFailure[] = affectedSites(ledger, config)
    .map((siteId) => checkSite(networkRoot, siteId))
    .filter((failure): failure is ChromeSetFailure => failure !== null);
  for (const failure of failures) process.stdout.write(formatFailure(failure) + '\n');
  return failures.length > 0 ? 1 : 0;
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
