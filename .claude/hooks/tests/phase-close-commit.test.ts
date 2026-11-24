/**
 * phase-close-commit Test (done-criteria 1-4)
 *
 * When a blueprint slot closes, including the advance to 'completed', the
 * close commits every changed, blocklist-filtered path under the closing
 * slot's declared roots (each closing dispatch's outputs.deliverable_dir,
 * plus advance-phase --manifest's output_dir). The close stages no root
 * hold; rewind and direct-mode retry transfers are unchanged.
 *
 * Drives the real admission (openDeclaredOutputAuthority), completion
 * (completeDispatch), checkpoint approval (resolveCheckpointGate),
 * enterBlueprintChecked and the advance-phase.ts spawn against a temp git
 * repo; isolation follows step-commit-baseline.test.ts.
 */

import { execFileSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { mutateHookStateStrict, readHookState, resolveCheckpointGate, withProgression, enterBlueprintChecked, deleteBlueprintPhaseRecords } from '../infrastructure/hook-state';
import type { CheckpointResolutionResult, SkillDispatch } from '../infrastructure/hook-state';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import { withLeaseLock } from '../infrastructure/session-lease';
import { invalidateGitConfigCache } from '../infrastructure/git-config';
import { openDeclaredOutputAuthority } from '../pretool/declared-output-window';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const SESSION = 'sess-pcc';
const SKILL = 'test-pcc-worker';
const DERIVE_SKILL = 'test-pcc-derive';
const BLUEPRINT = 'test-pcc-bp';
const NEXT_BLUEPRINT = 'test-pcc-next';
const PAR_BLUEPRINT = 'test-pcc-par';
const DERIVE_BLUEPRINT = 'test-pcc-derive-bp';
const FINALIZE_SKILL = 'test-pcc-finalize';
const FINALIZE_BLUEPRINT = 'test-pcc-finalize-bp';

let project: TempProjectRoot;
let previousCwd = '';
let handoffSeq = 0;

beforeAll(() => {
  project = createTempProjectRoot('phase-close-commit-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  process.chdir(project.root);

  execFileSync('git', ['init', project.root], { stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: project.root, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: project.root, stdio: 'pipe' });
  fs.writeFileSync(path.join(project.root, 'README.md'), '# Test\n');
  execFileSync('git', ['add', '.'], { cwd: project.root, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: project.root, stdio: 'pipe' });

  fs.mkdirSync(path.dirname(specPath('orchestrator', 'git-config.yaml')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
  invalidateGitConfigCache();

  const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
  );

  const pkgDir = path.join(project.root, '.claude', 'workspaces', 'global');
  fs.mkdirSync(path.join(pkgDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  const blueprintFrontmatter = (name: string, phases: string): string =>
    '---\nname: ' + name + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: test-pcc/\nplanning_root: .spec/workspaces/global/\nphases:\n' + phases + '---\n\n# ' + name + '\n';
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', BLUEPRINT + '.md'),
    blueprintFrontmatter(BLUEPRINT,
      '  - name: sys-phase\n    skill: ' + SKILL + '\n    actor: system\n' +
      '  - name: gate-phase\n    skill: ' + SKILL + '\n    checkpoint: true\n' +
      '  - name: last-phase\n    skill: ' + SKILL + '\n')
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', PAR_BLUEPRINT + '.md'),
    blueprintFrontmatter(PAR_BLUEPRINT,
      '  - name: par-phase\n    skill: ' + SKILL + '\n    parallelizable: true\n' +
      '  - name: after\n    skill: ' + SKILL + '\n')
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', NEXT_BLUEPRINT + '.md'),
    blueprintFrontmatter(NEXT_BLUEPRINT,
      '  - name: entry\n    skill: ' + SKILL + '\n')
  );

  // The derive fixture: a routed skill whose subroutine declares the
  // derived page-data directory under the handoff's bound output_path
  // (the committable artifact root), mirroring
  // dev-build-astro data-extraction-prep -> prep/derive-page-data.
  const deriveSkillDir = path.join(project.root, '.claude', 'skills', DERIVE_SKILL);
  fs.mkdirSync(path.join(deriveSkillDir, 'subroutines', 'prep'), { recursive: true });
  fs.writeFileSync(
    path.join(deriveSkillDir, 'SKILL.md'),
    '---\nname: ' + DERIVE_SKILL + '\nversion: "1.0.0"\ndescription: "Fixture routed skill"\nargument-kind: handoff\noutput-type: log\nroutes:\n  data-extraction-prep:\n    - prep/derive\n---\n\n# ' + DERIVE_SKILL + '\n'
  );
  fs.writeFileSync(
    path.join(deriveSkillDir, 'subroutines', 'prep', 'derive.md'),
    '---\nname: prep/derive\noutputs_written:\n  - path: "[output_path]/src/data/"\n    description: "Derived page data tree"\n---\n\n# derive\n'
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', DERIVE_BLUEPRINT + '.md'),
    blueprintFrontmatter(DERIVE_BLUEPRINT,
      '  - name: prep-phase\n    skill: ' + DERIVE_SKILL + '\n    route: data-extraction-prep\n' +
      '  - name: next-phase\n    skill: ' + SKILL + '\n')
  );

  // The finalize fixture: mirrors dev-build-astro page-assembly-finalize,
  // whose outputs_written declares a conditionally-written file —
  // robots.txt stays untouched when a project-authored override exists.
  const finalizeSkillDir = path.join(project.root, '.claude', 'skills', FINALIZE_SKILL);
  fs.mkdirSync(path.join(finalizeSkillDir, 'subroutines', 'finalize'), { recursive: true });
  fs.writeFileSync(
    path.join(finalizeSkillDir, 'SKILL.md'),
    '---\nname: ' + FINALIZE_SKILL + '\nversion: "1.0.0"\ndescription: "Fixture routed skill"\nargument-kind: handoff\noutput-type: log\nroutes:\n  page-assembly-finalize:\n    - finalize/assembly\n---\n\n# ' + FINALIZE_SKILL + '\n'
  );
  fs.writeFileSync(
    path.join(finalizeSkillDir, 'subroutines', 'finalize', 'assembly.md'),
    '---\nname: finalize/assembly\noutputs_written:\n  - path: "[output_path]/src/pages/404.astro"\n    description: "404 page written when none exists"\n  - path: "[output_path]/public/robots.txt"\n    description: "Static robots.txt written only when no project-authored override exists"\n---\n\n# assembly finalize\n'
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', FINALIZE_BLUEPRINT + '.md'),
    blueprintFrontmatter(FINALIZE_BLUEPRINT,
      '  - name: finalize-phase\n    skill: ' + FINALIZE_SKILL + '\n    route: page-assembly-finalize\n' +
      '  - name: next-phase\n    skill: ' + SKILL + '\n')
  );
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
  invalidateGitConfigCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'session-lease.json')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'session-lease.json'), JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));
});

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: project.root, encoding: 'utf8' }).replace(/\n$/, '');
}

function gitStatus(root: string): string {
  return git(['status', '--porcelain', '-uall', '--', root]);
}

function approveGate(): CheckpointResolutionResult {
  const prompt = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt: 'approve' }),
    cwd: project.root,
    env: { ...process.env },
    encoding: 'utf8',
    timeout: 30000
  });
  if (prompt.status !== 0) throw new Error('prompt hook failed: ' + String(prompt.stderr));
  const gate = readHookState(true).checkpoint_gate;
  if (!gate?.prompt_stamp) throw new Error('Expected the prompt hook to stamp the phase-close fixture');
  return resolveCheckpointGate({
    action: 'approve',
    phase: 'gate-phase',
    owner: 'approve-checkpoint',
    proof: { kind: 'stamp', stampedGate: { ...gate, prompt_stamp: gate.prompt_stamp } }
  });
}

function heldFiles(): Record<string, any> {
  return ((readHookState(true) as Record<string, unknown>).held_files ?? {}) as Record<string, any>;
}

function write(rel: string, content: string): void {
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

interface HandoffOpts {
  blueprint?: string;
  phase?: string;
  skill?: string;
  route?: string;
  deliverableDir?: string;
  items?: Array<{ unit_id: string; path?: string; output_path?: string }>;
  manifestPath?: string;
  inputs?: Record<string, unknown>;
}

function makeHandoff(label: string, opts: HandoffOpts = {}): { abs: string; rel: string; handoff: ParsedHandoff } {
  const n = ++handoffSeq;
  const rel = '.spec/orchestrator/handoffs/pcc-' + label + '-' + n + '.json';
  const outputs: Record<string, unknown> = { log_path: '.spec/testing/logs/' + (opts.skill ?? SKILL) + '/' + label + '-' + n + '.md' };
  if (opts.deliverableDir !== undefined) {
    outputs.deliverable_dir = opts.deliverableDir;
  }
  const inputs: Record<string, unknown> = { ...(opts.inputs ?? {}) };
  if (opts.manifestPath !== undefined) inputs.manifest_path = opts.manifestPath;
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'pcc-' + label + '-' + n,
    skill: opts.skill ?? SKILL,
    mode: opts.blueprint === undefined ? 'direct' : 'blueprint',
    inputs,
    outputs,
    user_confirmation: { proceed: true }
  };
  if (opts.route !== undefined) handoff.route = opts.route;
  if (opts.blueprint !== undefined) {
    handoff.blueprint = opts.blueprint;
    handoff.phase = opts.phase;
  }
  if (opts.items !== undefined) {
    handoff.work = { items: opts.items };
  }
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
  return { abs, rel, handoff: handoff as unknown as ParsedHandoff };
}

function admit(handoffPath: string, handoff: ParsedHandoff): void {
  openDeclaredOutputAuthority(handoffPath, handoff, {
    sessionId: SESSION,
    skillName: (handoff.skill as string) ?? SKILL,
    toolUseId: 'tu-' + (++handoffSeq)
  });
}

function dispatchRecord(rel: string): SkillDispatch {
  const record = readHookState(true).skill_dispatches?.[normalizeRepoRelative(rel)];
  expect(record, 'dispatch record for ' + rel).toBeDefined();
  return record!;
}

function writeLog(logPath: string, skill: string = SKILL): void {
  const abs = path.join(project.root, logPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\nskill: ' + skill + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');
}

/** Log with per-unit facts so the unit-outcome evaluator proves completions. */
function writeFactsLog(logPath: string, unitIds: string[]): void {
  const fm = [
    'skill: ' + SKILL,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...unitIds.flatMap((id) => [
      '  - unit_id: ' + id,
      '    result: done',
      '    outputs: []',
      '    findings: []'
    ])
  ].join('\n');
  const abs = path.join(project.root, logPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\n' + fm + '\n---\n\n# log\n');
}

function writeBlueprintState(blueprint: string, phase: string, index: number): void {
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'state.md')), { recursive: true });
  fs.writeFileSync(
    specPath('orchestrator', 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + blueprint + '\nworkflow_state: ready\nphase: ' + phase +
    '\ncurrent_phase_index: ' + index + '\nphase_entered_at: 1\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n'
  );
}

function readStatePhase(): string {
  const content = fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8');
  return (content.match(/^phase: (.+)$/m) ?? [])[1] ?? '';
}

function runEnter(blueprint: string): any {
  return withLeaseLock(null, () =>
    withProgression((state: any, snapshot: any, content: any) =>
      enterBlueprintChecked(state, snapshot, content, { blueprint, bindings: {}, atPhase: null })));
}

// ============================================================================
// Criterion 1: halted attempt, new-id retry, actor:system phase whose root
// is outputs.deliverable_dir, plus an undeclared side file under the root —
// the close leaves the root clean and stages no root hold.
// ============================================================================

test('P1: halted attempt + new-id retry on an actor:system phase ends with the declared root clean and no root hold', () => {
  writeBlueprintState(BLUEPRINT, 'sys-phase', 0);

  // First attempt halts: the record keeps failure_evidence, never freezes.
  const a = makeHandoff('p1a', { blueprint: BLUEPRINT, phase: 'sys-phase', deliverableDir: 'out-sys' });
  admit(a.rel, a.handoff);
  write('out-sys/real.txt', 'real v1\n');
  write('out-sys/side.txt', 'undeclared side file under the root\n');
  writeLog(a.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(a.rel), {
    skillName: SKILL,
    argsPath: a.rel,
    handoff: a.handoff,
    toolOutput: 'Log: ' + a.handoff.outputs.log_path + '\nstatus: failed'
  });
  expect(dispatchRecord(a.rel).failure_evidence, 'halted attempt carries failure evidence').toBeDefined();
  expect(dispatchRecord(a.rel).frozen, 'halted attempt never froze outputs').toBeUndefined();
  expect(readStatePhase(), 'halted attempt does not advance').toBe('sys-phase');

  // New-id retry of the same phase and root.
  const b = makeHandoff('p1b', { blueprint: BLUEPRINT, phase: 'sys-phase', deliverableDir: 'out-sys' });
  admit(b.rel, b.handoff);
  write('out-sys/real.txt', 'real v2\n');
  writeLog(b.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(b.rel), { skillName: SKILL, argsPath: b.rel, handoff: b.handoff });

  expect(readStatePhase(), 'auto-advance closed the system phase').toBe('gate-phase');
  expect(gitStatus('out-sys'), 'declared root clean after the close sweep').toBe('');
  expect(git(['show', 'HEAD:out-sys/side.txt']), 'undeclared side file committed under the root').toBe('undeclared side file under the root');
  expect(git(['show', 'HEAD:out-sys/real.txt']), 'latest real bytes committed').toBe('real v2');
  const rootHolds = Object.entries(heldFiles()).filter(([, entry]) => entry.kind === 'root');
  expect(rootHolds, 'no root hold staged at phase close').toEqual([]);

  // Checkpoint close sweeps the gate phase's own root the same way.
  const g = makeHandoff('p1g', { blueprint: BLUEPRINT, phase: 'gate-phase', deliverableDir: 'out-gate' });
  admit(g.rel, g.handoff);
  write('out-gate/g.txt', 'gate work\n');
  writeLog(g.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(g.rel), { skillName: SKILL, argsPath: g.rel, handoff: g.handoff });
  write('out-gate/drift.txt', 'dirty under the gate root before approval\n');
  write('outside-root.txt', 'outside every declared root\n');

  const resolution = approveGate();
  expect(resolution.status, 'gate resolves').toBe('resolved');
  expect(readStatePhase(), 'approval advanced to the last phase').toBe('last-phase');
  expect(gitStatus('out-gate'), 'gate root clean after the checkpoint close sweep').toBe('');
  expect(git(['show', 'HEAD:out-gate/drift.txt']), 'post-completion file under the gate root committed').toBe('dirty under the gate root before approval');
});

// ============================================================================
// Criterion 2: a slot close commits nothing outside the closing slot's
// declared roots — the same walk's outside edit is still uncommitted at end.
// ============================================================================

test('P2: a slot close never commits a path outside the closing slot\'s declared roots', () => {
  writeBlueprintState(BLUEPRINT, 'sys-phase', 0);
  write('outside-p2/mine.txt', 'operator-owned outside every root\n');

  const a = makeHandoff('p2', { blueprint: BLUEPRINT, phase: 'sys-phase', deliverableDir: 'out-p2' });
  admit(a.rel, a.handoff);
  write('out-p2/f.txt', 'inside the root\n');
  writeLog(a.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(a.rel), { skillName: SKILL, argsPath: a.rel, handoff: a.handoff });

  expect(readStatePhase(), 'auto-advance closed the phase').toBe('gate-phase');
  expect(gitStatus('out-p2'), 'declared root clean').toBe('');
  expect(gitStatus('outside-p2'), 'outside path still uncommitted').toContain('?? outside-p2/mine.txt');
  expect(fs.readFileSync(path.join(project.root, 'outside-p2/mine.txt'), 'utf8'), 'outside bytes untouched').toBe('operator-owned outside every root\n');
});

// ============================================================================
// Criterion 3: the last slot's roots commit at the advance to 'completed'
// and the walk receipt is still built from the records the close kept.
// ============================================================================

test('P3: the advance to completed commits the last slot\'s roots and the walk receipt is still built', () => {
  writeBlueprintState(BLUEPRINT, 'last-phase', 2);
  const a = makeHandoff('p3', { blueprint: BLUEPRINT, phase: 'last-phase', deliverableDir: 'out-last' });
  admit(a.rel, a.handoff);
  write('out-last/f.txt', 'final phase work\n');
  writeLog(a.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(a.rel), { skillName: SKILL, argsPath: a.rel, handoff: a.handoff });
  // A post-completion file under the closing root, dirty at close time.
  write('out-last/late.txt', 'late under the root\n');
  writeBlueprintState(BLUEPRINT, 'last-phase', 2);
  const b = makeHandoff('p3b', { blueprint: BLUEPRINT, phase: 'last-phase', deliverableDir: 'out-last' });
  admit(b.rel, b.handoff);
  writeLog(b.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(b.rel), { skillName: SKILL, argsPath: b.rel, handoff: b.handoff });

  expect(readStatePhase(), 'last slot advanced to completed').toBe('completed');
  expect(gitStatus('out-last'), 'last slot root clean after the completed advance').toBe('');
  expect(git(['show', 'HEAD:out-last/late.txt']), 'late file committed at the completed close').toBe('late under the root');

  // The records survived the close: the walk receipt is built on entry.
  expect(Object.keys(readHookState(true).skill_dispatches ?? {}).length, 'receipt evidence records kept at completed').toBeGreaterThan(0);
  const entered = runEnter(NEXT_BLUEPRINT);
  expect(entered.status, 'next blueprint enters').toBe('entered');
  expect(entered.receiptPath, 'walk receipt written from the kept records').not.toBeNull();
  const receipt = JSON.parse(fs.readFileSync(entered.receiptPath, 'utf8'));
  expect(receipt.finished, 'receipt marks the walk finished').toBe(true);
  expect(receipt.dispatches.length, 'receipt names the completed walk\'s dispatches').toBeGreaterThan(0);
});

// ============================================================================
// Criterion 4: a phase close stages no root hold; deleteBlueprintPhaseRecords
// returns the swept records' declared roots. Rewind holds and direct-mode
// retry transfers are covered by the unchanged rewind and retry-transfer
// suites.
// ============================================================================

test('P4: the close returns the swept records\' declared roots and stages no root hold', () => {
  writeBlueprintState(BLUEPRINT, 'gate-phase', 1);
  const swept = makeHandoff('p4s', { blueprint: BLUEPRINT, phase: 'sys-phase', deliverableDir: 'out-p4' });
  admit(swept.rel, swept.handoff);
  write('out-p4/s.txt', 'swept record bytes\n');
  writeLog(swept.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(swept.rel), { skillName: SKILL, argsPath: swept.rel, handoff: swept.handoff });
  // Seed the record back under the swept phase so the close has a record to
  // delete: the real walk above already advanced nothing (state was seeded
  // at gate-phase), so its record lingers as a straggler of an earlier phase.
  const kept = makeHandoff('p4k', { blueprint: BLUEPRINT, phase: 'gate-phase', deliverableDir: 'out-p4k' });
  admit(kept.rel, kept.handoff);

  const phases = parseBlueprintPhases(BLUEPRINT);
  expect(phases, 'fixture blueprint parses').not.toBeNull();
  let sweptRoots: string[] = [];
  mutateHookStateStrict((state) => {
    sweptRoots = deleteBlueprintPhaseRecords(state, BLUEPRINT, phases as any, 'gate-phase');
  });

  expect(sweptRoots, 'swept record contributes its declared root').toEqual(['out-p4']);
  expect(heldFiles(), 'phase close stages no hold entries').toEqual({});
  const records = readHookState(true).skill_dispatches ?? {};
  expect(records[normalizeRepoRelative(swept.rel)], 'swept-phase record deleted').toBeUndefined();
  expect(records[normalizeRepoRelative(kept.rel)], 'kept-slot record survives').toBeDefined();
});

// ============================================================================
// Criterion 1, advance-phase site: a manifest close commits changed paths
// under output_dir.
// ============================================================================

test('P5: advance-phase --manifest close commits changed paths under output_dir', () => {
  const manifestRel = '.spec/orchestrator/handoffs/manifest-p5.yaml';
  write(manifestRel, 'units:\n  - unit_id: u1\n    path: u1.md\noutput_dir: /out-par\n');

  writeBlueprintState(PAR_BLUEPRINT, 'par-phase', 0);
  const a = makeHandoff('p5', {
    blueprint: PAR_BLUEPRINT,
    phase: 'par-phase',
    items: [{ unit_id: 'u1', path: '/out-par/u1.md' }],
    manifestPath: '/' + manifestRel
  });
  admit(a.rel, a.handoff);
  write('out-par/u1.md', 'unit file\n');
  writeFactsLog(a.handoff.outputs.log_path, ['u1']);
  completeDispatch(dispatchRecord(a.rel), { skillName: SKILL, argsPath: a.rel, handoff: a.handoff });
  expect(readStatePhase(), 'parallelizable phase waits for advance-phase').toBe('par-phase');

  write('out-par/late.md', 'created after completion under output_dir\n');

  const result = spawnSync('bun', [ADVANCE_CLI, '--from', 'par-phase', '--manifest', '/' + manifestRel], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 30000
  });
  expect(result.status, 'advance-phase closes: ' + result.stderr + result.stdout).toBe(0);
  expect(readStatePhase(), 'phase advanced').toBe('after');
  expect(gitStatus('out-par'), 'output_dir clean after the manifest close sweep').toBe('');
  expect(git(['show', 'HEAD:out-par/late.md']), 'late file under output_dir committed').toBe('created after completion under output_dir');
});

test('P6: a units: [] manifest close still sweeps and commits output_dir', () => {
  // The derived-page-data lane writes its page data under the site project
  // root during the prep phase and carries zero extraction units; the
  // extraction close commits those files via the manifest output_dir sweep
  // with no generation record present.
  const manifestRel = '.spec/orchestrator/handoffs/manifest-p6.yaml';
  write(manifestRel, 'blueprint: ' + PAR_BLUEPRINT + '\noutput_dir: /out-zero\nunits: []\n');

  writeBlueprintState(PAR_BLUEPRINT, 'par-phase', 0);
  write('out-zero/src/data/services/plumbing.json', '{"slug":"plumbing"}\n');

  const result = spawnSync('bun', [ADVANCE_CLI, '--from', 'par-phase', '--manifest', '/' + manifestRel], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 30000
  });
  expect(result.status, 'zero-unit advance closes: ' + result.stderr + result.stdout).toBe(0);
  expect(readStatePhase(), 'phase advanced').toBe('after');
  expect(gitStatus('out-zero'), 'output_dir clean after the zero-unit close sweep').toBe('');
  expect(git(['show', 'HEAD:out-zero/src/data/services/plumbing.json']), 'derived file under output_dir committed').toBe('{"slug":"plumbing"}');
});

// ============================================================================
// P7 (criterion 5 routed written roots): a routed prep phase's close
// sweeps the route's outputs_written declarations, not only
// deliverable_dir — dev-build-astro data-extraction-prep derives page data
// under the bound output_path's src/data and its own close commits it.
// ============================================================================

test('P7: a routed prep phase close commits the route-declared outputs_written root', () => {
  writeBlueprintState(DERIVE_BLUEPRINT, 'prep-phase', 0);

  const a = makeHandoff('p7', {
    blueprint: DERIVE_BLUEPRINT,
    phase: 'prep-phase',
    skill: DERIVE_SKILL,
    route: 'data-extraction-prep',
    inputs: { output_path: '/test-pcc-site' }
  });
  admit(a.rel, a.handoff);
  write('test-pcc-site/src/data/services/plumbing.json', '{"slug":"plumbing"}\n');
  writeLog(a.handoff.outputs.log_path, DERIVE_SKILL);
  completeDispatch(dispatchRecord(a.rel), { skillName: DERIVE_SKILL, argsPath: a.rel, handoff: a.handoff });

  expect(readStatePhase(), 'prep phase advanced').toBe('next-phase');
  expect(gitStatus('test-pcc-site'), 'route-declared root clean after the prep close').toBe('');
  expect(git(['show', 'HEAD:test-pcc-site/src/data/services/plumbing.json']), 'derived page data committed at the writing phase close').toBe('{"slug":"plumbing"}');
});

// ============================================================================
// P8 (criterion 5 route-declared boundaries): outputs_written paths commit
// only what the phase authored since admission. A project-authored robots
// override edited before the phase stays uncommitted — the declaration is
// conditional, not commit ownership — while the file the phase did write
// commits at the same close.
// ============================================================================

test('P8: a route-declared file the phase did not write stays uncommitted at close', () => {
  writeBlueprintState(FINALIZE_BLUEPRINT, 'finalize-phase', 0);

  write('test-pcc-site2/public/robots.txt', 'User-agent: *\nDisallow: /private\n');
  git(['add', 'test-pcc-site2/public/robots.txt']);
  git(['commit', '-m', 'seed robots override']);
  write('test-pcc-site2/public/robots.txt', 'User-agent: *\nDisallow: /admin\n');

  const a = makeHandoff('p8', {
    blueprint: FINALIZE_BLUEPRINT,
    phase: 'finalize-phase',
    skill: FINALIZE_SKILL,
    route: 'page-assembly-finalize',
    inputs: { output_path: '/test-pcc-site2' }
  });
  admit(a.rel, a.handoff);
  write('test-pcc-site2/src/pages/404.astro', '---\ntitle: Not found\n---\n');
  writeLog(a.handoff.outputs.log_path, FINALIZE_SKILL);
  completeDispatch(dispatchRecord(a.rel), { skillName: FINALIZE_SKILL, argsPath: a.rel, handoff: a.handoff });

  expect(readStatePhase(), 'finalize phase advanced').toBe('next-phase');
  expect(git(['show', 'HEAD:test-pcc-site2/src/pages/404.astro']), 'phase-authored declared file committed at close').toBe('---\ntitle: Not found\n---');
  expect(git(['show', 'HEAD:test-pcc-site2/public/robots.txt']), 'pre-existing robots edit not claimed by the close').toBe('User-agent: *\nDisallow: /private');
  expect(gitStatus('test-pcc-site2/public'), 'operator robots edit still uncommitted').toContain('M test-pcc-site2/public/robots.txt');
});

// ============================================================================
// R6 (F1): a batch handoff declares both a directory and item paths; the
// close sweep must commit the whole declared directory, not just the item
// paths the admission baseline rooted on. Realistic source: batch-lane.ts
// emits deliverable_dir + work.items handoffs for repair lanes.
// ============================================================================

test('R6: a batch handoff with deliverable_dir and work.items sweeps the whole declared directory at close', () => {
  writeBlueprintState(BLUEPRINT, 'sys-phase', 0);
  const a = makeHandoff('r6', {
    blueprint: BLUEPRINT,
    phase: 'sys-phase',
    deliverableDir: 'out-batch',
    items: [{ unit_id: 'u1', output_path: 'out-batch/service.md' }]
  });
  admit(a.rel, a.handoff);
  write('out-batch/service.md', 'batch unit output\n');
  write('out-batch/notes.md', 'sibling under the declared directory\n');
  writeFactsLog(a.handoff.outputs.log_path, ['u1']);
  completeDispatch(dispatchRecord(a.rel), { skillName: SKILL, argsPath: a.rel, handoff: a.handoff });

  expect(readStatePhase(), 'auto-advance closed the batch phase').toBe('gate-phase');
  expect(gitStatus('out-batch'), 'declared directory clean after the close sweep').toBe('');
  expect(git(['show', 'HEAD:out-batch/service.md']), 'item output committed').toBe('batch unit output');
  expect(git(['show', 'HEAD:out-batch/notes.md']), 'directory sibling committed').toBe('sibling under the declared directory');
});

// ============================================================================
// R7 (F2): a staged rename inside a declared root enumerates both sides —
// the destination path and the source deletion. A rename whose destination
// leaves the declared root commits only the in-root deletion.
// ============================================================================

test('R7: a staged rename inside a declared root commits both sides at the close sweep', () => {
  writeBlueprintState(BLUEPRINT, 'sys-phase', 0);
  write('out-r/old.md', 'tracked page\n');
  git(['add', 'out-r/old.md']);
  git(['commit', '-m', 'seed tracked page']);

  const a = makeHandoff('r7', { blueprint: BLUEPRINT, phase: 'sys-phase', deliverableDir: 'out-r' });
  admit(a.rel, a.handoff);
  git(['mv', 'out-r/old.md', 'out-r/new.md']);
  writeLog(a.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(a.rel), { skillName: SKILL, argsPath: a.rel, handoff: a.handoff });

  expect(readStatePhase(), 'auto-advance closed the phase').toBe('gate-phase');
  expect(gitStatus('out-r'), 'declared root clean after the close sweep').toBe('');
  expect(git(['show', 'HEAD:out-r/new.md']), 'rename destination committed').toBe('tracked page');
  expect(git(['ls-tree', '--name-only', 'HEAD', 'out-r/old.md']), 'rename source deletion committed').toBe('');

  // A rename whose destination leaves the declared root commits only the
  // in-root deletion; the outside destination is never staged.
  const g = makeHandoff('r7g', { blueprint: BLUEPRINT, phase: 'gate-phase', deliverableDir: 'out-r2' });
  write('out-r2/gone.md', 'tracked gate page\n');
  git(['add', 'out-r2/gone.md']);
  git(['commit', '-m', 'seed gate page']);
  admit(g.rel, g.handoff);
  fs.mkdirSync(path.join(project.root, 'outside-r2'), { recursive: true });
  git(['mv', 'out-r2/gone.md', 'outside-r2/new.md']);
  writeLog(g.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(g.rel), { skillName: SKILL, argsPath: g.rel, handoff: g.handoff });

  const resolution = approveGate();
  expect(resolution.status, 'gate resolves').toBe('resolved');
  expect(gitStatus('out-r2'), 'in-root deletion committed at the close sweep').toBe('');
  expect(git(['ls-tree', '--name-only', 'HEAD', 'out-r2/gone.md']), 'source deletion committed').toBe('');
  expect(gitStatus('outside-r2'), 'outside destination never committed').toContain('outside-r2/new.md');
});

// ============================================================================
// R8 (F1 round 2): sweep roots are the declared deliverable_dir only. An
// item path outside the directory is never a sweep root, and a handoff with
// no declared directory sweeps no dispatch roots.
// ============================================================================

test('R8: an item outside the declared directory is not a sweep root; no directory means no dispatch roots', () => {
  writeBlueprintState(BLUEPRINT, 'sys-phase', 0);
  const a = makeHandoff('r8', {
    blueprint: BLUEPRINT,
    phase: 'sys-phase',
    deliverableDir: 'out-r8',
    items: [{ unit_id: 'u1', output_path: 'outside-r8/draft.md' }]
  });
  admit(a.rel, a.handoff);
  write('outside-r8/draft.md', 'item outside the declared directory\n');
  write('out-r8/inside.md', 'sibling inside the declared directory\n');
  writeFactsLog(a.handoff.outputs.log_path, ['u1']);
  completeDispatch(dispatchRecord(a.rel), { skillName: SKILL, argsPath: a.rel, handoff: a.handoff });

  expect(readStatePhase(), 'auto-advance closed the phase').toBe('gate-phase');
  expect(gitStatus('out-r8'), 'declared directory swept').toBe('');
  expect(git(['show', 'HEAD:out-r8/inside.md']), 'in-directory sibling committed').toBe('sibling inside the declared directory');
  expect(gitStatus('outside-r8'), 'outside item path never swept').toContain('?? outside-r8/draft.md');

  // The step commits the item. An edit after completion leaves the exact
  // item path dirty at approval, when a handoff without a directory must
  // contribute no sweep roots.
  const item = 'out-r8items/only.md';
  const g = makeHandoff('r8g', {
    blueprint: BLUEPRINT,
    phase: 'gate-phase',
    items: [{ unit_id: 'u1', output_path: item }]
  });
  admit(g.rel, g.handoff);
  write(item, 'completed item\n');
  writeFactsLog(g.handoff.outputs.log_path, ['u1']);
  completeDispatch(dispatchRecord(g.rel), { skillName: SKILL, argsPath: g.rel, handoff: g.handoff });
  write(item, 'edited after completion\n');

  const resolution = approveGate();
  expect(resolution.status, 'gate resolves').toBe('resolved');
  expect(readStatePhase(), 'approval advances to the last phase').toBe('last-phase');
  expect(gitStatus(item), 'edit to the exact item path remains uncommitted').toBe(' M ' + item);
  expect(git(['show', 'HEAD:' + item]), 'Git HEAD keeps the completed item').toBe('completed item');
});

// ============================================================================
// R9 (F2 round 2): a staged rename with a C-quoted non-ASCII origin must not
// abort the close commit; both sides land under the declared root.
// ============================================================================

test('R9: a staged rename with a C-quoted non-ASCII origin commits both sides at close', () => {
  writeBlueprintState(BLUEPRINT, 'sys-phase', 0);
  write('out-r9/café.md', 'page with non-ascii name\n');
  git(['add', 'out-r9/café.md']);
  git(['commit', '-m', 'seed non-ascii page']);

  const a = makeHandoff('r9', { blueprint: BLUEPRINT, phase: 'sys-phase', deliverableDir: 'out-r9' });
  admit(a.rel, a.handoff);
  git(['mv', 'out-r9/café.md', 'out-r9/menu.md']);
  writeLog(a.handoff.outputs.log_path);
  completeDispatch(dispatchRecord(a.rel), { skillName: SKILL, argsPath: a.rel, handoff: a.handoff });

  expect(readStatePhase(), 'auto-advance closed the phase').toBe('gate-phase');
  expect(gitStatus('out-r9'), 'declared root clean after the close sweep').toBe('');
  expect(git(['show', 'HEAD:out-r9/menu.md']), 'rename destination committed').toBe('page with non-ascii name');
  expect(git(['ls-tree', '--name-only', 'HEAD', 'out-r9/café.md']), 'rename source deletion committed').toBe('');
});
