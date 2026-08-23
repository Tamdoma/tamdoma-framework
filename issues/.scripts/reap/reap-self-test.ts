#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  classifyReapCandidate,
  planReapActions,
  protectedShellWorktrees,
  provenAbsentHerdrCandidates
} from './reap-classifier';
import type { ReapCandidate } from './reap-model';
import { indexHerdrSnapshot } from './reap-evidence';
import {
  executeCandidates,
  parseReapCliOptions,
  recordedCandidates,
  runReapWithGitEffects,
  type ReapExecutionEffects,
  type ReapGitEffects
} from '../reap';
import {
  ARTIFACT_REGISTRY_PROTOCOL,
  artifactIdentity,
  artifactTargetKey,
  readConfig,
  recordArtifact,
  type ArtifactRegistryDocument,
  type ArtifactTarget
} from '../lifecycle';
import { buildReapReport, ReapObservationError, renderReapReport } from './reap-report';
import { HerdrReadError, parseReapHerdrSnapshot, readHerdrSnapshot, type ReapBoundaryError } from './reap-effects';
import {
  assert,
  candidate,
  executionCandidates,
  failedCommand,
  herdrSnapshot,
  initialGitFailure,
  reapRuntime,
  twoWorkspaceRawSnapshot
} from './reap-self-test-fixtures';
import { runSeedWindowRetentionSelfTest } from './reap-seed-window-self-test';
import { runReapBoundarySelfTests } from './reap-boundary-self-test';
import { runReapRunStoreSelfTests } from './reap-run-stores-self-test';
import { runReapRepairSelfTests } from './reap-repair-self-test';
import { runReapTerminalProofSelfTests } from './reap-terminal-proof-self-test';
import { runTargetScopedReapSelfTests } from './reap-target-self-test';

function runClassifierSelfTests(): void {
  assert(
    classifyReapCandidate({ recorded: true, readable: true, live: true, terminal: true }) === 'RECORDED-AND-PROVEN',
    'expected proven'
  );
  assert(
    classifyReapCandidate({ recorded: true, readable: true, live: true, terminal: false }) === 'RECORDED-UNPROVEN',
    'expected unproven'
  );
  assert(
    classifyReapCandidate({ recorded: false, readable: true, live: true, terminal: false }) === 'LIVE-UNRECORDED',
    'expected live unrecorded'
  );
  assert(
    classifyReapCandidate({ recorded: true, readable: true, live: false, terminal: true }) === 'RETIRED-RECONCILED',
    'expected reconciled'
  );
  assert(
    classifyReapCandidate({ recorded: true, readable: false, live: false, terminal: false }) === 'UNKNOWN-UNREADABLE',
    'expected unreadable'
  );
  const proven: ReapCandidate = {
    classification: 'RECORDED-AND-PROVEN',
    target: { target: 'issue', slug: 'sample' },
    artifact: { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' },
    reason: 'fixture proof'
  };
  assert(planReapActions([proven], false).length === 0, 'expected report mode to plan no effects');
  assert(planReapActions([proven], true)[0]?.operation === 'remove-worktree', 'expected explicit worktree removal');
  const reconciled = candidate(
    'RETIRED-RECONCILED',
    { target: 'issue', slug: 'sample' },
    {
      kind: 'pane',
      workspaceId: 'workspace',
      tabId: 'old-tab',
      paneId: 'old-pane'
    }
  );
  assert(
    planReapActions([reconciled], false)[0]?.operation === 'retire-absent',
    'expected report mode to reconcile an affirmatively absent record'
  );
  const tab: ReapCandidate = {
    ...proven,
    artifact: { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' }
  };
  const pane: ReapCandidate = {
    ...proven,
    artifact: { kind: 'pane', workspaceId: 'workspace', tabId: 'tab', paneId: 'pane' }
  };
  assert(
    provenAbsentHerdrCandidates([tab, pane], (artifact) => artifact.kind === 'pane')
      .map((candidate) => candidate.artifact.kind)
      .join() === 'tab',
    'expected a surviving child to remain recorded after a fresh read'
  );
}

function runDefaultReportSelfTests(): void {
  const liveUnrecorded: ReapCandidate = {
    classification: 'LIVE-UNRECORDED',
    target: { target: 'issue', slug: 'sample' },
    artifact: { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' },
    reason: 'fixture proof'
  };
  const absentReport = buildReapReport({
    mode: 'report',
    observation: 'complete',
    documents: [],
    candidates: [liveUnrecorded]
  });
  assert(absentReport.registryState === 'absent-or-empty', 'expected missing registry guidance');
  const rendered = renderReapReport(
    buildReapReport({ mode: 'report', observation: 'complete', documents: [], candidates: [] })
  );
  assert(
    rendered.includes('"mode": "report"') &&
      rendered.includes('"registryState": "no-residue"') &&
      !rendered.includes('close'),
    'expected report-only output'
  );
  assert(
    JSON.stringify(parseReapCliOptions(['--execute', '--shell-script', 'shell.ps1'])) ===
      JSON.stringify({ execute: true, shellScript: 'shell.ps1' }),
    'expected strict reap CLI options'
  );
  assert(
    JSON.stringify(parseReapCliOptions(['--target', 'issue', 'sample', '--execute'])) ===
      JSON.stringify({ execute: true, target: { target: 'issue', slug: 'sample' } }) &&
      JSON.stringify(parseReapCliOptions(['--execute', '--target', 'series', 'suite', 'leaf'])) ===
        JSON.stringify({ execute: true, target: { target: 'series', series: 'suite', leaf: 'leaf' } }),
    'expected qualified target reap CLI options'
  );
  for (const invalid of [
    ['--target', 'issue'],
    ['--target', 'series', 'suite'],
    ['--target', 'issue', 'sample', '--target', 'issue', 'other', '--execute'],
    ['--target', 'issue', 'sample', '--execute', '--shell-script', 'shell.ps1']
  ]) {
    try {
      parseReapCliOptions(invalid);
      throw new Error('expected invalid target reap options failure');
    } catch (error) {
      assert(error instanceof Error && error.message.startsWith('Usage: reap.ts'), 'expected target reap usage error');
    }
  }
  try {
    parseReapCliOptions(['garbage']);
    throw new Error('expected unknown reap argument failure');
  } catch (error) {
    assert(error instanceof Error && error.message.startsWith('Usage: reap.ts'), 'expected reap usage error');
  }
}

function runFailedFreshReadSelfTest(tab: ReapCandidate, absentPane: ReapCandidate): void {
  const events: string[] = [];
  const worktree = candidate(
    'RECORDED-AND-PROVEN',
    { target: 'issue', slug: 'sample' },
    {
      kind: 'worktree',
      path: 'observed/path',
      branch: 'observed-branch'
    }
  );
  try {
    executeCandidates({
      candidates: [worktree, tab, absentPane],
      worktrees: new Set(),
      execute: true,
      effects: {
        removeWorktree: () => events.push('remove'),
        closeTab: () => events.push('close'),
        readHerdr: () => {
          events.push('read-herdr');
          throw new Error('fresh read failed');
        },
        retire: () => events.push('retire'),
        clearRunStore: () => events.push('clear-run-store')
      }
    });
    throw new Error('expected failed fresh read');
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes('fresh read failed'),
      'expected fresh read failure in cleanup aggregate'
    );
  }
  assert(events.join() === 'close,read-herdr', 'expected failed fresh read to retire nothing');
}

function runFailedCloseSelfTest(candidates: ReapCandidate[]): void {
  const events: string[] = [];
  try {
    executeCandidates({
      candidates,
      worktrees: new Set(),
      execute: true,
      effects: {
        removeWorktree: () => events.push('remove'),
        closeTab: () => {
          events.push('close');
          throw new Error('close failed');
        },
        readHerdr: () => {
          events.push('read-herdr');
          return herdrSnapshot({});
        },
        retire: () => events.push('retire'),
        clearRunStore: () => events.push('clear-run-store')
      }
    });
    throw new Error('expected failed close');
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes('close failed'),
      'expected close failure in cleanup aggregate'
    );
  }
  assert(events.join() === 'close', 'expected failed close to leave the worktree and every record untouched');
}

function runExecutionSelfTests(): void {
  const fixture = executionCandidates();
  const events: string[] = [];
  const effects: ReapExecutionEffects = {
    removeWorktree: (item) => events.push(`remove:${artifactIdentity(item.artifact)}`),
    closeTab: (item) => events.push(`close:${artifactIdentity(item.artifact)}`),
    readHerdr: () => {
      events.push('read-herdr');
      return herdrSnapshot({
        panes: [['pane-survives', { workspaceId: 'workspace', tabId: 'tab' }]],
        agents: [['agent-a', { workspaceId: 'workspace', tabId: 'tab', paneId: 'pane-survives', status: 'idle' }]]
      });
    },
    retire: (item) => events.push(`retire:${artifactIdentity(item.artifact)}`),
    clearRunStore: () => events.push('clear-run-store')
  };
  try {
    executeCandidates({
      candidates: fixture.candidates,
      worktrees: new Set(),
      execute: true,
      effects
    });
    throw new Error('expected surviving Herdr location to block cleanup');
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes('recorded Herdr artifact remains live'),
      'expected surviving Herdr location in cleanup aggregate'
    );
  }
  assert(
    events.join('\n') === ['close:tab:tab', 'read-herdr'].join('\n'),
    `expected a surviving Herdr location to retain every authority record, got ${JSON.stringify(events)}`
  );
  const reportEvents: string[] = [];
  executeCandidates({
    candidates: fixture.candidates,
    worktrees: new Set(),
    execute: false,
    effects: {
      removeWorktree: () => reportEvents.push('remove'),
      closeTab: () => reportEvents.push('close'),
      readHerdr: () => {
        reportEvents.push('read-herdr');
        return herdrSnapshot({});
      },
      retire: (item) => reportEvents.push(`retire:${item.classification}:${artifactIdentity(item.artifact)}`),
      clearRunStore: () => reportEvents.push('clear-run-store')
    }
  });
  assert(
    reportEvents.join() === 'retire:RETIRED-RECONCILED:pane:old-pane',
    `expected report mode to reconcile only affirmative absence, got ${JSON.stringify(reportEvents)}`
  );
  assert(
    renderReapReport(
      buildReapReport({ mode: 'report', observation: 'complete', documents: [], candidates: fixture.candidates })
    ).includes('"classification": "RETIRED-RECONCILED"'),
    'expected report output to emit the reconciled classification'
  );
  runFailedFreshReadSelfTest(fixture.tab, fixture.absentPane);
  runFailedCloseSelfTest(fixture.candidates);
}

function runWorkspaceConfinementSelfTests(): void {
  const indexed = indexHerdrSnapshot(parseReapHerdrSnapshot(twoWorkspaceRawSnapshot()), 'workspace-a');
  assert(
    indexed.tabs.has('tab-own') && !indexed.tabs.has('tab-foreign'),
    'expected the indexed Herdr snapshot to be confined to the caller workspace tabs'
  );
  assert(
    indexed.panes.has('pane-own') &&
      !indexed.panes.has('pane-foreign') &&
      indexed.agents.size === 0 &&
      indexed.workingTabIds.size === 0,
    'expected foreign-workspace panes and agents to be invisible to reap'
  );
  const target: ArtifactTarget = { target: 'issue', slug: 'foreign-sample' };
  const document: ArtifactRegistryDocument = {
    protocol: ARTIFACT_REGISTRY_PROTOCOL,
    target,
    targetKey: artifactTargetKey(target),
    artifacts: [
      { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' },
      { kind: 'tab', workspaceId: 'workspace-b', tabId: 'tab-foreign' },
      { kind: 'pane', workspaceId: 'workspace-b', tabId: 'tab-foreign', paneId: 'pane-foreign' }
    ]
  };
  const candidates = recordedCandidates({
    controlRoot: process.cwd(),
    workspaceId: 'workspace-a',
    config: readConfig(process.cwd()),
    documents: [document],
    worktrees: new Set(),
    herdr: indexed,
    mergedBranches: new Set(['observed-branch']),
    mergedSeriesLeaves: new Set(),
    containedTerminalProofs: new Set()
  });
  assert(
    candidates.length === 3 && candidates.every((item) => item.classification === 'RECORDED-UNPROVEN'),
    'expected foreign-workspace records to be retained instead of classified from local absence'
  );
  assert(
    planReapActions(candidates, true).length === 0,
    'expected a reap-eligible pane in a foreign workspace to plan no close, removal, or retirement'
  );
  assert(
    protectedShellWorktrees(candidates).join() === 'observed/path',
    'expected the foreign-workspace worktree to stay shell-protected'
  );
}

function runHerdrReadFailureSelfTest(): void {
  const warnings: string[] = [];
  try {
    readHerdrSnapshot('fixture-root', (warning) => warnings.push(warning), failedCommand);
    throw new Error('expected exhausted Herdr read to fail');
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes('"status":7') && error.message.includes('"stderr":"err"'),
      'expected complete Herdr failure context'
    );
  }
  assert(warnings.length === 1, 'expected one structured retry warning');
}

function runValidHerdrStatusSelfTest(): void {
  const snapshot = parseReapHerdrSnapshot(
    '{"result":{"type":"session_snapshot","snapshot":{"tabs":[{"workspace_id":"workspace","tab_id":"tab","label":"sample"}],"panes":[{"pane_id":"pane"}],"layouts":[{"workspace_id":"workspace","tab_id":"tab","panes":[{"pane_id":"pane"}]}],"agents":[{"workspace_id":"workspace","tab_id":"tab","pane_id":"pane","agent":"agent","agent_status":"working"}]}}}'
  );
  assert(snapshot.agents[0]?.status === 'working', 'expected a live-contract Herdr status to parse');
}

function assertInitialGitFailure(root: string, git: ReapGitEffects, expected: ReapBoundaryError): void {
  try {
    runReapWithGitEffects({
      controlRoot: root,
      workspaceId: 'workspace',
      execute: false,
      git,
      runtime: reapRuntime(() => herdrSnapshot({}))
    });
    throw new Error('expected initial Git observation failure');
  } catch (error) {
    if (!(error instanceof ReapObservationError)) throw error;
    assert(error.observationError === expected, 'expected the concrete Git boundary failure to remain authoritative');
    assert(
      error.report.candidates.length === 1 &&
        error.report.candidates[0]?.classification === 'UNKNOWN-UNREADABLE' &&
        error.report.candidates[0]?.artifact.kind === 'worktree',
      'expected the best available registry-backed report after initial Git failure'
    );
    assert(
      ['"operation":"git"', '"status":9', 'partial Git output', 'Git observation failed'].every((fragment) =>
        error.message.includes(fragment)
      ),
      'expected complete initial Git boundary context'
    );
  }
}

function assertEmptyObservationFailure(error: unknown, expected: Error, boundary: string): void {
  if (!(error instanceof ReapObservationError)) throw error;
  assert(error.observationError === expected, `expected the ${boundary} error to remain authoritative`);
  assert(
    error.report.registryState === 'unknown' &&
      error.report.message === 'observation failed; residue state is unknown' &&
      !renderReapReport(error.report).includes('no residue found'),
    `expected empty-registry ${boundary} failure to remain conservative`
  );
}

function runEmptyObservationFailureSelfTests(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-empty-observation-'));
  try {
    fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
    fs.copyFileSync(path.join(process.cwd(), 'issues', 'config.yaml'), path.join(root, 'issues', 'config.yaml'));
    runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
    const gitError = initialGitFailure('git', ['worktree', 'list', '--porcelain']);
    const herdrError = new HerdrReadError({
      operation: 'herdr',
      args: ['api', 'snapshot'],
      cwd: root,
      status: 8,
      signal: null,
      stdout: 'partial Herdr output',
      stderr: 'Herdr observation failed'
    });
    try {
      runReapWithGitEffects({
        controlRoot: root,
        workspaceId: 'workspace',
        execute: false,
        git: { readWorktrees: () => [], readMergedBranches: () => new Set() },
        runtime: reapRuntime(() => {
          throw herdrError;
        })
      });
      throw new Error('expected empty-registry Herdr observation failure');
    } catch (error) {
      assertEmptyObservationFailure(error, herdrError, 'Herdr observation');
    }
    try {
      runReapWithGitEffects({
        controlRoot: root,
        workspaceId: 'workspace',
        execute: false,
        git: {
          readWorktrees: () => {
            throw gitError;
          },
          readMergedBranches: () => new Set()
        },
        runtime: reapRuntime(() => herdrSnapshot({}))
      });
      throw new Error('expected empty-registry Git observation failure');
    } catch (error) {
      assertEmptyObservationFailure(error, gitError, 'Git observation');
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runInitialGitFailureSelfTests(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-initial-git-'));
  try {
    fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
    fs.copyFileSync(path.join(process.cwd(), 'issues', 'config.yaml'), path.join(root, 'issues', 'config.yaml'));
    runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
    recordArtifact({
      execRoot: root,
      target: { target: 'issue', slug: 'sample' },
      artifact: { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' }
    });
    const worktreeFailure = initialGitFailure('git', ['worktree', 'list', '--porcelain']);
    assertInitialGitFailure(
      root,
      {
        readWorktrees: () => {
          throw worktreeFailure;
        },
        readMergedBranches: () => new Set()
      },
      worktreeFailure
    );
    const branchFailure = initialGitFailure('git', ['for-each-ref', '--merged', 'HEAD']);
    assertInitialGitFailure(
      root,
      {
        readWorktrees: () => [],
        readMergedBranches: () => {
          throw branchFailure;
        }
      },
      branchFailure
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export function runReapSelfTest(): void {
  runClassifierSelfTests();
  runSeedWindowRetentionSelfTest();
  runDefaultReportSelfTests();
  runExecutionSelfTests();
  runWorkspaceConfinementSelfTests();
  runHerdrReadFailureSelfTest();
  runValidHerdrStatusSelfTest();
  runInitialGitFailureSelfTests();
  runEmptyObservationFailureSelfTests();
  runReapRepairSelfTests();
  runReapRunStoreSelfTests();
  runReapBoundarySelfTests();
  runReapTerminalProofSelfTests();
  runTargetScopedReapSelfTests();
}
