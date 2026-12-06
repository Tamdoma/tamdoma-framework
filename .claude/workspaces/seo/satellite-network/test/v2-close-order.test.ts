/**
 * v2-close-order.test.ts (blueprint-route brief 2, criterion 2 / plan C7)
 *
 * Close order on the real machinery for satellite-network-v2:
 *   enter-blueprint -> advancePhase x4 -> content-writing closes on
 *   --manifest once every unit has a current complete outcome -> content-finalize (completion
 *   advance) -> content-review (completion advance) -> content-verify closes on
 *   --gate-handoff repairs: [] ->
 *   network-photo-gate -> network-homepage-design (manifest close) ->
 *   network-build -> review-prep ->
 *   network-rendered-review --manifest ->
 *   network-review-verify --gate-handoff -> network-human-gate.
 * Run at 10 sites (one batch record) and 11 sites (two batch records).
 *
 * advance-phase.ts runs as a real CLI subprocess (exit 0/1 asserted on its
 * stdout/stderr). Completion-phase advances go through the same in-process
 * advancePhase() the posttool hook calls. Producer units are stubbed as files
 * on disk with explicit unit facts evaluated by the shared outcome evaluator;
 * no producer code is imported.
 *
 * Hermetic: all state, handoffs, manifests and hook state live under a
 * per-file TAMDOMA_TEST_SPEC_ROOT; the repo is read-only.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { dump as dumpYaml } from 'js-yaml';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { extractFrontmatter, isFrontmatterError } from '../../../../hooks/infrastructure/frontmatter-utils';
import { normalizeRepoRelative, rootSpecDir, setTestSpecRoot } from '../../../../hooks/infrastructure/paths';
import { advancePhase, resetState } from '../../../../hooks/infrastructure/hook-state';
import { writeActiveWorkspaceState } from '../../../../hooks/tests/harness/state-fixtures';
import { satelliteConfigFixture } from '../../../../hooks/tests/harness/satellite-config-fixture';
import { networkConfigPath, networkLedgerPath } from '../lib/network-paths';
import { evaluateAttempt } from '../../../../skills/_shared/scripts/unit-outcomes';

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const ADVANCE_PHASE = join(REPO, '.claude', 'workflow', 'scripts', 'advance-phase.ts');
const ENTER_BLUEPRINT = join(REPO, '.claude', 'workflow', 'scripts', 'enter-blueprint.ts');
const BLUEPRINT = 'satellite-network-v2';
const UNITS_PER_BATCH = 10;

let specRoot = '';
let originalCwd = '';
let restoreSpecRoot: (() => void) | undefined;

function spec(): string {
  return rootSpecDir();
}

function wsOrchestratorDir(): string {
  return join(spec(), 'workspaces', 'seo', 'orchestrator');
}

function wsStatePath(): string {
  return join(wsOrchestratorDir(), 'state.md');
}

function hookStatePath(): string {
  return join(wsOrchestratorDir(), '.hook-state.json');
}

function handoffDir(): string {
  return join(wsOrchestratorDir(), 'handoffs');
}

function controlRoot(networkId: string): string {
  return join(spec(), 'workspaces', 'seo', 'satellite-network', networkId);
}

function relSpec(abs: string): string {
  return '/' + normalizeRepoRelative(abs);
}

interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

function runCli(script: string, args: string[]): CliResult {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: REPO,
    encoding: 'utf8',
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: REPO,
      TAMDOMA_TEST_SPEC_ROOT: specRoot,
      TAMDOMA_STATE_PATH: ''
    }
  });
  return {
    code: result.status ?? -1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? ''
  };
}

function enterBlueprint(networkId: string): CliResult {
  return runCli(ENTER_BLUEPRINT, [BLUEPRINT, '--bind', 'network_id=' + networkId]);
}

interface PhaseTuple {
  phase: string;
  index: number;
  enteredAt: number;
}

function currentPhaseTuple(): PhaseTuple {
  const frontmatter = extractFrontmatter(readFileSync(wsStatePath(), 'utf8'));
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    throw new Error('workspace state frontmatter unreadable');
  }
  return {
    phase: String(frontmatter.phase),
    index: Number(frontmatter.current_phase_index),
    enteredAt: Number(frontmatter.phase_entered_at)
  };
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2), 'utf8');
}

function readHookStateFile(): { skill_dispatches?: Record<string, unknown> } {
  return JSON.parse(readFileSync(hookStatePath(), 'utf8')) as { skill_dispatches?: Record<string, unknown> };
}

function writeHookStateFile(state: { skill_dispatches: Record<string, unknown> }): void {
  writeFileSync(hookStatePath(), JSON.stringify(state, null, 2), 'utf8');
}

interface DispatchRecordSeed {
  id: string;
  phase: string;
  skill: string;
  openedAt: number;
  completedAt: number;
  inputs: Record<string, string>;
  outputs: Record<string, string>;
  unitIds: string[];
}

// Seeds one admitted dispatch record the way pretool/posttool leave it: the
// handoff file on disk plus a skill_dispatches entry keyed by the normalized
// handoff path. Mode, blueprint and phase live in the handoff file, which is
// the evidence advance-phase reads.
function seedDispatchRecord(seed: DispatchRecordSeed): string {
  const handoffAbs = join(handoffDir(), seed.id + '.json');
  writeJson(handoffAbs, {
    id: seed.id,
    skill: seed.skill,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: seed.phase,
    inputs: seed.inputs,
    outputs: seed.outputs,
    work: { items: seed.unitIds.map((unitId) => ({ unit_id: unitId })) },
    user_confirmation: { proceed: true }
  });
  const rel = normalizeRepoRelative(handoffAbs);
  const state = readHookStateFile();
  const records = state.skill_dispatches ?? {};
  records[rel] = {
    session_id: 'v2-close-order',
    tool_use_id: 'tu-' + seed.id,
    skill: seed.skill,
    handoff_path: relSpec(handoffAbs),
    log_path: seed.outputs.log_path,
    window_key: rel,
    opened_at: seed.openedAt,
    completed_at: seed.completedAt
  };
  writeHookStateFile({ skill_dispatches: records });
  return relSpec(handoffAbs);
}

// Manifest-unit stubs (D10): evaluator artifacts, never producer output.
// output_dir '' resolves to the manifest dir.
function writeManifest(
  networkId: string,
  name: string,
  units: Array<{ unitId: string; relPath: string }>,
  filesThrough: number
): { manifestAbs: string; manifestRel: string } {
  const dir = join(controlRoot(networkId), name);
  mkdirSync(dir, { recursive: true });
  units.slice(0, filesThrough).forEach((unit) => {
    const abs = join(dir, unit.relPath);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, 'stub unit output ' + unit.unitId + '\n', 'utf8');
  });
  const manifestAbs = join(dir, name + '.yaml');
  writeFileSync(
    manifestAbs,
    dumpYaml({
      blueprint: BLUEPRINT,
      units_per_batch: UNITS_PER_BATCH,
      output_dir: '',
      units: units.map((unit) => ({ unit_id: unit.unitId, path: unit.relPath, status: 'pending' }))
    }),
    'utf8'
  );
  return { manifestAbs, manifestRel: relSpec(manifestAbs) };
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    out.push(items.slice(index, index + size));
  }
  return out;
}

// Batch records mirror batch-lane.ts emitHandoffs: one handoff per batch,
// inputs.manifest_path naming the same phase manifest.
function seedBatchRecords(
  networkId: string,
  phase: string,
  skill: string,
  manifestRel: string,
  unitIds: string[],
  enteredAt: number,
  round: number = 1
): string[] {
  const batches: string[][] = chunk(unitIds, UNITS_PER_BATCH);
  return batches.map((batch: string[], index: number): string => {
    const id: string = phase + '-r' + round + '-b' + (index + 1);
    const logAbs: string = join(spec(), 'testing', 'logs', skill, id + '.md');
    const handoffPath: string = seedDispatchRecord({
      id,
      phase,
      skill,
      openedAt: enteredAt + round * 1000 + index,
      completedAt: enteredAt + round * 1000 + 500 + index,
      inputs: {
        manifest_path: manifestRel,
        output_path: '/' + normalizeRepoRelative(controlRoot(networkId)) + '/'
      },
      outputs: { log_path: relSpec(logAbs) },
      unitIds: batch
    });
    mkdirSync(dirname(logAbs), { recursive: true });
    writeFileSync(logAbs, '---\n' + dumpYaml({
      skill, result: 'DONE', coverage: 'complete',
      units: batch.map((unit_id: string) => ({ unit_id, result: 'done', outputs: [], findings: [] }))
    }) + '---\n# batch log\n', 'utf8');
    evaluateAttempt(handoffPath, relSpec(logAbs));
    return handoffPath;
  });
}

// One routed per-unit handoff record per unit (the design lane's shape):
// inputs.manifest_path binds the phase manifest exactly like the batch lane.
function seedUnitRecords(
  networkId: string,
  phase: string,
  skill: string,
  manifestRel: string,
  unitIds: string[],
  enteredAt: number
): string[] {
  return unitIds.map((unitId: string, index: number): string => {
    const id = phase + '-' + unitId;
    const logAbs: string = join(spec(), 'testing', 'logs', skill, id + '.md');
    const handoffPath: string = seedDispatchRecord({
      id,
      phase,
      skill,
      openedAt: enteredAt + index,
      completedAt: enteredAt + 500 + index,
      inputs: {
        manifest_path: manifestRel,
        output_path: '/' + normalizeRepoRelative(controlRoot(networkId)) + '/'
      },
      outputs: { log_path: relSpec(logAbs) },
      unitIds: [unitId]
    });
    mkdirSync(dirname(logAbs), { recursive: true });
    writeFileSync(logAbs, '---\n' + dumpYaml({
      skill, result: 'DONE', coverage: 'complete',
      units: [{ unit_id: unitId, result: 'done', outputs: [], findings: [] }]
    }) + '---\n# unit log\n', 'utf8');
    evaluateAttempt(handoffPath, relSpec(logAbs));
    return handoffPath;
  });
}

// Gate record: latest-opened admitted record for the phase, completed, no
// failure, plus a repairs.json under outputs.report_dir bound to the handoff
// id. Flip repairs content via the returned path.
function seedGateRecord(
  networkId: string,
  phase: string,
  skill: string,
  enteredAt: number,
  repairs: object[]
): { gateHandoffRel: string; repairsPath: string } {
  const reportDirAbs = join(controlRoot(networkId), phase + '-verify', '_variant-review');
  const gateId = phase + '-gate-r1';
  const gateHandoffRel = seedDispatchRecord({
    id: gateId,
    phase,
    skill,
    openedAt: enteredAt + 1000,
    completedAt: enteredAt + 2000,
    inputs: {},
    outputs: {
      log_path: '.spec/testing/logs/' + skill + '/' + gateId + '.md',
      report_dir: relSpec(reportDirAbs)
    },
    unitIds: []
  });
  const repairsPath = join(reportDirAbs, 'repairs.json');
  writeJson(repairsPath, {
    blueprint: BLUEPRINT,
    gate_handoff_id: gateId,
    output_dir: '',
    repairs
  });
  return { gateHandoffRel, repairsPath };
}

function writeNetwork(networkId: string, siteCount: number): string[] {
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({ network_id: networkId }));
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: Array.from({ length: siteCount }, (_, i) => ({
      site_id: 'site-' + (i + 1),
      site_type: 'info_or_blog',
      current_state: 'building',
      artifact_root: 'seo/satellite-network/' + networkId + '/site-' + (i + 1),
      domain: null,
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
  return Array.from({ length: siteCount }, (_, i) => 'site-' + (i + 1));
}

function expectAdvance(result: CliResult, from: string, to: string): void {
  expect(result.code).toBe(0);
  expect(result.stdout).toContain('advance-phase: ' + from + ' -> ' + to);
  const tuple = currentPhaseTuple();
  expect(tuple.phase).toBe(to);
}

function expectCompletionAdvance(expected: string): void {
  const result = advancePhase();
  expect(result.status).toBe('advanced');
  if (result.status !== 'advanced') return;
  expect(result.to).toBe(expected);
  expect(currentPhaseTuple().phase).toBe(expected);
}

function runCloseOrder(networkId: string, siteCount: number): void {
  const entry = enterBlueprint(networkId);
  expect(entry.code).toBe(0);
  expect(entry.stdout).toContain('entered ' + BLUEPRINT + ' at foundation-init (index 0');

  for (let i = 0; i < 4; i += 1) {
    const result = advancePhase();
    expect(result.status).toBe('advanced');
  }
  expect(currentPhaseTuple().phase).toBe('content-writing');

  const sites = writeNetwork(networkId, siteCount);
  const units = sites.map((siteId, i) => ({ unitId: siteId, relPath: siteId + '/page-1.md' }));

  const writing = writeManifest(networkId, 'content-manifest', units, units.length - 1);
  let enteredAt = currentPhaseTuple().enteredAt;
  seedBatchRecords(networkId, 'content-writing', 'write-satellite-batch', writing.manifestRel, units.map((u) => u.unitId), enteredAt);

  const refused = runCli(ADVANCE_PHASE, ['--from', 'content-writing', '--manifest', writing.manifestRel]);
  expect(refused.code).toBe(1);
  expect(refused.stderr).toContain('missing unit outputs: ' + units[units.length - 1].unitId);

  // Taken Q1-1a: a new attempt proves the last unit after its page is written.
  const lastUnit = join(dirname(writing.manifestAbs), units[units.length - 1].relPath);
  mkdirSync(dirname(lastUnit), { recursive: true });
  writeFileSync(lastUnit, 'stub unit output\n', 'utf8');
  seedBatchRecords(networkId, 'content-writing', 'write-satellite-batch', writing.manifestRel,
    [units[units.length - 1].unitId], enteredAt, 2);
  const closed = runCli(ADVANCE_PHASE, ['--from', 'content-writing', '--manifest', writing.manifestRel]);
  expectAdvance(closed, 'content-writing', 'content-finalize');

  expectCompletionAdvance('content-review');
  expectCompletionAdvance('content-verify');

  enteredAt = currentPhaseTuple().enteredAt;
  const verifyGate = seedGateRecord(networkId, 'content-verify', 'write-satellite-content', enteredAt, [
    { unit_id: 'site-1', path: 'site-1/page-1.md', kind: 'paragraphs', items: ['p1'] }
  ]);
  const gateRefused = runCli(ADVANCE_PHASE, ['--from', 'content-verify', '--gate-handoff', verifyGate.gateHandoffRel]);
  expect(gateRefused.code).toBe(1);
  expect(gateRefused.stderr).toContain('did not accept');

  writeJson(verifyGate.repairsPath, {
    blueprint: BLUEPRINT,
    gate_handoff_id: 'content-verify-gate-r1',
    output_dir: '',
    repairs: []
  });
  const gateClosed = runCli(ADVANCE_PHASE, ['--from', 'content-verify', '--gate-handoff', verifyGate.gateHandoffRel]);
  expectAdvance(gateClosed, 'content-verify', 'network-photo-gate');

  expectCompletionAdvance('network-homepage-design');

  // network-homepage-design: one routed handoff per site; the parallelizable
  // phase closes on --manifest exactly like the batch lanes.
  const designUnits = sites.map((siteId) => ({ unitId: siteId, relPath: siteId + '/homepage-design.json' }));
  const design = writeManifest(networkId, 'design-manifest', designUnits, designUnits.length);
  enteredAt = currentPhaseTuple().enteredAt;
  seedUnitRecords(networkId, 'network-homepage-design', 'design-satellite-homepage', design.manifestRel, designUnits.map((u) => u.unitId), enteredAt);
  const designClosed = runCli(ADVANCE_PHASE, ['--from', 'network-homepage-design', '--manifest', design.manifestRel]);
  expectAdvance(designClosed, 'network-homepage-design', 'network-build');

  expectCompletionAdvance('review-prep');
  expectCompletionAdvance('network-rendered-review');

  const reviewUnits = sites.map((siteId) => ({ unitId: siteId, relPath: siteId + '/site-review.json' }));
  const review = writeManifest(networkId, 'review-manifest', reviewUnits, reviewUnits.length);
  for (const unit of reviewUnits) {
    writeJson(join(dirname(review.manifestAbs), unit.relPath), {
      _schema_version: '1.0.0', site_id: unit.unitId,
      build_record_hash: '0'.repeat(64), dist_tree_hash: '0'.repeat(64),
      capture_manifest_hash: '0'.repeat(64), review_session_id: 'v2-close-order',
      p1: [], p2: [], result: 'pass', findings: []
    });
  }
  enteredAt = currentPhaseTuple().enteredAt;
  seedBatchRecords(networkId, 'network-rendered-review', 'test-rendered-satellite-batch', review.manifestRel, reviewUnits.map((u) => u.unitId), enteredAt);

  const reviewClosed = runCli(ADVANCE_PHASE, ['--from', 'network-rendered-review', '--manifest', review.manifestRel]);
  expectAdvance(reviewClosed, 'network-rendered-review', 'network-review-verify');

  enteredAt = currentPhaseTuple().enteredAt;
  const reviewGate = seedGateRecord(networkId, 'network-review-verify', 'test-audit-satellite-network', enteredAt, []);
  const reviewGateClosed = runCli(ADVANCE_PHASE, ['--from', 'network-review-verify', '--gate-handoff', reviewGate.gateHandoffRel]);
  expectAdvance(reviewGateClosed, 'network-review-verify', 'network-human-gate');
}

beforeAll(() => {
  specRoot = mkdtempSync(join(tmpdir(), 'v2-close-order-spec-'));
  restoreSpecRoot = setTestSpecRoot(specRoot);
  originalCwd = process.cwd();
  process.chdir(REPO);
  writeActiveWorkspaceState(join(spec(), 'orchestrator', 'state.md'), 'seo');
  mkdirSync(wsOrchestratorDir(), { recursive: true });
  mkdirSync(handoffDir(), { recursive: true });
  writeFileSync(join(spec(), 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n', 'utf8');
});

afterAll(() => {
  process.chdir(originalCwd);
  restoreSpecRoot?.();
  rmSync(specRoot, { recursive: true, force: true });
});

// copy-judgment-bound: the halted bound/residual run leaves no repairs.json
// so checkGateRule refuses; the accepted rerun's envelope carries
// operator_dispositions with repairs: [] and closes; a floor repair still
// routed on the accepted page refuses close. advance-phase reads the seeded
// envelope exactly as verify-network writes it.
describe('content-verify operator dispositions', () => {
  function enterContentVerify(networkId: string): number {
    const entry = enterBlueprint(networkId);
    expect(entry.code).toBe(0);
    for (let i = 0; i < 4; i += 1) {
      const result = advancePhase();
      expect(result.status).toBe('advanced');
    }
    expect(currentPhaseTuple().phase).toBe('content-writing');
    const sites = writeNetwork(networkId, 1);
    const units = sites.map((siteId) => ({ unitId: siteId, relPath: siteId + '/page-1.md' }));
    const writing = writeManifest(networkId, 'content-manifest', units, units.length);
    const writingEnteredAt = currentPhaseTuple().enteredAt;
    seedBatchRecords(networkId, 'content-writing', 'write-satellite-batch', writing.manifestRel, units.map((u) => u.unitId), writingEnteredAt);
    const closed = runCli(ADVANCE_PHASE, ['--from', 'content-writing', '--manifest', writing.manifestRel]);
    expectAdvance(closed, 'content-writing', 'content-finalize');
    expectCompletionAdvance('content-review');
    expectCompletionAdvance('content-verify');
    return currentPhaseTuple().enteredAt;
  }

  test('the halted bound run refuses close, the accepted rerun closes', { timeout: 30_000 }, () => {
    resetState();
    const networkId = 'v2disp-a-2026-q2';
    const enteredAt = enterContentVerify(networkId);
    const gate = seedGateRecord(networkId, 'content-verify', 'write-satellite-content', enteredAt, []);
    // The halted bound run wrote no repairs.json in the gate run dir.
    rmSync(gate.repairsPath);
    const refused = runCli(ADVANCE_PHASE, ['--from', 'content-verify', '--gate-handoff', gate.gateHandoffRel]);
    expect(refused.code).toBe(1);
    expect(refused.stderr).toContain('no repairs.json bound');

    // The accepted rerun's envelope: every residual dispositioned, no repairs.
    writeJson(gate.repairsPath, {
      blueprint: BLUEPRINT,
      gate_handoff_id: 'content-verify-gate-r1',
      output_dir: '',
      repairs: [],
      operator_dispositions: [
        { unit_id: 'f0', kind: 'cross_site_copy_review', path: '00-network/copy-judgment-state.json', items: ['cross_site_copy_review: residual'], producer: 'operator', judgment: 'accepted wording' }
      ]
    });
    const closed = runCli(ADVANCE_PHASE, ['--from', 'content-verify', '--gate-handoff', gate.gateHandoffRel]);
    expectAdvance(closed, 'content-verify', 'network-photo-gate');
  });

  test('a floor item still routed on an accepted page refuses close', { timeout: 30_000 }, () => {
    resetState();
    const networkId = 'v2disp-b-2026-q2';
    const enteredAt = enterContentVerify(networkId);
    const gate = seedGateRecord(networkId, 'content-verify', 'write-satellite-content', enteredAt, []);
    writeJson(gate.repairsPath, {
      blueprint: BLUEPRINT,
      gate_handoff_id: 'content-verify-gate-r1',
      output_dir: '',
      repairs: [
        { unit_id: 'site-1/page-01', path: 'site-1/04-content/pages/page-01.md', kind: 'paragraphs', items: ['cross_site_sentence_repeat: "shared" also on site-2'] }
      ],
      operator_dispositions: [
        { unit_id: 'f0', kind: 'cross_site_copy_review', path: '00-network/copy-judgment-state.json', items: ['cross_site_copy_review: residual'], producer: 'operator', judgment: 'accepted wording' }
      ]
    });
    const refused = runCli(ADVANCE_PHASE, ['--from', 'content-verify', '--gate-handoff', gate.gateHandoffRel]);
    expect(refused.code).toBe(1);
    expect(refused.stderr).toContain('did not accept');
  });
});

describe('v2 close order at 10 sites (one batch)', () => {
  test('manifest, completion and gate closes land on network-human-gate', { timeout: 60_000 }, () => {
    resetState();
    runCloseOrder('v2close-a-2026-q2', 10);
  });
});

describe('v2 close order at 11 sites (two batches)', () => {
  test('the same order holds with two batch records per manifest', { timeout: 60_000 }, () => {
    resetState();
    runCloseOrder('v2close-b-2026-q2', 11);
  });
});
