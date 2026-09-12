/**
 * UNIT TESTS — git-ops.ts
 *
 * Tests git operations in isolated temporary repositories.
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

const {
  sanitizeBranchName, isValidBranchName, sanitizeCommitMessage,
  gitCurrentBranch, gitBranchExists, gitCreateBranch, gitSwitchBranch,
  gitHasChanges, gitTrackedChanges, gitStageFiles, gitCommit,
  gitMerge, gitDeleteBranch, gitLog
} = require('../infrastructure/git-ops') as typeof import('../infrastructure/git-ops');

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

afterAll(() => {
  if (origDir !== undefined) {
    process.env.CLAUDE_PROJECT_DIR = origDir;
  } else {
    delete process.env.CLAUDE_PROJECT_DIR;
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('sanitizeBranchName: basic name', () => {
  expect(sanitizeBranchName('feature/my-branch'), 'basic passthrough').toBe('feature/my-branch');
});

test('sanitizeBranchName: uppercase', () => {
  const result = sanitizeBranchName('Feature/My-Branch');
  expect(result, `got ${result}`).toBe('feature/my-branch');
});

test('sanitizeBranchName: special chars removed', () => {
  const result = sanitizeBranchName('feature/my branch!@#');
  expect(isValidBranchName(result), `result ${result} should be valid`).toBe(true);
  expect(result.includes(' '), 'no spaces').toBe(false);
  expect(result.includes('!'), 'no exclamation').toBe(false);
});

test('sanitizeBranchName: length clamped to 50', () => {
  const long = 'feature/' + 'a'.repeat(60);
  const result = sanitizeBranchName(long);
  expect(result.length <= 50, `length ${result.length} should be <= 50`).toBe(true);
});

test('sanitizeBranchName: short name padded', () => {
  const result = sanitizeBranchName('ab');
  expect(result.length >= 3, `length ${result.length} should be >= 3`).toBe(true);
});

test('sanitizeBranchName: security — shell injection rejected', () => {
  const malicious = ['; rm -rf /', '`whoami`', '$(cmd)', '| cat /etc/passwd'];
  for (const m of malicious) {
    const result = sanitizeBranchName(m);
    expect(isValidBranchName(result) || result.length >= 3, `${m} -> ${result} should be safe`).toBe(true);
    expect(result.includes(';'), 'no semicolons').toBe(false);
    expect(result.includes('`'), 'no backticks').toBe(false);
    expect(result.includes('$'), 'no dollar signs').toBe(false);
    expect(result.includes('|'), 'no pipes').toBe(false);
  }
});

test('isValidBranchName: valid names', () => {
  expect(isValidBranchName('feature/my-branch'), 'feature/my-branch').toBe(true);
  expect(isValidBranchName('bugfix/fix-login'), 'bugfix/fix-login').toBe(true);
  expect(isValidBranchName('abc'), 'abc (min length)').toBe(true);
});

test('isValidBranchName: invalid names', () => {
  expect(isValidBranchName(''), 'empty').toBe(false);
  expect(isValidBranchName('ab'), 'too short').toBe(false);
  expect(isValidBranchName('-starts-with-dash'), 'leading dash').toBe(false);
  expect(isValidBranchName('HAS-UPPERCASE'), 'uppercase').toBe(false);
});

test('sanitizeCommitMessage: strips control chars', () => {
  const msg = 'hello\x00world\x1ftest';
  const result = sanitizeCommitMessage(msg);
  expect(result, `got ${result}`).toBe('helloworldtest');
});

test('sanitizeCommitMessage: length limited to 4096', () => {
  const long = 'a'.repeat(5000);
  const result = sanitizeCommitMessage(long);
  expect(result.length, `length ${result.length}`).toBe(4096);
});

test('git: current branch', () => {
  const result = gitCurrentBranch();
  expect(result.ok, `should get branch: ${result.error}`).toBe(true);
  // Git default branch name (could be main or master depending on git config)
  expect(typeof result.value === 'string' && result.value.length > 0, 'branch name should be non-empty').toBe(true);
});

test('git: create and switch branch', () => {
  const createResult = gitCreateBranch('test/my-branch');
  expect(createResult.ok, `create failed: ${createResult.error}`).toBe(true);

  const branch = gitCurrentBranch();
  expect(branch.ok && branch.value === 'test/my-branch', `expected test/my-branch, got ${branch.value}`).toBe(true);

  expect(gitBranchExists('test/my-branch'), 'branch should exist').toBe(true);
});

test('git: switch back to original branch', () => {
  // Get the default branch name first
  const log = execFileSync('git', ['branch', '--list'], { cwd: tmpDir, encoding: 'utf8' });
  const defaultBranch = log.split('\n').find(l => !l.includes('test/my-branch'))?.trim().replace('* ', '') || 'master';

  const result = gitSwitchBranch(defaultBranch);
  expect(result.ok, `switch failed: ${result.error}`).toBe(true);
});

test('git: hasChanges detects modifications', () => {
  expect(gitHasChanges(), 'clean repo has no changes').toBe(false);

  fs.writeFileSync(path.join(tmpDir, 'new-file.txt'), 'content');
  expect(gitHasChanges(), 'should detect new file').toBe(true);
});

test('git: trackedChanges lists files', () => {
  const changes = gitTrackedChanges();
  expect(changes.includes('new-file.txt'), `should include new-file.txt, got: ${changes}`).toBe(true);
});

test('git: stage and commit', () => {
  const stageResult = gitStageFiles(['new-file.txt']);
  expect(stageResult.ok, `stage failed: ${stageResult.error}`).toBe(true);

  const commitResult = gitCommit('test commit message');
  expect(commitResult.ok, `commit failed: ${commitResult.error}`).toBe(true);
  expect(typeof commitResult.value === 'string' && commitResult.value.length > 0, 'should return SHA').toBe(true);
});

test('git: log returns entries', () => {
  const entries = gitLog(5);
  expect(entries.length >= 2, `should have >= 2 entries, got ${entries.length}`).toBe(true);
  expect(entries[0].message, `first entry: ${entries[0].message}`).toBe('test commit message');
});

test('git: merge succeeds', () => {
  // Create feature branch with a change
  gitCreateBranch('test/merge-source');
  fs.writeFileSync(path.join(tmpDir, 'merge-file.txt'), 'merge content');
  gitStageFiles(['merge-file.txt']);
  gitCommit('merge source commit');

  // Get default branch
  const defaultBranch = execFileSync('git', ['branch', '--list'], { cwd: tmpDir, encoding: 'utf8' })
    .split('\n').find(l => !l.includes('test/'))?.trim().replace('* ', '') || 'master';

  const mergeResult = gitMerge('test/merge-source', defaultBranch);
  expect(mergeResult.success, `merge failed: ${mergeResult.error}`).toBe(true);
  expect(mergeResult.conflict, 'should not have conflict').toBe(false);
});

test('git: delete branch', () => {
  const result = gitDeleteBranch('test/merge-source');
  expect(result.ok, `delete failed: ${result.error}`).toBe(true);
  expect(gitBranchExists('test/merge-source'), 'branch should be gone').toBe(false);
});

test('git: branch already exists returns error', () => {
  // Get current branch
  const current = gitCurrentBranch();
  const result = gitCreateBranch(current.value!);
  expect(result.ok, 'should fail for existing branch').toBe(false);
});
