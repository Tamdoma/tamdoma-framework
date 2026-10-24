// pool-parity.test.ts: leaf pool-parity done-criteria on the sandboxed
// plumbing fixture network. build-pools --check must fail exactly when
// network-plan's draws would fail on the same frozen inputs, and build mode
// must refuse a candidate that fails the shared preview before any write.
//
// Proves: fitted frozen pools pass the check and the real plan (criterion 1,
// 4); a group-capacity draw failure fails the check naming site, need and
// have with later sites blocked, and the plan rejects the same draw
// (criterion 2, 4); page fit shortages fail the check naming page, subject,
// need and candidates with every shortage listed and the plan refusing
// INSUFFICIENT_AUTHORITIES (criterion 3, 4); a candidate failing the parity
// gate in build mode writes nothing (criterion 5); EMPTY stays (criterion 6).

import { afterAll, expect, test } from 'bun:test';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stableJsonForHash, sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { publishSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { main as buildPoolsMain } from '../scripts/build-pools';
import { buildProviders } from '../scripts/build-providers';
import { previewFitInput, writeAllEligible, writeEligibility, type FitJudgments } from './fit-helpers';
import { runInit, siteSeed, type InitDeps } from '../../arch-plan-satellite-network/scripts/init';
import { assignPersonaCell } from '../../arch-define-entity/scripts/generate-persona';
import { networkPoolPaths, siteGeography } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { runPlan } from '../../arch-plan-satellite-network/scripts/network-plan';

const NETWORK_ID = 'pool-parity-2026-q1';
const NOW = '2026-10-18T00:00:00.000Z';
const FIXTURE_ROOT = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network');

const project = createTempProjectRoot('pool-parity-');
afterAll(() => rmSync(project.root, { recursive: true, force: true }));
resetRepoRootCache();
const controlRoot = networkControlRoot(NETWORK_ID);
const artifactRoot = networkArtifactRoot(NETWORK_ID);
const configPath = join(controlRoot, 'satellite-network-config.json');
const ledgerPath = join(controlRoot, 'ledger.json');
const net00 = join(artifactRoot, '00-network');
const eligibilityPath = join(net00, 'dilutor-eligibility.json');

function stage(): void {
  process.env.CLAUDE_PROJECT_DIR = project.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(project.root, '.spec');
  resetRepoRootCache();
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  cpSync(join(FIXTURE_ROOT, 'control'), controlRoot, { recursive: true });
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { network_id: string };
  config.network_id = NETWORK_ID;
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  for (const rel of ['provider-observations.json', 'pool-observations.json']) {
    cpSync(join(FIXTURE_ROOT, '00-network', rel), join(net00, rel));
  }
  for (const rel of ['provider-observations.json', 'pool-observations.json']) {
    const path = join(net00, rel);
    const doc = JSON.parse(readFileSync(path, 'utf8')) as { network_id?: string };
    doc.network_id = NETWORK_ID;
    writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
  }
  const providers = buildProviders(
    JSON.parse(readFileSync(join(net00, 'provider-observations.json'), 'utf8')),
    JSON.parse(readFileSync(configPath, 'utf8')),
    { minProviders: 8, operatorRanking: JSON.parse(readFileSync(join(FIXTURE_ROOT, '00-network', 'operator-ranking.json'), 'utf8')) }
  );
  writeFileSync(join(net00, 'providers.json'), stableJsonForHash(providers as never), 'utf8');
}

interface CliResult { code: number; stdout: string; stderr: string }

// Fresh-path runInit calls inject a memory ledger mirroring the config's
// cf_hosting_pool: the pool's labels and env names survive the published
// bytes unchanged so the seeded draws match production, and the seed keeps
// one enabled account per site plus headroom. Tests never touch D1.
async function hostingDeps(configPath: string): Promise<InitDeps> {
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
    network_id: string;
    sites: unknown[];
    infrastructure?: { cf_hosting_pool?: Array<{ cf_hosting_label: string; account_id: string; account_id_env: string; api_token_env: string }> };
  };
  const hosting = memoryHostingLedger();
  await hosting.ensureSchema();
  const pool = config.infrastructure?.cf_hosting_pool ?? [];
  for (const entry of pool) {
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      [entry.account_id, entry.cf_hosting_label, entry.account_id_env, entry.api_token_env]
    );
  }
  for (let index = pool.length; index < config.sites.length + 2; index += 1) {
    const env = 'CF_ACCT_' + String(index + 1);
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      ['0'.repeat(30) + String(index + 1).padStart(2, '0'), 'acct-' + String(index + 1), env + '_ACCOUNT_ID', env + '_API_TOKEN']
    );
  }
  return { hosting, networkKey: 'test/repo/' + config.network_id };
}

async function checkPools(): Promise<CliResult> {
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--output-dir', net00, '--check'],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  return { code, stdout, stderr };
}

async function buildPools(): Promise<CliResult> {
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--observations', join(net00, 'pool-observations.json'), '--output-dir', net00],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  return { code, stdout, stderr };
}

async function planError(): Promise<Error | null> {
  try {
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    return null;
  } catch (error) {
    return error as Error;
  }
}

test('criterion 1+4: frozen pools the plan accepts pass the check; absent fit evidence reports it without failing the pools', async () => {
  stage();
  const built = await buildPools();
  expect(built.code, 'build exit ' + built.code + ': ' + built.stderr).toBe(0);

  const missing = await checkPools();
  expect(missing.code, 'check without eligibility should report MISSING evidence, got: ' + missing.stderr + missing.stdout).toBe(4);
  expect(missing.stdout).toContain('MISSING dilutor-eligibility.json');
  expect(missing.stderr).toBe('');

  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  await writeAllEligible(configPath, net00, ledgerPath, NOW);

  const fitted = await checkPools();
  expect(fitted.code, 'check on fitted pools: ' + fitted.stderr + fitted.stdout).toBe(0);
  expect(await planError(), 'network-plan must accept the pools the check passed').toBeNull();
});

test('criterion 2+4: a group-capacity draw failure fails the check naming site, need and have, later sites blocked, and the plan rejects the same draw', async () => {
  stage();
  const built = await buildPools();
  expect(built.code, 'build exit ' + built.code + ': ' + built.stderr).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  await writeAllEligible(configPath, net00, ledgerPath, NOW);

  // Labelled synthetic: every comparison record joins a group no topn_list
  // record declares, so the site-2 joint draw matches zero children.
  const recordsPath = join(net00, 'pools', 'page-records.json');
  const records = JSON.parse(readFileSync(recordsPath, 'utf8')) as { records: Array<{ page_kind: string; group: string }> };
  for (const record of records.records) {
    if (record.page_kind === 'comparison') record.group = 'Unmatched Synthetic Group';
  }
  writeFileSync(recordsPath, stableJsonForHash(records as never), 'utf8');

  const plan = await planError();
  expect(plan, 'the plan must refuse the corrupted record pool').not.toBeNull();
  expect(plan!.message).toContain('PAGE_RECORD_GROUP_CAPACITY');

  const result = await checkPools();
  expect(result.code, 'check must refuse the same pool: ' + result.stdout).toBe(1);
  expect(result.stderr).toContain('site-2');
  expect(result.stderr).toContain('PAGE_RECORD_GROUP_CAPACITY');
  expect(result.stderr).toMatch(/need[=: ]+\d+/);
  expect(result.stderr).toMatch(/have[=: ]+0/);
  expect(result.stderr).toContain('site-3');
  expect(result.stderr).toContain('site-4');
  expect(result.stderr).toContain('blocked');
});

test('criterion 3+4: page fit shortages fail the check naming page, subject, need and candidates, every shortage listed, and the plan refuses', async () => {
  stage();
  const built = await buildPools();
  expect(built.code, 'build exit ' + built.code + ': ' + built.stderr).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));

  const input = await previewFitInput(configPath, net00);
  const urls = input.citations.map((citation) => citation.url);
  const shortPages = input.pages.filter((page) => page.count >= 2).slice(0, 2);
  expect(shortPages.length, 'fixture must draw at least two pages needing 2+ dilutors').toBe(2);
  const shortKeys = new Set(shortPages.map((page) => page.site_id + '/' + page.slug));
  const judgments: FitJudgments = {
    pages: input.pages.map((page) => ({
      site_id: page.site_id,
      slug: page.slug,
      eligible: shortKeys.has(page.site_id + '/' + page.slug) ? urls.slice(0, 1) : urls
    }))
  };
  await writeEligibility(configPath, net00, ledgerPath, judgments, NOW);

  const plan = await planError();
  expect(plan, 'the plan must refuse the short eligible set').not.toBeNull();
  expect(plan!.message).toContain('INSUFFICIENT_AUTHORITIES');

  const result = await checkPools();
  expect(result.code, 'check must refuse the same shortages: ' + result.stdout).toBe(1);
  for (const page of shortPages) {
    const site = page.site_id;
    expect(result.stderr).toContain(site + '/' + page.slug);
    expect(result.stderr).toContain(String(page.count));
    const subject = page.subject ?? page.display_title;
    expect(result.stderr).toContain(subject);
  }
  expect(result.stderr).toMatch(/candidates[=: ]+1/);
});

test('criterion 5: a candidate pool that fails the parity gate in build mode writes nothing', async () => {
  stage();
  // Labelled synthetic: two citations cannot cover the drawn dilutor counts.
  const obsPath = join(net00, 'pool-observations.json');
  const obs = JSON.parse(readFileSync(obsPath, 'utf8')) as { citations: unknown[] };
  obs.citations = obs.citations.slice(0, 2);
  writeFileSync(obsPath, JSON.stringify(obs, null, 2) + '\n');

  const built = await buildPools();
  expect(built.code, 'build must halt on the shortage: ' + built.stdout).toBe(1);
  expect(built.stderr).toContain('HALT:');
  expect(existsSync(join(net00, 'pools')), 'candidate pools must not be written').toBe(false);
  expect(existsSync(join(net00, 'citations.json')), 'candidate citations must not be written').toBe(false);
});

test('criterion 6: EMPTY output stays on an empty output directory', async () => {
  stage();
  rmSync(net00, { recursive: true, force: true });
  const result = await checkPools();
  expect(result.code).toBe(3);
  expect(result.stdout).toBe('EMPTY\n');
});

test('update rebuild previews candidate pools with the existing peer state', async () => {
  stage();
  expect((await buildPools()).code).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    await publishSnapshot(NETWORK_ID, siteId, join(artifactRoot, siteId), {
      revision: 'rev-1-' + siteId,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-1',
    opened_at: '2026-10-19T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      suggestions_sha256: 'a'.repeat(64),
      baseline_revision: 'b'.repeat(64),
      baseline_dist_tree_hash: 'c'.repeat(64),
      ideas: [],
      state: 'open'
    }],
    gate_intent: null
  }));
  const peerPaths: string[] = ['site-2', 'site-3', 'site-4'].flatMap((siteId) =>
    ['01-persona/persona.json', '03-ia/sitemap.json'].map((file) => join(artifactRoot, siteId, file)));
  const peerBytes: Buffer[] = peerPaths.map((path) => readFileSync(path));
  const checked: CliResult = await checkPools();
  expect(checked.code, checked.stderr).toBe(0);
  const built: CliResult = await buildPools();
  expect(built.code, built.stderr).toBe(0);
  expect(peerPaths.map((path) => readFileSync(path))).toEqual(peerBytes);
});

// update-cycle-seed criterion 1: after a non-identity config edit, the parity
// gate seeds its preview from the ledger config_hash, not the live bytes. The
// probe picks an edit that flips a site's persona archetype to one the frozen
// pools never built, so a live-seeded check provably needs a pool file that
// does not exist while the ledger-seeded check stays aligned with the frozen
// pools.
test('an update --check after a non-identity edit still sizes pools from the ledger seed', async () => {
  stage();
  expect((await buildPools()).code).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    await publishSnapshot(NETWORK_ID, siteId, join(artifactRoot, siteId), {
      revision: 'rev-1-' + siteId,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-1',
    opened_at: '2026-10-19T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      suggestions_sha256: 'a'.repeat(64),
      baseline_revision: 'b'.repeat(64),
      baseline_dist_tree_hash: 'c'.repeat(64),
      ideas: [],
      state: 'open'
    }],
    gate_intent: null
  }));
  const ledgerHash = (JSON.parse(readFileSync(ledgerPath, 'utf8')) as { config_hash: string }).config_hash;

  type ParityConfig = {
    strategy: { audit_evidence_ttl_days: number };
    client: { industry: string };
    geography: { country: string; region: string; service_area: string[] };
    sites: Array<{ site_id: string; site_type: string; target_city: string; region?: string }>;
  };
  const savedConfig = readFileSync(configPath, 'utf8');
  const ledgerConfig = JSON.parse(savedConfig) as ParityConfig;
  // Mirror build-pools planSites: cells draw in config order with the
  // archetype/temperament blacklist accumulating across sites.
  const cellsFor = (config: ParityConfig, seedHash: string): Map<string, { persona_id: string; brand_archetype: string }> => {
    const blacklist: Array<{ brand_archetype: string; temperament: string }> = [];
    const cells = new Map<string, { persona_id: string; brand_archetype: string }>();
    for (const site of config.sites) {
      const geo = siteGeography(config, site);
      const cell = assignPersonaCell({
        niche: config.client.industry,
        geography: geo.city + ', ' + geo.region,
        site_type: site.site_type as SiteType,
        seed: siteSeed(seedHash, site.site_id),
        archetype_blacklist: blacklist,
        identity_blacklist: [],
        pool_paths: networkPoolPaths(artifactRoot, geo)
      });
      cells.set(site.site_id, cell);
      blacklist.push({ brand_archetype: cell.brand_archetype, temperament: cell.temperament });
    }
    return cells;
  };
  const ledgerCells = cellsFor(ledgerConfig, ledgerHash);
  // The fixture ships every archetype's slug pool with headroom, so a
  // live-seeded redraw cannot fail by itself. Starve the pools the ledger
  // seed never draws: every by_archetype slug file whose archetype no site
  // drew under the ledger seed keeps its entry but loses its slugs. A
  // live-seeded rerun then provably demands an undersized pool while the
  // ledger-seeded needs still match the full pools.
  const mixTables = JSON.parse(
    readFileSync(join(FIXTURE_ROOT, '../../../../../skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json'), 'utf8')
  ) as { site_types: Record<string, { page_kinds: Array<{ page_kind: string; route: string }> }> };
  const keep = new Map<string, Set<string>>();
  for (const site of ledgerConfig.sites) {
    const mix = mixTables.site_types[site.site_type];
    const archetype = ledgerCells.get(site.site_id)?.brand_archetype;
    if (mix === undefined || archetype === undefined) continue;
    for (const entry of mix.page_kinds.filter((kind) => kind.route === 'by_archetype')) {
      const set = keep.get(entry.page_kind) ?? new Set<string>();
      set.add(archetype);
      keep.set(entry.page_kind, set);
    }
  }
  const slugPoolsRoot = join(net00, 'pools', 'slug-pools');
  for (const [pageKind, archetypes] of keep) {
    const dir = join(slugPoolsRoot, pageKind);
    // provider_review routes by_archetype but needsFromCounts emits no slug
    // need for it, so no file exists to starve.
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir)) {
      if (archetypes.has(file.replace(/\.json$/, ''))) continue;
      const path = join(dir, file);
      const body = JSON.parse(readFileSync(path, 'utf8')) as { slugs: unknown[] };
      body.slugs = [];
      writeFileSync(path, stableJsonForHash(body as never), 'utf8');
    }
  }
  // site-1 is the open-cycle site: a live-seeded flip there moves both the
  // check's expected needs and the preview draw onto a starved pool file.
  let drifted: ParityConfig | null = null;
  let driftedArchetype: string | null = null;
  for (let value = 1; value <= 3000 && drifted === null; value += 1) {
    const candidate: ParityConfig = {
      ...ledgerConfig,
      strategy: { ...ledgerConfig.strategy, audit_evidence_ttl_days: value }
    };
    const liveCells = cellsFor(candidate, sha256(stableJsonForHash(candidate as never)));
    const archetype = liveCells.get('site-1')?.brand_archetype;
    if (archetype !== undefined && archetype !== ledgerCells.get('site-1')?.brand_archetype) {
      drifted = candidate;
      driftedArchetype = archetype;
    }
  }
  expect(drifted, 'no audit_evidence_ttl_days value in 1-3000 flips site-1 under the live seed; extend the range').not.toBeNull();
  writeFileSync(configPath, stableJsonForHash(drifted as never), 'utf8');
  // Under the pre-leaf live seed the check demands slug files for the
  // drifted archetype, which now hold zero slugs. The ledger-seeded check
  // recomputes the frozen needs and stays green on identical pool bytes.
  const checked = await checkPools();
  expect(checked.code, 'the update --check must stay aligned with the frozen pools: ' + checked.stderr + checked.stdout).toBe(0);
  // Guard the signal: the drifted config really moves site-1's draw under
  // the live seed, so a passing check must be reading the ledger seed.
  expect(
    driftedArchetype,
    'site-1 must draw ' + driftedArchetype + ' under the live seed, off the ledger archetype ' + ledgerCells.get('site-1')?.brand_archetype
  ).not.toBe(ledgerCells.get('site-1')?.brand_archetype);
  writeFileSync(configPath, savedConfig);
});

// sibling-name-distinct criterion 7: a name failure is a draw failure — the
// plan halts before any per-site artifact write, the phase log records the
// failure, and --check refuses the same pools with the same need/have.
test('criterion 7: clashing business_name overrides halt the plan and fail the check with need/have', async () => {
  stage();
  const built = await buildPools();
  expect(built.code, 'build exit ' + built.code + ': ' + built.stderr).toBe(0);

  // Two configured overrides share 'Metric Anchor' with one-word remainders:
  // a binding clash under the locked rule. Reserved before any automatic
  // draw, so the first config site fails naming both.
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { sites: Array<{ site_id: string; business_name_override?: string }> };
  for (const site of config.sites) {
    if (site.site_id === 'site-1') site.business_name_override = 'Metric Anchor Journal';
    if (site.site_id === 'site-2') site.business_name_override = 'Metric Anchor Notes';
  }
  writeFileSync(configPath, stableJsonForHash(config as never), 'utf8');

  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  await writeAllEligible(configPath, net00, ledgerPath, NOW);

  const plan = await planError();
  expect(plan, 'the plan must refuse two clashing configured names').not.toBeNull();
  expect(plan!.message).toContain('BUSINESS_NAME');
  expect(plan!.message).toContain('site-1');
  expect(plan!.message).toContain('site-2');

  const phaseLog = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { phase_log: Array<{ phase: string; status: string; site_id: string | null }> };
  const last = phaseLog.phase_log[phaseLog.phase_log.length - 1];
  expect(last.status, 'the failed draw must stay recorded on the phase log').toBe('failed');

  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    expect(existsSync(join(artifactRoot, siteId, '01-persona', 'persona.json')), siteId + ' must hold no persona artifact').toBe(false);
    expect(existsSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json')), siteId + ' must hold no sitemap artifact').toBe(false);
  }

  const result = await checkPools();
  expect(result.code, 'check must refuse the same names: ' + result.stdout + result.stderr).toBe(1);
  expect(result.stderr).toContain('BUSINESS_NAME');
  expect(result.stderr).toContain('site-1');
  expect(result.stderr).toContain('site-2');
  expect(result.stderr).toMatch(/need[=: ]+1/);
  expect(result.stderr).toMatch(/have[=: ]+0/);
});
