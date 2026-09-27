
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { networkArtifactRoot, networkConfigPath, networkControlRoot, networkLedgerPath, siteArtifactRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { rootSpecDir } from '../infrastructure/paths';
import { createTempProjectRoot } from './harness/temp-project-root';
import { satelliteConfigFixture } from './harness/satellite-config-fixture';
import { parse as parseDotenv } from 'dotenv';
import { appendPhaseLog, readNetworkLedger, readSatelliteConfig, type NetworkLedger, type SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { buildContentWeaveHandoffInputs, buildDevBuildAstroHandoffInputs, buildIaHandoffInputs, buildImageBootstrapHandoffInputs, decidePhaseRun, phaseInputPaths, resolveContentWeaveHandoffInputs, resolveDevBuildAstroHandoffInputs, resolveIaHandoffInputs, resolveImageBootstrapHandoffInputs, resolvePhaseInputPath, SatelliteNetworkOrchestratorWrapper, type ContentWeaveHandoffInputs } from '../../workspaces/seo/satellite-network/scripts/orchestrator-wrapper';
import { afterAll, test, expect } from 'bun:test';

const project = createTempProjectRoot('orchestrator-wrapper-');
const networkId = 'orchestrator-wrapper-2026-q2';
const controlRoot = networkControlRoot(networkId);
const artifactRoot = networkArtifactRoot(networkId);

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeFixture(): void {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({
    network_id: networkId,
    network_concurrency_cap: 3,
    sites: [{
      site_id: 'site-1',
      site_type: 'info_or_blog',
      working_title: 'Phoenix Fixture Guide',
      persona_angle: 'Fixture publisher',
      target_city: 'Phoenix, AZ',
      target_keywords: ['phoenix fixture'],
      domain: { mode: 'new', preferred_name: 'phoenix-fixture.example' }
    }]
  }));
  writeJson(join(artifactRoot, '00-network', 'persona-seeds.json'), {
    sites: ['site-1']
  });
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      site_type: 'info_or_blog',
      current_state: 'building',
      artifact_root: 'seo/satellite-network/' + networkId + '/site-1',
      domain: { mode: 'new', name: 'site-1.example', status: 'planned' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    }],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
}

function readLedger(): { sites: Array<{ site_id: string; current_state: string }>; phase_log: Array<{ phase: string; site_id: string | null; status: string; input_hash: string; event_type?: string }> } {
  return JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { sites: Array<{ site_id: string; current_state: string }>; phase_log: Array<{ phase: string; site_id: string | null; status: string; input_hash: string; event_type?: string }> };
}


writeFixture();

const REPO_ROOT = resolve(import.meta.dir, '../../..');
const SATELLITE_BLUEPRINT = '.claude/workspaces/seo/blueprints/satellite-network.md';
const SATELLITE_INPUT_MAP = '.claude/workspaces/seo/satellite-network/phase-input-map.json';
const SATELLITE_README = '.claude/workspaces/seo/satellite-network/README.md';
const SATELLITE_PRODUCER_SKILL = '.claude/skills/design-create-design-system/SKILL.md';
const SATELLITE_SUBROUTINE = '.claude/skills/design-create-design-system/subroutines/finalize/satellite-tokens.md';

function readRepoFile(repoRelative: string): string {
  return readFileSync(join(REPO_ROOT, repoRelative), 'utf8');
}

function phaseContractRows(): string[] {
  const blueprint = readRepoFile(SATELLITE_BLUEPRINT);
  const section = blueprint.slice(blueprint.indexOf('## Phase Contracts'));
  return section
    .split(/\r?\n/)
    .filter((line) => line.startsWith('|') && line.includes('per-site-design-system'));
}

const runnerCalls: string[] = [];
const wrapper = new SatelliteNetworkOrchestratorWrapper(async (id) => {
  runnerCalls.push(id);
});

test('unchanged completed phase skips and records the skip in phase_log', async () => {
  const firstDecision = await wrapper.decideAndRecordPhaseRun(
    networkId,
    'site-1',
    'per-site-persona',
    artifactRoot,
    '2026-05-11T00:00:00.000Z'
  );
  expect(firstDecision.shouldRun, 'first run should execute when no completed input hash exists').toBe(true);
  expect(readLedger().phase_log.length === 0, 'first run should not write a skipped event').toBe(true);

  await appendPhaseLog(networkId, {
    phase: 'per-site-persona',
    site_id: 'site-1',
    started_at: '2026-05-11T00:00:00.000Z',
    completed_at: '2026-05-11T00:00:01.000Z',
    status: 'completed',
    input_hash: firstDecision.inputHash,
    output_hash: 'out',
    deliverables: [],
    error: null
  });

  const secondDecision = await wrapper.decideAndRecordPhaseRun(
    networkId,
    'site-1',
    'per-site-persona',
    artifactRoot,
    '2026-05-11T00:00:02.000Z'
  );
  const ledger = readLedger();
  expect(!secondDecision.shouldRun, 'unchanged completed phase should skip').toBe(true);
  const lastPhaseLogEntry = ledger.phase_log[ledger.phase_log.length - 1];
  expect(lastPhaseLogEntry.status === 'skipped', 'skipped phase should be recorded in phase_log').toBe(true);
  expect(lastPhaseLogEntry.input_hash === firstDecision.inputHash, 'skipped phase should preserve aggregate input hash').toBe(true);
});

test('status report flushes on stable window and hard cap', async () => {
  wrapper.recordLedgerTransition(100);
  wrapper.recordLedgerTransition(400);
  wrapper.recordLedgerTransition(800);
  const beforeStable = await wrapper.flushStatusReportIfDue(networkId, 2799);
  const atStable = await wrapper.flushStatusReportIfDue(networkId, 2800);
  const afterFlush = await wrapper.flushStatusReportIfDue(networkId, 5000);
  expect(!beforeStable, 'status report should not flush before stable window').toBe(true);
  expect(atStable, 'status report should flush at stable window').toBe(true);
  expect(!afterFlush, 'status report should not flush twice for one burst').toBe(true);
  expect(runnerCalls.length === 1 && runnerCalls[0] === networkId, 'one burst should produce one status-report invocation').toBe(true);

  wrapper.recordLedgerTransition(100);
  const hardCap = await wrapper.flushStatusReportIfDue(networkId, 30100);
  expect(hardCap, 'status report should flush at hard cap').toBe(true);
  expect(runnerCalls.length === 2, 'hard cap should produce the second status-report invocation').toBe(true);
});

function captureThrownMessage(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

test('dev-build-astro handoff inputs source site_url from the ledger domain record', async () => {
  const siteRoot = siteArtifactRoot(networkId, 'site-1');
  const ledger = await readNetworkLedger(networkId);
  const astroInputs = buildDevBuildAstroHandoffInputs(ledger, 'site-1', siteRoot);
  expect(astroInputs.image_slots_path === join(siteRoot, '06-images'), 'dev-build-astro handoff should include image_slots_path').toBe(true);
  expect(astroInputs.site_url === 'https://site-1.example', 'dev-build-astro handoff should derive site_url from the ledger domain name').toBe(true);

  const resolved = await resolveDevBuildAstroHandoffInputs(networkId, 'site-1', siteRoot);
  expect(JSON.stringify(resolved) === JSON.stringify(astroInputs), 'runtime dev-build-astro resolution should read the network ledger and compose the same inputs').toBe(true);

  const cliResult = spawnSync(process.execPath, [
    '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
    'dev-build-astro-handoff-inputs',
    networkId,
    'site-1'
  ], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() } });
  expect(cliResult.status === 0, `runtime dev-build-astro handoff command should succeed: ${cliResult.stderr}`).toBe(true);
  expect(JSON.stringify(JSON.parse(cliResult.stdout)) === JSON.stringify(astroInputs), 'runtime dev-build-astro handoff command should emit the resolved inputs').toBe(true);

  const missingSiteError = captureThrownMessage(() => buildDevBuildAstroHandoffInputs(ledger, 'site-2', siteRoot));
  expect(missingSiteError === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-2]', 'dev-build-astro handoff should fail with the named missing-site error').toBe(true);

  const domainVariants: Array<NetworkLedger['sites'][number]['domain']> = [
    null,
    { mode: 'new', name: '', status: 'planned' },
    { mode: 'deferred', name: 'site-1.example', status: 'deferred' }
  ];
  for (const domain of domainVariants) {
    const broken: NetworkLedger = { ...ledger, sites: [{ ...ledger.sites[0], domain }] };
    const domainError = captureThrownMessage(() => buildDevBuildAstroHandoffInputs(broken, 'site-1', siteRoot));
    expect(domainError === 'HALT: SATELLITE_SITE_DOMAIN_MISSING: [site-1]', `dev-build-astro handoff should halt on unusable domain record: ${JSON.stringify(domain)}`).toBe(true);
  }
}, { timeout: 30000 });

test('dev-build-astro resolved inputs feed the kit site-url resolver and sitemap host', async () => {
  const inputs = await resolveDevBuildAstroHandoffInputs(networkId, 'site-1', siteArtifactRoot(networkId, 'site-1'));
  const projectDir = join(project.root, 'site-1-build');
  mkdirSync(projectDir, { recursive: true });
  writeFileSync(join(projectDir, '.env'), `SITE=${inputs.site_url}\n`, 'utf8');

  const { resolveSiteUrl } = require('../../skills/dev-build-astro/kit/pattern-site-url.cjs') as { resolveSiteUrl: (processEnv: Record<string, string | undefined>, fileEnv: Record<string, string | undefined>) => string };
  const siteUrl = resolveSiteUrl({}, parseDotenv(readFileSync(join(projectDir, '.env'))));
  expect(siteUrl === 'https://site-1.example', 'kit resolver should return the ledger-derived site URL from the written .env').toBe(true);

  const sitemapPath = join(projectDir, 'sitemap.xml');
  writeFileSync(sitemapPath, [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <url><loc>${siteUrl}/</loc></url>`,
    `  <url><loc>${siteUrl}/about</loc></url>`,
    '</urlset>'
  ].join('\n'), 'utf8');
  const locs = [...readFileSync(sitemapPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(locs.length === 2, 'fixture sitemap should carry two loc entries').toBe(true);
  expect(locs.every((loc) => loc.startsWith('https://site-1.example')), 'every sitemap loc should carry the ledger-derived host').toBe(true);
});

test('image bootstrap handoff inputs compose, dispatch, and deliver the exact five fields', async () => {
  const config: SatelliteNetworkConfig = {
    network_id: networkId,
    strategy: { audit_evidence_ttl_days: 30 },
    sites: [{ site_id: 'site-1', target_city: 'Phoenix, AZ' }]
  };
  const siteRoot = siteArtifactRoot(networkId, 'site-1');
  const imageInputs = buildImageBootstrapHandoffInputs(config, 'site-1', siteRoot);
  expect(imageInputs.persona_path === join(siteRoot, '01-persona', 'persona.json'), 'image handoff should use canonical persona path').toBe(true);
  expect(imageInputs.page_schema_path === join(siteRoot, '02-schema', 'schema.json'), 'image handoff should use canonical page-schema path').toBe(true);
  expect(imageInputs.design_tokens_path === join(siteRoot, '05-design-system', 'tokens.yaml'), 'image handoff should use canonical token path').toBe(true);
  expect(imageInputs.geography === 'Phoenix, AZ', 'image handoff should preserve target_city verbatim').toBe(true);
  expect(imageInputs.output_path === siteRoot, 'image handoff should write against the site root').toBe(true);
  const resolvedImageInputs = await resolveImageBootstrapHandoffInputs(networkId, 'site-1', siteRoot);
  expect(JSON.stringify(resolvedImageInputs) === JSON.stringify(imageInputs), 'runtime image handoff resolution should read network config and compose the exact five fields').toBe(true);
  const cliResult = spawnSync(process.execPath, [
    '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
    'image-bootstrap-handoff-inputs',
    networkId,
    'site-1'
  ], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() } });
  expect(cliResult.status === 0, `runtime image handoff command should succeed: ${cliResult.stderr}`).toBe(true);
  expect(JSON.stringify(JSON.parse(cliResult.stdout)) === JSON.stringify(imageInputs), 'runtime image handoff command should emit the exact five dispatch inputs').toBe(true);
  for (const inputPath of [imageInputs.persona_path, imageInputs.page_schema_path, imageInputs.design_tokens_path]) {
    mkdirSync(dirname(inputPath), { recursive: true });
    writeFileSync(inputPath, '{}', 'utf8');
  }
  // slot-plan.json is produced by network-plan and is a required input artifact
  const slotPlanPath = join(siteRoot, '06-images', 'slot-plan.json');
  mkdirSync(dirname(slotPlanPath), { recursive: true });
  writeFileSync(slotPlanPath, '{}', 'utf8');
  const imageHandoffPath = join(siteRoot, 'image-bootstrap-handoff.json');
  writeJson(imageHandoffPath, { $schema: 'handoff-v1', inputs: JSON.parse(cliResult.stdout) as object });
  const consumerResult = spawnSync(process.execPath, [
    '-e',
    "import { loadHandoff } from './.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs'; const handoff = await loadHandoff(process.env.IMAGE_HANDOFF_PATH); process.stdout.write(JSON.stringify(handoff.inputs));"
  ], { encoding: 'utf8', env: { ...process.env, IMAGE_HANDOFF_PATH: imageHandoffPath } });
  expect(consumerResult.status === 0, `image-bootstrap consumer should accept the drafted handoff: ${consumerResult.stderr}`).toBe(true);
  expect(stableJsonForHash(JSON.parse(consumerResult.stdout)) === stableJsonForHash(imageInputs as never), 'drafted handoff should deliver the exact five inputs to design-bootstrap-image-slots').toBe(true);
  let missingSiteError = '';
  try {
    buildImageBootstrapHandoffInputs(config, 'site-2', siteRoot);
  } catch (error) {
    missingSiteError = (error as Error).message;
  }
  expect(missingSiteError === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-2]', 'image handoff should fail with the named missing-site error').toBe(true);

  expect(existsSync(networkLedgerPath(networkId)), 'fixture ledger should remain available through assertions').toBe(true);
}, { timeout: 30000 });

test('ia handoff inputs compose, dispatch, and deliver the exact six fields', async () => {
  writeFixture();
  const siteRoot = siteArtifactRoot(networkId, 'site-1');
  const config = satelliteConfigFixture({ network_id: networkId });
  const iaInputs = buildIaHandoffInputs(config, 'site-1', siteRoot, networkId);
  expect(iaInputs.site_type === 'partner_business', 'ia handoff should carry site_type verbatim').toBe(true);
  expect(iaInputs.niche === 'hvac', 'ia handoff should lowercase client.industry into niche').toBe(true);
  expect(iaInputs.geography.city === 'Chicago', 'ia handoff should preserve target_city verbatim').toBe(true);
  expect(iaInputs.geography.region === 'Illinois', 'ia handoff should source region from config geography').toBe(true);
  expect(iaInputs.geography.country === 'US', 'ia handoff should source country from config geography').toBe(true);
  expect(iaInputs.seed === 'chicago-hvac-2026-q2', 'ia handoff should prefer picker_seed as the seed').toBe(true);
  expect(iaInputs.persona_path === join(siteRoot, '01-persona', 'persona.json'), 'ia handoff should use the canonical persona path').toBe(true);
  expect(iaInputs.providers_path === join(artifactRoot, '00-network', 'providers.json'), 'ia handoff should resolve providers.json against the network root').toBe(true);
  const seedless = buildIaHandoffInputs({ ...config, picker_seed: undefined }, 'site-1', siteRoot, networkId);
  expect(seedless.seed === networkId, 'ia handoff should fall back to network_id when picker_seed is absent').toBe(true);

  const resolved = await resolveIaHandoffInputs(networkId, 'site-1', siteRoot);
  const writtenConfig = await readSatelliteConfig(networkId);
  expect(JSON.stringify(resolved) === JSON.stringify(buildIaHandoffInputs(writtenConfig, 'site-1', siteRoot, networkId)), 'runtime ia resolution should read network config and compose the exact six fields').toBe(true);
  expect(resolved.site_type === 'info_or_blog' && resolved.geography.city === 'Phoenix, AZ', 'runtime ia resolution should reflect the written fixture site').toBe(true);

  const cliResult = spawnSync(process.execPath, [
    '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
    'ia-handoff-inputs',
    networkId,
    'site-1'
  ], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() } });
  expect(cliResult.status === 0, `runtime ia handoff command should succeed: ${cliResult.stderr}`).toBe(true);
  expect(JSON.stringify(JSON.parse(cliResult.stdout)) === JSON.stringify(resolved), 'runtime ia handoff command should emit the exact six dispatch inputs').toBe(true);

  const missingSiteError = captureThrownMessage(() => buildIaHandoffInputs(config, 'site-9', siteRoot, networkId));
  expect(missingSiteError === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-9]', 'ia handoff should fail with the named missing-site error').toBe(true);
}, { timeout: 30000 });

test('decidePhaseRun hashes per-site-ia inputs from the site root and the network root', async () => {
  writeFixture();
  const siteRoot = siteArtifactRoot(networkId, 'site-1');
  writeJson(join(siteRoot, '01-persona', 'persona.json'), { persona: 'fixture' });
  writeJson(join(artifactRoot, '00-network', 'providers.json'), { providers: ['one'] });

  const first = await decidePhaseRun(networkId, 'site-1', 'per-site-ia', siteRoot);
  expect(first.shouldRun, 'first per-site-ia run should execute when no completed input hash exists').toBe(true);
  await appendPhaseLog(networkId, {
    phase: 'per-site-ia',
    site_id: 'site-1',
    started_at: '2026-05-11T00:00:00.000Z',
    completed_at: '2026-05-11T00:00:01.000Z',
    status: 'completed',
    input_hash: first.inputHash,
    output_hash: 'out',
    deliverables: [],
    error: null
  });

  const second = await decidePhaseRun(networkId, 'site-1', 'per-site-ia', siteRoot);
  expect(!second.shouldRun && second.inputHash === first.inputHash, 'unchanged per-site-ia inputs should skip').toBe(true);

  writeJson(join(siteRoot, '00-network', 'providers.json'), { providers: ['decoy'] });
  const siteShadowed = await decidePhaseRun(networkId, 'site-1', 'per-site-ia', siteRoot);
  expect(!siteShadowed.shouldRun && siteShadowed.inputHash === first.inputHash, 'a site-root 00-network/providers.json must not feed the per-site-ia hash').toBe(true);

  writeJson(join(artifactRoot, '00-network', 'providers.json'), { providers: ['two'] });
  const networkChanged = await decidePhaseRun(networkId, 'site-1', 'per-site-ia', siteRoot);
  expect(networkChanged.shouldRun, 'a network-root providers.json change should re-trigger per-site-ia').toBe(true);
});

test('a blocking contract row registers the design-system to image-bootstrap token edge', () => {
  const row = phaseContractRows().find(
    (line) => line.includes('per-site-design-system') && line.includes('per-site-image-bootstrap')
  );
  expect(row !== undefined, 'the token-path edge must have a Phase Contracts row').toBe(true);
  expect(row!.includes('skill-gate-script'), 'the edge must be enforced by the gate script').toBe(true);
  expect(row!.includes('satellite-tokens-schema'), 'the edge must block at the token gate').toBe(true);
  expect(/PCC-SAT-\d{3}/.test(row!), 'the edge must carry a PCC-SAT failure code').toBe(true);
});

test('the consumer declarations are unchanged by this leaf', () => {
  const map = JSON.parse(readRepoFile(SATELLITE_INPUT_MAP)) as Record<string, string[]>;
  expect(map['per-site-image-bootstrap'], 'image bootstrap inputs must stay as declared').toEqual(
    ['01-persona/persona.json', '02-schema/schema.json', '05-design-system/tokens.yaml']
  );
  expect(map['per-site-build'], 'build inputs must stay as declared').toEqual(
    ['04-content/pages', '05-design-system/tokens.yaml', '06-images']
  );
  expect(map['per-site-ia'], 'ia inputs must stay as declared').toEqual(
    ['01-persona/persona.json', '00-network/providers.json']
  );
  expect(
    !JSON.stringify(map).includes('design-scratch'),
    'no phase may declare the scratch folder as an input'
  ).toBe(true);
});

test('the network README names one satellite token home and rules out the scratch folder', () => {
  const readme = readRepoFile(SATELLITE_README);
  // The README's headings are lowercase in the live file, so the section is located
  // case-insensitively and bounded by the next top-level heading.
  const start = readme.toLowerCase().indexOf('## per-site folder ownership');
  expect(start >= 0, 'the README must carry a per-site folder ownership section').toBe(true);
  const nextHeading = readme.indexOf('\n## ', start + 4);
  const section = readme.slice(start, nextHeading < 0 ? undefined : nextHeading);
  expect(section.includes('05-design-system'), 'the ownership table must keep the token folder').toBe(true);
  expect(
    section.toLowerCase().includes('not a valid phase result'),
    'the ownership section must state that scratch output is not a phase result'
  ).toBe(true);
});

test('the satellite finalize subroutine declares workspace ownership of the site token folder', () => {
  const source = readRepoFile(SATELLITE_SUBROUTINE);
  expect(source.includes('ownership: workspace'), 'satellite-tokens must declare workspace ownership').toBe(true);
  expect(source.includes('[output_path]/05-design-system'), 'satellite-tokens must write the site token folder').toBe(true);
});

test('the shared producer input keeps no workspace-artifact-root path class', () => {
  const producer = readRepoFile(SATELLITE_PRODUCER_SKILL);
  const frontmatter = producer.slice(0, producer.indexOf('\n---', 4));
  const outputPathEntry = frontmatter.slice(
    frontmatter.indexOf('- key: output_path'),
    frontmatter.indexOf('- key: business_name')
  );
  expect(
    !outputPathEntry.includes('path_class'),
    'path_class would refuse the client-brand deliverable location, which is not under the active workspace root'
  ).toBe(true);
});

test('the blueprint selects the satellite route on the per-site-design-system phase', () => {
  const blueprint = readRepoFile(SATELLITE_BLUEPRINT);
  const phaseBlock = blueprint.slice(
    blueprint.indexOf('- name: per-site-design-system'),
    blueprint.indexOf('- name: per-site-design-system-impeccable-audit')
  );
  expect(phaseBlock.includes('route: satellite'), 'the phase entry must select the satellite route').toBe(true);
  const producer = readRepoFile(SATELLITE_PRODUCER_SKILL);
  const satelliteRoute = producer.slice(producer.indexOf('  satellite:'), producer.indexOf('  targeted:'));
  expect(satelliteRoute.includes('finalize/satellite-tokens'), 'the satellite route must resolve the satellite finalize subroutine').toBe(true);
});

test('the producer documents the satellite token home beside the client-brand home', () => {
  const producer = readRepoFile(SATELLITE_PRODUCER_SKILL);
  const sectionStart = producer.indexOf('### Deliverable Location');
  const outputSection = producer.slice(sectionStart, producer.indexOf('### ', sectionStart + 4));
  expect(outputSection.includes('05-design-system'), 'the producer must name the satellite token home').toBe(true);
  expect(outputSection.includes('deliverables/design/systems'), 'the producer must keep the client-brand home').toBe(true);
});

test('recordPhaseCompletion appends a completed entry and advances mapped site states', async () => {
  writeFixture();
  await wrapper.recordPhaseCompletion(networkId, 'site-1', 'per-site-build', { inputHash: 'in-build', outputHash: 'out-build', deliverables: ['07-build'] }, '2026-05-11T00:00:00.000Z');
  expect(readLedger().sites[0].current_state === 'built', 'per-site-build completion should advance the site to built').toBe(true);
  await wrapper.recordPhaseCompletion(networkId, 'site-1', 'per-site-audit', { inputHash: 'in-audit', outputHash: 'out-audit', deliverables: [] }, '2026-05-11T00:00:01.000Z');
  expect(readLedger().sites[0].current_state === 'audited', 'per-site-audit completion should advance the site to audited').toBe(true);
  await wrapper.recordPhaseCompletion(networkId, 'site-1', 'per-site-domain-purchase', { inputHash: 'in-domain', outputHash: 'out-domain', deliverables: [] }, '2026-05-11T00:00:02.000Z');
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'domain_ready', 'per-site-domain-purchase completion should advance the site to domain_ready').toBe(true);
  const lastEntry = ledger.phase_log[ledger.phase_log.length - 1];
  expect(lastEntry.status === 'completed' && lastEntry.phase === 'per-site-domain-purchase' && lastEntry.site_id === 'site-1', 'recordPhaseCompletion should append a completed phase-log entry').toBe(true);
});

test('recordPhaseCompletion leaves site state untouched for unmapped phases and null site ids', async () => {
  writeFixture();
  await wrapper.recordPhaseCompletion(networkId, 'site-1', 'per-site-persona', { inputHash: 'in-persona', outputHash: 'out-persona', deliverables: [] }, '2026-05-11T00:00:00.000Z');
  expect(readLedger().sites[0].current_state === 'building', 'an unmapped phase should not change site state').toBe(true);
  await wrapper.recordPhaseCompletion(networkId, null, 'network-preapproval-status', { inputHash: 'in-status', outputHash: 'out-status', deliverables: [] }, '2026-05-11T00:00:01.000Z');
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'building', 'a null site id should skip the site-state write').toBe(true);
  const lastEntry = ledger.phase_log[ledger.phase_log.length - 1];
  expect(lastEntry.site_id === null && lastEntry.status === 'completed', 'a null site id should still append the completed entry').toBe(true);
});

const CONTENT_WEAVE_FRAMEWORK_INPUTS = [
  '.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json',
  '.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json'
];

// The harness points CLAUDE_PROJECT_DIR at the temp root, so repoRoot()
// resolves there; mirror the shipped framework inputs into it.
function mirrorFrameworkInputs(): void {
  for (const rel of CONTENT_WEAVE_FRAMEWORK_INPUTS) {
    const target = join(project.root, rel);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(REPO_ROOT, rel), target);
  }
}

test('content weave phase inputs pin the two framework ban lists after the site inputs', () => {
  const map = JSON.parse(readRepoFile(SATELLITE_INPUT_MAP)) as Record<string, string[]>;
  expect(map['per-site-content-weave'], 'content weave inputs must match the declared six-entry list').toEqual([
    '02-schema/schema.json',
    '04-content/dilutors.json',
    '04-content/link-plan.json',
    ...CONTENT_WEAVE_FRAMEWORK_INPUTS,
    '00-network/providers.json'
  ]);
});

test('content weave framework inputs resolve to repo root independent of site root', async () => {
  mirrorFrameworkInputs();
  const siteRootA = join(project.root, 'weave-root-a');
  const siteRootB = join(project.root, 'weave-root-b');
  const pathsA = await phaseInputPaths(networkId, 'per-site-content-weave', siteRootA);
  const pathsB = await phaseInputPaths(networkId, 'per-site-content-weave', siteRootB);
  const frameworkA = pathsA.slice(3, 3 + CONTENT_WEAVE_FRAMEWORK_INPUTS.length);
  const frameworkB = pathsB.slice(3, 3 + CONTENT_WEAVE_FRAMEWORK_INPUTS.length);
  expect(JSON.stringify(frameworkA) === JSON.stringify(frameworkB), 'framework ban-list paths should be identical across site roots').toBe(true);
  for (const frameworkPath of frameworkA) {
    expect(isAbsolute(frameworkPath), `framework input should be absolute: ${frameworkPath}`).toBe(true);
    expect(existsSync(frameworkPath), `framework input should exist on disk: ${frameworkPath}`).toBe(true);
  }
  const siteA = pathsA.slice(0, 3);
  const siteB = pathsB.slice(0, 3);
  expect(JSON.stringify(siteA) !== JSON.stringify(siteB), 'site-relative inputs should differ by site root').toBe(true);
  expect(siteA.every((inputPath) => inputPath.startsWith(siteRootA)), 'site inputs should resolve under the first site root').toBe(true);
  expect(siteB.every((inputPath) => inputPath.startsWith(siteRootB)), 'site inputs should resolve under the second site root').toBe(true);
});

test('content weave handoff inputs resolve the two shipped ban lists', async () => {
  mirrorFrameworkInputs();
  const built = buildContentWeaveHandoffInputs(networkId, 'site-1', siteArtifactRoot(networkId, 'site-1'));
  const resolved = await resolveContentWeaveHandoffInputs(networkId, 'site-1', siteArtifactRoot(networkId, 'site-1'));
  expect(JSON.stringify(resolved) === JSON.stringify(built), 'runtime content-weave resolution should return the built inputs').toBe(true);
  const cliResult = spawnSync(process.execPath, [
    '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
    'content-weave-handoff-inputs',
    networkId,
    'site-1'
  ], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() } });
  expect(cliResult.status === 0, `runtime content-weave handoff command should succeed: ${cliResult.stderr}`).toBe(true);
  const cliInputs = JSON.parse(cliResult.stdout) as ContentWeaveHandoffInputs;
  expect(JSON.stringify(cliInputs) === JSON.stringify(built), 'runtime content-weave handoff command should emit the built inputs').toBe(true);
  for (const inputPath of [built.banned_token_path, built.universal_voice_bans_path]) {
    expect(isAbsolute(inputPath), `handoff path should be absolute: ${inputPath}`).toBe(true);
    expect(existsSync(inputPath), `handoff path should exist on disk: ${inputPath}`).toBe(true);
  }
  expect(isAbsolute(built.providers_path), `providers_path should be absolute: ${built.providers_path}`).toBe(true);
  expect(built.providers_path.endsWith('00-network/providers.json'), `providers_path should carry the network dossier suffix: ${built.providers_path}`).toBe(true);
}, { timeout: 30000 });

test('resolvePhaseInputPath maps 00-network inputs to the network artifact root across site roots', () => {
  const siteOne = siteArtifactRoot(networkId, 'site-1');
  const siteTwo = siteArtifactRoot(networkId, 'site-2');
  const expected = join(networkArtifactRoot(networkId), '00-network/providers.json');
  expect(resolvePhaseInputPath(networkId, siteOne, '00-network/providers.json') === expected, 'site-1 root should resolve the 00-network input under the network artifact root').toBe(true);
  expect(resolvePhaseInputPath(networkId, siteTwo, '00-network/providers.json') === expected, 'site-2 root should resolve the same 00-network input to the same network path').toBe(true);
  expect(resolvePhaseInputPath(networkId, siteOne, '04-content/pages') === join(siteOne, '04-content/pages'), 'a plain relative input should still resolve under its own site root').toBe(true);
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
