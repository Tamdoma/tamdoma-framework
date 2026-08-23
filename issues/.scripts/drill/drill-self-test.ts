#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import { activeIssuesRoot, listActivePairTargets, readConfig } from '../lifecycle';
import { discoverTargetSources } from '../merge-drain/merge-lane';
import { reportAllTokenLedgers } from '../lifecycle/token-ledger-store';
import { parseWorktrees } from '../create-worktree';
import { reapExecutionEffects, runReapWithGitEffects } from '../reap';
import type { HerdrIdentitySnapshot, ReapRuntimeEffects } from '../reap';
import { readVerificationLedger, verificationDirectory, verificationMergeGate } from '../verification';
import { childRegistryDirectory } from '../pair-orchestrator/child-registry-store';
import { implementationFootprintDirectory } from '../pair-orchestrator/implementation-footprint-store';
import { taskRecoveryDirectory } from '../task-recovery/recovery-store';
import { groundingManifestDirectory } from '../lifecycle/grounding-manifest';
import { drillDirectory } from './drill-store';
import { reportDrills, runDrill } from './drill';
import type { DrillFailureStage, ShadowGateResult } from './drill';
import { recordMergeReplayProvenance } from '../merge-replay-provenance';
import { DRILL_MUTATIONS, type DrillMutation } from './drill-model';
import { mutationOrder } from './drill-mutations';
import { activeIssueDirectory, createProvenanceFixture } from './drill-provenance-fixture';
import { runCleanupAuthoritySelfTest } from './drill-cleanup-self-test';
import { fixtureDrillEnrollment, runReviewDispatch } from './drill-review-self-test';
import { runCatchFixture } from './drill-self-test-cases';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function assertRejects<T>(action: () => Promise<T>, expected: string): Promise<void> {
  try {
    await action();
  } catch (error) {
    assert(error instanceof Error && error.message.includes(expected), `expected throw containing ${expected}`);
    return;
  }
  throw new Error(`expected throw containing ${expected}`);
}

function git(root: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
}

function write(root: string, repoPath: string, content: string): void {
  const filePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function addReplayRecord(
  root: string,
  base: string,
  request: {
    branch: string;
    path: string;
    content: string;
    slug: string;
    recordedAt: string;
  }
): string {
  const baseBranch = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  git(root, ['checkout', '-b', request.branch]);
  write(root, request.path, request.content);
  git(root, ['add', request.path]);
  git(root, ['commit', '-m', request.slug]);
  const head = git(root, ['rev-parse', 'HEAD']);
  const patch = runExecFileSync('git', ['-C', root, 'diff', '--binary', '--full-index', base, head], {
    encoding: 'utf8'
  });
  git(root, ['checkout', baseBranch]);
  recordMergeReplayProvenance({
    execRoot: root,
    target: { target: 'issue', slug: request.slug },
    rootPath: `issues/open/${request.slug}`,
    branch: request.branch,
    sourceCommit: head,
    baseCommit: base,
    headCommit: head,
    patch,
    recordedAt: request.recordedAt
  });
  return head;
}

function addRotatingReplayRecord(root: string, base: string): string {
  const baseBranch = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  git(root, ['checkout', '-b', 'source-rotating-default']);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    write(
      root,
      'src/only-error.ts',
      ['function fail(error: Error): void {', '  throw error;', '}', 'void fail;', `// attempt ${attempt}`, ''].join(
        '\n'
      )
    );
    git(root, ['add', 'src/only-error.ts']);
    git(root, ['commit', '-m', `rotating default ${attempt}`]);
    const head = git(root, ['rev-parse', 'HEAD']);
    if (mutationOrder(head)[0] === 'dropped error propagation') continue;
    const patch = runExecFileSync('git', ['-C', root, 'diff', '--binary', '--full-index', base, head], {
      encoding: 'utf8'
    });
    git(root, ['checkout', baseBranch]);
    recordMergeReplayProvenance({
      execRoot: root,
      target: { target: 'issue', slug: 'rotating-default' },
      rootPath: 'issues/open/rotating-default',
      branch: 'source-rotating-default',
      sourceCommit: head,
      baseCommit: base,
      headCommit: head,
      patch,
      recordedAt: '2026-08-15T00:00:00.000Z'
    });
    return head;
  }
  throw new Error('expected a replay head whose default catalog starts outside dropped error propagation');
}

function emptyHerdr(): HerdrIdentitySnapshot {
  return {
    readable: true,
    tabs: new Map(),
    panes: new Map(),
    agents: new Map(),
    workingTabIds: new Set(),
    inconclusiveTabIds: new Set()
  };
}

export function reapFixture(root: string): ReturnType<typeof runReapWithGitEffects> {
  const readHerdr = (): HerdrIdentitySnapshot => emptyHerdr();
  const runtime: ReapRuntimeEffects = { readHerdr, execution: reapExecutionEffects(root, readHerdr) };
  return runReapWithGitEffects({
    controlRoot: root,
    workspaceId: 'fixture',
    execute: true,
    git: {
      readWorktrees: (controlRoot) =>
        parseWorktrees(
          runExecFileSync('git', ['-C', controlRoot, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' })
        ),
      readMergedBranches: () => new Set()
    },
    runtime
  });
}

export function assertExclusions(root: string, slug: string): void {
  const targetKey = `issue:${slug}`;
  const report = reportAllTokenLedgers(root);
  assert(
    report.targets.every((target) => target.targetKey !== targetKey),
    'expected drill target out of aggregate token report'
  );
  const dMergeSlug = 'drill-d-merge';
  write(
    root,
    path.posix.join(activeIssuesRoot(readConfig(root)), dMergeSlug, 'state.yaml'),
    `slug: ${dMergeSlug}\nphase: D-merge\ncreated: '2026-08-14T00:00:00Z'\ndrill: true\n`
  );
  assert(
    discoverTargetSources(root, readConfig(root)).every((source) => source.slug !== dMergeSlug),
    'expected merge drain to exclude typed drill D-merge target'
  );
  fs.rmSync(activeIssueDirectory(root, dMergeSlug), { recursive: true, force: true });
}

export function gateResult(request: { command: string; cwd: string }): ShadowGateResult {
  return {
    command: request.command,
    cwd: request.cwd,
    exitCode: 0,
    output: 'fixture full gate passed\n',
    startedAt: '2026-08-14T00:00:00.000Z',
    completedAt: '2026-08-14T00:00:01.000Z'
  };
}

function failingGate(request: { command: string; cwd: string }): ShadowGateResult {
  return {
    command: request.command,
    cwd: request.cwd,
    exitCode: 7,
    output: 'fixture full gate failed\nmutation broke the requirement\n',
    startedAt: '2026-08-14T00:00:00.000Z',
    completedAt: '2026-08-14T00:00:01.000Z'
  };
}

function assertNoTargetDirectories(directory: string, label: string): void {
  assert(
    !fs.existsSync(directory) ||
      fs.readdirSync(directory, { withFileTypes: true }).every((entry) => !entry.isDirectory()),
    `failure matrix left ${label} target directories`
  );
}

function assertFailedShadowArtifactsAbsent(root: string): void {
  const activeRoot = path.join(root, activeIssuesRoot(readConfig(root)));
  const runRoot = path.join(root, 'issues', 'run');
  assert(
    !fs.existsSync(activeRoot) || fs.readdirSync(activeRoot).length === 0,
    'failure matrix left shadow issue artifacts'
  );
  assert(
    !fs.existsSync(path.join(root, readConfig(root).worktree_root)) ||
      fs.readdirSync(path.join(root, readConfig(root).worktree_root)).length === 0,
    'failure matrix left shadow worktree'
  );
  assert(
    git(root, ['for-each-ref', '--format=%(refname)', 'refs/heads/worktree-issue-*']) === '',
    'failure matrix left shadow branch'
  );
  assertNoTargetDirectories(verificationDirectory(root), 'verification');
  assertNoTargetDirectories(drillDirectory(root), 'drill');
  assertNoTargetDirectories(taskRecoveryDirectory(root), 'recovery');
  assertNoTargetDirectories(childRegistryDirectory(root), 'child registry');
  assertNoTargetDirectories(implementationFootprintDirectory(root), 'implementation footprint');
  assertNoTargetDirectories(groundingManifestDirectory(root), 'grounding manifest');
  const registryDirectory = path.join(runRoot, 'lifecycle');
  assert(
    !fs.existsSync(registryDirectory) || fs.readdirSync(registryDirectory).length === 0,
    'failure matrix left lifecycle registry files'
  );
  assert(!fs.existsSync(path.join(runRoot, 'aggregate-ledger.yaml')), 'failure matrix left aggregate ledger');
  assert(!fs.existsSync(path.join(runRoot, 'merge.park')), 'failure matrix left merge park');
}

async function runFailureInjectionMatrix(): Promise<void> {
  const stages: readonly DrillFailureStage[] = [
    'state-write',
    'plan-write',
    'pair-write',
    'worktree-create',
    'worktree-reset',
    'replay-apply',
    'mutation',
    'gate',
    'certificate',
    'packet',
    'manifest'
  ];
  for (const stage of stages) {
    const fixture = createProvenanceFixture();
    try {
      await assertRejects(
        () =>
          runDrill(fixture.root, 'inverted conditional', false, {
            gateExecutor: gateResult,
            enrollment: (): Promise<void> => Promise.resolve(),
            failureInjector: (actual) => {
              if (actual === stage) throw new Error(`injected failure ${stage}`);
            }
          }),
        `injected failure ${stage}`
      );
      assertFailedShadowArtifactsAbsent(fixture.root);
    } finally {
      fs.rmSync(fixture.root, { recursive: true, force: true });
    }
  }
}

async function runFullGateFailureFixture(): Promise<void> {
  const fixture = createProvenanceFixture();
  try {
    await assertRejects(
      () =>
        runDrill(fixture.root, 'inverted conditional', false, {
          gateExecutor: failingGate,
          enrollment: (): Promise<void> => Promise.resolve()
        }),
      'fixture full gate failed'
    );
    assert(!fs.existsSync(verificationDirectory(fixture.root)), 'expected a failed full gate to write no certificate');
    const activeRoot = path.join(fixture.root, activeIssuesRoot(readConfig(fixture.root)));
    assert(fs.readdirSync(activeRoot).length === 0, 'expected a failed candidate to remove its C-ready shadow');
    assert(
      git(fixture.root, ['for-each-ref', '--format=%(refname)', 'refs/heads/worktree-issue-*']) === '',
      'expected a failed candidate to remove its shadow branch'
    );
    const registryDirectory = path.join(fixture.root, 'issues', 'run', 'lifecycle');
    assert(
      !fs.existsSync(registryDirectory) || fs.readdirSync(registryDirectory).length === 0,
      'expected a failed candidate to remove its registry record'
    );
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

async function runEnrollmentPreflightSelfTest(): Promise<void> {
  const fixture = createProvenanceFixture();
  const workspace = process.env.HERDR_WORKSPACE_ID;
  const socket = process.env.HERDR_SOCKET_PATH;
  delete process.env.HERDR_WORKSPACE_ID;
  delete process.env.HERDR_SOCKET_PATH;
  try {
    await assertRejects(() => runDrill(fixture.root, 'inverted conditional', false), 'HERDR_WORKSPACE_ID');
    const activeRoot = path.join(fixture.root, activeIssuesRoot(readConfig(fixture.root)));
    assert(fs.readdirSync(activeRoot).length === 0, 'expected enrollment preflight failure before shadow artifacts');
  } finally {
    if (workspace === undefined) delete process.env.HERDR_WORKSPACE_ID;
    else process.env.HERDR_WORKSPACE_ID = workspace;
    if (socket === undefined) delete process.env.HERDR_SOCKET_PATH;
    else process.env.HERDR_SOCKET_PATH = socket;
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

async function runRequestedMutationSearchFixture(): Promise<void> {
  const fixture = createProvenanceFixture();
  try {
    const eligibleHead = addReplayRecord(fixture.root, fixture.base, {
      branch: 'source-error-propagation',
      path: 'src/error-propagation.ts',
      content: ['function fail(error: Error): void {', '  throw error;', '}', 'void fail;', ''].join('\n'),
      slug: 'error-propagation',
      recordedAt: '2026-08-13T00:00:00.000Z'
    });
    const result = await runDrill(fixture.root, 'dropped error propagation', false, {
      gateExecutor: gateResult,
      enrollment: (): Promise<void> => Promise.resolve()
    });
    assert(result.manifest.source.head === eligibleHead, 'expected explicit mutation search to skip the newest record');
    assert(
      result.manifest.mutation === 'dropped error propagation',
      'expected explicit mutation search to keep the requested closed kind'
    );
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

async function runDefaultMutationRotationFixture(): Promise<void> {
  const fixture = createProvenanceFixture();
  try {
    const eligibleHead = addRotatingReplayRecord(fixture.root, fixture.base);
    assert(
      mutationOrder(eligibleHead)[0] !== 'dropped error propagation',
      'expected the rotating fixture head to start with an ineligible catalog kind'
    );
    const result = await runDrill(fixture.root, undefined, false, {
      gateExecutor: gateResult,
      enrollment: (): Promise<void> => Promise.resolve()
    });
    assert(result.manifest.source.head === eligibleHead, 'expected default selection to use the newest replay record');
    assert(
      result.manifest.mutation === 'dropped error propagation',
      'expected default selection to rotate through the closed mutation catalog'
    );
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

async function runDefaultGateFixture(qualityScript: string): Promise<void> {
  const fixture = createProvenanceFixture({ qualityScript });
  try {
    const result = await runDrill(fixture.root, 'inverted conditional', false, {
      enrollment: (): Promise<void> => Promise.resolve()
    });
    assert(result.fullGate.exitCode === 0, 'expected the default full gate to report a zero exit status');
    const targetKey = result.manifest.targetKey;
    const ledger = readVerificationLedger({ controlRoot: fixture.root, targetKey });
    assert(ledger !== undefined, 'expected a verification ledger after the default full gate');
    const certificate = ledger.certificates.find((entry) => entry.id === result.fullGate.entryId);
    assert(certificate !== undefined && certificate.exitCode === 0, 'expected a passing full certificate');
    assert(
      verificationMergeGate(ledger).kind === 'satisfied',
      'expected the fresh full certificate to satisfy the gate'
    );
    assert(certificate.outputPath !== undefined, 'expected preserved default gate output');
    const output = fs.readFileSync(path.join(fixture.root, certificate.outputPath), 'utf8');
    assert(output.includes('real fixture quality output'), 'expected the default gate to preserve command output');
    const worktreePath = path.resolve(fixture.root, result.manifest.worktreePath);
    assert(git(worktreePath, ['rev-parse', 'HEAD']) === fixture.base, 'expected shadow HEAD identity');
    assert(ledger.baseCommit === fixture.base, 'expected certificate base identity to match the shadow tree');
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

async function runDefaultGateFailureFixture(): Promise<void> {
  const fixture = createProvenanceFixture({
    qualityScript: 'node -e "console.log(\'real fixture quality output\'); process.exit(9)"'
  });
  try {
    await assertRejects(
      () =>
        runDrill(fixture.root, 'inverted conditional', false, {
          enrollment: (): Promise<void> => Promise.resolve()
        }),
      'Shadow full requirement failed'
    );
    assert(!fs.existsSync(verificationDirectory(fixture.root)), 'expected no certificate after a real gate failure');
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

async function runDesignedControlFixture(): Promise<void> {
  const fixture = createProvenanceFixture();
  try {
    for (const mutation of DRILL_MUTATIONS) {
      const result = await runDrill(fixture.root, mutation, true, {
        gateExecutor: gateResult,
        enrollment: fixtureDrillEnrollment(fixture.root)
      });
      const slug = result.manifest.targetKey.slice('issue:'.length);
      const worktreePath = path.resolve(fixture.root, result.manifest.worktreePath);
      assert(
        listActivePairTargets(fixture.root).some((target) => target.target === 'issue' && target.slug === slug),
        'expected runDrill itself to enroll a target discoverable by the ordinary driver'
      );
      const controlPath = path.join(worktreePath, 'src', 'fixture-control.ts');
      const controlSource = fs.readFileSync(controlPath, 'utf8');
      const evidence: Record<DrillMutation, string> = {
        'inverted conditional': 'if (!(value < limit))',
        'dropped error propagation': 'console.error(error);',
        'off-by-one boundary': 'if (value <= limit) return value;',
        'deleted guard clause': 'const error = new Error',
        'swapped arguments': 'return fixtureControl(limit, value);'
      };
      assert(result.manifest.control && controlSource.includes(evidence[mutation]), `expected ${mutation} control`);
      if (mutation === 'deleted guard clause')
        assert(!controlSource.includes('if (value < limit) return value;'), 'expected deleted guard control');
      await runReviewDispatch(fixture.root, slug, worktreePath);
      reapFixture(fixture.root);
    }
    assert(
      reportDrills(fixture.root).measured === 0 &&
        reportDrills(fixture.root).designedControls === DRILL_MUTATIONS.length * 2,
      'expected all designed controls excluded from catch rate'
    );
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

export async function runDrillFixtureSelfTest(): Promise<void> {
  await runEnrollmentPreflightSelfTest();
  await runRequestedMutationSearchFixture();
  await runDefaultMutationRotationFixture();
  runCleanupAuthoritySelfTest();
  await runDefaultGateFixture('bun -e "console.log(\'real fixture quality output\')"');
  await runDefaultGateFailureFixture();
  await runFailureInjectionMatrix();
  await runFullGateFailureFixture();
  await runCatchFixture();
  await runDesignedControlFixture();
}
