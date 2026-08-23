#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  containedTerminalProofs,
  failureShellOptions,
  recordedCandidates,
  ReapObservationError,
  runReapWithGitEffects,
  unrecordedHerdr,
  type HerdrIdentitySnapshot,
  type ReapExecutionEffects,
  type ReapGitEffects,
  type ReapRuntimeEffects
} from '../reap';
import {
  ARTIFACT_REGISTRY_PROTOCOL,
  agentLocationIdentity,
  artifactRegistryPath,
  artifactTargetKey,
  readArtifactRegistry,
  readConfig,
  recordArtifact,
  retireArtifact,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type ArtifactTarget
} from '../lifecycle';
import { removeManagedWorktree } from '../prune-worktree';
import { runShellAdapter } from './reap-effects';
import type { ReapCandidate, ShellReport } from './reap-model';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function unreachableRuntimeEffects(): ReapRuntimeEffects {
  const fail = (): never => {
    throw new Error('expected proof failure before runtime effects');
  };
  return {
    readHerdr: fail,
    execution: { removeWorktree: fail, closeTab: fail, readHerdr: fail, retire: fail, clearRunStore: fail }
  };
}

export function assertEffectCounts(
  counts: { closes: number; retirements: number },
  expected: { closes: number; retirements: number },
  message: string
): void {
  assert(counts.closes === expected.closes && counts.retirements === expected.retirements, message);
}

function registryDocument(
  target: ArtifactTarget,
  artifacts: ArtifactRecord[],
  terminalProof?: ArtifactRegistryDocument['terminalProof']
): ArtifactRegistryDocument {
  return {
    protocol: ARTIFACT_REGISTRY_PROTOCOL,
    target,
    targetKey: artifactTargetKey(target),
    artifacts,
    ...(terminalProof === undefined ? {} : { terminalProof })
  };
}

function readableHerdr(tabId: string): HerdrIdentitySnapshot {
  return {
    readable: true,
    tabs: new Map([[tabId, { workspaceId: 'workspace', label: 'fixture' }]]),
    panes: new Map([['pane', { workspaceId: 'workspace', tabId }]]),
    agents: new Map(),
    workingTabIds: new Set(),
    inconclusiveTabIds: new Set()
  };
}

function runTerminalReceiptClassifierSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-terminal-classifier-'));
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const targetKey = artifactTargetKey(target);
  const tab: ArtifactRecord = { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' };
  const document = registryDocument(target, [tab], {
    kind: 'merged-commit',
    commit: '0123456789abcdef0123456789abcdef01234567'
  });
  const request = {
    controlRoot: root,
    workspaceId: 'workspace',
    config: readConfig(process.cwd()),
    documents: [document],
    worktrees: new Set<string>(),
    herdr: readableHerdr('tab'),
    mergedBranches: new Set<string>(),
    mergedSeriesLeaves: new Set<string>()
  };
  try {
    assert(
      recordedCandidates({ ...request, containedTerminalProofs: new Set([targetKey]) })[0]?.classification ===
        'RECORDED-AND-PROVEN',
      'expected contained terminal receipt to replace retired worktree proof'
    );
    assert(
      recordedCandidates({ ...request, containedTerminalProofs: new Set() })[0]?.classification === 'RECORDED-UNPROVEN',
      'expected non-contained terminal receipt to remain unproven'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function initializeGitFixture(root: string): string {
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  runExecFileSync('git', ['config', 'user.name', 'Fixture'], { cwd: root });
  runExecFileSync('git', ['config', 'user.email', 'fixture@example.com'], { cwd: root });
  fs.writeFileSync(path.join(root, 'proof.txt'), 'proof\n');
  runExecFileSync('git', ['add', '.'], { cwd: root });
  runExecFileSync('git', ['commit', '-m', 'proof'], { cwd: root, stdio: 'ignore' });
  return runExecFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
}

function runTerminalReceiptContainmentSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-terminal-containment-'));
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  try {
    const head = initializeGitFixture(root);
    const tab: ArtifactRecord = { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' };
    assert(
      containedTerminalProofs(root, [registryDocument(target, [tab], { kind: 'merged-commit', commit: head })]).has(
        artifactTargetKey(target)
      ),
      'expected fresh receipt containment proof'
    );
    const tree = runExecFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd: root, encoding: 'utf8' }).trim();
    const unrelated = runExecFileSync('git', ['commit-tree', tree, '-m', 'unrelated'], {
      cwd: root,
      encoding: 'utf8'
    }).trim();
    assert(
      containedTerminalProofs(root, [registryDocument(target, [tab], { kind: 'merged-commit', commit: unrelated })])
        .size === 0,
      'expected non-contained receipt refusal'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export function createFinalizeReapFixture(): { root: string; target: ArtifactTarget; live: HerdrIdentitySnapshot } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-finalize-cycle-'));
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const issueRoot = path.join(root, 'issues', 'open', 'sample');
  fs.mkdirSync(issueRoot, { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), 'issues', 'config.yaml'), path.join(root, 'issues', 'config.yaml'));
  fs.writeFileSync(
    path.join(issueRoot, 'state.yaml'),
    "slug: sample\nphase: C-ready\ncreated: '2026-08-04T00:00:00Z'\n"
  );
  initializeGitFixture(root);
  runExecFileSync('git', ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD'], {
    cwd: root,
    stdio: 'ignore'
  });
  const records: ArtifactRecord[] = [
    {
      kind: 'worktree',
      path: path.resolve(root, 'issues', 'worktrees', 'sample').replace(/\\/g, '/'),
      branch: 'worktree-sample'
    },
    { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' },
    { kind: 'pane', workspaceId: 'workspace', tabId: 'tab', paneId: 'pane' },
    { kind: 'agent', workspaceId: 'workspace', tabId: 'tab', paneId: 'pane', agentId: 'fixture-agent' }
  ];
  for (const artifact of records) recordArtifact({ execRoot: root, target, artifact });
  return {
    root,
    target,
    live: {
      ...readableHerdr('tab'),
      agents: new Map([
        [
          agentLocationIdentity('workspace', 'tab', 'pane'),
          {
            workspaceId: 'workspace',
            tabId: 'tab',
            paneId: 'pane',
            runtimeKind: 'pi',
            status: 'idle'
          }
        ]
      ])
    }
  };
}

export interface FinalizeReapCounts {
  closes: number;
  retirements: number;
  worktreeReads: number;
  branchReads: number;
}

function finalizeGitEffects(counts: FinalizeReapCounts): ReapGitEffects {
  return {
    readWorktrees: () => {
      counts.worktreeReads += 1;
      return [];
    },
    readMergedBranches: () => {
      counts.branchReads += 1;
      return new Set();
    }
  };
}

export function finalizeRuntimeEffects(
  root: string,
  live: HerdrIdentitySnapshot,
  counts: FinalizeReapCounts
): ReapRuntimeEffects {
  const execution: ReapExecutionEffects = {
    removeWorktree: () => {
      throw new Error('post-FINALIZE reap must not remove a convention-derived worktree');
    },
    closeTab: () => {
      counts.closes += 1;
    },
    readHerdr: () => readableHerdr('absent'),
    retire: (candidate) => {
      counts.retirements += 1;
      retireArtifact({ execRoot: root, target: candidate.target, artifact: candidate.artifact });
    },
    clearRunStore: () => {
      throw new Error('post-FINALIZE reap fixture has no recovery packet residue');
    }
  };
  return { readHerdr: () => live, execution };
}

function runFinalizeReapDeletionPathSelfTest(): void {
  const fixture = createFinalizeReapFixture();
  try {
    removeManagedWorktree(fixture.root, 'sample');
    fs.rmSync(path.join(fixture.root, 'issues', 'open', 'sample'), { recursive: true });
    runExecFileSync('git', ['branch', '-d', 'worktree-sample'], { cwd: fixture.root, stdio: 'ignore' });
    const document = readArtifactRegistry(fixture.root, fixture.target);
    assert(
      document?.terminalProof?.kind === 'merged-commit' &&
        document.artifacts.every((artifact) => artifact.kind !== 'worktree'),
      'expected FINALIZE ordering to retain only Herdr artifacts plus the bounded receipt'
    );
    const counts: FinalizeReapCounts = { closes: 0, retirements: 0, worktreeReads: 0, branchReads: 0 };
    const git = finalizeGitEffects(counts);
    const runtime = finalizeRuntimeEffects(fixture.root, fixture.live, counts);
    const report = runReapWithGitEffects({
      controlRoot: fixture.root,
      workspaceId: 'workspace',
      execute: false,
      git,
      runtime
    });
    assert(
      report.candidates.every((candidate) => candidate.classification === 'RECORDED-AND-PROVEN'),
      'expected the later cycle to use the contained receipt without a worktree or branch fallback'
    );
    assertEffectCounts(
      counts,
      { closes: 0, retirements: 0 },
      'expected the later default cycle to report without merge-time or external cleanup'
    );
    assert(
      readArtifactRegistry(fixture.root, fixture.target) !== undefined,
      'expected the default cycle to preserve the receipt document'
    );
    runReapWithGitEffects({ controlRoot: fixture.root, workspaceId: 'workspace', execute: true, git, runtime });
    assertEffectCounts(
      counts,
      { closes: 1, retirements: 3 },
      'expected one explicit close and all three Herdr retirements'
    );
    assert(
      readArtifactRegistry(fixture.root, fixture.target) === undefined,
      'expected final Herdr retirement to delete the empty document and receipt'
    );
    assert(
      counts.worktreeReads === 2 && counts.branchReads === 2,
      'expected both later cycles to run the complete Git observation entry flow'
    );
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

function pairYaml(tabId: string): string {
  return [
    'a:',
    '  runtime: claude',
    '  model: model-a',
    '  role: strategist',
    `  tab_id: ${tabId}`,
    '  workspace_id: workspace',
    '  pane_id: pane',
    '  session_id: session-a',
    ''
  ].join('\n');
}

function createPairBoundaryFixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-pair-boundary-'));
  fs.mkdirSync(path.join(root, 'issues', 'open', 'bad'), { recursive: true });
  fs.mkdirSync(path.join(root, 'issues', 'open', 'good'), { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), 'issues', 'config.yaml'), path.join(root, 'issues', 'config.yaml'));
  for (const slug of ['bad', 'good']) {
    fs.writeFileSync(
      path.join(root, 'issues', 'open', slug, 'state.yaml'),
      `slug: ${slug}\nphase: C-fix\ncreated: '2026-08-04T00:00:00Z'\n`
    );
    fs.writeFileSync(path.join(root, 'issues', 'open', slug, 'pair.yaml'), pairYaml(`${slug}-tab`));
  }
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  return root;
}

function runPairEvidenceBoundarySelfTest(): void {
  for (const mode of ['malformed', 'unreadable'] as const) {
    const root = createPairBoundaryFixture();
    try {
      const pairPath = path.join(root, 'issues', 'open', 'bad', 'pair.yaml');
      if (mode === 'malformed') fs.writeFileSync(pairPath, 'a: [malformed\n', 'utf8');
      else {
        fs.unlinkSync(pairPath);
        fs.mkdirSync(pairPath);
      }
      const candidates = unrecordedHerdr(root, [], readableHerdr('good-tab'));
      const failed = candidates.find((candidate) => candidate.artifact.kind === 'pair-evidence');
      assert(
        failed?.classification === 'UNKNOWN-UNREADABLE' && failed.reason.includes('issues/open/bad/pair.yaml'),
        `expected ${mode} pair evidence to remain target-scoped and conservative`
      );
      assert(
        candidates.some((candidate) => candidate.target?.target === 'issue' && candidate.target.slug === 'good'),
        `expected ${mode} pair evidence not to suppress unrelated candidates`
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }
}

function shellReport(): ShellReport {
  return {
    repoRoot: 'repo',
    worktreeRoot: 'repo/issues/worktrees',
    liveWorktrees: [],
    candidates: [],
    killed: [],
    killErrors: []
  };
}

function runFailureShellModeSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-failure-shell-'));
  const script = path.join(root, 'reap-shells.ps1');
  const candidate: ReapCandidate = {
    classification: 'UNKNOWN-UNREADABLE',
    target: { target: 'issue', slug: 'sample' },
    artifact: { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' },
    reason: 'fixture'
  };
  fs.writeFileSync(script, '# fixture\n');
  try {
    const options = failureShellOptions([candidate]);
    let args: string[] = [];
    runShellAdapter(root, script, options, (command, invocationArgs) => {
      args = invocationArgs;
      return {
        command,
        args: invocationArgs,
        status: 0,
        signal: null,
        stdout: JSON.stringify(shellReport()),
        stderr: ''
      };
    });
    assert(!options.execute && !args.includes('-Kill'), 'expected failure-report shell invocation to omit -Kill');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function createSeriesProofBoundaryFixture(state: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-series-proof-boundary-'));
  const seriesRoot = path.join(root, 'issues', 'open', 'suite');
  const statePath = path.join(seriesRoot, 'state.yaml');
  fs.mkdirSync(path.join(seriesRoot, '01-work', '01p-leaf'), { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), 'issues', 'config.yaml'), path.join(root, 'issues', 'config.yaml'));
  fs.writeFileSync(
    statePath,
    "series: suite\ncreated: '2026-08-04T00:00:00Z'\nleaves:\n  leaf: { phase: D-merge, created: '2026-08-04T00:00:00Z' }\n"
  );
  fs.writeFileSync(
    path.join(seriesRoot, 'SERIES.md'),
    '| Order | Wave | Leaf | Artifact |\n| --- | --- | --- | --- |\n| 1 | 1 | leaf | `01-work/01p-leaf` |\n'
  );
  initializeGitFixture(root);
  const target: ArtifactTarget = { target: 'series', series: 'suite', leaf: 'leaf' };
  recordArtifact({
    execRoot: root,
    target,
    artifact: { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' }
  });
  recordArtifact({ execRoot: root, target, artifact: { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' } });
  fs.writeFileSync(statePath, state);
  return root;
}

function assertSeriesProofBoundary(state: string, expected: string): void {
  const root = createSeriesProofBoundaryFixture(state);
  const target: ArtifactTarget = { target: 'series', series: 'suite', leaf: 'leaf' };
  try {
    runReapWithGitEffects({
      controlRoot: root,
      workspaceId: 'workspace',
      execute: true,
      git: { readWorktrees: () => [], readMergedBranches: () => new Set(['observed-branch']) },
      runtime: unreachableRuntimeEffects()
    });
    throw new Error('expected series proof boundary failure');
  } catch (error) {
    if (!(error instanceof ReapObservationError)) throw error;
    assert(error.message.includes(expected), `expected series proof failure context containing ${expected}`);
    assert(
      error.report.candidates.some((candidate) => candidate.artifact.kind === 'tab') &&
        fs.existsSync(artifactRegistryPath(root, target)),
      'expected series proof failure to report registry candidates without destructive effects'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runSeriesProofBoundarySelfTests(): void {
  assertSeriesProofBoundary(
    "series: suite\ncreated: '2026-08-04T00:00:00Z'\nleaves:\n  leaf:\n    phase: D-merge\n    created: '2026-08-04T00:00:00Z'\n    merge_candidate:\n      status: recorded\n      commit: '0000000000000000000000000000000000000000'\n",
    'Series merge proof failed'
  );
  assertSeriesProofBoundary('series: suite\nleaves: []\n', 'state.yaml');
}

export function runReapTerminalProofSelfTests(): void {
  runTerminalReceiptClassifierSelfTest();
  runTerminalReceiptContainmentSelfTest();
  runFinalizeReapDeletionPathSelfTest();
  runPairEvidenceBoundarySelfTest();
  runFailureShellModeSelfTest();
  runSeriesProofBoundarySelfTests();
}
