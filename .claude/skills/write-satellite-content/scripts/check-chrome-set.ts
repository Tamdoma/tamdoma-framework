// chrome-copy-complete gate: loads every affected site's chrome.json through
// parseChromeJson. Sites resolving to renderer >= 1.12.0 (upgrade intent,
// build record, or current default) must carry an ordered nav_routes
// selection; pinned sites keep the section-roots contract and nav_routes is
// refused. Expected sites come from affectedSites(ledger, config), never
// from the files on disk.
// Usage: check-chrome-set.ts <network_config_path> <network_root> <network_id>

import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { ChromeCopyHalt, parseChromeJson, sectionRoots, type ChromeNavRule } from '../../_shared/libraries/chrome-copy';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { resolveRendererVersion, siteUsesNavRoutes } from '../../dev-render-satellite/scripts/render-sites';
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
  renderer?: string;
  source?: 'upgrade_intent' | 'build_record' | 'current';
}

function formatFailure(failure: ChromeSetFailure): string {
  const base = 'CHROME_SET_INVALID: site=' + failure.site + ' file=' + failure.file + ' field=' + failure.field + ' code=' + failure.code;
  return failure.renderer === undefined ? base : base + ' renderer=' + failure.renderer + ' source=' + failure.source;
}

async function checkSite(
  networkRoot: string,
  siteId: string,
  upgrade?: { to_version: string; site_ids: string[] },
): Promise<ChromeSetFailure | null> {
  const siteRoot = join(networkRoot, siteId);
  const chromeRel = siteId + '/04-content/chrome.json';
  let navRule: ChromeNavRule;
  let version: string;
  let source: 'upgrade_intent' | 'build_record' | 'current';
  try {
    const sitemap = loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'));
    version = await resolveRendererVersion({ siteRoot, siteId, upgrade });
    source = upgrade?.site_ids.includes(siteId) === true
      ? 'upgrade_intent'
      : existsSync(join(siteRoot, '07-build', 'build-record.json'))
        ? 'build_record'
        : 'current';
    navRule = siteUsesNavRoutes(version)
      ? { kind: 'routes', sitemap: sitemap.pages }
      : { kind: 'roots', routes: sectionRoots(sitemap.pages, sitemap.site_type).map((root) => root.route) };
  } catch (error) {
    if (error instanceof ArtifactLoadStop) {
      return { site: siteId, file: relative(networkRoot, error.file), field: error.field === '' ? 'file' : error.field, code: error.code };
    }
    // Version resolution failures (malformed build record, upgrade pinning a
    // new site below the package floor) surface as gate rows too.
    if (error instanceof Error && 'code' in error && typeof (error as { code: unknown }).code === 'string') {
      return { site: siteId, file: siteId + '/07-build/build-record.json', field: 'file', code: (error as { code: string }).code };
    }
    throw error;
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
    parseChromeJson(value, siteId, navRule);
  } catch (error) {
    if (!(error instanceof ChromeCopyHalt)) throw error;
    return { site: siteId, file: chromeRel, field: error.field, code: error.code, renderer: version, source };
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
  const upgradePath = join(networkRoot, '00-network', 'renderer-upgrade.json');
  const upgrade = existsSync(upgradePath)
    ? (JSON.parse(readFileSync(upgradePath, 'utf8')) as { to_version: string; site_ids: string[] })
    : undefined;
  const ledger = await readNetworkLedger(networkId);
  const failures: ChromeSetFailure[] = (
    await Promise.all(affectedSites(ledger, config).map((siteId) => checkSite(networkRoot, siteId, upgrade)))
  ).filter((failure): failure is ChromeSetFailure => failure !== null);
  for (const failure of failures) process.stdout.write(formatFailure(failure) + '\n');
  return failures.length > 0 ? 1 : 0;
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
