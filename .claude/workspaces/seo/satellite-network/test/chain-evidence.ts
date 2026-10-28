// chain-evidence-capture: the shared input map and per-site evidence key the
// capture writes into audit-evidence/manifest.json and the chain-recorded audit
// recomputes (plan D2, D3). Every key names one input the audited render reads;
// chain.* and versions.* entries are network-wide, the rest are per site.

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { currentBuildInputHashes } from '../../../../skills/_shared/libraries/build-record';
import { hashFileBytes, treeHashOrEmpty } from '../../../../skills/_shared/libraries/satellite-review-records';
import { RENDERER_VERSION } from '../../../../skills/dev-render-satellite/scripts/render-sites';
import type { NetworkLedger, SiteLedger } from '../../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const REPO = dirname(fileURLToPath(import.meta.url)) + '/../../../../..';
const sha256 = (input: string | Uint8Array): string => createHash('sha256').update(input).digest('hex');
const readJson = async <T>(path: string): Promise<T> => JSON.parse(await readFile(path, 'utf8')) as T;

export interface ChainEvidenceContext {
  chainRoot: string;
  controlRoot: string;
  siteIds: string[];
  frozenTimeIso: string;
}

// The site_url the audited render reads comes from ledger.sites[].domain.name
// (siteUrlFor, render-sites.ts); the targeted set comes from update_cycles
// (affectedSites, update-cycle.ts). Only those ledger fields plus config_hash
// are bound — the rest of the ledger is audit output, not input.
const ledgerFieldsJson = (ledger: NetworkLedger): string => JSON.stringify({
  config_hash: ledger.config_hash ?? null,
  sites: ledger.sites.map((site: SiteLedger) => ({
    site_id: site.site_id,
    domain: site.domain?.name ?? null,
    current_state: site.current_state
  })),
  update_cycles: ledger.update_cycles ?? null
});

export const installedLighthouseVersion = async (): Promise<string> => {
  const req = createRequire(join(REPO, 'package.json'));
  const manifestPath = req.resolve('lighthouse/package.json');
  return readJson<{ version: string }>(manifestPath).then((manifest) => manifest.version);
};

export const chainEvidenceInputs = async (ctx: ChainEvidenceContext): Promise<Record<string, Record<string, string>>> => {
  const networkInputs = {
    'chain.network_config': await hashFileBytes(join(ctx.controlRoot, 'satellite-network-config.json')),
    'chain.ledger_fields': sha256(ledgerFieldsJson(await readJson<NetworkLedger>(join(ctx.controlRoot, 'ledger.json')))),
    'chain.renderer_upgrade': await hashFileBytes(join(ctx.chainRoot, '00-network', 'renderer-upgrade.json')),
    'chain.frozen_time_iso': ctx.frozenTimeIso,
    'versions.renderer_version': RENDERER_VERSION,
    'versions.lighthouse_version': await installedLighthouseVersion()
  };
  const entries = await Promise.all(ctx.siteIds.map(async (siteId): Promise<[string, Record<string, string>]> => {
    const siteRoot = join(ctx.chainRoot, siteId);
    const contentDir = join(siteRoot, '04-content');
    const buildHashes = await currentBuildInputHashes(siteRoot);
    const siteInputs: Record<string, string> = {
      ...Object.fromEntries(Object.entries(buildHashes).map(([field, hash]) => ['build_input_hashes.' + field, hash])),
      'content.chrome_json': await hashFileBytes(join(contentDir, 'chrome.json')),
      'content.bodies': await treeHashOrEmpty(join(contentDir, 'bodies')),
      'content.briefs': await treeHashOrEmpty(join(contentDir, 'briefs')),
      'content.evidence': await treeHashOrEmpty(join(contentDir, 'evidence')),
      'design_system.chosen_ds': await treeHashOrEmpty(join(siteRoot, '05-design-system', 'site-design')),
      'build.variant_assignment': await hashFileBytes(join(siteRoot, '07-build', 'variant-assignment.json')),
      ...networkInputs
    };
    return [siteId, siteInputs];
  }));
  return Object.fromEntries(entries);
};

// sha256 over the site's merged map serialized with sorted keys: key order can
// never drift the key, and any one value moving moves it.
export const evidenceKeyForSite = async (inputs: Record<string, Record<string, string>>, siteId: string): Promise<string> => {
  const merged = inputs[siteId];
  if (merged === undefined) throw new Error('CHAIN_EVIDENCE_SITE_MISSING: ' + siteId);
  const stable = JSON.stringify(merged, Object.keys(merged).sort());
  return sha256(stable);
};
