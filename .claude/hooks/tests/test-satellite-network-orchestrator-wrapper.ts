#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { networkArtifactRoot, networkConfigPath, networkControlRoot, networkLedgerPath } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { rootSpecDir } from '../infrastructure/paths';
import { createTempProjectRoot } from './harness/temp-project-root';
import { appendPhaseLog, type SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { buildDevBuildAstroHandoffInputs, buildImageBootstrapHandoffInputs, resolveImageBootstrapHandoffInputs, SatelliteNetworkOrchestratorWrapper } from '../../workspaces/seo/satellite-network/scripts/orchestrator-wrapper';
import { assert } from './harness/asserts';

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


console.log('\nSatellite Network Orchestrator Wrapper Tests\n');

writeFixture();
const runnerCalls: string[] = [];
const wrapper = new SatelliteNetworkOrchestratorWrapper(async (id) => {
  runnerCalls.push(id);
});

const firstDecision = await wrapper.decideAndRecordPhaseRun(
  networkId,
  'site-1',
  'per-site-persona',
  artifactRoot,
  '2026-05-11T00:00:00.000Z'
);
assert(firstDecision.shouldRun, 'first run should execute when no completed input hash exists');
assert(readLedger().phase_log.length === 0, 'first run should not write a skipped event');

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
assert(!secondDecision.shouldRun, 'unchanged completed phase should skip');
const lastPhaseLogEntry = ledger.phase_log[ledger.phase_log.length - 1];
assert(lastPhaseLogEntry.status === 'skipped', 'skipped phase should be recorded in phase_log');
assert(lastPhaseLogEntry.input_hash === firstDecision.inputHash, 'skipped phase should preserve aggregate input hash');

wrapper.recordLedgerTransition(100);
wrapper.recordLedgerTransition(400);
wrapper.recordLedgerTransition(800);
const beforeStable = await wrapper.flushStatusReportIfDue(networkId, 2799);
const atStable = await wrapper.flushStatusReportIfDue(networkId, 2800);
const afterFlush = await wrapper.flushStatusReportIfDue(networkId, 5000);
assert(!beforeStable, 'status report should not flush before stable window');
assert(atStable, 'status report should flush at stable window');
assert(!afterFlush, 'status report should not flush twice for one burst');
assert(runnerCalls.length === 1 && runnerCalls[0] === networkId, 'one burst should produce one status-report invocation');

wrapper.recordLedgerTransition(100);
const hardCap = await wrapper.flushStatusReportIfDue(networkId, 30100);
assert(hardCap, 'status report should flush at hard cap');
assert(runnerCalls.length === 2, 'hard cap should produce the second status-report invocation');

const astroInputs = buildDevBuildAstroHandoffInputs('site-1', artifactRoot);
assert(astroInputs.image_slots_path === join(artifactRoot, '06-images'), 'dev-build-astro handoff should include image_slots_path');

const config: SatelliteNetworkConfig = {
  network_id: networkId,
  strategy: { audit_evidence_ttl_days: 30 },
  sites: [{ site_id: 'site-1', target_city: 'Phoenix, AZ' }]
};
const imageInputs = buildImageBootstrapHandoffInputs(config, 'site-1', artifactRoot);
assert(imageInputs.persona_path === join(artifactRoot, '01-persona', 'persona.json'), 'image handoff should use canonical persona path');
assert(imageInputs.page_schema_path === join(artifactRoot, '02-schema', 'schema.json'), 'image handoff should use canonical page-schema path');
assert(imageInputs.design_tokens_path === join(artifactRoot, '05-design-system', 'tokens.yaml'), 'image handoff should use canonical token path');
assert(imageInputs.geography === 'Phoenix, AZ', 'image handoff should preserve target_city verbatim');
assert(imageInputs.output_path === artifactRoot, 'image handoff should write against the site root');
const resolvedImageInputs = await resolveImageBootstrapHandoffInputs(networkId, 'site-1', artifactRoot);
assert(JSON.stringify(resolvedImageInputs) === JSON.stringify(imageInputs), 'runtime image handoff resolution should read network config and compose the exact five fields');
const cliResult = spawnSync(process.execPath, [
  '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
  'image-bootstrap-handoff-inputs',
  networkId,
  'site-1',
  artifactRoot
], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() } });
assert(cliResult.status === 0, `runtime image handoff command should succeed: ${cliResult.stderr}`);
assert(JSON.stringify(JSON.parse(cliResult.stdout)) === JSON.stringify(imageInputs), 'runtime image handoff command should emit the exact five dispatch inputs');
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
assert(consumerResult.status === 0, `image-bootstrap consumer should accept the drafted handoff: ${consumerResult.stderr}`);
assert(stableJsonForHash(JSON.parse(consumerResult.stdout)) === stableJsonForHash(imageInputs as never), 'drafted handoff should deliver the exact five inputs to design-bootstrap-image-slots');
let missingSiteError = '';
try {
  buildImageBootstrapHandoffInputs(config, 'site-2', artifactRoot);
} catch (error) {
  missingSiteError = (error as Error).message;
}
assert(missingSiteError === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-2]', 'image handoff should fail with the named missing-site error');

assert(existsSync(networkLedgerPath(networkId)), 'fixture ledger should remain available through assertions');
rmSync(controlRoot, { recursive: true, force: true });
rmSync(artifactRoot, { recursive: true, force: true });
project.cleanup();
console.log('satellite-network-orchestrator-wrapper: ok');
