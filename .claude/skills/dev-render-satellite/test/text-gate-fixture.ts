// text-gate-fixture.ts: cheap 10-site network staging for network-text-gates.
// Writes the config + ledger under <runRoot>/.spec and per-site authored
// inputs under <runRoot>/seo/satellite-network/<networkId>/<site> - the exact
// control/artifact layout production scripts resolve through
// networkControlRoot/networkArtifactRoot, with TAMDOMA_TEST_SPEC_ROOT and
// CLAUDE_PROJECT_DIR pointed at runRoot. Surfaces are slim: no dist, no
// captures, enough for the collector's required set and the halt codes that
// follow the gate.

import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { satelliteConfigFixture } from '../../../hooks/tests/harness/satellite-config-fixture';
import { designPlanInputs } from '../../_shared/libraries/site-design';
import type { SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import type { SiteState } from '../../../workspaces/seo/satellite-network/lib/site-state';

export interface GateSiteSpec {
  siteId: string;
  state: SiteState;
  // Late surface files to delete at staging (input-failure cases).
  drop?: string[];
  // Saved design package: a manifest + the declared stylesheet/chrome. The
  // stylesheet content lets a case plant a content violation.
  package?: { stylesheet?: string; headerText?: string; buildRecord?: boolean };
  // home-display.json rows (only consumed when the site carries a package).
  homeDisplay?: { headline?: string; lines?: string[] };
  // chrome.json footer_line override (chrome-pair repeat cases).
  footerLine?: string;
}

export interface GateNetwork {
  networkId: string;
  controlRoot: string;
  networkRoot: string;
}

const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');

const writeJson = (path: string, value: unknown): void => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
};

const writeText = (path: string, value: string): void => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, value);
};

// The repeated design-lane string: five words so normalizeSentence keeps it
// and it survives isCarrier's length floor inside the package elements.
export const REPEAT_HEADER = 'Same shared header across every site.';

const siteRow = (siteId: string, state: SiteState, index: number): Record<string, unknown> => ({
  site_id: siteId,
  site_type: 'info_or_blog',
  current_state: state,
  artifact_root: 'seo/satellite-network/' + NETWORK_PREFIX + siteId + '/' + siteId,
  domain: { mode: 'new', name: siteId + '.example', status: 'planned' },
  drip_state: 'pending',
  drip_last_run_ts: null,
  last_updated_at: '2026-05-10T00:00:00.000Z'
});

const configSite = (siteId: string, index: number): SatelliteNetworkConfig['sites'][number] => ({
  site_id: siteId,
  site_type: 'info_or_blog',
  working_title: siteId + ' Fixture',
  persona_angle: 'Fixture publisher ' + siteId,
  target_city: 'Tucson',
  region: 'AZ',
  target_keywords: ['fixture ' + siteId],
  domain: { mode: 'new', preferred_name: siteId + '.example' }
} as SatelliteNetworkConfig['sites'][number]);

const pageBody = (siteId: string): string =>
  'Body copy written only for ' + siteId + ' covering drain checks and desert service notes.\n\n' +
  'Second paragraph for ' + siteId + ' with more sentences the sentence splitter can hold.\n';

// One site folder carrying the collector's whole required authored surface.
const writeSite = (networkRoot: string, spec: GateSiteSpec): void => {
  const siteRoot = join(networkRoot, spec.siteId);
  writeJson(join(siteRoot, '01-persona', 'persona.json'), {
    _schema_version: '1.0.0',
    site_id: spec.siteId,
    business_name: 'Fixture ' + spec.siteId,
    persona_id: 'persona-' + spec.siteId,
    archetype: 'guide',
    voice_seed: 'v-' + spec.siteId
  });
  writeJson(join(siteRoot, '02-schema', 'schema.json'), { pages: [] });
  writeJson(join(siteRoot, '03-ia', 'sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: spec.siteId,
    site_type: 'info_or_blog',
    niche: 'desert drain service',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed-' + spec.siteId,
    pages: [{ url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: spec.siteId + ' home', depth: 0 }]
  });
  writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: spec.siteId,
    placed_dilutor_urls: [],
    pages: [{ slug: 'home', kind: 'home', links: [] }]
  });
  writeJson(join(siteRoot, '04-content', 'link-plan.json'), { links: [] });
  const body = spec.body ?? pageBody(spec.siteId);
  writeText(join(siteRoot, '04-content', 'bodies', 'home.body.md'), body);
  writeText(join(siteRoot, '04-content', 'pages', 'home.md'),
    '---\ntitle: ' + spec.siteId + ' home\nmeta_description: A page about ' + spec.siteId + ' services.\n---\n\n' + body);
  // Body binding: the recorded hash is finalBodyFor's deterministic output
  // ("\n" + body) with no client link injected.
  writeJson(join(siteRoot, '04-content', 'evidence', 'home.json'), {
    generation: { body_sha256: sha256('\n' + body) },
    topic_bindings: [],
    claim_bindings: [],
    quotations: []
  });
  writeJson(join(siteRoot, '04-content', 'chrome.json'), {
    _schema_version: '1.0.0',
    site_id: spec.siteId,
    nav_labels: {},
    menu_label: 'Menu ' + spec.siteId,
    not_found: { heading: 'Not found ' + spec.siteId, body: 'Missing page copy for ' + spec.siteId + '.', return_link: 'Home ' + spec.siteId },
    footer_line: spec.footerLine ?? 'Footer line for ' + spec.siteId + ' only.'
  });
  if (spec.package !== undefined) {
    const designDir = join(siteRoot, '05-design-system', 'site-design');
    writeJson(join(designDir, 'manifest.json'), {
      manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0,
      theme_mode: 'light', direction: 'fixture direction ' + spec.siteId,
      palette: {}, fonts: [], acceptance: null,
      templates: { home: 'templates/home.html' },
      chrome: 'chrome.html', stylesheet: 'site.css', logo: 'logo.svg', mark: 'mark.svg'
    });
    writeText(join(designDir, 'chrome.html'),
      '<html><body><header><h1>' + (spec.package.headerText ?? 'Header for ' + spec.siteId + ' only') + '</h1></header>{{{body}}}</body></html>\n');
    writeText(join(designDir, 'site.css'), spec.package.stylesheet ?? '/* ' + spec.siteId + ' */\n');
    writeText(join(designDir, 'templates', 'home.html'), '<main><h1>' + spec.siteId + '</h1></main>\n');
    writeText(join(designDir, 'logo.svg'), '<svg viewBox="0 0 1 1"></svg>\n');
    writeText(join(designDir, 'mark.svg'), '<svg viewBox="0 0 1 1"></svg>\n');
    writeJson(join(siteRoot, '04-content', 'home-display.json'), {
      schema_version: 1,
      headline: { text: spec.homeDisplay?.headline ?? 'Headline for ' + spec.siteId + ' only.', claims: [] },
      lines: (spec.homeDisplay?.lines ?? []).map((text) => ({ text, claims: [] }))
    });
    // replan-walk D8: an accepted package records the plan inputs it was
    // saved under; design-prep treats a missing record as a moved plan
    // and emits a fresh unit.
    writeJson(join(designDir, 'plan-inputs.json'), designPlanInputs(siteRoot));
    if (spec.package.buildRecord === true) {
      writeJson(join(siteRoot, '07-build', 'build-record.json'), {
        _schema_version: '1.0.0',
        site_id: spec.siteId,
        renderer_version: '1.0.0',
        site_url: 'https://' + spec.siteId + '.example',
        dist_tree_hash: sha256(spec.siteId + '-dist'),
        input_hashes: {
          persona: 'h', sitemap: 'h', page_schema: 'h', link_plan: 'h', dilutors: 'h',
          content: 'h', weave_manifest: 'h', tokens: 'h', images: 'h',
          variant_assignment: 'h', chrome: 'h', chrome_plan: 'h', design: 'h', home_display: 'h'
        },
        built_at: '2026-05-10T00:00:00.000Z'
      });
    }
  }
  for (const rel of spec.drop ?? []) rmSync(join(siteRoot, rel), { force: true });
};

// Every site carries a saved package: the resolved renderer (1.16.0 by
// default) is at or above PACKAGE_MIN_RENDERER, so the required surface for
// a worked or built site includes 05-design-system/site-design/.
export const DEFAULT_SITES: GateSiteSpec[] = [
  { siteId: 'site-1', state: 'building', package: {} },
  { siteId: 'site-2', state: 'building', package: {} },
  { siteId: 'site-3', state: 'building', package: {} },
  { siteId: 'site-4', state: 'building', package: {} },
  { siteId: 'site-5', state: 'building', package: {} },
  { siteId: 'site-6', state: 'building', package: {} },
  { siteId: 'site-7', state: 'planned', package: { buildRecord: true } },
  { siteId: 'site-8', state: 'building', package: {} },
  { siteId: 'site-9', state: 'building', package: { headerText: REPEAT_HEADER } },
  { siteId: 'site-10', state: 'live', package: { headerText: REPEAT_HEADER } }
];

const NETWORK_PREFIX = '';

export function buildGateNetwork(
  runRoot: string,
  networkId: string,
  sites: GateSiteSpec[] = DEFAULT_SITES
): GateNetwork {
  const controlRoot = join(runRoot, '.spec', 'workspaces', 'seo', 'satellite-network', networkId);
  const networkRoot = join(runRoot, 'seo', 'satellite-network', networkId);
  writeJson(join(networkRoot, 'network.json'), {
    network_id: networkId,
    sites: sites.map((site) => ({ site_id: site.siteId }))
  });
  const config = satelliteConfigFixture({
    network_id: networkId,
    sites: sites.map((site, index) => configSite(site.siteId, index))
  });
  writeJson(join(controlRoot, 'satellite-network-config.json'), config);
  writeJson(join(controlRoot, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: sites.map((site, index) => ({
      ...siteRow(site.siteId, site.state, index),
      artifact_root: 'seo/satellite-network/' + networkId + '/' + site.siteId
    })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    update_cycles: []
  });
  for (const site of sites) writeSite(networkRoot, site);
  return { networkId, controlRoot, networkRoot };
}
