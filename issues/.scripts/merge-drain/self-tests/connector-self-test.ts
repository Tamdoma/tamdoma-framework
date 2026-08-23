#!/usr/bin/env bun

import * as path from 'path';
import { MERGER_AGENT_RUNTIME, MERGER_TAB_LABEL } from '../herdr-boundaries';
import { HerdrTransportError, provisionDedicatedMerger, resolveDedicatedMerger, retryHerdr } from '../merger-selection';
import type { SpawnResult } from '../repository-effects';
import { assert, assertRejects, createSpawnHerdrConnector } from '../repository-effects';
import { FakeConnector } from '../pure-self-tests';
import { fakeDrainEffects, resolveFakeMerger } from '../merge-drain-fixtures';
import { runGlobalMergerDiscoverySelfTest } from './fixture';

async function runInjectedConnectorSelfTest(root: string): Promise<void> {
  const spawnedCommands: string[] = [];

  const injectedConnector = createSpawnHerdrConnector(
    'C:\\Tools\\herdr-preview.exe',
    (command, args): Promise<SpawnResult> => {
      spawnedCommands.push([command, ...args].join(' '));
      if (args[0]?.endsWith('launch-agent.ts') === true) {
        return Promise.resolve({
          status: 0,
          stdout: JSON.stringify({ pane_id: 'm', kind: 'claude', path: 'typed' }),
          stderr: 'agent_pane_busy'
        });
      }
      return Promise.resolve({
        status: 0,
        stdout: JSON.stringify({
          id: 'fixture',
          result: {
            type: 'session_snapshot',
            snapshot: { protocol: 17, version: 'fixture', agents: [], panes: [], tabs: [], layouts: [] }
          }
        }),
        stderr: ''
      });
    },
    'workspace-merge'
  );

  await injectedConnector.snapshot();

  await injectedConnector.createTab(root, MERGER_TAB_LABEL);

  await injectedConnector.closeTab('tab-close');

  await injectedConnector.startAgent('m', 1_000, ['--model', 'claude-opus-5[1m]', '--effort', 'medium']);

  assert(
    spawnedCommands[0].startsWith('C:\\Tools\\herdr-preview.exe api snapshot') &&
      spawnedCommands[1].includes('tab create --workspace workspace-merge') &&
      spawnedCommands[2].endsWith('tab close tab-close') &&
      spawnedCommands[3].includes('launch-agent.ts m claude -- --model claude-opus-5[1m] --effort medium') &&
      spawnedCommands.length === 4,
    `expected connector factory to use one launcher subprocess without a busy retry, got ${spawnedCommands.join('|')}`
  );

  let failedLauncherAttempts = 0;
  const failedConnector = createSpawnHerdrConnector(
    'herdr',
    (_command, args): Promise<SpawnResult> => {
      if (args[0]?.endsWith('launch-agent.ts') !== true) throw new Error(`Unexpected command ${args.join(' ')}`);
      failedLauncherAttempts += 1;
      return Promise.resolve({ status: 2, stdout: 'launcher-out', stderr: 'launcher-error' });
    },
    'workspace-merge'
  );
  const retryFixture = fakeDrainEffects(root, []);
  const retryEffects = { ...retryFixture.effects, connector: failedConnector };
  await assertRejects(async () => {
    await retryHerdr(() => failedConnector.startAgent('m', 1_000, ['--model', 'claude-opus-5[1m]']), retryEffects);
  }, 'launcher-error');
  assert(
    failedLauncherAttempts === 2 &&
      retryFixture.warnings.length === 1 &&
      retryFixture.warnings[0].target === 'm' &&
      retryFixture.warnings[0].status === 2 &&
      retryFixture.warnings[0].stdout === 'launcher-out' &&
      retryFixture.warnings[0].stderr === 'launcher-error',
    'expected launcher transport failure to warn with full context, retry once, and raise the final failure'
  );

  const closeFailure = createSpawnHerdrConnector(
    'herdr',
    (): Promise<SpawnResult> => Promise.resolve({ status: 2, stdout: 'close-out', stderr: 'close-error' }),
    'workspace-merge'
  );
  await assertRejects(() => closeFailure.closeTab('tab-failed'), '"command":["herdr","tab","close","tab-failed"]');
  await assertRejects(() => closeFailure.closeTab('tab-failed'), '"stdout":"close-out","stderr":"close-error"');
}

async function runExistingMergerSelfTests(root: string): Promise<void> {
  const dedicated = new FakeConnector(root);

  const healthy = await provisionDedicatedMerger(root, fakeDrainEffects(root, []).effects, 1_000);

  assert(healthy.kind === 'already-healthy' && healthy.merger.paneId === 'm', 'expected healthy provision result');

  await runAmbiguousMergerSelfTest(root);

  const reusedMerger = await resolveFakeMerger(root, dedicated);

  assert(
    reusedMerger.paneId === 'm' && !dedicated.events.some((event) => event.startsWith('create-tab:')),
    'expected dedicated merger reuse without creation'
  );

  const localWithForeign = new FakeConnector(root);

  localWithForeign.snapshotState = {
    ...localWithForeign.snapshotState,
    agents: [
      ...localWithForeign.snapshotState.agents,
      {
        runtime: 'claude',
        sessionId: 'foreign-session',
        paneId: 'foreign-pane',
        tabId: 'foreign-tab',
        workspaceId: localWithForeign.workspaceId,
        cwd: path.join(root, 'foreign'),
        status: 'idle'
      }
    ],
    layouts: [
      ...localWithForeign.snapshotState.layouts,
      { tabId: 'foreign-tab', workspaceId: localWithForeign.workspaceId, panes: [{ paneId: 'foreign-pane' }] }
    ],
    panes: [
      ...localWithForeign.snapshotState.panes,
      {
        paneId: 'foreign-pane',
        tabId: 'foreign-tab',
        workspaceId: localWithForeign.workspaceId,
        cwd: path.join(root, 'foreign')
      }
    ],
    tabs: [
      ...localWithForeign.snapshotState.tabs,
      { tabId: 'foreign-tab', workspaceId: localWithForeign.workspaceId, label: MERGER_TAB_LABEL }
    ]
  };

  const scopedMerger = await resolveFakeMerger(root, localWithForeign);

  assert(
    scopedMerger.paneId === 'm' && !localWithForeign.events.some((event) => event.includes('foreign-pane')),
    'expected foreign same-label lane to be ignored during local reuse'
  );

  const foreignWorkspace = new FakeConnector(root);

  foreignWorkspace.snapshotState = {
    ...foreignWorkspace.snapshotState,
    layouts: [
      ...foreignWorkspace.snapshotState.layouts,
      { tabId: 'tab-foreign-ws', workspaceId: 'workspace-other', panes: [{ paneId: 'foreign-ws-pane' }] }
    ],
    panes: [
      ...foreignWorkspace.snapshotState.panes,
      { paneId: 'foreign-ws-pane', tabId: 'tab-foreign-ws', workspaceId: 'workspace-other', cwd: root }
    ],
    tabs: [
      ...foreignWorkspace.snapshotState.tabs,
      { tabId: 'tab-foreign-ws', workspaceId: 'workspace-other', label: MERGER_TAB_LABEL }
    ]
  };

  const workspaceScopedMerger = await resolveFakeMerger(root, foreignWorkspace);

  assert(
    workspaceScopedMerger.paneId === 'm' && !foreignWorkspace.events.some((event) => event.includes('foreign-ws-pane')),
    'expected a merger-labeled tab in a foreign workspace at the same control root to be invisible to selection'
  );

  const staleLocalPane = new FakeConnector(root);

  staleLocalPane.snapshotState = { ...staleLocalPane.snapshotState, panes: [] };

  await assertRejects(async () => {
    await resolveFakeMerger(root, staleLocalPane);
  }, 'pane-count');

  assert(
    !staleLocalPane.events.some((event) => event.startsWith('create-tab:') || event.startsWith('start-agent:')),
    'expected registered local merger evidence with stale pane topology to fail closed without duplicate creation or start'
  );
}

async function runAmbiguousMergerSelfTest(root: string): Promise<void> {
  const ambiguous = new FakeConnector(root);
  ambiguous.snapshotState = {
    ...ambiguous.snapshotState,
    tabs: [
      ...ambiguous.snapshotState.tabs,
      { tabId: 'tab-merge-2', workspaceId: ambiguous.workspaceId, label: MERGER_TAB_LABEL }
    ],
    panes: [
      ...ambiguous.snapshotState.panes,
      { paneId: 'm2', tabId: 'tab-merge-2', workspaceId: ambiguous.workspaceId, cwd: root }
    ]
  };
  const ambiguousEffects = { ...fakeDrainEffects(root, []).effects, connector: ambiguous };
  await assertRejects(async () => {
    await provisionDedicatedMerger(root, ambiguousEffects, 1_000);
  }, 'tab-count');
  assert(
    !ambiguous.events.some((event) => event.startsWith('create-tab:') || event.startsWith('start-agent:')),
    'expected ambiguous merger tabs to fail without mutation'
  );
}

async function runMergerCreationSelfTests(root: string): Promise<void> {
  const foreignOnly = new FakeConnector(root);

  foreignOnly.snapshotState = {
    ...foreignOnly.snapshotState,
    agents: [],
    layouts: [{ tabId: 'foreign-tab', workspaceId: foreignOnly.workspaceId, panes: [{ paneId: 'foreign-pane' }] }],
    panes: [
      {
        paneId: 'foreign-pane',
        tabId: 'foreign-tab',
        workspaceId: foreignOnly.workspaceId,
        cwd: path.join(root, 'foreign')
      }
    ],
    tabs: [{ tabId: 'foreign-tab', workspaceId: foreignOnly.workspaceId, label: MERGER_TAB_LABEL }]
  };

  const createdBesideForeign = await resolveFakeMerger(root, foreignOnly);

  assert(
    createdBesideForeign.paneId === 'm' &&
      foreignOnly.snapshotState.tabs.some((tab) => tab.tabId === 'foreign-tab') &&
      !foreignOnly.events.includes('start-agent:foreign-pane'),
    'expected local creation without mutating a foreign same-label lane'
  );

  const missingDedicated = new FakeConnector(root);

  missingDedicated.snapshotState = { ...missingDedicated.snapshotState, tabs: [], layouts: [], panes: [], agents: [] };

  const missingEffects = { ...fakeDrainEffects(root, []).effects, connector: missingDedicated };
  const created = await provisionDedicatedMerger(root, missingEffects, 1_000);
  const createdMerger = created.merger;

  assert(
    created.kind === 'repaired' &&
      createdMerger.runtime === 'claude' &&
      missingDedicated.events.includes(`create-tab:${MERGER_TAB_LABEL}:${root}`) &&
      missingDedicated.events.includes('start-agent:m'),
    'expected absent dedicated merger to be created and started'
  );
}

async function runMergerRetrySelfTests(root: string): Promise<void> {
  const topologyRetry = fakeDrainEffects(root, []);

  topologyRetry.connector.snapshotFailures = 1;

  const retriedMerger = await resolveDedicatedMerger(root, topologyRetry.effects, 1_000);

  assert(
    retriedMerger.paneId === 'm' &&
      topologyRetry.warnings.length === 1 &&
      topologyRetry.connector.events.filter((event) => event === 'snapshot').length === 2,
    'expected topology transport to warn, retry exactly once, and preserve full resolver validation'
  );

  const closedDedicated = new FakeConnector(root);

  closedDedicated.snapshotState = { ...closedDedicated.snapshotState, agents: [] };

  const closedEffects = { ...fakeDrainEffects(root, []).effects, connector: closedDedicated };
  const restarted = await provisionDedicatedMerger(root, closedEffects, 1_000);
  const rebuiltMerger = restarted.merger;

  assert(
    restarted.kind === 'repaired' &&
      rebuiltMerger.paneId === 'm' &&
      closedDedicated.events.includes('start-agent:m') &&
      !closedDedicated.events.some((event) => event.startsWith('create-tab:')),
    'expected closed dedicated merger to restart in its existing pane'
  );

  const startFailure = new FakeConnector(root);

  startFailure.snapshotState = { ...startFailure.snapshotState, agents: [] };

  startFailure.startFailure = new Error('agent start failed');

  await assertRejects(async () => {
    await resolveFakeMerger(root, startFailure);
  }, 'agent start failed');

  assert(
    startFailure.events.filter((event) => event === 'start-agent:m').length === 1,
    'expected semantic start failure not to retry'
  );

  await runStartTransportFailureSelfTest(root);
}

async function runStartTransportFailureSelfTest(root: string): Promise<void> {
  const startTransportFailure = fakeDrainEffects(root, []);

  startTransportFailure.connector.snapshotState = { ...startTransportFailure.connector.snapshotState, agents: [] };

  startTransportFailure.connector.startFailure = new HerdrTransportError({
    command: ['herdr', 'agent', 'start'],
    target: 'm',
    status: 2,
    stdout: 'start-out',
    stderr: 'start-error'
  });

  let nowMs = 0;
  const failureEffects = {
    ...startTransportFailure.effects,
    now: (): number => {
      nowMs += 5;
      return nowMs;
    }
  };
  let launchError: Error | null = null;
  try {
    await resolveDedicatedMerger(root, failureEffects, 1_000);
  } catch (error) {
    launchError = error as Error;
  }

  assert(
    startTransportFailure.connector.events.filter((event) => event === 'start-agent:m').length === 2,
    'expected two start attempts'
  );
  assert(startTransportFailure.warnings.length === 1, 'expected one structured retry warning');
  assert(launchError?.message.includes('"kind":"agent-launch-failure"') === true, 'expected launch evidence kind');
  assert(launchError.message.includes('"attempts":2'), 'expected launch attempt evidence');
  assert(launchError.message.includes('"elapsedMs":5'), 'expected launch elapsed-time evidence');
  assert(launchError.message.includes('"command":["herdr","agent","start"]'), 'expected launch command evidence');
  assert(launchError.message.includes('"target":"m"'), 'expected launch target evidence');
  assert(launchError.message.includes('"status":2'), 'expected launch status evidence');
  assert(launchError.message.includes('"stdout":"start-out"'), 'expected launch stdout evidence');
  assert(launchError.message.includes('"stderr":"start-error"'), 'expected launch stderr evidence');
  assert(launchError.cause === startTransportFailure.connector.startFailure, 'expected launch failure cause');
}

async function runRegistrationSelfTests(root: string): Promise<void> {
  const registrationTimeout = new FakeConnector(root);

  registrationTimeout.snapshotState = { ...registrationTimeout.snapshotState, agents: [] };

  registrationTimeout.startRegistration = () => {};

  await assertRejects(
    async () => {
      await resolveFakeMerger(root, registrationTimeout);
    },
    `"kind":"registration-timeout","paneId":"m","label":"${MERGER_TAB_LABEL}","runtime":"${MERGER_AGENT_RUNTIME}","workspaceId":"workspace-merge","controlRoot":"${root.replace(/\\/g, '\\\\')}"`
  );

  const delayedRegistration = new FakeConnector(root);

  delayedRegistration.snapshotState = { ...delayedRegistration.snapshotState, agents: [] };

  delayedRegistration.startRegistration = () => {};

  delayedRegistration.onSleep = () => {
    delayedRegistration.registerAgent('m');
  };

  const delayedMerger = await resolveFakeMerger(root, delayedRegistration);

  assert(
    delayedMerger.paneId === 'm' && delayedRegistration.events.filter((event) => event === 'snapshot').length === 3,
    'expected bounded registration polling to retain and validate the newly registered pane'
  );

  const disappearedTab = new FakeConnector(root);

  disappearedTab.snapshotState = { ...disappearedTab.snapshotState, agents: [] };

  disappearedTab.startRegistration = () => {
    disappearedTab.snapshotState = { ...disappearedTab.snapshotState, agents: [], layouts: [], panes: [], tabs: [] };
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, disappearedTab);
  }, 'missing-after-mutation');
}

async function runTopologyValidationSelfTests(root: string): Promise<void> {
  const duplicateTabs = new FakeConnector(root);

  duplicateTabs.snapshotState = {
    ...duplicateTabs.snapshotState,
    tabs: [
      ...duplicateTabs.snapshotState.tabs,
      { tabId: 'tab-duplicate', workspaceId: duplicateTabs.workspaceId, label: MERGER_TAB_LABEL }
    ],
    layouts: [
      ...duplicateTabs.snapshotState.layouts,
      { tabId: 'tab-duplicate', workspaceId: duplicateTabs.workspaceId, panes: [{ paneId: 'pane-duplicate' }] }
    ],
    panes: [
      ...duplicateTabs.snapshotState.panes,
      { paneId: 'pane-duplicate', tabId: 'tab-duplicate', workspaceId: duplicateTabs.workspaceId, cwd: root }
    ]
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, duplicateTabs);
  }, 'at most one control-root merger tab');

  const pairShaped = new FakeConnector(root);

  pairShaped.snapshotState = {
    ...pairShaped.snapshotState,
    layouts: [{ tabId: 'tab-merge', workspaceId: 'workspace-merge', panes: [{ paneId: 'm' }, { paneId: 'pair-b' }] }]
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, pairShaped);
  }, 'exactly one merger pane');

  const missingLayout = new FakeConnector(root);

  missingLayout.snapshotState = { ...missingLayout.snapshotState, layouts: [] };

  await assertRejects(async () => {
    await resolveFakeMerger(root, missingLayout);
  }, 'layout-count');

  const duplicateLayout = new FakeConnector(root);

  duplicateLayout.snapshotState = {
    ...duplicateLayout.snapshotState,
    layouts: [...duplicateLayout.snapshotState.layouts, duplicateLayout.snapshotState.layouts[0]]
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, duplicateLayout);
  }, 'layout-count');
}

async function runIdentityValidationSelfTests(root: string): Promise<void> {
  const wrongRuntime = new FakeConnector(root);

  wrongRuntime.snapshotState = {
    ...wrongRuntime.snapshotState,
    agents: [
      {
        runtime: 'pi',
        sessionId: 'fixture-session',
        paneId: 'm',
        tabId: 'tab-merge',
        workspaceId: 'workspace-merge',
        cwd: root,
        status: 'idle'
      }
    ]
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, wrongRuntime);
  }, 'Unexpected merger runtime');

  const wrongCwd = new FakeConnector(root);

  wrongCwd.snapshotState = {
    ...wrongCwd.snapshotState,
    agents: [{ ...wrongCwd.snapshotState.agents[0], cwd: path.join(root, 'other') }]
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, wrongCwd);
  }, 'Merger cwd mismatch');

  const wrongWorkspace = new FakeConnector(root);

  wrongWorkspace.snapshotState = {
    ...wrongWorkspace.snapshotState,
    agents: [{ ...wrongWorkspace.snapshotState.agents[0], workspaceId: 'other-workspace' }]
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, wrongWorkspace);
  }, 'Merger agent workspace mismatch');
}

async function runSessionValidationSelfTests(root: string): Promise<void> {
  const emptyReuseSession = new FakeConnector(root);

  emptyReuseSession.snapshotState = {
    ...emptyReuseSession.snapshotState,
    agents: [{ ...emptyReuseSession.snapshotState.agents[0], sessionId: '' }]
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, emptyReuseSession);
  }, 'agent-session');

  assert(
    !emptyReuseSession.events.some((event) => event.startsWith('create-tab:') || event.startsWith('start-agent:')),
    'expected empty reused merger session to fail closed'
  );

  const emptySpawnSession = new FakeConnector(root);

  emptySpawnSession.snapshotState = {
    ...emptySpawnSession.snapshotState,
    tabs: [],
    layouts: [],
    panes: [],
    agents: []
  };

  emptySpawnSession.startRegistration = (paneId) => {
    emptySpawnSession.registerAgent(paneId);
    emptySpawnSession.snapshotState = {
      ...emptySpawnSession.snapshotState,
      agents: [{ ...emptySpawnSession.snapshotState.agents[0], sessionId: '' }]
    };
  };

  await assertRejects(async () => {
    await resolveFakeMerger(root, emptySpawnSession);
  }, 'agent-session');

  assert(
    emptySpawnSession.events.filter((event) => event.startsWith('create-tab:')).length === 1 &&
      emptySpawnSession.events.filter((event) => event.startsWith('start-agent:')).length === 1,
    'expected empty spawned merger session to fail without fallback creation or start'
  );

  const busyAgent = new FakeConnector(root);

  busyAgent.snapshotState = {
    ...busyAgent.snapshotState,
    agents: [
      {
        runtime: 'claude',
        sessionId: 'fixture-session',
        paneId: 'm',
        tabId: 'tab-merge',
        workspaceId: 'workspace-merge',
        cwd: root,
        status: 'working'
      }
    ]
  };

  const resolvedBusyAgent = await resolveFakeMerger(root, busyAgent);

  assert(
    resolvedBusyAgent.status === 'working' && busyAgent.events.join('|') === 'snapshot',
    'expected working merger identity to be retained for bounded readiness waiting'
  );
}

export async function runConnectorSelfTests(root: string): Promise<void> {
  await runInjectedConnectorSelfTest(root);
  runGlobalMergerDiscoverySelfTest(root);
  await runExistingMergerSelfTests(root);
  await runMergerCreationSelfTests(root);
  await runMergerRetrySelfTests(root);
  await runRegistrationSelfTests(root);
  await runTopologyValidationSelfTests(root);
  await runIdentityValidationSelfTests(root);
  await runSessionValidationSelfTests(root);
}
