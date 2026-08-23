import * as fs from 'node:fs';
import * as path from 'node:path';
import { MergerResolutionError, type MergeQueueSummary } from '../merge-drain';
import { createMergeLockOwner } from '../merge-drain';
import { fakeDrainEffects } from '../merge-drain/merge-drain-fixtures';
import { FakeConnector } from '../merge-drain/pure-self-tests';
import { writeSessionDeclaration } from '../issue-master/session-registry-persistence';
import type { ClaimantProcess, SessionDeclaration } from '../issue-master/session-registry-model';
import type { ReleaseLaunch } from './adoption-lock-policy';
import type { DedicatedMergerOwnershipResult, HostEffects } from './connector-contract';
import type { RepositoryReconciliationRequest } from './reconciliation-contract';
import { createOperationalState, reconcileRepositoryOnce } from './reconciliation-scheduler';
import { reconcileDedicatedMergerOwnership } from './node-effects';
import { assert } from './test-harness';
import { mergeQueueSummaryFixture } from './watch-supervisor-self-test';

function mergerHealthKind(
  operational: ReturnType<typeof createOperationalState>
): ReturnType<typeof createOperationalState>['mergerHealth']['kind'] {
  return operational.mergerHealth.kind;
}

export function healthyMerger(
  kind: Extract<DedicatedMergerOwnershipResult, { merger: object }>['kind'] = 'healthy'
): DedicatedMergerOwnershipResult {
  return {
    kind,
    merger: {
      runtime: 'claude',
      sessionId: 'merger-session',
      paneId: 'merger-pane',
      tabId: 'merger-tab',
      workspaceId: 'workspace-1',
      cwd: 'D:\\repo',
      status: 'idle'
    }
  };
}

function ownershipDeclaration(root: string, workspaceId: string): SessionDeclaration {
  return {
    claimantExecutable: 'claude',
    claimantPid: 41,
    claimantStartedAt: '2026-08-15T00:00:00.000Z',
    cwd: root,
    declaredAt: '2026-08-15T00:00:01.000Z',
    paneId: `issue-master-${workspaceId}`,
    sessionId: `session-${workspaceId}`,
    workspaceId
  };
}

function ownershipClaimant(declaration: SessionDeclaration): ClaimantProcess {
  return {
    executable: declaration.claimantExecutable,
    pid: declaration.claimantPid,
    startedAt: declaration.claimantStartedAt
  };
}

function ownershipConnector(
  root: string,
  workspaceId: string,
  declaration: SessionDeclaration,
  merger: 'present' | 'absent'
): FakeConnector {
  const connector = new FakeConnector(root, workspaceId);
  const base =
    merger === 'present'
      ? connector.snapshotState
      : { ...connector.snapshotState, agents: [], layouts: [], panes: [], tabs: [] };
  const tabId = `issue-master-tab-${declaration.workspaceId}`;
  connector.snapshotState = {
    ...base,
    agents: [
      ...base.agents,
      {
        runtime: 'claude',
        sessionId: declaration.sessionId,
        paneId: declaration.paneId,
        tabId,
        workspaceId: declaration.workspaceId,
        cwd: root,
        status: 'idle'
      }
    ],
    layouts: [
      ...base.layouts,
      { tabId, workspaceId: declaration.workspaceId, panes: [{ paneId: declaration.paneId }] }
    ],
    panes: [...base.panes, { paneId: declaration.paneId, tabId, workspaceId: declaration.workspaceId, cwd: root }],
    tabs: [...base.tabs, { tabId, workspaceId: declaration.workspaceId, label: 'ISSUE-MASTER' }]
  };
  return connector;
}

async function ownershipReconciliation(
  root: string,
  connector: FakeConnector,
  claimantProcesses: readonly ClaimantProcess[],
  provision = true
): Promise<DedicatedMergerOwnershipResult> {
  const fixture = fakeDrainEffects(root, []);
  return reconcileDedicatedMergerOwnership({
    claimantProcesses,
    connector,
    controlRoot: root,
    drainEffects: { ...fixture.effects, connector },
    provision,
    timeoutMs: 1_000,
    workspaceId: connector.workspaceId
  });
}

export async function runDedicatedMergerOwnershipSelfTests(root: string): Promise<void> {
  fs.mkdirSync(root, { recursive: true });
  const ownerRoot = path.join(root, 'owner');
  const ownerDeclaration = ownershipDeclaration(ownerRoot, 'workspace-owner');
  writeSessionDeclaration(ownerRoot, ownerDeclaration, 2_000);
  const owner = ownershipConnector(ownerRoot, 'workspace-owner', ownerDeclaration, 'absent');
  const repaired = await ownershipReconciliation(ownerRoot, owner, [ownershipClaimant(ownerDeclaration)]);
  const healthy = await ownershipReconciliation(ownerRoot, owner, [ownershipClaimant(ownerDeclaration)]);
  assert(
    repaired.kind === 'repaired' &&
      healthy.kind === 'healthy' &&
      owner.events.filter((event) => event.startsWith('create-tab:')).length === 1,
    'expected owner wakes to provision once and remain idempotent'
  );

  const transferRoot = path.join(root, 'transfer');
  const transferDeclaration = ownershipDeclaration(transferRoot, 'workspace-new');
  writeSessionDeclaration(transferRoot, transferDeclaration, 2_000);
  const oldOwner = ownershipConnector(transferRoot, 'workspace-old', transferDeclaration, 'present');
  const retired = await ownershipReconciliation(transferRoot, oldOwner, [ownershipClaimant(transferDeclaration)]);
  const newOwner = ownershipConnector(transferRoot, 'workspace-new', transferDeclaration, 'absent');
  const transferred = await ownershipReconciliation(transferRoot, newOwner, [ownershipClaimant(transferDeclaration)]);
  assert(
    retired.kind === 'retired' && oldOwner.events.includes('close-tab:tab-merge') && transferred.kind === 'repaired',
    'expected ownership transfer to retire the old merger and provision the new owner'
  );

  const absentRoot = path.join(root, 'absent');
  const absent = new FakeConnector(absentRoot, 'workspace-absent');
  const noOwner = await ownershipReconciliation(absentRoot, absent, []);
  assert(
    noOwner.kind === 'retired' && absent.events.includes('close-tab:tab-merge'),
    'expected a no-owner wake to retire every idle merger'
  );

  const workingRoot = path.join(root, 'working');
  const working = new FakeConnector(workingRoot, 'workspace-working');
  working.snapshotState = {
    ...working.snapshotState,
    agents: [{ ...working.snapshotState.agents[0], status: 'working' }]
  };
  const deferredWorking = await ownershipReconciliation(workingRoot, working, []);
  assert(
    deferredWorking.kind === 'deferred' && !working.events.some((event) => event.startsWith('close-tab:')),
    'expected a working merger to defer retirement'
  );

  const lockRoot = path.join(root, 'lock');
  const lockFixture = fakeDrainEffects(lockRoot, []);
  const held = lockFixture.effects.acquire(
    createMergeLockOwner(process.pid, new Date().toISOString(), lockRoot, 'held', 'held', 'held')
  );
  const deferredLock = await reconcileDedicatedMergerOwnership({
    claimantProcesses: [],
    connector: lockFixture.connector,
    controlRoot: lockRoot,
    drainEffects: lockFixture.effects,
    provision: true,
    timeoutMs: 1_000,
    workspaceId: lockFixture.connector.workspaceId
  });
  lockFixture.effects.release(held);
  assert(
    deferredLock.kind === 'deferred' && !lockFixture.connector.events.some((event) => event.startsWith('close-tab:')),
    'expected a held merge lock to defer without closing'
  );
  await runOnDemandTeardownSelfTests(root);
}

async function runOnDemandTeardownSelfTests(root: string): Promise<void> {
  const idleRoot = path.join(root, 'idle');
  const idleDeclaration = ownershipDeclaration(idleRoot, 'workspace-idle');
  writeSessionDeclaration(idleRoot, idleDeclaration, 2_000);
  const idleOwner = ownershipConnector(idleRoot, 'workspace-idle', idleDeclaration, 'present');
  idleOwner.onPrompt = (text): void => {
    if (text !== '/exit') return;
    idleOwner.snapshotState = {
      ...idleOwner.snapshotState,
      agents: idleOwner.snapshotState.agents.filter((agent) => agent.tabId !== 'tab-merge')
    };
  };
  const tornDown = await ownershipReconciliation(idleRoot, idleOwner, [ownershipClaimant(idleDeclaration)], false);
  assert(
    tornDown.kind === 'idle' &&
      idleOwner.events.includes('prompt:/exit') &&
      !idleOwner.events.some((event) => event.startsWith('start-agent:')) &&
      !idleOwner.events.some((event) => event.startsWith('close-tab:tab-merge')),
    'expected an inactive owner reconcile to exit the idle merger host without closing its tab'
  );
  const stayIdle = await ownershipReconciliation(idleRoot, idleOwner, [ownershipClaimant(idleDeclaration)], false);
  assert(
    stayIdle.kind === 'idle' &&
      !idleOwner.events.some((event) => event.startsWith('create-tab:')) &&
      idleOwner.events.filter((event) => event === 'prompt:/exit').length === 1,
    'expected an inactive reconcile of a hostless merger tab to stay idle without provisioning'
  );

  const busyRoot = path.join(root, 'busy');
  const busyDeclaration = ownershipDeclaration(busyRoot, 'workspace-busy');
  writeSessionDeclaration(busyRoot, busyDeclaration, 2_000);
  const busyOwner = ownershipConnector(busyRoot, 'workspace-busy', busyDeclaration, 'present');
  busyOwner.snapshotState = {
    ...busyOwner.snapshotState,
    agents: busyOwner.snapshotState.agents.map((agent) =>
      agent.tabId === 'tab-merge' ? { ...agent, status: 'blocked' as const } : agent
    )
  };
  const busyDeferred = await ownershipReconciliation(busyRoot, busyOwner, [ownershipClaimant(busyDeclaration)], false);
  assert(
    busyDeferred.kind === 'deferred' && !busyOwner.events.some((event) => event.startsWith('prompt:')),
    'expected an inactive reconcile to defer teardown of a blocked merger host'
  );
}

export async function runEmptyQueueMergerHealthSelfTest(
  request: Omit<RepositoryReconciliationRequest, 'operational'>
): Promise<void> {
  let nowMs = 0;
  let calls = 0;
  const timeouts: number[] = [];
  const provisions: boolean[] = [];
  const narration: string[] = [];
  const effects: HostEffects = {
    ...request.effects,
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> => Promise.resolve(mergeQueueSummaryFixture('empty')),
    reconcileDedicatedMergerOwnership: (
      _controlRoot,
      timeoutMs,
      provision
    ): Promise<DedicatedMergerOwnershipResult> => {
      calls += 1;
      timeouts.push(timeoutMs);
      provisions.push(provision);
      return Promise.resolve(healthyMerger(calls === 1 ? 'repaired' : 'healthy'));
    },
    now: (): string => new Date(nowMs).toISOString(),
    log: (message): void => {
      narration.push(message);
    }
  };
  assert(createOperationalState().mergerHealth.kind === 'unchecked', 'expected explicit unchecked merger health');
  const operational = createOperationalState();
  await reconcileRepositoryOnce({ ...request, effects, operational });
  assert(mergerHealthKind(operational) === 'repaired', 'expected repaired merger health after first check');
  nowMs = 1_000;
  await reconcileRepositoryOnce({ ...request, effects, operational });
  nowMs = 31_000;
  await reconcileRepositoryOnce({ ...request, effects, operational });
  assert(
    calls === 2 &&
      timeouts.every((timeoutMs) => timeoutMs === 10_000) &&
      provisions.every((provision) => provision === false) &&
      mergerHealthKind(operational) === 'healthy' &&
      narration.length === 1,
    'expected empty-queue interval throttle, non-provisioning reconcile, health refresh, repair narration, and dedicated timeout'
  );
}

export async function runMergerHealthPropagationSelfTest(
  request: Omit<RepositoryReconciliationRequest, 'operational'>
): Promise<void> {
  const transport = new Error('unrelated merger transport failure');
  const effects: HostEffects = {
    ...request.effects,
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve(mergeQueueSummaryFixture('health-propagate', 'issue:omega')),
    reconcileDedicatedMergerOwnership: (): Promise<DedicatedMergerOwnershipResult> => Promise.reject(transport)
  };
  let actual: Error | null = null;
  try {
    await reconcileRepositoryOnce({ ...request, effects, operational: createOperationalState() });
  } catch (error) {
    actual = error as Error;
  }
  assert(actual === transport, 'expected non-merger-resolution failures to propagate unchanged');
}

export async function runOwnershipReleaseSuppressionSelfTests(
  request: Omit<RepositoryReconciliationRequest, 'operational'>
): Promise<void> {
  for (const kind of ['retired', 'deferred', 'not-owner'] as const) {
    let launches = 0;
    const effects: HostEffects = {
      ...request.effects,
      discoverMergeQueueSummary: () => Promise.resolve(mergeQueueSummaryFixture(`suppressed-${kind}`, 'issue:omega')),
      reconcileDedicatedMergerOwnership: () => Promise.resolve({ kind }),
      spawnRelease: () => {
        launches += 1;
        return Promise.resolve({ pid: launches });
      }
    };
    const operational = createOperationalState();
    await reconcileRepositoryOnce({ ...request, effects, operational });
    assert(
      launches === 0 && operational.mergerHealth.kind === kind,
      `expected ${kind} ownership reconciliation to suppress release without failed health`
    );
  }
}

export async function runMergerHealthFailureSelfTest(
  request: Omit<RepositoryReconciliationRequest, 'operational'>
): Promise<void> {
  let launches = 0;
  const warnings: string[] = [];
  const effects: HostEffects = {
    ...request.effects,
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve(mergeQueueSummaryFixture('health-fail', 'issue:omega')),
    reconcileDedicatedMergerOwnership: (): Promise<DedicatedMergerOwnershipResult> =>
      Promise.reject(
        new MergerResolutionError('fixture merger failure', {
          kind: 'tab-count',
          label: 'merger',
          workspaceId: 'workspace-1',
          controlRoot: 'D:\\repo',
          tabIds: ['one', 'two']
        })
      ),
    spawnRelease: (): Promise<ReleaseLaunch> => {
      launches += 1;
      return Promise.resolve({ pid: 1 });
    },
    warn: (message): void => {
      warnings.push(message);
    }
  };
  const operational = createOperationalState();
  await reconcileRepositoryOnce({ ...request, effects, operational });
  assert(
    launches === 0 && operational.mergerHealth.kind === 'failed' && warnings.length === 1,
    'expected typed merger failure to record health, narrate, and suppress auto-release'
  );
}
