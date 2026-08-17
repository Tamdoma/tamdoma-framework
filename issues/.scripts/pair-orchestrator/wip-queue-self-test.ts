#!/usr/bin/env bun

import * as fs from 'fs';
import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart, EndObservation, StartObservation } from './adoption-lock-policy';
import type { AgentStatus, SessionSnapshot } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { WatchHostOptions } from './iteration-context';
import { implementationFootprint } from './implementation-footprint';
import { releaseImplementationFootprint, writeImplementationFootprint } from './implementation-footprint-store';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { pairSnapshotFixture } from './endpoint-self-test-fixtures';
import { runPairIteration } from './pair-iteration';
import type { StartedDelivery } from './postcondition-policy';
import { validateTemplates } from './prompt-templates';
import { createOperationalState } from './reconciliation-scheduler';
import { completeArtifactSources, statusFixture, templateConfig } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

// Two issues whose implementations overlap. The owner is already repairing inside
// `pair-orchestrator`; the second issue reaches `implementation.execute` and must queue behind it
// with the narration the plan states, then dispatch once the owner's footprint is released.

const OWNER_TARGET = 'issue:owner';

const CONTESTED_PATH = 'issues/.scripts/pair-orchestrator/dispatch.ts';

const OVERLAPPING_PLAN = [
  '# Implementation Plan',
  '',
  '## Concrete Target Surfaces',
  '',
  `- \`${CONTESTED_PATH}\` - the dispatch path both issues edit.`,
  ''
].join('\n');

const EXECUTE_RECORDS = {
  'implementation.position.a': 'complete',
  'implementation.position.b': 'complete',
  'implementation.synthesize': 'complete'
} as const;

function fixtureEffects(state: DeliveryFixtureState, config: IssuesOrchestrator): HostEffects {
  const base = deliveryFixtureEffects(state, config);
  return {
    ...base,
    // The fixture repository holds the plan and the surface it names; nothing else resolves, which
    // is what keeps the derivation honest about what exists.
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve(filePath.endsWith('.md') || filePath.replace(/\\/g, '/').endsWith(CONTESTED_PATH))
  };
}

export function createDispatchingIterationConnector(
  pair: DiscoveredPair,
  submits: string[],
  notifications: string[] = []
): HerdrConnector {
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => pairSnapshotFixture(pair)),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        submits.push(pane.paneId);
        return submittedPromptFixture(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({ kind: 'started', started: startedDeliveryFixture(pending) })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => ({ kind: 'ended', ended: observedEndFixture(started) })),
    notify: (title: string): Promise<void> => Promise.resolve().then(() => void notifications.push(title))
  });
}

function submitCount(submits: readonly string[]): number {
  return submits.length;
}

export async function runWipQueueIterationSelfTest(root: string, pair: DiscoveredPair): Promise<void> {
  fs.mkdirSync(root, { recursive: true });
  writeImplementationFootprint({
    controlRoot: root,
    footprint: implementationFootprint({
      targetKey: OWNER_TARGET,
      origin: 'worktree-diff',
      planFingerprint: 'owner-plan',
      phase: 'C-fix',
      nextStep: 'repair.execute',
      paths: [CONTESTED_PATH],
      separations: [],
      recordedAt: '2026-08-10T00:00:00.000Z'
    })
  });
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const status = statusFixture('implementation.execute', undefined, EXECUTE_RECORDS);
  const state: DeliveryFixtureState = {
    phase: 'I-ready',
    status,
    artifacts: { ...completeArtifactSources(), implementationPlan: OVERLAPPING_PLAN }
  };
  const submits: string[] = [];
  const logs: string[] = [];
  const effects = fixtureEffects(state, config);
  const operational = createOperationalState();
  const options: WatchHostOptions = {
    execRoot: root,
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'p.flag'
  };
  const adopted = adoptedPairFixture(pair, 'I-ready', status);
  const run = (): Promise<string> =>
    runPairIteration(
      adopted,
      config,
      validateTemplates(config),
      options,
      createDispatchingIterationConnector(pair, submits),
      { ...effects, log: (message: string): void => void logs.push(message) },
      operational
    );

  const queued = await run();
  assert(queued === 'stop', `expected the overlapping execute to queue, got ${queued}`);
  assert(submitCount(submits) === 0, 'expected a queued pass to touch no pane');
  const bench = operational.benched.get(pair.tabId);
  assert(bench?.wipOwner === OWNER_TARGET, `expected the bench to name the owner, got ${JSON.stringify(bench)}`);
  assert(
    logs.some((message) =>
      message.includes(`implementation queued: shared pair-orchestrator footprint is active in ${OWNER_TARGET}`)
    ),
    `expected the plan's narration, got ${logs.join('|')}`
  );
  assert(
    logs.some((message) => message.includes(`resumes when ${OWNER_TARGET} releases its footprint`)),
    'expected the bench to state a resume condition tied to the owner release'
  );

  const held = await run();
  assert(
    held === 'idle' && submitCount(submits) === 0,
    `expected the queue to hold while the owner works, got ${held}`
  );

  releaseImplementationFootprint({ controlRoot: root, targetKey: OWNER_TARGET, now: '2026-08-10T01:00:00.000Z' });
  await run();
  assert(
    logs.some((message) => message.includes(`${OWNER_TARGET} released its footprint; resuming`)),
    'expected the release to narrate a resume'
  );
  assert(submitCount(submits) > 0, 'expected the released queue to reach the pane it was holding off');
  assert(
    operational.benched.get(pair.tabId)?.wipOwner === undefined,
    'expected the queued bench record to be retired on release'
  );
}
