import { runExecFileSync } from './child-process';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { runMergeBranchGateSelfTests } from './merge-branch-self-test-gates';
import { assert, assertThrows, type MergeBranchSelfTestOperations } from './merge-branch-self-test-support';
import {
  finalizeStagedMergeReplay,
  mergeReplayPatchBytes,
  mergeReplayPatchText,
  mergeReplayStagePath,
  readMergeReplayProvenance,
  stageMergeReplayProvenance
} from './merge-replay-provenance';
import { runMergeReplayProvenanceSelfTests } from './merge-replay-provenance-self-test';

interface ReplayTreeRequest {
  root: string;
  base: string;
  head: string;
  patch: Buffer;
}

function assertPatchRecreatesHead(operations: MergeBranchSelfTestOperations, request: ReplayTreeRequest): void {
  const { root, base, head, patch } = request;
  const replayPath = path.join(root, '.replay-tree');
  operations.execGitText(root, ['worktree', 'add', '--detach', replayPath, base]);
  try {
    if (patch.length > 0) runExecFileSync('git', ['-C', replayPath, 'apply', '--binary'], { input: patch });
    operations.execGitText(replayPath, ['add', '--all']);
    runExecFileSync('git', ['-C', replayPath, 'diff', '--cached', '--quiet', head], { stdio: 'ignore' });
  } finally {
    operations.execGitText(root, ['worktree', 'remove', '--force', replayPath]);
  }
}

function testCleanAndOwnedMerge(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const cleanRoot = createFixtureRepo();
  const cleanBaseBranch = execGitText(cleanRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const cleanPreMergeHead = execGitText(cleanRoot, ['rev-parse', 'HEAD']);
  execGitText(cleanRoot, ['checkout', '-b', 'worktree-clean']);
  // A note body this large exceeds the Windows argv limit; it must travel to `git notes` through stdin.
  const cleanBulk = Array.from({ length: 4096 }, (_, index) => `feature ${index} ${'x'.repeat(48)}`).join('\n');
  writeFixtureFile(cleanRoot, 'src/feature.txt', `${cleanBulk}\n`);
  execGitText(cleanRoot, ['add', 'src/feature.txt']);
  execGitText(cleanRoot, ['commit', '-m', 'feature']);
  const cleanSourceCommit = execGitText(cleanRoot, ['rev-parse', 'worktree-clean']);
  const cleanPatch = runExecFileSync(
    'git',
    ['-C', cleanRoot, 'diff', '--binary', '--full-index', cleanPreMergeHead, cleanSourceCommit],
    { encoding: 'utf8' }
  );
  execGitText(cleanRoot, ['checkout', cleanBaseBranch]);
  const cleanResult = runMerge(cleanRoot, 'clean');
  assert(cleanResult.type === 'fast-forward' && cleanResult.commits === 1, 'expected clean branch to merge');
  const cleanHead = execGitText(cleanRoot, ['rev-parse', 'HEAD']);
  const cleanReplay = readMergeReplayProvenance(cleanRoot).find(
    (record) => record.target.target === 'issue' && record.target.slug === 'clean' && record.head === cleanHead
  );
  assert(
    cleanReplay !== undefined &&
      cleanReplay.base === cleanPreMergeHead &&
      cleanReplay.source.commit === cleanSourceCommit &&
      cleanPatch.length > 200000 &&
      mergeReplayPatchText(cleanReplay) === cleanPatch,
    'expected fast-forward merge replay provenance to preserve base, source, head, and patch'
  );
  assertPatchRecreatesHead(operations, {
    root: cleanRoot,
    base: cleanPreMergeHead,
    head: cleanHead,
    patch: mergeReplayPatchBytes(cleanReplay)
  });
  execGitText(cleanRoot, ['branch', '-D', 'worktree-clean']);
  assert(
    readMergeReplayProvenance(cleanRoot).some(
      (record) => record.head === cleanHead && record.target.target === 'issue' && record.target.slug === 'clean'
    ),
    'expected merge replay provenance to survive source branch deletion'
  );

  testOwnedArtifactsMerge(operations);
}

function testOwnedArtifactsMerge(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, isAncestor, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const base = execGitText(root, ['rev-parse', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-sample']);
  writeFixtureFile(
    root,
    'issues/open/sample/state.yaml',
    "slug: sample\nphase: C-ready\ncreated: '2026-05-31T08:17:17+02:00'\n"
  );
  writeFixtureFile(root, 'issues/open/sample/implementation/plan.md', '# Plan\n\nWorktree plan.\n');
  writeFixtureFile(root, 'issues/open/sample/implementation/codex.md', '# Codex\n');
  execGitText(root, ['add', 'issues/open/sample']);
  execGitText(root, ['commit', '-m', 'own artifacts']);
  const source = execGitText(root, ['rev-parse', 'HEAD']);
  execGitText(root, ['checkout', baseBranch]);
  const result = runMerge(root, 'sample');
  assert(result.type === 'merge-commit' && result.commits === 1, 'expected own artifacts to force a merge commit');
  const replay = readMergeReplayProvenance(root).find(
    (record) => record.target.target === 'issue' && record.target.slug === 'sample'
  );
  const landedHead = execGitText(root, ['rev-parse', 'HEAD']);
  assert(replay !== undefined && replay.base === base && replay.head === landedHead, 'expected landed replay identity');
  assertPatchRecreatesHead(operations, { root, base, head: landedHead, patch: mergeReplayPatchBytes(replay) });
  assert(execGitText(root, ['rev-parse', 'HEAD']) !== source, 'expected own artifact merge not to fast-forward');
  assert(isAncestor(root, source, 'HEAD'), 'expected own artifact branch to be merged');
  assert(
    execGitText(root, ['show', `${base}:issues/open/sample/state.yaml`]) ===
      execGitText(root, ['show', 'HEAD:issues/open/sample/state.yaml']),
    'expected own state to keep control-root content'
  );
  assert(
    execGitText(root, ['show', `${base}:issues/open/sample/implementation/plan.md`]) ===
      execGitText(root, ['show', 'HEAD:issues/open/sample/implementation/plan.md']),
    'expected own plan to keep control-root content'
  );
  assert(
    !fs.existsSync(path.join(root, 'issues/open/sample/implementation/codex.md')),
    'expected branch-added own artifact to be discarded'
  );
}

function testPreparedReplayRecovery(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const base = execGitText(root, ['rev-parse', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  writeFixtureFile(root, 'src/crash.txt', 'crash\n');
  execGitText(root, ['add', 'src/crash.txt']);
  execGitText(root, ['commit', '-m', 'crash source']);
  const source = execGitText(root, ['rev-parse', 'HEAD']);
  const patch = runExecFileSync('git', ['-C', root, 'diff', '--binary', '--full-index', base, source]);
  execGitText(root, ['checkout', baseBranch]);
  stageMergeReplayProvenance({
    execRoot: root,
    target: { target: 'issue', slug: 'clean' },
    rootPath: 'issues/open/clean',
    branch: 'worktree-clean',
    sourceCommit: source,
    baseCommit: base,
    patch,
    recordedAt: '2026-08-14T00:00:00.000Z'
  });
  execGitText(root, ['merge', 'worktree-clean', '--no-edit']);
  const landedHead = execGitText(root, ['rev-parse', 'HEAD']);
  writeFixtureFile(root, 'src/unrelated.txt', 'unrelated\n');
  execGitText(root, ['add', 'src/unrelated.txt']);
  execGitText(root, ['commit', '-m', 'unrelated later commit']);
  const unrelatedHead = execGitText(root, ['rev-parse', 'HEAD']);
  assert(unrelatedHead !== landedHead, 'expected an unrelated commit after the landed merge');
  const retry = runMerge(root, 'clean');
  assert(retry.type === 'merge-commit' && retry.commits === 0, 'expected prepared stage crash recovery');
  const recovered = readMergeReplayProvenance(root).find(
    (record) => record.target.target === 'issue' && record.target.slug === 'clean'
  );
  assert(
    recovered !== undefined &&
      recovered.base === base &&
      recovered.source.commit === source &&
      recovered.head === landedHead,
    'expected crash recovery to preserve original base/source and earliest landed head'
  );
  assertPatchRecreatesHead(operations, { root, base, head: landedHead, patch: mergeReplayPatchBytes(recovered) });
  fs.rmSync(root, { recursive: true, force: true });
}

function testReplayRecoveryAfterNoteFailure(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const base = execGitText(root, ['rev-parse', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  writeFixtureFile(root, 'src/recovery.txt', 'recovery\n');
  execGitText(root, ['add', 'src/recovery.txt']);
  execGitText(root, ['commit', '-m', 'recovery source']);
  const source = execGitText(root, ['rev-parse', 'HEAD']);
  const patch = runExecFileSync('git', ['-C', root, 'diff', '--binary', '--full-index', base, source]);
  execGitText(root, ['checkout', baseBranch]);
  stageMergeReplayProvenance({
    execRoot: root,
    target: { target: 'issue', slug: 'clean' },
    rootPath: 'issues/open/clean',
    branch: 'worktree-clean',
    sourceCommit: source,
    baseCommit: base,
    patch,
    recordedAt: '2026-08-14T00:00:00.000Z'
  });
  execGitText(root, ['merge', 'worktree-clean', '--no-edit']);
  const head = execGitText(root, ['rev-parse', 'HEAD']);
  assertThrows(
    () =>
      finalizeStagedMergeReplay({
        execRoot: root,
        targetKey: 'issue:clean',
        headCommit: head,
        writeNote: () => {
          throw new Error('injected note write failure');
        }
      }),
    'injected note write failure'
  );
  execGitText(root, ['branch', '-D', 'worktree-clean']);
  const retry = runMerge(root, 'clean');
  assert(
    retry.type === 'merge-commit' && retry.commits === 0,
    'expected retry to recover a landed merge without re-merging'
  );
  const recovered = readMergeReplayProvenance(root).find(
    (record) => record.target.target === 'issue' && record.target.slug === 'clean'
  );
  assert(
    recovered !== undefined && recovered.base === base && recovered.source.commit === source && recovered.head === head,
    'expected note retry to preserve exact base/source/head'
  );
  assertPatchRecreatesHead(operations, { root, base, head, patch: mergeReplayPatchBytes(recovered) });
  assert(
    readMergeReplayProvenance(root).some((record) => record.head === head),
    'expected recovered note to survive branch deletion'
  );
  fs.rmSync(root, { recursive: true, force: true });
}

function testAlreadyMergedBranch(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge } = operations;
  const root = createFixtureRepo();
  const baseBranch = execGitText(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(root, ['checkout', '-b', 'worktree-clean']);
  execGitText(root, ['checkout', baseBranch]);
  const result = runMerge(root, 'clean');
  assert(result.type === 'fast-forward' && result.commits === 0, 'expected an already merged branch to remain a no-op');
  assert(
    readMergeReplayProvenance(root).some(
      (record) => record.target.target === 'issue' && record.target.slug === 'clean' && record.patch.data === ''
    ),
    'expected an empty replay patch for a no-op merge'
  );
  fs.rmSync(root, { recursive: true, force: true });
}

function testSeriesArtifactMerge(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, isAncestor, runMerge, writeFixtureFile } = operations;
  const seriesRoot = createFixtureRepo();
  const seriesBaseBranch = execGitText(seriesRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const seriesPreMergeHead = execGitText(seriesRoot, ['rev-parse', 'HEAD']);
  execGitText(seriesRoot, ['checkout', '-b', 'worktree-leaf']);
  writeFixtureFile(
    seriesRoot,
    'issues/open/series/01-leaf/01p-leaf/implementation/plan.md',
    '# Leaf plan\n\nWorktree plan.\n'
  );
  writeFixtureFile(seriesRoot, 'issues/open/series/01-leaf/01p-leaf/implementation/codex.md', '# Codex\n');
  writeFixtureFile(
    seriesRoot,
    'issues/open/series/state.yaml',
    "series: series\ncreated: '2026-05-31T08:17:17+02:00'\nleaves:\n  leaf: { phase: C-ready, created: '2026-05-31T08:17:17+02:00' }\n  sibling: { phase: I-ready, created: '2026-05-31T08:17:17+02:00' }\n"
  );
  writeFixtureFile(
    seriesRoot,
    'issues/open/series/SERIES.md',
    '# series worktree snapshot\n\n| Order | Mode | Leaf | File |\n|---|---|---|---|\n| 01 | p | leaf | `01-leaf/01p-leaf/` |\n| 02 | p | sibling | `02-sibling/02p-sibling/` |\n'
  );
  execGitText(seriesRoot, ['add', 'issues/open/series']);
  execGitText(seriesRoot, ['commit', '-m', 'series leaf artifacts']);
  const seriesBranchTip = execGitText(seriesRoot, ['rev-parse', 'HEAD']);
  execGitText(seriesRoot, ['checkout', seriesBaseBranch]);
  const seriesResult = runMerge(seriesRoot, 'leaf');
  assert(
    seriesResult.type === 'merge-commit' && isAncestor(seriesRoot, seriesBranchTip, 'HEAD'),
    'expected series leaf artifacts to merge without override'
  );
  for (const repoPath of [
    'issues/open/series/01-leaf/01p-leaf/implementation/plan.md',
    'issues/open/series/state.yaml',
    'issues/open/series/SERIES.md'
  ]) {
    assert(
      execGitText(seriesRoot, ['show', `${seriesPreMergeHead}:${repoPath}`]) ===
        execGitText(seriesRoot, ['show', `HEAD:${repoPath}`]),
      `expected ${repoPath} to keep control-root content`
    );
  }
  assert(
    !fs.existsSync(path.join(seriesRoot, 'issues/open/series/01-leaf/01p-leaf/implementation/codex.md')),
    'expected branch-added leaf artifact to be discarded'
  );
}

function testForeignArtifactRejection(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const foreignSeriesRoot = createFixtureRepo();
  const foreignSeriesBaseBranch = execGitText(foreignSeriesRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(foreignSeriesRoot, ['checkout', '-b', 'worktree-leaf']);
  writeFixtureFile(
    foreignSeriesRoot,
    'issues/open/series/02-sibling/02p-sibling/implementation/plan.md',
    '# Changed sibling\n'
  );
  writeFixtureFile(
    foreignSeriesRoot,
    'issues/open/other/state.yaml',
    "slug: other\nphase: C-ready\ncreated: '2026-05-31T08:17:17+02:00'\n"
  );
  writeFixtureFile(foreignSeriesRoot, 'issues/open/series.md', '# Changed series seed\n');
  writeFixtureFile(foreignSeriesRoot, 'issues/open/series/01-leaf/01p-leaf-extra/state.yaml', 'foreign\n');
  execGitText(foreignSeriesRoot, ['add', 'issues/open']);
  execGitText(foreignSeriesRoot, ['commit', '-m', 'foreign artifacts']);
  execGitText(foreignSeriesRoot, ['checkout', foreignSeriesBaseBranch]);
  for (const expectedPath of [
    'issues/open/series/02-sibling/02p-sibling/implementation/plan.md',
    'issues/open/other/state.yaml',
    'issues/open/series.md',
    'issues/open/series/01-leaf/01p-leaf-extra/state.yaml'
  ]) {
    assertThrows(() => runMerge(foreignSeriesRoot, 'leaf'), expectedPath);
  }
}

function testOwnedConflictResolution(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const ownConflictRoot = createFixtureRepo();
  const ownConflictBaseBranch = execGitText(ownConflictRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(ownConflictRoot, ['checkout', '-b', 'worktree-leaf']);
  writeFixtureFile(ownConflictRoot, 'issues/open/series/01-leaf/01p-leaf/implementation/plan.md', 'branch version\n');
  execGitText(ownConflictRoot, ['add', '.']);
  execGitText(ownConflictRoot, ['commit', '-m', 'branch conflict']);
  execGitText(ownConflictRoot, ['checkout', ownConflictBaseBranch]);
  writeFixtureFile(ownConflictRoot, 'issues/open/series/01-leaf/01p-leaf/implementation/plan.md', 'control version\n');
  execGitText(ownConflictRoot, ['add', '.']);
  execGitText(ownConflictRoot, ['commit', '-m', 'control conflict']);
  const ownConflictResult = runMerge(ownConflictRoot, 'leaf');
  assert(
    ownConflictResult.type === 'merge-commit' &&
      fs
        .readFileSync(path.join(ownConflictRoot, 'issues/open/series/01-leaf/01p-leaf/implementation/plan.md'), 'utf8')
        .trim() === 'control version',
    'expected own-only conflict to keep control-root content'
  );
}

function testMixedConflictPreservation(operations: MergeBranchSelfTestOperations): void {
  const { conflictedPaths, createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const mixedConflictRoot = createFixtureRepo();
  const mixedConflictBaseBranch = execGitText(mixedConflictRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(mixedConflictRoot, ['checkout', '-b', 'worktree-leaf']);
  writeFixtureFile(mixedConflictRoot, 'issues/open/series/01-leaf/01p-leaf/implementation/plan.md', 'branch version\n');
  writeFixtureFile(mixedConflictRoot, 'src/base.txt', 'branch version\n');
  execGitText(mixedConflictRoot, ['add', '.']);
  execGitText(mixedConflictRoot, ['commit', '-m', 'branch mixed conflict']);
  const mixedConflictSource = execGitText(mixedConflictRoot, ['rev-parse', 'HEAD']);
  execGitText(mixedConflictRoot, ['checkout', mixedConflictBaseBranch]);
  writeFixtureFile(
    mixedConflictRoot,
    'issues/open/series/01-leaf/01p-leaf/implementation/plan.md',
    'control version\n'
  );
  writeFixtureFile(mixedConflictRoot, 'src/base.txt', 'control version\n');
  execGitText(mixedConflictRoot, ['add', '.']);
  execGitText(mixedConflictRoot, ['commit', '-m', 'control mixed conflict']);
  const mixedConflictPreMergeHead = execGitText(mixedConflictRoot, ['rev-parse', 'HEAD']);
  assertThrows(() => runMerge(mixedConflictRoot, 'leaf'), 'Merge conflict');
  assert(
    fs.existsSync(mergeReplayStagePath(mixedConflictRoot, 'series:series:leaf')),
    'expected mixed conflict to retain its prepared replay stage'
  );
  const mixedMergeHeadPath = execGitText(mixedConflictRoot, ['rev-parse', '--git-path', 'MERGE_HEAD']);
  assert(
    fs.existsSync(path.resolve(mixedConflictRoot, mixedMergeHeadPath)),
    'expected mixed conflict to preserve MERGE_HEAD'
  );
  assert(
    conflictedPaths(mixedConflictRoot).join('\n') === 'src/base.txt',
    'expected only the semantic path to remain unmerged'
  );
  assert(
    fs
      .readFileSync(path.join(mixedConflictRoot, 'issues/open/series/01-leaf/01p-leaf/implementation/plan.md'), 'utf8')
      .trim() === 'control version',
    'expected mixed conflict to keep the control-root plan'
  );
  assert(
    execGitText(mixedConflictRoot, ['rev-parse', 'HEAD']) === mixedConflictPreMergeHead,
    'expected mixed conflict not to create a merge commit'
  );
  writeFixtureFile(mixedConflictRoot, 'src/base.txt', 'resolved version\n');
  execGitText(mixedConflictRoot, ['add', 'src/base.txt']);
  execGitText(mixedConflictRoot, ['commit', '-m', 'resolve mixed conflict']);
  const mixedConflictLandedHead = execGitText(mixedConflictRoot, ['rev-parse', 'HEAD']);
  const mixedRetry = runMerge(mixedConflictRoot, 'leaf');
  assert(mixedRetry.type === 'merge-commit' && mixedRetry.commits === 0, 'expected mixed conflict replay recovery');
  const mixedReplay = readMergeReplayProvenance(mixedConflictRoot).find(
    (record) => record.target.target === 'series' && record.target.series === 'series' && record.target.leaf === 'leaf'
  );
  assert(
    mixedReplay !== undefined &&
      mixedReplay.base === mixedConflictPreMergeHead &&
      mixedReplay.source.commit === mixedConflictSource &&
      mixedReplay.head === mixedConflictLandedHead,
    'expected mixed conflict recovery to preserve the original staged identity'
  );
  const mixedPatch = mergeReplayPatchBytes(mixedReplay);
  assert(
    createHash('sha256').update(mixedPatch).digest('hex') === mixedReplay.patch.sha256,
    'expected a valid replay digest'
  );
  assertPatchRecreatesHead(operations, {
    root: mixedConflictRoot,
    base: mixedConflictPreMergeHead,
    head: mixedConflictLandedHead,
    patch: mixedPatch
  });
  fs.rmSync(mixedConflictRoot, { recursive: true, force: true });
}

function testCrossIssueArtifactRejection(operations: MergeBranchSelfTestOperations): void {
  const { createFixtureRepo, execGitText, runMerge, writeFixtureFile } = operations;
  const blockedRoot = createFixtureRepo();
  const blockedBaseBranch = execGitText(blockedRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
  execGitText(blockedRoot, ['checkout', '-b', 'worktree-blocked']);
  writeFixtureFile(
    blockedRoot,
    'issues/open/sample/state.yaml',
    "slug: sample\nphase: C-ready\ncreated: '2026-05-31T08:17:17+02:00'\n"
  );
  execGitText(blockedRoot, ['add', 'issues/open/sample/state.yaml']);
  execGitText(blockedRoot, ['commit', '-m', 'state']);
  execGitText(blockedRoot, ['checkout', blockedBaseBranch]);
  assertThrows(() => runMerge(blockedRoot, 'blocked'), 'cross-issue artifact deltas');
  assert(
    execGitText(blockedRoot, ['rev-parse', '--abbrev-ref', 'HEAD']) === blockedBaseBranch,
    'expected blocked merge to leave current branch unchanged'
  );
}

export function runMergeBranchSelfTest(operations: MergeBranchSelfTestOperations): void {
  runMergeBranchGateSelfTests(operations);
  testPreparedReplayRecovery(operations);
  testReplayRecoveryAfterNoteFailure(operations);
  runMergeReplayProvenanceSelfTests(operations);
  testAlreadyMergedBranch(operations);
  testCleanAndOwnedMerge(operations);
  testSeriesArtifactMerge(operations);
  testForeignArtifactRejection(operations);
  testOwnedConflictResolution(operations);
  testMixedConflictPreservation(operations);
  testCrossIssueArtifactRejection(operations);
  console.log('merge-branch: self-test ok');
}
