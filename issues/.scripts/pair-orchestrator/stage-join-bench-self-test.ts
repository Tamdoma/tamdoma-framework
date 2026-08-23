#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { CommandRequest, SessionSnapshot } from './command-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { renderNarration } from './diagnostics-rendering';
import type { DiagnosticsRun } from './driver-model';
import { pairSnapshotFixture } from './endpoint-self-test-fixtures';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { PairIterationResult, WatchHostOptions } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { DiscoveredPair } from './pair-discovery';
import { runPairIteration } from './pair-iteration';
import { createOperationalState } from './reconciliation-scheduler';
import { completeArtifactSources, statusFixtureV3, templateConfig } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

// The merge-verdict join clears through run-status records the bench fingerprint never reads, so a
// stage-join bench that only watched its fingerprint would hold a completed join forever. The resume
// re-checks the fresh reducer decision instead; this drives that path end to end.
export async function runStageJoinBenchResumeSelfTest(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = templateConfig();
  const status = statusFixtureV3('merge.execute', [], { a: 'merge-ready' });
  const state: DeliveryFixtureState = { phase: 'D-merge', status, artifacts: completeArtifactSources() };
  const diagnostics: DiagnosticsRun = { runId: 'stage-join-run', filePath: 'stage-join.jsonl' };
  const narrations: string[] = [];
  const baseEffects = deliveryFixtureEffects(state, config);
  const effects = {
    ...baseEffects,
    execute: (request: CommandRequest): Promise<CommandResult> =>
      request.args.includes('reconcile-merge')
        ? Promise.resolve({ exitStatus: 0, stdout: JSON.stringify({ outcome: 'not-contained' }), stderr: '' })
        : baseEffects.execute(request),
    log: (message: string): void => void narrations.push(message),
    warn: (message: string): void => void narrations.push(message)
  };
  const connector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(pairSnapshotFixture(pair)),
    notify: (): Promise<void> => Promise.resolve()
  });
  const adopted = adoptedPairFixture(pair, 'D-merge', status);
  const operational = createOperationalState({ kind: 'available', run: diagnostics, nextReferenceNumber: 1 });
  const options: WatchHostOptions = {
    execRoot: 'D:/repo',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'pause.flag'
  };
  const run = (): Promise<PairIterationResult> =>
    runPairIteration(adopted, config, options, connector, effects, operational);

  assert((await run()) === 'stop', 'expected the incomplete merge-verdict join to bench');
  const bench = operational.benched.get(pair.tabId);
  assert(bench?.stageJoin === true, `expected a stage-join marked bench record, got ${JSON.stringify(bench)}`);

  assert((await run()) === 'idle', 'expected the unchanged stage join to hold its bench');
  assert(operational.benched.get(pair.tabId) !== undefined, 'expected the held stage-join bench to keep its record');

  state.status = statusFixtureV3('merge.execute', [], { a: 'merge-ready', b: 'merge-ready' });
  await run();
  assert(
    operational.benched.get(pair.tabId) === undefined,
    'expected the completed merge-verdict join to resume the pair off the bench'
  );
  const resumeNarration = renderNarration({
    channel: 'log',
    kind: 'resume',
    target: pair.label,
    reason: 'stage join no longer refuses; resuming from bench'
  });
  assert(
    narrations.includes(resumeNarration),
    `expected the stage-join resume narration, got ${JSON.stringify(narrations)}`
  );
}
