
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { networkArtifactRoot, networkConfigPath, networkControlRoot, networkLedgerPath } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { rootSpecDir } from '../infrastructure/paths';
import { createTempProjectRoot } from './harness/temp-project-root';
import { appendPhaseLog, type SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { buildDevBuildAstroHandoffInputs, buildImageBootstrapHandoffInputs, resolveImageBootstrapHandoffInputs, SatelliteNetworkOrchestratorWrapper } from '../../workspaces/seo/satellite-network/scripts/orchestrator-wrapper';
import { resolveEffectiveOwnership } from '../infrastructure/shared-promotion';
import { afterAll, test, expect } from 'bun:test';

const project = createTempProjectRoot('satellite-network-orchestrator-wrapper-');
const networkId = 'orchestrator-wrapper-fixture';
const controlRoot = networkControlRoot(networkId);
const artifactRoot = networkArtifactRoot(networkId);

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeFixture(): void {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  writeJson(networkConfigPath(networkId), {
    network_id: networkId,
    network_concurrency_cap: 3,
    strategy: {
      audit_evidence_ttl_days: 30
    },
    sites: [{ site_id: 'site-1', target_city: 'Phoenix, AZ' }]
  });
  writeJson(join(artifactRoot, '00-network', 'persona-seeds.json'), {
    sites: ['site-1']
  });
  writeJson(networkLedgerPath(networkId), {
    network_id: networkId,
    current_state: 'building',
    sites: [{ site_id: 'site-1', current_state: 'building' }],
    phase_log: []
  });
}

function readLedger(): { phase_log: Array<{ status: string; input_hash: string; event_type?: string }> } {
  return JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { phase_log: Array<{ status: string; input_hash: string; event_type?: string }> };
}


writeFixture();

const REPO_ROOT = resolve(import.meta.dir, '../../..');
const SATELLITE_BLUEPRINT = '.claude/workspaces/seo/blueprints/satellite-network.md';
const SATELLITE_INPUT_MAP = '.claude/workspaces/seo/satellite-network/phase-input-map.json';
const SATELLITE_README = '.claude/workspaces/seo/satellite-network/README.md';
const SATELLITE_PRODUCER_SKILL = '.claude/skills/design-create-design-system/SKILL.md';
const SATELLITE_SUBROUTINE = '.claude/skills/design-create-design-system/subroutines/finalize/satellite-tokens.md';
const SATELLITE_SITE_ROOT = 'seo/satellite-network/example-network/example-site';
const SATELLITE_WORKSPACE = '__satellite-token-test__';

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

function satelliteHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'satellite-token-output-contract',
    skill: 'design-create-design-system',
    mode: 'blueprint',
    blueprint: 'satellite-network',
    phase: 'per-site-design-system',
    inputs: { output_path: SATELLITE_SITE_ROOT },
    outputs: { deliverable_dir: `${SATELLITE_SITE_ROOT}/05-design-system` }
  };
}

// Route resolution needs a blueprint phase carrying route: satellite. The
// shipped satellite-network blueprint is intentionally unconverted, so the
// test stages a temp workspace package with an equivalent fixture blueprint.
cpSync(
  join(REPO_ROOT, '.claude', 'skills', 'design-create-design-system'),
  join(project.root, '.claude', 'skills', 'design-create-design-system'),
  { recursive: true }
);
const satellitePackageDir = join(project.root, '.claude', 'workspaces', SATELLITE_WORKSPACE);
mkdirSync(join(satellitePackageDir, 'blueprints'), { recursive: true });
writeFileSync(
  join(satellitePackageDir, 'manifest.yaml'),
  `name: ${SATELLITE_WORKSPACE}\nscope: named\ndefault_artifact_root: ${SATELLITE_WORKSPACE}/\ndefault_planning_root: .spec/workspaces/${SATELLITE_WORKSPACE}/\n`,
  'utf8'
);
writeFileSync(
  join(satellitePackageDir, 'blueprints', 'satellite-network.md'),
  [
    '---',
    'name: satellite-network',
    'version: "1.0.0"',
    'type: blueprint',
    `workspace_package: ${SATELLITE_WORKSPACE}`,
    'workspace_scope: named',
    `artifact_root: ${SATELLITE_WORKSPACE}/`,
    `planning_root: .spec/workspaces/${SATELLITE_WORKSPACE}/`,
    'phases:',
    '  - name: per-site-design-system',
    '    skill: design-create-design-system',
    '    checkpoint: false',
    '    route: satellite',
    '---',
    ''
  ].join('\n'),
  'utf8'
);
mkdirSync(join(project.root, '.spec', 'orchestrator'), { recursive: true });
writeFileSync(join(project.root, '.spec', 'orchestrator', 'state.md'), `---\nworkspace: ${SATELLITE_WORKSPACE}\n---\n`, 'utf8');
const satelliteStateDir = join(project.root, '.spec', 'workspaces', SATELLITE_WORKSPACE, 'orchestrator');
mkdirSync(satelliteStateDir, { recursive: true });
writeFileSync(
  join(satelliteStateDir, 'state.md'),
  '---\nmode: blueprint\nblueprint: satellite-network\nphase: per-site-design-system\n---\n',
  'utf8'
);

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

test('dev-build-astro handoff inputs include the image slots path', () => {
  const astroInputs = buildDevBuildAstroHandoffInputs('site-1', artifactRoot);
  expect(astroInputs.image_slots_path === join(artifactRoot, '06-images'), 'dev-build-astro handoff should include image_slots_path').toBe(true);
});

test('image bootstrap handoff inputs compose, dispatch, and deliver the exact five fields', async () => {
  const config: SatelliteNetworkConfig = {
    network_id: networkId,
    strategy: { audit_evidence_ttl_days: 30 },
    sites: [{ site_id: 'site-1', target_city: 'Phoenix, AZ' }]
  };
  const imageInputs = buildImageBootstrapHandoffInputs(config, 'site-1', artifactRoot);
  expect(imageInputs.persona_path === join(artifactRoot, '01-persona', 'persona.json'), 'image handoff should use canonical persona path').toBe(true);
  expect(imageInputs.page_schema_path === join(artifactRoot, '02-schema', 'schema.json'), 'image handoff should use canonical page-schema path').toBe(true);
  expect(imageInputs.design_tokens_path === join(artifactRoot, '05-design-system', 'tokens.yaml'), 'image handoff should use canonical token path').toBe(true);
  expect(imageInputs.geography === 'Phoenix, AZ', 'image handoff should preserve target_city verbatim').toBe(true);
  expect(imageInputs.output_path === artifactRoot, 'image handoff should write against the site root').toBe(true);
  const resolvedImageInputs = await resolveImageBootstrapHandoffInputs(networkId, 'site-1', artifactRoot);
  expect(JSON.stringify(resolvedImageInputs) === JSON.stringify(imageInputs), 'runtime image handoff resolution should read network config and compose the exact five fields').toBe(true);
  const cliResult = spawnSync(process.execPath, [
    '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
    'image-bootstrap-handoff-inputs',
    networkId,
    'site-1',
    artifactRoot
  ], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() } });
  expect(cliResult.status === 0, `runtime image handoff command should succeed: ${cliResult.stderr}`).toBe(true);
  expect(JSON.stringify(JSON.parse(cliResult.stdout)) === JSON.stringify(imageInputs), 'runtime image handoff command should emit the exact five dispatch inputs').toBe(true);
  for (const inputPath of [imageInputs.persona_path, imageInputs.page_schema_path, imageInputs.design_tokens_path]) {
    mkdirSync(dirname(inputPath), { recursive: true });
    writeFileSync(inputPath, '{}', 'utf8');
  }
  const imageHandoffPath = join(artifactRoot, 'image-bootstrap-handoff.json');
  writeJson(imageHandoffPath, { $schema: 'handoff-v1', inputs: JSON.parse(cliResult.stdout) as object });
  const consumerResult = spawnSync(process.execPath, [
    '-e',
    "import { loadHandoff } from './.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs'; const handoff = await loadHandoff(process.env.IMAGE_HANDOFF_PATH); process.stdout.write(JSON.stringify(handoff.inputs));"
  ], { encoding: 'utf8', env: { ...process.env, IMAGE_HANDOFF_PATH: imageHandoffPath } });
  expect(consumerResult.status === 0, `image-bootstrap consumer should accept the drafted handoff: ${consumerResult.stderr}`).toBe(true);
  expect(stableJsonForHash(JSON.parse(consumerResult.stdout)) === stableJsonForHash(imageInputs as never), 'drafted handoff should deliver the exact five inputs to design-bootstrap-image-slots').toBe(true);
  let missingSiteError = '';
  try {
    buildImageBootstrapHandoffInputs(config, 'site-2', artifactRoot);
  } catch (error) {
    missingSiteError = (error as Error).message;
  }
  expect(missingSiteError === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-2]', 'image handoff should fail with the named missing-site error').toBe(true);

  expect(existsSync(networkLedgerPath(networkId)), 'fixture ledger should remain available through assertions').toBe(true);
}, { timeout: 30000 });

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

test('a satellite handoff selecting that subroutine resolves workspace ownership from the subroutine', () => {
  const resolved = resolveEffectiveOwnership(satelliteHandoff() as never);
  expect(resolved.ownership, 'satellite dispatch must be workspace-owned').toBe('workspace');
  expect(resolved.source, 'ownership must come from the subroutine, not the manifest').toBe('subroutine');
});

test('the same skill on the default route keeps shared ownership for the client-brand dispatch', () => {
  const clientHandoff = {
    $schema: 'handoff-v1',
    id: 'client-brand-dispatch',
    skill: 'design-create-design-system',
    mode: 'direct',
    inputs: { output_path: '.spec/workspaces/website/deliverables/design/systems/acme' },
    outputs: { deliverable_dir: '.spec/workspaces/website/deliverables/design/systems/acme' }
  };
  const resolved = resolveEffectiveOwnership(clientHandoff as never);
  expect(resolved.ownership, 'the client-brand dispatch must stay shared').toBe('shared');
  expect(resolved.source, 'shared ownership must come from the default route brand-tokens subroutine').toBe('subroutine');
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
  expect(phaseBlock.includes('finalize/satellite-tokens'), 'the phase entry must select the satellite finalize subroutine').toBe(true);
});

test('the producer documents the satellite token home beside the client-brand home', () => {
  const producer = readRepoFile(SATELLITE_PRODUCER_SKILL);
  const sectionStart = producer.indexOf('### Deliverable Location');
  const outputSection = producer.slice(sectionStart, producer.indexOf('### ', sectionStart + 4));
  expect(outputSection.includes('05-design-system'), 'the producer must name the satellite token home').toBe(true);
  expect(outputSection.includes('deliverables/design/systems'), 'the producer must keep the client-brand home').toBe(true);
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
