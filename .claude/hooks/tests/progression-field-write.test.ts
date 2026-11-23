import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';

/**
 * progression-field-write Test (top-level-phase-write leaf, criteria 1-5)
 *
 * Every progression writer must move only the top-level `phase` /
 * `current_phase_index` tuple and every `upsertProgressionField` write must
 * drop exactly the lines of the replaced field's old value: nested mappings,
 * name-prefix decoys (`entry_phase:`), comments, blank lines, quoted keys,
 * hyphenated keys and every line after the old value survive byte-identical.
 * Surfaces driven in-process on the phase-advance-decisions harness:
 * checkpoint Approve (resolveCheckpointGate), the advance-phase.ts close
 * (decide), the rewind (rewindChecked), reconcile (reconcileChecked) and
 * blueprint entry (enterBlueprintChecked), all inside
 * withLeaseLock(withProgression(...)).
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'progression-field-write-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
const { withProgression, enterBlueprintChecked } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { withLeaseLock } = require('../infrastructure/session-lease') as typeof import('../infrastructure/session-lease');
const { readHookState, resetState, mutateHookStateStrict, collectDeniedDispatches } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { resolveCheckpointGate } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { reconcileChecked, rewindChecked } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { getCheckpointGate, invalidateCache: invalidateHookStateCache } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { parseWorkspaceStateSnapshot } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { resetWorkspaceCache } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { splitFrontmatter } = require('../infrastructure/frontmatter-utils') as typeof import('../infrastructure/frontmatter-utils');
const { decide } = require('../../workflow/scripts/advance-phase') as typeof import('../../workflow/scripts/advance-phase');

// ============================================================================
// Fixture seeding (blueprints + skills under TEMP_ROOT)
// ============================================================================

const BP_DIR = path.join(TEMP_ROOT, '.claude/workspaces/global/blueprints');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');

function skillMd(name: string): void {
  const dir = path.join(TEMP_ROOT, '.claude/skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: progression-field fixture skill',
    'argument-kind: handoff',
    'output-type: log',
    '---',
    '# ' + name,
    ''
  ].join('\n'));
}

function writeBlueprint(file: string, frontmatter: string): void {
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(path.join(BP_DIR, file), '---\n' + frontmatter + '---\n# body\n');
}

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  process.chdir(TEMP_ROOT);
  setRepoRootOverride(TEMP_ROOT);

  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', 'global');
  fs.mkdirSync(BP_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );

  skillMd('test-pa-worker');

  // Three manual checkpoint phases in a row so two consecutive Approves each
  // land on a freshly armed gate, the #773 shape.
  writeBlueprint('test-pf-manual.md', [
    'blueprint: test-pf-manual',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: m1',
    '    skill: manual',
    '    checkpoint: true',
    '  - name: m2',
    '    skill: manual',
    '    checkpoint: true',
    '  - name: m3',
    '    skill: manual',
    '    checkpoint: true',
    '  - name: w1',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-pf-plain.md', [
    'blueprint: test-pf-plain',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: w1',
    '    skill: test-pa-worker',
    '  - name: w2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-pf-bind.md', [
    'blueprint: test-pf-bind',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'bindings: [network_id]',
    'phases:',
    '  - name: b1',
    '    skill: test-pa-worker',
    '  - name: b2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
});

afterAll(() => {
  process.chdir(previousCwd);
  resetRepoRootCache();
  resetWorkspaceCache();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

// ============================================================================
// State helpers (root control plane)
// ============================================================================

function orchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator');
}

function statePath(): string {
  return path.join(orchestratorDir(), 'state.md');
}

function resetAll(): void {
  setRepoRootOverride(TEMP_ROOT);
  fs.rmSync(path.join(TEST_SPEC_ROOT), { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
  resetWorkspaceCache();
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "tamdoma-framework/1.0.0"',
    'mode: direct',
    'started: null',
    '---',
    '# Project Configuration',
    ''
  ].join('\n'));
  resetState();
}

function writeState(fm: string): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), '---\n' + fm + '\n---\n# state\n');
}

function blueprintState(blueprintName: string, phase: string, index: number, extra = ''): void {
  writeState(
    'mode: blueprint\n' +
    'blueprint: ' + blueprintName + '\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + Date.now() + '\n' +
    (extra ? extra + '\n' : '')
  );
}

function readState(): any {
  return parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());
}

function frontmatterLines(): string[] {
  const split = splitFrontmatter(fs.readFileSync(statePath(), 'utf8'));
  if (split === null) throw new Error('state.md frontmatter missing');
  return split.frontmatter.split('\n');
}

function setHookField(mutate: (state: any) => void): void {
  const p = path.join(orchestratorDir(), '.hook-state.json');
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, '{}');
  }
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutate(raw);
  fs.writeFileSync(p, JSON.stringify(raw));
}

function hookState(): any {
  return readHookState(true);
}

// ============================================================================
// Dispatch seeding
// ============================================================================

let handoffSeq = 0;

/** One completed blueprint dispatch record for `phase`, files + state only. */
function seedRecord(phase: string, blueprintName: string): void {
  const n = ++handoffSeq;
  const rel = 'orchestrator/handoffs/h-' + n + '-' + phase + '.json';
  const abs = path.join(TEST_SPEC_ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const handoff = {
    $schema: 'handoff-v1',
    id: 'h-' + n,
    mode: 'blueprint',
    skill: 'test-pa-worker',
    blueprint: blueprintName,
    phase,
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/test-pa-worker/' + phase + '-' + n + '.md' }
  };
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
  const key = '.spec/' + rel;
  const opened = (readState().phaseEnteredAt ?? Date.now()) + 1;
  setHookField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: 'session-pf',
      skill: 'test-pa-worker',
      handoff_path: '/' + key,
      log_path: handoff.outputs.log_path,
      window_key: key,
      opened_at: opened,
      completed_at: opened + 1
    };
  });
}

/** Arm the checkpoint gate for the saved phase the way entry does. */
function seedGate(blueprintName: string, phase: string, phaseIndex: number): void {
  const enteredAt = readState().phaseEnteredAt;
  mutateHookStateStrict((state: any) => {
    state.checkpoint_gate = {
      blueprint: blueprintName,
      phase,
      phaseIndex,
      skill: 'manual',
      scope: null,
      status: 'awaiting_user',
      createdAt: 1,
      resolvedAt: null,
      phase_entered_at: enteredAt
    };
  });
}

// ============================================================================
// In-process seams
// ============================================================================

function runDecide(args: { from: string }): any {
  return withLeaseLock(null, () => {
    const collected = collectDeniedDispatches();
    return withProgression((state, snapshot, content) =>
      decide({ from: args.from, manifest: null, gateHandoff: null }, state, snapshot, content, collected));
  });
}

function runReconcile(): any {
  return withLeaseLock(null, () =>
    withProgression((state, snapshot, content) =>
      reconcileChecked(state, snapshot, content)));
}

function runRewind(target: string): any {
  return withLeaseLock(null, () =>
    withProgression((state, snapshot, content) =>
      rewindChecked(state, snapshot, content, target)));
}

function runEnter(input: { blueprint: string; bindings?: Record<string, string> }): any {
  return withLeaseLock(null, () =>
    withProgression((state, snapshot, content) =>
      enterBlueprintChecked(state, snapshot, content, {
        blueprint: input.blueprint,
        bindings: input.bindings ?? {},
        atPhase: null
      })));
}

function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'session-progression-field-write', prompt }),
    env: { ...process.env },
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
  if (reply.status !== 0) throw new Error('prompt hook failed: ' + String(reply.stderr));
}

function stampedGateProof(): { kind: 'stamp'; stampedGate: import('../infrastructure/hook-state').StampedCheckpointGate } {
  invalidateHookStateCache();
  const gate = getCheckpointGate();
  if (gate?.prompt_stamp === undefined) {
    throw new Error('checkpoint gate has no prompt stamp: ' + JSON.stringify(gate));
  }
  return { kind: 'stamp', stampedGate: gate as import('../infrastructure/hook-state').StampedCheckpointGate };
}

function runApprove(): any {
  runPrompt('approve');
  const stampedGate = stampedGateProof().stampedGate;
  return resolveCheckpointGate({ action: 'approve', phase: stampedGate.phase, owner: 'approve-checkpoint', proof: { kind: 'stamp', stampedGate } });
}

// ============================================================================
// Fixture fragments
// ============================================================================

/**
 * The four line-kinds criterion 2 pins after a replaced field. `tag` makes
 * every quoted and hyphenated key unique so the fixture stays valid YAML
 * (js-yaml rejects duplicated mapping keys).
 */
function traps(tag: string): string[] {
  return ['# trap comment', '', '"quoted-' + tag + '": trap', 'hyphen-' + tag + ': trap'];
}

/** Frontmatter ordering the nested consumer map above the top-level tuple. */
function nestedTupleFrontmatter(blueprintName: string, phase: string, index: number, nestedPhase: string, nestedIndex: number, enteredAt: number = Date.now()): string {
  return [
    'mode: blueprint',
    'blueprint: ' + blueprintName,
    'url_indexing_status:',
    '  phase: ' + nestedPhase,
    '  current_phase_index: ' + nestedIndex,
    'phase: ' + phase,
    'entry_phase: m2',
    'current_phase_index: ' + index,
    'phase_entered_at: ' + enteredAt
  ].join('\n');
}

/**
 * Slice of frontmatter lines covering the nested map, for byte comparison:
 * `url_indexing_status:` through the last line before the top-level `phase:`.
 */
function nestedSlice(lines: string[]): string[] {
  const start = lines.indexOf('url_indexing_status:');
  const end = lines.findIndex((l, i) => i > start && l.startsWith('phase: '));
  return lines.slice(start, end);
}

/** One of the four old-value shapes criterion 3 names, rendered under `key`. */
function oldValueBlock(key: string, shape: 'sequence' | 'flow-closed' | 'flow-items' | 'block'): string[] {
  // The sequence shape carries a bare `-` item besides the named one: a
  // writer that keeps a bare item line survives neither shape.
  if (shape === 'sequence') return [key + ':', '- item-one', '-'];
  if (shape === 'flow-closed') return [key + ': [', '"first",', ']'];
  if (shape === 'flow-items') return [key + ': [', '"x",', '"y"', ']'];
  return [key + ':', '  inner_one: "v1"', '', '  # interior comment', '  inner_two: "v2"'];
}

// ============================================================================
// Criterion 1: only the root tuple moves on approve, decide and rewind
// ============================================================================

test('approve with nested phase keys moves the top-level tuple only and the next approve is accepted', () => {
  resetAll();
  writeState(nestedTupleFrontmatter('test-pf-manual', 'm1', 0, 'frozen', 7, 1700000000000));
  seedGate('test-pf-manual', 'm1', 0);
  const nestedBefore = nestedSlice(frontmatterLines());
  const entryBefore = frontmatterLines().find((l) => l.startsWith('entry_phase:'));

  const first = runApprove();
  expect(first.status, 'first approve resolves').toBe('resolved');
  expect(first.advancement?.to).toBe('m2');
  expect(readState().phase).toBe('m2');
  expect(readState().currentPhaseIndex).toBe(1);
  // Normal transition effects: skill cleared, fresh entry time, next gate armed.
  expect(frontmatterLines().find((l) => l.startsWith('active_skill:'))).toBe('active_skill:');
  const enteredAfter = frontmatterLines().find((l) => l.startsWith('phase_entered_at:'));
  expect(Number(enteredAfter!.split(': ')[1]), 'fresh entry timestamp written').toBeGreaterThan(1700000000000);
  expect(getCheckpointGate()?.phase).toBe('m2');
  expect(nestedSlice(frontmatterLines()), 'nested lines byte-identical').toEqual(nestedBefore);
  expect(frontmatterLines().find((l) => l.startsWith('entry_phase:')), 'entry_phase decoy untouched').toBe(entryBefore);

  const second = runApprove();
  expect(second.status, 'second approve is accepted').toBe('resolved');
  expect(second.advancement?.to).toBe('m3');
  expect(readState().phase).toBe('m3');
  expect(readState().currentPhaseIndex).toBe(2);
  expect(nestedSlice(frontmatterLines()), 'nested lines still byte-identical').toEqual(nestedBefore);
});

test('decide advance and rewind move only the root tuple past a nested phase map', () => {
  resetAll();
  writeState(nestedTupleFrontmatter('test-pf-plain', 'w1', 0, 'frozen', 7));
  seedRecord('w1', 'test-pf-plain');
  const nestedBefore = nestedSlice(frontmatterLines());

  const close = runDecide({ from: 'w1' });
  expect(close.status, 'close advances').toBe('advanced');
  expect(readState().phase).toBe('w2');
  expect(readState().currentPhaseIndex).toBe(1);
  expect(nestedSlice(frontmatterLines()), 'nested lines byte-identical after decide').toEqual(nestedBefore);

  // Re-seed the nested map on the advanced tuple, then rewind.
  const lines = frontmatterLines();
  writeState(lines.join('\n'));
  const rewound = runRewind('w1');
  expect(rewound.status, 'rewind lands').toBe('rewound');
  expect(readState().phase).toBe('w1');
  expect(readState().currentPhaseIndex).toBe(0);
  expect(nestedSlice(frontmatterLines()), 'nested lines byte-identical after rewind').toEqual(nestedBefore);
});

// ============================================================================
// Criterion 2: comment, blank, quoted key and hyphenated key survive every
// replaced field's write, across every writer
// ============================================================================

/**
 * Byte-identity check: the four trap lines that followed `key`'s old line
 * must immediately follow its rewritten line, in order. Positional, so
 * identical trap lines under different fields cannot mask a drop.
 */
function expectTrapsAfterKey(lines: string[], key: string, tag: string): void {
  const idx = lines.findIndex((l) => l.startsWith(key + ':'));
  expect(idx, key + ' written').toBeGreaterThanOrEqual(0);
  expect(lines.slice(idx + 1, idx + 5), 'traps after ' + key).toEqual(traps(tag));
}

test('traps after phase, current_phase_index, active_skill and phase_entered_at survive advance and rewind', () => {
  resetAll();
  const fields = ['phase', 'current_phase_index', 'active_skill', 'phase_entered_at'];
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-plain',
    'phase: w1',
    ...traps('phase'),
    'current_phase_index: 0',
    ...traps('current_phase_index'),
    'active_skill: test-pa-worker',
    ...traps('active_skill'),
    'phase_entered_at: ' + Date.now(),
    ...traps('phase_entered_at'),
    'blocked: false'
  ].join('\n'));
  seedRecord('w1', 'test-pf-plain');

  const close = runDecide({ from: 'w1' });
  expect(close.status).toBe('advanced');
  const afterAdvance = frontmatterLines();
  for (const field of fields) {
    expectTrapsAfterKey(afterAdvance, field, field);
  }

  writeState(afterAdvance.join('\n'));
  const rewound = runRewind('w1');
  expect(rewound.status).toBe('rewound');
  const afterRewind = frontmatterLines();
  for (const field of fields) {
    expectTrapsAfterKey(afterRewind, field, field);
  }
});

test('traps after current_phase_index and phase_entered_at survive reconcile', () => {
  resetAll();
  // Stale index realigns; a non-numeric phase_entered_at is unreadable as a
  // timestamp, so the reconcile is a fresh entry that replaces it too.
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-manual',
    'phase: m1',
    'current_phase_index: 2',
    ...traps('current_phase_index'),
    'phase_entered_at: soon',
    ...traps('phase_entered_at'),
    'blocked: false'
  ].join('\n'));
  const result = runReconcile();
  expect(result.status, 'reconcile realigns the stale index').toBe('realigned');
  expect(readState().currentPhaseIndex).toBe(0);
  const after = frontmatterLines();
  expectTrapsAfterKey(after, 'current_phase_index', 'current_phase_index');
  expectTrapsAfterKey(after, 'phase_entered_at', 'phase_entered_at');
});

test('reconcile preserves comments and blank lines after the final field', () => {
  resetAll();
  const trailing: string[] = ['# workspace recovery note', ''];
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-manual',
    'phase: m1',
    'phase_entered_at: 1700000000000',
    'current_phase_index: 2',
    ...trailing
  ].join('\n'));

  expect(runReconcile().status).toBe('realigned');
  expect(readState().currentPhaseIndex).toBe(0);
  expect(frontmatterLines().slice(-trailing.length)).toEqual(trailing);
});

test('reconcile preserves a following root key that starts with a hyphen', () => {
  resetAll();
  const following: string[] = ['-workflow-note: retained', 'custom_field: also-retained'];
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-manual',
    'phase: m1',
    'phase_entered_at: 1700000000000',
    'current_phase_index: 2',
    ...following
  ].join('\n'));

  expect(runReconcile().status).toBe('realigned');
  expect(readState().currentPhaseIndex).toBe(0);
  expect(frontmatterLines().slice(-following.length)).toEqual(following);
});

test('traps after every entry-managed field survive blueprint entry', () => {
  resetAll();
  const managed: Array<[string, string]> = [
    ['_schema_version', '"1.0.0"'],
    ['_created_with', '"tamdoma-framework/1.0.0"'],
    ['mode', 'blueprint'],
    ['blueprint', 'test-pf-bind'],
    ['workflow_state', 'ready'],
    ['resume_state_path', 'null'],
    ['phase', 'b1'],
    ['current_phase_index', '0'],
    ['phase_entered_at', '1700000000000'],
    ['blueprint_bindings', '{}'],
    ['active_agent', 'null'],
    ['active_skill', 'null'],
    ['blocked', 'false'],
    ['last_updated', '"2026-01-01T00:00:00.000Z"'],
    ['selected_extension_ids', '[]'],
    ['extension_selection_log', '[]'],
    ['selected_artifact_path', 'null'],
    ['selected_artifact_hash', 'null'],
    ['selection_log', '[]']
  ];
  writeState(managed.flatMap(([key, value]) => [key + ': ' + value, ...traps(key)]).join('\n'));

  const entered = runEnter({ blueprint: 'test-pf-bind', bindings: { network_id: 'net-a' } });
  expect(entered.status).toBe('entered');
  const after = frontmatterLines();
  for (const [key] of managed) {
    if (key !== 'blueprint_bindings') {
      expectTrapsAfterKey(after, key, key);
    }
  }
  // blueprint_bindings renders a block value, so its traps sit one line
  // further down than a scalar field's.
  const bindingsIndex = after.findIndex((l) => l.startsWith('  network_id:'));
  expect(bindingsIndex, 'rendered bindings data line present').toBeGreaterThan(-1);
  expect(after.slice(bindingsIndex + 1, bindingsIndex + 5)).toEqual(traps('blueprint_bindings'));
});

// ============================================================================
// Criterion 3: every line of the old value is removed, nothing else is;
//              the result parses with the repo's YAML parser
// ============================================================================

test('entry removes every line of the old value for each written shape', () => {
  resetAll();
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-bind',
    'phase: b1',
    'current_phase_index: 0',
    'phase_entered_at: 1700000000000',
    ...oldValueBlock('selected_extension_ids', 'sequence'),
    ...oldValueBlock('extension_selection_log', 'flow-closed'),
    ...oldValueBlock('selection_log', 'flow-items'),
    ...oldValueBlock('blueprint_bindings', 'block'),
    'custom_field: keep-me'
  ].join('\n'));

  const entered = runEnter({ blueprint: 'test-pf-bind', bindings: { network_id: 'net-a' } });
  expect(entered.status).toBe('entered');
  const lines = frontmatterLines();
  for (const stale of ['- item-one', '-', '"first",', '"x",', '"y"', ']', 'inner_one: "v1"', 'inner_two: "v2"', '  # interior comment']) {
    expect(lines.some((l) => l.trim() === stale || l === stale), `old value line ${stale} removed`).toBe(false);
  }
  // The block's interior blank line is an old-value line too: no empty line
  // may survive anywhere in the rewritten frontmatter (comments are checked
  // literally above; a blank is indistinguishable so absence is asserted).
  expect(lines, 'interior blank line removed').not.toContain('');
  const parsed = loadYaml(lines.join('\n')) as Record<string, unknown>;
  expect(parsed.custom_field, 'other keys held').toBe('keep-me');
  expect(parsed.selected_extension_ids).toEqual([]);
  expect((parsed.blueprint_bindings as Record<string, unknown>).network_id).toBe('net-a');
  expect(parsed.phase).toBe('b1');
});

test('advance, rewind and reconcile remove every line of the old value on their written fields', () => {
  resetAll();
  // active_skill and phase_entered_at are the upsert-written fields whose
  // old values may carry multiple lines on advance; the tuple fields must be
  // scalars for the snapshot to read them.
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-plain',
    'phase: w1',
    'current_phase_index: 0',
    ...oldValueBlock('active_skill', 'block'),
    'phase_entered_at: ' + Date.now(),
    'blocked: false'
  ].join('\n'));
  seedRecord('w1', 'test-pf-plain');
  const close = runDecide({ from: 'w1' });
  expect(close.status).toBe('advanced');
  let lines = frontmatterLines();
  for (const stale of ['inner_one: "v1"', 'inner_two: "v2"', '  # interior comment']) {
    expect(lines.some((l) => l === stale || l.trim() === stale.trim()), `advance removed old-value line ${stale}`).toBe(false);
  }
  expect(lines, 'interior blank removed').not.toContain('');
  expect(() => loadYaml(lines.join('\n'))).not.toThrow();
  expect(readState().phase).toBe('w2');

  // Rewind with a sequence and a closed-flow old value under active_skill.
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-plain',
    'phase: w2',
    'current_phase_index: 1',
    ...oldValueBlock('active_skill', 'sequence'),
    ...oldValueBlock('phase_entered_at', 'flow-closed'),
    'blocked: false'
  ].join('\n'));
  const rewound = runRewind('w1');
  expect(rewound.status).toBe('rewound');
  lines = frontmatterLines();
  for (const stale of ['- item-one', '-', '"first",']) {
    expect(lines.some((l) => l === stale || l.trim() === stale.trim()), `rewind removed old-value line ${stale}`).toBe(false);
  }
  expect(lines, 'no stray blank').not.toContain('');
  expect(() => loadYaml(lines.join('\n'))).not.toThrow();
  expect(readState().phase).toBe('w1');

  // Reconcile with a column-0 flow old value under current_phase_index and a
  // block old value under phase_entered_at: neither reads as a number, so
  // the reconcile is a fresh entry that rewrites both through upsert.
  resetAll();
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-manual',
    'phase: m1',
    ...oldValueBlock('current_phase_index', 'flow-items'),
    ...oldValueBlock('phase_entered_at', 'block'),
    'blocked: false'
  ].join('\n'));
  const result = runReconcile();
  expect(result.status).toBe('realigned');
  lines = frontmatterLines();
  for (const stale of ['"x",', '"y"', ']', 'inner_one: "v1"', 'inner_two: "v2"', '  # interior comment']) {
    expect(lines.some((l) => l === stale || l.trim() === stale.trim()), `reconcile removed old-value line ${stale}`).toBe(false);
  }
  expect(lines, 'interior blank removed').not.toContain('');
  const parsed = loadYaml(lines.join('\n')) as Record<string, unknown>;
  expect(parsed.current_phase_index).toBe(0);
  expect(parsed.phase).toBe('m1');
});

// ============================================================================
// Criterion 4: renderBlueprintBindings output replaces cleanly on re-entry
// ============================================================================

test('re-entry replaces the indented blueprint_bindings block cleanly', () => {
  resetAll();
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-bind',
    'phase: b1',
    'current_phase_index: 0',
    'phase_entered_at: 1700000000000'
  ].join('\n'));
  const first = runEnter({ blueprint: 'test-pf-bind', bindings: { network_id: 'net-a' } });
  expect(first.status).toBe('entered');
  const rendered = frontmatterLines();
  const bindingsStart = rendered.indexOf('blueprint_bindings:');
  expect(bindingsStart).toBeGreaterThanOrEqual(0);
  expect(rendered.some((l) => l === '  network_id: "net-a"'), 'indented binding line rendered').toBe(true);

  const second = runEnter({ blueprint: 'test-pf-bind', bindings: { network_id: 'net-b' } });
  expect(second.status).toBe('entered');
  const lines = frontmatterLines();
  expect(lines.filter((l) => l.startsWith('blueprint_bindings:')), 'one bindings block').toHaveLength(1);
  expect(lines.some((l) => l.includes('net-a')), 'old binding gone').toBe(false);
  const parsed = loadYaml(lines.join('\n')) as Record<string, unknown>;
  expect((parsed.blueprint_bindings as Record<string, unknown>).network_id).toBe('net-b');
});

// ============================================================================
// Criterion 5: reconcile realigns the corrupted tuple's index and leaves the
//              overwritten nested value to the operator
// ============================================================================

test('reconcile realigns the index by saved phase name and leaves the corrupted nested value as-is', () => {
  resetAll();
  writeState([
    'mode: blueprint',
    'blueprint: test-pf-manual',
    'url_indexing_status:',
    '  phase: m3',
    '  current_phase_index: 1',
    'phase: m1',
    'current_phase_index: 2',
    'phase_entered_at: ' + Date.now()
  ].join('\n'));
  const nestedBefore = nestedSlice(frontmatterLines());

  const result = runReconcile();
  expect(result.status, 'reconcile realigns').toBe('realigned');
  expect(readState().currentPhaseIndex).toBe(0);
  expect(readState().phase).toBe('m1');
  expect(nestedSlice(frontmatterLines()), 'corrupted nested block left for the operator').toEqual(nestedBefore);
  const lines = frontmatterLines();
  expect(lines.filter((l) => l === 'phase: m1'), 'one top-level phase').toHaveLength(1);
});
