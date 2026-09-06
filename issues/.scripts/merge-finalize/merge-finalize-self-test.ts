// Self-test suite for merge-finalize.ts, loaded through its --self-test entry. Every fixture is a
// throwaway Git repository; nothing here reaches the network or the developer's own checkout.
import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  artifactTargetKey,
  groundingManifestDirectory,
  groundingManifestTargetSegment,
  openRunStatusBlock,
  recordArtifact,
  writeRunStatusNextStep,
  type ArtifactTarget
} from '../lifecycle';
import { verificationLedger, verificationTargetDirectory, writeVerificationLedger } from '../verification';
import { SPLIT_ROW, seedLedger } from '../lifecycle/self-tests/token-ledger-fixtures';
import { MERGE_FINALIZE_STAGES, MergeFinalizeStageError } from './merge-finalize-model';
import type { MergeFinalizeResult, MergeFinalizeStage, MergeFinalizeStageStatus } from './merge-finalize-model';
import { runMergeFinalize } from './merge-finalize-run';

const ISSUE_TARGET: ArtifactTarget = { target: 'issue', slug: 'sample' };
const SERIES_TARGET: ArtifactTarget = { target: 'series', series: 'series', leaf: 'leaf' };

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

interface Fixture {
  root: string;
  env: NodeJS.ProcessEnv;
}

function execGit(root: string, args: string[], env: NodeJS.ProcessEnv = process.env): void {
  runExecFileSync('git', ['-C', root, ...args], { stdio: 'ignore', env });
}

function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const absolutePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content, 'utf8');
}

function createFixtureRepo(siblingPhase: 'I-ready' | 'D-merge'): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issues-merge-finalize-'));
  const created = '2026-08-19T08:17:17+02:00';
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.com',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.com',
    GIT_AUTHOR_DATE: created,
    GIT_COMMITTER_DATE: created
  };
  writeFixtureFile(
    root,
    'issues/config.yaml',
    [
      'issues_root: issues',
      'scripts_dir: issues/.scripts',
      'worktree_root: issues/worktrees',
      'branch_prefix: worktree-',
      'grounding: none',
      ''
    ].join('\n')
  );
  writeFixtureFile(root, 'issues/open/sample.md', '# sample seed\n');
  writeFixtureFile(
    root,
    'issues/open/sample/state.yaml',
    `slug: sample\nphase: D-merge\ncreated: '${created}'\nseed_path: issues/open/sample.md\n`
  );
  writeFixtureFile(root, 'issues/open/sample/implementation/plan.md', '# Sample plan\n');
  writeFixtureFile(root, 'issues/open/series.md', '# series seed\n');
  writeFixtureFile(
    root,
    'issues/open/series/state.yaml',
    `series: series\ncreated: '${created}'\nseed_path: issues/open/series.md\nleaves:\n  leaf: { phase: D-merge, created: '${created}' }\n  sibling: { phase: ${siblingPhase}, created: '${created}' }\n`
  );
  writeFixtureFile(
    root,
    'issues/open/series/SERIES.md',
    '# series\n\n| Order | Mode | Leaf | File |\n|---|---|---|---|\n| 01 | p | leaf | `01-leaf/01p-leaf/` |\n| 02 | p | sibling | `02-sibling/02p-sibling/` |\n'
  );
  writeFixtureFile(root, 'issues/open/series/01-leaf/01p-leaf/implementation/plan.md', '# Leaf plan\n');
  writeFixtureFile(root, 'issues/open/series/02-sibling/02p-sibling/implementation/plan.md', '# Sibling plan\n');
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  execGit(root, ['config', 'user.name', 'Fixture']);
  execGit(root, ['config', 'user.email', 'fixture@example.com']);
  execGit(root, ['add', '.']);
  execGit(root, ['commit', '-m', 'fixture'], env);
  return { root, env };
}

function addFixtureWorktree(fixture: Fixture, name: string, target: ArtifactTarget): void {
  execGit(fixture.root, ['worktree', 'add', '-b', `worktree-${name}`, `issues/worktrees/${name}`, 'HEAD'], fixture.env);
  recordArtifact({
    execRoot: fixture.root,
    target,
    artifact: {
      kind: 'worktree',
      path: path.resolve(fixture.root, 'issues', 'worktrees', name).replace(/\\/g, '/'),
      branch: `worktree-${name}`
    }
  });
}

function targetSegment(target: ArtifactTarget): string {
  return groundingManifestTargetSegment(artifactTargetKey(target));
}

function writeStoreEntry(directory: string, fileName: string, content: string): void {
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, fileName), content, 'utf8');
}

// Every run store the chain clears, populated for one target, so a clear that reached a sibling or
// double-counted a rerun is observable rather than assumed.
function seedRunStores(root: string, target: ArtifactTarget): void {
  const targetKey = artifactTargetKey(target);
  writeStoreEntry(path.join(groundingManifestDirectory(root), targetSegment(target)), 'implementation.yaml', '{}');
  writeVerificationLedger({
    controlRoot: root,
    ledger: verificationLedger({
      targetKey,
      revision: {
        observedHead: 'b'.repeat(40),
        diffFingerprint: 'c'.repeat(64),
        planHash: 'd'.repeat(64),
        changedFiles: [],
        planRequirementsChanged: false
      }
    })
  });
}

function runStoresPresent(root: string, target: ArtifactTarget): boolean {
  const targetKey = artifactTargetKey(target);
  return [
    path.join(groundingManifestDirectory(root), targetSegment(target)),
    verificationTargetDirectory(root, targetKey)
  ].every((directory) => fs.existsSync(directory));
}

function statusOf(result: MergeFinalizeResult, stage: MergeFinalizeStage): MergeFinalizeStageStatus {
  const entry = result.stages.find((candidate) => candidate.stage === stage);
  assert(entry !== undefined, `expected stage ${stage} in the report`);
  return entry.status;
}

function assertStageOrder(result: MergeFinalizeResult): void {
  assert(
    result.stages.map((stage) => stage.stage).join(',') === MERGE_FINALIZE_STAGES.join(','),
    'expected every declared stage reported exactly once in the declared order'
  );
}

function assertStatuses(
  result: MergeFinalizeResult,
  expected: Readonly<Record<MergeFinalizeStage, MergeFinalizeStageStatus>>
): void {
  const mismatched = MERGE_FINALIZE_STAGES.filter((stage) => statusOf(result, stage) !== expected[stage]);
  assert(
    mismatched.length === 0,
    `unexpected stage statuses ${JSON.stringify(mismatched.map((stage) => ({ stage, observed: statusOf(result, stage), expected: expected[stage] })))}`
  );
}

function archivedRun(root: string, identity: string): string {
  const identityRoot = path.join(root, 'issues', 'closed', identity);
  const runs = fs.readdirSync(identityRoot);
  assert(runs.length === 1 && runs[0] !== undefined, `expected one closed run for ${identity}`);
  return path.join(identityRoot, runs[0]);
}

function cleanedStatuses(
  overrides: Partial<Record<MergeFinalizeStage, MergeFinalizeStageStatus>>
): Readonly<Record<MergeFinalizeStage, MergeFinalizeStageStatus>> {
  return {
    'worktree-issue-artifacts': 'done',
    'prune-worktree': 'done',
    'token-rollup': 'done',
    'grounding-manifest-clear': 'done',
    'verification-ledger-clear': 'done',
    'control-root-cleanup': 'done',
    'dependent-preflight': 'absent',
    'branch-delete': 'done',
    'retire-artifact': 'absent',
    ...overrides
  };
}

// Acceptance: the clean chain reports every stage, in order, machine-readably, for the issue form.
function runIssueCleanChainSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  addFixtureWorktree(fixture, 'sample', ISSUE_TARGET);
  seedRunStores(fixture.root, ISSUE_TARGET);
  seedRunStores(fixture.root, SERIES_TARGET);
  seedLedger(fixture.root, 'issues/open/sample', [SPLIT_ROW]);
  const result = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
  assert(result.outcome === 'finalized', `expected a finalized chain, received ${result.outcome}`);
  assertStageOrder(result);
  assertStatuses(result, cleanedStatuses({}));
  assert(!fs.existsSync(path.join(fixture.root, 'issues/open/sample')), 'expected the issue root archived');
  assert(!fs.existsSync(path.join(fixture.root, 'issues/open/sample.md')), 'expected the recorded seed archived');
  const archive = archivedRun(fixture.root, 'sample');
  assert(
    fs.readFileSync(path.join(archive, 'seed.md'), 'utf8') === '# sample seed\n',
    'expected the recorded seed stored inside the closed run'
  );
  assert(fs.existsSync(path.join(archive, 'state.yaml')), 'expected lifecycle state retained in the closed run');
  assert(fs.existsSync(path.join(archive, 'implementation/plan.md')), 'expected implementation history retained');
  const archiveReceipt = fs.readFileSync(path.join(archive, 'archive.yaml'), 'utf8');
  assert(
    archiveReceipt.includes('protocol: issue-archive/v1') &&
      archiveReceipt.includes('target_kind: standalone') &&
      archiveReceipt.includes('seed_archived: true'),
    'expected a complete standalone archive receipt'
  );
  assert(!fs.existsSync(path.join(fixture.root, 'issues/worktrees/sample')), 'expected the worktree removed');
  assert(!runStoresPresent(fixture.root, ISSUE_TARGET), 'expected every target run store cleared by the clean chain');
  assert(
    runStoresPresent(fixture.root, SERIES_TARGET),
    'expected a sibling target run stores untouched by the clean chain'
  );
  assert(
    fs.existsSync(path.join(fixture.root, 'issues/token-ledger.yaml')),
    'expected the token ledger folded into the durable aggregate'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

// Acceptance: the series form retains the leaf folder and its row while a sibling leaf is
// non-terminal, and rerunning the whole chain over that partial cleanup changes nothing.
function runSeriesLeafRerunSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  addFixtureWorktree(fixture, 'leaf', SERIES_TARGET);
  seedRunStores(fixture.root, SERIES_TARGET);
  seedRunStores(fixture.root, ISSUE_TARGET);
  seedLedger(fixture.root, 'issues/open/series/01-leaf/01p-leaf', [SPLIT_ROW]);
  const first = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: SERIES_TARGET, worktreeName: 'leaf' });
  assert(first.outcome === 'finalized', `expected a finalized series chain, received ${first.outcome}`);
  assertStageOrder(first);
  assertStatuses(first, cleanedStatuses({}));
  assert(
    fs.existsSync(path.join(fixture.root, 'issues/open/series/01-leaf/01p-leaf')),
    'expected a non-last leaf folder retained'
  );
  assert(fs.existsSync(path.join(fixture.root, 'issues/open/series.md')), 'expected the parent seed retained');
  assert(runStoresPresent(fixture.root, ISSUE_TARGET), 'expected a sibling target run stores untouched');
  const aggregatePath = path.join(fixture.root, 'issues/token-ledger.yaml');
  const aggregate = fs.readFileSync(aggregatePath, 'utf8');

  const rerun = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: SERIES_TARGET, worktreeName: 'leaf' });
  assert(rerun.outcome === 'finalized', `expected an idempotent rerun to finalize, received ${rerun.outcome}`);
  assertStageOrder(rerun);
  assertStatuses(
    rerun,
    cleanedStatuses({
      'worktree-issue-artifacts': 'absent',
      'prune-worktree': 'absent',
      'grounding-manifest-clear': 'absent',
      'verification-ledger-clear': 'absent',
      'branch-delete': 'absent'
    })
  );
  assert(runStoresPresent(fixture.root, ISSUE_TARGET), 'expected the rerun to leave a sibling target untouched');
  // The retained leaf keeps its ledger, so the roll-up runs again; the aggregate is keyed by target
  // and derives its timestamps from the ledger, so a rerun replaces rather than accumulates.
  assert(
    fs.readFileSync(aggregatePath, 'utf8') === aggregate,
    'expected a repeated roll-up to leave the durable aggregate byte-identical'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

// The last terminal leaf takes the whole container, its master state, and the parent seed.
function runSeriesLastLeafSelfTest(): void {
  const fixture = createFixtureRepo('D-merge');
  addFixtureWorktree(fixture, 'leaf', SERIES_TARGET);
  const result = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: SERIES_TARGET, worktreeName: 'leaf' });
  assert(result.outcome === 'finalized', `expected a finalized last-leaf chain, received ${result.outcome}`);
  assertStatuses(
    result,
    cleanedStatuses({
      'token-rollup': 'absent',
      'grounding-manifest-clear': 'absent',
      'verification-ledger-clear': 'absent'
    })
  );
  assert(!fs.existsSync(path.join(fixture.root, 'issues/open/series')), 'expected the last leaf to archive the series');
  assert(!fs.existsSync(path.join(fixture.root, 'issues/open/series.md')), 'expected the parent seed archived');
  const archive = archivedRun(fixture.root, 'series');
  assert(
    fs.existsSync(path.join(archive, 'seed.md')) &&
      fs.existsSync(path.join(archive, 'SERIES.md')) &&
      fs.existsSync(path.join(archive, '01-leaf/01p-leaf/implementation/plan.md')) &&
      fs.existsSync(path.join(archive, '02-sibling/02p-sibling/implementation/plan.md')),
    'expected the parent seed and complete series history in one closed run'
  );
  assert(
    fs.readFileSync(path.join(archive, 'archive.yaml'), 'utf8').includes('target_kind: series'),
    'expected a series archive receipt'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runDirectConsultArchiveSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  fs.unlinkSync(path.join(fixture.root, 'issues', 'open', 'sample.md'));
  writeFixtureFile(
    fixture.root,
    'issues/open/sample/state.yaml',
    `slug: sample\nphase: D-merge\ncreated: '2026-08-19T08:17:17+02:00'\n`
  );
  execGit(fixture.root, ['add', '-A']);
  execGit(fixture.root, ['commit', '-m', 'direct consult fixture'], fixture.env);
  addFixtureWorktree(fixture, 'sample', ISSUE_TARGET);
  const result = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
  assert(result.outcome === 'finalized', 'expected direct consult issue without a seed to archive');
  const archive = archivedRun(fixture.root, 'sample');
  assert(!fs.existsSync(path.join(archive, 'seed.md')), 'expected no invented seed for direct consult work');
  assert(
    fs.readFileSync(path.join(archive, 'archive.yaml'), 'utf8').includes('seed_archived: false'),
    'expected the receipt to record absent seed input'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runSlugReuseArchiveSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  writeFixtureFile(fixture.root, 'issues/closed/sample/20260801T000000000Z/archive.yaml', 'legacy run\n');
  execGit(fixture.root, ['add', '.']);
  execGit(fixture.root, ['commit', '-m', 'prior closed run'], fixture.env);
  addFixtureWorktree(fixture, 'sample', ISSUE_TARGET);
  const result = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
  assert(result.outcome === 'finalized', 'expected slug reuse to create another closed run');
  const runs = fs.readdirSync(path.join(fixture.root, 'issues', 'closed', 'sample'));
  assert(runs.length === 2, `expected two timestamped runs for a reused slug, received ${runs.join(', ')}`);
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runUnexpectedUntrackedRefusalSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  addFixtureWorktree(fixture, 'sample', ISSUE_TARGET);
  writeFixtureFile(fixture.root, 'issues/open/sample/operator-note.txt', 'untracked decision\n');
  try {
    runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
    throw new Error('Expected an unexpected untracked issue file to stop archival');
  } catch (error) {
    assert(error instanceof MergeFinalizeStageError, `expected a typed archive failure, received ${String(error)}`);
    assert(error.stage === 'control-root-cleanup', `expected control-root cleanup failure, received ${error.stage}`);
    assert(
      error.cause.message.includes('issues/open/sample/operator-note.txt'),
      `expected the exact untracked path, received ${error.cause.message}`
    );
  }
  assert(fs.existsSync(path.join(fixture.root, 'issues/open/sample')), 'expected the source issue preserved');
  assert(!fs.existsSync(path.join(fixture.root, 'issues/closed/sample')), 'expected no partial archive destination');
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

// Acceptance: an unreachable recorded branch is a stop, not a best-effort skip, and the stages after
// it are reported `not-run` rather than as completed cleanup.
function runUnreachableBranchStopSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  addFixtureWorktree(fixture, 'sample', ISSUE_TARGET);
  const worktree = path.join(fixture.root, 'issues', 'worktrees', 'sample');
  writeFixtureFile(worktree, 'branch-only.txt', 'branch only\n');
  execGit(worktree, ['add', 'branch-only.txt']);
  execGit(worktree, ['commit', '-m', 'branch only'], fixture.env);
  const result = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
  assert(result.outcome === 'stopped', `expected an unreachable branch to stop the chain, received ${result.outcome}`);
  assertStageOrder(result);
  assertStatuses(
    result,
    cleanedStatuses({
      'token-rollup': 'absent',
      'grounding-manifest-clear': 'absent',
      'verification-ledger-clear': 'absent',
      'branch-delete': 'blocked',
      'retire-artifact': 'not-run'
    })
  );
  assert(
    runExecFileSync('git', ['-C', fixture.root, 'branch', '--list', 'worktree-sample'], {
      encoding: 'utf8'
    }).trim() !== '',
    'expected the unreachable branch to survive the stop'
  );
  execGit(fixture.root, ['add', '-A']);
  execGit(fixture.root, ['commit', '-m', 'partial cleanup'], fixture.env);
  execGit(fixture.root, ['merge', '--no-edit', 'worktree-sample'], fixture.env);
  const rerun = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
  assert(rerun.outcome === 'finalized', `expected the partial cleanup receipt to resume, received ${rerun.outcome}`);
  assert(
    runExecFileSync('git', ['-C', fixture.root, 'branch', '--list', 'worktree-sample'], {
      encoding: 'utf8'
    }).trim() === '',
    'expected the resumed chain to delete the exact branch retained by the receipt'
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

// Acceptance: a failing stage names itself, carries its error detail, and claims nothing after it.
function runFailingStageSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  addFixtureWorktree(fixture, 'sample', ISSUE_TARGET);
  seedRunStores(fixture.root, ISSUE_TARGET);
  // A locked worktree makes `git worktree remove` fail with the entry still registered, which is the
  // narrowest real failure available to the second stage.
  execGit(fixture.root, ['worktree', 'lock', 'issues/worktrees/sample']);
  try {
    runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
    throw new Error('Expected the locked worktree to fail the prune stage');
  } catch (error) {
    assert(error instanceof MergeFinalizeStageError, `expected a typed stage error, received ${String(error)}`);
    assert(error.stage === 'prune-worktree', `expected the failure to name its stage, received ${error.stage}`);
    assert(error.result.outcome === 'stopped', 'expected a failed stage never to report a finalized chain');
    assertStageOrder(error.result);
    assertStatuses(
      error.result,
      cleanedStatuses({
        'prune-worktree': 'failed',
        'token-rollup': 'not-run',
        'grounding-manifest-clear': 'not-run',
        'verification-ledger-clear': 'not-run',
        'control-root-cleanup': 'not-run',
        'dependent-preflight': 'not-run',
        'branch-delete': 'not-run',
        'retire-artifact': 'not-run'
      })
    );
    assert(
      error.cause.message.includes('git worktree remove failed'),
      `expected the underlying error detail to survive, received ${error.cause.message}`
    );
  }
  assert(
    runStoresPresent(fixture.root, ISSUE_TARGET),
    'expected the stages after the failure to leave the run stores untouched'
  );
  assert(fs.existsSync(path.join(fixture.root, 'issues/open/sample')), 'expected the issue root preserved on failure');
  execGit(fixture.root, ['worktree', 'unlock', 'issues/worktrees/sample']);
  const rerun = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
  assert(rerun.outcome === 'finalized', `expected a failed-stage rerun to resume, received ${rerun.outcome}`);
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

// A mistyped worktree name must never let one target's finalize clear another's state.
function runForeignWorktreeRefusalSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  try {
    runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'leaf' });
    throw new Error('Expected a worktree name owned by another target to be refused');
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes('does not own the finalize target'),
      `expected the ownership refusal, received ${String(error)}`
    );
  }
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

// Seeds one parked dependent issue: I-ready state, a pair file so discovery sees it, and one
// environmental block whose failing_check decides whether the finalize chain's preflight clears it.
function seedParkedDependent(fixture: Fixture, slug: string, failingCheck: string): void {
  writeFixtureFile(fixture.root, `issues/open/${slug}.md`, `# ${slug} seed\n`);
  writeFixtureFile(
    fixture.root,
    `issues/open/${slug}/state.yaml`,
    `slug: ${slug}\nphase: I-ready\ncreated: '2026-08-19T08:17:17+02:00'\nseed_path: issues/open/${slug}.md\n`
  );
  writeFixtureFile(fixture.root, `issues/open/${slug}/pair.yaml`, 'slots: {}\n');
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    nextStep: 'implementation.execute'
  });
  openRunStatusBlock({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    // The finalize cases need a parked block to exist, not an open-time probe of its wall.
    routeEvidence: { kind: 'measured', probe: { duration_seconds: 1, cutoff_seconds: 600 } },
    params: JSON.stringify({
      source_step: 'implementation.execute',
      slot: 'b',
      blocking_clause: 'A standing wall outside this fixture issue.',
      evidence: 'fixture wall',
      route: { kind: 'environmental', wall: 'fixture wall', failing_check: failingCheck }
    })
  });
}

// Acceptance: a merge clears every parked dependent whose wall is gone and leaves the rest parked,
// without stopping the chain.
function runDependentPreflightSelfTest(): void {
  const fixture = createFixtureRepo('I-ready');
  addFixtureWorktree(fixture, 'sample', ISSUE_TARGET);
  seedParkedDependent(fixture, 'cleared-dep', 'git --version');
  seedParkedDependent(fixture, 'walled-dep', 'git rev-parse --verify --quiet no-such-ref-anywhere');
  const result = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
  assert(result.outcome === 'finalized', `expected a finalized chain, received ${result.outcome}`);
  assert(statusOf(result, 'dependent-preflight') === 'done', 'expected the dependent preflight stage to run');
  const detail = result.stages.find((stage) => stage.stage === 'dependent-preflight')?.detail ?? '';
  assert(
    detail.includes('cleared [issue:cleared-dep]') && detail.includes('still parked [issue:walled-dep]'),
    `expected the stage detail to name both outcomes, received ${detail}`
  );
  const cleared = fs.readFileSync(path.join(fixture.root, 'issues/open/cleared-dep/run-status.yaml'), 'utf8');
  assert(
    cleared.includes('next_step: implementation.execute') && cleared.includes('environmental-preflight-cleared'),
    'expected the cleared dependent resumed at its source step through the preflight resolution'
  );
  const walled = fs.readFileSync(path.join(fixture.root, 'issues/open/walled-dep/run-status.yaml'), 'utf8');
  assert(walled.includes('next_step: block.resolve'), 'expected the still-walled dependent to stay parked');
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

function runNativeDependentPreflightSelfTest(): void {
  const fixture: Fixture = createFixtureRepo('I-ready');
  addFixtureWorktree(fixture, 'sample', ISSUE_TARGET);
  fs.appendFileSync(path.join(fixture.root, 'issues/config.yaml'), '\nreconciler: {tick_interval_seconds: 45, step_timeout_minutes: 240, median_machine_time_hours: 1, examine_machine_time_hours: 2, median_cost_usd: 1, queue_start_hours: 1, herdr_version: "test", questions_path: "issues/QUESTIONS.md"}\n');
  writeFixtureFile(fixture.root, 'issues/open/native/state.yaml', 'slug: native\nrepo: akrogon\nphase: repair\nready: 2026-09-06T12:00:00Z\n');
  const result: MergeFinalizeResult = runMergeFinalize({ repoRoot: fixture.root, leafRoot: fixture.root, target: ISSUE_TARGET, worktreeName: 'sample' });
  assert(result.outcome === 'finalized', 'native sibling state must not block merge finalization through the legacy reader');
  assert(statusOf(result, 'dependent-preflight') === 'absent', 'native procedural recovery stays with the reconciler');
  assert(fs.existsSync(path.join(fixture.root, 'issues/open/native/state.yaml')), 'native sibling remains untouched');
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

export function runMergeFinalizeSelfTest(): void {
  runNativeDependentPreflightSelfTest();
  runIssueCleanChainSelfTest();
  runSeriesLeafRerunSelfTest();
  runSeriesLastLeafSelfTest();
  runDirectConsultArchiveSelfTest();
  runSlugReuseArchiveSelfTest();
  runUnexpectedUntrackedRefusalSelfTest();
  runUnreachableBranchStopSelfTest();
  runFailingStageSelfTest();
  runForeignWorktreeRefusalSelfTest();
  runDependentPreflightSelfTest();
}
