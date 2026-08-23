#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import type { QueuedMergeTarget } from './merge-drain-model';
import { freezeMergeSnapshot } from './merge-drain-model';
import type { MergeLockOwner } from './merge-policy';
import { MergeLockHeldError } from './merge-policy';
import type { HerdrAgent } from './herdr-boundaries';
import type { DrainRequest, HerdrRetryWarning, MergeDrainEffects } from './merger-selection';
import { laneCanContinue, resolveDedicatedMerger } from './merger-selection';
import { classifyPostcondition } from './merge-policy';
import { captureLaneBaseline, compareLaneRestoration, drainMergeLane } from './merge-lane';
import type { ReleaseRequest } from './repository-effects';
import { assert, baseEvidence, fixtureSeries, fixtureStandalone } from './repository-effects';
import type { FakeDrainFixture } from './pure-self-tests';
import { FakeConnector } from './pure-self-tests';

interface FakeDrainState {
  mergedTargets: Set<string>;
  fakeEvents: string[];
  warnings: HerdrRetryWarning[];
  lockOwner: MergeLockOwner | null;
  lockAcquisitions: number;
  lockReleases: number;
  lockOwners: MergeLockOwner[];
  nowMs: number;
}

const FAKE_DRAIN_TEMPLATES = {
  mergeExecute: '/merge-issue {target}',
  sharedLogicHold: 'Target held; continuing drain for {target}: {reason}'
};

function fakeReadFresh(state: FakeDrainState): MergeDrainEffects['readFresh'] {
  return (target) =>
    state.mergedTargets.has(target.identity)
      ? { phase: null, mergeHold: 'no', runStatus: { kind: 'absent' }, worktree: null }
      : {
          phase: 'D-merge',
          mergeHold: 'no',
          runStatus: {
            kind: 'current',
            nextStep: 'merge.execute',
            mergeVerdicts: { a: 'merge-ready', b: 'merge-ready' }
          },
          worktree: { name: target.worktreeName, path: target.worktreePath, branch: target.branch }
        };
}

function fakeTimeEffects(state: FakeDrainState, connector: FakeConnector): Pick<MergeDrainEffects, 'now' | 'sleep'> {
  return {
    now: () => state.nowMs,
    sleep: (timeoutMs) => {
      state.nowMs += timeoutMs;
      connector.onSleep();
      return Promise.resolve();
    }
  };
}

function createFakeDrainEffects(
  root: string,
  entries: readonly QueuedMergeTarget[],
  connector: FakeConnector,
  state: FakeDrainState
): MergeDrainEffects {
  const lockPath = path.join(root, 'fake-lock');
  return {
    controlRoot: root,
    templates: FAKE_DRAIN_TEMPLATES,
    connector,
    mergerLaunchArgs: () => ['--model', 'claude-opus-5[1m]', '--effort', 'medium'],
    ...fakeTimeEffects(state, connector),
    mergeHeadPresent: () => false,
    captureBaseline: (target) => {
      state.fakeEvents.push(`baseline:${target.identity}`);
      return {
        target: target.identity,
        head: 'head',
        mergeHead: null,
        unmergedEntries: '',
        stagedDiff: '',
        worktreeDiff: '',
        untracked: []
      };
    },
    mainTip: () => 'a'.repeat(40),
    confirmHoldEvidence: (target) => state.fakeEvents.push(`evidence-confirmed:${target.identity}`),
    abortMerge: (target) => {
      state.fakeEvents.push(`abort:${target.identity}`);
      return { status: 0, stdout: '', stderr: '' };
    },
    checkRestoration: (target, baseline) => {
      state.fakeEvents.push(`restoration-check:${target.identity}`);
      return compareLaneRestoration(baseline, { ...baseline, mergeHead: null, unmergedEntries: '' });
    },
    acquire: (owner) => {
      if (state.lockOwner !== null) throw new MergeLockHeldError(lockPath, state.lockOwner);
      connector.events.push('acquire');
      state.lockOwner = owner;
      state.lockOwners.push(owner);
      state.lockAcquisitions += 1;
      return { lockPath, owner };
    },
    release: () => {
      state.lockOwner = null;
      state.lockReleases += 1;
    },
    discover: (releaseId, createdAt) => freezeMergeSnapshot(entries, releaseId, createdAt),
    readFresh: fakeReadFresh(state),
    releasePark: (target) => {
      state.fakeEvents.push(`release-park:${target.identity}`);
    },
    classify: (target) =>
      state.mergedTargets.has(target.identity)
        ? {
            outcome: 'success',
            shape: target.kind === 'standalone' ? 'standalone' : 'series-retained',
            evidence: baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
          }
        : { outcome: 'unproven', shape: 'partial', evidence: baseEvidence() },
    mergerOwnership: () => Promise.resolve({ kind: 'owner', workspaceId: connector.workspaceId }),
    reapTarget: (target) => {
      state.fakeEvents.push(`reap:${target.identity}`);
      return {
        outcome: 'closed',
        target:
          target.kind === 'standalone'
            ? { target: 'issue', slug: target.slug }
            : { target: 'series', series: target.series, leaf: target.leaf }
      };
    },
    clearCommand: () => '/clear',
    narrate: () => undefined,
    warn: (warning) => state.warnings.push(warning)
  };
}

export function fakeDrainEffects(root: string, entries: readonly QueuedMergeTarget[]): FakeDrainFixture {
  const connector = new FakeConnector(root);
  const state: FakeDrainState = {
    mergedTargets: new Set<string>(),
    fakeEvents: [],
    warnings: [],
    lockOwner: null,
    lockAcquisitions: 0,
    lockReleases: 0,
    lockOwners: [],
    nowMs: 0
  };
  const effects = createFakeDrainEffects(root, entries, connector, state);
  connector.onPrompt = (text) => {
    const entry = entries.find((candidate) => text.includes(candidate.target.artifactRoot));
    if (entry === undefined) throw new Error(`Fake prompt did not identify one target: ${text}`);
    state.mergedTargets.add(entry.target.identity);
    connector.events.push(`complete:${entry.target.identity}`);
  };
  return {
    effects,
    connector,
    mergedTargets: state.mergedTargets,
    fakeEvents: state.fakeEvents,
    warnings: state.warnings,
    released: () => state.lockOwner === null,
    lockAcquisitions: () => state.lockAcquisitions,
    lockReleases: () => state.lockReleases,
    lockOwners: () => state.lockOwners
  };
}

export function fixtureDrainRequest(releaseId: string): DrainRequest {
  return {
    selector: { kind: 'explicit', paneId: 'm' },
    releaseId,
    startedAt: new Date().toISOString(),
    ownerToken: `${releaseId}-token`,
    timeoutMs: 1_000
  };
}

export function fixtureReleaseRequest(releaseId: string): ReleaseRequest {
  return { releaseId, startedAt: new Date().toISOString(), ownerToken: `${releaseId}-token`, timeoutMs: 1_000 };
}

export function resolveFakeMerger(root: string, connector: FakeConnector): Promise<HerdrAgent> {
  let nowMs = 0;
  const effects: MergeDrainEffects = {
    ...fakeDrainEffects(root, []).effects,
    connector,
    now: () => nowMs,
    sleep: (timeoutMs) => {
      nowMs += timeoutMs;
      connector.onSleep();
      return Promise.resolve();
    }
  };
  return resolveDedicatedMerger(root, effects, 1_000);
}

export function runConsumedSeedRestorationSelfTest(root: string): void {
  const repositoryRoot = path.join(root, 'consumed-seed');
  const issueDirectory = path.join(repositoryRoot, 'issues', 'open', 'seeded');
  fs.mkdirSync(issueDirectory, { recursive: true });
  fs.writeFileSync(path.join(issueDirectory, 'state.yaml'), 'slug: seeded\nphase: D-merge\n');
  runExecFileSync('git', ['init', '-b', 'main', repositoryRoot], { stdio: 'ignore' });
  runExecFileSync('git', ['-C', repositoryRoot, 'config', 'user.email', 'fixture@example.com']);
  runExecFileSync('git', ['-C', repositoryRoot, 'config', 'user.name', 'Fixture']);
  runExecFileSync('git', ['-C', repositoryRoot, 'add', '.']);
  runExecFileSync('git', ['-C', repositoryRoot, 'commit', '-m', 'seeded baseline'], { stdio: 'ignore' });
  const seedPath = 'issues/open/seeded.md';
  fs.writeFileSync(path.join(repositoryRoot, seedPath), '# seeded\n');
  const entry = fixtureStandalone('seeded', 1_000);
  const target = { ...entry.target, seedPath };
  const baseline = captureLaneBaseline(repositoryRoot, target);
  fs.rmSync(path.join(repositoryRoot, seedPath));
  fs.rmSync(issueDirectory, { recursive: true });
  runExecFileSync('git', ['-C', repositoryRoot, 'add', '-A']);
  runExecFileSync('git', ['-C', repositoryRoot, 'commit', '-m', 'merge consumed the target'], { stdio: 'ignore' });
  const restoration = compareLaneRestoration(baseline, captureLaneBaseline(repositoryRoot, target));
  const successfulMerge = classifyPostcondition(
    target,
    baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
  );
  assert(
    laneCanContinue(successfulMerge, restoration),
    'expected a consumed untracked seed to stay inside the target-owned merge boundary'
  );
}

export function runVolatileRunStateRestorationSelfTest(root: string): void {
  const repositoryRoot = path.join(root, 'volatile-run-state');
  const issueDirectory = path.join(repositoryRoot, 'issues', 'open', 'volatile');
  const runDirectory = path.join(repositoryRoot, 'issues', 'run', 'issue-master');
  fs.mkdirSync(issueDirectory, { recursive: true });
  fs.mkdirSync(runDirectory, { recursive: true });
  fs.writeFileSync(path.join(issueDirectory, 'state.yaml'), 'slug: volatile\nphase: D-merge\n');
  fs.writeFileSync(path.join(runDirectory, 'liveness.json'), '{"observedAt":"before"}\n');
  runExecFileSync('git', ['init', '-b', 'main', repositoryRoot], { stdio: 'ignore' });
  runExecFileSync('git', ['-C', repositoryRoot, 'config', 'user.email', 'fixture@example.com']);
  runExecFileSync('git', ['-C', repositoryRoot, 'config', 'user.name', 'Fixture']);
  runExecFileSync('git', ['-C', repositoryRoot, 'add', '.']);
  runExecFileSync('git', ['-C', repositoryRoot, 'commit', '-m', 'volatile baseline'], { stdio: 'ignore' });
  const entry = fixtureStandalone('volatile', 1_000);
  const baseline = captureLaneBaseline(repositoryRoot, entry.target);
  fs.writeFileSync(path.join(runDirectory, 'liveness.json'), '{"observedAt":"after"}\n');
  fs.mkdirSync(path.join(repositoryRoot, 'issues', 'run', 'session'), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, 'issues', 'run', 'session', 'log.jsonl'), '{"event":"churn"}\n');
  fs.rmSync(issueDirectory, { recursive: true });
  runExecFileSync('git', ['-C', repositoryRoot, 'add', '--', 'issues/open']);
  runExecFileSync('git', ['-C', repositoryRoot, 'commit', '-m', 'merge consumed the target'], { stdio: 'ignore' });
  const restoration = compareLaneRestoration(baseline, captureLaneBaseline(repositoryRoot, entry.target));
  const successfulMerge = classifyPostcondition(
    entry.target,
    baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
  );
  assert(
    laneCanContinue(successfulMerge, restoration),
    'expected concurrent machinery run-state churn to stay outside the restoration boundary'
  );
  fs.writeFileSync(path.join(repositoryRoot, 'stray.txt'), 'residue\n');
  const strayRestoration = compareLaneRestoration(baseline, captureLaneBaseline(repositoryRoot, entry.target));
  assert(
    !laneCanContinue(successfulMerge, strayRestoration),
    'expected non-run-state residue to still fail restoration'
  );
}

export async function runMarkerSeriesHoldSelfTest(root: string): Promise<void> {
  const repositoryRoot = path.join(root, 'marker-series');
  const markerDirectory = path.join(repositoryRoot, 'issues', 'open', 'suite', '03-marker');
  fs.mkdirSync(path.join(markerDirectory, 'implementation'), { recursive: true });
  fs.writeFileSync(path.join(markerDirectory, '03p-marker.md'), '# Marker\n');
  fs.writeFileSync(path.join(markerDirectory, 'implementation', 'plan.md'), 'Status: Ready\n');
  fs.writeFileSync(path.join(markerDirectory, 'run-status.yaml'), 'next_step: merge.execute\n');
  runExecFileSync('git', ['init', '-b', 'main', repositoryRoot], { stdio: 'ignore' });
  runExecFileSync('git', ['-C', repositoryRoot, 'config', 'user.email', 'fixture@example.com']);
  runExecFileSync('git', ['-C', repositoryRoot, 'config', 'user.name', 'Fixture']);
  runExecFileSync('git', ['-C', repositoryRoot, 'add', '.']);
  runExecFileSync('git', ['-C', repositoryRoot, 'commit', '-m', 'marker baseline'], { stdio: 'ignore' });

  const markerFixture = fixtureSeries('suite', 'marker', 0, 1_000);
  const marker = {
    ...markerFixture,
    target: { ...markerFixture.target, artifactRoot: 'issues/open/suite/03-marker/03p-marker.md' }
  };
  const next = fixtureStandalone('after-marker', 2_000);
  const drain = fakeDrainEffects(repositoryRoot, [marker, next]);
  const prompt = drain.connector.onPrompt;
  drain.connector.onPrompt = (text) => {
    prompt(text);
    if (!text.includes(marker.target.artifactRoot)) return;
    fs.writeFileSync(
      path.join(markerDirectory, 'implementation', 'plan.md'),
      `Status: Blocked\nProposal basis main: ${'a'.repeat(40)}\n`
    );
    fs.writeFileSync(path.join(markerDirectory, 'run-status.yaml'), 'next_step: merge.shared-logic-hold\n');
  };
  drain.effects.captureBaseline = (target) => captureLaneBaseline(repositoryRoot, target);
  drain.effects.checkRestoration = (target, baseline) =>
    compareLaneRestoration(baseline, captureLaneBaseline(repositoryRoot, target));
  drain.effects.classify = (target) =>
    target.identity === marker.target.identity && drain.mergedTargets.has(target.identity)
      ? {
          outcome: 'hold',
          shape: 'shared-logic',
          evidence: baseEvidence({
            mergeHeadPresent: true,
            runStatus: { kind: 'current', nextStep: 'merge.shared-logic-hold' },
            planHasBlockedStatus: true,
            planHasBlockedBy: true,
            planHasUnblocksWhen: true,
            planHasWrittenProposal: true
          })
        }
      : drain.mergedTargets.has(target.identity)
        ? {
            outcome: 'success',
            shape: 'standalone',
            evidence: baseEvidence({ worktreePresent: false, branch: 'merged', issueRootPresent: false })
          }
        : { outcome: 'unproven', shape: 'partial', evidence: baseEvidence() };

  const result = await drainMergeLane(fixtureDrainRequest('marker-series-hold'), drain.effects);
  assert(
    result.outcomes.map((outcome) => `${outcome.outcome}:${outcome.target}`).join('|') ===
      'held:series:suite:marker|merged:issue:after-marker',
    'expected marker-form target-owned hold evidence to survive restoration comparison and continue the drain'
  );
  assert(
    drain.fakeEvents.includes('abort:series:suite:marker') &&
      drain.connector.events.some((event) => event.includes('issues/open/after-marker')),
    'expected marker-form hold abort before the next frozen target'
  );
}
