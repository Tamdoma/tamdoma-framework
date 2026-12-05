/**
 * UNIT TESTS — git-ops.ts
 *
 * Tests the short-timeout git primitives (status, stage, commit --only)
 * and message sanitization in an isolated temp repo. No git mocks.
 * Never-throws contract: failure paths must return error objects.
 */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { afterAll, expect, test } from 'bun:test';

// CLAUDE_PROJECT_DIR must be set before git-ops resolves repoRoot();
// the require below stays after env setup for that reason.
const tmpDir = setupTmpRepo();
const origDir = process.env.CLAUDE_PROJECT_DIR;
process.env.CLAUDE_PROJECT_DIR = tmpDir;
// repoRoot() refuses when CLAUDE_PROJECT_DIR and cwd resolve to different
// git checkouts, so cwd must live inside the fixture repo.
const origCwd = process.cwd();
process.chdir(tmpDir);

const {
  sanitizeCommitMessage, gitStatusPorcelain, gitStageFiles, gitCommitOnly
} = require('../infrastructure/git-ops') as typeof import('../infrastructure/git-ops');
const {
  resetRepoRootCache, setRepoRootOverride
} = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');

function setupTmpRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-ops-test-'));
  execFileSync('git', ['init', dir], { stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: dir, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir, stdio: 'pipe' });

  // Create initial commit so HEAD exists
  fs.writeFileSync(path.join(dir, 'README.md'), '# Test\n');
  execFileSync('git', ['add', '.'], { cwd: dir, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: dir, stdio: 'pipe' });

  return dir;
}

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: tmpDir, encoding: 'utf8' }).trim();
}

afterAll(() => {
  if (origDir !== undefined) {
    process.env.CLAUDE_PROJECT_DIR = origDir;
  } else {
    delete process.env.CLAUDE_PROJECT_DIR;
  }
  process.chdir(origCwd);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('sanitizeCommitMessage: strips control chars', () => {
  const msg = 'hello\x00world\x1ftest';
  const result = sanitizeCommitMessage(msg);
  expect(result, 'got ' + result).toBe('helloworldtest');
});

test('sanitizeCommitMessage: length limited to 4096', () => {
  const long = 'a'.repeat(5000);
  const result = sanitizeCommitMessage(long);
  expect(result.length, 'length ' + result.length).toBe(4096);
});

test('gitStatusPorcelain: lists changed paths scoped to pathspec', () => {
  fs.mkdirSync(path.join(tmpDir, 'st-a'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'st-b'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'st-a', 'one.txt'), '1\n');
  fs.writeFileSync(path.join(tmpDir, 'st-b', 'two.txt'), '2\n');

  const scoped = gitStatusPorcelain(['st-a/one.txt']);
  expect(scoped.ok, 'status failed: ' + scoped.error).toBe(true);
  expect(scoped.value, 'scoped result must not include st-b').toEqual(['st-a/one.txt']);

  const both = gitStatusPorcelain(['st-a/one.txt', 'st-b/two.txt']);
  expect(both.ok).toBe(true);
  expect((both.value ?? []).sort(), 'both files listed').toEqual(['st-a/one.txt', 'st-b/two.txt']);
});

test('gitStatusPorcelain: directory pathspec reports every untracked file', () => {
  // -uall lists each untracked file rather than the collapsed "?? dir/" entry,
  // so baselines and candidate scans see per-file paths.
  const dir = gitStatusPorcelain(['st-a']);
  expect(dir.ok, 'status failed: ' + dir.error).toBe(true);
  expect(dir.value, 'dir pathspec reports st-a files').toEqual(['st-a/one.txt']);
});

test('gitStatusPorcelain: clean pathspec returns empty list', () => {
  const clean = gitStatusPorcelain(['st-clean-none']);
  expect(clean.ok, 'status failed: ' + clean.error).toBe(true);
  expect(clean.value, 'no changes expected').toEqual([]);
});

test('gitStageFiles: stages listed files', () => {
  fs.mkdirSync(path.join(tmpDir, 'stage-me'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'stage-me', 's.txt'), 's\n');

  const r = gitStageFiles(['stage-me/s.txt']);
  expect(r.ok, 'add failed: ' + r.error).toBe(true);
  const staged = git(['diff', '--cached', '--name-only']);
  expect(staged, 'file must be staged').toBe('stage-me/s.txt');
});

test('gitStageFiles: empty list is a no-op', () => {
  const r = gitStageFiles([]);
  expect(r.ok, 'empty stage must succeed').toBe(true);
  expect(r.value).toBe('');
});

test('gitStageFiles: nonexistent path fails with exitCode, never throws', () => {
  const r = gitStageFiles(['no/such/file.txt']);
  expect(r.ok).toBe(false);
  expect(typeof r.error === 'string' && r.error.length > 0, 'error must be reported').toBe(true);
  expect(typeof r.exitCode === 'number', 'exitCode must be numeric, got ' + r.exitCode).toBe(true);
});

test('gitStageFiles: timeoutMs is honored and failures never throw', () => {
  // git add blocks on an fsmonitor hook, so the 1ms deadline always fires
  // first; git add alone finishes in about 3ms, within Bun's late 1ms kill.
  // The killed child can leave .git/index.lock behind, so the run gets its
  // own repo: a stale lock must never poison this suite's shared tmpDir.
  const timeoutDir = setupTmpRepo();
  const blockHook = path.join(timeoutDir, '.git', 'block-fsmonitor.sh');
  fs.writeFileSync(blockHook, '#!/bin/sh\nexec sleep 3 2>/dev/null\n', { mode: 0o755 });
  execFileSync('git', ['config', 'core.fsmonitor', blockHook], { cwd: timeoutDir, stdio: 'pipe' });
  resetRepoRootCache();
  setRepoRootOverride(timeoutDir);
  try {
    fs.mkdirSync(path.join(timeoutDir, 'timeout-dir'), { recursive: true });
    const files: string[] = [];
    for (let i = 0; i < 300; i++) {
      const rel = 'timeout-dir/t' + i + '.txt';
      fs.writeFileSync(path.join(timeoutDir, rel), 't\n');
      files.push(rel);
    }
    const r = gitStageFiles(files, 1);
    expect(r.ok, 'a 1ms timeout must surface as failure').toBe(false);
    expect(typeof r.error === 'string' && r.error.length > 0, 'error must be reported').toBe(true);
  } finally {
    fs.rmSync(path.join(timeoutDir, '.git', 'index.lock'), { force: true });
    fs.rmSync(timeoutDir, { recursive: true, force: true });
    resetRepoRootCache();
  }
});

test('gitCommitOnly: commits only the listed files, returns sha', () => {
  fs.mkdirSync(path.join(tmpDir, 'co'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'co', 'a.txt'), 'a\n');
  fs.writeFileSync(path.join(tmpDir, 'co', 'b.txt'), 'b\n');
  const add = gitStageFiles(['co/a.txt', 'co/b.txt'], 5000);
  expect(add.ok, 'add failed: ' + add.error).toBe(true);

  const r = gitCommitOnly('u4: commit-only a', ['co/a.txt']);
  expect(r.ok, 'commit failed: ' + r.error).toBe(true);
  expect(typeof r.value === 'string' && /^[0-9a-f]{40}$/.test(r.value!), 'must return sha').toBe(true);

  const subject = git(['log', '-1', '--format=%s']);
  expect(subject, 'subject').toBe('u4: commit-only a');
  const names = git(['show', '--format=', '--name-only', 'HEAD']);
  expect(names, 'only a.txt in the commit').toBe('co/a.txt');

  // --only semantics: b.txt was staged before the commit and remains staged.
  const staged = git(['status', '--porcelain']);
  expect(staged.split('\n').some(l => l.startsWith('A  co/b.txt')),
    'b.txt must stay staged, got: ' + staged).toBe(true);
});

test('gitCommitOnly: missing files fail with exitCode, never throws', () => {
  const r = gitCommitOnly('u4: doomed', ['no/such/file.txt']);
  expect(r.ok).toBe(false);
  expect(typeof r.error === 'string' && r.error.length > 0, 'error must be reported').toBe(true);
  expect(typeof r.exitCode === 'number', 'exitCode must be numeric, got ' + r.exitCode).toBe(true);
});
