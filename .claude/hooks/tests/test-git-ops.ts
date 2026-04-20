#!/usr/bin/env bun
/**
 * UNIT TESTS — git-ops.ts
 *
 * Tests git operations in isolated temporary repositories.
 * Pattern: runTests() + require.main === module
 */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

// We need to set CLAUDE_PROJECT_DIR before importing git-ops
// so repoRoot() resolves to our temp dir during tests
let tmpDir: string;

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

function cleanupTmpRepo(dir: string): void {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
}

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

function runTests(): TestResult[] {
  const results: TestResult[] = [];

  function test(name: string, fn: () => void): void {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (e: any) {
      results.push({ name, passed: false, error: e.message });
    }
  }

  function assert(condition: boolean, msg: string): void {
    if (!condition) throw new Error(`Assertion failed: ${msg}`);
  }

  // =========================================================================
  // Sanitization Tests
  // =========================================================================

  const { sanitizeBranchName, isValidBranchName, sanitizeCommitMessage } = require('../infrastructure/git-ops');

  test('sanitizeBranchName: basic name', () => {
    assert(sanitizeBranchName('feature/my-branch') === 'feature/my-branch', 'basic passthrough');
  });

  test('sanitizeBranchName: uppercase', () => {
    const result = sanitizeBranchName('Feature/My-Branch');
    assert(result === 'feature/my-branch', `got ${result}`);
  });

  test('sanitizeBranchName: special chars removed', () => {
    const result = sanitizeBranchName('feature/my branch!@#');
    assert(isValidBranchName(result), `result ${result} should be valid`);
    assert(!result.includes(' '), 'no spaces');
    assert(!result.includes('!'), 'no exclamation');
  });

  test('sanitizeBranchName: length clamped to 50', () => {
    const long = 'feature/' + 'a'.repeat(60);
    const result = sanitizeBranchName(long);
    assert(result.length <= 50, `length ${result.length} should be <= 50`);
  });

  test('sanitizeBranchName: short name padded', () => {
    const result = sanitizeBranchName('ab');
    assert(result.length >= 3, `length ${result.length} should be >= 3`);
  });

  test('sanitizeBranchName: security — shell injection rejected', () => {
    const malicious = ['; rm -rf /', '`whoami`', '$(cmd)', '| cat /etc/passwd'];
    for (const m of malicious) {
      const result = sanitizeBranchName(m);
      assert(isValidBranchName(result) || result.length >= 3, `${m} -> ${result} should be safe`);
      assert(!result.includes(';'), 'no semicolons');
      assert(!result.includes('`'), 'no backticks');
      assert(!result.includes('$'), 'no dollar signs');
      assert(!result.includes('|'), 'no pipes');
    }
  });

  test('isValidBranchName: valid names', () => {
    assert(isValidBranchName('feature/my-branch'), 'feature/my-branch');
    assert(isValidBranchName('bugfix/fix-login'), 'bugfix/fix-login');
    assert(isValidBranchName('abc'), 'abc (min length)');
  });

  test('isValidBranchName: invalid names', () => {
    assert(!isValidBranchName(''), 'empty');
    assert(!isValidBranchName('ab'), 'too short');
    assert(!isValidBranchName('-starts-with-dash'), 'leading dash');
    assert(!isValidBranchName('HAS-UPPERCASE'), 'uppercase');
  });

  test('sanitizeCommitMessage: strips control chars', () => {
    const msg = 'hello\x00world\x1ftest';
    const result = sanitizeCommitMessage(msg);
    assert(result === 'helloworldtest', `got ${result}`);
  });

  test('sanitizeCommitMessage: length limited to 4096', () => {
    const long = 'a'.repeat(5000);
    const result = sanitizeCommitMessage(long);
    assert(result.length === 4096, `length ${result.length}`);
  });

  // =========================================================================
  // Git Operation Tests (require temp repo)
  // =========================================================================

  const { gitCurrentBranch, gitBranchExists, gitCreateBranch, gitSwitchBranch,
          gitHasChanges, gitTrackedChanges, gitStageFiles, gitCommit,
          gitMerge, gitMergeAbort, gitDeleteBranch, gitLog } = require('../infrastructure/git-ops');

  // These tests need CLAUDE_PROJECT_DIR set to the temp repo
  let origDir: string | undefined;

  test('git: current branch', () => {
    tmpDir = setupTmpRepo();
    origDir = process.env.CLAUDE_PROJECT_DIR;
    process.env.CLAUDE_PROJECT_DIR = tmpDir;
    // Invalidate path cache
    const pathsMod = require('../infrastructure/paths');
    if (pathsMod._resetCache) pathsMod._resetCache();

    const result = gitCurrentBranch();
    assert(result.ok, `should get branch: ${result.error}`);
    // Git default branch name (could be main or master depending on git config)
    assert(typeof result.value === 'string' && result.value.length > 0, 'branch name should be non-empty');
  });

  test('git: create and switch branch', () => {
    const createResult = gitCreateBranch('test/my-branch');
    assert(createResult.ok, `create failed: ${createResult.error}`);

    const branch = gitCurrentBranch();
    assert(branch.ok && branch.value === 'test/my-branch', `expected test/my-branch, got ${branch.value}`);

    assert(gitBranchExists('test/my-branch'), 'branch should exist');
  });

  test('git: switch back to original branch', () => {
    // Get the default branch name first
    const log = execFileSync('git', ['branch', '--list'], { cwd: tmpDir, encoding: 'utf8' });
    const defaultBranch = log.split('\n').find(l => !l.includes('test/my-branch'))?.trim().replace('* ', '') || 'master';

    const result = gitSwitchBranch(defaultBranch);
    assert(result.ok, `switch failed: ${result.error}`);
  });

  test('git: hasChanges detects modifications', () => {
    assert(!gitHasChanges(), 'clean repo has no changes');

    fs.writeFileSync(path.join(tmpDir, 'new-file.txt'), 'content');
    assert(gitHasChanges(), 'should detect new file');
  });

  test('git: trackedChanges lists files', () => {
    const changes = gitTrackedChanges();
    assert(changes.includes('new-file.txt'), `should include new-file.txt, got: ${changes}`);
  });

  test('git: stage and commit', () => {
    const stageResult = gitStageFiles(['new-file.txt']);
    assert(stageResult.ok, `stage failed: ${stageResult.error}`);

    const commitResult = gitCommit('test commit message');
    assert(commitResult.ok, `commit failed: ${commitResult.error}`);
    assert(typeof commitResult.value === 'string' && commitResult.value.length > 0, 'should return SHA');
  });

  test('git: log returns entries', () => {
    const entries = gitLog(5);
    assert(entries.length >= 2, `should have >= 2 entries, got ${entries.length}`);
    assert(entries[0].message === 'test commit message', `first entry: ${entries[0].message}`);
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
    assert(mergeResult.success, `merge failed: ${mergeResult.error}`);
    assert(!mergeResult.conflict, 'should not have conflict');
  });

  test('git: delete branch', () => {
    const result = gitDeleteBranch('test/merge-source');
    assert(result.ok, `delete failed: ${result.error}`);
    assert(!gitBranchExists('test/merge-source'), 'branch should be gone');
  });

  test('git: branch already exists returns error', () => {
    // Get current branch
    const current = gitCurrentBranch();
    const result = gitCreateBranch(current.value!);
    assert(!result.ok, 'should fail for existing branch');
  });

  // Cleanup
  test('cleanup temp repo', () => {
    if (origDir !== undefined) {
      process.env.CLAUDE_PROJECT_DIR = origDir;
    } else {
      delete process.env.CLAUDE_PROJECT_DIR;
    }
    cleanupTmpRepo(tmpDir);
    assert(true, 'cleanup done');
  });

  return results;
}

// ============================================================================
// Runner
// ============================================================================

if (require.main === module) {
  console.log('Git Operations Tests');
  console.log('====================\n');

  const results = runTests();

  let passed = 0;
  let failed = 0;

  for (const r of results) {
    if (r.passed) {
      console.log(`  ✓ ${r.name}`);
      passed++;
    } else {
      console.log(`  ✗ ${r.name}: ${r.error}`);
      failed++;
    }
  }

  console.log(`\n${passed} passed, ${failed} failed out of ${results.length}`);

  if (failed > 0) {
    process.exit(1);
  }
}

export { runTests };
