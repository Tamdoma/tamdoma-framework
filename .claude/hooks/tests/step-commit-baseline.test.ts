/**
 * step-commit-baseline Test (done-criteria 1-6)
 *
 * Step commits take ownership from a dispatch-start baseline, not the whole
 * declared folder: a baseline captured at admission, a frozen candidate list
 * at verified completion, and holds for anything unproven (pre-existing file
 * edited by the step, post-completion drift, overlapping dispatch roots,
 * missing baseline). Drives the real admission (openDeclaredOutputAuthority),
 * completion (completeDispatch), checkpoint approval (resolveCheckpointGate)
 * and advance-phase.ts spawn against a temp git repo; isolation follows
 * step-commit-disposition.test.ts and phase-advance-replays.test.ts.
 */

import { execFileSync, spawnSync } from 'child_process';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { getCheckpointGate, invalidateCache as invalidateHookStateCache, mutateHookStateStrict, readHookState, resolveCheckpointGate } from '../infrastructure/hook-state';
import type { SkillDispatch, StampedCheckpointGate } from '../infrastructure/hook-state';
import { invalidateGitConfigCache } from '../infrastructure/git-config';
import { openDeclaredOutputAuthority } from '../pretool/declared-output-window';
import { completeDispatch } from '../posttool/skill-completion';
import { commitStepOutputs, readLiveHeldFiles } from '../infrastructure/step-commit';
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const SESSION = 'sess-baseline';
const SKILL = 'test-baseline-worker';
const BLUEPRINT = 'test-baseline-bp';

let project: TempProjectRoot;
let previousCwd = '';
let handoffSeq = 0;

beforeAll(() => {
  project = createTempProjectRoot('step-commit-baseline-');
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
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', BLUEPRINT + '.md'),
    '---\nname: ' + BLUEPRINT + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: test-baseline/\nplanning_root: .spec/workspaces/global/\nphases:\n' +
    '  - name: auto-phase\n    skill: ' + SKILL + '\n' +
    '  - name: gate-phase\n    skill: ' + SKILL + '\n    checkpoint: true\n' +
    '  - name: par-phase\n    skill: ' + SKILL + '\n    parallelizable: true\n' +
    '  - name: after\n    skill: ' + SKILL + '\n' +
    '---\n\n# ' + BLUEPRINT + '\n'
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
  // Handoff-skill dispatches are lease-scoped; seed the session lease.
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'session-lease.json')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'session-lease.json'), JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));
});

function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt }),
    env: { ...process.env },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 30000
  });
  if (reply.status !== 0) throw new Error('prompt hook failed: ' + String(reply.stderr));
}

function stampedGateProof(): { kind: 'stamp'; stampedGate: StampedCheckpointGate } {
  invalidateHookStateCache();
  const gate = getCheckpointGate();
  if (gate?.prompt_stamp === undefined) {
    throw new Error('checkpoint gate has no prompt stamp: ' + JSON.stringify(gate));
  }
  return { kind: 'stamp', stampedGate: gate as StampedCheckpointGate };
}

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: project.root, encoding: 'utf8' }).replace(/\n$/, '');
}

function headSha(): string {
  return git(['rev-parse', 'HEAD']);
}

function committedFiles(sha = 'HEAD'): string[] {
  const out = git(['show', '--format=', '--name-only', sha]);
  return out === '' ? [] : out.split('\n').filter(Boolean);
}

function stepCommits(): string[] {
  return readHookState(true).step_commits ?? [];
}

function heldFiles(): Record<string, any> {
  return ((readHookState(true) as Record<string, unknown>).held_files ?? {}) as Record<string, any>;
}

function sha256Of(rel: string): string {
  return createHash('sha256').update(fs.readFileSync(path.join(project.root, rel))).digest('hex');
}

function captureStderr(fn: () => void): string[] {
  const lines: string[] = [];
  const orig = console.error;
  console.error = (...args: unknown[]) => { lines.push(args.map(String).join(' ')); };
  try {
    fn();
  } finally {
    console.error = orig;
  }
  return lines;
}

interface HandoffOpts {
  blueprint?: string;
  phase?: string;
  deliverableDir?: string;
  items?: Array<{ unit_id: string; path?: string; output_path?: string }>;
  manifestPath?: string;
}

function makeHandoff(label: string, opts: HandoffOpts = {}): { abs: string; rel: string; handoff: ParsedHandoff } {
  const n = ++handoffSeq;
  const rel = '.spec/orchestrator/handoffs/bl-' + label + '-' + n + '.json';
  const outputs: Record<string, unknown> = { log_path: '.spec/testing/logs/' + SKILL + '/' + label + '-' + n + '.md' };
  if (opts.deliverableDir !== undefined) {
    outputs.deliverable_dir = opts.deliverableDir;
  }
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'bl-' + label + '-' + n,
    skill: SKILL,
    mode: opts.blueprint === undefined ? 'direct' : 'blueprint',
    inputs: opts.manifestPath === undefined ? {} : { manifest_path: opts.manifestPath },
    outputs,
    user_confirmation: { proceed: true }
  };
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

/** Real admission: opens the declared-output window and the dispatch record.
 * handoffPath is repo-relative, matching the pretool caller's normalized path. */
function admit(handoffPath: string, handoff: ParsedHandoff): void {
  openDeclaredOutputAuthority(handoffPath, handoff, {
    sessionId: SESSION,
    skillName: SKILL,
    toolUseId: 'tu-' + (++handoffSeq)
  });
}

function dispatchRecord(rel: string): SkillDispatch {
  const record = readHookState(true).skill_dispatches?.[normalizeRepoRelative(rel)];
  expect(record, 'dispatch record for ' + rel).toBeDefined();
  return record!;
}

function logPathOf(handoff: ParsedHandoff): string {
  return handoff.outputs.log_path;
}

function writeLog(logPath: string): void {
  const abs = path.join(project.root, logPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\nskill: ' + SKILL + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');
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

function writeBlueprintState(phase: string, index: number): void {
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'state.md')), { recursive: true });
  fs.writeFileSync(
    specPath('orchestrator', 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: ' + phase +
    '\ncurrent_phase_index: ' + index + '\nphase_entered_at: 1\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n'
  );
}

function readStatePhase(): string {
  const content = fs.readFileSync(specPath('orchestrator', 'state.md'), 'utf8');
  return (content.match(/^phase: (.+)$/m) ?? [])[1] ?? '';
}

function write(rel: string, content: string): void {
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

// ============================================================================
// C1: commit exactly the files new or changed since the dispatch baseline
// ============================================================================

test('C1: commit holds only files new or changed since baseline; pre-existing files stay uncommitted', () => {
  write('out-c1/pre.txt', 'pre-existing untracked\n');
  write('out-c1/stale.txt', 'stale v1\n');
  write('out-c1/clean.txt', 'clean v1\n');
  execFileSync('git', ['add', 'out-c1/stale.txt', 'out-c1/clean.txt'], { cwd: project.root });
  execFileSync('git', ['commit', '-m', 'seed'], { cwd: project.root });
  write('out-c1/stale.txt', 'stale modified before dispatch\n');

  const { rel, handoff } = makeHandoff('c1', { deliverableDir: 'out-c1' });
  admit(rel, handoff);

  // The step writes two new files and edits the previously clean tracked file.
  write('out-c1/a.txt', 'step a\n');
  write('out-c1/b.txt', 'step b\n');
  write('out-c1/clean.txt', 'clean v2 edited by step\n');
  writeLog(logPathOf(handoff));

  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });

  const files = committedFiles();
  expect(files.sort(), 'commit holds exactly the step files').toEqual(['out-c1/a.txt', 'out-c1/b.txt', 'out-c1/clean.txt'].sort());
  expect(git(['show', 'HEAD:out-c1/clean.txt']), 'clean.txt committed at step bytes').toBe('clean v2 edited by step');
  const status = git(['status', '--porcelain', '-uall', '--', 'out-c1']);
  expect(status, 'pre-existing untracked file stays uncommitted').toContain('?? out-c1/pre.txt');
  expect(status, 'pre-existing modified file stays uncommitted').toContain(' M out-c1/stale.txt');
  expect(fs.readFileSync(path.join(project.root, 'out-c1/pre.txt'), 'utf8'), 'pre bytes unchanged').toBe('pre-existing untracked\n');
  expect(fs.readFileSync(path.join(project.root, 'out-c1/stale.txt'), 'utf8'), 'stale bytes unchanged').toBe('stale modified before dispatch\n');
});

// ============================================================================
// C2: a pre-existing untracked/dirty file changed by the step is held
// ============================================================================

test('C2: a pre-existing file the step changed is held; proven siblings commit; phase still progresses', () => {
  write('out-c2/pre.txt', 'pre-existing\n');
  write('out-c2/stale.txt', 'stale v1\n');
  execFileSync('git', ['add', 'out-c2/stale.txt'], { cwd: project.root });
  execFileSync('git', ['commit', '-m', 'seed'], { cwd: project.root });
  write('out-c2/stale.txt', 'stale modified before dispatch\n');

  writeBlueprintState('auto-phase', 0);
  const { rel, handoff } = makeHandoff('c2', { blueprint: BLUEPRINT, phase: 'auto-phase', deliverableDir: 'out-c2' });
  admit(rel, handoff);

  // The step edits both pre-existing files and writes a proven new one.
  write('out-c2/pre.txt', 'pre-existing edited by step\n');
  write('out-c2/stale.txt', 'stale edited by step\n');
  write('out-c2/new.txt', 'step new\n');
  writeLog(logPathOf(handoff));

  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });

  expect(committedFiles('HEAD~1'), 'only the proven new file commits at the step').toEqual(['out-c2/new.txt']);
  // The close sweep commits the held pre-existing files under the declared root.
  expect(git(['show', 'HEAD:out-c2/pre.txt']), 'close commits the untracked hold bytes').toBe('pre-existing edited by step');
  expect(git(['show', 'HEAD:out-c2/stale.txt']), 'close commits the dirty-tracked hold bytes').toBe('stale edited by step');
  const status = git(['status', '--porcelain', '-uall', '--', 'out-c2']);
  expect(status, 'closing root clean after the sweep commit').toBe('');
  const held = heldFiles();
  expect(String(held['out-c2/pre.txt']?.reason), 'hold names the file and reason').toContain('changed since baseline: untracked');
  expect(String(held['out-c2/stale.txt']?.reason), 'hold names the dirty-tracked file').toContain('changed since baseline');
  expect(held['out-c2/new.txt'], 'the close stages no entry for the committed file').toBeUndefined();
  expect(readStatePhase(), 'phase progressed despite the hold').toBe('gate-phase');
});

// ============================================================================
// C3: commits after completion only consider the frozen list
// ============================================================================

test('C3a: checkpoint approval holds drift and ignores post-completion files', () => {
  writeBlueprintState('gate-phase', 1);
  const { rel, handoff } = makeHandoff('c3a', { blueprint: BLUEPRINT, phase: 'gate-phase', deliverableDir: 'out-c3a' });
  admit(rel, handoff);
  write('out-c3a/f.txt', 'step f\n');
  write('out-c3a/g.txt', 'step g\n');
  writeLog(logPathOf(handoff));

  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });
  expect(committedFiles().sort(), 'completion committed the frozen list').toEqual(['out-c3a/f.txt', 'out-c3a/g.txt']);

  // Drift and a post-completion file before the checkpoint approval commit.
  write('out-c3a/f.txt', 'drifted after completion\n');
  write('out-c3a/late.txt', 'created after completion\n');
  runPrompt('approve');
  const resolution = resolveCheckpointGate({ action: 'approve', phase: 'gate-phase', owner: 'approve-checkpoint', proof: stampedGateProof() });
  expect(resolution.status, 'gate resolves').toBe('resolved');
  if (resolution.status !== 'resolved') throw new Error('gate refused');
  expect(resolution.advancement?.status, 'phase advanced').toBe('advanced');

  expect(String(heldFiles()['out-c3a/f.txt']?.reason), 'drift hold names the file').toContain('content drift');
  // The close sweep commits the drift and the post-completion file.
  expect(git(['show', 'HEAD:out-c3a/f.txt']), 'close commits the drift bytes').toBe('drifted after completion');
  expect(git(['show', 'HEAD:out-c3a/late.txt']), 'close commits the post-completion file').toBe('created after completion');
  expect(fs.readFileSync(path.join(project.root, 'out-c3a/f.txt'), 'utf8'), 'worktree keeps drift bytes').toBe('drifted after completion\n');
  const status = git(['status', '--porcelain', '-uall', '--', 'out-c3a']);
  expect(status, 'closing root clean after the sweep commit').toBe('');
  expect(readStatePhase(), 'phase advanced on approval').toBe('par-phase');
  expect(stepCommits().filter((k) => k.startsWith('phase:')), 'held phase key unmarked').toEqual([]);
  expect(stepCommits(), 'close commit key marked').toContain('phase-close:test-baseline-bp:gate-phase:1');
});

test('C3b: advance-phase close holds drift and ignores post-completion files', () => {
  const manifestRel = '.spec/orchestrator/handoffs/manifest-c3b.yaml';
  write(manifestRel, 'units:\n  - unit_id: u1\n    path: u1.md\noutput_dir: /out-c3b\n');

  writeBlueprintState('par-phase', 2);
  const { rel, handoff } = makeHandoff('c3b', {
    blueprint: BLUEPRINT,
    phase: 'par-phase',
    items: [
      { unit_id: 'u1', path: '/out-c3b/u1.md' },
      { unit_id: 'u2', path: '/out-c3b/extra.md' }
    ],
    manifestPath: '/' + manifestRel
  });
  admit(rel, handoff);
  write('out-c3b/u1.md', 'unit file\n');
  write('out-c3b/extra.md', 'extra output\n');
  writeFactsLog(logPathOf(handoff), ['u1', 'u2']);

  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });
  expect(committedFiles().sort(), 'completion committed the frozen list').toEqual(['out-c3b/extra.md', 'out-c3b/u1.md']);

  write('out-c3b/extra.md', 'drifted after completion\n');
  write('out-c3b/late.md', 'created after completion\n');

  const result = spawnSync('bun', [ADVANCE_CLI, '--from', 'par-phase', '--manifest', '/' + manifestRel], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 30000
  });
  expect(result.status, 'advance-phase closes: ' + result.stderr + result.stdout).toBe(0);
  // The close sweep commits the drift and the post-completion file; the
  // staged drift hold is pruned by liveness so nothing prints.
  expect(git(['show', 'HEAD:out-c3b/extra.md']), 'close commits the drift bytes').toBe('drifted after completion');
  expect(git(['show', 'HEAD:out-c3b/late.md']), 'close commits the post-completion file').toBe('created after completion');
  const status = git(['status', '--porcelain', '-uall', '--', 'out-c3b']);
  expect(status, 'closing root clean after the sweep commit').toBe('');
  expect(readStatePhase(), 'phase advanced').toBe('after');
});

// ============================================================================
// held-print-summary C1/C3/C4: advance-phase prints the grouped held list
// ============================================================================

/** Seed live holds directly on hook state; files written untracked on disk. */
function seedHolds(holds: Array<{ path: string; reason: string; step: string; skill: string }>): void {
  for (const hold of holds) {
    write(hold.path, 'held bytes ' + hold.path + '\n');
  }
  mutateHookStateStrict((state) => {
    state.held_files = state.held_files ?? {};
    for (const hold of holds) {
      state.held_files[hold.path] = {
        kind: 'file',
        reason: hold.reason,
        step: hold.step,
        skill: hold.skill,
        commit_key: 'seed-key',
        held_at: 1
      };
    }
  });
}

function advance(manifestRel: string) {
  return spawnSync('bun', [ADVANCE_CLI, '--from', 'par-phase', '--manifest', '/' + manifestRel], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') },
    cwd: project.root,
    encoding: 'utf8',
    timeout: 30000
  });
}

test('held-print-summary C1/C3: advance prints grouped lines, a singleton full line, and each deleted untracked path once', () => {
  const manifestRel = '.spec/orchestrator/handoffs/manifest-hps.yaml';
  write(manifestRel, 'units:\n  - unit_id: u1\n    path: u1.md\noutput_dir: /out-hps\n');

  writeBlueprintState('par-phase', 2);
  const { rel, handoff } = makeHandoff('hps', {
    blueprint: BLUEPRINT,
    phase: 'par-phase',
    items: [{ unit_id: 'u1', path: '/out-hps/u1.md' }],
    manifestPath: '/' + manifestRel
  });
  admit(rel, handoff);
  write('out-hps/u1.md', 'unit file\n');
  writeFactsLog(logPathOf(handoff), ['u1']);

  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });
  expect(committedFiles(), 'completion committed the frozen list').toEqual(['out-hps/u1.md']);

  seedHolds([
    { path: 'out-grp/one.md', reason: 'commit pending at phase close', step: 'grp-step', skill: SKILL },
    { path: 'out-grp/two.md', reason: 'commit pending at phase close', step: 'grp-step', skill: SKILL },
    { path: 'out-grp/three.md', reason: 'commit pending at phase close', step: 'grp-step', skill: SKILL },
    { path: 'out-single/lone.md', reason: 'outputs never frozen', step: 'single-step', skill: SKILL },
    { path: 'gone/a.md', reason: 'changed since baseline: untracked', step: 'gone-step', skill: SKILL },
    { path: 'gone/b.md', reason: 'changed since baseline: untracked', step: 'gone-step', skill: SKILL }
  ]);
  fs.rmSync(path.join(project.root, 'gone/a.md'));
  fs.rmSync(path.join(project.root, 'gone/b.md'));

  const result = advance(manifestRel);
  expect(result.status, 'advance-phase closes: ' + result.stderr + result.stdout).toBe(0);
  const out = String(result.stdout);
  expect(out, 'group line with count and shared folder').toContain('held: commit pending at phase close — 3 paths under out-grp (step grp-step, skill ' + SKILL + ')');
  expect(out, 'singleton keeps its full line').toContain('held: outputs never frozen — out-single/lone.md (step single-step, skill ' + SKILL + ', commit seed-key)');
  expect(out, 'first deleted sibling shown missing once').toContain('held: changed since baseline: untracked — gone/a.md (step gone-step, skill ' + SKILL + ', commit seed-key) (missing)');
  expect(out, 'second deleted sibling shown missing once').toContain('held: changed since baseline: untracked — gone/b.md (step gone-step, skill ' + SKILL + ', commit seed-key) (missing)');
  expect(out, 'reader command named for the full list').toContain('bun .claude/hooks/scripts/held-files.ts');
  expect(readStatePhase(), 'phase advanced').toBe('after');

  // Shown once: the read that follows prunes both shown-once entries.
  const second = readLiveHeldFiles();
  expect(second.entries.some((entry) => entry.path === 'gone/a.md' || entry.path === 'gone/b.md'), 'missing siblings gone on the next read').toBe(false);
  expect(heldFiles()['gone/a.md'], 'missing untracked pruned from state').toBeUndefined();
  expect(heldFiles()['gone/b.md'], 'missing untracked pruned from state').toBeUndefined();
});

test('held-print-summary C4: advance prints no held text when the list is empty', () => {
  const manifestRel = '.spec/orchestrator/handoffs/manifest-empty.yaml';
  write(manifestRel, 'units:\n  - unit_id: u1\n    path: u1.md\noutput_dir: /out-empty\n');

  writeBlueprintState('par-phase', 2);
  const { rel, handoff } = makeHandoff('empty', {
    blueprint: BLUEPRINT,
    phase: 'par-phase',
    items: [{ unit_id: 'u1', path: '/out-empty/u1.md' }],
    manifestPath: '/' + manifestRel
  });
  admit(rel, handoff);
  write('out-empty/u1.md', 'unit file\n');
  writeFactsLog(logPathOf(handoff), ['u1']);

  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });
  expect(heldFiles(), 'no seeded holds').toEqual({});

  const result = advance(manifestRel);
  expect(result.status, 'advance-phase closes: ' + result.stderr + result.stdout).toBe(0);
  expect(String(result.stdout), 'empty held list prints nothing').not.toContain('held:');
  expect(String(result.stdout)).not.toContain('held-files.ts');
  expect(readStatePhase(), 'phase advanced').toBe('after');
});

test('C3c: SKIP at a checkpoint commits the frozen list through the same entry approval uses', () => {
  writeBlueprintState('gate-phase', 1);
  const { rel, handoff } = makeHandoff('c3c', { blueprint: BLUEPRINT, phase: 'gate-phase', deliverableDir: 'out-c3c' });
  admit(rel, handoff);
  write('out-c3c/f.txt', 'step f\n');
  write('out-c3c/g.txt', 'step g\n');
  writeLog(logPathOf(handoff));

  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });
  expect(committedFiles().sort(), 'completion committed the frozen list').toEqual(['out-c3c/f.txt', 'out-c3c/g.txt']);

  // Drift and a post-completion file before the checkpoint skip commit.
  write('out-c3c/f.txt', 'drifted after completion\n');
  write('out-c3c/late.txt', 'created after completion\n');

  const resolution = resolveCheckpointGate({ action: 'skip' });
  expect(resolution.status, 'gate resolves').toBe('resolved');
  if (resolution.status !== 'resolved') throw new Error('gate refused');
  expect(resolution.advancement?.status, 'phase advanced').toBe('advanced');

  expect(String(heldFiles()['out-c3c/f.txt']?.reason), 'drift hold names the file').toContain('content drift');
  // The close sweep commits the drift and the post-completion file.
  expect(git(['show', 'HEAD:out-c3c/f.txt']), 'close commits the drift bytes').toBe('drifted after completion');
  expect(git(['show', 'HEAD:out-c3c/late.txt']), 'close commits the post-completion file').toBe('created after completion');
  expect(fs.readFileSync(path.join(project.root, 'out-c3c/f.txt'), 'utf8'), 'worktree keeps drift bytes').toBe('drifted after completion\n');
  const status = git(['status', '--porcelain', '-uall', '--', 'out-c3c']);
  expect(status, 'closing root clean after the sweep commit').toBe('');
  expect(readStatePhase(), 'phase advanced on skip').toBe('par-phase');
  expect(stepCommits().filter((k) => k.startsWith('phase:')), 'held phase key unmarked').toEqual([]);
  expect(stepCommits(), 'close commit key marked').toContain('phase-close:test-baseline-bp:gate-phase:1');
  const outcome = Object.values(readHookState(true).checkpoint_outcomes ?? {}).find((o) => o.phase === 'gate-phase');
  expect(outcome?.outcome, 'skipped outcome recorded').toBe('skipped');
});

test('C3d: SKIP at a checkpoint with no worker outputs commits nothing', () => {
  writeBlueprintState('gate-phase', 1);
  mutateHookStateStrict((state) => {
    state.checkpoint_gate = {
      blueprint: BLUEPRINT, phase: 'gate-phase', phaseIndex: 1, skill: 'manual', scope: null,
      status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null,
      phase_entered_at: 1
    };
  });
  const sha = headSha();

  const lines = captureStderr(() => {
    const resolution = resolveCheckpointGate({ action: 'skip' });
    expect(resolution.status, 'gate resolves').toBe('resolved');
    if (resolution.status !== 'resolved') throw new Error('gate refused');
    expect(resolution.advancement?.status, 'phase advanced').toBe('advanced');
  });

  expect(headSha(), 'no commit is made').toBe(sha);
  expect(stepCommits().filter((k) => k.startsWith('phase:')), 'no phase commit key marked').toEqual([]);
  expect(readStatePhase(), 'phase advanced on skip').toBe('par-phase');
  expect(lines.some((l) => l.includes('no completed dispatch outputs')),
    'skip logged no worker outputs, got: ' + JSON.stringify(lines)).toBe(true);
});

// ============================================================================
// C4: overlap with another registered dispatch holds intersecting files
// ============================================================================

test('C4: files under roots intersecting another open dispatch hold, including after it is gone', () => {
  const a = makeHandoff('c4a', { deliverableDir: 'out-c4' });
  admit(a.rel, a.handoff);
  const b = makeHandoff('c4b', { deliverableDir: 'out-c4/deep' });
  admit(b.rel, b.handoff);

  // B does its work and completes before A finishes.
  write('out-c4/deep/b.txt', 'b work\n');
  writeLog(logPathOf(b.handoff));
  completeDispatch(dispatchRecord(b.rel), { skillName: SKILL, argsPath: b.rel, handoff: b.handoff });

  // B's record is gone entirely (completed, expired or deleted) before A commits.
  mutateHookStateStrict((state) => {
    delete state.skill_dispatches?.[normalizeRepoRelative(b.rel)];
    delete state.active_declared_output_windows?.[normalizeRepoRelative(b.rel)];
  });

  // A writes inside and outside the intersection.
  write('out-c4/solo.txt', 'a own\n');
  write('out-c4/deep/a-deep.txt', 'a inside intersection\n');
  writeLog(logPathOf(a.handoff));

  completeDispatch(dispatchRecord(a.rel), { skillName: SKILL, argsPath: a.rel, handoff: a.handoff });

  expect(committedFiles(), 'only the file outside the intersection commits').toEqual(['out-c4/solo.txt']);
  const status = git(['status', '--porcelain', '-uall', '--', 'out-c4']);
  expect(status).toContain('?? out-c4/deep/a-deep.txt');
  expect(String(heldFiles()['out-c4/deep/a-deep.txt']?.reason), 'overlap hold names the file').toContain('overlapping dispatch');
});

// ============================================================================
// C5: a hold is a distinct outcome and does not consume the commit key
// ============================================================================

test('C5: held outcome is distinct, prints reason and paths, and never marks the commit key', () => {
  write('out-c5/drifted.txt', 'frozen bytes\n');
  write('out-c5/clean.txt', 'committed bytes\n');
  const frozen = [
    { path: 'out-c5/drifted.txt', sha256: sha256Of('out-c5/drifted.txt'), state: 'commit' as const },
    { path: 'out-c5/clean.txt', sha256: sha256Of('out-c5/clean.txt'), state: 'commit' as const }
  ];

  // Drift the first file after the freeze.
  write('out-c5/drifted.txt', 'drifted bytes\n');

  const first = commitStepOutputs({
    blueprint: null, skill: SKILL, step: 'phase-x', index: 1, total: 2,
    files: frozen, commitKey: 'c5-key'
  });

  expect(first.outcome, 'held is a distinct outcome').toBe('held');
  expect(first.committed, 'proven sibling committed').toBe(true);
  expect(first.holds.map((h) => h.path), 'hold names the drifted path').toEqual(['out-c5/drifted.txt']);
  expect(String(heldFiles()['out-c5/drifted.txt']?.reason), 'held list names the hold').toContain('content drift');
  expect(stepCommits(), 'held attempt must not mark the key').not.toContain('c5-key');
  expect(committedFiles(), 'only the proven file committed').toEqual(['out-c5/clean.txt']);

  // A later attempt with the same key and the same frozen list is not refused
  // as a duplicate: the drifted file, restored to its frozen bytes, commits.
  write('out-c5/drifted.txt', 'frozen bytes\n');
  const second = commitStepOutputs({
    blueprint: null, skill: SKILL, step: 'phase-x', index: 1, total: 2,
    files: frozen, commitKey: 'c5-key'
  });
  expect(second.outcome, 'retry is not refused as duplicate').toBe('committed');
  expect(second.committed, 'retry commits the remainder').toBe(true);
  expect(stepCommits()).toContain('c5-key');
  expect(committedFiles(), 'drifted file joins the earlier commit').toEqual(['out-c5/drifted.txt']);
});

// ============================================================================
// C6: a missing or failed baseline holds; no fallback scan
// ============================================================================

test('C6: a dispatch without a captured baseline holds every candidate', () => {
  // A record with no baseline at all (legacy shape) completes; its step commit
  // must hold rather than fall back to scanning the declared folder. The close
  // sweep still commits the file under the record's declared root.
  writeBlueprintState('auto-phase', 0);
  const { rel, handoff } = makeHandoff('c6', { blueprint: BLUEPRINT, phase: 'auto-phase', deliverableDir: 'out-c6' });
  admit(rel, handoff);
  mutateHookStateStrict((state) => {
    const record = state.skill_dispatches?.[normalizeRepoRelative(rel)];
    if (record) delete (record as unknown as Record<string, unknown>).baseline;
  });
  const before = headSha();

  write('out-c6/f.txt', 'step f\n');
  writeLog(logPathOf(handoff));
  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });

  expect(git(['rev-parse', 'HEAD~1']), 'the step commit itself adds nothing').toBe(before);
  expect(git(['show', 'HEAD:out-c6/f.txt']), 'close sweep commits under the declared root').toBe('step f');
  expect(git(['status', '--porcelain', '-uall', '--', 'out-c6']), 'closing root clean after the sweep commit').toBe('');
  expect(String(heldFiles()['out-c6/f.txt']?.reason), 'hold names the reason').toContain('baseline-missing');
  expect(readStatePhase(), 'phase progressed despite the hold').toBe('gate-phase');
});

test('C6b: a failed baseline capture holds every candidate, even after the failure is repaired', () => {
  // A baseline path whose bytes cannot be read during admission persists
  // baseline.error on the record. Even after the failing condition is gone
  // the completion holds every candidate — a persisted capture error is never
  // retried silently and never falls back to scanning the declared folder.
  write('out-c6e/locked.txt', 'pre-existing bytes\n');
  fs.chmodSync(path.join(project.root, 'out-c6e/locked.txt'), 0o000);
  const { rel, handoff } = makeHandoff('c6e', { deliverableDir: 'out-c6e' });
  admit(rel, handoff);
  fs.chmodSync(path.join(project.root, 'out-c6e/locked.txt'), 0o644);
  const record = dispatchRecord(rel);
  expect(record.baseline?.error, 'capture error persisted: ' + JSON.stringify(record.baseline)).toContain('locked.txt');

  const before = headSha();
  const indexBefore = git(['diff', '--cached']);
  write('out-c6e/f.txt', 'step f\n');
  writeLog(logPathOf(handoff));
  completeDispatch(dispatchRecord(rel), { skillName: SKILL, argsPath: rel, handoff });

  const after = dispatchRecord(rel);
  expect(after.frozen_error, 'freeze reports the persisted capture failure').toContain('baseline capture failed');
  expect(headSha(), 'nothing commits after a failed baseline').toBe(before);
  const status = git(['status', '--porcelain', '-uall', '--', 'out-c6e']);
  expect(status, 'pre-existing file stays uncommitted').toContain('?? out-c6e/locked.txt');
  expect(status, 'step file stays uncommitted').toContain('?? out-c6e/f.txt');
  expect(git(['diff', '--cached']), 'index untouched').toBe(indexBefore);
  expect(String(heldFiles()['out-c6e/f.txt']?.reason), 'hold names the baseline reason').toContain('baseline-missing');
  expect(after.completed_at, 'completion still finalizes despite the hold').not.toBeUndefined();
});

test.each([undefined, '.spec/empty-root-output'])('F1: empty roots freeze no unrelated files (%s)', (deliverableDir: string | undefined) => {
  const label: string = deliverableDir === undefined ? 'absent' : 'excluded';
  const unrelated: string = 'out-empty-' + label + '/operator.txt';
  write(unrelated, 'operator-owned before admission\n');
  const { rel, handoff } = makeHandoff('empty-' + label, { deliverableDir });
  admit(rel, handoff);
  expect(dispatchRecord(rel).baseline!.roots).toEqual([]);
  if (deliverableDir !== undefined) {
    write(deliverableDir + '/proof.txt', 'excluded output\n');
  }
  writeLog(logPathOf(handoff));
  const before: string = headSha();
  const statusBefore: string = git(['status', '--porcelain', '-uall', '--', unrelated]);
  const indexBefore: string = git(['diff', '--cached']);

  completeDispatch(dispatchRecord(rel), { skillName: SKILL, argsPath: rel, handoff });

  expect(dispatchRecord(rel).frozen).toEqual([]);
  expect(headSha()).toBe(before);
  expect(git(['status', '--porcelain', '-uall', '--', unrelated])).toBe(statusBefore);
  expect(git(['diff', '--cached'])).toBe(indexBefore);
  expect(fs.readFileSync(path.join(project.root, unrelated), 'utf8')).toBe('operator-owned before admission\n');
});

// ============================================================================
// C2b: a checkpoint phase with two completed records commits both records'
// leftover files under their declared roots at the sweep — the earlier one
// unfrozen contributes its root, the later one its drifted bytes.
// ============================================================================

test('C2b: a checkpoint phase with two completed records commits both records\' leftovers under their roots', () => {
  writeBlueprintState('gate-phase', 1);

  // Earlier record: admitted and completed, then left unfrozen (frozen
  // removed, baseline kept) so its evidence is the unproven root.
  const earlier = makeHandoff('c2b-earlier', { blueprint: BLUEPRINT, phase: 'gate-phase', deliverableDir: 'out-c2b-a' });
  admit(earlier.rel, earlier.handoff);
  write('out-c2b-a/held.txt', 'earlier held\n');
  writeLog(logPathOf(earlier.handoff));
  completeDispatch(dispatchRecord(earlier.rel), { skillName: SKILL, argsPath: earlier.rel, handoff: earlier.handoff });

  // Later record on the same checkpoint phase, holding a drift file.
  const later = makeHandoff('c2b-later', { blueprint: BLUEPRINT, phase: 'gate-phase', deliverableDir: 'out-c2b-b' });
  admit(later.rel, later.handoff);
  write('out-c2b-b/held.txt', 'later v1\n');
  writeLog(logPathOf(later.handoff));
  completeDispatch(dispatchRecord(later.rel), { skillName: SKILL, argsPath: later.rel, handoff: later.handoff });

  // Strip the earlier record's frozen list; the sweep must still list it.
  mutateHookStateStrict((state) => {
    const record = state.skill_dispatches?.[normalizeRepoRelative(earlier.rel)];
    if (record) delete record.frozen;
  });
  write('out-c2b-b/held.txt', 'later drifted\n');

  runPrompt('approve');
  const resolution = resolveCheckpointGate({ action: 'approve', phase: 'gate-phase', owner: 'approve-checkpoint', proof: stampedGateProof() });
  expect(resolution.status, 'gate resolves').toBe('resolved');
  if (resolution.status !== 'resolved') throw new Error('gate refused');
  expect(resolution.advancement?.status, 'phase advanced').toBe('advanced');

  // The close sweep commits both records' leftover files: the earlier
  // record's unfrozen root contributes its held file, the later record's
  // drift commits under its declared root.
  expect(git(['show', 'HEAD:out-c2b-a/held.txt']), 'earlier record\'s held file commits').toBe('earlier held');
  expect(git(['show', 'HEAD:out-c2b-b/held.txt']), 'later record\'s drift commits').toBe('later drifted');
  expect(git(['status', '--porcelain', '-uall', '--', 'out-c2b-a', 'out-c2b-b']), 'closing roots clean').toBe('');
  const held = heldFiles();
  const earlierEntries = Object.keys(held).filter((p) => String(p).startsWith('out-c2b-a'));
  expect(earlierEntries, 'the unfrozen earlier record stages no root hold').toEqual([]);
  const laterHold = held['out-c2b-b/held.txt'];
  expect(String(laterHold?.reason), 'later record\'s drift hold listed').toContain('content drift');
  expect(Object.keys(readHookState(true).skill_dispatches ?? {}), 'phase records deleted at close').toHaveLength(0);
});
