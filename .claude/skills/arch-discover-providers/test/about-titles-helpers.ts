// about-titles-helpers.ts: seeds 00-network/pools/about-titles.json for test
// networks with the About title each fresh site drew from the identity
// catalog before network-about-titles, so seeded networks render the same
// about pages they rendered on main. Identity draws never read titles, so a
// placeholder pass draws the same identities the final titles belong to.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { aboutTitleScope, drawSeedHash, previewSiteDraws, type PreviewArgs } from '../../_shared/scripts/site-draws';
import { configHash } from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { ABOUT_TITLES_FILENAME } from '../../../workspaces/seo/satellite-network/lib/about-titles';
import type { NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { writeTitles } from './about-titles-stage';

export const CATALOG_ABOUT_TITLES: Record<string, string> = (JSON.parse(
  readFileSync(resolve(import.meta.dir, 'fixtures/catalog-about-titles.json'), 'utf8')
) as { titles: Record<string, string> }).titles;

// The preview args build-pools and the fit producer draw under for a config
// file beside its ledger.
export function previewArgsFor(configPath: string, net00: string): PreviewArgs {
  const raw = JSON.parse(readFileSync(configPath, 'utf8')) as PreviewArgs['config'];
  const ledgerPath = join(dirname(configPath), 'ledger.json');
  const ledger = existsSync(ledgerPath) ? (JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger) : null;
  return {
    config: { ...raw, dilutor_count_range: raw.dilutor_count_range ?? { min: 0, max: 0 }, per_site_overrides: raw.per_site_overrides ?? [] },
    config_hash: drawSeedHash(ledger, configHash(raw), ledgerPath),
    artifact_root: dirname(net00),
    ledger
  };
}

// Writes each fresh site's drawn catalog title under the given preview args
// (default: the args build-pools draws under), keeping the file's other
// entries. A fresh site whose draw does not complete keeps its earlier entry
// or a placeholder.
export async function seedDrawnAboutTitles(configPath: string, net00: string, args: PreviewArgs = previewArgsFor(configPath, net00)): Promise<Record<string, string>> {
  const titlesPath = join(net00, 'pools', ABOUT_TITLES_FILENAME);
  const kept: Record<string, string> = existsSync(titlesPath)
    ? (JSON.parse(readFileSync(titlesPath, 'utf8')) as { titles: Record<string, string> }).titles
    : {};
  const { fresh } = await aboutTitleScope(args);
  const placeholders = { ...Object.fromEntries(fresh.map((siteId) => [siteId, 'Seed title ' + siteId])), ...kept };
  writeTitles(titlesPath, placeholders);
  const preview = await previewSiteDraws(args);
  const drawn = new Map(preview.sites.map((site) => [site.site_id, site.identity_id]));
  const titles = {
    ...placeholders,
    ...Object.fromEntries(fresh.flatMap((siteId) => {
      const identityId = drawn.get(siteId);
      return identityId === undefined ? [] : [[siteId, CATALOG_ABOUT_TITLES[identityId]]];
    }))
  };
  writeTitles(titlesPath, titles);
  return titles;
}

// The pilot-trials snapshot's titles: the committed research file holds the
// title each site drew on main, so staged snapshot copies freeze it as is.
export const PILOT_ABOUT_TITLES_RESEARCH = resolve(import.meta.dir, '../../../workflow/scripts/fixtures/pilot-trials/about-titles-research.json');

export function seedPilotAboutTitles(net00: string): void {
  writeTitles(join(net00, 'pools', ABOUT_TITLES_FILENAME), (JSON.parse(readFileSync(PILOT_ABOUT_TITLES_RESEARCH, 'utf8')) as { titles: Record<string, string> }).titles);
}
