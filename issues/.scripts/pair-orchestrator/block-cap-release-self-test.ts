#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { OperationalState } from './connector-contract';
import type { DiscoveredPair } from './pair-discovery';
import { runPairIteration } from './pair-iteration';
import { benchResumeFingerprintFromAdopted, type BenchRecord } from './postcondition-policy';
import { validateTemplates } from './prompt-templates';
import { createOperationalState } from './reconciliation-scheduler';
import {
  completeArtifactSources,
  openedBlockFixture,
  resolvedBlockFixture,
  statusFixtureV3,
  templateConfig
} from './self-test-fixtures';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import {
  consumePendingWakeToken,
  pendingWakeDirectory,
  publishBlockCapReleaseRequest,
  recordBlockCapReleases
} from './session-lock';
import { assert, assertRejects } from './test-harness';
import { wakeRootRuntime } from './wake-actions';
import { createDispatchingIterationConnector } from './wip-queue-self-test';

const TARGET = 'series:series:sample';
const SIBLING_TARGET = 'issue:sibling';
const RELEASE_ROOTS =
  process.platform === 'win32'
    ? { control: 'd:\\repo', published: 'D:\\Repo', other: 'D:\\other-repo' }
    : { control: '/repo', published: '/repo', other: '/other-repo' };
const EXECUTE_RECORDS = {
  'implementation.position.a': 'complete',
  'implementation.position.b': 'complete',
  'implementation.synthesize': 'complete'
} as const;

function unrelatedBench(resume: BenchRecord['resume']): BenchRecord {
  return {
    key: 'unrelated',
    resume,
    kind: 'error',
    headAtBench: 'head',
    retryable: false,
    benchedAt: 0,
    retries: 0
  };
}

function setCleanLedger(state: DeliveryFixtureState): void {
  state.status = statusFixtureV3(
    'implementation.execute',
    [
      openedBlockFixture('block-1', { kind: 'consult-round', route_target: 'implementation' }),
      resolvedBlockFixture('block-1', 'implementation.execute'),
      openedBlockFixture('block-2', { kind: 'consult-round', route_target: 'implementation' }),
      resolvedBlockFixture('block-2', 'implementation.execute')
    ],
    undefined,
    EXECUTE_RECORDS
  );
}

function setFreshBlocks(state: DeliveryFixtureState): void {
  state.status = statusFixtureV3(
    'implementation.execute',
    [
      openedBlockFixture('block-3', { kind: 'consult-round', route_target: 'implementation' }),
      openedBlockFixture('block-4', { kind: 'consult-round', route_target: 'implementation' })
    ],
    undefined,
    EXECUTE_RECORDS
  );
}

async function publishRelease(operational: OperationalState, controlRoot: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[99, 'start-99']])
  };
  const effects = memoryLockEffects('D:\\repo', 99, store);
  await publishBlockCapReleaseRequest('fixture-lock', { controlRoot, targetKey: TARGET }, effects);
  recordBlockCapReleases(operational, await consumePendingWakeToken('fixture-lock', effects));
}

export async function runBlockCapReleaseIterationSelfTest(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), c_fix_loop_cap: 2 };
  const cappedStatus = statusFixtureV3(
    'implementation.execute',
    [openedBlockFixture('block-2', { kind: 'consult-round', route_target: 'implementation' })],
    undefined,
    EXECUTE_RECORDS
  );
  const state: DeliveryFixtureState = {
    phase: 'I-ready',
    status: cappedStatus,
    artifacts: completeArtifactSources()
  };
  const adopted = adoptedPairFixture(pair, 'I-ready', cappedStatus);
  const logs: string[] = [];
  const notifications: string[] = [];
  const effects = {
    ...deliveryFixtureEffects(state, config),
    log: (message: string): void => void logs.push(message)
  };
  const submits: string[] = [];
  const connector = createDispatchingIterationConnector(pair, submits, notifications);
  const wakeOperational = createOperationalState();
  const operational = wakeRootRuntime(RELEASE_ROOTS.control, new Map(), wakeOperational).operational;
  const otherRootOperational = wakeRootRuntime(RELEASE_ROOTS.other, new Map(), wakeOperational).operational;
  operational.blockCounters.set(TARGET, { seenIds: new Set(['block-1']), count: 1, cap: 2 });
  operational.blockCounters.set(SIBLING_TARGET, { seenIds: new Set(['sibling-1', 'sibling-2']), count: 2, cap: 2 });
  otherRootOperational.blockCounters.set(TARGET, { seenIds: new Set(['block-1', 'block-2']), count: 2, cap: 2 });
  const run = (execRoot = RELEASE_ROOTS.control, currentOperational = operational): Promise<string> =>
    runPairIteration(
      adopted,
      config,
      validateTemplates(config),
      {
        execRoot,
        workspaceId: 'workspace-1',
        once: true,
        pauseFilePath: 'pause.flag'
      },
      connector,
      effects,
      currentOperational
    );

  assert((await run()) === 'stop', 'expected the second distinct block to reach the cap');
  assert(operational.benched.get(pair.tabId)?.blockCap === true, 'expected a marked block-cap bench');
  operational.benched.set('sibling-tab', unrelatedBench(benchResumeFingerprintFromAdopted(adopted)));

  setCleanLedger(state);
  await publishRelease(wakeOperational, RELEASE_ROOTS.published);
  assert(
    (await run(RELEASE_ROOTS.other, otherRootOperational)) === 'stop' &&
      otherRootOperational.blockCounters.get(TARGET)?.count === 2,
    'expected the same target key in another control root to remain capped'
  );
  await run();
  assert(submits.length > 0, 'expected a clean-ledger capped target to dispatch after release without restart');
  assert(operational.blockCounters.get(TARGET)?.count === 0, 'expected release to reset the target counter');
  assert(
    operational.blockCounters.get(SIBLING_TARGET)?.count === 2 && operational.benched.has('sibling-tab'),
    'expected sibling counter and unrelated bench isolation'
  );
  assert(
    logs.filter((message) => message.includes('Block cap released for')).length === 1 &&
      notifications.filter((title) => title.startsWith('Block cap released:')).length === 1,
    'expected one release narration and notification'
  );
  const capNotificationCountAfterRelease = notifications.filter((title) =>
    title.startsWith('Block cap reached:')
  ).length;

  operational.benched.delete(pair.tabId);
  setFreshBlocks(state);
  assert((await run()) === 'stop', 'expected cap-many new ids to stop the released target again');
  assert(operational.benched.get(pair.tabId)?.blockCap === true, 'expected the released target to re-cap');
  assert(
    logs.filter((message) => message.includes('Block cap released for')).length === 1 &&
      notifications.filter((title) => title.startsWith('Block cap reached:')).length ===
        capNotificationCountAfterRelease + 1,
    'expected repeated polling not to repeat release narration and the released target to announce its re-cap'
  );
}

export async function runBlockCapReleaseRequestSelfTests(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[751, 'start-751']])
  };
  const effects = memoryLockEffects(root, 751, store);
  assert(
    (await publishBlockCapReleaseRequest('fixture-lock', { controlRoot: root, targetKey: 'issue:sample' }, effects)) &&
      !(await publishBlockCapReleaseRequest('fixture-lock', { controlRoot: root, targetKey: 'issue:sample' }, effects)),
    'expected duplicate issue release publication to be idempotent'
  );
  await publishBlockCapReleaseRequest('fixture-lock', { controlRoot: root, targetKey: 'series:roadmap:leaf' }, effects);
  const consumed = await consumePendingWakeToken('fixture-lock', effects);
  assert(
    consumed.blockCapReleases.length === 2 &&
      consumed.blockCapReleases.some(
        (request) => request.controlRoot === root && request.targetKey === 'issue:sample'
      ) &&
      consumed.blockCapReleases.some(
        (request) => request.controlRoot === root && request.targetKey === 'series:roadmap:leaf'
      ),
    'expected issue and series release targets to round-trip without collision'
  );
  assert(
    (await consumePendingWakeToken('fixture-lock', effects)).blockCapReleases.length === 0,
    'expected release requests to be consumed exactly once'
  );
  await runMalformedRequestSelfTests(root);
}

async function runMalformedRequestSelfTests(root: string): Promise<void> {
  for (const [name, raw] of [
    ['malformed', `{"kind":"block-cap-release","controlRoot":${JSON.stringify(root)}}\n`],
    [
      'extra-key',
      `{"kind":"block-cap-release","controlRoot":${JSON.stringify(root)},"targetKey":"issue:sample","extra":true}\n`
    ]
  ] as const) {
    const store: MemoryLockStore = {
      directories: new Set(),
      files: new Map(),
      processStartedAt: new Map([[752, 'start-752']])
    };
    const effects = memoryLockEffects(path.join(root, name), 752, store);
    const directory = pendingWakeDirectory('fixture-lock');
    store.directories.add(directory);
    store.files.set(path.join(directory, `${name}.json`), raw);
    await assertRejects(
      async () => {
        await consumePendingWakeToken('fixture-lock', effects);
      },
      name === 'malformed' ? 'targetKey' : 'unexpected key(s)'
    );
  }
}
