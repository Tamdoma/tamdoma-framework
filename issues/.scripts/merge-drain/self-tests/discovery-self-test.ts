#!/usr/bin/env bun

import type { MergeTargetSource } from '../merge-drain-model';
import {
  discoverEligibleCandidates,
  findDMergeCheckpoint,
  freezeMergeSnapshot,
  stableTopologicalOrder
} from '../merge-drain-model';
import { assert, assertThrows, fixtureSeries, fixtureStandalone } from '../repository-effects';

function candidateSources(): MergeTargetSource[] {
  return [
    {
      kind: 'standalone',
      slug: 'alpha',
      stateFilePath: 'issues/open/alpha/state.yaml',
      issueRoot: 'issues/open/alpha'
    },
    {
      kind: 'series',
      slug: 'retained',
      series: 'suite',
      leaf: 'retained',
      stateFilePath: 'issues/open/suite/state.yaml',
      artifactRoot: 'issues/open/suite/01-retained',
      seriesRoot: 'issues/open/suite',
      seriesOrder: 0
    }
  ];
}

function runCandidateDiscoverySelfTests(): void {
  const sources = candidateSources();
  const eligible = discoverEligibleCandidates(
    sources,
    [{ name: 'alpha', path: 'issues/worktrees/alpha', branch: 'worktree-alpha' }],
    { branch_prefix: 'worktree-' }
  );

  assert(
    eligible.length === 1 && eligible[0].identity === 'issue:alpha',
    'expected D-merge source without a managed worktree to be excluded'
  );

  assertThrows(
    () =>
      discoverEligibleCandidates(
        [
          sources[0],
          {
            kind: 'series',
            slug: 'alpha',
            series: 'suite',
            leaf: 'alpha',
            stateFilePath: 'issues/open/suite/state.yaml',
            artifactRoot: 'issues/open/suite/alpha',
            seriesRoot: 'issues/open/suite',
            seriesOrder: 0
          }
        ],
        [],
        { branch_prefix: 'worktree-' }
      ),
    'Ambiguous merge target identities'
  );
}

function runStandaloneCheckpointSelfTests(): void {
  const alpha = fixtureStandalone('alpha', 1_000);

  const nonD = "slug: alpha\nphase: C-ready\ncreated: '2026-01-01T00:00:00Z'\n";

  const dMerge = "slug: alpha\nphase: D-merge\ncreated: '2026-01-01T00:00:00Z'\n";

  const checkpoint = findDMergeCheckpoint(alpha.target, [
    { commit: 'flip', committedAt: '2026-01-02T00:00:00Z', currentRaw: dMerge, parentRaw: nonD }
  ]);

  assert(checkpoint.commit === 'flip', 'expected content-parsed D-merge checkpoint');

  assertThrows(
    () =>
      findDMergeCheckpoint(alpha.target, [
        { commit: 'born', committedAt: '2026-01-02T00:00:00Z', currentRaw: dMerge, parentRaw: null }
      ]),
    'a D-merge checkpoint'
  );
  const returned = findDMergeCheckpoint(alpha.target, [
    { commit: 'flip-2', committedAt: '2026-01-03T00:00:00Z', currentRaw: dMerge, parentRaw: nonD },
    { commit: 'flip-1', committedAt: '2026-01-02T00:00:00Z', currentRaw: dMerge, parentRaw: nonD }
  ]);
  assert(
    returned.commit === 'flip-2',
    'expected the newest flip to anchor a regressed-and-returned D-merge checkpoint'
  );
}

function runSeriesCheckpointSelfTest(): void {
  const seriesTarget = fixtureSeries('suite', 'leaf', 0, 1_000).target;

  const seriesBeforeLeaf =
    "series: suite\ncreated: '2026-01-01T00:00:00Z'\nleaves:\n  sibling: { phase: C-ready, created: '2026-01-01T00:00:00Z' }\n";

  const seriesLeafReady =
    "series: suite\ncreated: '2026-01-01T00:00:00Z'\nleaves:\n  sibling: { phase: C-ready, created: '2026-01-01T00:00:00Z' }\n  leaf: { phase: C-ready, created: '2026-01-01T00:00:00Z' }\n";

  const seriesLeafDMerge =
    "series: suite\ncreated: '2026-01-01T00:00:00Z'\nleaves:\n  sibling: { phase: D-merge, created: '2026-01-01T00:00:00Z' }\n  leaf: { phase: D-merge, created: '2026-01-01T00:00:00Z' }\n";

  const seriesCheckpoint = findDMergeCheckpoint(seriesTarget, [
    {
      commit: 'leaf-flip',
      committedAt: '2026-01-03T00:00:00Z',
      currentRaw: seriesLeafDMerge,
      parentRaw: seriesLeafReady
    },
    {
      commit: 'leaf-introduction',
      committedAt: '2026-01-02T00:00:00Z',
      currentRaw: seriesLeafReady,
      parentRaw: seriesBeforeLeaf
    }
  ]);

  assert(seriesCheckpoint.commit === 'leaf-flip', 'expected target-qualified archaeology in shared series state');
}

function runQueueOrderingSelfTests(): void {
  const alpha = fixtureStandalone('alpha', 1_000);
  const ordered = stableTopologicalOrder([
    fixtureStandalone('tie-z', 500),
    fixtureSeries('suite', 'second', 1, 100),
    fixtureStandalone('tie-a', 500),
    fixtureSeries('suite', 'first', 0, 900)
  ]);

  assert(
    ordered.map((entry) => entry.target.identity).join('|') ===
      'issue:tie-a|issue:tie-z|series:suite:first|series:suite:second',
    'expected stable FIFO topological order with same-series edges'
  );

  const standaloneFifo = stableTopologicalOrder([
    fixtureStandalone('later', 2_000),
    fixtureStandalone('earlier', 1_000)
  ]);

  assert(
    standaloneFifo.map((entry) => entry.target.identity).join('|') === 'issue:earlier|issue:later',
    'expected two standalone targets in checkpoint FIFO order'
  );

  const frozen = freezeMergeSnapshot([alpha], 'release', '2026-01-01T00:00:00Z');

  const laterArrival = [...frozen.entries, fixtureStandalone('later-arrival', 2_000)];

  assert(
    frozen.entries.length === 1 && laterArrival.length === 2 && Object.isFrozen(frozen.entries),
    'expected frozen release snapshot to exclude later arrivals'
  );
}

export function runDiscoverySelfTests(): void {
  runCandidateDiscoverySelfTests();
  runStandaloneCheckpointSelfTests();
  runSeriesCheckpointSelfTest();
  runQueueOrderingSelfTests();
}
