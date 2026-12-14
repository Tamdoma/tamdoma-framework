/**
 * UNIT TESTS — step-commit.ts
 *
 * Tests scoped step commits against real git in an isolated temp repo.
 * No git mocks. Isolation pattern follows the deleted git-executor.test.ts:
 * mkdtemp repo, git init + user config + initial commit, CLAUDE_PROJECT_DIR
 * and TAMDOMA_TEST_SPEC_ROOT overrides, cache invalidation, afterAll restore.
 */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { afterAll, expect, test } from 'bun:test';
import type { ParsedHandoff } from '../types';
import type { FrozenStepFile } from '../infrastructure/hook-state-core';
import type { StepCommitResult } from '../infrastructure/step-commit';

// Setup temp repo before requiring modules that resolve repoRoot().
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'step-commit-test-'));
const specDir = path.join(tmpDir, '.spec', 'orchestrator');
fs.mkdirSync(specDir, { recursive: true });

// Create orchestrator.md so repoRoot detection has its marker
const claudeDir = path.join(tmpDir, '.claude', 'workflow');
fs.mkdirSync(claudeDir, { recursive: true });
fs.writeFileSync(path.join(claudeDir, 'orchestrator.md'), '# Orchestrator');

const checkoutRoot = path.resolve(__dirname, '../../..');

// The batch-lane child anchors its context-build reads at the script tree
// (import.meta.dir), not cwd: running the live batch-lane.ts resolves skills
// against this checkout. Copy the module closure into tmpDir under the same
// relative layout so import.meta.dir anchors the build at tmpDir, where
// test-u4-skill and the slot pool already live. The shared constants are skipped:
// the fixture pool below must stay the copy this tree resolves.
fs.cpSync(path.join(checkoutRoot, '.claude', 'skills', '_shared'),
  path.join(tmpDir, '.claude', 'skills', '_shared'),
  { recursive: true, filter: (src: string) => !src.endsWith(path.join('constants', 'batch-slot-pool.json')) });
for (const rel of [
  path.join('.claude', 'hooks', 'infrastructure'),
  path.join('.claude', 'hooks', 'validation'),
  path.join('.claude', 'hooks', 'types'),
  path.join('.claude', 'skills', 'write-content'),
  path.join('.claude', 'skills', 'dev-build-astro'),
  path.join('.claude', 'skills', 'dev-render-satellite'),
  path.join('.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'contrast-core.ts'),
  path.join('.claude', 'workspaces', 'seo', 'satellite-network'),
]) {
  fs.cpSync(path.join(checkoutRoot, rel), path.join(tmpDir, rel), { recursive: true });
}
fs.cpSync(path.join(checkoutRoot, 'integrations', 'lens', 'mockup-types.ts'),
  path.join(tmpDir, 'integrations', 'lens', 'mockup-types.ts'));
// Bare imports (js-yaml, ajv) resolve through the checkout's node_modules.
fs.symlinkSync(path.join(checkoutRoot, 'node_modules'), path.join(tmpDir, 'node_modules'), 'dir');

// batch-lane.ts create reads the slot pool and the worker's SKILL.md pin
// under the repo it runs in: test-u4-skill pins opus/medium, matching group 'opus'.
const constantsDir = path.join(tmpDir, '.claude', 'skills', '_shared', 'constants');
fs.mkdirSync(constantsDir, { recursive: true });
fs.writeFileSync(path.join(constantsDir, 'batch-slot-pool.json'), JSON.stringify({
  session_max_claims: 5,
  groups: [
    { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
    { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
  ]
}, null, 2) + '\n');
const u4SkillDir = path.join(tmpDir, '.claude', 'skills', 'test-u4-skill');
fs.mkdirSync(u4SkillDir, { recursive: true });
// The emitHandoffs backstop renders the candidate batch against the worker's
// SKILL.md, so the fixture worker now declares batch: frontmatter with a unit
// type that maps to a real write-content subroutine.
const U4_SKILL_MD =
  '---\nname: test-u4-skill\ndescription: "Fixture worker"\nmodel: claude-opus-5-5\neffort: medium\nargument-kind: handoff\noutput-type: log\n' +
  'batch:\n  parent: write-content\n  units:\n    page: units/service-page\n---\n\n# test-u4-skill\n\n' +
  Array.from({ length: 10 }, (_, i) =>
    '!`bun "' + path.join(tmpDir, '.claude', 'skills', '_shared', 'scripts', 'inject-context.ts') + '" test-u4-skill "$ARGUMENTS" --page ' + (i + 1) + '`').join('\n') + '\n';
fs.writeFileSync(path.join(u4SkillDir, 'SKILL.md'), U4_SKILL_MD);

// Init git repo
execFileSync('git', ['init', tmpDir], { stdio: 'pipe' });
execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: tmpDir, stdio: 'pipe' });
execFileSync('git', ['config', 'user.name', 'Test'], { cwd: tmpDir, stdio: 'pipe' });
// No detached maintenance/gc child may write into the gitdir while the
// forced-failure case has .git renamed away.
execFileSync('git', ['config', 'maintenance.auto', 'false'], { cwd: tmpDir, stdio: 'pipe' });
execFileSync('git', ['config', 'gc.auto', '0'], { cwd: tmpDir, stdio: 'pipe' });

// Create initial commit
fs.writeFileSync(path.join(tmpDir, 'README.md'), '# Test\n');
execFileSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'pipe' });
execFileSync('git', ['commit', '-m', 'initial'], { cwd: tmpDir, stdio: 'pipe' });

// Write enabled config (untracked; .spec is never a commit target)
fs.writeFileSync(path.join(specDir, 'git-config.yaml'), 'git_automation:\n  enabled: true\n');

// Set env
const origDir = process.env.CLAUDE_PROJECT_DIR;
const origSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
process.env.CLAUDE_PROJECT_DIR = tmpDir;
process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(tmpDir, '.spec');
// repoRoot() refuses when CLAUDE_PROJECT_DIR and cwd resolve to different
// git checkouts, so cwd must live inside the fixture repo.
const origCwd = process.cwd();
process.chdir(tmpDir);

// Invalidate caches
const { invalidateCache } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const pathsModule = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { invalidateGitConfigCache } = require('../infrastructure/git-config') as typeof import('../infrastructure/git-config');
invalidateCache();
invalidateGitConfigCache();
pathsModule.resetWorkspaceCache();

const { commitStepOutputs, resolveStepOutputs, buildStepCommitSubject } =
  require('../infrastructure/step-commit') as typeof import('../infrastructure/step-commit');
const { sha256Artifact } =
  require('../infrastructure/step-baseline') as typeof import('../infrastructure/step-baseline');

const batchLane = path.join(tmpDir, '.claude/skills/_shared/scripts/batch-lane.ts');

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: tmpDir, encoding: 'utf8' }).trim();
}

function committedFiles(sha = 'HEAD'): string[] {
  const out = git(['show', '--format=', '--name-only', sha]);
  return out === '' ? [] : out.split('\n').filter(Boolean);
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

afterAll(() => {
  if (origDir !== undefined) {
    process.env.CLAUDE_PROJECT_DIR = origDir;
  } else {
    delete process.env.CLAUDE_PROJECT_DIR;
  }
  if (origSpecRoot !== undefined) {
    process.env.TAMDOMA_TEST_SPEC_ROOT = origSpecRoot;
  } else {
    delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  }
  invalidateCache();
  invalidateGitConfigCache();
  pathsModule.resetWorkspaceCache();
  process.chdir(origCwd);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

const baseBranch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
const headSha = (): string => git(['rev-parse', 'HEAD']);
const porcelain = (): string[] => git(['status', '--porcelain']).split('\n').filter(Boolean);

// Frozen candidate list at commit-state with the current worktree hash,
// matching what classifyFrozen produces for files new since the baseline.
// Absent files carry sha256 null (deletion candidates).
function stepCommit(key: string, outputPaths: string[], extra: Partial<{
  blueprint: string | null; skill: string; step: string; index: number; total: number;
}> = {}): StepCommitResult {
  const files: FrozenStepFile[] = outputPaths.map((p) => ({
    path: p,
    sha256: sha256Artifact(p),
    state: 'commit'
  }));
  return commitStepOutputs({
    blueprint: extra.blueprint === undefined ? null : extra.blueprint,
    skill: extra.skill ?? 'meta-review',
    step: extra.step ?? 'phase-a',
    index: extra.index ?? 2,
    total: extra.total ?? 5,
    files,
    commitKey: key
  });
}

test('buildStepCommitSubject: blueprint and direct forms', () => {
  expect(buildStepCommitSubject('bp', 'dev-x', 'phase-a', 1, 3)).toBe('bp: phase-a done (1/3)');
  expect(buildStepCommitSubject(null, 'meta-review', 'step', 1, 1)).toBe('meta-review: done');
});

test('blueprint commit: subject "<blueprint>: <phase> done (<i>/<total>)", exactly the declared files, on current branch', () => {
  fs.mkdirSync(path.join(tmpDir, 'out-bp'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'out-bp', 'a.txt'), 'a\n');
  fs.writeFileSync(path.join(tmpDir, 'out-bp', 'b.txt'), 'b\n');
  fs.writeFileSync(path.join(tmpDir, 'other.txt'), 'unrelated\n');

  const r = stepCommit('bp-commit', ['out-bp/a.txt', 'out-bp/b.txt'], { blueprint: 'site-rewrite' });
  expect(r.committed, 'expected a commit').toBe(true);
  expect(typeof r.sha === 'string' && r.sha!.length === 40, 'should return full sha').toBe(true);
  expect(git(['log', '-1', '--format=%B']), 'blueprint subject').toBe('site-rewrite: phase-a done (2/5)');
  expect(committedFiles(), 'exactly the declared files').toEqual(['out-bp/a.txt', 'out-bp/b.txt']);
  expect(git(['rev-parse', '--abbrev-ref', 'HEAD']), 'branch unchanged').toBe(baseBranch);
  expect(porcelain().some(l => l.includes('other.txt')), 'other.txt stays uncommitted').toBe(true);
});

test('direct commit: subject "<skill>: done"', () => {
  fs.mkdirSync(path.join(tmpDir, 'out-direct'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'out-direct', 'only.md'), 'x\n');

  const r = stepCommit('direct-commit', ['out-direct/only.md'], { blueprint: null, skill: 'meta-review' });
  expect(r.committed).toBe(true);
  expect(git(['log', '-1', '--format=%B']), 'direct subject').toBe('meta-review: done');
  expect(committedFiles()).toEqual(['out-direct/only.md']);
});

test('no message contains Co-Authored-By', () => {
  const log = git(['log', '--format=%B']);
  expect(log.includes('Co-Authored-By'), 'Co-Authored-By must never appear').toBe(false);
});

test('pre-staged unrelated file stays staged and out of HEAD', () => {
  fs.writeFileSync(path.join(tmpDir, 'staged-unrelated.txt'), 'staged\n');
  git(['add', 'staged-unrelated.txt']);
  fs.mkdirSync(path.join(tmpDir, 'out-scoped'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'out-scoped', 's.txt'), 's\n');

  const r = stepCommit('scoped-commit', ['out-scoped/s.txt']);
  expect(r.committed).toBe(true);
  expect(committedFiles(), 'HEAD gained only the declared file').toEqual(['out-scoped/s.txt']);
  const status = porcelain();
  expect(status.some(l => l.startsWith('A  staged-unrelated.txt')),
    'staged-unrelated.txt must remain staged, got: ' + status.join(' | ')).toBe(true);
});

test('blocklisted outputs (.spec/, *.token) commit nothing with one stdout line', () => {
  fs.writeFileSync(path.join(specDir, 'never.txt'), 'state\n');
  fs.writeFileSync(path.join(tmpDir, 'secret.token'), 'tok\n');
  const before = headSha();

  const lines = captureStderr(() => {
    const r = stepCommit('blocklist-commit', ['.spec/orchestrator/never.txt', 'secret.token']);
    expect(r.committed).toBe(false);
    expect(r.outcome).toBe('nothing-changed');
    expect(r.sha).toBe(null);
  });
  expect(lines.length, 'one stdout line, got: ' + JSON.stringify(lines)).toBe(1);
  expect(lines[0].includes('nothing changed'), 'got: ' + lines[0]).toBe(true);
  expect(headSha(), 'HEAD must not move').toBe(before);
});

test('resolveStepOutputs: blocklisted work items and roots resolve to []', () => {
  const rooted = {
    id: 'handoff-rooted', skill: 'test', inputs: {}, outputs: { log_path: '/.temp/case/logs/x.md' },
    work: { items: [{ output_path: '/.temp/case/out/x.md' }, { output_path: '/.spec/y.md' }] }
  };
  expect(resolveStepOutputs(rooted)).toEqual([]);
  expect(resolveStepOutputs(null)).toEqual([]);
  expect(resolveStepOutputs({ id: 'handoff-dir', skill: 'test', inputs: {}, outputs: { log_path: '/.temp/case/logs/y.md', deliverable_dir: '/deliverable/' } })).toEqual(['deliverable']);
});

test('empty changes commit nothing with one stdout line', () => {
  const before = headSha();
  const lines = captureStderr(() => {
    const r = stepCommit('empty-commit', ['empty-dir/nothing.txt']);
    expect(r.committed).toBe(false);
    expect(r.outcome).toBe('nothing-changed');
  });
  expect(lines.length, 'one stdout line, got: ' + JSON.stringify(lines)).toBe(1);
  expect(lines[0].includes('nothing changed'), 'got: ' + lines[0]).toBe(true);
  expect(headSha(), 'HEAD must not move').toBe(before);
});

test('batch isolation: each handoff commits only its assigned files', () => {
  const fix = path.join(tmpDir, 'batchfix');
  fs.mkdirSync(fix, { recursive: true });
  fs.writeFileSync(path.join(fix, 'manifest.yaml'), [
    'blueprint: batch-bp',
    'output_dir: out',
    'units:',
    '- unit_id: u1',
    '  path: u1.md',
    '  unit_type: page',
    '- unit_id: u2',
    '  path: u2.md',
    '  unit_type: page',
    '- unit_id: u3',
    '  path: u3.md',
    '  unit_type: page',
    '- unit_id: u4',
    '  path: u4.md',
    '  unit_type: page',
    ''
  ].join('\n'));
  fs.writeFileSync(path.join(fix, 'assignments.yaml'), [
    'batches:',
    '- batch_id: 1',
    '  unit_ids: [u1, u2]',
    '- batch_id: 2',
    '  unit_ids: [u3, u4]',
    ''
  ].join('\n'));
  fs.writeFileSync(path.join(fix, 'objective.txt'), 'Write the pages.\n');
  fs.writeFileSync(path.join(fix, 'parent.json'), JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
    blueprint: 'batch-bp', phase: 'u4-phase',
    inputs: {}, outputs: { log_path: '/batchfix/parent.md' },
  }, null, 2) + '\n');

  // The spawned batch-lane is the copied script, so its fit backstop renders
  // against tmpDir's .claude tree; nothing touches the live checkout.
  const proc = Bun.spawnSync(['bun', batchLane, 'create',
    'batchfix/manifest.yaml', 'batchfix/assignments.yaml', 'batchfix/handoffs',
    'u4t', '1', 'batchfix/objective.txt',
    '.spec/testing/logs/test-u4-skill', 'batchfix/parent.json', 'test-u4-skill'],
    { cwd: tmpDir, stdout: 'pipe', stderr: 'pipe', env: { ...process.env } });
  expect(proc.exitCode, 'batch-lane exited ' + proc.exitCode + ': ' + proc.stderr.toString()).toBe(0);

  const handoffDir = path.join(fix, 'handoffs');
  const files = fs.readdirSync(handoffDir).filter(f => f.endsWith('.json')).sort();
  expect(files.length, 'expected 2 handoffs, got: ' + files.join(', ')).toBe(2);

  const handoffs = files.map(f =>
    JSON.parse(fs.readFileSync(path.join(handoffDir, f), 'utf8')) as ParsedHandoff);
  const outputs = handoffs.map(h => resolveStepOutputs(h));
  expect(outputs[0], 'handoff 1 outputs').toEqual(['batchfix/out/u1.md', 'batchfix/out/u2.md']);
  expect(outputs[1], 'handoff 2 outputs').toEqual(['batchfix/out/u3.md', 'batchfix/out/u4.md']);

  const outDir = path.join(fix, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  for (const u of ['u1.md', 'u2.md', 'u3.md', 'u4.md']) {
    fs.writeFileSync(path.join(outDir, u), '# ' + u + '\n');
  }

  const r1 = stepCommit('batch-handoff-1', outputs[0], { blueprint: 'batch-bp' });
  expect(r1.committed).toBe(true);
  expect(committedFiles(), 'handoff 1 commits only u1/u2').toEqual(outputs[0]);
  const dirty = porcelain();
  expect(dirty.some(l => l.includes('u3.md')) && dirty.some(l => l.includes('u4.md')),
    'sibling outputs must stay uncommitted, got: ' + dirty.join(' | ')).toBe(true);

  const r2 = stepCommit('batch-handoff-2', outputs[1], { blueprint: 'batch-bp' });
  expect(r2.committed).toBe(true);
  expect(committedFiles(), 'handoff 2 commits only u3/u4').toEqual(outputs[1]);
  expect(porcelain().filter(l => l.includes('batchfix/out')),
    'all batch outputs committed').toEqual([]);
});

test('forced git failure (.git removed): prints command + exit code + stderr, work uncommitted', () => {
  fs.mkdirSync(path.join(tmpDir, 'nogit'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'nogit', 'f.txt'), 'f\n');
  const before = headSha();
  fs.renameSync(path.join(tmpDir, '.git'), path.join(tmpDir, '.git.bak'));

  let lines: string[] = [];
  let result: StepCommitResult | undefined;
  try {
    lines = captureStderr(() => {
      result = stepCommit('neg-nogit', ['nogit/f.txt']);
    });
  } finally {
    fs.renameSync(path.join(tmpDir, '.git.bak'), path.join(tmpDir, '.git'));
  }
  expect(result!.committed).toBe(false);
  const failureLine = lines.find(l => l.includes('git status'));
  expect(failureLine !== undefined, 'expected git failure line, got: ' + JSON.stringify(lines)).toBe(true);
  expect(/failed exit \d+/.test(failureLine!), 'line must carry command + exit code: ' + failureLine).toBe(true);
  expect(failureLine!.includes('not a git repository'), 'stderr must surface: ' + failureLine).toBe(true);
  expect(headSha(), 'HEAD must not move').toBe(before);
});

test('index.lock: bounded retries fail with lock error, work uncommitted', () => {
  fs.mkdirSync(path.join(tmpDir, 'lockdir'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'lockdir', 'f.txt'), 'f\n');
  const before = headSha();
  const lockPath = path.join(tmpDir, '.git', 'index.lock');
  fs.writeFileSync(lockPath, 'locked\n');

  const started = Date.now();
  let result: StepCommitResult | undefined;
  const lines = captureStderr(() => {
    result = stepCommit('neg-lock', ['lockdir/f.txt']);
  });
  const elapsed = Date.now() - started;
  fs.rmSync(lockPath, { force: true });

  expect(result!.committed).toBe(false);
  expect(elapsed < 20000, 'lock retries must stay bounded, took ' + elapsed + 'ms').toBe(true);
  expect(lines.some(l => l.includes('index.lock')),
    'failure must mention index.lock, got: ' + JSON.stringify(lines)).toBe(true);
  expect(lines.some(l => /failed exit \d+/.test(l)),
    'line must carry command + exit code, got: ' + JSON.stringify(lines)).toBe(true);
  expect(headSha(), 'HEAD must not move').toBe(before);
});

test('duplicate delivery: same commitKey commits once', () => {
  fs.mkdirSync(path.join(tmpDir, 'dup'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'dup', 'f.txt'), 'f\n');

  const first = stepCommit('dup-key', ['dup/f.txt']);
  expect(first.committed).toBe(true);
  const shaAfterFirst = headSha();

  fs.writeFileSync(path.join(tmpDir, 'dup', 'g.txt'), 'g\n');
  const lines = captureStderr(() => {
    const second = stepCommit('dup-key', ['dup/f.txt', 'dup/g.txt']);
    expect(second.committed).toBe(false);
    expect(second.outcome).toBe('duplicate');
    expect(second.sha).toBe(null);
  });
  expect(lines.some(l => l.includes('already committed')), 'got: ' + JSON.stringify(lines)).toBe(true);
  expect(headSha(), 'HEAD must not move on duplicate').toBe(shaAfterFirst);
});

test('disabled config: runs no git, marks nothing, prints nothing', () => {
  fs.mkdirSync(path.join(tmpDir, 'disabled'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'disabled', 'f.txt'), 'f\n');
  fs.writeFileSync(path.join(specDir, 'git-config.yaml'), 'git_automation:\n  enabled: false\n');
  invalidateGitConfigCache();

  const before = headSha();
  const lines = captureStderr(() => {
    const r = stepCommit('disabled-key', ['disabled/f.txt']);
    expect(r.committed).toBe(false);
    expect(r.outcome).toBe('disabled');
  });
  expect(lines, 'no stdout while disabled, got: ' + JSON.stringify(lines)).toEqual([]);
  expect(headSha(), 'HEAD must not move').toBe(before);

  // Key was never marked: re-enable and the same key commits.
  fs.writeFileSync(path.join(specDir, 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
  invalidateGitConfigCache();
  const r2 = stepCommit('disabled-key', ['disabled/f.txt']);
  expect(r2.committed, 'key must commit after re-enable (was never marked)').toBe(true);
  expect(committedFiles()).toEqual(['disabled/f.txt']);
});

test('literal pathspecs: bracket filename commits exactly the declared file', () => {
  // F1/B-N3: 'out-lit/[draft].txt' must not glob-match 'out-lit/d.txt'.
  fs.mkdirSync(path.join(tmpDir, 'out-lit'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'out-lit', '[draft].txt'), 'draft\n');
  fs.writeFileSync(path.join(tmpDir, 'out-lit', 'd.txt'), 'sibling\n');

  const r = stepCommit('literal-bracket', ['out-lit/[draft].txt']);
  expect(r.committed, 'bracket filename should commit').toBe(true);
  expect(committedFiles(), 'exactly the declared file').toEqual(['out-lit/[draft].txt']);
  expect(porcelain().some(l => l.includes('out-lit/d.txt')),
    'glob sibling stays uncommitted').toBe(true);
});
