#!/usr/bin/env bun

import * as path from 'path';
import { MergeLockHeldError, createMergeLockOwner } from '../merge-policy';
import type { MergeDrainNarrationEvent } from '../herdr-boundaries';
import { MERGER_TAB_LABEL } from '../herdr-boundaries';
import { drainMergeLane } from '../merge-lane';
import { assert, assertRejects, fixtureStandalone, releaseMergeLane } from '../repository-effects';
import { fakeDrainEffects, fixtureDrainRequest, fixtureReleaseRequest } from '../merge-drain-fixtures';

async function runBusyMergerSelfTests(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);

  const busyThenReady = fakeDrainEffects(root, [first]);

  busyThenReady.connector.snapshotState = {
    ...busyThenReady.connector.snapshotState,
    agents: [{ ...busyThenReady.connector.snapshotState.agents[0], status: 'working' }]
  };

  busyThenReady.connector.onWait = () => {
    busyThenReady.connector.snapshotState = {
      ...busyThenReady.connector.snapshotState,
      agents: [{ ...busyThenReady.connector.snapshotState.agents[0], status: 'idle' }]
    };
  };

  const busyThenReadyResult = await releaseMergeLane(fixtureReleaseRequest('busy-then-ready'), busyThenReady.effects);

  assert(
    busyThenReadyResult.outcome === 'drained' &&
      busyThenReady.connector.promptTargets.join('|') === 'm' &&
      !busyThenReady.connector.events.some((event) => event.startsWith('create-tab:')),
    'expected working merger to wait and dispatch on the retained pane without topology re-resolution'
  );

  const stillWorking = fakeDrainEffects(root, [first]);

  stillWorking.connector.snapshotState = {
    ...stillWorking.connector.snapshotState,
    agents: [{ ...stillWorking.connector.snapshotState.agents[0], status: 'working' }]
  };

  await assertRejects(async () => {
    await releaseMergeLane(fixtureReleaseRequest('still-working'), stillWorking.effects);
  }, '"kind":"not-ready-after-wait","paneId":"m","status":"working"');

  assert(
    stillWorking.connector.promptTargets.length === 0 &&
      !stillWorking.connector.events.some(
        (event) => event.startsWith('create-tab:') || event.startsWith('start-agent:')
      ) &&
      stillWorking.released(),
    'expected a still-working merger to stop on the retained pane without prompt or topology fallback and release the lock'
  );
}

async function runBlockedAndDoneMergerSelfTests(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const blocked = fakeDrainEffects(root, [first]);

  blocked.connector.snapshotState = {
    ...blocked.connector.snapshotState,
    agents: [{ ...blocked.connector.snapshotState.agents[0], status: 'blocked' }]
  };

  await assertRejects(async () => {
    await releaseMergeLane(fixtureReleaseRequest('blocked'), blocked.effects);
  }, '"kind":"blocked-after-wait"');

  assert(
    blocked.connector.promptTargets.length === 0 && blocked.released(),
    'expected blocked merger to stop with evidence before dispatch and release the lock'
  );

  const workingToBlocked = fakeDrainEffects(root, [first]);

  workingToBlocked.connector.snapshotState = {
    ...workingToBlocked.connector.snapshotState,
    agents: [{ ...workingToBlocked.connector.snapshotState.agents[0], status: 'working' }]
  };

  workingToBlocked.connector.onWait = () => {
    workingToBlocked.connector.snapshotState = {
      ...workingToBlocked.connector.snapshotState,
      agents: [{ ...workingToBlocked.connector.snapshotState.agents[0], status: 'blocked' }]
    };
  };

  await assertRejects(async () => {
    await releaseMergeLane(fixtureReleaseRequest('working-to-blocked'), workingToBlocked.effects);
  }, '"kind":"blocked-after-wait"');

  assert(
    workingToBlocked.connector.promptTargets.length === 0 &&
      !workingToBlocked.connector.events.some((event) => event.startsWith('create-tab:')),
    'expected working-to-blocked transition to stop on the retained pane without resolver fallback'
  );

  const doneMerger = fakeDrainEffects(root, [first]);

  doneMerger.connector.snapshotState = {
    ...doneMerger.connector.snapshotState,
    agents: [{ ...doneMerger.connector.snapshotState.agents[0], status: 'done' }]
  };

  const doneResult = await releaseMergeLane(fixtureReleaseRequest('done-ready'), doneMerger.effects);

  assert(
    doneResult.outcome === 'drained' && doneMerger.connector.promptTargets.join('|') === 'm',
    'expected done merger status to remain dispatch-ready'
  );
}

async function runExplicitPaneDesignationSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const explicitNonMerger = fakeDrainEffects(root, [first]);

  explicitNonMerger.connector.snapshotState = {
    ...explicitNonMerger.connector.snapshotState,
    agents: [
      ...explicitNonMerger.connector.snapshotState.agents,
      {
        runtime: 'claude',
        sessionId: 'incident-session',
        paneId: 'incident-pane',
        tabId: 'incident-tab',
        workspaceId: explicitNonMerger.connector.workspaceId,
        cwd: root,
        status: 'idle'
      }
    ],
    layouts: [
      ...explicitNonMerger.connector.snapshotState.layouts,
      {
        tabId: 'incident-tab',
        workspaceId: explicitNonMerger.connector.workspaceId,
        panes: [{ paneId: 'incident-pane' }]
      }
    ],
    panes: [
      ...explicitNonMerger.connector.snapshotState.panes,
      {
        paneId: 'incident-pane',
        tabId: 'incident-tab',
        workspaceId: explicitNonMerger.connector.workspaceId,
        cwd: root
      }
    ],
    tabs: [
      ...explicitNonMerger.connector.snapshotState.tabs,
      { tabId: 'incident-tab', workspaceId: explicitNonMerger.connector.workspaceId, label: 'ISSUE-MASTER' }
    ]
  };

  const explicitIncidentRequest = {
    ...fixtureDrainRequest('explicit-non-merger'),
    selector: { kind: 'explicit', paneId: 'incident-pane' } as const
  };

  await assertRejects(async () => {
    await drainMergeLane(explicitIncidentRequest, explicitNonMerger.effects);
  }, 'not the designated control-root pane');

  assert(
    explicitNonMerger.connector.promptTargets.length === 0 && explicitNonMerger.released(),
    'expected explicit incident-shaped control pane to fail designation before queue dispatch'
  );
}

async function runLiveLockContentionSelfTests(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const liveReleaseOwner = createMergeLockOwner(
    process.pid,
    new Date().toISOString(),
    root,
    MERGER_TAB_LABEL,
    'release-owner',
    'release-owner-token'
  );

  for (const state of ['busy', 'absent', 'closed'] as const) {
    const contended = fakeDrainEffects(root, [first]);
    contended.connector.snapshotState =
      state === 'busy'
        ? {
            ...contended.connector.snapshotState,
            agents: [{ ...contended.connector.snapshotState.agents[0], status: 'working' }]
          }
        : state === 'absent'
          ? { ...contended.connector.snapshotState, agents: [], layouts: [], panes: [], tabs: [] }
          : { ...contended.connector.snapshotState, agents: [] };
    contended.effects.acquire = () => {
      throw new MergeLockHeldError(path.join(root, 'fake-lock'), liveReleaseOwner);
    };
    const narration: MergeDrainNarrationEvent[] = [];
    contended.effects.narrate = (event) => {
      narration.push(event);
    };
    const result = await releaseMergeLane(fixtureReleaseRequest(`contended-${state}`), contended.effects);
    assert(
      result.outcome === 'lock-held' && contended.connector.events.length === 0 && contended.lockReleases() === 0,
      `expected ${state} topology to settle on the live lock before Herdr access`
    );
    assert(narration.length === 1 && narration[0].event === 'lock-settled', `expected ${state} contention narration`);
  }
}

async function runLockAcquisitionFailureSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const acquisitionFailure = fakeDrainEffects(root, [first]);

  acquisitionFailure.effects.acquire = () => {
    throw new Error('release lock acquisition failed');
  };

  await assertRejects(async () => {
    await releaseMergeLane(fixtureReleaseRequest('acquisition-failure'), acquisitionFailure.effects);
  }, 'release lock acquisition failed');

  assert(
    acquisitionFailure.connector.events.length === 0 && acquisitionFailure.lockReleases() === 0,
    'expected non-contention acquisition failure to propagate without topology access or release'
  );
}

async function runConcurrentFirstUseSelfTest(root: string): Promise<void> {
  const first = fixtureStandalone('first', 1_000);
  const concurrentFirstUse = fakeDrainEffects(root, [first]);

  concurrentFirstUse.connector.snapshotState = {
    ...concurrentFirstUse.connector.snapshotState,
    agents: [],
    layouts: [],
    panes: [],
    tabs: []
  };

  const concurrentResults = await Promise.all([
    releaseMergeLane(fixtureReleaseRequest('concurrent-first'), concurrentFirstUse.effects),
    releaseMergeLane(fixtureReleaseRequest('concurrent-second'), concurrentFirstUse.effects)
  ]);

  assert(
    concurrentResults.filter((result) => result.outcome === 'drained').length === 1 &&
      concurrentResults.filter((result) => result.outcome === 'lock-held').length === 1,
    'expected concurrent first use to choose one release owner'
  );

  assert(
    concurrentFirstUse.connector.events.filter((event) => event.startsWith('create-tab:')).length === 1 &&
      concurrentFirstUse.connector.events.filter((event) => event.startsWith('start-agent:')).length === 1,
    'expected concurrent first use to create and start one dedicated lane'
  );

  assert(
    concurrentFirstUse.connector.events.filter((event) => event.startsWith('prompt:')).length === 1 &&
      concurrentFirstUse.mergedTargets.has(first.target.identity),
    'expected concurrent first use to dispatch the non-empty queue exactly once'
  );

  assert(
    concurrentFirstUse.lockAcquisitions() === 1 && concurrentFirstUse.lockReleases() === 1,
    'expected concurrent first use to release its single acquired lock exactly once'
  );

  assert(
    concurrentFirstUse.lockOwners()[0].mergerId === MERGER_TAB_LABEL,
    'expected auto selection to use the stable merger designation in lock metadata'
  );

  assert(
    concurrentFirstUse.connector.events.indexOf('acquire') < concurrentFirstUse.connector.events.indexOf('snapshot') &&
      concurrentFirstUse.connector.events.indexOf('snapshot') <
        concurrentFirstUse.connector.events.findIndex((event) => event.startsWith('create-tab:')),
    'expected lock acquisition before topology reads and mutation'
  );
}

async function runTopologyFailureSelfTest(root: string): Promise<void> {
  const topologyFailure = fakeDrainEffects(root, []);

  topologyFailure.connector.snapshotState = { ...topologyFailure.connector.snapshotState, agents: [] };

  topologyFailure.connector.startFailure = new Error('release topology start failed');

  await assertRejects(async () => {
    await releaseMergeLane(fixtureReleaseRequest('topology-failure'), topologyFailure.effects);
  }, 'release topology start failed');

  assert(
    topologyFailure.lockAcquisitions() === 1 && topologyFailure.lockReleases() === 1,
    'expected topology failure to release the acquired lock exactly once'
  );
}

export async function runReleaseSelfTests(root: string): Promise<void> {
  await runBusyMergerSelfTests(root);
  await runBlockedAndDoneMergerSelfTests(root);
  await runExplicitPaneDesignationSelfTest(root);
  await runLiveLockContentionSelfTests(root);
  await runLockAcquisitionFailureSelfTest(root);
  await runConcurrentFirstUseSelfTest(root);
  await runTopologyFailureSelfTest(root);
}
