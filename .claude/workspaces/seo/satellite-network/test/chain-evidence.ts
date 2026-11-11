// chain-evidence-capture: the shared input map and per-state evidence key the
// capture writes into audit-evidence/manifest.json and the chain-recorded audit
// recomputes (plan D1, D2). Every key names one input the audited render reads;
// chain.* and versions.* entries are network-wide, the rest are per site, and
// versions.chromium_revision binds the playwright-core Chromium to every state
// so a lockfile bump invalidates the whole set.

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

// The Chromium the capture must launch: the full-chromium entry of the
// installed playwright-core's browsers.json. revision is the directory
// segment playwright installs under; browserVersion is the dotted version
// the launched binary reports in the lighthouse user agent.
export interface InstalledChromium {
  revision: string;
  browserVersion: string;
}

export const installedChromium = async (): Promise<InstalledChromium> => {
  const req = createRequire(join(REPO, 'package.json'));
  // playwright-core's exports map exposes only ./package.json; browsers.json
  // sits beside it in the installed package.
  const browsersPath = join(dirname(req.resolve('playwright-core/package.json')), 'browsers.json');
  const browsers = await readJson<{ browsers: Array<{ name: string; revision?: string; browserVersion?: string }> }>(browsersPath);
  const entry = browsers.browsers.find((browser) => browser.name === 'chromium');
  if (entry === undefined || entry.revision === undefined || entry.browserVersion === undefined) {
    throw new Error('CHAIN_CHROMIUM_UNKNOWN: playwright-core browsers.json has no pinned chromium entry');
  }
  return { revision: entry.revision, browserVersion: entry.browserVersion };
};

// The committed manifest's per-state shape: one entry per chain site and
// package state, each naming the render passes its recorded dirs serve and
// which pass each later pass copied (reused_from). Shared inputs are
// repeated in every state that binds them.
export interface ChainEvidenceState {
  site_id: string;
  inputs: Record<string, string>;
  evidence_key: string;
  captured_at: string;
  passes: string[];
  reused_from?: Record<string, string>;
}

export interface ChainEvidenceManifest {
  capture_command: string;
  captured_at: string;
  versions: { renderer: string; lighthouse: string; blepsis?: string; chrome?: string; chromium?: string };
  states: Record<string, ChainEvidenceState>;
}

// Selective capture (plan D4): a state re-records live only when its
// recomputed key differs from the manifest entry; key-equal states replay
// their committed files. A null manifest captures every state.
export const planChainCapture = (
  manifest: ChainEvidenceManifest | null,
  keyByState: Record<string, string>
): { live: string[]; replay: string[] } => {
  const live: string[] = [];
  const replay: string[] = [];
  for (const [name, key] of Object.entries(keyByState)) {
    (manifest !== null && manifest.states[name]?.evidence_key === key ? replay : live).push(name);
  }
  return { live, replay };
};

export const chainEvidenceInputs = async (ctx: ChainEvidenceContext): Promise<Record<string, Record<string, string>>> => {
  const networkInputs = {
    'chain.network_config': await hashFileBytes(join(ctx.controlRoot, 'satellite-network-config.json')),
    'chain.ledger_fields': sha256(ledgerFieldsJson(await readJson<NetworkLedger>(join(ctx.controlRoot, 'ledger.json')))),
    'chain.renderer_upgrade': await hashFileBytes(join(ctx.chainRoot, '00-network', 'renderer-upgrade.json')),
    'chain.frozen_time_iso': ctx.frozenTimeIso,
    'versions.renderer_version': RENDERER_VERSION,
    'versions.lighthouse_version': await installedLighthouseVersion(),
    'versions.chromium_revision': (await installedChromium()).revision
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
      // plan-inputs.json is design-prep's admission record, not a render
      // input: the renderer never reads it, so the binding skips it.
      'design_system.chosen_ds': await treeHashOrEmpty(join(siteRoot, '05-design-system', 'site-design'), ['plan-inputs.json']),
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
