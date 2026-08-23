#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  evaluateWatchdog,
  observeBoard,
  parseIssueMasterContainmentState,
  parseIssueMasterEscalationState,
  parseLivenessState,
  readPersistedLivenessState,
  renderLivenessState,
  replacePersistedLivenessState,
  withCommittedTransport,
  withDeliveredTransport,
  type BoardObservation,
  type LivenessState
} from '../../../issue-master-liveness';
import { type ContextMetric } from '../../../issue-master-session-rotation';
import { writeSessionDeclaration } from '../../session-registry-persistence';
import { nextState } from '../../liveness-policy';
import { assertAbsentDriverRespawn } from './supervision-self-healing-self-test';
import { assert } from '../watchdog-contract';
import { observeTarget } from '../../liveness-observation';
import { pollWatchdogOnce } from '../poll-cycle-api';
import type { WatchdogSelfTestContext } from './self-test-context';
import {
  assertDMergeTargetReachesReconciler,
  configureObservationFixture,
  containmentObservationEffects,
  createPrimaryIncident,
  createTransportStates,
  currentStatus,
  initializeObservationRoot,
  pollHerdr,
  twoWorkspaceWakeObservation,
  twoWorkspaceWorkingSnapshot,
  type ObservationEffects,
  type ReturnTypeValue,
  type TargetStatusRead
} from './watchdog-delivery-self-test-fixtures';

async function assertWakeDelivery(context: WatchdogSelfTestContext): Promise<void> {
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (() => {
      let snapshotCalls = 0;
      return (args: readonly string[]): string => {
        if (args.join(' ') === 'api snapshot') {
          snapshotCalls += 1;
          return context.snapshotRaw({
            cwd: context.root,
            sessionId: 'session-im',
            status: snapshotCalls >= 2 ? 'working' : 'idle'
          });
        }
        if (args[0] === 'agent' && args[1] === 'prompt') {
          assert(
            args.slice(-5).join('|') === '--wait|--until|working|--timeout|10000',
            'expected watchdog wake working-observed argv'
          );
          return context.agentResultRaw('working');
        }
        throw new Error(`unexpected command ${args.join(' ')}`);
      };
    })()
  });
  const delivered = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    delivered.lanes.ws.transport.kind === 'delivered' && fixture.writes.at(-1)?.lanes.ws.transport.kind === 'delivered',
    'expected successful wake delivery'
  );
  assert(
    fixture.warnings.length === 0,
    'expected working-observed wake to deliver without a post-command snapshot loop'
  );
}

// The wake-deadlock regression: a session whose own supervision background tasks hold the pane at
// `working` never reads idle again, so a latched deadman must deliver through the working pane.
async function assertLatchedDeadmanDeliversWhileWorking(context: WatchdogSelfTestContext): Promise<void> {
  const base = context.quietObservation();
  const lane = base.lanes.ws;
  const working: BoardObservation = {
    ...base,
    lanes: { ws: { ...lane, issueMaster: { ...lane.issueMaster, status: 'working', stateChangeSeq: 2 } } }
  };
  const previousState = nextState(null, working);
  const previous = parseLivenessState(
    renderLivenessState({
      ...previousState,
      lanes: {
        ws: {
          ...previousState.lanes.ws,
          transport: { kind: 'latched-deadman', dueAt: '2026-08-01T00:31:00.000Z', sessionId: 'session-im' }
        }
      }
    }),
    'latched working state'
  );
  const fixture = context.createPollFixture({
    previous,
    observe: (): BoardObservation => ({ ...working, observedAt: '2026-08-01T00:32:00.000Z' }),
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected latched delivery command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    result.lanes.ws.transport.kind === 'delivered' && fixture.agentPromptCount() === 1,
    'expected a latched deadman to deliver while the pane reads working'
  );
}

async function assertWorkspaceKeyedWakeDelivery(context: WatchdogSelfTestContext): Promise<void> {
  const observation = twoWorkspaceWakeObservation(context);
  const initial = evaluateWatchdog(null, observation, Date.parse(observation.observedAt));
  assert(initial.kind === 'wake-pane', 'expected initial two-workspace wake');
  const committed = withCommittedTransport(initial.nextState, {
    actionFingerprint: initial.actionFingerprint,
    committedAt: '2026-08-01T00:00:01.000Z',
    prompt: initial.prompt,
    reason: initial.reason,
    workspaceId: 'workspace-a'
  });
  const previous = withDeliveredTransport(committed, {
    actionFingerprint: initial.actionFingerprint,
    committedAt: '2026-08-01T00:00:01.000Z',
    deliveredAt: '2026-08-01T00:00:02.000Z',
    prompt: initial.prompt,
    reason: initial.reason,
    workspaceId: 'workspace-a'
  });
  let observationCount = 0;
  const paneTargets: string[] = [];
  const fixture = context.createPollFixture({
    observe: (): BoardObservation => {
      observationCount += 1;
      return observation;
    },
    previous,
    readSurface: (_root, paneId) => {
      paneTargets.push(paneId);
      return { kind: 'empty-input' };
    },
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return twoWorkspaceWorkingSnapshot();
      if (args[0] === 'agent' && args[1] === 'prompt') {
        paneTargets.push(args[2]);
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected workspace wake command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(observationCount === 1, `expected one board observation, got ${observationCount}`);
  assert(
    paneTargets.length > 0 && paneTargets.every((paneId) => paneId === 'pane-b'),
    `expected workspace-b-only wake delivery, got ${paneTargets.join('|')}`
  );
  assert(
    result.lanes['workspace-b'].transport.kind === 'delivered' &&
      result.lanes['workspace-a'].lastWake?.sentAt === '2026-08-01T00:00:02.000Z',
    'expected workspace-b delivery without mutating workspace-a wake evidence'
  );
}

function assertUnreadablePairRemainsFatal(root: string, effects: ObservationEffects): void {
  const pairPath = path.join(root, 'issues', 'open', 'healthy', 'pair.yaml');
  let fatal = false;
  try {
    observeBoard(root, 'ws', null, {
      ...effects,
      readText: (filePath: string): string => {
        if (filePath === pairPath) throw Object.assign(new Error('pair denied'), { code: 'EACCES' });
        return effects.readText(filePath);
      }
    });
  } catch (error) {
    fatal = error instanceof Error && error.message === 'pair denied';
  }
  assert(fatal, 'expected an unreadable pair file to remain fatal outside artifact containment');
}

function assertObservedContainmentKinds(root: string, effects: ObservationEffects): void {
  const currentEffects: ObservationEffects = {
    ...effects,
    readTargetStatus: (target): TargetStatusRead => currentStatus(target.target === 'issue' ? target.slug : target.leaf)
  };
  const artifactPath = path.join(root, 'issues', 'open', 'broken', 'implementation', 'b.md');
  const artifact = observeBoard(root, 'ws', null, {
    ...currentEffects,
    readText: (filePath: string): string => {
      if (filePath === artifactPath) throw Object.assign(new Error('artifact denied'), { code: 'EACCES' });
      return currentEffects.readText(filePath);
    }
  }).targets.find((target) => target.targetPath === 'broken');
  assert(artifact?.containment?.kind === 'artifact-read', 'expected artifact containment through board observation');
  const pairPath = path.join(root, 'issues', 'open', 'broken', 'pair.yaml');
  const pair = observeBoard(root, 'ws', null, {
    ...currentEffects,
    readText: (filePath: string): string =>
      filePath === pairPath ? 'b: [malformed\n' : currentEffects.readText(filePath)
  }).targets.find((target) => target.targetPath === 'broken');
  assert(pair?.containment?.kind === 'pair-file-parse', 'expected pair containment through board observation');
}

async function assertReducerFailureEscapesPoll(
  context: WatchdogSelfTestContext,
  root: string,
  effects: ObservationEffects
): Promise<void> {
  const mergeStatus = currentStatus('broken');
  assert(mergeStatus !== null && 'statusState' in mergeStatus && mergeStatus.status !== null, 'expected status');
  let reducerError: Error | null = null;
  try {
    observeTarget({
      config: undefined,
      controlRoot: root,
      driver: {
        coverage: [],
        outcomes: [],
        cursor: null,
        kind: 'absent',
        pid: null,
        reason: 'watch-process-missing',
        runId: null
      },
      effects: {
        ...effects,
        readTargetStatus: (): TargetStatusRead => ({
          ...mergeStatus,
          status: {
            ...mergeStatus.status,
            next_step: 'merge.execute',
            merge_verdicts: { a: 'merge-ready', b: 'merge-ready' }
          }
        })
      },
      pairByLabel: new Map(),
      pendingQuestions: { markers: [], failures: [] },
      readDetectionSurface: (): string => '',
      readSurface: () => ({ kind: 'empty-input' }),
      target: {
        target: 'issue',
        slug: 'broken',
        phase: 'D-merge',
        stateFilePath: 'issues/open/broken/state.yaml',
        controlRoot: root,
        pairRoot: 'issues/open/broken',
        pairFilePath: 'issues/open/broken/pair.yaml',
        artifactRoot: 'issues/open/broken',
        sharedArtifactPaths: []
      }
    });
  } catch (error) {
    if (error instanceof Error) reducerError = error;
    else throw error;
  }
  assert(
    reducerError?.message === 'Expected merge gate for merge release decision',
    'expected reducer failure fixture'
  );
  const fixture = context.createPollFixture({
    previous: null,
    observe: (): never => {
      throw reducerError;
    },
    runHerdr: (args): string => effects.runHerdr(args)
  });
  let pollError: Error | null = null;
  try {
    await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, fixture.dependencies);
  } catch (error) {
    if (error instanceof Error) pollError = error;
    else throw error;
  }
  assert(pollError === reducerError, 'expected the reducer failure to escape the watchdog poll unchanged');
}

function assertContainedBoard(observation: ReturnType<typeof observeBoard>, readPaths: readonly string[]): void {
  const broken = observation.targets.find((target) => target.targetPath === 'broken');
  const healthy = observation.targets.find((target) => target.targetPath === 'healthy');
  assert(
    [
      observation.health.kind === 'degraded',
      broken?.containment?.kind === 'run-status',
      broken?.authorizedActions.length === 0,
      healthy?.authorizedActions.length === 1,
      readPaths.every((filePath) => !filePath.includes(`${path.sep}broken${path.sep}`))
    ].every(Boolean),
    `expected one contained target and one actionable healthy sibling: ${JSON.stringify({ health: observation.health, targets: observation.targets })}`
  );
}

function assertDeliveredContainment(root: string, state: LivenessState, agentPromptCount: number): void {
  assert(
    [
      state.lanes.ws.transport.kind === 'delivered',
      agentPromptCount === 1,
      parseIssueMasterContainmentState(readPersistedLivenessState(root, 'ws')?.extensions ?? {}).records.length === 1,
      parseIssueMasterEscalationState(state.extensions).episode === null
    ].every(Boolean),
    'expected sibling delivery with persisted containment evidence'
  );
}

async function pollRepeatedContainment(request: {
  context: WatchdogSelfTestContext;
  effects: ObservationEffects;
  root: string;
  state: LivenessState;
  statusReads: Map<string, number>;
}): Promise<LivenessState> {
  let state = request.state;
  const repeatedBytes: string[] = [];
  for (let cycle = 0; cycle < 3; cycle += 1) {
    request.statusReads.set('broken', 0);
    const observation = observeBoard(request.root, 'ws', state, request.effects);
    const fixture = request.context.createPollFixture({
      previous: state,
      observe: () => observation,
      runHerdr: pollHerdr(request.context, request.root)
    });
    state = await pollWatchdogOnce({ controlRoot: request.root, workspaceId: 'ws' }, fixture.dependencies);
    repeatedBytes.push(renderLivenessState(state));
    assert(request.statusReads.get('broken') === 1, 'expected one malformed status read per quiet cycle');
  }
  assert(new Set(repeatedBytes).size === 1, 'expected unchanged containment to persist byte-identically');
  return state;
}

function assertHealedContainment(root: string, state: LivenessState): void {
  assert(
    [
      // Lane health can still be degraded for unrelated reasons (this fixture writes no
      // context sidecar); the repaired poll must only clear containment-derived degradation.
      state.health.reasons.every((reason) => !reason.includes('status-malformed')),
      parseIssueMasterContainmentState(readPersistedLivenessState(root, 'ws')?.extensions ?? {}).records.length === 0
    ].every(Boolean),
    'expected the first repaired poll to clear containment without a restart'
  );
}

async function assertContainedSiblingDelivery(context: WatchdogSelfTestContext): Promise<void> {
  const root = initializeObservationRoot();
  configureObservationFixture(root);
  writeSessionDeclaration(
    root,
    {
      claimantExecutable: 'claude',
      claimantPid: 42,
      claimantStartedAt: '2026-08-01T00:00:00.000Z',
      cwd: root,
      declaredAt: '2026-08-01T00:00:00.000Z',
      paneId: 'pane-im',
      sessionId: 'session-im',
      workspaceId: 'ws'
    },
    1_000
  );
  const mode = { repaired: false, observedAt: '2026-08-01T01:00:00.000Z' };
  const statusReads = new Map<string, number>();
  const readPaths: string[] = [];
  const effects = containmentObservationEffects({
    context,
    mode,
    readPaths,
    root,
    statusReads
  });
  const contained = observeBoard(root, 'ws', null, effects);
  assertContainedBoard(contained, readPaths);
  assertObservedContainmentKinds(root, effects);
  assertDMergeTargetReachesReconciler(root, effects);
  assertUnreadablePairRemainsFatal(root, effects);
  await assertReducerFailureEscapesPoll(context, root, effects);
  const delivery = context.createPollFixture({
    previous: null,
    observe: () => contained,
    runHerdr: pollHerdr(context, root)
  });
  let state = await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, delivery.dependencies);
  replacePersistedLivenessState(root, 'ws', state);
  assertDeliveredContainment(root, state, delivery.agentPromptCount());
  mode.observedAt = '2026-08-01T01:01:00.000Z';
  state = await pollRepeatedContainment({ context, effects, root, state, statusReads });
  mode.repaired = true;
  mode.observedAt = '2026-08-01T01:02:00.000Z';
  const healed = observeBoard(root, 'ws', state, effects);
  const healingPoll = context.createPollFixture({
    previous: state,
    observe: () => healed,
    runHerdr: pollHerdr(context, root)
  });
  state = await pollWatchdogOnce({ controlRoot: root, workspaceId: 'ws' }, healingPoll.dependencies);
  replacePersistedLivenessState(root, 'ws', state);
  assertHealedContainment(root, state);
}

async function assertThresholdRotation(context: WatchdogSelfTestContext, states: ReturnTypeValue): Promise<void> {
  const previous = parseLivenessState(
    renderLivenessState({ ...states.deliveredPrevious, extensions: states.thresholdState.extensions }),
    'delivered threshold state'
  );
  const fixture = context.createPollFixture({
    previous,
    readContextSidecar: (): ContextMetric => states.thresholdMetric,
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected delivered rotation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    result.lanes.ws.rotation.kind === 'handoff-requested' && fixture.agentPromptCount() === 1,
    'expected historical delivered transport to allow threshold rotation'
  );
}

async function assertSidecarRotation(
  context: WatchdogSelfTestContext,
  deliveredPrevious: LivenessState
): Promise<void> {
  const previous = parseLivenessState(
    renderLivenessState({
      ...deliveredPrevious,
      lanes: {
        ...deliveredPrevious.lanes,
        ws: {
          ...deliveredPrevious.lanes.ws,
          rotation: { kind: 'monitoring', sessionId: 'session-im', heldEvaluations: 0 }
        }
      }
    }),
    'sidecar threshold state'
  );
  const sessions: string[] = [];
  const fixture = context.createPollFixture({
    previous,
    readContextSidecar: (sessionId: string): ContextMetric => {
      sessions.push(sessionId);
      return {
        contextWindow: {
          contextWindowSize: 1_000_000,
          totalInputTokens: 150_000,
          totalOutputTokens: 0,
          usedPercentage: 15
        },
        sessionId,
        updatedAt: '2026-08-01T00:00:00.000Z'
      };
    },
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected sidecar rotation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    sessions.every((sessionId) => sessionId === 'session-im') && sessions.length > 0,
    'expected the sidecar read to target the rotation-candidate session'
  );
  assert(
    result.lanes.ws.rotation.kind === 'handoff-requested',
    'expected the runtime-owned sidecar metric to trigger rotation without any bridge metric'
  );
}

async function assertClearRegistrationDrivesSuccessorRotation(context: WatchdogSelfTestContext): Promise<void> {
  const incident = createPrimaryIncident(context);
  const selectedSidecars: string[] = [];
  const fixture = context.createPollFixture({
    observe: (scope, previous) => observeBoard(scope.controlRoot, scope.workspaceId, previous, incident.effects),
    previous: null,
    readContextSidecar: (sessionId): ContextMetric => {
      selectedSidecars.push(sessionId);
      return {
        contextWindow: {
          contextWindowSize: 200_000,
          totalInputTokens: 150_000,
          totalOutputTokens: 0,
          usedPercentage: 75
        },
        sessionId,
        updatedAt: '2026-08-01T00:01:01.000Z'
      };
    },
    runHerdr: (args): string => {
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: incident.root, sessionId: 'predecessor', status: 'working' });
      if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
      throw new Error(`unexpected primary-incident poll command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce({ controlRoot: incident.root, workspaceId: 'ws' }, fixture.dependencies);
  assert(
    selectedSidecars.join('|') === 'successor' &&
      result.lanes.ws.degradedReasons.includes('degraded:session-registry-recognition-mismatch') &&
      result.lanes.ws.rotation.kind === 'handoff-requested',
    'expected persisted clear registration to select the successor sidecar and arm rotation despite stale recognition'
  );
  fs.rmSync(incident.root, { force: true, recursive: true });
}

export async function runWatchdogDeliverySelfTests(context: WatchdogSelfTestContext): Promise<ReturnTypeValue> {
  const states = createTransportStates(context);
  await assertWakeDelivery(context);
  await assertLatchedDeadmanDeliversWhileWorking(context);
  await assertAbsentDriverRespawn(context);
  await assertWorkspaceKeyedWakeDelivery(context);
  await assertContainedSiblingDelivery(context);
  await assertThresholdRotation(context, states);
  await assertSidecarRotation(context, states.deliveredPrevious);
  await assertClearRegistrationDrivesSuccessorRotation(context);
  return states;
}

export type WatchdogDeliverySelfTestContext = Awaited<ReturnType<typeof runWatchdogDeliverySelfTests>>;
