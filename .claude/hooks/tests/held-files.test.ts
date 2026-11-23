/**
 * held-files Test (held-file-list done-criteria 1-6)
 *
 * The open hold list on hook state: commitStepOutputs writes an entry per
 * hold and per unproven root on every exit, the record sweep lists every
 * deleted record's evidence, the reader prunes by tracked-and-clean /
 * porcelain-empty liveness, and the four print points emit the live list.
 * held-print-summary C1-C5: the automatic print points emit the grouped
 * form through renderHeldPrint — one line per (reason, step, skill)
 * group, full lines for lone paths and missing entries, a reader-command
 * line only when a group collapses — while the reader script keeps
 * printing every entry's full line.
 * Real git against a temp repo; isolation follows
 * step-commit-disposition.test.ts.
 */

import { execFileSync, spawnSync } from 'child_process';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import {
  deleteBlueprintPhaseRecords,
  mutateHookStateStrict,
  readHookState,
  renderHeldPrint,
  takeCompletionNotices,
  writeHookState
} from '../infrastructure/hook-state';
import type { LiveHeldEntry } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import type { FrozenStepFile, HeldFileEntry } from '../infrastructure/hook-state-core';
import { invalidateGitConfigCache } from '../infrastructure/git-config';
import { openDeclaredOutputAuthority } from '../pretool/declared-output-window';
import { completeDispatch } from '../posttool/skill-completion';
import { commitStepOutputs } from '../infrastructure/step-commit';
import type { StepCommitResult } from '../infrastructure/step-commit';
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const READER_SCRIPT = path.join(SOURCE_ROOT, '.claude/hooks/scripts/held-files.ts');
const SESSION = 'sess-held';
const SKILL = 'test-held-worker';
const BLUEPRINT = 'test-held-bp';

let project: TempProjectRoot;
let previousCwd = '';
let handoffSeq = 0;

function liveHeld(): { entries: LiveHeldEntry[]; lines: string[] } {
  // Lazy require: the reader does not exist until the leaf lands; tests fail
  // on the missing function, not on module load.
  const { readLiveHeldFiles } = require('../infrastructure/step-commit');
  return readLiveHeldFiles();
}

function heldFiles(): Record<string, any> {
  return ((readHookState(true) as Record<string, unknown>).held_files ?? {}) as Record<string, any>;
}

beforeAll(() => {
  project = createTempProjectRoot('held-files-');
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
    '---\nname: ' + BLUEPRINT + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: test-held/\nplanning_root: .spec/workspaces/global/\nphases:\n  - name: auto\n    skill: ' + SKILL + '\n  - name: next\n    skill: ' + SKILL + '\n---\n\n# ' + BLUEPRINT + '\n'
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
  fs.writeFileSync(specPath('orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
  invalidateGitConfigCache();
  // Handoff-skill dispatches are lease-scoped; seed the session lease.
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'session-lease.json')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'session-lease.json'), JSON.stringify({ session_id: SESSION, last_seen: Date.now() }));
});

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: project.root, encoding: 'utf8' }).trim();
}

function committedFiles(sha = 'HEAD'): string[] {
  const out = git(['show', '--format=', '--name-only', sha]);
  return out === '' ? [] : out.split('\n').filter(Boolean);
}

function write(rel: string, content: string): void {
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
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

function commitArgs(key: string, files: FrozenStepFile[], unproven?: { roots: string[]; reason: string }[]) {
  return {
    blueprint: null,
    skill: SKILL,
    step: 'phase-x',
    index: 1,
    total: 3,
    files,
    unproven,
    commitKey: key
  };
}

function writeBlueprintHandoffFile(rel: string, phase: string): string {
  const abs = path.join(project.root, '.spec', 'orchestrator', 'handoffs', rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify({
    $schema: 'handoff-v1',
    id: rel.replace(/[^a-z0-9]/gi, '-'),
    mode: 'blueprint',
    skill: SKILL,
    blueprint: BLUEPRINT,
    phase,
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/' + SKILL + '/2026-11-12-' + phase + '.md', deliverable_dir: '/held-out/' + phase },
    work: { items: [{ unit_id: 'u1', output_path: '/held-out/' + phase + '/x.md' }] }
  }, null, 2));
  return '/.spec/orchestrator/handoffs/' + rel;
}

// Minimal ParsedPhase set for direct deleteBlueprintPhaseRecords calls:
// 'auto' and 'stale' leave, 'next' is the entered slot and survives.
function sweepPhases(): Array<Record<string, unknown>> {
  return [
    { name: 'auto', skill: SKILL, checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null },
    { name: 'next', skill: SKILL, checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null },
    { name: 'stale', skill: SKILL, checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null }
  ];
}

function seededRecord(key: string, handoffPath: string, record: Record<string, unknown>): void {
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches ?? {};
    state.skill_dispatches[key] = {
      session_id: SESSION,
      skill: SKILL,
      handoff_path: handoffPath,
      log_path: '/.spec/testing/logs/test-held-worker/2026-11-12-x.md',
      window_key: key,
      opened_at: 1000,
      completed_at: 2000,
      ...record
    };
  });
}

function writeBlueprintState(phase: string, index: number): void {
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'state.md')), { recursive: true });
  fs.writeFileSync(
    specPath('orchestrator', 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: ' + phase +
    '\ncurrent_phase_index: ' + index + '\nphase_entered_at: 1\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n'
  );
}

function makeHandoff(label: string, opts: { deliverableDir?: string } = {}): { abs: string; rel: string; handoff: ParsedHandoff } {
  const n = ++handoffSeq;
  const rel = '.spec/orchestrator/handoffs/held-' + label + '-' + n + '.json';
  const outputs: Record<string, unknown> = { log_path: '.spec/testing/logs/' + SKILL + '/2026-11-12-held-' + label + '-' + n + '.md' };
  if (opts.deliverableDir !== undefined) {
    outputs.deliverable_dir = opts.deliverableDir;
  }
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'held-' + label + '-' + n,
    skill: SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: 'auto',
    inputs: {},
    outputs,
    user_confirmation: { proceed: true }
  };
  const abs = path.join(project.root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
  return { abs, rel, handoff: handoff as unknown as ParsedHandoff };
}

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

function writeLog(logPath: string): void {
  const abs = path.join(project.root, logPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '---\nskill: ' + SKILL + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');
}

// ============================================================================
// C1: every hold reason class lands in the list
// ============================================================================

test('C1: every hold reason class lands in the held list; what commits is unchanged', () => {
  write('c1/proven.txt', 'proven\n');
  write('c1/drifted.txt', 'drifted\n');
  write('c1-root/u.txt', 'unproven\n');
  const files: FrozenStepFile[] = [
    { path: 'c1/hold-overlap.txt', sha256: null, state: 'hold', reason: 'overlapping dispatch' },
    { path: 'c1/drifted.txt', sha256: 'stale-hash', state: 'commit' },
    { path: 'c1/deleted.txt', sha256: 'gone-hash', state: 'commit' },
    { path: 'c1/proven.txt', sha256: sha256Of('c1/proven.txt'), state: 'commit' }
  ];

  const first = commitStepOutputs(commitArgs('c1-key', files, [{ roots: ['c1-root'], reason: 'baseline-missing' }]));

  expect(first.outcome).toBe('held');
  expect(first.committed, 'proven remainder still commits').toBe(true);
  expect(committedFiles(), 'only the proven file commits').toEqual(['c1/proven.txt']);

  const held = heldFiles();
  expect(held['c1/hold-overlap.txt']?.reason, 'frozen hold reason').toBe('overlapping dispatch');
  expect(held['c1/drifted.txt']?.reason, 'drift hold reason').toBe('content drift');
  expect(held['c1/deleted.txt']?.reason, 'deleted-file drift reason').toBe('content drift (file deleted)');
  expect(held['c1-root/u.txt']?.reason, 'unproven file reason').toBe('baseline-missing');
  expect(held['c1-root']?.reason, 'unproven root kept apart from files').toBe('baseline-missing');
  expect(held['c1-root']?.kind).toBe('root');
  for (const p of ['c1/hold-overlap.txt', 'c1/drifted.txt', 'c1/deleted.txt', 'c1-root/u.txt']) {
    expect(held[p]?.kind).toBe('file');
    expect(held[p]?.step).toBe('phase-x');
    expect(held[p]?.skill).toBe(SKILL);
    expect(held[p]?.commit_key).toBe('c1-key');
    expect(typeof held[p]?.held_at).toBe('number');
  }
  const firstHeldAt = held['c1/hold-overlap.txt']?.held_at;

  // A later hold replaces the reason, keeps the first held_at, and updating
  // one commit never clears other paths.
  write('c1/drifted.txt', 'drifted again\n');
  const second = commitStepOutputs(commitArgs('c1-key-2', [
    { path: 'c1/hold-overlap.txt', sha256: null, state: 'hold', reason: 'claimed by multiple attempts' }
  ]));
  expect(second.outcome).toBe('held');
  const after = heldFiles();
  expect(after['c1/hold-overlap.txt']?.reason, 'later hold replaces the reason').toBe('claimed by multiple attempts');
  expect(after['c1/hold-overlap.txt']?.commit_key).toBe('c1-key-2');
  expect(after['c1/hold-overlap.txt']?.held_at, 'first-held time preserved').toBe(firstHeldAt);
  expect(after['c1/drifted.txt'], 'another commit\'s entries untouched').toBeDefined();
  expect(after['c1-root'], 'another commit\'s roots untouched').toBeDefined();
});

test('C1: an unproven-root enumeration failure lists the root as a failed-enumeration fact', () => {
  write('c1e/x.txt', 'x\n');
  fs.renameSync(path.join(project.root, '.git'), path.join(project.root, '.git.bak'));

  let result: StepCommitResult;
  try {
    result = commitStepOutputs(commitArgs('c1e-key', [
      { path: 'c1e/x.txt', sha256: null, state: 'hold', reason: 'overlapping dispatch' }
    ], [{ roots: ['c1e-root'], reason: 'baseline-missing' }]));
  } finally {
    fs.renameSync(path.join(project.root, '.git.bak'), path.join(project.root, '.git'));
  }

  expect(result!.outcome).toBe('git-failure');
  const held = heldFiles();
  expect(held['c1e/x.txt'], 'holds computed before the failure are written').toBeDefined();
  expect(held['c1e-root'], 'the unenumerable root is listed').toBeDefined();
  expect(held['c1e-root']?.kind).toBe('root');
  expect(String(held['c1e-root']?.reason), 'reason names the enumeration failure').toContain('enumeration failed');
  expect(held['c1e-root']?.commit_key).toBe('c1e-key');
});

test('C1: enumeration failure retains every root from every unproven source', () => {
  const sources: { roots: string[]; reason: string }[] = [
    { roots: ['c1e-all/first.md', 'c1e-all/second.md'], reason: 'baseline-missing' },
    { roots: ['c1e-all/later.md'], reason: 'outputs never frozen' }
  ];
  fs.renameSync(path.join(project.root, '.git'), path.join(project.root, '.git.bak'));

  let result: StepCommitResult;
  try {
    result = commitStepOutputs(commitArgs('c1e-all-key', [], sources));
  } finally {
    fs.renameSync(path.join(project.root, '.git.bak'), path.join(project.root, '.git'));
  }

  expect(result.outcome).toBe('git-failure');
  const held: Record<string, HeldFileEntry> = heldFiles();
  expect(Object.keys(held).sort()).toEqual(sources.flatMap(source => source.roots).sort());
  expect(held['c1e-all/first.md'].reason).toContain('enumeration failed');
  expect(held['c1e-all/second.md'].reason).toBe('baseline-missing');
  expect(held['c1e-all/later.md'].reason).toBe('outputs never frozen');
});

test('C1: a git failure mid-commit still lists the computed holds', () => {
  write('c1g/proven.txt', 'proven\n');
  const lockPath = path.join(project.root, '.git', 'index.lock');
  fs.writeFileSync(lockPath, 'locked\n');

  let result: StepCommitResult;
  try {
    result = commitStepOutputs(commitArgs('c1g-key', [
      { path: 'c1g/drift.txt', sha256: null, state: 'hold', reason: 'content drift' },
      { path: 'c1g/proven.txt', sha256: sha256Of('c1g/proven.txt'), state: 'commit' }
    ]));
  } finally {
    fs.rmSync(lockPath, { force: true });
  }

  expect(result!.outcome).toBe('git-failure');
  expect(heldFiles()['c1g/drift.txt']?.reason).toBe('content drift');
});

// ============================================================================
// C2: the record sweep returns every deleted record's declared roots
// ============================================================================

test('C2: the record sweep returns every deleted record\'s declared roots, other phases included', () => {
  const handoffAuto = writeBlueprintHandoffFile('h-auto.json', 'auto');
  const handoffStale = writeBlueprintHandoffFile('h-stale.json', 'stale');
  seededRecord('auto-key', handoffAuto, {
    baseline: { roots: ['held-out/auto'], captured_at: 1, entries: {} },
    work_identity: { skill: SKILL, handoff_path: handoffAuto, blueprint: BLUEPRINT, bindings: {}, phase: 'auto', phase_entered_at: 1, units: ['u1'] },
    frozen: [{ path: 'held-out/auto/held.md', sha256: 'x', state: 'hold', reason: 'overlapping dispatch' }]
  });
  // 'stale' is not the closing phase: its records are swept too, and an
  // unfrozen record contributes its unproven roots.
  seededRecord('stale-key', handoffStale, {
    baseline: { roots: ['held-out/stale'], captured_at: 1, entries: {} }
  });

  const roots = mutateHookStateStrict((state) =>
    deleteBlueprintPhaseRecords(state, BLUEPRINT, sweepPhases() as never[], 'next'));

  expect(roots.sort(), 'sweep returns the swept records\' declared roots').toEqual(['held-out/auto', 'held-out/stale']);
  expect(heldFiles(), 'the close stages no hold entries').toEqual({});
  expect(Object.keys(readHookState(true).skill_dispatches ?? {}), 'records still deleted').toHaveLength(0);
});

test('C2: auto-advance keeps the completion\'s own hold reason through the sweep', () => {
  write('out-hold/pre.txt', 'pre-existing\n');
  writeBlueprintState('auto', 0);
  const { rel, handoff } = makeHandoff('c2-auto', { deliverableDir: 'out-hold' });
  admit(rel, handoff);
  write('out-hold/pre.txt', 'edited after admission\n');
  write('out-hold/new.txt', 'new output\n');
  writeLog(handoff.outputs.log_path);

  const dispatch = dispatchRecord(rel);
  completeDispatch(dispatch, { skillName: SKILL, argsPath: rel, handoff });

  // The close sweep commits the held file's bytes under the declared root;
  // the step output stays committed and the root is clean.
  expect(git(['show', 'HEAD:out-hold/pre.txt']), 'close commits the held file\'s bytes').toBe('edited after admission');
  expect(git(['show', 'HEAD:out-hold/new.txt']), 'step output stays committed').toBe('new output');
  expect(git(['status', '--porcelain', '-uall', '--', 'out-hold']), 'closing root clean after the sweep commit').toBe('');
  const held = heldFiles();
  expect(held['out-hold/pre.txt']?.reason, 'the dispatch commit\'s real reason survives the sweep').toBe('changed since baseline: untracked');
  expect(held['out-hold/new.txt'], 'the close stages no entry for the committed file').toBeUndefined();
  expect(readHookState(true).skill_dispatches?.[normalizeRepoRelative(rel)], 'record swept at close').toBeUndefined();
});

// ============================================================================
// C3: a stale snapshot write racing a hold write keeps the entry
// ============================================================================

test('C3: a stale snapshot write racing a hold write keeps the entry', () => {
  write('c3/held.txt', 'held\n');
  const stale = readHookState(true);

  commitStepOutputs(commitArgs('c3-key', [
    { path: 'c3/held.txt', sha256: null, state: 'hold', reason: 'overlapping dispatch' }
  ]));
  writeHookState(stale);

  const held = heldFiles();
  expect(held['c3/held.txt'], 'strict-owned entry survives the stale write').toBeDefined();
  expect(held['c3/held.txt']?.reason).toBe('overlapping dispatch');
});

// ============================================================================
// C4: liveness prunes committed, keeps open, shows missing once
// ============================================================================

test('C4: the reader prunes by git liveness, keeps open holds, shows missing once', () => {
  write('c4/manual-commit.txt', 'v1\n');
  write('c4/staged.txt', 'staged\n');
  write('c4/ignored.txt', 'ignored\n');
  write('c4/drift.txt', 'v1\n');
  write('c4/deleted-untracked.txt', 'gone\n');
  write('c4/tracked.txt', 'tracked\n');
  execFileSync('git', ['add', 'c4/tracked.txt'], { cwd: project.root });
  execFileSync('git', ['commit', '-m', 'seed tracked'], { cwd: project.root });
  write('c4-root/full/f.txt', 'inside\n');
  write('c4-root/deleted/f.txt', 'inside\n');
  write('c4/recommit.txt', 'v1\n');

  const held = commitStepOutputs(commitArgs('c4-key', [
    { path: 'c4/manual-commit.txt', sha256: null, state: 'hold', reason: 'content drift' },
    { path: 'c4/staged.txt', sha256: null, state: 'hold', reason: 'content drift' },
    { path: 'c4/ignored.txt', sha256: null, state: 'hold', reason: 'content drift' },
    { path: 'c4/drift.txt', sha256: null, state: 'hold', reason: 'content drift' },
    { path: 'c4/deleted-untracked.txt', sha256: null, state: 'hold', reason: 'content drift' },
    { path: 'c4/tracked.txt', sha256: null, state: 'hold', reason: 'content drift' },
    { path: 'c4/recommit.txt', sha256: null, state: 'hold', reason: 'content drift' }
  ], [{ roots: ['c4-root/full', 'c4-root/deleted'], reason: 'baseline-missing' }]));
  expect(held.outcome).toBe('held');
  expect(heldFiles()['c4-root/full']?.kind).toBe('root');

  // Manually commit two held files; leave the others open in their own way.
  execFileSync('git', ['add', 'c4/manual-commit.txt', 'c4/recommit.txt'], { cwd: project.root });
  execFileSync('git', ['commit', '-m', 'manual commit of held files'], { cwd: project.root });
  execFileSync('git', ['add', 'c4/staged.txt'], { cwd: project.root });
  write('.gitignore', 'c4/ignored.txt\n');
  write('c4/drift.txt', 'v2\n');
  fs.rmSync(path.join(project.root, 'c4/deleted-untracked.txt'));
  fs.rmSync(path.join(project.root, 'c4/tracked.txt'));
  fs.rmSync(path.join(project.root, 'c4-root/full/f.txt'));
  fs.rmSync(path.join(project.root, 'c4-root/deleted'), { recursive: true });

  const firstRead = liveHeld();
  const paths = firstRead.entries.map((entry) => entry.path);
  expect(paths, 'manually committed file leaves').not.toContain('c4/manual-commit.txt');
  expect(paths, 'recommit file leaves after its manual commit').not.toContain('c4/recommit.txt');
  expect(paths, 'staged-only stays listed').toContain('c4/staged.txt');
  expect(paths, 'ignored untracked stays listed').toContain('c4/ignored.txt');
  expect(paths, 'changed bytes stay listed').toContain('c4/drift.txt');
  expect(paths, 'untracked deleted shown once').toContain('c4/deleted-untracked.txt');
  expect(firstRead.lines.find((line) => line.includes('c4/deleted-untracked.txt')), 'shown once marked missing').toContain('missing');
  expect(paths, 'tracked-deleted stays listed without a missing mark').toContain('c4/tracked.txt');
  expect(firstRead.lines.find((line) => line.includes('c4/tracked.txt')), 'tracked deletion is a pending commit, not missing').not.toContain('missing');
  expect(paths, 'empty root leaves').not.toContain('c4-root/full');
  expect(paths, 'gone root shown once missing').toContain('c4-root/deleted');
  expect(firstRead.lines.find((line) => line.includes('c4-root/deleted'))).toContain('missing');

  // Second read: the shown-once entries are gone from the stored list.
  const secondRead = liveHeld();
  expect(secondRead.entries.map((entry) => entry.path), 'missing untracked prunes on the second read').not.toContain('c4/deleted-untracked.txt');
  expect(secondRead.entries.map((entry) => entry.path), 'missing root prunes on the second read').not.toContain('c4-root/deleted');
  expect(heldFiles()['c4/deleted-untracked.txt'], 'prune mutates stored state').toBeUndefined();
  expect(heldFiles()['c4/manual-commit.txt'], 'committed file pruned from state').toBeUndefined();

  // H4: a file committed through the list then edited does not come back.
  write('c4/recommit.txt', 'edited after commit\n');
  const thirdRead = liveHeld();
  expect(thirdRead.entries.map((entry) => entry.path), 'edited-after-commit file stays out').not.toContain('c4/recommit.txt');
});

// ============================================================================
// C5: disabled step commit writes nothing
// ============================================================================

test('C5: disabled config writes no entries from either writer', () => {
  // Enabled control: the same call writes the entry.
  write('c5/enabled.txt', 'e\n');
  commitStepOutputs(commitArgs('c5-enabled', [
    { path: 'c5/enabled.txt', sha256: null, state: 'hold', reason: 'content drift' }
  ]));
  expect(heldFiles()['c5/enabled.txt'], 'enabled writer lists the hold').toBeDefined();

  resetHookState();
  fs.writeFileSync(specPath('orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n');
  invalidateGitConfigCache();
  write('c5/f.txt', 'f\n');
  const handoffAuto = writeBlueprintHandoffFile('h-c5.json', 'auto');
  seededRecord('c5-key', handoffAuto, {
    baseline: { roots: ['held-out/c5'], captured_at: 1, entries: {} },
    frozen: [{ path: 'held-out/c5/x.md', sha256: 'x', state: 'hold', reason: 'overlapping dispatch' }]
  });

  const result = commitStepOutputs(commitArgs('c5-key', [
    { path: 'c5/f.txt', sha256: null, state: 'hold', reason: 'content drift' }
  ], [{ roots: ['c5-root'], reason: 'baseline-missing' }]));
  expect(result.outcome).toBe('disabled');

  mutateHookStateStrict((state) => {
    deleteBlueprintPhaseRecords(state, BLUEPRINT, sweepPhases() as never[], 'next');
  });

  expect(heldFiles(), 'neither writer adds an entry while disabled').toEqual({});
  expect(readHookState(true).skill_dispatches, 'the sweep still deletes records').toBeUndefined();
});

// ============================================================================
// C6: notice drain and reader command print the live list; empty is silent
// ============================================================================

test('C6: the completion notice carries the live list at drain; a bare drain stays empty', () => {
  write('c6/held.txt', 'held\n');
  commitStepOutputs(commitArgs('c6-key', [
    { path: 'c6/held.txt', sha256: null, state: 'hold', reason: 'overlapping dispatch' }
  ]));

  // A held list alone never fabricates a notice drain.
  expect(takeCompletionNotices(SESSION), 'no pending notice, nothing drains').toEqual([]);

  mutateHookStateStrict((state) => {
    state.retired_completion_notices = {
      'wk:1': {
        session_id: SESSION,
        window_key: 'wk',
        log_path: '.spec/testing/logs/test-held-worker/2026-11-12-x.md',
        opened_at: 1,
        completed_at: 2,
        notice_pending: true,
        notice_line: 'worker done: log .spec/testing/logs/test-held-worker/2026-11-12-x.md'
      }
    };
  });

  const lines = takeCompletionNotices(SESSION);
  expect(lines.some((line) => line.includes('worker done')), 'notice line drained').toBe(true);
  expect(lines.some((line) => line.includes('c6/held.txt')), 'live held list rides the drain').toBe(true);
});

// ============================================================================
// held-print-summary C1-C4: the grouped automatic print
// ============================================================================

type SeedHold = { path: string; reason: string; step: string; skill: string; commitKey?: string; write?: boolean };

/** Seed live holds directly on hook state, writing untracked files on disk.
 * Direct seeding (not commitStepOutputs) keeps the 318-path fixture cheap;
 * liveness still runs through the reader's real git calls. */
function seedHolds(holds: SeedHold[]): void {
  for (const hold of holds) {
    if (hold.write !== false) {
      write(hold.path, 'held bytes ' + hold.path + '\n');
    }
  }
  mutateHookStateStrict((state) => {
    state.held_files = state.held_files ?? {};
    for (const hold of holds) {
      state.held_files[hold.path] = {
        kind: 'file',
        reason: hold.reason,
        step: hold.step,
        skill: hold.skill,
        commit_key: hold.commitKey ?? 'seed-key',
        held_at: 1
      };
    }
  });
}

function seedNotice(line = 'worker done: log .spec/testing/logs/test-held-worker/2026-11-12-g.md'): void {
  mutateHookStateStrict((state) => {
    state.retired_completion_notices = {
      'wk-g:1': {
        session_id: SESSION,
        window_key: 'wk-g',
        log_path: '.spec/testing/logs/test-held-worker/2026-11-12-g.md',
        opened_at: 1,
        completed_at: 2,
        notice_pending: true,
        notice_line: line
      }
    };
  });
}

test('C1: a group prints one line; held-line count is the same with 3 or 318 paths in the group', () => {
  const seedGroup = (n: number): SeedHold[] =>
    Array.from({ length: n }, (_, i) => ({
      path: 'seed/' + i + '.md',
      reason: 'changed since baseline: untracked',
      step: 'seed-step',
      skill: SKILL
    }));

  seedHolds([
    ...seedGroup(3),
    { path: 'other/lone.md', reason: 'outputs never frozen', step: 'lone-step', skill: SKILL }
  ]);
  const small = renderHeldPrint(liveHeld().entries);
  const smallHeld = small.filter((line) => line.startsWith('held:'));
  expect(smallHeld, 'one group line plus the singleton full line').toHaveLength(2);
  expect(smallHeld).toContain('held: changed since baseline: untracked — 3 paths under seed (step seed-step, skill ' + SKILL + ')');
  const smallLone = smallHeld.find((line) => line.includes('other/lone.md'));
  expect(smallLone, 'singleton keeps its full line').toContain('outputs never frozen');
  expect(smallLone).toContain('commit seed-key');
  expect(small[small.length - 1], 'reader command named once a group collapses').toContain('bun .claude/hooks/scripts/held-files.ts');

  resetHookState();
  seedHolds([
    ...seedGroup(318),
    { path: 'other/lone.md', reason: 'outputs never frozen', step: 'lone-step', skill: SKILL }
  ]);
  const big = renderHeldPrint(liveHeld().entries);
  const bigHeld = big.filter((line) => line.startsWith('held:'));
  expect(bigHeld, '318 paths collapse to the same held-line count as 3').toHaveLength(smallHeld.length);
  expect(bigHeld).toContain('held: changed since baseline: untracked — 318 paths under seed (step seed-step, skill ' + SKILL + ')');
  expect(bigHeld.some((line) => line.includes('other/lone.md'))).toBe(true);
  expect(big[big.length - 1]).toContain('bun .claude/hooks/scripts/held-files.ts');

  // Criterion 5: the reader script still prints every entry's full line on
  // the same state.
  const env = { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') };
  const reader = spawnSync('bun', [READER_SCRIPT], { cwd: project.root, env, encoding: 'utf8', timeout: 30000 });
  expect(reader.status, 'reader exits clean: ' + reader.stderr).toBe(0);
  const readerHeld = reader.stdout.split('\n').filter((line: string) => line.startsWith('held:'));
  expect(readerHeld, 'one full line per entry').toHaveLength(319);
  expect(readerHeld.some((line: string) => line.includes('seed/0.md') && line.includes('commit seed-key'))).toBe(true);
  expect(readerHeld.some((line: string) => line.includes('other/lone.md'))).toBe(true);
});

test('C1: a drained completion notice carries the grouped print', () => {
  seedHolds([
    ...Array.from({ length: 318 }, (_, i) => ({
      path: 'drain/' + i + '.md',
      reason: 'content drift',
      step: 'drain-step',
      skill: SKILL
    })),
    { path: 'drain-single/only.md', reason: 'commit pending at phase close', step: 'other-step', skill: SKILL }
  ]);
  seedNotice();

  const lines = takeCompletionNotices(SESSION);
  expect(lines[0], 'notice line first').toContain('worker done');
  expect(lines).toContain('held: content drift — 318 paths under drain (step drain-step, skill ' + SKILL + ')');
  expect(lines.some((line) => line.startsWith('held:') && line.includes('drain-single/only.md') && line.includes('commit seed-key')), 'singleton keeps its full line').toBe(true);
  expect(lines[lines.length - 1], 'reader command last').toContain('bun .claude/hooks/scripts/held-files.ts');
  expect(lines.filter((line) => line.startsWith('held:')), 'one line per group plus one per singleton').toHaveLength(2);
});

test('C2: a lone held path prints its full line with no reader line; a group with no shared folder prints the count only', () => {
  seedHolds([
    { path: 'lone/only.txt', reason: 'overlapping dispatch', step: 'lone-step', skill: SKILL, commitKey: 'lone-key' }
  ]);
  seedNotice();
  const drain = takeCompletionNotices(SESSION);
  const heldLines = drain.filter((line) => line.startsWith('held:'));
  expect(heldLines, 'one held line for the lone path').toHaveLength(1);
  expect(heldLines[0]).toBe('held: overlapping dispatch — lone/only.txt (step lone-step, skill ' + SKILL + ', commit lone-key)');
  expect(drain.some((line) => line.includes('held-files.ts')), 'no reader line without a collapsed group').toBe(false);

  seedHolds([
    { path: 'alpha/x.md', reason: 'no folder', step: 'folder-step', skill: SKILL },
    { path: 'beta/y.md', reason: 'no folder', step: 'folder-step', skill: SKILL }
  ]);
  const lines = renderHeldPrint(liveHeld().entries);
  expect(lines).toContain('held: no folder — 2 paths (step folder-step, skill ' + SKILL + ')');
});

test('C3: sibling untracked paths deleted while held print full (missing) lines once and never join a group', () => {
  seedHolds([
    { path: 'miss/a.md', reason: 'changed since baseline: untracked', step: 'miss-step', skill: SKILL },
    { path: 'miss/b.md', reason: 'changed since baseline: untracked', step: 'miss-step', skill: SKILL },
    { path: 'miss/c.md', reason: 'changed since baseline: untracked', step: 'miss-step', skill: SKILL },
    { path: 'miss/d.md', reason: 'changed since baseline: untracked', step: 'miss-step', skill: SKILL },
    { path: 'other/keep.md', reason: 'outputs never frozen', step: 'other-step', skill: SKILL }
  ]);
  fs.rmSync(path.join(project.root, 'miss/c.md'));
  fs.rmSync(path.join(project.root, 'miss/d.md'));

  const first = liveHeld();
  const missA = first.entries.find((entry) => entry.path === 'miss/c.md');
  const missB = first.entries.find((entry) => entry.path === 'miss/d.md');
  expect(missA?.missing_at, 'first deleted path marked').toBeDefined();
  expect(missB?.missing_at, 'second deleted path marked').toBeDefined();

  const lines = renderHeldPrint(first.entries);
  const heldLines = lines.filter((line) => line.startsWith('held:'));
  expect(heldLines, 'group line for the two survivors plus two full missing lines').toHaveLength(4);
  expect(heldLines.filter((line) => line.includes('(missing)')), 'each missing path keeps its own full line').toHaveLength(2);
  expect(heldLines.find((line) => line.includes('miss/c.md')), 'missing prints the full line form').toBe('held: changed since baseline: untracked — miss/c.md (step miss-step, skill ' + SKILL + ', commit seed-key) (missing)');
  expect(heldLines.find((line) => line.includes('miss/d.md'))).toBe('held: changed since baseline: untracked — miss/d.md (step miss-step, skill ' + SKILL + ', commit seed-key) (missing)');
  expect(heldLines.some((line) => line.includes('4 paths')), 'missing entries never fold into the group').toBe(false);
  expect(heldLines).toContain('held: changed since baseline: untracked — 2 paths under miss (step miss-step, skill ' + SKILL + ')');

  const second = liveHeld();
  expect(second.entries.some((entry) => entry.path === 'miss/c.md' || entry.path === 'miss/d.md'), 'shown-once entries prune on the next read').toBe(false);
  const secondLines = renderHeldPrint(second.entries);
  expect(secondLines.some((line) => line.includes('(missing)')), 'nothing missing prints on the second read').toBe(false);
});

test('C4: an empty live list prints nothing at the notice drain', () => {
  expect(renderHeldPrint([]), 'empty input renders empty').toEqual([]);
  seedNotice();
  const lines = takeCompletionNotices(SESSION);
  expect(lines.filter((line) => line.startsWith('held:')), 'no held text on an empty list').toHaveLength(0);
  expect(lines.some((line) => line.includes('held-files.ts')), 'no reader line on an empty list').toBe(false);
});

// ============================================================================
// C6: the reader command prints the live list and prunes it; empty is silent
// ============================================================================

test('C6: the reader command prints the live list and prunes it; empty prints nothing', () => {
  write('c6r/held.txt', 'held\n');
  commitStepOutputs(commitArgs('c6r-key', [
    { path: 'c6r/held.txt', sha256: null, state: 'hold', reason: 'overlapping dispatch' }
  ]));

  const env = { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') };
  const first = spawnSync('bun', [READER_SCRIPT], { cwd: project.root, env, encoding: 'utf8', timeout: 30000 });
  expect(first.status, 'reader exits clean: ' + first.stderr).toBe(0);
  expect(first.stdout, 'held line on stdout').toContain('c6r/held.txt');
  expect(first.stdout).toContain('overlapping dispatch');

  execFileSync('git', ['add', 'c6r/held.txt'], { cwd: project.root });
  execFileSync('git', ['commit', '-m', 'resolve'], { cwd: project.root });
  const second = spawnSync('bun', [READER_SCRIPT], { cwd: project.root, env, encoding: 'utf8', timeout: 30000 });
  expect(second.status).toBe(0);
  expect(second.stdout, 'empty live list prints nothing').not.toContain('c6r/held.txt');
});
