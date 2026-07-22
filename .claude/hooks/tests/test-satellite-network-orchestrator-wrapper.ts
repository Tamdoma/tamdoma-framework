#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { rootSpecDir } from '../infrastructure/paths';
import { appendPhaseLog, type SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { buildDevBuildAstroHandoffInputs, buildImageBootstrapHandoffInputs, resolveImageBootstrapHandoffInputs, SatelliteNetworkOrchestratorWrapper } from '../../workspaces/seo/satellite-network/scripts/orchestrator-wrapper';
import { assert } from './harness/asserts';

const networkId = 'orchestrator-wrapper-fixture';
const networkRoot = join(rootSpecDir(), 'workspaces', 'seo', 'deliverables', 'seo', 'satellite-network', networkId);

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeFixture(): void {
  rmSync(networkRoot, { recursive: true, force: true });
  writeJson(join(networkRoot, 'satellite-network-config.json'), {
    network_id: networkId,
    network_concurrency_cap: 3,
    strategy: {
      audit_evidence_ttl_days: 30
    },
    sites: [{ site_id: 'site-1', target_city: 'Phoenix, AZ' }]
  });
  writeJson(join(networkRoot, '00-network', 'persona-seeds.json'), {
    sites: ['site-1']
  });
  writeJson(join(networkRoot, 'ledger.json'), {
    network_id: networkId,
    current_state: 'building',
    sites: [{ site_id: 'site-1', current_state: 'building' }],
    phase_log: []
  });
}

function readLedger(): { phase_log: Array<{ status: string; input_hash: string; event_type?: string }> } {
  return JSON.parse(readFileSync(join(networkRoot, 'ledger.json'), 'utf8')) as { phase_log: Array<{ status: string; input_hash: string; event_type?: string }> };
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
  networkRoot,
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
  networkRoot,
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

const astroInputs = buildDevBuildAstroHandoffInputs('site-1', networkRoot);
assert(astroInputs.image_slots_path === join(networkRoot, '06-images'), 'dev-build-astro handoff should include image_slots_path');

const config: SatelliteNetworkConfig = {
  network_id: networkId,
  strategy: { audit_evidence_ttl_days: 30 },
  sites: [{ site_id: 'site-1', target_city: 'Phoenix, AZ' }]
};
const imageInputs = buildImageBootstrapHandoffInputs(config, 'site-1', networkRoot);
assert(imageInputs.persona_path === join(networkRoot, '01-persona', 'persona.json'), 'image handoff should use canonical persona path');
assert(imageInputs.page_schema_path === join(networkRoot, '02-schema', 'schema.json'), 'image handoff should use canonical page-schema path');
assert(imageInputs.design_tokens_path === join(networkRoot, '05-design-system', 'tokens.yaml'), 'image handoff should use canonical token path');
assert(imageInputs.geography === 'Phoenix, AZ', 'image handoff should preserve target_city verbatim');
assert(imageInputs.output_path === networkRoot, 'image handoff should write against the site root');
const resolvedImageInputs = await resolveImageBootstrapHandoffInputs(networkId, 'site-1', networkRoot);
assert(JSON.stringify(resolvedImageInputs) === JSON.stringify(imageInputs), 'runtime image handoff resolution should read network config and compose the exact five fields');
const cliResult = spawnSync(process.execPath, [
  '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
  'image-bootstrap-handoff-inputs',
  networkId,
  'site-1',
  networkRoot
], { encoding: 'utf8', env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() } });
assert(cliResult.status === 0, `runtime image handoff command should succeed: ${cliResult.stderr}`);
assert(JSON.stringify(JSON.parse(cliResult.stdout)) === JSON.stringify(imageInputs), 'runtime image handoff command should emit the exact five dispatch inputs');
for (const inputPath of [imageInputs.persona_path, imageInputs.page_schema_path, imageInputs.design_tokens_path]) {
  mkdirSync(dirname(inputPath), { recursive: true });
  writeFileSync(inputPath, '{}', 'utf8');
}
const imageHandoffPath = join(networkRoot, 'image-bootstrap-handoff.json');
writeJson(imageHandoffPath, { $schema: 'handoff-v1', inputs: JSON.parse(cliResult.stdout) as object });
const consumerResult = spawnSync(process.execPath, [
  '-e',
  "import { loadHandoff } from './.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs'; const handoff = await loadHandoff(process.env.IMAGE_HANDOFF_PATH); process.stdout.write(JSON.stringify(handoff.inputs));"
], { encoding: 'utf8', env: { ...process.env, IMAGE_HANDOFF_PATH: imageHandoffPath } });
assert(consumerResult.status === 0, `image-bootstrap consumer should accept the drafted handoff: ${consumerResult.stderr}`);
assert(stableJsonForHash(JSON.parse(consumerResult.stdout)) === stableJsonForHash(imageInputs as never), 'drafted handoff should deliver the exact five inputs to design-bootstrap-image-slots');
let missingSiteError = '';
try {
  buildImageBootstrapHandoffInputs(config, 'site-2', networkRoot);
} catch (error) {
  missingSiteError = (error as Error).message;
}
assert(missingSiteError === 'HALT: SATELLITE_SITE_NOT_FOUND: [site-2]', 'image handoff should fail with the named missing-site error');

assert(existsSync(join(networkRoot, 'ledger.json')), 'fixture ledger should remain available through assertions');
rmSync(networkRoot, { recursive: true, force: true });
console.log('satellite-network-orchestrator-wrapper: ok');
