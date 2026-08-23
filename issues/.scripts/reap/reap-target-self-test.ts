#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import {
  agentLocationIdentity,
  artifactTargetKey,
  readArtifactRegistry,
  recordArtifact,
  retireMergedWorktreeArtifact,
  type ArtifactRegistryDocument
} from '../lifecycle';
import { runTargetReap, type HerdrIdentitySnapshot } from '../reap';
import { removeManagedWorktree } from '../prune-worktree';
import type { TargetReapEffects, TargetReapResult } from './reap-model';
import {
  assertEffectCounts,
  createFinalizeReapFixture,
  finalizeRuntimeEffects,
  type FinalizeReapCounts
} from './reap-terminal-proof-self-test';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function targetFixtureEffects(
  root: string,
  document: ArtifactRegistryDocument | undefined,
  herdr: HerdrIdentitySnapshot,
  counts: FinalizeReapCounts
): TargetReapEffects {
  return {
    controlRoot: root,
    readRegistry: () => document,
    readWorktrees: () => [],
    readMergedBranches: () => new Set(),
    runtime: finalizeRuntimeEffects(root, herdr, counts)
  };
}

function assertRetained(
  result: TargetReapResult,
  reason: Extract<TargetReapResult, { outcome: 'retained' }>['reason']
): void {
  assert(
    result.outcome === 'retained' && result.reason === reason,
    `expected target reap refusal ${reason}, received ${JSON.stringify(result)}`
  );
}

function unrelatedCommit(root: string): string {
  const tree = runExecFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd: root, encoding: 'utf8' }).trim();
  return runExecFileSync('git', ['commit-tree', tree, '-m', 'unrelated'], { cwd: root, encoding: 'utf8' }).trim();
}

function assertProofRefusals(request: {
  root: string;
  target: Parameters<typeof runTargetReap>[0]['target'];
  caller: Parameters<typeof runTargetReap>[0]['caller'];
  document: ArtifactRegistryDocument;
  live: HerdrIdentitySnapshot;
  counts: FinalizeReapCounts;
}): void {
  const effects = (document: ArtifactRegistryDocument | undefined): TargetReapEffects =>
    targetFixtureEffects(request.root, document, request.live, request.counts);
  assertRetained(
    runTargetReap({ target: request.target, caller: request.caller, effects: effects(undefined) }),
    'no-registry-record'
  );
  const withoutProof = { ...request.document };
  delete withoutProof.terminalProof;
  assertRetained(
    runTargetReap({ target: request.target, caller: request.caller, effects: effects(withoutProof) }),
    'absent-terminal-proof'
  );
  assertRetained(
    runTargetReap({
      target: request.target,
      caller: request.caller,
      effects: effects({
        ...request.document,
        terminalProof: { kind: 'merged-commit', commit: unrelatedCommit(request.root) }
      })
    }),
    'non-contained-receipt'
  );
  assertRetained(
    runTargetReap({
      target: request.target,
      caller: request.caller,
      effects: effects({ ...request.document, artifacts: [{ kind: 'tab', workspaceId: 'foreign', tabId: 'tab' }] })
    }),
    'foreign-workspace'
  );
}

function assertRuntimeRefusals(request: {
  root: string;
  target: Parameters<typeof runTargetReap>[0]['target'];
  caller: Parameters<typeof runTargetReap>[0]['caller'];
  document: ArtifactRegistryDocument;
  live: HerdrIdentitySnapshot;
  counts: FinalizeReapCounts;
}): void {
  const selfReferences = [
    {
      caller: { workspaceId: 'workspace', tabId: 'tab', paneId: 'merger-pane' },
      artifacts: request.document.artifacts.filter((artifact) => artifact.kind === 'tab')
    },
    {
      caller: { workspaceId: 'workspace', tabId: 'merger-tab', paneId: 'pane' },
      artifacts: request.document.artifacts.filter((artifact) => artifact.kind === 'pane')
    },
    {
      caller: { workspaceId: 'workspace', tabId: 'tab', paneId: 'pane' },
      artifacts: request.document.artifacts.filter((artifact) => artifact.kind === 'agent')
    }
  ];
  for (const selfReference of selfReferences)
    assertRetained(
      runTargetReap({
        target: request.target,
        caller: selfReference.caller,
        effects: targetFixtureEffects(
          request.root,
          { ...request.document, artifacts: selfReference.artifacts },
          request.live,
          request.counts
        )
      }),
      'caller-self-reference'
    );
  const working = { ...request.live, workingTabIds: new Set(['tab']) };
  assertRetained(
    runTargetReap({
      target: request.target,
      caller: request.caller,
      effects: targetFixtureEffects(request.root, request.document, working, request.counts)
    }),
    'working-or-inconclusive-agent'
  );
  assertRetained(
    runTargetReap({
      target: request.target,
      caller: request.caller,
      effects: targetFixtureEffects(
        request.root,
        request.document,
        { ...request.live, readable: false },
        request.counts
      )
    }),
    'unreadable-herdr-evidence'
  );
  assertRetained(
    runTargetReap({
      target: request.target,
      caller: request.caller,
      effects: targetFixtureEffects(request.root, request.document, request.live, request.counts)
    }),
    'existing-issue-artifact'
  );
}

function assertRetainedSeries(request: {
  root: string;
  caller: Parameters<typeof runTargetReap>[0]['caller'];
  document: ArtifactRegistryDocument;
  live: HerdrIdentitySnapshot;
  counts: FinalizeReapCounts;
}): void {
  const target = { target: 'series' as const, series: 'suite', leaf: 'leaf' };
  const seriesRoot = path.join(request.root, 'issues', 'open', target.series);
  fs.mkdirSync(path.join(seriesRoot, '01-work', '01p-leaf'), { recursive: true });
  fs.writeFileSync(
    path.join(seriesRoot, 'SERIES.md'),
    '| Order | Wave | Leaf | Artifact |\n| --- | --- | --- | --- |\n| 1 | 1 | leaf | `01-work/01p-leaf` |\n'
  );
  assertRetained(
    runTargetReap({
      target,
      caller: request.caller,
      effects: targetFixtureEffects(
        request.root,
        { ...request.document, target, targetKey: artifactTargetKey(target) },
        request.live,
        request.counts
      )
    }),
    'existing-issue-artifact'
  );
}

export function runTargetScopedReapSelfTests(): void {
  const fixture = createFinalizeReapFixture();
  const caller = { workspaceId: 'workspace', tabId: 'merger-tab', paneId: 'merger-pane' };
  try {
    removeManagedWorktree(fixture.root, 'sample');
    const document = readArtifactRegistry(fixture.root, fixture.target);
    assert(document !== undefined, 'expected target fixture registry document');
    const counts: FinalizeReapCounts = { closes: 0, retirements: 0, worktreeReads: 0, branchReads: 0 };
    const request = { root: fixture.root, target: fixture.target, caller, document, live: fixture.live, counts };
    assertProofRefusals(request);
    assertRuntimeRefusals(request);
    assertRetainedSeries({ root: fixture.root, caller, document, live: fixture.live, counts });
    const unreadableTarget = { target: 'series' as const, series: 'missing-index', leaf: 'leaf' };
    fs.mkdirSync(path.join(fixture.root, 'issues', 'open', unreadableTarget.series), { recursive: true });
    assertRetained(
      runTargetReap({
        target: unreadableTarget,
        caller,
        effects: targetFixtureEffects(
          fixture.root,
          { ...document, target: unreadableTarget, targetKey: artifactTargetKey(unreadableTarget) },
          fixture.live,
          counts
        )
      }),
      'unreadable-target-evidence'
    );
    assertEffectCounts(counts, { closes: 0, retirements: 0 }, 'expected target refusals to perform no mutation');
    fs.rmSync(path.join(fixture.root, 'issues', 'open', 'sample'), { recursive: true });
    const liveWithCaller: HerdrIdentitySnapshot = {
      ...fixture.live,
      agents: new Map([
        ...fixture.live.agents,
        [
          agentLocationIdentity(caller.workspaceId, caller.tabId, caller.paneId),
          { ...caller, runtimeKind: 'pi', status: 'idle' }
        ]
      ])
    };
    const otherTarget = { target: 'issue' as const, slug: 'other' };
    const otherWorktree = { kind: 'worktree' as const, path: `${fixture.root}/other`, branch: 'worktree-other' };
    recordArtifact({ execRoot: fixture.root, target: otherTarget, artifact: otherWorktree });
    recordArtifact({
      execRoot: fixture.root,
      target: otherTarget,
      artifact: { kind: 'tab', workspaceId: 'workspace', tabId: 'other-tab' }
    });
    const terminalProof = document.terminalProof;
    assert(terminalProof !== undefined, 'expected terminal proof for second registry fixture');
    retireMergedWorktreeArtifact({
      execRoot: fixture.root,
      target: otherTarget,
      artifact: otherWorktree,
      proof: terminalProof
    });
    const result = runTargetReap({
      target: fixture.target,
      caller,
      effects: {
        ...targetFixtureEffects(fixture.root, document, liveWithCaller, counts),
        readRegistry: (target) => readArtifactRegistry(fixture.root, target)
      }
    });
    assert(result.outcome === 'closed', 'expected target-scoped positive close');
    const otherDocument = readArtifactRegistry(fixture.root, otherTarget);
    assert(
      otherDocument?.artifacts.length === 1 && otherDocument.terminalProof !== undefined,
      'expected target-scoped reap to leave the second registry document unchanged'
    );
    assertEffectCounts(counts, { closes: 1, retirements: 3 }, 'expected close then all Herdr identity retirements');
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}
