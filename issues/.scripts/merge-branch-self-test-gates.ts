import { runExecFileSync } from './child-process';
import * as fs from 'fs';
import * as path from 'path';
import { resolveManagedWorktree } from './lifecycle';
import type { MergeBranchGuardEffects } from './merge-branch';
import { assert, assertThrows, type MergeBranchSelfTestOperations } from './merge-branch-self-test-support';
import { mergeReplayStagePath, readMergeReplayProvenance, stageMergeReplayProvenance } from './merge-replay-provenance';

interface PreparedReplayFixture {
  root: string;
  baseBranch: string;
  base: string;
  branch: string;
  source: string;
}

function prepareReplayFixture(operations: MergeBranchSelfTestOperations, fileName: string): PreparedReplayFixture {
  const { createFixtureRepo, execGitText, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const base = execGitText(root, ['rev-parse', 'HEAD']);
  const branch = 'worktree-clean';
  execGitText(root, ['checkout', '-b', branch]);
  writeFixtureFile(root, `src/${fileName}.txt`, `${fileName}\n`);
  execGitText(root, ['add', `src/${fileName}.txt`]);
  execGitText(root, ['commit', '-m', fileName]);
  const source = execGitText(root, ['rev-parse', branch]);
  const patch = runExecFileSync('git', ['-C', root, 'diff', '--binary', '--full-index', base, source]);
  execGitText(root, ['checkout', baseBranch]);
  stageMergeReplayProvenance({
    execRoot: root,
    target: { target: 'issue', slug: 'clean' },
    rootPath: 'issues/open/clean',
    branch,
    sourceCommit: source,
    baseCommit: base,
    patch,
    recordedAt: '2026-08-14T00:00:00.000Z'
  });
  return { root, baseBranch, base, branch, source };
}

function testHeldTargetRefusal(operations: MergeBranchSelfTestOperations): void {
  const { execGitText, runMergeWithGuardEffects, writeFixtureFile } = operations;
  const prepared = prepareReplayFixture(operations, 'held');
  writeFixtureFile(
    prepared.root,
    'issues/open/clean/state.yaml',
    "slug: clean\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\nmerge_hold: yes\n"
  );
  const stagePath = mergeReplayStagePath(prepared.root, 'issue:clean');
  const stageBefore = fs.readFileSync(stagePath, 'utf8');
  const headBefore = execGitText(prepared.root, ['rev-parse', 'HEAD']);
  const sourceBefore = execGitText(prepared.root, ['rev-parse', prepared.branch]);
  let replayProbeRead = false;
  let gateRead = false;
  const effects: MergeBranchGuardEffects = {
    ...operations.guardEffects,
    isMergeReplayLanded: () => {
      replayProbeRead = true;
      return true;
    },
    readChunkGate: () => {
      gateRead = true;
      return { kind: 'satisfied' };
    }
  };
  assertThrows(() => runMergeWithGuardEffects(prepared.root, 'clean', effects), 'merge hold');
  assert(!replayProbeRead && !gateRead, 'expected the hold refusal before replay and gate reads');
  assert(fs.readFileSync(stagePath, 'utf8') === stageBefore, 'expected hold refusal to preserve prepared replay');
  assert(execGitText(prepared.root, ['rev-parse', 'HEAD']) === headBefore, 'expected hold refusal to preserve HEAD');
  assert(
    execGitText(prepared.root, ['rev-parse', prepared.branch]) === sourceBefore,
    'expected hold refusal to preserve the source branch'
  );
  fs.rmSync(prepared.root, { recursive: true, force: true });
}

function testFailedVerificationGateRefusal(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMergeWithGuardEffects } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  execGitText(root, ['commit', '--allow-empty', '-m', 'failed gate source']);
  const sourceBefore = execGitText(root, ['rev-parse', 'worktree-clean']);
  execGitText(root, ['checkout', baseBranch]);
  const headBefore = execGitText(root, ['rev-parse', 'HEAD']);
  let gateRead = false;
  const effects: MergeBranchGuardEffects = {
    ...operations.guardEffects,
    readChunkGate: () => {
      gateRead = true;
      return { kind: 'blocked', missing: ['.akrogon/clean/qa/chunk-01.md'] };
    }
  };
  assertThrows(() => runMergeWithGuardEffects(root, 'clean', effects), '.akrogon/clean/qa/chunk-01.md');
  assert(gateRead, 'expected the verification gate to be read');
  assert(execGitText(root, ['rev-parse', 'HEAD']) === headBefore, 'expected gate refusal to preserve HEAD');
  assert(
    execGitText(root, ['rev-parse', 'worktree-clean']) === sourceBefore,
    'expected gate refusal to preserve branch'
  );
  assert(!fs.existsSync(mergeReplayStagePath(root, 'issue:clean')), 'expected gate refusal before replay staging');
  fs.rmSync(root, { recursive: true, force: true });
}

function testMissingManagedWorktree(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMergeWithGuardEffects } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  execGitText(root, ['commit', '--allow-empty', '-m', 'missing worktree source']);
  execGitText(root, ['checkout', baseBranch]);
  const headBefore = execGitText(root, ['rev-parse', 'HEAD']);
  let gateRead = false;
  const effects: MergeBranchGuardEffects = {
    ...operations.guardEffects,
    resolveManagedWorktree: () => undefined,
    readChunkGate: () => {
      gateRead = true;
      throw new Error('chunk gate must not be read');
    }
  };
  assertThrows(() => runMergeWithGuardEffects(root, 'clean', effects), '"target":"issue:clean","worktree":"clean"');
  assert(!gateRead, 'expected missing worktree refusal before the verification gate');
  assert(execGitText(root, ['rev-parse', 'HEAD']) === headBefore, 'expected missing worktree to preserve HEAD');
  assert(!fs.existsSync(mergeReplayStagePath(root, 'issue:clean')), 'expected missing worktree before replay staging');
  fs.rmSync(root, { recursive: true, force: true });
}

function testProductionVerificationGate(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runProductionMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  writeFixtureFile(root, 'issues/open/clean/implementation/plan.md', '# Plan\n\nFixture plan.\n');
  execGitText(root, ['add', 'issues/open/clean/implementation/plan.md']);
  execGitText(root, ['commit', '-m', 'clean plan']);
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  writeFixtureFile(root, '.akrogon/clean/chunk-01.md', '# Chunk 01\n');
  execGitText(root, ['add', '.akrogon/clean/chunk-01.md']);
  execGitText(root, ['commit', '-m', 'production gate source']);
  const sourceBefore = execGitText(root, ['rev-parse', 'worktree-clean']);
  execGitText(root, ['checkout', baseBranch]);
  const headBefore = execGitText(root, ['rev-parse', 'HEAD']);
  const managedWorktreePath = path.join(root, 'issues/worktrees/clean');
  fs.mkdirSync(path.dirname(managedWorktreePath), { recursive: true });
  let managedWorktreeAdded = false;
  try {
    execGitText(root, ['worktree', 'add', managedWorktreePath, 'worktree-clean']);
    managedWorktreeAdded = true;
    let thrown: Error | undefined;
    try {
      runProductionMerge(root, 'clean');
    } catch (error) {
      assert(error instanceof Error, 'expected production gate refusal to throw an Error');
      thrown = error;
    }
    assert(thrown !== undefined, 'expected production chunk gate refusal');
    assert(
      thrown.message.includes('.akrogon/clean/qa/chunk-01.md'),
      'expected the production gate to name the missing certificate'
    );
    assert(execGitText(root, ['rev-parse', 'HEAD']) === headBefore, 'expected gate refusal to preserve HEAD');
    assert(
      execGitText(root, ['rev-parse', 'worktree-clean']) === sourceBefore,
      'expected gate refusal to preserve branch'
    );
    assert(!fs.existsSync(mergeReplayStagePath(root, 'issue:clean')), 'expected gate refusal before replay staging');
  } finally {
    if (managedWorktreeAdded) execGitText(root, ['worktree', 'remove', '--force', managedWorktreePath]);
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function testPreparedReplayRefusal(operations: MergeBranchSelfTestOperations): void {
  const { execGitText, runMergeWithGuardEffects } = operations;
  const prepared = prepareReplayFixture(operations, 'prepared');
  const stagePath = mergeReplayStagePath(prepared.root, 'issue:clean');
  const stageBefore = fs.readFileSync(stagePath, 'utf8');
  const headBefore = execGitText(prepared.root, ['rev-parse', 'HEAD']);
  let gateRead = false;
  const effects: MergeBranchGuardEffects = {
    ...operations.guardEffects,
    readChunkGate: () => {
      gateRead = true;
      return { kind: 'blocked', missing: ['.akrogon/clean/qa/chunk-02.md'] };
    }
  };
  assertThrows(() => runMergeWithGuardEffects(prepared.root, 'clean', effects), '.akrogon/clean/qa/chunk-02.md');
  assert(gateRead, 'expected a merely prepared replay to require the gate');
  assert(fs.readFileSync(stagePath, 'utf8') === stageBefore, 'expected prepared replay refusal to preserve the stage');
  assert(execGitText(prepared.root, ['rev-parse', 'HEAD']) === headBefore, 'expected prepared replay to preserve HEAD');
  fs.rmSync(prepared.root, { recursive: true, force: true });
}

function testLandedReplayExemption(operations: MergeBranchSelfTestOperations): void {
  const { execGitText, runMergeWithGuardEffects, writeFixtureFile } = operations;
  const prepared = prepareReplayFixture(operations, 'landed');
  execGitText(prepared.root, ['merge', prepared.branch, '--no-edit']);
  const landedHead = execGitText(prepared.root, ['rev-parse', 'HEAD']);
  writeFixtureFile(prepared.root, 'src/after-landing.txt', 'after landing\n');
  execGitText(prepared.root, ['add', 'src/after-landing.txt']);
  execGitText(prepared.root, ['commit', '-m', 'after landing']);
  let gateRead = false;
  const effects: MergeBranchGuardEffects = {
    ...operations.guardEffects,
    resolveManagedWorktree: () => undefined,
    readChunkGate: () => {
      gateRead = true;
      return { kind: 'blocked', missing: ['.akrogon/clean/qa/chunk-01.md'] };
    }
  };
  const result = runMergeWithGuardEffects(prepared.root, 'clean', effects);
  assert(result.type === 'merge-commit' && result.commits === 0, 'expected landed replay recovery to succeed');
  assert(!gateRead, 'expected landed replay to be the only verification gate exemption');
  assert(!fs.existsSync(mergeReplayStagePath(prepared.root, 'issue:clean')), 'expected landed replay stage cleanup');
  assert(
    readMergeReplayProvenance(prepared.root).some(
      (record) => record.target.target === 'issue' && record.target.slug === 'clean' && record.head === landedHead
    ),
    'expected landed replay recovery to record the original landed head'
  );
  fs.rmSync(prepared.root, { recursive: true, force: true });
}

function testRealManagedWorktreeRecovery(operations: MergeBranchSelfTestOperations): void {
  const { execGitText, runMergeWithGuardEffects } = operations;
  const prepared = prepareReplayFixture(operations, 'real-managed');
  const managedWorktreePath = path.join(prepared.root, 'issues/worktrees/clean');
  fs.mkdirSync(path.dirname(managedWorktreePath), { recursive: true });
  let managedWorktreeAdded = false;
  try {
    execGitText(prepared.root, ['branch', 'worktree-managed', prepared.base]);
    execGitText(prepared.root, ['worktree', 'add', managedWorktreePath, 'worktree-managed']);
    managedWorktreeAdded = true;
    execGitText(prepared.root, ['merge', prepared.branch, '--no-edit']);
    const effects: MergeBranchGuardEffects = {
      ...operations.guardEffects,
      resolveManagedWorktree
    };
    const result = runMergeWithGuardEffects(prepared.root, 'clean', effects);
    assert(result.type === 'merge-commit' && result.commits === 0, 'expected real managed-worktree recovery');
  } finally {
    if (managedWorktreeAdded) execGitText(prepared.root, ['worktree', 'remove', '--force', managedWorktreePath]);
    fs.rmSync(prepared.root, { recursive: true, force: true });
  }
}

// The verdict-and-freshness precondition replaces the merge-drain release: a verdict that is no
// longer the branch tip, and a base that has moved, are both stale attempts.
function testStalePreconditionRefusal(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMergeWithPrecondition, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  writeFixtureFile(root, 'src/feature.txt', 'feature\n');
  execGitText(root, ['add', 'src/feature.txt']);
  execGitText(root, ['commit', '-m', 'feature']);
  const staleVerdict = execGitText(root, ['rev-parse', 'HEAD~1']);
  const verdictCommit = execGitText(root, ['rev-parse', 'HEAD']);
  execGitText(root, ['checkout', baseBranch]);
  const head = execGitText(root, ['rev-parse', 'HEAD']);
  assertThrows(
    () => runMergeWithPrecondition(root, 'clean', { verdictCommit: staleVerdict, baseCommit: head }),
    'the merge-ready verdict is not the item branch tip'
  );
  assertThrows(
    () => runMergeWithPrecondition(root, 'clean', { verdictCommit, baseCommit: verdictCommit }),
    'the checked base is stale'
  );
  assert(execGitText(root, ['rev-parse', 'HEAD']) === head, 'expected the stale refusal to leave HEAD unchanged');
  assert(!fs.existsSync(mergeReplayStagePath(root, 'issue:clean')), 'expected the stale refusal before replay staging');
  fs.rmSync(root, { recursive: true, force: true });
}

function testDrillMergeRejection(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  writeFixtureFile(
    root,
    'issues/open/clean/state.yaml',
    "slug: clean\nphase: D-merge\ncreated: '2026-05-31T08:17:17+02:00'\ndrill: true\n"
  );
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  writeFixtureFile(root, 'src/feature.txt', 'feature\n');
  execGitText(root, ['add', 'src/feature.txt']);
  execGitText(root, ['commit', '-m', 'drill branch']);
  execGitText(root, ['checkout', baseBranch]);
  assertThrows(() => runMerge(root, 'clean'), 'merge excludes drill target');
  fs.rmSync(root, { recursive: true, force: true });
}

export function runMergeBranchGateSelfTests(operations: MergeBranchSelfTestOperations): void {
  testHeldTargetRefusal(operations);
  testFailedVerificationGateRefusal(operations);
  testMissingManagedWorktree(operations);
  testProductionVerificationGate(operations);
  testPreparedReplayRefusal(operations);
  testLandedReplayExemption(operations);
  testRealManagedWorktreeRecovery(operations);
  testStalePreconditionRefusal(operations);
  testDrillMergeRejection(operations);
}
