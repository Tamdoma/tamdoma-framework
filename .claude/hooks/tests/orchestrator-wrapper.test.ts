
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { networkArtifactRoot, networkConfigPath, networkControlRoot, networkLedgerPath, siteArtifactRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { rootSpecDir } from '../infrastructure/paths';
import { createTempProjectRoot } from './harness/temp-project-root';
import { satelliteConfigFixture } from './harness/satellite-config-fixture';
import { readSatelliteConfig, type SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { buildContentWeaveHandoffInputs, buildIaHandoffInputs, buildImageBootstrapHandoffInputs, resolveContentWeaveHandoffInputs, resolveIaHandoffInputs, resolveImageBootstrapHandoffInputs, type ContentWeaveHandoffInputs } from '../../workspaces/seo/satellite-network/scripts/orchestrator-wrapper';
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


writeFixture();

const REPO_ROOT = resolve(import.meta.dir, '../../..');
const SATELLITE_README = '.claude/workspaces/seo/satellite-network/README.md';
const SATELLITE_PRODUCER_SKILL = '.claude/skills/design-create-design-system/SKILL.md';
const SATELLITE_SUBROUTINE = '.claude/skills/design-create-design-system/subroutines/finalize/satellite-tokens.md';

function readRepoFile(repoRelative: string): string {
  return readFileSync(join(REPO_ROOT, repoRelative), 'utf8');
}

function captureThrownMessage(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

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

function checkProducerOutputPathEntry(producer: string): void {
  const frontmatter = producer.slice(0, producer.indexOf('\n---', 4));
  const outputPathStart = frontmatter.indexOf('- key: output_path');
  expect(outputPathStart >= 0, "producer frontmatter must contain '- key: output_path'").toBe(true);
  const businessNameStart = frontmatter.indexOf('- key: business_name');
  expect(businessNameStart >= 0, "producer frontmatter must contain '- key: business_name'").toBe(true);
  expect(businessNameStart > outputPathStart, "'- key: business_name' must follow '- key: output_path'").toBe(true);
  const outputPathEntry = frontmatter.slice(outputPathStart, businessNameStart);
  expect(outputPathEntry.startsWith('- key: output_path'), 'the output_path entry slice must start at its key line').toBe(true);
  expect(
    !outputPathEntry.includes('path_class'),
    'path_class would refuse the client-brand deliverable location, which is not under the active workspace root'
  ).toBe(true);
}

function cutInputEntry(text: string, keyLine: string): [string, string] {
  const start = text.indexOf(keyLine);
  const next = text.indexOf('\n    - key:', start + 1);
  return [text.slice(start, next + 1), text.slice(0, start) + text.slice(next + 1)];
}

test('the shared producer input keeps no workspace-artifact-root path class', () => {
  checkProducerOutputPathEntry(readRepoFile(SATELLITE_PRODUCER_SKILL));
});

test('the producer output_path boundary anchors reject moved, missing, or injected mutations', () => {
  const live = readRepoFile(SATELLITE_PRODUCER_SKILL);
  const injected = live.replace('- key: output_path', '- key: output_path\n      path_class: workspace-artifact-root');

  const [businessNameEntry, dropped] = cutInputEntry(injected, '- key: business_name');
  expect(!dropped.includes('- key: business_name'), 'dropped mutation must remove the business_name entry').toBe(true);
  expect(
    captureThrownMessage(() => checkProducerOutputPathEntry(dropped)).includes("must contain '- key: business_name'"),
    'dropped business_name must fail the containment anchor'
  ).toBe(true);

  const moved = injected.slice(0, injected.indexOf('- key: output_path'))
    + businessNameEntry
    + injected.slice(injected.indexOf('- key: output_path'));
  expect(
    moved.indexOf('- key: business_name') >= 0 && moved.indexOf('- key: business_name') < moved.indexOf('- key: output_path'),
    'moved mutation must place the business_name entry before output_path'
  ).toBe(true);
  expect(
    captureThrownMessage(() => checkProducerOutputPathEntry(moved)).includes("must follow '- key: output_path'"),
    'moved business_name must fail the order anchor'
  ).toBe(true);

  const [, missingStart] = cutInputEntry(injected, '- key: output_path');
  expect(!missingStart.includes('- key: output_path'), 'missing-start mutation must remove the output_path entry').toBe(true);
  expect(
    captureThrownMessage(() => checkProducerOutputPathEntry(missingStart)).includes("must contain '- key: output_path'"),
    'missing output_path must fail the start anchor'
  ).toBe(true);

  expect(injected.includes('path_class: workspace-artifact-root'), 'injected mutation must add path_class to the output_path entry').toBe(true);
  expect(
    captureThrownMessage(() => checkProducerOutputPathEntry(injected)).includes('path_class'),
    'injected path_class must fail the path_class prohibition'
  ).toBe(true);
});

test('the producer documents the satellite token home beside the client-brand home', () => {
  const producer = readRepoFile(SATELLITE_PRODUCER_SKILL);
  const sectionStart = producer.indexOf('### Deliverable Location');
  const outputSection = producer.slice(sectionStart, producer.indexOf('### ', sectionStart + 4));
  expect(outputSection.includes('05-design-system'), 'the producer must name the satellite token home').toBe(true);
  expect(outputSection.includes('deliverables/design/systems'), 'the producer must keep the client-brand home').toBe(true);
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

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
