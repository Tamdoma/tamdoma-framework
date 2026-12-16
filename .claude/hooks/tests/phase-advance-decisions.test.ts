import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import type { ParsedHandoff } from '../types';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml, dump as dumpYaml } from 'js-yaml';

/**
 * phase-advance-decisions Test
 *
 * In-process coverage of advance-phase.ts's decide() and
 * enter-blueprint.ts's enterBlueprintChecked(): every refused / advanced /
 * cohort-waiting / already-left outcome the spawned replay file used to
 * prove per case is asserted here against the exported decision functions
 * inside withLeaseLock(withProgression(...)). Real spawned runs for the
 * process boundary itself (usage exit 2, step-commit stdout, lease-lock
 * races, checkpoint approval, the reconcile main, and the posttool->stop
 * progression pair) stay in phase-advance-replays.test.ts.
 *
 * Dispatch records, unit outcomes, triage problems and acceptances are
 * seeded as files/state directly: the decisive read is the close logic,
 * not the hook plumbing that wrote the records.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'phase-advance-decisions-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
const { getCheckpointGate, invalidateCache: invalidateHookStateCache } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');

const { withProgression, enterBlueprintChecked } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { withLeaseLock } = require('../infrastructure/session-lease') as typeof import('../infrastructure/session-lease');
const { readHookState, invalidateCache, resetState, mutateHookStateStrict, collectDeniedDispatches } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { parseWorkspaceStateSnapshot, parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { readBlueprint } = require('../infrastructure/blueprint-resolution') as typeof import('../infrastructure/blueprint-resolution');
const { readExtensionRegistry } = require('../infrastructure/extension-registry') as typeof import('../infrastructure/extension-registry');
const { resetWorkspaceCache } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { extractFrontmatter } = require('../infrastructure/frontmatter-utils') as typeof import('../infrastructure/frontmatter-utils');
const { applyAnswerToState, attemptEvidenceClear, candidateClear, checkerProblemId, recordHardBreak } = require('../infrastructure/residue-triage') as typeof import('../infrastructure/residue-triage');
const { openDeclaredOutputAuthority } = require('../pretool/declared-output-window') as typeof import('../pretool/declared-output-window');
const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');
const { decide } = require('../../workflow/scripts/advance-phase') as typeof import('../../workflow/scripts/advance-phase');

// ============================================================================
// Fixture seeding (blueprints + skills under TEMP_ROOT)
// ============================================================================

const BP_DIR = path.join(TEMP_ROOT, '.claude/workspaces/global/blueprints');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const RECORDED_INTENT_PROOF = { kind: 'recorded_intent', recordedAt: '2026-05-11T00:00:00.000Z' } as const;

function skillMd(name: string, frontmatterExtra = ''): void {
  const dir = path.join(TEMP_ROOT, '.claude/skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    'name: ' + name,
    'description: replay fixture skill',
    'argument-kind: handoff',
    'output-type: log',
    frontmatterExtra,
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
  skillMd('test-pa-bound', [
    'inputs:',
    '  required:',
    '    - key: network_id',
    '      type: string',
    ''
  ].join('\n'));

  // a1 sits two slots behind a2 so a stale --from a1 refuses instead of
  // reporting already-left; ax is the immediate predecessor for that case.
  writeBlueprint('test-adv-basic.md', [
    'blueprint: test-adv-basic',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: a1',
    '    skill: test-pa-worker',
    '  - name: ax',
    '    skill: test-pa-worker',
    '  - name: a2',
    '    skill: test-pa-worker',
    '  - name: a3',
    '    skill: test-pa-worker',
    '    checkpoint: true',
    '  - name: a4',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-par.md', [
    'blueprint: test-adv-par',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: units',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '  - name: review',
    '    skill: test-pa-worker',
    '    repairs_with: test-pa-worker',
    '  - name: done',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  // verify-reviews-repairs criterion 3: a gate phase carrying reviews_with
  // beside repairs_with, so close coverage extends over the review records.
  writeBlueprint('test-adv-review.md', [
    'blueprint: test-adv-review',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: units',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '  - name: review',
    '    skill: test-pa-gate',
    '    repairs_with: test-pa-repair',
    '    reviews_with: test-pa-reviewer',
    '  - name: done',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-cohort.md', [
    'blueprint: test-adv-cohort',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: h1',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    parallel-with: h2',
    '  - name: h2',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    parallel-with: h1',
    '  - name: after',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-cohort2.md', [
    'blueprint: test-adv-cohort2',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: c1',
    '    skill: test-pa-worker',
    '    parallel-with: c2',
    '  - name: c2',
    '    skill: test-pa-worker',
    '    parallel-with: c1',
    '  - name: after',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-dual.md', [
    'blueprint: test-adv-dual',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: d1',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    repairs_with: test-pa-worker',
    '  - name: d2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-plain.md', [
    'blueprint: test-adv-plain',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: p1',
    '    skill: test-pa-worker',
    '  - name: p2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-dup.md', [
    'blueprint: test-adv-dup',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: once',
    '    skill: test-pa-worker',
    '  - name: dup',
    '    skill: test-pa-worker',
    '  - name: dup',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-manual.md', [
    'blueprint: test-adv-manual',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: intake',
    '    skill: manual',
    '    checkpoint: true',
    '  - name: work',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-bind.md', [
    'blueprint: test-adv-bind',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'bindings: [network_id]',
    'entry_phases: [b1, b2]',
    'phases:',
    '  - name: b1',
    '    skill: test-pa-bound',
    '  - name: b2',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-offer.md', [
    'blueprint: test-adv-offer',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'bindings: [offer_slug]',
    'project_binding: offer_slug',
    'phases:',
    '  - name: u1',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    ''
  ].join('\n'));

  writeBlueprint('test-adv-offer-ext.md', [
    'blueprint: test-adv-offer-ext',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'bindings: [offer_slug]',
    'project_binding: offer_slug',
    'extension_points:',
    '  - after_phase: u1',
    '    extension_ids: [fixture-extension-proof]',
    'phases:',
    '  - name: u1',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    ''
  ].join('\n'));

  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'extensions', 'fixture-extension-proof'),
    path.join(TEMP_ROOT, '.claude', 'extensions', 'fixture-extension-proof'),
    { recursive: true }
  );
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

function hookState(): any {
  return readHookState(true);
}

function dispatches(): Record<string, any> {
  return hookState().skill_dispatches ?? {};
}

function setHookField(mutate: (state: any) => void, dir = orchestratorDir()): void {
  const p = path.join(dir, '.hook-state.json');
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, '{}');
  }
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutate(raw);
  fs.writeFileSync(p, JSON.stringify(raw));
}

function setStateField(key: string, value: string): void {
  const content = fs.readFileSync(statePath(), 'utf8');
  const re = new RegExp('^' + key + ':.*$', 'm');
  const next = re.test(content)
    ? content.replace(re, key + ': ' + value)
    : content.replace(/^---\n/, '---\n' + key + ': ' + value + '\n');
  fs.writeFileSync(statePath(), next);
}

// ============================================================================
// Handoff / record / outcome seeding
// ============================================================================

let handoffSeq = 0;

interface HandoffOpts {
  manifestPath?: string;
  deliverableDir?: string;
  units?: string[];
  reportDir?: string;
  dir?: string;
  omitBlueprint?: boolean;
  rawBlueprint?: unknown;
}

function phaseHandoff(skill: string, phase: string, blueprintName: string, opts: HandoffOpts = {}): { abs: string; handoff: ParsedHandoff } {
  const n = ++handoffSeq;
  const outputs: Record<string, string> = {
    log_path: '/.spec/testing/logs/' + skill + '/2026-10-21-' + phase + '-' + n + '.md'
  };
  if (opts.deliverableDir !== undefined) {
    outputs.deliverable_dir = opts.deliverableDir;
  } else if (opts.units || opts.manifestPath) {
    outputs.deliverable_dir = '/.temp/outputs/' + phase + '-' + n;
  }
  if (opts.reportDir) {
    outputs.report_dir = opts.reportDir;
  }
  const inputs: Record<string, unknown> = {};
  if (opts.manifestPath) {
    inputs.manifest_path = opts.manifestPath;
  }
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'h-' + n,
    mode: 'blueprint',
    skill,
    blueprint: blueprintName,
    phase,
    objective: 'phase ' + phase + ' work',
    inputs,
    outputs
  };
  if (opts.omitBlueprint) {
    delete handoff.blueprint;
  } else if ('rawBlueprint' in opts) {
    handoff.blueprint = opts.rawBlueprint;
  }
  if (opts.units) {
    handoff.work = { items: opts.units.map((unitId) => ({ unit_id: unitId })) };
  }
  const abs = path.join(opts.dir ?? orchestratorDir(), 'handoffs', 'h-' + n + '-' + phase + '.json');
  return { abs, handoff: JSON.parse(JSON.stringify(handoff)) };
}

function writeHandoff(abs: string, handoff: Record<string, unknown>): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
}

function handoffArg(handoffAbs: string): string {
  return '/.spec/' + path.relative(TEST_SPEC_ROOT, handoffAbs).split(path.sep).join('/');
}

function dispatchKey(handoffAbs: string): string {
  return '.spec/' + path.relative(TEST_SPEC_ROOT, handoffAbs).split(path.sep).join('/');
}

function specRel(fieldPath: string): string {
  return fieldPath.startsWith('/.spec/')
    ? path.join(TEST_SPEC_ROOT, fieldPath.slice('/.spec/'.length))
    : path.join(TEMP_ROOT, fieldPath);
}

function specRef(absInSpec: string): string {
  return '/.spec/' + path.relative(TEST_SPEC_ROOT, absInSpec).split(path.sep).join('/');
}

function writeFactsLog(handoff: Record<string, any>, facts?: Array<{ unit_id: string; result: 'done' | 'failed' | 'not_run' }>): void {
  const items = Array.isArray(handoff.work?.items) ? handoff.work.items : [];
  const units = facts ?? items.map((item: any) => ({ unit_id: item.unit_id, result: 'done' as const }));
  const residue = units.some((u: { result: string }) => u.result !== 'done');
  const fm = [
    'skill: ' + handoff.skill,
    'result: ' + (residue ? 'PARTIAL' : 'DONE'),
    ...(residue ? ['coverage:', '  residue:', '    - unfinished units remain'] : ['coverage: complete']),
    ...(units.length === 0 ? ['units: []'] : ['units:']),
    ...units.flatMap((u: { unit_id: string; result: string }) => [
      '  - unit_id: ' + u.unit_id,
      '    result: ' + u.result,
      '    outputs: []',
      '    findings: []'
    ])
  ].join('\n');
  const abs = specRel(handoff.outputs.log_path);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\n' + fm + '\n---\n\n# log\n');
}

// One admitted dispatch record written straight into hook state: what a
// pretool admission + stop completion leave behind, without the hook run.
function seedRecord(
  skill: string,
  phase: string,
  blueprintName: string,
  opts: HandoffOpts & { record?: Record<string, unknown>; facts?: Array<{ unit_id: string; result: 'done' | 'failed' | 'not_run' }> } = {},
  dir = orchestratorDir()
): { abs: string; handoff: Record<string, any>; key: string } {
  const h = phaseHandoff(skill, phase, blueprintName, { ...opts, dir });
  writeHandoff(h.abs, h.handoff);
  if (opts.manifestPath !== undefined || opts.facts !== undefined || opts.units !== undefined) {
    writeFactsLog(h.handoff, opts.facts);
  }
  if (opts.manifestPath !== undefined) {
    evaluateAttempt(handoffArg(h.abs), h.handoff.outputs.log_path);
  }
  const key = dispatchKey(h.abs);
  const ws = path.basename(path.dirname(dir));
  const enteredAt = dir === orchestratorDir() ? readState().phaseEnteredAt : wsReadState(ws).phaseEnteredAt;
  const opened = (enteredAt ?? Date.now()) + 1;
  const setField = dir === orchestratorDir()
    ? setHookField
    : (mutate: (state: any) => void) => wsSetHookField(mutate, ws);
  setField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: 'session-adv',
      skill,
      handoff_path: handoffArg(h.abs),
      log_path: h.handoff.outputs.log_path,
      window_key: key,
      opened_at: opened,
      completed_at: opened + 1,
      ...(opts.record ?? {})
    };
  });
  return { abs: h.abs, handoff: h.handoff, key };
}

function writeManifest(name: string, units: Array<{ unit_id: string; path: string }>, writeFiles = true): string {
  const dir = path.join(TEST_SPEC_ROOT, 'testing', 'manifests');
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, name);
  fs.writeFileSync(abs, JSON.stringify({ units }, null, 2));
  if (writeFiles) {
    for (const unit of units) {
      const target = path.join(dir, unit.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, 'unit file\n');
    }
  }
  return abs;
}

function writeRepairs(dirAbs: string, gateHandoffId: string, repairs: unknown[], blueprint = 'test-adv-par'): void {
  fs.mkdirSync(dirAbs, { recursive: true });
  fs.writeFileSync(path.join(dirAbs, 'repairs.json'), JSON.stringify({
    blueprint,
    output_dir: '',
    units_per_batch: 4,
    gate_handoff_id: gateHandoffId,
    repairs
  }, null, 2));
}

// ============================================================================
// In-process seams
// ============================================================================

function runDecide(args: { from: string; manifest?: string | null; gateHandoff?: string | null }): any {
  return withLeaseLock(null, () => {
    const collected = collectDeniedDispatches();
    return withProgression((state, snapshot, content) =>
      decide({ from: args.from, manifest: args.manifest ?? null, gateHandoff: args.gateHandoff ?? null }, state, snapshot, content, collected));
  });
}

function runEnter(input: { blueprint: string; bindings?: Record<string, string>; atPhase?: string | null }): any {
  return withLeaseLock(null, () =>
    withProgression((state, snapshot, content) =>
      enterBlueprintChecked(state, snapshot, content, {
        blueprint: input.blueprint,
        bindings: input.bindings ?? {},
        atPhase: input.atPhase ?? null
      })));
}

// reconcileChecked is required lazily: the function does not exist until the
// reconcile implementation lands, and these tests are the red-first proof.
function runReconcile(): any {
  const { reconcileChecked } = require('../infrastructure/hook-state');
  return withLeaseLock(null, () =>
    withProgression((state, snapshot, content) =>
      reconcileChecked(state, snapshot, content)));
}

function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'session-phase-advance-decisions', prompt }),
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
  const { resolveCheckpointGate } = require('../infrastructure/hook-state');
  runPrompt('approve');
  const stampedGate = stampedGateProof().stampedGate;
  return resolveCheckpointGate({ action: 'approve', phase: stampedGate.phase, owner: 'approve-checkpoint', proof: { kind: 'stamp', stampedGate } });
}

function runApproveRefusing(): any {
  const { getCheckpointGate, resolveCheckpointGate } = require('../infrastructure/hook-state');
  return resolveCheckpointGate({ action: 'approve', phase: getCheckpointGate()?.phase, owner: 'approve-checkpoint', proof: RECORDED_INTENT_PROOF });
}

// An accepted-current triage problem seed: the record-residue-acceptance
// path without its CLI parse.
function acceptProblem(problemId: string, phase: string): void {
  mutateHookStateStrict((state: any) => {
    applyAnswerToState(state, problemId, 'good enough', 'accepted for test', 'replay-op', { phase, enteredAt: readState().phaseEnteredAt });
  });
}

function seedTriageProblem(over: Record<string, unknown>): Record<string, any> {
  const problem = {
    problem_id: 'p-' + (++handoffSeq),
    kind: 'leftover',
    location: '/.spec/testing/logs/lo-' + handoffSeq + '.md',
    obligation: 'leftover artifact',
    phase: 'units',
    skill: 'test-pa-worker',
    effect: 'blocks close',
    recommendation: 'fix',
    evidence: 'test evidence',
    uncertainty: 'none',
    evidence_revision: 'rev-' + handoffSeq,
    scope: { obligations: ['leftover artifact'], artifact_revision: 'rev-' + handoffSeq },
    acceptable: true,
    ...over
  };
  setHookField((s) => {
    s.triage_problems = s.triage_problems || {};
    s.triage_problems[problem.problem_id as string] = problem;
  });
  return problem;
}

// ============================================================================
// decide() refusals
// ============================================================================

test('decide refuses a close when no current phase is recorded', () => {
  setRepoRootOverride(TEMP_ROOT);
  try {
    resetAll();
    writeState('mode: blueprint\nblueprint: test-adv-basic\nphase: a2\ncurrent_phase_index: 2\nphase_entered_at: ' + Date.now() + '\n');
    const outcome = withLeaseLock(null, () => {
      const collected = collectDeniedDispatches();
      return withProgression((state, snapshot, content) =>
        decide({ from: 'a1', manifest: null, gateHandoff: null }, state, snapshot, content, collected));
    });
    expect(outcome.status).toBe('refused');
    if (outcome.status !== 'refused') throw new Error('expected refused outcome');
    expect(outcome.message).toContain('a1');
  } finally {
    resetRepoRootCache();
  }
});

test('decide refuses --from a phase that is not current and names the live phase', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const outcome = runDecide({ from: 'a3' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('not current');
  expect(outcome.message).toContain('a1');
});

test('decide refuses --from with no current phase index at all', () => {
  resetAll();
  writeState('mode: blueprint\nblueprint: test-adv-basic\nphase: null\ncurrent_phase_index: null\nphase_entered_at: ' + Date.now() + '\n');
  const outcome = runDecide({ from: 'a1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('not current');
});

test('decide refuses blueprint state without phase_entered_at and names the reconcile path', () => {
  resetAll();
  writeState('mode: blueprint\nblueprint: test-adv-basic\nphase: a1\ncurrent_phase_index: 0\n');
  const outcome = runDecide({ from: 'a1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('phase_entered_at');
  expect(outcome.message).toContain('reconcile-phase');
});

test('decide refuses a close when the saved index names another phase and names reconcile', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a2', 0);
  const stateBytes = fs.readFileSync(statePath(), 'utf8');
  const hookBefore = hookState();
  const outcome = runDecide({ from: 'a2' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('reconcile-phase');
  expect(outcome.message).toContain('a2');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(stateBytes);
  expect(hookState()).toEqual(hookBefore);
});

test('decide refuses a close naming the index phase too: the tuple stays the authority', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a2', 0);
  const outcome = runDecide({ from: 'a1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('reconcile-phase');
});

test('decide refuses a checkpoint phase close as operator-approval only', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a3', 3);
  const outcome = runDecide({ from: 'a3' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('checkpoint');
});

test('decide refuses a plain phase with no completed record as advancing on completion', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const outcome = runDecide({ from: 'a1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('completion');
});

test('decide refuses a plain phase whose only record is still open and names the recheck command', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const seed = seedRecord('test-pa-worker', 'a1', 'test-adv-basic');
  setHookField((s) => {
    delete s.skill_dispatches[seed.key].completed_at;
  });
  const outcome = runDecide({ from: 'a1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('this phase advances from its completion');
  expect(outcome.message).toContain('recheck-completion.ts');
  expect(outcome.message).toContain('--step a1');
});

test('decide refuses a checkpoint phase close and names the recheck command for its open record', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a3', 3);
  const seed = seedRecord('test-pa-worker', 'a3', 'test-adv-basic');
  setHookField((s) => {
    delete s.skill_dispatches[seed.key].completed_at;
  });
  const outcome = runDecide({ from: 'a3' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('checkpoint');
  expect(outcome.message).toContain('recheck-completion.ts');
  expect(outcome.message).toContain('--step a3');
});

test('decide refuses a repairs_with phase without --gate-handoff', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const outcome = runDecide({ from: 'review' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('--gate-handoff');
});

test('decide refuses a parallelizable phase without --manifest', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const outcome = runDecide({ from: 'units' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('--manifest');
});

test('decide refuses a blueprint whose phase declares parallelizable and repairs_with', () => {
  resetAll();
  blueprintState('test-adv-dual', 'd1', 0);
  const gateOnly = runDecide({ from: 'd1', gateHandoff: '/.spec/testing/gates/dual/g.json' });
  expect(gateOnly.status).toBe('refused');
  expect(gateOnly.message).toContain('d1');
  expect(gateOnly.message).toContain('parallelizable');
  expect(gateOnly.message).toContain('repairs_with');
  const manifestOnly = runDecide({ from: 'd1', manifest: '/.spec/testing/manifests/m.json' });
  expect(manifestOnly.status).toBe('refused');
  expect(manifestOnly.message).toContain('d1');
  expect(manifestOnly.message).toContain('repairs_with');
});

test('decide refuses a close while a pending_verification_gate finding names the phase', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-pvg.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  setHookField((s) => {
    s.pending_verification_gates = {
      'must-say-ok::default': {
        skill: 'test-pa-worker',
        gateId: 'must-say-ok',
        finding_id: 'default',
        script: 'evidence',
        phase: 'units',
        output: 'Evidence file not found',
        set_at: Date.now()
      }
    };
  });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('pending_verification_gate');
});

test('decide refuses a close while an effort failure names the phase', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-ef.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  setHookField((s) => {
    s.effort_failures = {
      'session-adv:tu-x': { skill: 'test-pa-worker', phase: 'units', status: 'unverified', record_id: 'rec-1' }
    };
  });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('effort_failures');
});

test('decide refuses a close while a deferred progression names the phase', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-def.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Production shape: the deferral's opened_at is copied from its own
  // dispatch at completion, and that dispatch completed blocked
  // (EFFORT_UNVERIFIED), so it is never a replacement candidate for itself.
  const rec = seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'], record: { completion_outcome: 'blocked' } });
  const seededRecord = dispatches()[rec.key];
  setHookField((s) => {
    s.deferred_progressions = {
      'session-adv:tu-def': { skillName: 'test-pa-worker', logPath: rec.handoff.outputs.log_path, handoff_path: handoffArg(rec.abs), opened_at: seededRecord.opened_at }
    };
  });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('deferred_progressions');
  // Drained deferral: the same close proceeds.
  setHookField((s) => { delete s.deferred_progressions; });
  const clear = runDecide({ from: 'units', manifest: specRef(m) });
  expect(clear.status).toBe('advanced');
  expect(clear.to).toBe('review');
});

test('decide refuses manifest coverage naming the missing unit', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-cov.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2-missing.txt' }
  ]);
  fs.rmSync(path.join(TEST_SPEC_ROOT, 'testing/manifests/u2-missing.txt'), { force: true });
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: specRef(m),
    units: ['u1', 'u2'],
    facts: [{ unit_id: 'u1', result: 'done' }, { unit_id: 'u2', result: 'not_run' }]
  });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('coverage incomplete');
  expect(outcome.message).toContain('u2');
});

test('decide refuses a manifest no admitted record names', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { units: ['u1'] });
  const m = writeManifest('m-noname.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('manifest_path');
});

test('decide refuses a record naming a different manifest', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const mine = writeManifest('m-mine.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const other = writeManifest('m-other.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(other), units: ['u1'] });
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(mine), units: ['u1'] });
  const outcome = runDecide({ from: 'units', manifest: specRef(mine) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('names manifest');
});

// A website extraction phase whose derived pages carry no units still
// advances: the manifest keeps blueprint + output_dir and the close needs
// no generation record, while the unfinished and failed record checks
// still run unchanged.
function writeEmptyManifest(name: string): string {
  const dir = path.join(TEST_SPEC_ROOT, 'testing', 'manifests');
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, name);
  fs.writeFileSync(abs, 'blueprint: test-adv-par\noutput_dir: /out-zero\nunits: []\n');
  return abs;
}

test('decide advances a manifest holding blueprint, output_dir and units: [] with no generation record', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeEmptyManifest('m-zero.json');
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status, 'zero-unit manifest should advance: ' + JSON.stringify(outcome)).toBe('advanced');
});

test('decide still refuses unfinished records on a units: [] manifest', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeEmptyManifest('m-zero-unfin.json');
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { record: { completed_at: undefined, forked: true, agent_id: 'agent-x' } });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message, 'refusal must come from the unfinished check, not the manifest match').toContain('unfinished dispatch records');
});

test('decide still refuses an unexcused failed record on a units: [] manifest', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeEmptyManifest('m-zero-fail.json');
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    facts: [{ unit_id: 'u-gone', result: 'not_run' }],
    record: { failure_evidence: 'residue coverage in log' }
  });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message, 'refusal must come from the failed check, not the manifest match').toMatch(/failed|superseded|uncovered|coverage/);
});

test('decide refuses a gate close without a bound repairs.json', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const rec = seedRecord('test-pa-worker', 'review', 'test-adv-par', { reportDir: '/.spec/testing/gates/nr' });
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(rec.abs) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('repairs.json');
});

test('decide refuses a gate close when the bound repairs list is non-empty', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const rec = seedRecord('test-pa-worker', 'review', 'test-adv-par', { reportDir: '/.spec/testing/gates/nr2' });
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/nr2'), rec.handoff.id, [
    { unit_id: 'u1', path: 'u1.txt', kind: 'fix', items: [] }
  ]);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(rec.abs) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('repair');
});

test('decide refuses a gate close when the bound repairs envelope names a different gate handoff', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const rec = seedRecord('test-pa-worker', 'review', 'test-adv-par', { reportDir: '/.spec/testing/gates/foreign-bound' });
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/foreign-bound'), 'h-not-this-gate', []);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(rec.abs) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('no repairs.json bound to gate handoff');
  expect(outcome.message).toContain(rec.handoff.id);
});

test('decide refuses --gate-handoff that is not the latest-opened record', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g1 = seedRecord('test-pa-worker', 'review', 'test-adv-par');
  const g2 = seedRecord('test-pa-worker', 'review', 'test-adv-par', { record: { opened_at: readState().phaseEnteredAt + 50 } });
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g1.abs) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('latest');
});

test('decide refuses a gate close when no admitted record exists for the phase', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const outcome = runDecide({ from: 'review', gateHandoff: '/.spec/orchestrator/handoffs/nonexistent.json' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('no admitted dispatch record');
});

test('decide refuses a log-only gate when only the bare logs dir holds repairs.json', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g = seedRecord('test-pa-worker', 'review', 'test-adv-par');
  const logsDir = path.dirname(specRel(g.handoff.outputs.log_path));
  writeRepairs(logsDir, g.handoff.id, []);
  const bare = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(bare.status).toBe('refused');
  expect(bare.message).toContain('repairs.json');
  writeRepairs(path.join(logsDir, 'h-not-g'), 'h-not-g', []);
  const foreign = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(foreign.status).toBe('refused');
  expect(foreign.message).toContain('repairs.json');
});

test('decide refuses unfinished dispatch records for the closing phase', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-unfin.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  // Gate-attempt shape: no unit obligations, unfinished and forked.
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { record: { completed_at: undefined, forked: true, agent_id: 'agent-x' } });
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('unfinished dispatch records');
});

test('decide refuses an expired unfinished record', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-exp.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const stale = seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  setHookField((s) => {
    const rec = s.skill_dispatches[stale.key];
    delete rec.completed_at;
    rec.opened_at = Date.now() - 90 * 24 * 60 * 60 * 1000;
    rec.forked = true;
    rec.agent_id = 'agent-old';
    setStateField('phase_entered_at', String(rec.opened_at - 1000));
  });
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('unfinished dispatch records');
});

test('decide refuses an unexcused failed record naming the uncovered units', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-fail.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: specRef(m),
    units: ['u1'],
    facts: [{ unit_id: 'u1', result: 'not_run' }],
    record: { failure_evidence: 'residue coverage in log' }
  });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('coverage incomplete');
});

test('decide refuses live triage problems for the phase (leftover, checker, hard-break)', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-tri.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });

  const leftover = seedTriageProblem({ kind: 'leftover' });
  // Leftover stays live only while a failed dispatch references its log; a
  // no-units failed record superseded by the proven record keeps the run
  // to the triage backstop.
  const fail = seedRecord('test-pa-worker', 'units', 'test-adv-par', { record: { failure_evidence: 'x', opened_at: readState().phaseEnteredAt - 10, completed_at: readState().phaseEnteredAt - 5 } });
  setHookField((s) => {
    s.skill_dispatches[fail.key].log_path = leftover.location;
  });

  const checker = seedTriageProblem({ kind: 'checker', problem_id: checkerProblemId('gate-x', 'f-1', 'units'), location: 'checker:gate-x:f-1', obligation: 'units' });

  setHookField((s) => {
    // Stamp after both records so a same-millisecond read can never make
    // the proven record look newer than the break.
    s.hard_breaks = { 'hb-1': { boundary: 'execution', category: 'dispatch-failure', detail: 'broke', phase: 'units', dispatch: fail.key, recorded_at: Date.now() + 10 } };
  });
  const hb = seedTriageProblem({ kind: 'hard-break', evidence_revision: 'hb-1', dispatch: fail.key, acceptable: false });

  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('triage');
  expect(outcome.message).toContain('leftover');
  expect(outcome.message).toContain(checker.problem_id);
  expect(outcome.message).toContain(hb.problem_id);
});

test('a session-ended close lets the phase advance once a later dispatch\'s units prove', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const { closeSessionEndedAttempt } = require('../infrastructure/hook-state');
  const { unitStatus } = require('../../skills/_shared/scripts/unit-outcomes');
  const m = writeManifest('m-dead.json', [{ unit_id: 'u-dead', path: 'u-dead.txt' }]);
  // Attempt A: suspended killed-session record, same handoff obligation as B.
  const a = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    units: ['u-dead'],
    record: {
      completed_at: undefined,
      forked: true, agent_id: 'agent-dead', task_id: 'task-dead',
      suspended_stop: { at: readState().phaseEnteredAt + 1, conditions: [{ kind: 'shell-running', id: 'sh-1', detail: 'running' }] }
    }
  });
  const aRec = hookState().skill_dispatches[a.key];
  const closed = closeSessionEndedAttempt(a.key, {
    session_id: aRec.session_id,
    opened_at: aRec.opened_at,
    tool_use_id: aRec.tool_use_id,
    claimed_at: aRec.claimed_at,
    completed_at: undefined
  }, { task_id: 'task-dead' });
  expect(closed.status).toBe('closed');
  // A's own units stay pending: the close wrote no outcome for them.
  expect(unitStatus(path.dirname(m), { unit_id: 'u-dead' })).not.toBe('complete');
  // Attempt B: a different handoff of the same phase completes its units.
  const b = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: specRef(m),
    units: ['u-dead'],
    record: { opened_at: readState().phaseEnteredAt + 50 }
  });
  expect(b.key).not.toBe(a.key);
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status, JSON.stringify(outcome)).toBe('advanced');
  expect(outcome.to).toBe('review');
});

test('a retry admitted at the killed attempt\'s handoff is not excused by its termination', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-retry.json', [{ unit_id: 'u-retry', path: 'u-retry.txt' }]);
  const enteredAt = readState().phaseEnteredAt;
  // Attempt A on handoff K: killed-session close with a bound termination.
  const a = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    record: { completed_at: undefined, forked: true, agent_id: 'agent-a', task_id: 'task-a' }
  });
  const aRec = hookState().skill_dispatches[a.key];
  const { closeSessionEndedAttempt } = require('../infrastructure/hook-state');
  const closed = closeSessionEndedAttempt(a.key, {
    session_id: aRec.session_id,
    opened_at: aRec.opened_at,
    tool_use_id: aRec.tool_use_id,
    claimed_at: aRec.claimed_at,
    completed_at: undefined
  }, { task_id: 'task-a' });
  expect(closed.status).toBe('closed');
  // Attempt B admitted at the same handoff: same window key, different
  // attempt identity; units proven through A's own manifest record.
  const { openDeclaredOutputWindow, buildDeclaredOutputAuthority } = require('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff');
  const authority = buildDeclaredOutputAuthority(handoffArg(a.abs), parseHandoffFile(handoffArg(a.abs)).handoff);
  openDeclaredOutputWindow(a.key, authority, Date.now(), {
    session_id: 'sess-b', skill: 'test-pa-worker', log_path: a.handoff.outputs.log_path, tool_use_id: 'tu-b'
  });
  setHookField((s) => {
    s.skill_dispatches[a.key].forked = true;
    s.skill_dispatches[a.key].agent_id = 'agent-b';
    s.skill_dispatches[a.key].task_id = 'task-b';
  });
  // A's killed attempt record carries the handoff's units; a proving record
  // completes them so B's units pass, yet B still owes its own termination.
  const proven = seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u-retry'], record: { opened_at: enteredAt + 60 } });
  expect(proven.key).not.toBe(a.key);
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('unfinished dispatch records');
});

test('decide refuses a non-member close against a seeded cohort tracker', () => {
  resetAll();
  blueprintState('test-adv-cohort2', 'c1', 0);
  seedRecord('test-pa-worker', 'c1', 'test-adv-cohort2');
  setHookField((s) => {
    s.cohort_tracker = { slotIndex: 0, phases: ['c2', 'zz'], completed: [], blueprint: 'test-adv-cohort2', set_at: Date.now() };
  });
  const outcome = runDecide({ from: 'c1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('not a member of cohort');
});

test('decide refuses on an invalid extension selection', () => {
  resetAll();
  blueprintState('test-adv-offer-ext', 'u1', 0, 'selected_extension_ids: [not-offered-x]');
  const outcome = runDecide({ from: 'u1', manifest: '/.spec/testing/manifests/m.json' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('Invalid extension selection');
  expect(outcome.message).toContain('not-offered-x');
});

test('decide refuses with no active sequence outside blueprint mode', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  const outcome = runDecide({ from: 'a1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('no active blueprint phase sequence');
});

// ============================================================================
// decide() transitions and cohort handling
// ============================================================================

test('decide advances a plain phase with a completed record', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  seedRecord('test-pa-worker', 'a1', 'test-adv-basic');
  const outcome = runDecide({ from: 'a1' });
  expect(outcome.status).toBe('advanced');
  expect(outcome.from).toBe('a1');
  expect(outcome.to).toBe('ax');
  expect(readState().phase).toBe('ax');
  expect(readState().currentPhaseIndex).toBe(1);
  expect(Object.keys(dispatches()).length).toBe(0);
});

test('decide advances a parallelizable phase on manifest coverage and deletes the phase records', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-close.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u2'], record: { opened_at: readState().phaseEnteredAt + 50 } });
  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('review');
  const st = readState();
  expect(st.phase).toBe('review');
  expect(st.currentPhaseIndex).toBe(1);
  const keys = Object.keys(dispatches()).filter((key) => key.includes('-units.json'));
  expect(keys.length).toBe(0);
});

test('decide advances a gate phase on a clean bound repairs.json', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g = seedRecord('test-pa-worker', 'review', 'test-adv-par', { reportDir: '/.spec/testing/gates/g1' });
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/g1'), g.handoff.id, []);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('done');
  expect(readState().currentPhaseIndex).toBe(2);
});

test('decide advances a log-only gate on the bound <log_dir>/<id> receipt', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g = seedRecord('test-pa-worker', 'review', 'test-adv-par');
  const logsDir = path.dirname(specRel(g.handoff.outputs.log_path));
  writeRepairs(path.join(logsDir, g.handoff.id), g.handoff.id, []);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('done');
});

test('decide advances the shipped national-brand render-verify on its bound empty repairs.json', () => {
  resetAll();
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workspaces', 'website'),
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'website'),
    { recursive: true }
  );
  writeRootWorkspaceSentinel('website');
  const phases = parseBlueprintPhases('national-brand-website');
  if (phases === null) throw new Error('blueprint phases failed to parse');
  const verifyIndex = phases.findIndex((phase: any) => phase.name === 'development-render-verify');
  wsBlueprintState('national-brand-website', 'development-render-verify', verifyIndex, '', 'website');
  const enteredAt = wsReadState('website').phaseEnteredAt;
  seedRecord('dev-assemble-batch', 'development-render-verify', 'national-brand-website',
    { record: { opened_at: enteredAt + 10 } }, wsOrchestratorDir('website'));
  const reportDir = '/.spec/workspaces/website/testing/gates/nb-verify';
  const g = seedRecord('test-verify', 'development-render-verify', 'national-brand-website',
    { reportDir, record: { opened_at: enteredAt + 50 } }, wsOrchestratorDir('website'));
  writeRepairs(path.join(TEST_SPEC_ROOT, 'workspaces/website/testing/gates/nb-verify'), g.handoff.id, [], 'national-brand-website');
  const outcome = runDecide({ from: 'development-render-verify', gateHandoff: specRef(g.abs) });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('seo-validation');
});

test('decide closes the final phase to completed', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g = seedRecord('test-pa-worker', 'review', 'test-adv-par');
  const logsDir = path.dirname(specRel(g.handoff.outputs.log_path));
  writeRepairs(path.join(logsDir, g.handoff.id), g.handoff.id, []);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('done');
  expect(readState().phase).toBe('done');
});

test('decide reports already-left when the slot moved past --from', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a2', 2);
  const outcome = runDecide({ from: 'ax' });
  expect(outcome.status).toBe('already-left');
  expect(outcome.current).toBe('a2');
  expect(readState().phase).toBe('a2');
});

test('decide cohort: first member waits, last member advances and clears the tracker', () => {
  resetAll();
  blueprintState('test-adv-cohort', 'h1', 0);
  const m = writeManifest('m-cohort.json', [{ unit_id: 'w1', path: 'w1.txt' }]);
  seedRecord('test-pa-worker', 'h1', 'test-adv-cohort', { manifestPath: specRef(m), units: ['w1'] });
  seedRecord('test-pa-worker', 'h2', 'test-adv-cohort', { manifestPath: specRef(m), units: ['w1'], record: { opened_at: readState().phaseEnteredAt + 50 } });

  const close1 = runDecide({ from: 'h1', manifest: specRef(m) });
  expect(close1.status).toBe('cohort-waiting');
  expect(close1.waitingOn).toEqual(['h2']);
  expect(readState().currentPhaseIndex).toBe(0);
  const tracker = hookState().cohort_tracker;
  expect(tracker).toBeDefined();
  expect(tracker.completed).toEqual(['h1']);

  const close2 = runDecide({ from: 'h2', manifest: specRef(m) });
  expect(close2.status).toBe('advanced');
  expect(close2.to).toBe('after');
  const st = readState();
  expect(st.phase).toBe('after');
  expect(st.currentPhaseIndex).toBe(2);
  expect(hookState().cohort_tracker).toBeUndefined();
});

test('decide cohort: non-parallelizable members close through the tracker too', () => {
  resetAll();
  blueprintState('test-adv-cohort2', 'c1', 0);
  seedRecord('test-pa-worker', 'c1', 'test-adv-cohort2');
  seedRecord('test-pa-worker', 'c2', 'test-adv-cohort2', { record: { opened_at: readState().phaseEnteredAt + 50 } });

  const close1 = runDecide({ from: 'c1' });
  expect(close1.status).toBe('cohort-waiting');
  expect(hookState().cohort_tracker.completed).toEqual(['c1']);
  expect(readState().currentPhaseIndex).toBe(0);

  const close2 = runDecide({ from: 'c2' });
  expect(close2.status).toBe('advanced');
  expect(readState().phase).toBe('after');
  expect(hookState().cohort_tracker).toBeUndefined();

  const again = runDecide({ from: 'c2' });
  expect(again.status).toBe('already-left');
  expect(again.current).toBe('after');
});

test('decide closes a TTL-old completed generation superseded by a repair record', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-ttl.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });

  // A repair record: inputs.manifest_path parses as a repairs envelope, so it
  // adds no generation inventory.
  const repairsDir = path.join(TEST_SPEC_ROOT, 'testing/repairs-ttl');
  writeRepairs(repairsDir, 'gate-ttl', [
    { unit_id: 'u1', path: 'u1.txt', kind: 'fix', items: [] }
  ]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: specRef(path.join(repairsDir, 'repairs.json')),
    units: ['u1'],
    record: { opened_at: readState().phaseEnteredAt + 50 }
  });

  const old = Date.now() - 90 * 24 * 60 * 60 * 1000;
  setHookField((s) => {
    for (const key of Object.keys(s.skill_dispatches ?? {})) {
      s.skill_dispatches[key].opened_at = old;
      s.skill_dispatches[key].completed_at = old;
    }
    setStateField('phase_entered_at', String(old - 1000));
  });

  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('advanced');
  expect(outcome.to).toBe('review');
  expect(readState().phase).toBe('review');
});

test('decide accepts a superseded failed record once a later dispatch proves its units', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-r2.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    facts: [{ unit_id: 'u1', result: 'failed' }],
    record: { failure_evidence: 'residue coverage in log' }
  });

  // Close while the coverage gap stands: refused, naming u1.
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: manifestRef, units: ['u2'], record: { opened_at: readState().phaseEnteredAt + 50 } });
  const closeFailed = runDecide({ from: 'units', manifest: manifestRef });
  expect(closeFailed.status).toBe('refused');
  expect(closeFailed.message).toContain('coverage incomplete');
  expect(closeFailed.message).toContain('u1');

  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: manifestRef, units: ['u1'], record: { opened_at: readState().phaseEnteredAt + 60 } });
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('review');
});

// ============================================================================
// enterBlueprintChecked selection cases
// ============================================================================

test('enter: writes the managed tuple and binds the declared entry phase', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');
  const result = runEnter({ blueprint: 'test-adv-plain' });
  expect(result.status).toBe('entered');
  expect(result.phase).toBe('p1');
  expect(result.phaseIndex).toBe(0);
  const st = readState();
  expect(st.mode).toBe('blueprint');
  expect(st.blueprint).toBe('test-adv-plain');
  expect(st.phase).toBe('p1');
  expect(st.currentPhaseIndex).toBe(0);
  expect(st.phaseEnteredAt).not.toBeNull();
  expect(fs.readFileSync(statePath(), 'utf8')).toContain('_schema_version: "1.1.1"');
  expect(fs.readFileSync(statePath(), 'utf8')).toContain('_created_with: "tamdoma-framework/1.0.0"');
});

test('enter: --at selects a declared entry phase index; undeclared and absent entry phases refuse', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');

  const bad = runEnter({ blueprint: 'test-adv-bind', atPhase: 'zzz', bindings: { network_id: 'A' } });
  expect(bad.status).toBe('refused');
  expect(bad.message).toContain('ENTRY_PHASE_NOT_DECLARED');

  const good = runEnter({ blueprint: 'test-adv-bind', atPhase: 'b2', bindings: { network_id: 'A' } });
  expect(good.status).toBe('entered');
  expect(good.phase).toBe('b2');
  const st = readState();
  expect(st.phase).toBe('b2');
  expect(st.currentPhaseIndex).toBe(1);

  const noEntry = runEnter({ blueprint: 'test-adv-plain', atPhase: 'p2' });
  expect(noEntry.status).toBe('refused');
  expect(noEntry.message).toContain('ENTRY_PHASE_NOT_DECLARED');
});

test('enter: binding refusals name the mismatch; a provided binding flows into the drafted handoff and re-entry overwrites it', () => {
  resetAll();
  writeState('mode: direct\nworkflow_state: ready\n');

  const missing = runEnter({ blueprint: 'test-adv-bind' });
  expect(missing.status).toBe('refused');
  expect(missing.message).toContain('BLUEPRINT_BINDING_INVALID');
  expect(missing.message).toContain('network_id');

  const extra = runEnter({ blueprint: 'test-adv-bind', bindings: { network_id: 'A', surprise: 'x' } });
  expect(extra.status).toBe('refused');
  expect(extra.message).toContain('BLUEPRINT_BINDING_INVALID');
  expect(extra.message).toContain('surprise');

  expect(runEnter({ blueprint: 'test-adv-bind', bindings: { network_id: 'A' } }).status).toBe('entered');
  expect(readState().blueprintBindings.network_id).toBe('A');

  const { draft } = require('../infrastructure/handoff-resolver');
  const report = draft({
    skillName: 'test-pa-bound',
    mode: 'blueprint',
    manifest: { required: [{ key: 'network_id', type: 'string' }] },
    userOverlay: { outputs: { log_path: '.spec/testing/logs/test-pa-bound/2026-11-12-path-policy.md', deliverable_dir: '.spec/test/deliverables/' } }
  });
  expect(report.status).toBe('RESOLVED');
  const field = report.resolved_fields.find((f: any) => f.key === 'network_id');
  expect(field).toBeDefined();
  expect(field.source).toBe('blueprint_binding');
  expect((report.draft_handoff.inputs as any).network_id).toBe('A');

  expect(runEnter({ blueprint: 'test-adv-bind', bindings: { network_id: 'B' } }).status).toBe('entered');
  const report2 = draft({ skillName: 'test-pa-bound', mode: 'blueprint', manifest: { required: [{ key: 'network_id', type: 'string' }] }, userOverlay: { outputs: { log_path: '.spec/testing/logs/test-pa-bound/2026-11-12-path-policy.md', deliverable_dir: '.spec/test/deliverables/' } } });
  expect((report2.draft_handoff.inputs as any).network_id).toBe('B');
});

test('enter: refuses while unfinished blueprint-mode records stay open', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-open.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'], record: { completed_at: undefined } });
  const result = runEnter({ blueprint: 'test-adv-basic' });
  expect(result.status).toBe('refused');
  expect(result.message).toContain('Unfinished blueprint-mode records');
  // Once the prior walk is gone (records deleted), re-entry on the stale phase refuses the close.
  setHookField((s) => { delete s.skill_dispatches; });
  expect(runEnter({ blueprint: 'test-adv-par' }).status).toBe('entered');
  const stale = runDecide({ from: 'review', gateHandoff: '/.spec/orchestrator/handoffs/nonexistent.json' });
  expect(stale.status).toBe('refused');
});

// finished-walk-orphan-entry (#765): a completed walk's own unfinished last-phase
// record goes into the receipt without completed_at and is swept with the walk's
// other records; its deferral is pruned with it. A record naming a different
// blueprint, and any record while the leaving walk is not completed, still
// refuse. The completed-walk tuple is phase 'completed' on the leaving
// blueprint — the shape advanceFromChecked writes at the final advance.

function completedWalkState(blueprintName: string): void {
  writeState(
    'mode: blueprint\n' +
    'blueprint: ' + blueprintName + '\n' +
    'phase: completed\n' +
    'current_phase_index: 4\n' +
    'phase_entered_at: ' + Date.now() + '\n'
  );
}

// The seed shape: an unfinished last-phase attempt that stayed unclaimed plus
// a later passed attempt of the same phase. Returns the two dispatch keys so
// callers can assert the sweep.
function seedOrphanPair(orphanOverrides: Record<string, unknown> = {}) {
  const orphan = seedRecord('test-pa-worker', 'a4', 'test-adv-basic', {
    record: { completed_at: undefined, tool_use_id: 'tu-orphan', ...orphanOverrides }
  });
  const passed = seedRecord('test-pa-worker', 'a4', 'test-adv-basic', {
    record: { completion_outcome: 'passed' }
  });
  return { orphan, passed };
}

test("enter: a completed walk's own unfinished record enters, is swept, receipts without completed_at and drops its deferral", () => {
  resetAll();
  completedWalkState('test-adv-basic');
  const { orphan, passed } = seedOrphanPair();
  // A deferral the orphan's record owns (producer key session_id:tool_use_id)
  // plus a keep-alive deferral on a surviving direct-mode record.
  setHookField((s) => {
    s.deferred_progressions = {
      'session-adv:tu-orphan': { skillName: 'test-pa-worker', logPath: '/.spec/testing/logs/x.md', handoff_path: '/.spec/orchestrator/handoffs/' + orphan.key.split('/').pop(), opened_at: 1 },
      'sess-other:tu-direct': { skillName: 'test-pa-worker', logPath: '/.spec/testing/logs/y.md', handoff_path: null, opened_at: 2 }
    };
    const direct = {
      session_id: 'sess-other', skill: 'test-pa-worker',
      handoff_path: '/.spec/orchestrator/handoffs/direct.json', log_path: '/.spec/testing/logs/y.md',
      window_key: 'direct-key', opened_at: 3, completed_at: 4, tool_use_id: 'tu-direct'
    };
    fs.mkdirSync(path.dirname(path.join(TEST_SPEC_ROOT, direct.handoff_path.slice(2))), { recursive: true });
    fs.writeFileSync(path.join(TEST_SPEC_ROOT, direct.handoff_path.slice(2)), JSON.stringify({ id: 'd1', mode: 'direct', skill: 'test-pa-worker', inputs: {}, outputs: {} }));
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches['direct-key'] = direct;
  });

  const result = runEnter({ blueprint: 'test-adv-par' });
  expect(result.status).toBe('entered');
  expect(dispatches()[orphan.key], 'orphan record swept').toBeUndefined();
  expect(dispatches()[passed.key], 'passed sibling swept').toBeUndefined();
  expect(dispatches()['direct-key'], 'direct-mode record kept').toBeDefined();

  // The saved receipt holds both records: the orphan without completed_at,
  // the passed one with its stamp, and finished by the completed phase.
  expect(result.receiptPath).not.toBeNull();
  const receipt = JSON.parse(fs.readFileSync(result.receiptPath, 'utf8'));
  expect(receipt.finished).toBe(true);
  expect(receipt.phase).toBe('completed');
  expect(receipt.dispatches).toHaveLength(2);
  const orphanEntry = receipt.dispatches.find((d: any) => d.key === orphan.key);
  expect(orphanEntry).toBeDefined();
  expect('completed_at' in orphanEntry).toBe(false);
  const passedEntry = receipt.dispatches.find((d: any) => d.key === passed.key);
  expect(typeof passedEntry.completed_at).toBe('number');

  const deferred = hookState().deferred_progressions ?? {};
  expect(deferred['session-adv:tu-orphan'], 'deleted record holds no deferral').toBeUndefined();
  expect(deferred['sess-other:tu-direct'], 'unrelated deferral kept').toBeDefined();
});

test('enter: a completed walk still refuses an unfinished record naming a different blueprint', () => {
  resetAll();
  completedWalkState('test-adv-basic');
  const other = seedRecord('test-pa-worker', 'units', 'test-adv-par', { record: { completed_at: undefined } });
  const result = runEnter({ blueprint: 'test-adv-basic' });
  expect(result.status).toBe('refused');
  expect(result.message).toContain('Unfinished blueprint-mode records');
  expect(result.message).toContain(other.key);
  expect(dispatches()[other.key], 'refused record kept').toBeDefined();
});

test('enter: a completed walk skips its own record when the leaving blueprint gained a phase', () => {
  resetAll();
  completedWalkState('test-adv-basic');
  seedOrphanPair();
  // The leaving blueprint's phase list changed after completion: the skip
  // keys on the saved phase, never on re-resolving the blueprint's phases.
  writeBlueprint('test-adv-basic.md', [
    'blueprint: test-adv-basic',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: a1',
    '    skill: test-pa-worker',
    '  - name: ax',
    '    skill: test-pa-worker',
    '  - name: a2',
    '    skill: test-pa-worker',
    '  - name: a3',
    '    skill: test-pa-worker',
    '    checkpoint: true',
    '  - name: a4',
    '    skill: test-pa-worker',
    '  - name: cleanup',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  const result = runEnter({ blueprint: 'test-adv-par' });
  expect(result.status).toBe('entered');
});

// ============================================================================
// Offer-walk family (workspace-scoped state)
// ============================================================================

function wsOrchestratorDir(ws = 'global'): string {
  return path.join(TEST_SPEC_ROOT, 'workspaces', ws, 'orchestrator');
}

function wsStatePath(ws = 'global'): string {
  return path.join(wsOrchestratorDir(ws), 'state.md');
}

function wsHookStatePath(ws = 'global'): string {
  return path.join(wsOrchestratorDir(ws), '.hook-state.json');
}

function writeRootWorkspaceSentinel(workspace = 'global'): void {
  writeState('workspace: ' + workspace);
  resetWorkspaceCache();
}

function wsWriteState(fm: string, ws = 'global'): void {
  fs.mkdirSync(wsOrchestratorDir(ws), { recursive: true });
  fs.writeFileSync(wsStatePath(ws), '---\n' + fm + '\n---\n# state\n');
}

function wsBlueprintState(blueprintName: string, phase: string, index: number, extra = '', ws = 'global'): void {
  wsWriteState(
    'mode: blueprint\n' +
    'blueprint: ' + blueprintName + '\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + Date.now() + '\n' +
    (extra ? extra + '\n' : ''),
    ws
  );
}

function wsReadState(ws = 'global'): any {
  return parseWorkspaceStateSnapshot(fs.readFileSync(wsStatePath(ws), 'utf8'), wsStatePath(ws));
}

function wsHookState(ws = 'global'): any {
  const p = wsHookStatePath(ws);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}

function wsDispatches(ws = 'global'): Record<string, any> {
  return wsHookState(ws).skill_dispatches ?? {};
}

function wsSetHookField(mutate: (state: any) => void, ws = 'global'): void {
  setHookField(mutate, wsOrchestratorDir(ws));
}

function seedWsCompletedRecord(over: Record<string, unknown> = {}): { abs: string; handoff: Record<string, any>; key: string } {
  const h = phaseHandoff('test-pa-worker', 'u1', 'test-adv-offer', { dir: wsOrchestratorDir() });
  writeHandoff(h.abs, h.handoff);
  const key = dispatchKey(h.abs);
  const opened = (wsReadState().phaseEnteredAt ?? 0) + 1;
  wsSetHookField((s) => {
    s.skill_dispatches = s.skill_dispatches || {};
    s.skill_dispatches[key] = {
      session_id: 'session-adv',
      skill: 'test-pa-worker',
      handoff_path: handoffArg(h.abs),
      log_path: h.handoff.outputs.log_path,
      window_key: key,
      opened_at: opened,
      completed_at: opened + 1,
      ...over
    };
  });
  return { abs: h.abs, handoff: h.handoff, key };
}

function writeExtensionSelection(ids: string[], log: Array<Record<string, unknown>>): void {
  const content = fs.readFileSync(wsStatePath(), 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---([\s\S]*)$/);
  if (!match) throw new Error('no frontmatter in ' + wsStatePath());
  const fm = loadYaml(match[1]) as Record<string, unknown>;
  fm.selected_extension_ids = ids;
  fm.extension_selection_log = log;
  fs.writeFileSync(wsStatePath(), '---\n' + dumpYaml(fm) + '---' + match[2]);
}

test('offer-bind: invalid project binding values refuse with state unchanged', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  wsBlueprintState('test-adv-offer', 'u1', 0);
  seedWsCompletedRecord();

  for (const value of ['../x', 'Offer A', '']) {
    const stateBytes = fs.readFileSync(wsStatePath(), 'utf8');
    const rootBytes = fs.readFileSync(statePath(), 'utf8');
    const hookBefore = wsHookState();

    const r = runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: value } });
    expect(r.status).toBe('refused');
    expect(r.message).toContain('BLUEPRINT_BINDING_INVALID');

    expect(fs.readFileSync(wsStatePath(), 'utf8')).toBe(stateBytes);
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(rootBytes);
    expect(wsHookState()).toEqual(hookBefore);
  }
});

test('offer-walk: a walk to completed leaves a receipt with every dispatch path', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  expect(runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-a' } }).status).toBe('entered');

  const m = writeManifest('m-offer.json', [
    { unit_id: 'w1', path: 'w1.txt' },
    { unit_id: 'w2', path: 'w2.txt' }
  ]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'u1', 'test-adv-offer', { manifestPath: manifestRef, units: ['w1'] }, wsOrchestratorDir());
  seedRecord('test-pa-worker', 'u1', 'test-adv-offer', { manifestPath: manifestRef, units: ['w2'], record: { opened_at: wsReadState().phaseEnteredAt + 50 } }, wsOrchestratorDir());

  const close = runDecide({ from: 'u1', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('completed');
  expect(wsReadState().phase).toBe('completed');
  const preRecords = wsDispatches();
  expect(Object.keys(preRecords).length).toBe(2);
  const minOpened = Math.min(...(Object.values(preRecords) as Array<any>).map((d) => d.opened_at));
  const preStepCommits = (wsHookState().step_commits ?? []) as string[];
  expect(preStepCommits).toEqual([]);

  const reEntry = runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-b' } });
  expect(reEntry.status).toBe('entered');
  const expectedPath = path.join(wsOrchestratorDir(), 'walks', 'test-adv-offer', 'offer-a', minOpened + '.json');
  expect(reEntry.receiptPath).toBe(expectedPath);
  expect(fs.existsSync(expectedPath)).toBe(true);

  const receipt = JSON.parse(fs.readFileSync(expectedPath, 'utf8'));
  expect(receipt.schema).toBe('walk-receipt-v1');
  expect(receipt.blueprint).toBe('test-adv-offer');
  expect(receipt.bindings).toEqual({ offer_slug: 'offer-a' });
  expect(receipt.phase).toBe('completed');
  expect(receipt.workflow_state).toBe('ready');
  expect(receipt.finished).toBe(true);
  expect(receipt.step_commits).toEqual(preStepCommits);
  expect(typeof receipt.written_at).toBe('string');
  const receiptKeys = receipt.dispatches.map((d: any) => d.key).sort();
  expect(receiptKeys).toEqual(Object.keys(preRecords).sort());
  for (const [key, record] of Object.entries(preRecords) as Array<[string, any]>) {
    const d = receipt.dispatches.find((x: any) => x.key === key);
    expect(d).toBeDefined();
    expect(d.skill).toBe(record.skill);
    expect(d.handoff_path).toBe(record.handoff_path);
    expect(d.log_path).toBe(record.log_path);
    expect(d.opened_at).toBe(record.opened_at);
    expect(d.completed_at).toBe(record.completed_at);
  }
  expect(wsDispatches()).toEqual({});

  const st = wsReadState();
  expect(st.blueprint).toBe('test-adv-offer');
  expect(st.blueprintBindings.offer_slug).toBe('offer-b');
});

test('offer-walk: an unwritable walks dir refuses entry with state and hook-state unchanged', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  wsBlueprintState('test-adv-offer', 'u1', 0);
  seedWsCompletedRecord();

  const walksDir = path.join(wsOrchestratorDir(), 'walks');
  fs.mkdirSync(walksDir, { recursive: true });
  fs.chmodSync(walksDir, 0o555);
  try {
    const stateBytes = fs.readFileSync(wsStatePath(), 'utf8');
    const rootBytes = fs.readFileSync(statePath(), 'utf8');
    const hookBefore = wsHookState();

    const r = runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-b' } });
    expect(r.status).toBe('refused');
    expect(r.message).toContain('WALK_RECEIPT_WRITE_FAILED');

    expect(fs.readFileSync(wsStatePath(), 'utf8')).toBe(stateBytes);
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(rootBytes);
    expect(wsHookState()).toEqual(hookBefore);
    expect(fs.readdirSync(walksDir)).toEqual([]);
  } finally {
    fs.chmodSync(walksDir, 0o755);
  }
});

test('offer-walk: walking the same slug twice writes a second receipt and keeps the first', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  expect(runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-a' } }).status).toBe('entered');

  const m = writeManifest('m-offer-twice.json', [{ unit_id: 'w1', path: 'w1.txt' }]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'u1', 'test-adv-offer', { manifestPath: manifestRef, units: ['w1'] }, wsOrchestratorDir());
  expect(runDecide({ from: 'u1', manifest: manifestRef }).status).toBe('advanced');
  const pre1 = wsDispatches();
  const firstOpened = Math.min(...(Object.values(pre1) as Array<any>).map((d) => d.opened_at));
  const receipt1 = path.join(wsOrchestratorDir(), 'walks', 'test-adv-offer', 'offer-a', firstOpened + '.json');

  expect(runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-b' } }).status).toBe('entered');
  expect(fs.existsSync(receipt1)).toBe(true);
  const bytes1 = fs.readFileSync(receipt1, 'utf8');
  expect(wsDispatches()).toEqual({});

  // offer-b leaves no records, so this re-entry writes no receipt.
  expect(runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-a' } }).status).toBe('entered');

  seedRecord('test-pa-worker', 'u1', 'test-adv-offer', { manifestPath: manifestRef, units: ['w1'] }, wsOrchestratorDir());
  expect(runDecide({ from: 'u1', manifest: manifestRef }).status).toBe('advanced');
  const pre2 = wsDispatches();
  const secondOpened = Math.min(...(Object.values(pre2) as Array<any>).map((d) => d.opened_at));
  const receipt2 = path.join(wsOrchestratorDir(), 'walks', 'test-adv-offer', 'offer-a', secondOpened + '.json');
  expect(receipt2).not.toBe(receipt1);

  const out = runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-b' } });
  expect(out.status).toBe('entered');
  expect(out.receiptPath).toBe(receipt2);
  expect(fs.existsSync(receipt2)).toBe(true);
  expect(JSON.parse(fs.readFileSync(receipt2, 'utf8')).bindings).toEqual({ offer_slug: 'offer-a' });
  expect(fs.readFileSync(receipt1, 'utf8')).toBe(bytes1);
});

test('offer-walk: re-entry clears the mockup selection while the route fields survive', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  expect(runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-a' } }).status).toBe('entered');

  const content = fs.readFileSync(wsStatePath(), 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---([\s\S]*)$/);
  if (!match) throw new Error('no frontmatter in ' + wsStatePath());
  const seeded = loadYaml(match[1]) as Record<string, unknown>;
  seeded.selected_artifact_path = 'variant-01-bold.html';
  seeded.selected_artifact_hash = 'deadbeef';
  seeded.selection_log = [{ words: 'client picked variant one', date: new Date().toISOString(), source: 'planned' }];
  seeded.retired_designs = [{ path: 'variant-02-bold.html', retired_at: new Date().toISOString() }];
  fs.writeFileSync(wsStatePath(), '---\n' + dumpYaml(seeded) + '---' + match[2]);
  const before = extractFrontmatter(fs.readFileSync(wsStatePath(), 'utf8')) as any;
  expect(before.selected_artifact_path).toBe('variant-01-bold.html');
  expect(before.selection_log).toHaveLength(1);
  expect(before.retired_designs).toHaveLength(1);

  const re = runEnter({ blueprint: 'test-adv-offer', bindings: { offer_slug: 'offer-b' } });
  expect(re.status).toBe('entered');
  const after = extractFrontmatter(fs.readFileSync(wsStatePath(), 'utf8')) as any;
  expect(after.selected_artifact_path).toBeNull();
  expect(after.selected_artifact_hash).toBeNull();
  expect(after.selection_log).toEqual([]);
  expect(after.retired_designs).toEqual([]);
  expect(after.blueprint).toBe('test-adv-offer');
  expect(after.phase).toBe('u1');
  expect(after.current_phase_index).toBe(0);
  expect(after.blueprint_bindings).toEqual({ offer_slug: 'offer-b' });
});

test('offer-walk: re-entry clears extension selection while offers re-resolve unchanged', () => {
  resetAll();
  writeRootWorkspaceSentinel();
  expect(runEnter({ blueprint: 'test-adv-offer-ext', bindings: { offer_slug: 'offer-a' } }).status).toBe('entered');

  writeExtensionSelection(['fixture-extension-proof'], [
    { action: 'add', extension_id: 'fixture-extension-proof', recorded_at: new Date().toISOString() }
  ]);
  const before = extractFrontmatter(fs.readFileSync(wsStatePath(), 'utf8')) as any;
  expect(before.selected_extension_ids).toEqual(['fixture-extension-proof']);
  expect(before.extension_selection_log).toHaveLength(1);

  const re = runEnter({ blueprint: 'test-adv-offer-ext', bindings: { offer_slug: 'offer-b' } });
  expect(re.status).toBe('entered');
  const after = extractFrontmatter(fs.readFileSync(wsStatePath(), 'utf8')) as any;
  expect(after.selected_extension_ids).toEqual([]);
  expect(after.extension_selection_log).toEqual([]);

  const content = (readBlueprint('test-adv-offer-ext') as any).content;
  const blueprintFm = extractFrontmatter(content) as any;
  const registry = readExtensionRegistry(TEMP_ROOT);
  expect(registry.findings).toEqual([]);
  const descriptions = new Map<string, string>(
    registry.extensions.map((e: any) => [e.id, e.manifest.description])
  );
  const offers = (blueprintFm.extension_points as Array<any>).map((point) => ({
    after_phase: point.after_phase,
    offers: (point.extension_ids as string[]).map((id) => ({
      extension_id: id,
      description: descriptions.get(id)
    }))
  }));
  expect(offers).toEqual([{
    after_phase: 'u1',
    offers: [{
      extension_id: 'fixture-extension-proof',
      description: 'Fixture proof that an extension inserts a phase boundary and contributes to a target phase under framework:verify.'
    }]
  }]);
});

// ============================================================================
// Admission and residue acceptance (seeded dispositions)
// ============================================================================

test('admission: a second blueprint dispatch on an unfinished window key is refused', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const h = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(h.abs, h.handoff);
  const identity = { sessionId: 'session-adv', skillName: 'test-pa-worker' };
  openDeclaredOutputAuthority(handoffArg(h.abs), h.handoff, identity);
  expect(() => openDeclaredOutputAuthority(handoffArg(h.abs), h.handoff, identity)).toThrow(/unfinished dispatch record/);
  const rec = dispatches()[dispatchKey(h.abs)];
  expect(rec).toBeDefined();
  expect(rec.completed_at).toBeUndefined();
});

test('admission: an unfinished record from an ended session is reclaimed', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const h = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(h.abs, h.handoff);
  const transcript = path.join(TEMP_ROOT, 'dead-session.jsonl');
  fs.writeFileSync(transcript, JSON.stringify({ type: 'assistant' }) + '\n' + JSON.stringify({ type: 'cost-state' }) + '\n');
  openDeclaredOutputAuthority(handoffArg(h.abs), h.handoff, {
    sessionId: 'session-dead', skillName: 'test-pa-worker', callerTranscriptPath: transcript
  });
  openDeclaredOutputAuthority(handoffArg(h.abs), h.handoff, {
    sessionId: 'session-retry', skillName: 'test-pa-worker'
  });
  const rec = dispatches()[dispatchKey(h.abs)];
  expect(rec.session_id).toBe('session-retry');
  expect(rec.completed_at).toBeUndefined();
});

test('admission: an unfinished record from a live session still refuses', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const h = phaseHandoff('test-pa-worker', 'a1', 'test-adv-basic');
  writeHandoff(h.abs, h.handoff);
  const transcript = path.join(TEMP_ROOT, 'live-session.jsonl');
  fs.writeFileSync(transcript, JSON.stringify({ type: 'assistant' }) + '\n');
  openDeclaredOutputAuthority(handoffArg(h.abs), h.handoff, {
    sessionId: 'session-live', skillName: 'test-pa-worker', callerTranscriptPath: transcript
  });
  expect(() => openDeclaredOutputAuthority(handoffArg(h.abs), h.handoff, {
    sessionId: 'session-retry', skillName: 'test-pa-worker'
  })).toThrow(/unfinished dispatch record/);
});

test('accept: failed manifest record closes after acceptance without a superseding dispatch', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-acc.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const failed = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    facts: [{ unit_id: 'u1', result: 'not_run' }],
    record: { failure_evidence: 'residue coverage in log' }
  });

  const blocked = runDecide({ from: 'units', manifest: manifestRef });
  expect(blocked.status).toBe('refused');
  expect(blocked.message).toContain('coverage incomplete');

  // Checker problem bound to u1 in this manifest: accepting it covers the
  // unit's obligation for this request.
  const { readOutcomes } = require('../../skills/_shared/scripts/unit-outcomes');
  const store = readOutcomes(path.dirname(m));
  const request = Object.values(store.requests)[0] as any;
  const requestId = Object.keys(store.requests)[0];
  const unitRecord = request.units['u1'] as any;
  const problem = seedTriageProblem({
    kind: 'checker',
    location: 'checker:u1-check:f-1',
    obligation: 'u1',
    dispatch: failed.key,
    bindings: {
      artifacts: {},
      evaluator: {
        manifest_path: manifestRef.replace(/^\//, ''),
        request_id: requestId,
        unit_ids: ['u1'],
        unit_revisions: { u1: { attempt_id: unitRecord.attempt_id, input_revision: unitRecord.input_revision } }
      }
    }
  });
  acceptProblem(problem.problem_id, 'units');

  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('review');
  expect(readState().phase).toBe('review');
});

test('B-F3: retired findings and replaced breaks do not veto an accepted replacement at close', () => {
  for (const history of ['retired-checker', 'replaced-break'] as const) {
    resetAll();
    blueprintState('test-adv-basic', 'a1', 0);
    const failed = seedRecord('test-pa-worker', 'a1', 'test-adv-basic', { record: { failure_evidence: 'verification gate failed: g1' } });
    if (history === 'retired-checker') {
      seedTriageProblem({ kind: 'checker', phase: 'a1', dispatch: failed.key, location: 'checker:g1:old', retired_at: Date.now() });
    } else {
      const { writeHardBreakFact, hardBreakProblem, applyTriageProblems } = require('../infrastructure/hook-state-core');
      mutateHookStateStrict((state: any) => {
        const fact = { category: 'execution-failure', detail: 'old run broke', phase: 'a1', dispatch: failed.key };
        const key: string = writeHardBreakFact(state, 'execution', fact);
        applyTriageProblems(state, [hardBreakProblem('execution', fact, key)]);
        state.hard_breaks[key].recorded_at = state.skill_dispatches[failed.key].opened_at;
      });
    }
    const current = seedTriageProblem({ kind: 'checker', phase: 'a1', dispatch: failed.key, location: 'checker:g1:new' });
    acceptProblem(current.problem_id, 'a1');
    if (history === 'replaced-break') {
      expect(runDecide({ from: 'a1' }).status).toBe('refused');
      mutateHookStateStrict((state: any) => {
        state.skill_dispatches[failed.key].opened_at += 10;
        state.skill_dispatches[failed.key].completed_at += 20;
      });
    }
    expect(runDecide({ from: 'a1' }).status).toBe('advanced');
  }
});

test('accept: failed plain-phase record closes after acceptance', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const failed = seedRecord('test-pa-worker', 'a1', 'test-adv-basic', { record: { failure_evidence: 'gate crashed' } });

  const refused = runDecide({ from: 'a1' });
  expect(refused.status).toBe('refused');
  expect(refused.message).toContain('neither superseded nor accepted');

  const problem = seedTriageProblem({
    kind: 'checker',
    phase: 'a1',
    dispatch: failed.key,
    location: 'checker:solo-check:f-1',
    obligation: 'a1 gate'
  });
  acceptProblem(problem.problem_id, 'a1');

  const close = runDecide({ from: 'a1' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('ax');
  expect(readState().phase).toBe('ax');
});

test('accept: failed gate record closes after acceptance with a bound repairs.json', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const g = seedRecord('test-pa-worker', 'review', 'test-adv-par', {
    reportDir: '/.spec/testing/gates/acc-g',
    record: { failure_evidence: 'gate crashed' }
  });
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/acc-g'), g.handoff.id, [], 'test-adv-par');

  const refused = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(refused.status).toBe('refused');
  expect(refused.message).toContain('failure_evidence');

  const problem = seedTriageProblem({
    kind: 'checker',
    phase: 'review',
    dispatch: g.key,
    location: 'checker:gate-check:f-1',
    obligation: 'review gate'
  });
  acceptProblem(problem.problem_id, 'review');

  const close = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('done');
});

// ============================================================================
// Hook-side cohort completions through processProgression
// ============================================================================

const { processProgression } = require('../posttool/posttool-core');

function hookCompletion(blueprintName: string, phaseName: string, logPath = '/.spec/testing/logs/test-pa-worker/2026-11-12-hook.md'): any {
  const statePathNow = statePath();
  const content = fs.readFileSync(statePathNow, 'utf8');
  const snapshot = parseWorkspaceStateSnapshot(content, statePathNow);
  const phases = parseBlueprintPhases(blueprintName);
  if (snapshot === null || phases === null) throw new Error('state snapshot or blueprint phases failed to parse');
  const phaseIndex = phases.findIndex((p: any) => p.name === phaseName);
  processProgression({
    skillName: 'test-pa-worker',
    logPath,
    mode: 'blueprint',
    blueprintName,
    phaseName,
    phaseIndex,
    phaseResolution: { status: 'resolved', blueprint: blueprintName, phases, selectionFingerprint: 'test' },
    phaseSnapshot: snapshot,
    phaseStateContent: content,
    opened_at: (snapshot.phaseEnteredAt ?? 0) + 1,
    verificationDisposition: 'skip'
  });
}

test('hook completion of a non-parallelizable cohort member records the tracker; the second member completes the slot', () => {
  resetAll();
  blueprintState('test-adv-cohort2', 'c1', 0);

  hookCompletion('test-adv-cohort2', 'c1');
  const tracker = hookState().cohort_tracker;
  expect(tracker).toBeDefined();
  expect(tracker.completed).toEqual(['c1']);
  expect(readState().currentPhaseIndex).toBe(0);

  hookCompletion('test-adv-cohort2', 'c2');
  expect(hookState().cohort_tracker).toBeUndefined();
  const st = readState();
  expect(st.phase).toBe('after');
  expect(st.currentPhaseIndex).toBe(2);
});

test('mixed cohort slot: ordinary completion first, then the parallelizable member closes once via decide', () => {
  resetAll();
  writeBlueprint('test-adv-cohort3.md', [
    'blueprint: test-adv-cohort3',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: m1',
    '    skill: test-pa-worker',
    '    parallel-with: m2',
    '  - name: m2',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    parallel-with: m1',
    '  - name: after',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  blueprintState('test-adv-cohort3', 'm1', 0);

  hookCompletion('test-adv-cohort3', 'm1');
  const tracker = hookState().cohort_tracker;
  expect(tracker).toBeDefined();
  expect(tracker.completed).toEqual(['m1']);

  const m = writeManifest('m-mixed-a.json', [{ unit_id: 'w1', path: 'w1.txt' }]);
  seedRecord('test-pa-worker', 'm2', 'test-adv-cohort3', { manifestPath: specRef(m), units: ['w1'] });
  expect(readState().currentPhaseIndex).toBe(0);
  expect(hookState().cohort_tracker.completed).toEqual(['m1']);

  const close = runDecide({ from: 'm2', manifest: specRef(m) });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('after');
  expect(readState().phase).toBe('after');
  expect(hookState().cohort_tracker).toBeUndefined();

  const again = runDecide({ from: 'm2', manifest: specRef(m) });
  expect(again.status).toBe('already-left');
});

// ============================================================================
// reconcileChecked: checked reconcile of a stale phase tuple (phase-reconcile)
// ============================================================================

test('reconcile realigns a stale index to the saved phase name and keeps the entry time', () => {
  resetAll();
  writeState('mode: blueprint\nblueprint: test-adv-basic\nphase: a3\ncurrent_phase_index: 1\nphase_entered_at: 1000\n');
  const outcome = runReconcile();
  expect(outcome.status).toBe('realigned');
  const st = readState();
  expect(st.phase).toBe('a3');
  expect(st.currentPhaseIndex).toBe(3);
  expect(st.phaseEnteredAt).toBe(1000);
});

test('reconcile realigned walk closes through the usual path once its work completes', () => {
  resetAll();
  blueprintState('test-adv-plain', 'p2', 0);
  const outcome = runReconcile();
  expect(outcome.status).toBe('realigned');
  expect(readState().currentPhaseIndex).toBe(1);
  expect(readState().phaseEnteredAt).toBeGreaterThan(0);

  seedRecord('test-pa-worker', 'p2', 'test-adv-plain');
  const close = runDecide({ from: 'p2' });
  expect(close.status).toBe('advanced');
  expect(readState().phase).toBe('completed');
});

test('reconcile remaps gate index, cohort slot index and keeps recorded outcomes', () => {
  resetAll();
  blueprintState('test-adv-cohort2', 'c1', 2);
  const enteredAt = readState().phaseEnteredAt;
  const outcomeKey = 'test-adv-cohort2:1:c1:777';
  setHookField((s) => {
    s.checkpoint_gate = {
      blueprint: 'test-adv-cohort2', phase: 'c1', phaseIndex: 1, skill: 'manual',
      scope: null, status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null,
      phase_entered_at: enteredAt
    };
    s.cohort_tracker = {
      slotIndex: 1, phases: ['c1', 'c2'], completed: ['c1'],
      blueprint: 'test-adv-cohort2', set_at: Date.now()
    };
    s.checkpoint_outcomes = {};
    s.checkpoint_outcomes[outcomeKey] = {
      blueprint: 'test-adv-cohort2', phase: 'c1', phaseIndex: 1,
      outcome: 'skipped', origin: 'user-command', resolvedAt: 777
    };
  });

  const outcome = runReconcile();
  expect(outcome.status).toBe('realigned');
  const hs = hookState();
  expect(hs.checkpoint_gate.phaseIndex).toBe(0);
  expect(hs.checkpoint_gate.phase).toBe('c1');
  expect(hs.cohort_tracker.slotIndex).toBe(0);
  expect(hs.cohort_tracker.phases).toEqual(['c1', 'c2']);
  expect(hs.checkpoint_outcomes[outcomeKey]).toEqual({
    blueprint: 'test-adv-cohort2', phase: 'c1', phaseIndex: 1,
    outcome: 'skipped', origin: 'user-command', resolvedAt: 777
  });
});

test('reconcile refuses a saved phase name absent from the effective sequence and writes nothing', () => {
  resetAll();
  blueprintState('test-adv-basic', 'ghost', 0);
  const stateBytes = fs.readFileSync(statePath(), 'utf8');
  const hookBefore = hookState();

  const outcome = runReconcile();
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('ghost');
  expect(outcome.message).toContain('a1');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(stateBytes);
  expect(hookState()).toEqual(hookBefore);
});

test('reconcile refuses a saved phase name the sequence holds twice', () => {
  resetAll();
  blueprintState('test-adv-dup', 'dup', 0);
  const stateBytes = fs.readFileSync(statePath(), 'utf8');
  const hookBefore = hookState();

  const outcome = runReconcile();
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('dup');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(stateBytes);
  expect(hookState()).toEqual(hookBefore);
});

test('reconcile with no entry time starts a fresh entry; pre-entry records do not close the phase', () => {
  resetAll();
  writeState('mode: blueprint\nblueprint: test-adv-plain\nphase: p2\ncurrent_phase_index: 0\n');
  // A completed record, a gate run and a residue acceptance all predate the
  // fresh entry this reconcile is about to write.
  const h = phaseHandoff('test-pa-worker', 'p2', 'test-adv-plain');
  writeHandoff(h.abs, h.handoff);
  const key = dispatchKey(h.abs);
  setHookField((s) => {
    s.skill_dispatches = {};
    s.skill_dispatches[key] = {
      session_id: 'session-adv', skill: 'test-pa-worker',
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: 10, completed_at: 20
    };
    s.gate_runs = { 'test-pa-worker::lint::p2': { skill: 'test-pa-worker', gateId: 'lint', phase: 'p2', at: 15, artifacts: {} } };
    s.residue_acceptances = {
      'acc-1': { problem_id: 'p-1', operator_words: 'ok', recommendation: 'fix', evidence_revision: 'r1', operator: 'op', date: 'd', phase: 'p2', entered_at: null }
    };
  });

  const before = Date.now();
  const outcome = runReconcile();
  expect(outcome.status).toBe('realigned');
  expect(outcome.freshEntry).toBe(true);
  const st = readState();
  expect(st.currentPhaseIndex).toBe(1);
  expect(st.phaseEnteredAt).toBeGreaterThanOrEqual(before);

  // The pre-entry completion, gate run and acceptance do not close the phase.
  const early = runDecide({ from: 'p2' });
  expect(early.status).toBe('refused');

  // Work done and verified again in the fresh entry closes it.
  seedRecord('test-pa-worker', 'p2', 'test-adv-plain');
  const close = runDecide({ from: 'p2' });
  expect(close.status).toBe('advanced');
  expect(readState().phase).toBe('completed');
});

test('reconcile fresh cohort entry waits for every member to complete again', () => {
  resetAll();
  writeState('mode: blueprint\nblueprint: test-adv-cohort2\nphase: c1\ncurrent_phase_index: 2\n');
  seedRecord('test-pa-worker', 'c2', 'test-adv-cohort2', {
    record: { opened_at: 10, completed_at: 20 }
  });
  setHookField((s) => {
    s.cohort_tracker = {
      slotIndex: 1, phases: ['c1', 'c2'], completed: ['c2'],
      blueprint: 'test-adv-cohort2', set_at: 20
    };
  });
  const recordsBefore = hookState().skill_dispatches;

  expect(runReconcile().status).toBe('realigned');
  expect(hookState().skill_dispatches).toEqual(recordsBefore);
  seedRecord('test-pa-worker', 'c1', 'test-adv-cohort2');
  expect(runDecide({ from: 'c1' }).status).toBe('cohort-waiting');
  expect(readState().phase).toBe('c1');

  seedRecord('test-pa-worker', 'c2', 'test-adv-cohort2');
  expect(runDecide({ from: 'c2' }).status).toBe('advanced');
  expect(readState().phase).toBe('after');
});

test('reconcile fresh entry refuses while an unfinished record for the phase is open', () => {
  resetAll();
  writeState('mode: blueprint\nblueprint: test-adv-plain\nphase: p2\ncurrent_phase_index: 0\n');
  const h = phaseHandoff('test-pa-worker', 'p2', 'test-adv-plain');
  writeHandoff(h.abs, h.handoff);
  const key = dispatchKey(h.abs);
  setHookField((s) => {
    s.skill_dispatches = {};
    s.skill_dispatches[key] = {
      session_id: 'session-adv', skill: 'test-pa-worker',
      handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
      window_key: key, opened_at: 10
    };
  });
  const stateBytes = fs.readFileSync(statePath(), 'utf8');
  const hookBefore = hookState();

  const outcome = runReconcile();
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain(key);
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(stateBytes);
  expect(hookState()).toEqual(hookBefore);
});

test('reconcile arms a missing manual checkpoint gate and operator approval advances', () => {
  resetAll();
  blueprintState('test-adv-manual', 'intake', 1);
  const outcome = runReconcile();
  expect(outcome.status).toBe('realigned');
  expect(readState().currentPhaseIndex).toBe(0);
  const gate = hookState().checkpoint_gate;
  expect(gate).toBeDefined();
  expect(gate.phase).toBe('intake');
  expect(gate.phaseIndex).toBe(0);
  expect(gate.status).toBe('awaiting_user');

  const approval = runApprove();
  expect(approval.status).toBe('resolved');
  expect(readState().phase).toBe('work');
});

test('reconcile keeps dispatch records through index fix and fresh entry', () => {
  resetAll();
  writeState('mode: blueprint\nblueprint: test-adv-plain\nphase: p2\ncurrent_phase_index: 0\n');
  const h = phaseHandoff('test-pa-worker', 'p2', 'test-adv-plain');
  writeHandoff(h.abs, h.handoff);
  const key = dispatchKey(h.abs);
  const record = {
    session_id: 'session-adv', skill: 'test-pa-worker',
    handoff_path: handoffArg(h.abs), log_path: h.handoff.outputs.log_path,
    window_key: key, opened_at: 10, completed_at: 20
  };
  setHookField((s) => {
    s.skill_dispatches = {};
    s.skill_dispatches[key] = record;
  });

  const outcome = runReconcile();
  expect(outcome.status).toBe('realigned');
  expect(hookState().skill_dispatches[key]).toEqual(record);
});

test('reconcile on a consistent walk changes nothing', () => {
  resetAll();
  blueprintState('test-adv-cohort2', 'c1', 0);
  const enteredAt = readState().phaseEnteredAt;
  setHookField((s) => {
    s.checkpoint_gate = {
      blueprint: 'test-adv-cohort2', phase: 'c1', phaseIndex: 0, skill: 'manual',
      scope: null, status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null,
      phase_entered_at: enteredAt
    };
    s.cohort_tracker = {
      slotIndex: 0, phases: ['c1', 'c2'], completed: ['c1'],
      blueprint: 'test-adv-cohort2', set_at: Date.now()
    };
  });
  const stateBytes = fs.readFileSync(statePath(), 'utf8');
  const hookBefore = hookState();

  const outcome = runReconcile();
  expect(outcome.status).toBe('noop');
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(stateBytes);
  expect(hookState()).toEqual(hookBefore);
});

test('checkpoint approval on a stale tuple names the reconcile operation', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a3', 0);
  const enteredAt = readState().phaseEnteredAt;
  setHookField((s) => {
    s.checkpoint_gate = {
      blueprint: 'test-adv-basic', phase: 'a3', phaseIndex: 3, skill: 'manual',
      scope: null, status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null,
      phase_entered_at: enteredAt
    };
  });
  const resolution = runApproveRefusing();
  expect(resolution.status).toBe('invalid-gate');
  expect(resolution.message).toContain('reconcile-phase');
});

test('reconcile realigns the shipped local-business-website #240 case in its workspace', () => {
  resetAll();
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workspaces', 'website'),
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'website'),
    { recursive: true }
  );
  writeRootWorkspaceSentinel('website');
  const websiteDir = path.join(TEST_SPEC_ROOT, 'workspaces', 'website', 'orchestrator');
  fs.mkdirSync(websiteDir, { recursive: true });
  const websiteStatePath = path.join(websiteDir, 'state.md');
  fs.writeFileSync(websiteStatePath, '---\nmode: blueprint\nblueprint: local-business-website\nphase: development-page-assembly-finalize\ncurrent_phase_index: 32\nphase_entered_at: 1000\nselected_extension_ids: []\n---\n# state\n');
  resetWorkspaceCache();

  const outcome = runReconcile();
  expect(outcome.status).toBe('realigned');
  const st = parseWorkspaceStateSnapshot(fs.readFileSync(websiteStatePath, 'utf8'), websiteStatePath);
  const phases = parseBlueprintPhases('local-business-website');
  if (st === null || phases === null) throw new Error('state snapshot or blueprint phases failed to parse');
  expect(st.phase).toBe('development-page-assembly-finalize');
  expect(st.currentPhaseIndex).toBe(phases.findIndex((p: any) => p.name === 'development-page-assembly-finalize'));
  expect(st.currentPhaseIndex).toBeGreaterThan(32);
  expect(st.phaseEnteredAt).toBe(1000);
});

test('mixed cohort slot: the parallelizable member hook completion writes no tracker', () => {
  resetAll();
  writeBlueprint('test-adv-cohort3.md', [
    'blueprint: test-adv-cohort3',
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: m1',
    '    skill: test-pa-worker',
    '    parallel-with: m2',
    '  - name: m2',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '    parallel-with: m1',
    '  - name: after',
    '    skill: test-pa-worker',
    ''
  ].join('\n'));
  blueprintState('test-adv-cohort3', 'm1', 0);
  const m = writeManifest('m-mixed-b.json', [{ unit_id: 'w1', path: 'w1.txt' }]);
  seedRecord('test-pa-worker', 'm2', 'test-adv-cohort3', { manifestPath: specRef(m), units: ['w1'] });

  hookCompletion('test-adv-cohort3', 'm2');
  expect(hookState().cohort_tracker).toBeUndefined();
  expect(readState().currentPhaseIndex).toBe(0);

  hookCompletion('test-adv-cohort3', 'm1');
  expect(hookState().cohort_tracker.completed).toEqual(['m1']);

  const close = runDecide({ from: 'm2', manifest: specRef(m) });
  expect(close.status).toBe('advanced');
  expect(readState().phase).toBe('after');
  const again = runDecide({ from: 'm2', manifest: specRef(m) });
  expect(again.status).toBe('already-left');
});

// ============================================================================
// Denied-dispatch retirement at phase close (denied-dispatch leaf,
// criteria 2, 3, 5, 6, 7): a record whose calling transcript stamps its
// tool_result with an accepted toolDenialKind retires to not-started attempt
// evidence before the unfinished-record refusal, and covers no unit.
// ============================================================================

const DENIED_FIXTURES = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'denied-dispatch');
const P5_SESSION = '9151efcd-9fc8-46c2-91d4-5dda663d5abb';
const P5_TOOL_USE = 'toolu_01WN9aBE9Ghrka3suZGEC9Jc';
const P8_SESSION = '1fdf667c-bbc7-4c86-8990-41f74dcaf31f';
const P8_TOOL_USE = 'toolu_011nAZ5FDkat4KFphqE3BNss';

interface DeniedSeed {
  fixture?: string;
  session?: string;
  toolUse?: string;
  record?: Record<string, unknown>;
}

// A TranscriptPosition binding a transcript at byte 0, standing in for the
// admission stamp on seeded records.
function positionAt(filePath: string, byte: number): Record<string, unknown> {
  const st = fs.statSync(filePath);
  return { path: filePath, byte, dev: st.dev, ino: st.ino };
}

// An unfinished dispatch record with caller fields and a calling transcript
// that stamps its tool_result with toolDenialKind, as admission wrote them
// before the host denied the call. fixtures default to p5 (permission-rule).
function seedDeniedRecord(
  phase: string,
  blueprintName: string,
  opts: HandoffOpts & DeniedSeed = {}
): { abs: string; handoff: Record<string, any>; key: string } {
  const transcript = path.join(DENIED_FIXTURES, opts.fixture ?? 'p5-main.jsonl');
  return seedRecord('test-pa-worker', phase, blueprintName, {
    ...opts,
    record: {
      session_id: opts.session ?? P5_SESSION,
      tool_use_id: opts.toolUse ?? P5_TOOL_USE,
      caller_transcript_path: transcript,
      completed_at: undefined,
      scan_position: positionAt(transcript, 0),
      ...(opts.record ?? {})
    }
  });
}

test('decide advances a close once a denied record retires to not-started evidence', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-denied.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const denied = seedDeniedRecord('units', 'test-adv-par');
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
  setHookField((s) => {
    s.active_declared_output_windows = {
      [denied.key]: { handoff_path: denied.key, exact_paths: [], directory_roots: [], opened_at: 1, expires_at: Date.now() + 60000 }
    };
    s.slot_dispatches = {
      [P5_SESSION + ':meta-batch-slot-1']: { session_id: P5_SESSION, slot: 'meta-batch-slot-1', worker: 'w', handoff_path: denied.key, tool_use_id: P5_TOOL_USE, claimed_at: 1 }
    };
  });

  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('advanced');
  const state = hookState();
  const attempts = Object.values(state.attempt_records ?? {}) as Array<Record<string, any>>;
  const retired = attempts.find((attempt) => attempt.dispatch_id === denied.key);
  expect(retired, 'denied attempt leaves with the phase').toBeUndefined();
  expect(state.skill_dispatches?.[denied.key], 'denied record retired').toBeUndefined();
  expect(state.active_declared_output_windows?.[denied.key], 'window released').toBeUndefined();
  expect(state.slot_dispatches?.[P5_SESSION + ':meta-batch-slot-1'], 'claim released').toBeUndefined();
});

test('decide refuses uncovered units when the denied record is the only one that carried them', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-denied-units.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]);
  seedDeniedRecord('units', 'test-adv-par', {
    record: {},
    manifestPath: undefined,
    units: ['u2']
  });
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });

  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('u2');
  const attempts = Object.values(hookState().attempt_records ?? {}) as Array<Record<string, any>>;
  expect(attempts.some((a) => a.not_started === 'denied'), 'denied attempt retired, supplying no coverage').toBe(true);
});

test('each accepted denial kind retires the record at close', () => {
  const kinds: { fixture: string; session: string; toolUse: string; kind: string }[] = [
    { fixture: 'p5-main.jsonl', session: P5_SESSION, toolUse: P5_TOOL_USE, kind: 'permission-rule' },
    { fixture: 'p8-main.jsonl', session: P8_SESSION, toolUse: P8_TOOL_USE, kind: 'user-rejected' },
    { fixture: 'automode-blocked.jsonl', session: 'sess-denial', toolUse: 'tu-x', kind: 'automode-blocked' },
    { fixture: 'automode-unavailable.jsonl', session: 'sess-denial', toolUse: 'tu-x', kind: 'automode-unavailable' },
    { fixture: 'automode-parsing-error.jsonl', session: 'sess-denial', toolUse: 'tu-x', kind: 'automode-parsing-error' }
  ];
  for (const probe of kinds) {
    resetAll();
    blueprintState('test-adv-par', 'units', 0);
    const m = writeManifest('m-kind-' + probe.kind + '.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
    const denied = seedDeniedRecord('units', 'test-adv-par', {
      fixture: probe.fixture,
      session: probe.session,
      toolUse: probe.toolUse,
      record: {}
    });
    seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
    const outcome = runDecide({ from: 'units', manifest: specRef(m) });
    expect(outcome.status, probe.kind + ' retires: ' + outcome.message).toBe('advanced');
    const attempts = Object.values(hookState().attempt_records ?? {}) as Array<Record<string, any>>;
    expect(attempts.some((a) => a.dispatch_id === denied.key), probe.kind + ' leaves with the phase').toBe(false);
  }
});

test('decide keeps interrupted, cancelled and unstamped records: they still refuse the close', () => {
  const cases: { fixture: string; toolUse: string; label: string }[] = [
    { fixture: 'interrupted.jsonl', toolUse: 'tu-x', label: 'interrupted' },
    { fixture: 'cancelled.jsonl', toolUse: 'tu-x', label: 'cancelled' },
    { fixture: 'unstamped-error.jsonl', toolUse: 'tu-x', label: 'execution error with no stamp' },
    { fixture: 'p5-main.jsonl', toolUse: P5_TOOL_USE, label: 'claimed record with a stamp' }
  ];
  for (const probe of cases) {
    resetAll();
    blueprintState('test-adv-par', 'units', 0);
    const m = writeManifest('m-keep-' + probe.label.replace(/\W/g, '-') + '.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
    const record = seedDeniedRecord('units', 'test-adv-par', {
      fixture: probe.fixture,
      session: probe.toolUse === 'tu-x' ? 'sess-denial' : P5_SESSION,
      toolUse: probe.toolUse,
      record: probe.label === 'claimed record with a stamp' ? { claimed_at: Date.now() - 100 } : {}
    });
    seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
    const outcome = runDecide({ from: 'units', manifest: specRef(m) });
    expect(outcome.status, probe.label + ' keeps refusing').toBe('refused');
    expect(outcome.message).toContain('unfinished dispatch records');
    expect(hookState().skill_dispatches?.[record.key], probe.label + ' record kept').toBeDefined();
  }
});

test('a stamped record holding a receipt, claim or completion is kept and reported as a conflict', () => {
  for (const receipt of [{ forked: true, agent_id: 'agent-x' }, { claimed_at: Date.now() - 50 }, { forked: false }]) {
    resetAll();
    blueprintState('test-adv-par', 'units', 0);
    const m = writeManifest('m-conflict-' + Object.keys(receipt).join('-') + '.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
    const denied = seedDeniedRecord('units', 'test-adv-par', { record: receipt });
    seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });
    const outcome = runDecide({ from: 'units', manifest: specRef(m) });
    expect(outcome.status, 'conflict ' + JSON.stringify(receipt) + ' refuses').toBe('refused');
    expect(outcome.message).toContain(denied.key);
    expect(outcome.message).toContain('denial-conflict');
    expect(hookState().skill_dispatches?.[denied.key], 'conflict record kept').toBeDefined();
    const attempts = Object.values(hookState().attempt_records ?? {}) as Array<Record<string, any>>;
    expect(attempts.some((a) => a.dispatch_id === denied.key), 'conflict never retired').toBe(false);
  }
});

test('a stamped record holding only a completion is kept and reported as a conflict', () => {
  const { reconcileDeniedDispatchesInState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const denied = seedDeniedRecord('units', 'test-adv-par', { record: { completed_at: Date.now() - 50 } });

  const report = mutateHookStateStrict((state: Record<string, any>) => reconcileDeniedDispatchesInState(state, collectDeniedDispatches()));
  expect(report.conflicts, 'completed record reported as conflict').toEqual([{ key: denied.key, kind: 'permission-rule' }]);
  expect(report.retired, 'completed record never retired').toBe(0);
  const state = hookState();
  expect(state.skill_dispatches?.[denied.key], 'completed conflict record stays live').toBeDefined();
  const attempts = Object.values(state.attempt_records ?? {}) as Array<Record<string, any>>;
  expect(attempts.some((a) => a.dispatch_id === denied.key), 'no not-started attempt created').toBe(false);
});

test('retirement never touches another session\'s record or a later attempt of the same handoff', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-identity.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const denied = seedDeniedRecord('units', 'test-adv-par', { record: {} });
  // Same tool_use_id, different session: the stamp does not retire it.
  const foreign = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    record: {
      session_id: 'sess-foreign',
      tool_use_id: P5_TOOL_USE,
      caller_transcript_path: path.join(DENIED_FIXTURES, 'p5-main.jsonl'),
      completed_at: undefined,
      scan_position: positionAt(path.join(DENIED_FIXTURES, 'p5-main.jsonl'), 0)
    }
  });
  // Later attempt of the same handoff shape: its own tool_use_id is unstamped.
  const later = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    record: {
      tool_use_id: 'tu-later-attempt',
      caller_transcript_path: path.join(DENIED_FIXTURES, 'p5-main.jsonl'),
      completed_at: undefined,
      scan_position: positionAt(path.join(DENIED_FIXTURES, 'p5-main.jsonl'), 0)
    }
  });
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(m), units: ['u1'] });

  runDecide({ from: 'units', manifest: specRef(m) });
  const state = hookState();
  expect(state.skill_dispatches?.[foreign.key]?.tool_use_id, 'foreign-session record untouched').toBe(P5_TOOL_USE);
  expect(state.skill_dispatches?.[later.key]?.tool_use_id, 'later attempt untouched').toBe('tu-later-attempt');
  const attempts = Object.values(state.attempt_records ?? {}) as Array<Record<string, any>>;
  expect(attempts.find((a) => a.dispatch_id === denied.key)?.not_started, 'only the denied attempt retired').toBe('denied');
  expect(attempts.some((a) => a.dispatch_id === foreign.key || a.dispatch_id === later.key), 'no other record preserved').toBe(false);
});

// ============================================================================
// completion-replay: close refusals name the replay command (completion-replay)
//
// Every phase-close refusal on a failed, deferred or suspended record names
// recheck-completion.ts with that attempt's exact selector; a suspended
// record also names its worker as still running.
// ============================================================================

test('replay: decide names the replay command with the selector on an unfinished record', () => {
  resetAll();
  blueprintState('test-adv-plain', 'p1', 0);
  seedRecord('test-pa-worker', 'p1', 'test-adv-plain');
  const unfinished = seedRecord('test-pa-worker', 'p1', 'test-adv-plain',
    { record: { completed_at: undefined, tool_use_id: 'tu-replay-1' } });
  const record = dispatches()[unfinished.key];

  const outcome = runDecide({ from: 'p1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('recheck-completion.ts');
  expect(outcome.message).toContain('--session session-adv');
  expect(outcome.message).toContain('--window ' + unfinished.key);
  expect(outcome.message).toContain('--opened_at ' + record.opened_at);
});

test('replay: decide names the replay command on a failed record', () => {
  resetAll();
  blueprintState('test-adv-plain', 'p1', 0);
  seedRecord('test-pa-worker', 'p1', 'test-adv-plain');
  const failed = seedRecord('test-pa-worker', 'p1', 'test-adv-plain',
    { record: { failure_evidence: 'worker signal: HALT: MISSING_INPUT', tool_use_id: 'tu-replay-2' } });
  const record = dispatches()[failed.key];

  const outcome = runDecide({ from: 'p1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('failed record');
  expect(outcome.message).toContain('recheck-completion.ts');
  expect(outcome.message).toContain('--opened_at ' + record.opened_at);
});

test('replay: decide names the worker as still running on a suspended record', () => {
  resetAll();
  blueprintState('test-adv-plain', 'p1', 0);
  seedRecord('test-pa-worker', 'p1', 'test-adv-plain');
  const suspended = seedRecord('test-pa-worker', 'p1', 'test-adv-plain',
    { record: { completed_at: undefined, agent_id: 'agent-susp', suspended_stop: { at: Date.now(), conditions: [] } } });

  const outcome = runDecide({ from: 'p1' });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('agent-susp');
  expect(outcome.message).toContain('still running');
  expect(outcome.message).toContain('recheck-completion.ts');
});

test('replay: decide names the replay command on deferred progression and effort failure refusals', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const m = writeManifest('m-replay-signals.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const seeded = seedRecord('test-pa-worker', 'units', 'test-adv-par',
    { manifestPath: specRef(m), units: ['u1'], record: { tool_use_id: 'tu-replay-3', completed_at: undefined } });
  const record = dispatches()[seeded.key];
  setHookField((s: any) => {
    s.deferred_progressions = s.deferred_progressions || {};
    s.deferred_progressions['session-adv:tu-replay-3'] = {
      skillName: 'test-pa-worker', logPath: record.log_path,
      handoff_path: record.handoff_path, opened_at: record.opened_at
    };
    s.effort_failures = s.effort_failures || {};
    s.effort_failures['session-adv:tu-replay-3'] = {
      skill: 'test-pa-worker', phase: 'units', handoff_path: record.handoff_path,
      status: 'mismatch', record_id: 'ev-r3'
    };
  });

  const outcome = runDecide({ from: 'units', manifest: specRef(m) });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('effort_failures');
  expect(outcome.message).toContain('deferred_progressions');
  expect(outcome.message).toContain('recheck-completion.ts');
  expect(outcome.message).toContain('--opened_at ' + record.opened_at);
});

// ============================================================================
// Late-failure supersession on the units path (late-failure-supersede): a
// failed record carrying units is superseded by a clean same-worker rerun
// opened after it opened — matched by the handoffs' skill — once every unit
// proves complete at the current revision. Records without units keep the
// opened-after-closed rule. Slot dispatches record record.skill as the
// invoked meta-batch-slot-N while handoff.skill carries the worker name.
// ============================================================================

test('a failed slot-dispatched units record is superseded by a same-worker rerun opened before it closed', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-late-supersede.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  // #314: the round-1 slot worker handed back after the round-2 rerun had
  // already opened; its completion was stamped with failure_evidence.
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    facts: [{ unit_id: 'u1', result: 'failed' }],
    record: { skill: 'meta-batch-slot-6', failure_evidence: 'LOG_FACTS_UNRESOLVED', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  });
  // Round 2 reran the same worker through a different slot, opening before
  // the round-1 record closed.
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-7', opened_at: enteredAt + 10, completed_at: enteredAt + 11 }
  });

  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('review');
});

test('worker identity is handoff.skill, so a same-slot rerun of another worker never supersedes', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-worker-identity.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    facts: [{ unit_id: 'u1', result: 'failed' }],
    record: { skill: 'meta-batch-slot-6', failure_evidence: 'LOG_FACTS_UNRESOLVED', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  });
  // A peer worker's clean record in the same slot is no supersession even
  // though it covered the same units.
  seedRecord('test-pa-peer', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-6', opened_at: enteredAt + 10, completed_at: enteredAt + 11 }
  });

  const refused = runDecide({ from: 'units', manifest: manifestRef });
  expect(refused.status).toBe('refused');
  expect(refused.message).toContain('not superseded');

  // The same worker rerunning through a third slot supersedes: identity is
  // the handoff's skill, not the slot name.
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-8', opened_at: enteredAt + 30, completed_at: enteredAt + 31 }
  });
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
});

test('a failed record whose unit is not complete at the current revision still blocks', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  // The round-2 manifest dropped u2, so the round-1 request is dead and u2
  // can never prove complete at the current revision.
  writeManifest('m-dropped-unit.json', [
    { unit_id: 'u1', path: 'u1.txt' },
    { unit_id: 'u2', path: 'u2.txt' }
  ]);
  const m = path.join(TEST_SPEC_ROOT, 'testing', 'manifests', 'm-dropped-unit.json');
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1', 'u2'],
    facts: [{ unit_id: 'u1', result: 'failed' }, { unit_id: 'u2', result: 'failed' }],
    record: { skill: 'meta-batch-slot-6', failure_evidence: 'LOG_FACTS_UNRESOLVED', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  });
  writeManifest('m-dropped-unit.json', [{ unit_id: 'u1', path: 'u1.txt' }], false);
  // A same-worker rerun completing u1 alone covers the live manifest but
  // leaves the failed record's u2 unproven.
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-7', opened_at: enteredAt + 10, completed_at: enteredAt + 11 }
  });

  const outcome = runDecide({ from: 'units', manifest: manifestRef });
  expect(outcome.status).toBe('refused');
  expect(outcome.message).toContain('u2');
});

test('a failed gate record keeps the opened-after-closed supersede rule', () => {
  resetAll();
  blueprintState('test-adv-par', 'review', 1);
  const enteredAt = readState().phaseEnteredAt;
  seedRecord('test-pa-worker', 'review', 'test-adv-par', {
    record: { failure_evidence: 'gate crashed', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  });
  // The clean run opened before the failed record closed: no supersession.
  const g2 = seedRecord('test-pa-worker', 'review', 'test-adv-par', {
    record: { opened_at: enteredAt + 10, completed_at: enteredAt + 11 }
  });
  const logsDir = path.dirname(specRel(g2.handoff.outputs.log_path));
  writeRepairs(path.join(logsDir, g2.handoff.id), g2.handoff.id, []);

  const refused = runDecide({ from: 'review', gateHandoff: specRef(g2.abs) });
  expect(refused.status).toBe('refused');
  expect(refused.message).toContain('failure_evidence');

  // Opened after the failed record closed, the same record supersedes.
  setHookField((s) => {
    s.skill_dispatches[g2.key].opened_at = enteredAt + 30;
  });
  const close = runDecide({ from: 'review', gateHandoff: specRef(g2.abs) });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('done');
});

// ============================================================================
// Worker identity for hard-break replacement and record supersede
// (worker-identity-replace): the worker is the handoff's skill, never the
// stored launcher name — a break or failed record dispatched through
// meta-batch-slot-N is cleared by a clean same-worker run under any other
// slot. A completion stamped completion_outcome 'blocked' with no
// failure_evidence is never clean: it replaces no break and supersedes no
// failed record.
// ============================================================================

function hardBreakProblemId(factKey: string, ws?: string): string {
  const state: Record<string, any> = ws === undefined ? hookState() : wsHookState(ws);
  const problems: any[] = Object.values(state.triage_problems ?? {});
  const found = problems.find((problem) => problem.kind === 'hard-break' && problem.evidence_revision === factKey);
  if (found === undefined) throw new Error('no hard-break problem for ' + factKey);
  return found.problem_id;
}

test('a hard break on a pooled-slot dispatch is replaced by a clean same-worker run under another slot', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-wi-break.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const broke = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-6', opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  });
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'batch slot crashed', phase: 'units', dispatch: broke.key });
  const breakProblemId = hardBreakProblemId(factKey);
  // Millisecond granularity: stamp the break clearly after the record that
  // carried it so the origin attempt is never read as its own replacement.
  setHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; });

  const before = runDecide({ from: 'units', manifest: manifestRef });
  expect(before.status).toBe('refused');
  expect(before.message).toContain(breakProblemId);

  const recordedAt = hookState().hard_breaks[factKey].recorded_at;
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-7', opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  });
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('review');
});

test('a same-slot clean run by another worker does not replace the break', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-wi-peer.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const broke = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-6', opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  });
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'batch slot crashed', phase: 'units', dispatch: broke.key });
  const breakProblemId = hardBreakProblemId(factKey);
  // Millisecond granularity: stamp the break clearly after the record that
  // carried it so the origin attempt is never read as its own replacement.
  setHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; });
  const recordedAt = hookState().hard_breaks[factKey].recorded_at;

  // Same launcher slot, different worker: launcher equality would clear the
  // break; handoff skill is a different worker's run entirely.
  seedRecord('test-pa-peer', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-6', opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  });
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(breakProblemId);
});

test('a same-worker run covering only part of the break units does not replace the break', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-wi-partial.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const broke = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1', 'u2'],
    record: { skill: 'meta-batch-slot-6', opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  });
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'batch slot crashed', phase: 'units', dispatch: broke.key });
  const breakProblemId = hardBreakProblemId(factKey);
  // Millisecond granularity: stamp the break clearly after the record that
  // carried it so the origin attempt is never read as its own replacement.
  setHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; });
  const recordedAt = hookState().hard_breaks[factKey].recorded_at;

  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-7', opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  });
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(breakProblemId);
});

test('a same-worker run in another phase does not replace the break', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-wi-phase.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const broke = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-6', opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  });
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'batch slot crashed', phase: 'units', dispatch: broke.key });
  const breakProblemId = hardBreakProblemId(factKey);
  // Millisecond granularity: stamp the break clearly after the record that
  // carried it so the origin attempt is never read as its own replacement.
  setHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; });
  const recordedAt = hookState().hard_breaks[factKey].recorded_at;

  // Same worker, same slot, different phase: the clean record cannot carry
  // manifest coverage for units, so the break must stay live.
  seedRecord('test-pa-worker', 'review', 'test-adv-par', {
    record: { skill: 'meta-batch-slot-6', opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  });
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(breakProblemId);
});

test('a failed pooled-slot record is superseded by a clean same-worker completion under another slot', () => {
  resetAll();
  blueprintState('test-adv-plain', 'p1', 0);
  const enteredAt = readState().phaseEnteredAt;
  seedRecord('test-pa-worker', 'p1', 'test-adv-plain', {
    record: { skill: 'meta-batch-slot-6', failure_evidence: 'run failed', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  });
  seedRecord('test-pa-worker', 'p1', 'test-adv-plain', {
    record: { skill: 'meta-batch-slot-7', opened_at: enteredAt + 30, completed_at: enteredAt + 31 }
  });
  const close = runDecide({ from: 'p1' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('p2');
});

test('a completion_outcome blocked run with no failure evidence supersedes no failed record', () => {
  resetAll();
  blueprintState('test-adv-plain', 'p1', 0);
  const enteredAt = readState().phaseEnteredAt;
  seedRecord('test-pa-worker', 'p1', 'test-adv-plain', {
    record: { skill: 'meta-batch-slot-6', failure_evidence: 'run failed', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  });
  // Same launcher slot, so only the blocked stamp keeps this run from
  // superseding the failed record.
  seedRecord('test-pa-worker', 'p1', 'test-adv-plain', {
    record: { skill: 'meta-batch-slot-6', opened_at: enteredAt + 30, completed_at: enteredAt + 31, completion_outcome: 'blocked' }
  });
  const close = runDecide({ from: 'p1' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain('superseded');
});

test('a completion_outcome blocked units rerun supersedes nothing even with its units complete', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-wi-blocked.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    facts: [{ unit_id: 'u1', result: 'failed' }],
    record: { skill: 'meta-batch-slot-6', failure_evidence: 'LOG_FACTS_UNRESOLVED', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  });
  // The rerun wrote the unit outcome but its completion was blocked with no
  // failure evidence: it is not clean and supersedes nothing.
  seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { skill: 'meta-batch-slot-7', opened_at: enteredAt + 30, completed_at: enteredAt + 31, completion_outcome: 'blocked' }
  });
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('refused');
  expect(close.message).toContain('superseded');
});

test('a preserved attempt names its worker by handoff skill, not the preserved launcher name', () => {
  resetAll();
  blueprintState('test-adv-plain', 'p1', 0);
  const enteredAt = readState().phaseEnteredAt;
  const failed = seedRecord('test-pa-worker', 'p1', 'test-adv-plain', {
    record: { failure_evidence: 'run failed', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  });
  // The preserved attempt says it ran as test-pa-worker, but its handoff
  // names test-pa-peer: the handoff is the worker, so nothing supersedes.
  const peer = seedRecord('test-pa-peer', 'p1', 'test-adv-plain', {});
  setHookField((s) => {
    delete s.skill_dispatches[peer.key];
    s.attempt_records = {
      [peer.key + ':' + (enteredAt + 30)]: {
        dispatch_id: peer.key, handoff_path: peer.key, units: [],
        opened_at: enteredAt + 30, completed_at: enteredAt + 31,
        skill: 'test-pa-worker',
        termination: null, preserved_at: enteredAt + 32
      }
    };
  });
  const close = runDecide({ from: 'p1' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(failed.key);
});

// ============================================================================
// Blueprint-identity compares (blueprint-identity-progression, criteria 1-4):
// record selection, both supersede checks and residue replacement compare
// blueprints by resolved file identity through sameBlueprintIdentity, not by
// text. A qualified package/name handoff and the bare workspace name naming
// the same file match, supersede and replace; a different blueprint never
// does; an absent blueprint only ever matches another absence; a non-string
// blueprint never matches and never crashes the compare.
// ============================================================================

const WS_WEBSITE = 'website';
const ECW = 'ecommerce-website';
const ECW_QUAL = 'website/ecommerce-website';
const ECW_OTHER = 'website/other-website';

function websiteOrchestratorDir(): string {
  return wsOrchestratorDir(WS_WEBSITE);
}

// The minimal named package carrying the leaf's fixture blueprints: bare
// 'ecommerce-website' resolves in the active 'website' workspace and
// 'website/ecommerce-website' resolves through the package, both to the same
// file. other-website is the different-blueprint counterexample.
function writeWebsiteBlueprint(file: string, frontmatter: string): void {
  const dir = path.join(TEMP_ROOT, '.claude', 'workspaces', WS_WEBSITE, 'blueprints');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), '---\n' + frontmatter + '---\n# body\n');
}

function seedWebsitePackage(): void {
  const pkgDir = path.join(TEMP_ROOT, '.claude', 'workspaces', WS_WEBSITE);
  fs.mkdirSync(path.join(pkgDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: website\nscope: named\ndefault_artifact_root: website/\ndefault_planning_root: .spec/workspaces/website/\n'
  );
  const head = [
    'workspace_package: website',
    'workspace_scope: named',
    'artifact_root: website/',
    'planning_root: .spec/workspaces/website/',
    'phases:',
    '  - name: units',
    '    skill: test-pa-worker',
    '    parallelizable: true',
    '  - name: review',
    '    skill: test-pa-worker',
    '  - name: done',
    '    skill: test-pa-worker',
    ''
  ].join('\n');
  writeWebsiteBlueprint('ecommerce-website.md', 'blueprint: ecommerce-website\n' + head);
  writeWebsiteBlueprint('other-website.md', 'blueprint: other-website\n' + head);
}

function websiteState(phase: string, index: number): void {
  resetAll();
  seedWebsitePackage();
  writeRootWorkspaceSentinel(WS_WEBSITE);
  wsBlueprintState(ECW, phase, index, '', WS_WEBSITE);
}

// Move a live record into attempt_records, mirroring what
// deleteBlueprintPhaseRecords preserves when a later phase closes.
function preserveAttempt(key: string, ws = WS_WEBSITE): void {
  wsSetHookField((s) => {
    const record = s.skill_dispatches[key];
    s.attempt_records = s.attempt_records || {};
    s.attempt_records[key + ':' + record.opened_at] = {
      dispatch_id: key,
      handoff_path: key,
      units: [],
      opened_at: record.opened_at,
      completed_at: record.completed_at,
      skill: record.skill,
      termination: null,
      preserved_at: record.completed_at + 1
    };
    delete s.skill_dispatches[key];
  }, ws);
}

test('blueprint-identity: state bare + handoff qualified advances the manifest close', () => {
  websiteState('units', 0);
  const m = writeManifest('m-ecw-close.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'units', ECW_QUAL, { manifestPath: manifestRef, units: ['u1'] }, websiteOrchestratorDir());
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('review');
});

test('blueprint-identity: bare failed record is superseded by a qualified rerun', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  seedRecord('test-pa-worker', 'review', ECW, {
    record: { failure_evidence: 'run failed', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  }, websiteOrchestratorDir());
  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { opened_at: enteredAt + 30, completed_at: enteredAt + 31 }
  }, websiteOrchestratorDir());
  const close = runDecide({ from: 'review' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('done');
});

test('blueprint-identity: bare failed units record is superseded by a qualified rerun', () => {
  websiteState('units', 0);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  const m = writeManifest('m-ecw-rerun.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'units', ECW, {
    manifestPath: manifestRef,
    units: ['u1'],
    facts: [{ unit_id: 'u1', result: 'failed' }],
    record: { failure_evidence: 'LOG_FACTS_UNRESOLVED', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  }, websiteOrchestratorDir());
  seedRecord('test-pa-worker', 'units', ECW_QUAL, {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { opened_at: enteredAt + 30, completed_at: enteredAt + 31 }
  }, websiteOrchestratorDir());
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('review');
});

test('blueprint-identity: qualified rerun replaces a bare-name break', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  const broke = seedRecord('test-pa-worker', 'review', ECW, {
    record: { opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  }, websiteOrchestratorDir());
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'batch slot crashed', phase: 'review', dispatch: broke.key });
  // Millisecond granularity: stamp the break clearly after the record that
  // carried it so the origin attempt is never read as its own replacement.
  wsSetHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; }, WS_WEBSITE);
  const breakProblemId = hardBreakProblemId(factKey, WS_WEBSITE);
  const recordedAt = wsHookState(WS_WEBSITE).hard_breaks[factKey].recorded_at;

  const before = runDecide({ from: 'review' });
  expect(before.status).toBe('refused');
  expect(before.message).toContain(breakProblemId);

  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  }, websiteOrchestratorDir());
  const close = runDecide({ from: 'review' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('done');
});

test('blueprint-identity: preserved bare attempt supersedes a qualified failure', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { failure_evidence: 'run failed', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  }, websiteOrchestratorDir());
  const rerun = seedRecord('test-pa-worker', 'review', ECW, {
    record: { opened_at: enteredAt + 30, completed_at: enteredAt + 31 }
  }, websiteOrchestratorDir());
  preserveAttempt(rerun.key);
  const close = runDecide({ from: 'review' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('done');
});

test('blueprint-identity: preserved qualified attempt supersedes a bare units failure', () => {
  websiteState('units', 0);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  const m = writeManifest('m-ecw-attempt.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'units', ECW, {
    manifestPath: manifestRef,
    units: ['u1'],
    facts: [{ unit_id: 'u1', result: 'failed' }],
    record: { failure_evidence: 'LOG_FACT_UNRESOLVED', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  }, websiteOrchestratorDir());
  const rerun = seedRecord('test-pa-worker', 'units', ECW_QUAL, {
    manifestPath: manifestRef,
    units: ['u1'],
    record: { opened_at: enteredAt + 30, completed_at: enteredAt + 31 }
  }, websiteOrchestratorDir());
  preserveAttempt(rerun.key);
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('review');
});

test('blueprint-identity: an other-blueprint record never matches the phase', () => {
  websiteState('units', 0);
  const m = writeManifest('m-ecw-other.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  seedRecord('test-pa-worker', 'units', ECW_OTHER, { manifestPath: manifestRef, units: ['u1'] }, websiteOrchestratorDir());
  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('refused');
  expect(close.message).toContain('matches no admitted record');
});

test('blueprint-identity: an other-blueprint preserved attempt never supersedes', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  const failed = seedRecord('test-pa-worker', 'review', ECW, {
    record: { failure_evidence: 'run failed', opened_at: enteredAt + 1, completed_at: enteredAt + 20 }
  }, websiteOrchestratorDir());
  const other = seedRecord('test-pa-worker', 'review', ECW_OTHER, {
    record: { opened_at: enteredAt + 30, completed_at: enteredAt + 31 }
  }, websiteOrchestratorDir());
  preserveAttempt(other.key);
  const close = runDecide({ from: 'review' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(failed.key);
});

test('blueprint-identity: an other-blueprint rerun never replaces a break', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  }, websiteOrchestratorDir());
  const broke = seedRecord('test-pa-worker', 'review', ECW, {
    record: { opened_at: enteredAt + 3, completed_at: enteredAt + 4 }
  }, websiteOrchestratorDir());
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'batch slot crashed', phase: 'review', dispatch: broke.key });
  wsSetHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; }, WS_WEBSITE);
  const breakProblemId = hardBreakProblemId(factKey, WS_WEBSITE);
  const recordedAt = wsHookState(WS_WEBSITE).hard_breaks[factKey].recorded_at;

  seedRecord('test-pa-worker', 'review', ECW_OTHER, {
    record: { opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  }, websiteOrchestratorDir());
  const close = runDecide({ from: 'review' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(breakProblemId);
});

test('blueprint-identity: both-absent blueprints still replace a break', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  }, websiteOrchestratorDir());
  const broke = seedRecord('test-pa-worker', 'review', ECW, {
    omitBlueprint: true,
    record: { opened_at: enteredAt + 3, completed_at: enteredAt + 4 }
  }, websiteOrchestratorDir());
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'broke', phase: 'review', dispatch: broke.key });
  wsSetHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; }, WS_WEBSITE);
  const recordedAt = wsHookState(WS_WEBSITE).hard_breaks[factKey].recorded_at;

  seedRecord('test-pa-worker', 'review', ECW, {
    omitBlueprint: true,
    record: { opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  }, websiteOrchestratorDir());
  const close = runDecide({ from: 'review' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('done');
});

test('blueprint-identity: an absent blueprint never replaces a defined break', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  }, websiteOrchestratorDir());
  const broke = seedRecord('test-pa-worker', 'review', ECW, {
    record: { opened_at: enteredAt + 3, completed_at: enteredAt + 4 }
  }, websiteOrchestratorDir());
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'broke', phase: 'review', dispatch: broke.key });
  wsSetHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; }, WS_WEBSITE);
  const breakProblemId = hardBreakProblemId(factKey, WS_WEBSITE);
  const recordedAt = wsHookState(WS_WEBSITE).hard_breaks[factKey].recorded_at;

  seedRecord('test-pa-worker', 'review', ECW, {
    omitBlueprint: true,
    record: { opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  }, websiteOrchestratorDir());
  const close = runDecide({ from: 'review' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(breakProblemId);
});

test('blueprint-identity: a defined blueprint never replaces an absent break', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  }, websiteOrchestratorDir());
  const broke = seedRecord('test-pa-worker', 'review', ECW, {
    omitBlueprint: true,
    record: { opened_at: enteredAt + 3, completed_at: enteredAt + 4 }
  }, websiteOrchestratorDir());
  const factKey = recordHardBreak('execution', { category: 'execution-failure', detail: 'broke', phase: 'review', dispatch: broke.key });
  wsSetHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; }, WS_WEBSITE);
  const breakProblemId = hardBreakProblemId(factKey, WS_WEBSITE);
  const recordedAt = wsHookState(WS_WEBSITE).hard_breaks[factKey].recorded_at;

  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { opened_at: recordedAt + 10, completed_at: recordedAt + 20 }
  }, websiteOrchestratorDir());
  const refused = runDecide({ from: 'review' });
  expect(refused.status).toBe('refused');
  expect(refused.message).toContain(breakProblemId);

  seedRecord('test-pa-worker', 'review', ECW, {
    rawBlueprint: 42,
    record: { opened_at: recordedAt + 30, completed_at: recordedAt + 40 }
  }, websiteOrchestratorDir());
  const stillRefused = runDecide({ from: 'review' });
  expect(stillRefused.status).toBe('refused');
  expect(stillRefused.message).toContain(breakProblemId);
});

test('blueprint-identity: absent and non-string blueprints never match, supersede or crash the close', () => {
  websiteState('review', 1);
  const enteredAt = wsReadState(WS_WEBSITE).phaseEnteredAt;
  seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { opened_at: enteredAt + 1, completed_at: enteredAt + 2 }
  }, websiteOrchestratorDir());
  const failed = seedRecord('test-pa-worker', 'review', ECW_QUAL, {
    record: { failure_evidence: 'run failed', opened_at: enteredAt + 3, completed_at: enteredAt + 10 }
  }, websiteOrchestratorDir());
  // A blueprint-less rerun opened after the failure closed supersedes nothing:
  // absence never matches a defined blueprint.
  seedRecord('test-pa-worker', 'review', ECW, {
    omitBlueprint: true,
    record: { opened_at: enteredAt + 20, completed_at: enteredAt + 21 }
  }, websiteOrchestratorDir());
  // A non-string blueprint reaches the compare unvalidated: the string guard
  // keeps blueprintFileKey's trim() from crashing on it.
  seedRecord('test-pa-worker', 'review', ECW, {
    rawBlueprint: 42,
    record: { opened_at: enteredAt + 22, completed_at: enteredAt + 23 }
  }, websiteOrchestratorDir());
  const noBpAttempt = seedRecord('test-pa-worker', 'review', ECW, {
    omitBlueprint: true,
    record: { opened_at: enteredAt + 30, completed_at: enteredAt + 31 }
  }, websiteOrchestratorDir());
  preserveAttempt(noBpAttempt.key);
  const close = runDecide({ from: 'review' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(failed.key);
});

// ============================================================================
// phase-leave-retention (criteria 1-2): a phase leaving its slot deletes its
// dispatch records, attempt records, triage problems, residue acceptances,
// hard-break facts, pending findings, effort failures and gate runs, plus the
// same classes for every walk phase outside the new slot. The completed
// transition keeps the last phase's records for the walk receipt. Proven at
// all three leave sites: decide(), posttool checkedProgression (through
// processProgression), and resolveCheckpointGate.
// ============================================================================

const { effortProblemId } = require('../infrastructure/hook-state-core');

writeBlueprint('test-adv-sweep.md', [
  'blueprint: test-adv-sweep',
  'workspace_package: global',
  'workspace_scope: global',
  'artifact_root: testing/',
  'planning_root: /testing/plans/',
  'phases:',
  '  - name: s1',
  '    skill: test-pa-worker',
  '  - name: sx',
  '    skill: test-pa-worker',
  '  - name: s2',
  '    skill: test-pa-worker',
  '  - name: s3',
  '    skill: test-pa-worker',
  '    checkpoint: true',
  '  - name: s4',
  '    skill: test-pa-worker',
  ''
].join('\n'));

// One attributed item of every swept class for a walk phase. Dispatch and
// attempt records attribute through their handoff file (seedRecord writes a
// real one); the rest attribute through their own phase field or, for
// residue acceptances, the problem id / entry phase. Where `accept` is true
// the finding's residue problem is created answered so close-time refusal
// scans pass over it, and the acceptance itself exercises problem-id
// deletion.
interface SweepItems {
  dispatchKey: string;
  attemptKey: string;
  problemIds: string[];
  hardBreakKey: string;
  effortKey: string;
  gateKey: string;
  gateRunKey: string;
}

function seedSweepItems(phase: string, blueprint: string, opts: { accept?: boolean; orphanAcceptance?: boolean } = {}): SweepItems {
  // facts: [] writes the DONE log a real completion leaves, and the record
  // claims the checkpoint phase's own 'manual' skill: approve re-verifies
  // the latest completed record, so a record with no log or a worker skill
  // the manual gate never dispatched is a deliverable refusal, not a close.
  const record = seedRecord('manual', phase, blueprint, { facts: [] });
  const enteredAt = readState().phaseEnteredAt;
  const attemptKey = record.key + ':' + (enteredAt + 40);
  const problemIds: string[] = [];
  const effortKey = 'effort-' + phase;
  const gateKey = 'gate-' + phase + '::default';
  const failure = { skill: 'test-pa-worker', phase, record_id: 'rec-' + phase };
  setHookField((s) => {
    s.attempt_records = s.attempt_records || {};
    s.attempt_records[attemptKey] = {
      dispatch_id: record.key,
      handoff_path: record.key,
      units: [],
      opened_at: enteredAt + 40,
      completed_at: enteredAt + 41,
      skill: 'test-pa-worker',
      termination: null,
      preserved_at: enteredAt + 42
    };
    s.hard_breaks = s.hard_breaks || {};
    s.hard_breaks['hb-' + phase] = {
      boundary: 'execution',
      category: 'execution-failure',
      detail: 'sweep break ' + phase,
      phase,
      dispatch: record.key,
      recorded_at: enteredAt + 50
    };
    s.effort_failures = s.effort_failures || {};
    s.effort_failures[effortKey] = { ...failure, status: 'mismatch', handoff_path: null };
    s.pending_verification_gates = s.pending_verification_gates || {};
    s.pending_verification_gates[gateKey] = {
      skill: 'test-pa-worker',
      gateId: 'gate-' + phase,
      finding_id: 'default',
      script: 'check.ts',
      phase,
      output: 'finding output',
      set_at: enteredAt + 51
    };
    s.gate_runs = s.gate_runs || {};
    s.gate_runs['run-' + phase] = {
      skill: 'test-pa-worker',
      gateId: 'gate-' + phase,
      phase,
      at: enteredAt + 52,
      artifacts: {}
    };
  });
  if (opts.accept) {
    // Answered residue problems at the exact keys the close scan
    // dispositions on: the effort failure's problem and the pending
    // finding's checker problem; both pass as accepted.
    for (const problemId of [effortProblemId(effortKey, failure), checkerProblemId('gate-' + phase, 'default', phase)]) {
      seedTriageProblem({ problem_id: problemId, kind: 'checker', phase, obligation: 'sweep residue ' + problemId });
      acceptProblem(problemId, phase);
      problemIds.push(problemId);
    }
  }
  if (opts.orphanAcceptance) {
    // An acceptance whose problem is already gone but whose own phase field
    // is a walk phase: leaves by phase attribution alone.
    setHookField((s) => {
      s.residue_acceptances = s.residue_acceptances || {};
      s.residue_acceptances['orphan-' + phase] = {
        problem_id: 'orphan-' + phase,
        operator_words: 'accepted earlier',
        recommendation: 'fix',
        evidence_revision: 'rev',
        operator: 'op',
        date: '2026-10-29',
        phase,
        entered_at: enteredAt
      };
    });
  }
  return {
    dispatchKey: record.key,
    attemptKey,
    problemIds,
    hardBreakKey: 'hb-' + phase,
    effortKey,
    gateKey,
    gateRunKey: 'run-' + phase
  };
}

// Full-class presence check keyed on the SweepItems maps.
function expectSweepItemsPresent(items: SweepItems, label: string): void {
  const state = hookState();
  expect(state.skill_dispatches?.[items.dispatchKey], label + ' dispatch record').toBeDefined();
  expect(state.attempt_records?.[items.attemptKey], label + ' attempt record').toBeDefined();
  for (const id of items.problemIds) {
    expect(state.triage_problems?.[id], label + ' problem ' + id).toBeDefined();
    expect(state.residue_acceptances?.[id], label + ' acceptance ' + id).toBeDefined();
  }
  expect(state.hard_breaks?.[items.hardBreakKey], label + ' hard break').toBeDefined();
  expect(state.effort_failures?.[items.effortKey], label + ' effort failure').toBeDefined();
  expect(state.pending_verification_gates?.[items.gateKey], label + ' pending finding').toBeDefined();
  expect(state.gate_runs?.[items.gateRunKey], label + ' gate run').toBeDefined();
}

function expectSweepItemsGone(items: SweepItems, label: string): void {
  const state = hookState();
  expect(state.skill_dispatches?.[items.dispatchKey], label + ' dispatch record').toBeUndefined();
  expect(state.attempt_records?.[items.attemptKey], label + ' attempt record').toBeUndefined();
  for (const id of items.problemIds) {
    expect(state.triage_problems?.[id], label + ' problem ' + id).toBeUndefined();
    expect(state.residue_acceptances?.[id], label + ' acceptance ' + id).toBeUndefined();
  }
  expect(state.hard_breaks?.[items.hardBreakKey], label + ' hard break').toBeUndefined();
  expect(state.effort_failures?.[items.effortKey], label + ' effort failure').toBeUndefined();
  expect(state.pending_verification_gates?.[items.gateKey], label + ' pending finding').toBeUndefined();
  expect(state.gate_runs?.[items.gateRunKey], label + ' gate run').toBeUndefined();
}

// Residue that survives every sweep: a problem and its acceptance on a phase
// no blueprint declares, seeded answered so it never blocks a close.
function seedNonWalkResidue(): { problemId: string } {
  const problemId = 'nonwalk-problem';
  seedTriageProblem({ problem_id: problemId, kind: 'leftover', phase: 'unknown', obligation: 'non-walk residue' });
  mutateHookStateStrict((state: any) => {
    applyAnswerToState(state, problemId, 'good enough', 'accepted for test', 'op', { phase: 'unknown', enteredAt: null });
  });
  return { problemId };
}

function expectNonWalkResidue(problemId: string): void {
  const state = hookState();
  expect(state.triage_problems?.[problemId], 'non-walk problem kept').toBeDefined();
  expect(state.residue_acceptances?.[problemId], 'non-walk acceptance kept').toBeDefined();
}

test('leave: decide() deletes the departing phase and every outside-slot walk phase, keeps the new slot', () => {
  resetAll();
  blueprintState('test-adv-sweep', 's1', 0);
  const departing = seedSweepItems('s1', 'test-adv-sweep', { accept: true });
  const kept = seedSweepItems('sx', 'test-adv-sweep', { accept: true });
  const outside = seedSweepItems('s2', 'test-adv-sweep', { orphanAcceptance: true });
  const future = seedSweepItems('s3', 'test-adv-sweep');
  const residue = seedNonWalkResidue();

  const close = runDecide({ from: 's1' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('sx');
  expectSweepItemsGone(departing, 'departing s1');
  expectSweepItemsGone(outside, 'outside-slot s2');
  expectSweepItemsGone(future, 'outside-slot s3');
  expect(hookState().residue_acceptances?.['orphan-s2'], 'orphan acceptance on s2 gone').toBeUndefined();
  expectSweepItemsPresent(kept, 'new slot sx');
  expectNonWalkResidue(residue.problemId);
});

test('leave: posttool auto-advance deletes the same classes on the same boundaries', () => {
  resetAll();
  blueprintState('test-adv-sweep', 's1', 0);
  const departing = seedSweepItems('s1', 'test-adv-sweep', { accept: true });
  const kept = seedSweepItems('sx', 'test-adv-sweep', { accept: true });
  const outside = seedSweepItems('s3', 'test-adv-sweep');
  const residue = seedNonWalkResidue();

  hookCompletion('test-adv-sweep', 's1');
  expect(readState().phase).toBe('sx');
  expectSweepItemsGone(departing, 'departing s1');
  expectSweepItemsGone(outside, 'outside-slot s3');
  expectSweepItemsPresent(kept, 'new slot sx');
  expectNonWalkResidue(residue.problemId);
});

test('leave: checkpoint approval deletes the same classes, including the singular pending gate', () => {
  resetAll();
  blueprintState('test-adv-sweep', 's3', 3);
  const enteredAt = readState().phaseEnteredAt;
  const departing = seedSweepItems('s3', 'test-adv-sweep');
  const stale = seedSweepItems('s1', 'test-adv-sweep');
  const kept = seedSweepItems('s4', 'test-adv-sweep', { accept: true });
  const residue = seedNonWalkResidue();
  setHookField((s) => {
    s.checkpoint_gate = {
      blueprint: 'test-adv-sweep', phase: 's3', phaseIndex: 3, skill: 'manual',
      scope: null, status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null,
      phase_entered_at: enteredAt
    };
    s.pending_verification_gate = {
      skill: 'test-pa-worker', gateId: 'legacy-gate', script: 'check.ts',
      phase: 's3', output: 'legacy finding', set_at: enteredAt + 10
    };
  });

  const approval = runApprove();
  expect(approval.status).toBe('resolved');
  expect(readState().phase).toBe('s4');
  expectSweepItemsGone(departing, 'departing s3');
  expectSweepItemsGone(stale, 'outside-slot s1');
  expect(hookState().pending_verification_gate, 'singular pending gate on s3 gone').toBeUndefined();
  expectSweepItemsPresent(kept, 'new slot s4');
  expectNonWalkResidue(residue.problemId);
});

test('leave: transition to completed keeps the last phase for the walk receipt, which enter writes as before', () => {
  resetAll();
  blueprintState('test-adv-sweep', 's4', 4);
  const finalPhase = seedSweepItems('s4', 'test-adv-sweep', { accept: true });
  const residue = seedNonWalkResidue();

  const close = runDecide({ from: 's4' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('completed');
  expectSweepItemsPresent(finalPhase, 'final phase s4');
  expectNonWalkResidue(residue.problemId);

  const entered = runEnter({ blueprint: 'test-adv-plain' });
  expect(entered.status).toBe('entered');
  expect(entered.receiptPath, 'walk receipt written from surviving records').not.toBeNull();
  const receipt = JSON.parse(fs.readFileSync(entered.receiptPath, 'utf8'));
  expect(receipt.finished).toBe(true);
  expect(receipt.dispatches.some((d: any) => d.key === finalPhase.dispatchKey), 'receipt names the final phase dispatch').toBe(true);
  expect(hookState().skill_dispatches?.[finalPhase.dispatchKey], 'enter deletes the dispatch record as before').toBeUndefined();
});

// ============================================================================
// refusal-no-break: a stored contract-input break (a refusal that ran
// nothing) blocks no close and never counts as carried break evidence;
// context-delivery breaks keep blocking exactly as before.
// ============================================================================

test('refusal-no-break: a stored contract-input break with a deleted handoff does not refuse the close', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const enteredAt = readState().phaseEnteredAt;
  // The #486 shape: the refused dispatch's handoff file was deleted, so no
  // completed attempt on this dispatch can ever exist to replace the fact.
  const gone = '.spec/orchestrator/handoffs/h-rnb-gone.json';
  const factKey = recordHardBreak('contract-input', {
    category: 'invalid-contract-or-input',
    detail: 'handoff-schema-invalid: skill-not-allowed-in-phase',
    phase: 'a1',
    dispatch: gone
  });
  setHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; });
  const breakProblemId = hardBreakProblemId(factKey);

  // Otherwise passing close evidence: one completed record opened in-entry.
  seedRecord('test-pa-worker', 'a1', 'test-adv-basic', {
    record: { opened_at: enteredAt + 60, completed_at: enteredAt + 70 }
  });

  const close = runDecide({ from: 'a1' });
  expect(close.status, `contract-input break ${breakProblemId} must not block the close`).toBe('advanced');
  expect(close.to).toBe('ax');
});

test('refusal-no-break: a context-delivery break still refuses and its carrying attempt is never clear', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const enteredAt = readState().phaseEnteredAt;
  const factKey = recordHardBreak('context-delivery', {
    category: 'context-delivery-failure',
    detail: 'no prompt pages delivered',
    phase: 'a1',
    dispatch: 'sess-cd:tu-cd'
  });
  setHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 50; });
  const breakProblemId = hardBreakProblemId(factKey);

  // The attempt the break is attributed to: recorded after it opened,
  // completed with failure evidence and never replaced.
  const carrying = {
    key: 'sess-cd:tu-cd',
    log_path: '/.spec/testing/logs/test-pa-worker/2026-11-12-cd.md',
    opened_at: enteredAt + 40,
    completed_at: enteredAt + 45,
    failure_evidence: 'context-delivery failed'
  };

  seedRecord('test-pa-worker', 'a1', 'test-adv-basic', {
    record: { opened_at: enteredAt + 60, completed_at: enteredAt + 70 }
  });

  const state = hookState();
  expect(attemptEvidenceClear(state, carrying, { phaseEnteredAt: enteredAt })).toBe(false);
  expect(candidateClear(state, carrying, { phaseEnteredAt: enteredAt })).toBe(false);

  const close = runDecide({ from: 'a1' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(breakProblemId);
});

// ============================================================================
// passed-outcome verdict: a finished attempt's completion_outcome decides the
// same verdict in every decision reader. A passed attempt with stale stored
// evidence and no live attributed non-break problem is clear; blocked,
// unaccepted, voided, post-open break and out-of-scope shapes still block.
// ============================================================================

test('passed-outcome: a stored passed outcome with stale evidence closes a1 on a plain rerun', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const enteredAt = readState().phaseEnteredAt;
  // Attempt that broke before it ran, then re-dispatched on the same
  // window, finished blocked on the unrun gate and passed recheck. The
  // GATE_UNRUN text stays stored; the verdict reads the stamp, not the text.
  const attempt = seedRecord('test-pa-worker', 'a1', 'test-adv-basic', {
    record: {
      opened_at: enteredAt + 60, completed_at: enteredAt + 70,
      failure_evidence: 'verification gates unrun: coverage-complete'
    }
  });
  const factKey = recordHardBreak('execution', {
    category: 'execution-failure', detail: 'dispatch failed before running', phase: 'a1', dispatch: attempt.key
  });
  setHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 30; });

  const before = runDecide({ from: 'a1' });
  expect(before.status).toBe('refused');

  const state = hookState();
  expect(attemptEvidenceClear(state, {
    key: attempt.key, log_path: state.skill_dispatches[attempt.key].log_path, opened_at: enteredAt + 60,
    failure_evidence: 'verification gates unrun: coverage-complete'
  }, { phaseEnteredAt: enteredAt })).toBe(false);

  // The stamp the passing recheck left behind; a stored state already
  // holding it needs no state edit and no new command to close.
  setHookField((s) => { s.skill_dispatches[attempt.key].completion_outcome = 'passed'; });

  // criterion 6: the stored evidence text is untouched by the pass.
  expect(hookState().skill_dispatches[attempt.key].failure_evidence)
    .toBe('verification gates unrun: coverage-complete');

  const close = runDecide({ from: 'a1' });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('ax');
  const preserved = Object.values(hookState().attempt_records ?? {}).find((a: any) => a.dispatch_id === attempt.key) as any;
  if (preserved !== undefined) {
    // Any preserved copy of the attempt keeps the evidence text verbatim.
    expect(preserved.failure_evidence).toBe('verification gates unrun: coverage-complete');
  }
});

test('passed-outcome: a passed unit record counts toward close in the manifest phase', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-pov.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const passed = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: {
      opened_at: enteredAt + 60, completed_at: enteredAt + 70,
      failure_evidence: 'verification gates unrun: coverage-complete',
      completion_outcome: 'passed'
    }
  });
  // A leftover problem naming the passed record's log, attributed to a
  // different dispatch: residue the record's pass already covered for the
  // window-supersede sweep.
  seedTriageProblem({
    location: passed.handoff.outputs.log_path,
    dispatch: 'other-window',
    phase: 'units'
  });

  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('advanced');
  expect(close.to).toBe('review');
});

test('passed-outcome: a passed record carrying a post-open break still refuses the close', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-pov-carry.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const attempt = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: {
      opened_at: enteredAt + 60, completed_at: enteredAt + 70,
      failure_evidence: 'verification gates unrun: coverage-complete',
      completion_outcome: 'passed'
    }
  });
  // The break lands after the attempt opened: it is this attempt's own
  // break and the pass never skips it.
  const factKey = recordHardBreak('execution', {
    category: 'execution-failure', detail: 'post-open break', phase: 'units', dispatch: attempt.key
  });
  setHookField((s) => { s.hard_breaks[factKey].recorded_at = enteredAt + 65; });

  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('refused');
});

test('passed-outcome: a blocked record whose residue stays unaccepted refuses the close', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const enteredAt = readState().phaseEnteredAt;
  const m = writeManifest('m-pov-blocked.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const manifestRef = specRef(m);
  const blocked = seedRecord('test-pa-worker', 'units', 'test-adv-par', {
    manifestPath: manifestRef,
    units: ['u1'],
    record: {
      opened_at: enteredAt + 60, completed_at: enteredAt + 70,
      failure_evidence: 'verification gates unrun: coverage-complete',
      completion_outcome: 'blocked'
    }
  });
  seedTriageProblem({
    location: blocked.handoff.outputs.log_path,
    dispatch: 'other-window',
    phase: 'units'
  });

  const close = runDecide({ from: 'units', manifest: manifestRef });
  expect(close.status).toBe('refused');
});

test('passed-outcome: a passed attempt opened before the break never replaces it', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const enteredAt = readState().phaseEnteredAt;
  // The broken window keeps only its handoff file so the close readers can
  // still attribute the break's worker; its record is already replaced.
  const broken = seedRecord('test-pa-worker', 'a1', 'test-adv-basic');
  const factKey = recordHardBreak('execution', {
    category: 'execution-failure', detail: 'dispatch failed before running', phase: 'a1', dispatch: broken.key
  });
  const breakProblemId = hardBreakProblemId(factKey);
  setHookField((s) => {
    s.hard_breaks[factKey].recorded_at = enteredAt + 55;
    delete s.skill_dispatches[broken.key];
  });

  // The passed attempt on the sibling window opened before the break but
  // completed after it, so only its open time sits outside the break's
  // replacement window; its accepted leftover keeps it excused so the break
  // is the only close blocker.
  const passed = seedRecord('test-pa-worker', 'a1', 'test-adv-basic', {
    record: {
      opened_at: enteredAt + 50, completed_at: enteredAt + 60,
      failure_evidence: 'verification gates unrun: coverage-complete',
      completion_outcome: 'passed'
    }
  });
  const residue = seedTriageProblem({
    location: passed.handoff.outputs.log_path,
    phase: 'a1'
  });
  acceptProblem(residue.problem_id, 'a1');

  const close = runDecide({ from: 'a1' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(breakProblemId);
});

test('passed-outcome: a passed attempt on another worker never replaces the break', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);
  const enteredAt = readState().phaseEnteredAt;
  const broken = seedRecord('test-pa-worker', 'a1', 'test-adv-basic');
  const factKey = recordHardBreak('execution', {
    category: 'execution-failure', detail: 'dispatch failed before running', phase: 'a1', dispatch: broken.key
  });
  const breakProblemId = hardBreakProblemId(factKey);
  setHookField((s) => {
    s.hard_breaks[factKey].recorded_at = enteredAt + 30;
    delete s.skill_dispatches[broken.key];
  });

  // A different worker's passed completion on a newer handoff is outside
  // the break's replacement scope; its accepted leftover keeps it excused.
  const passed = seedRecord('test-pa-bound', 'a1', 'test-adv-basic', {
    record: {
      opened_at: enteredAt + 50, completed_at: enteredAt + 60,
      failure_evidence: 'verification gates unrun: coverage-complete',
      completion_outcome: 'passed'
    }
  });
  const residue = seedTriageProblem({
    location: passed.handoff.outputs.log_path,
    phase: 'a1'
  });
  acceptProblem(residue.problem_id, 'a1');

  const close = runDecide({ from: 'a1' });
  expect(close.status).toBe('refused');
  expect(close.message).toContain(breakProblemId);
});

test('F1: repeated phase close retains an observed denial conflict', () => {
  resetAll();
  blueprintState('test-adv-par', 'units', 0);
  const manifest: string = writeManifest('m-repeated-denial.json', [{ unit_id: 'u1', path: 'u1.txt' }]);
  const denied: ReturnType<typeof seedDeniedRecord> = seedDeniedRecord('units', 'test-adv-par', { record: { forked: false } });
  const transcript: string = path.join(TEMP_ROOT, '.temp', 'repeated-denial.jsonl');
  fs.mkdirSync(path.dirname(transcript), { recursive: true });
  fs.copyFileSync(path.join(DENIED_FIXTURES, 'p5-main.jsonl'), transcript);
  setHookField((state) => {
    state.skill_dispatches[denied.key].caller_transcript_path = transcript;
    state.skill_dispatches[denied.key].scan_position = positionAt(transcript, 0);
  });
  seedRecord('test-pa-worker', 'units', 'test-adv-par', { manifestPath: specRef(manifest), units: ['u1'] });
  const first: ReturnType<typeof runDecide> = runDecide({ from: 'units', manifest: specRef(manifest) });
  fs.appendFileSync(transcript, JSON.stringify({ type: 'system', sessionId: P5_SESSION, message: 'later session activity' }) + '\n');
  const second: ReturnType<typeof runDecide> = runDecide({ from: 'units', manifest: specRef(manifest) });
  expect(first.status).toBe('refused');
  expect(second.status).toBe('refused');
  expect(second.message).toContain('denial-conflict');
  expect(hookState().skill_dispatches[denied.key].scan_position.byte).toBe(fs.statSync(transcript).size);
});

test('C2: decide\'s sweep lists every deleted record\'s evidence, records of other swept phases included', () => {
  resetAll();
  blueprintState('test-adv-basic', 'a1', 0);

  // Closing-phase record with frozen hold files; a record in another swept
  // phase (a3) left unfrozen so its evidence is the unproven root.
  seedRecord('test-pa-worker', 'a1', 'test-adv-basic', {
    deliverableDir: 'held-out/a1',
    record: {
      baseline: { roots: ['held-out/a1'], captured_at: 1, entries: {} },
      frozen: [{ path: 'held-out/a1/held.md', sha256: 'x', state: 'hold', reason: 'overlapping dispatch' }]
    }
  });
  seedRecord('test-pa-worker', 'a3', 'test-adv-basic', {
    deliverableDir: 'held-out/a3',
    record: {
      baseline: { roots: ['held-out/a3'], captured_at: 1, entries: {} }
    }
  });

  const close = runDecide({ from: 'a1' });
  expect(close.status).toBe('advanced');

  // The reload point: records are gone, the swept roots ride the decision,
  // and the close stages no hold entries.
  const held = ((readHookState(true) as Record<string, unknown>).held_files ?? {}) as Record<string, any>;
  expect(readHookState(true).skill_dispatches ?? {}, 'swept records deleted').toEqual({});
  expect([...close.closingRoots].sort(), 'decision carries the swept records\' declared roots').toEqual(['held-out/a1', 'held-out/a3']);
  expect(held, 'close stages no hold entries').toEqual({});
});

// ============================================================================
// reviews_with close coverage (verify-reviews-repairs criterion 3): a record
// of the phase's reviews_with skill opened in this entry joins the close:
// unfinished it refuses, failed it refuses, its effort failure refuses, and
// a completed one never blocks either close shape.
// ============================================================================

// One clean latest gate record accepted by an empty bound repairs.json.
function seedAcceptedReviewGate(gateId: string, openedAt: number): { abs: string; handoff: Record<string, any>; key: string } {
  const reportDir = '/.spec/testing/gates/rev-' + gateId;
  const g = seedRecord('test-pa-gate', 'review', 'test-adv-review', {
    reportDir,
    record: { opened_at: openedAt, completed_at: openedAt + 1 }
  });
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/rev-' + gateId), g.handoff.id, [], 'test-adv-review');
  return g;
}

test('reviews_with close: a clean completed review record never blocks the plain gate close', () => {
  resetAll();
  blueprintState('test-adv-review', 'review', 1);
  const enteredAt = readState().phaseEnteredAt;
  seedRecord('test-pa-reviewer', 'review', 'test-adv-review', {
    record: { opened_at: enteredAt + 10, completed_at: enteredAt + 11 }
  });
  const g = seedAcceptedReviewGate('plain-1', enteredAt + 20);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(outcome.status, 'advanced: ' + JSON.stringify(outcome)).toBe('advanced');
  expect(outcome.to).toBe('done');
});

test('reviews_with close: an unfinished review record refuses naming the unfinished review', () => {
  resetAll();
  blueprintState('test-adv-review', 'review', 1);
  const enteredAt = readState().phaseEnteredAt;
  const review = seedRecord('test-pa-reviewer', 'review', 'test-adv-review', {
    record: {
      opened_at: enteredAt + 10,
      completed_at: undefined,
      agent_id: 'agent-review-blocked',
      suspended_stop: { at: Date.now(), conditions: [] },
      tool_use_id: 'tu-review-unfinished'
    }
  });
  const g = seedAcceptedReviewGate('unfin-1', enteredAt + 20);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(outcome.status, 'the blocked re-review stops the close').toBe('refused');
  expect(outcome.message).toContain(specRef(review.abs));
  expect(outcome.message).toContain('unfinished');
  expect(outcome.message).toContain('agent-review-blocked');
  expect(outcome.message).toContain('still running');
  expect(outcome.message).toContain('recheck-completion.ts');
});

test('reviews_with close: a failed review record refuses through the failure scan', () => {
  resetAll();
  blueprintState('test-adv-review', 'review', 1);
  const enteredAt = readState().phaseEnteredAt;
  seedRecord('test-pa-reviewer', 'review', 'test-adv-review', {
    facts: [{ unit_id: 'u1', result: 'failed' }],
    record: { opened_at: enteredAt + 10, completed_at: enteredAt + 11, failure_evidence: 'residue coverage in review log' }
  });
  const g = seedAcceptedReviewGate('fail-1', enteredAt + 20);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(outcome.status, 'a failed review record refuses the close').toBe('refused');
  expect(outcome.message).toMatch(/failure_evidence|failed record/);
});

test('reviews_with close: an effort failure keyed to the review dispatch refuses', () => {
  resetAll();
  blueprintState('test-adv-review', 'review', 1);
  const enteredAt = readState().phaseEnteredAt;
  const review = seedRecord('test-pa-reviewer', 'review', 'test-adv-review', {
    record: { opened_at: enteredAt + 10, completed_at: undefined, tool_use_id: 'tu-review-effort' }
  });
  const reviewRecord = dispatches()[review.key];
  setHookField((s: any) => {
    s.effort_failures = s.effort_failures || {};
    s.effort_failures['session-adv:tu-review-effort'] = {
      skill: 'test-pa-reviewer', phase: 'review', handoff_path: reviewRecord.handoff_path,
      status: 'mismatch', record_id: 'ev-review-1'
    };
  });
  const g = seedAcceptedReviewGate('effort-1', enteredAt + 20);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g.abs) });
  expect(outcome.status, 'the review effort failure refuses the close').toBe('refused');
  expect(outcome.message).toContain('effort_failures');
});

test.each(['clean', 'failed'] as const)('reviews_with close: %s repair followed by a halted gate, completed review and accepted gate closes', (repairResult: 'clean' | 'failed') => {
  resetAll();
  blueprintState('test-adv-review', 'review', 1);
  const enteredAt = readState().phaseEnteredAt;
  // Failed gate-1: superseded by the clean rerun below.
  const g1 = seedRecord('test-pa-gate', 'review', 'test-adv-review', {
    reportDir: '/.spec/testing/gates/rev-cycle-g1',
    record: { opened_at: enteredAt + 10, completed_at: enteredAt + 11, failure_evidence: 'gate run 1 failed' }
  });
  writeRepairs(path.join(TEST_SPEC_ROOT, 'testing/gates/rev-cycle-g1'), g1.handoff.id, [
    { unit_id: 'u1', path: 'u1.txt', kind: 'fix', items: ['paragraph_drift: drift'] }
  ], 'test-adv-review');
  // The frozen envelope ties the repair to gate-1.
  const frozenDir = path.join(TEST_SPEC_ROOT, 'testing/gates/rev-cycle-g1', 'frozen');
  fs.mkdirSync(frozenDir, { recursive: true });
  const frozenAbs = path.join(frozenDir, g1.handoff.id + '.repairs.json');
  fs.copyFileSync(path.join(TEST_SPEC_ROOT, 'testing/gates/rev-cycle-g1', 'repairs.json'), frozenAbs);
  seedRecord('test-pa-repair', 'review', 'test-adv-review', {
    manifestPath: '/.spec/testing/gates/rev-cycle-g1/frozen/' + g1.handoff.id + '.repairs.json',
    record: {
      opened_at: enteredAt + 12,
      completed_at: enteredAt + 13,
      ...(repairResult === 'failed' ? { failure_evidence: 'repair worker HALT' } : {})
    }
  });
  seedRecord('test-pa-gate', 'review', 'test-adv-review', {
    reportDir: '/.spec/testing/gates/rev-cycle-g2',
    record: { opened_at: enteredAt + 14, completed_at: enteredAt + 15, failure_evidence: 'VERIFY_COPY_REVIEW_DUE' }
  });
  seedRecord('test-pa-reviewer', 'review', 'test-adv-review', {
    record: { opened_at: enteredAt + 16, completed_at: enteredAt + 17 }
  });
  const g3 = seedAcceptedReviewGate('cycle-g3', enteredAt + 20);
  const outcome = runDecide({ from: 'review', gateHandoff: specRef(g3.abs) });
  expect(outcome.status, 'the repair cycle closes beside the completed review: ' + JSON.stringify(outcome)).toBe('advanced');
  expect(outcome.to).toBe('done');
});
