#!/usr/bin/env bun

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  executeCandidates,
  mergedSeriesLeaves,
  recordedCandidates,
  targetArtifactEvidence,
  type HerdrIdentitySnapshot
} from '../reap';
import {
  ARTIFACT_REGISTRY_PROTOCOL,
  agentLocationIdentity,
  artifactIdentity,
  artifactTargetKey,
  readConfig,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type ArtifactTarget
} from '../lifecycle';
import { protectedShellWorktrees } from './reap-classifier';
import { ReapBoundaryError } from './reap-effects';
import type { ReapCandidate } from './reap-model';
import { ReapObservationError, renderReapReport, throwReapObservationError } from './reap-report';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function candidate(
  classification: ReapCandidate['classification'],
  target: ArtifactTarget,
  artifact: ArtifactRecord
): ReapCandidate {
  return { classification, target, artifact, reason: 'fixture' };
}

function herdrSnapshot(request: {
  tabs?: Array<[string, { workspaceId: string; label: string }]>;
  agents?: Array<[string, { workspaceId: string; tabId: string; paneId: string; status: string }]>;
  workingTabIds?: string[];
}): HerdrIdentitySnapshot {
  const agents = request.agents ?? [];
  return {
    readable: true,
    tabs: new Map(request.tabs ?? []),
    panes: new Map(),
    agents: new Map(
      agents.map(([runtimeKind, agent]) => [
        agentLocationIdentity(agent.workspaceId, agent.tabId, agent.paneId),
        { ...agent, runtimeKind }
      ])
    ),
    workingTabIds: new Set(request.workingTabIds ?? []),
    inconclusiveTabIds: new Set(agents.flatMap(([, agent]) => (agent.status === 'unknown' ? [agent.tabId] : [])))
  };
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

function assertExecuteVeto(candidates: ReapCandidate[], label: string): void {
  const events: string[] = [];
  executeCandidates({
    candidates,
    worktrees: new Set(),
    execute: true,
    effects: {
      removeWorktree: () => events.push('remove-worktree'),
      closeTab: () => events.push('close-tab'),
      readHerdr: () => {
        throw new Error(`unexpected fresh Herdr read for ${label}`);
      },
      retire: () => events.push('retire'),
      clearRunStore: () => events.push('clear-run-store')
    }
  });
  assert(events.length === 0, `expected ${label} to perform no execute effects, got ${JSON.stringify(events)}`);
}

function runExecutionRepairSelfTests(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const candidates = [
    candidate('RECORDED-AND-PROVEN', target, { kind: 'worktree', path: 'observed/path', branch: 'branch' }),
    candidate('RECORDED-AND-PROVEN', target, { kind: 'tab', workspaceId: 'workspace', tabId: 'tab-1' }),
    candidate('RECORDED-AND-PROVEN', target, { kind: 'tab', workspaceId: 'workspace', tabId: 'tab-2' })
  ];
  const absentEvents: string[] = [];
  executeCandidates({
    candidates: candidates.slice(0, 2),
    worktrees: new Set(),
    execute: true,
    effects: {
      removeWorktree: () => absentEvents.push('remove'),
      closeTab: () => absentEvents.push('close'),
      readHerdr: () => herdrSnapshot({}),
      retire: (item) => absentEvents.push(`retire:${artifactIdentity(item.artifact)}`),
      clearRunStore: () => absentEvents.push('clear-run-store')
    }
  });
  assert(
    absentEvents.at(-2) === 'remove' && absentEvents.at(-1) === 'retire:worktree',
    'expected absence before worktree removal'
  );
  const sequentialEvents: string[] = [];
  try {
    executeCandidates({
      candidates,
      worktrees: new Set(),
      execute: true,
      effects: {
        removeWorktree: () => sequentialEvents.push('remove'),
        closeTab: (item) => {
          if (item.artifact.kind !== 'tab') throw new Error('expected tab fixture');
          sequentialEvents.push(`close:${item.artifact.tabId}`);
          if (item.artifact.tabId === 'tab-2') throw new Error('second close failed');
        },
        readHerdr: () => herdrSnapshot({ tabs: [['tab-2', { workspaceId: 'workspace', label: 'sample' }]] }),
        retire: (item) => sequentialEvents.push(`retire:${artifactIdentity(item.artifact)}`),
        clearRunStore: () => sequentialEvents.push('clear-run-store')
      }
    });
  } catch (error) {
    assert(error instanceof Error && error.message === 'second close failed', 'expected second close failure');
  }
  assert(
    sequentialEvents.join() === 'close:tab-1,retire:tab:tab-1,close:tab-2',
    'expected each tab close to be verified and retired before the next close'
  );
  const concurrentEvents: string[] = [];
  executeCandidates({
    candidates: candidates.slice(1),
    worktrees: new Set(),
    execute: true,
    effects: {
      removeWorktree: () => concurrentEvents.push('remove'),
      closeTab: (item) => concurrentEvents.push(`close:${artifactIdentity(item.artifact)}`),
      readHerdr: () => herdrSnapshot({}),
      retire: (item) => concurrentEvents.push(`retire:${artifactIdentity(item.artifact)}`),
      clearRunStore: () => concurrentEvents.push('clear-run-store')
    }
  });
  assert(
    concurrentEvents.join() === 'close:tab:tab-1,retire:tab:tab-1,retire:tab:tab-2',
    'expected a later tab proven absent by the fresh read to skip its stale close action'
  );
}

function runReportReconciliationProtectionSelfTest(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const worktree = candidate('RETIRED-RECONCILED', target, {
    kind: 'worktree',
    path: 'observed/path',
    branch: 'observed-branch'
  });
  const tab: ArtifactRecord = {
    kind: 'tab',
    workspaceId: 'workspace',
    tabId: 'tab'
  };
  const liveTab = candidate('RECORDED-UNPROVEN', target, tab);
  for (const cycle of [1, 2]) {
    const retired: string[] = [];
    executeCandidates({
      candidates: [worktree, liveTab],
      worktrees: new Set(),
      execute: false,
      effects: {
        removeWorktree: () => retired.push('remove'),
        closeTab: () => retired.push('close'),
        readHerdr: () => herdrSnapshot({}),
        retire: (item) => retired.push(artifactIdentity(item.artifact)),
        clearRunStore: () => retired.push('clear-run-store')
      }
    });
    assert(retired.length === 0, `expected report cycle ${cycle} to retain the target protection identity`);
    assert(
      protectedShellWorktrees([worktree, liveTab]).join() === 'observed/path',
      `expected report cycle ${cycle} to preserve parked-shell protection`
    );
  }
  const retired: string[] = [];
  executeCandidates({
    candidates: [worktree, candidate('RETIRED-RECONCILED', target, tab)],
    worktrees: new Set(),
    execute: false,
    effects: {
      removeWorktree: () => retired.push('remove'),
      closeTab: () => retired.push('close'),
      readHerdr: () => herdrSnapshot({}),
      retire: (item) => retired.push(artifactIdentity(item.artifact)),
      clearRunStore: () => retired.push('clear-run-store')
    }
  });
  assert(retired.join() === 'worktree,tab:tab', 'expected target-wide affirmative absence to reconcile every record');
}

function runTargetProtectionSelfTests(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-repair-target-'));
  const config = readConfig(process.cwd());
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const worktree: ArtifactRecord = { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' };
  const tab: ArtifactRecord = { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' };
  const liveHerdr = herdrSnapshot({ tabs: [['tab', { workspaceId: 'workspace', label: 'sample' }]] });
  try {
    const missingWorktree = recordedCandidates({
      controlRoot: root,
      workspaceId: 'workspace',
      config,
      documents: [registryDocument(target, [tab])],
      worktrees: new Set(),
      herdr: liveHerdr,
      mergedBranches: new Set(),
      mergedSeriesLeaves: new Set(),
      containedTerminalProofs: new Set()
    });
    assert(
      missingWorktree.every((item) => item.classification === 'UNKNOWN-UNREADABLE'),
      'expected missing worktree proof'
    );
    assertExecuteVeto(missingWorktree, 'missing worktree record');
    const working = recordedCandidates({
      controlRoot: root,
      workspaceId: 'workspace',
      config,
      documents: [registryDocument(target, [worktree, tab])],
      worktrees: new Set(),
      herdr: herdrSnapshot({ tabs: [['tab', { workspaceId: 'workspace', label: 'sample' }]], workingTabIds: ['tab'] }),
      mergedBranches: new Set(['observed-branch']),
      mergedSeriesLeaves: new Set(),
      containedTerminalProofs: new Set()
    });
    assert(protectedShellWorktrees(working).join() === 'observed/path', 'expected target-scope shell protection');
    const guardedDocument = registryDocument(target, [
      worktree,
      tab,
      { kind: 'agent', workspaceId: 'workspace', tabId: 'tab', paneId: 'pane', agentId: 'creator' }
    ]);
    const unknown = recordedCandidates({
      controlRoot: root,
      workspaceId: 'workspace',
      config,
      documents: [guardedDocument],
      worktrees: new Set(['observed/path\0observed-branch']),
      herdr: herdrSnapshot({
        agents: [['pi', { workspaceId: 'workspace', tabId: 'tab', paneId: 'pane', status: 'unknown' }]]
      }),
      mergedBranches: new Set(['observed-branch']),
      mergedSeriesLeaves: new Set(),
      containedTerminalProofs: new Set()
    });
    assert(
      unknown.every((item) => item.classification === 'UNKNOWN-UNREADABLE'),
      'expected unknown status veto'
    );
    assertExecuteVeto(unknown, 'unknown agent status');
    const unreadable = recordedCandidates({
      controlRoot: root,
      workspaceId: 'workspace',
      config,
      documents: [guardedDocument],
      worktrees: new Set(['observed/path\0observed-branch']),
      herdr: { ...herdrSnapshot({}), readable: false },
      mergedBranches: new Set(['observed-branch']),
      mergedSeriesLeaves: new Set(),
      containedTerminalProofs: new Set()
    });
    assert(
      unreadable.every((item) => item.classification === 'UNKNOWN-UNREADABLE'),
      'expected unreadable Herdr veto'
    );
    assertExecuteVeto(unreadable, 'unreadable Herdr evidence');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function writeMergedSeriesState(root: string, seriesRoot: string): void {
  fs.writeFileSync(path.join(root, 'proof.txt'), 'proof\n');
  execFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', 'Fixture'], { cwd: root });
  execFileSync('git', ['config', 'user.email', 'fixture@example.com'], { cwd: root });
  execFileSync('git', ['add', 'proof.txt'], { cwd: root });
  execFileSync('git', ['commit', '-m', 'proof'], { cwd: root, stdio: 'ignore' });
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  fs.writeFileSync(
    path.join(seriesRoot, 'state.yaml'),
    `series: suite\ncreated: '2026-08-04T00:00:00Z'\nleaves:\n  leaf:\n    phase: D-merge\n    created: '2026-08-04T00:00:00Z'\n    merge_candidate:\n      status: recorded\n      commit: ${commit}\n`
  );
}

function runSeriesArtifactVetoSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-series-repair-'));
  const config = readConfig(process.cwd());
  const target: ArtifactTarget = { target: 'series', series: 'suite', leaf: 'leaf' };
  const seriesRoot = path.join(root, config.issues_root, 'open', 'suite');
  const tab: ArtifactRecord = { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' };
  const document = registryDocument(target, [
    { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' },
    tab
  ]);
  const classify = (merged = new Set<string>()): ReapCandidate[] =>
    recordedCandidates({
      controlRoot: root,
      workspaceId: 'workspace',
      config,
      documents: [document],
      worktrees: new Set(),
      herdr: herdrSnapshot({ tabs: [['tab', { workspaceId: 'workspace', label: 'suite:leaf' }]] }),
      mergedBranches: new Set(['observed-branch']),
      mergedSeriesLeaves: merged,
      containedTerminalProofs: new Set()
    });
  try {
    fs.mkdirSync(path.join(seriesRoot, '01-work', '01p-leaf'), { recursive: true });
    assert(
      classify().every((item) => item.classification === 'UNKNOWN-UNREADABLE'),
      'expected missing series index veto'
    );
    fs.writeFileSync(
      path.join(seriesRoot, 'SERIES.md'),
      '| Order | Wave | Leaf | Artifact |\n| --- | --- | --- | --- |\n| 1 | 1 | sibling | `01-work/01p-leaf` |\n'
    );
    assert(
      classify().every((item) => item.classification === 'UNKNOWN-UNREADABLE'),
      'expected missing series row veto'
    );
    fs.writeFileSync(
      path.join(seriesRoot, 'SERIES.md'),
      '| Order | Wave | Leaf | Artifact |\n| --- | --- | --- | --- |\n| 1 | 1 | leaf | `01-work/01p-leaf` |\n'
    );
    assert(
      classify().find((item) => item.artifact.kind === 'tab')?.classification === 'RECORDED-UNPROVEN',
      'expected active series veto'
    );
    writeMergedSeriesState(root, seriesRoot);
    const merged = classify(mergedSeriesLeaves(root, config, [document]));
    assert(
      merged.find((item) => item.artifact.kind === 'tab')?.classification === 'RECORDED-AND-PROVEN',
      'expected merge containment proof'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runUnreadableFilesystemSelfTest(): void {
  const config = readConfig(process.cwd());
  const denied = (filePath: fs.PathLike): fs.Stats => {
    throw Object.assign(new Error(`EACCES ${String(filePath)}`), { code: 'EACCES' });
  };
  const issue = targetArtifactEvidence({
    controlRoot: 'fixture-root',
    config,
    target: { target: 'issue', slug: 'sample' },
    statPath: denied
  });
  assert(issue.state === 'unknown' && issue.reason.includes('EACCES'), 'expected unreadable issue evidence');
  const series = targetArtifactEvidence({
    controlRoot: 'fixture-root',
    config,
    target: { target: 'series', series: 'suite', leaf: 'leaf' },
    statPath: (filePath) => (String(filePath).endsWith('SERIES.md') ? denied(filePath) : fs.statSync(process.cwd()))
  });
  assert(series.state === 'unknown' && series.reason.includes('SERIES.md'), 'expected unreadable series evidence');
}

function runAgentLocationIdentitySelfTest(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'agent-locations' };
  const worktree: ArtifactRecord = { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' };
  const agent = (paneId: string, agentId: string): ArtifactRecord => ({
    kind: 'agent',
    workspaceId: 'workspace',
    tabId: 'tab',
    paneId,
    agentId
  });
  const request = {
    controlRoot: process.cwd(),
    workspaceId: 'workspace',
    config: readConfig(process.cwd()),
    worktrees: new Set<string>(),
    mergedBranches: new Set(['observed-branch']),
    mergedSeriesLeaves: new Set<string>(),
    containedTerminalProofs: new Set<string>()
  };
  const sameRuntime = recordedCandidates({
    ...request,
    documents: [registryDocument(target, [worktree, agent('pane-a', 'creator-a'), agent('pane-b', 'creator-b')])],
    herdr: herdrSnapshot({
      agents: [
        ['pi', { workspaceId: 'workspace', tabId: 'tab', paneId: 'pane-a', status: 'idle' }],
        ['pi', { workspaceId: 'workspace', tabId: 'tab', paneId: 'pane-b', status: 'idle' }]
      ]
    })
  });
  assert(
    sameRuntime
      .filter((item) => item.artifact.kind === 'agent')
      .every((item) => item.classification === 'RECORDED-AND-PROVEN'),
    'expected same-runtime agents in distinct panes to remain independently live'
  );
  const replacement = recordedCandidates({
    ...request,
    documents: [registryDocument(target, [worktree, agent('pane-a', 'creator-a')])],
    herdr: herdrSnapshot({
      agents: [['claude', { workspaceId: 'workspace', tabId: 'tab', paneId: 'pane-a', status: 'idle' }]]
    })
  });
  assert(
    replacement[1]?.classification === 'RECORDED-AND-PROVEN',
    'expected a same-pane replacement to retain the record'
  );
}

export function runCombinedFailureSelfTest(): void {
  const primary = new ReapBoundaryError({
    operation: 'git',
    args: ['remove'],
    cwd: 'root',
    status: 1,
    signal: null,
    stdout: 'busy',
    stderr: 'primary'
  });
  const diagnostic = new ReapBoundaryError({
    operation: 'shell',
    args: ['read'],
    cwd: 'root',
    status: 2,
    signal: null,
    stdout: 'partial',
    stderr: 'secondary'
  });
  try {
    throwReapObservationError({
      mode: 'execute',
      documents: [],
      candidates: [
        candidate(
          'RECORDED-AND-PROVEN',
          { target: 'issue', slug: 'sample' },
          {
            kind: 'worktree',
            path: 'observed/path',
            branch: 'observed-branch'
          }
        )
      ],
      observationError: primary,
      readShellReport: () => {
        throw diagnostic;
      }
    });
  } catch (error) {
    if (!(error instanceof ReapObservationError)) throw error;
    assert(error.observationError === primary, 'expected the primary boundary failure to remain authoritative');
    assert(
      ['RECORDED-AND-PROVEN', 'secondary'].every((fragment) => renderReapReport(error.report).includes(fragment)),
      'expected classifications plus supplemental shell failure evidence'
    );
  }
}

export function runReapRepairSelfTests(): void {
  runExecutionRepairSelfTests();
  runReportReconciliationProtectionSelfTest();
  runTargetProtectionSelfTests();
  runUnreadableFilesystemSelfTest();
  runAgentLocationIdentitySelfTest();
  runSeriesArtifactVetoSelfTest();
}
