import {
  parseLivenessState,
  renderLivenessState,
  withCommittedTransport,
  type BoardObservation,
  type LivenessState
} from '../../../issue-master-liveness';
import { type ContextMetric, type RotationState } from '../../../issue-master-session-rotation';
import { nextState } from '../../liveness-policy';
import type { ObservedWorkspaceIssueMasterLane } from '../../liveness-model';
import {
  classifyMonitorWatcher,
  laneBindingKey,
  laneWakeWatcherKey,
  monitorBinding,
  parseIssueMasterMonitorEpochState
} from '../../monitor-epochs';
import type { SessionDeclaration } from '../../session-registry-model';
import { CommandExecutionError, assert, herdrRequest } from '../watchdog-contract';
import { deliverRotationCommand } from '../watchdog-infrastructure';
import { bindLaneWakeMonitor } from '../monitor-epoch-policy';
import { pollWatchdogOnce } from '../poll-cycle-api';
import { laneAdoption } from '../poll-cycle-runtime';
import type { WatchdogSelfTestContext } from './self-test-context';

export function stalledPrompt(context: WatchdogSelfTestContext, args: readonly string[]): CommandExecutionError {
  return new CommandExecutionError(
    herdrRequest(context.root, args),
    1,
    '',
    '{"error":{"code":"agent_prompt_stalled"}}',
    'agent prompt stalled',
    null
  );
}

export async function assertNonStalledClearReplacement(
  context: WatchdogSelfTestContext,
  request: Parameters<typeof deliverRotationCommand>[1]
): Promise<void> {
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt')
        throw new CommandExecutionError(
          herdrRequest(context.root, args),
          1,
          '',
          '{"error":{"code":"transport_failed"}}',
          'agent prompt failed',
          null
        );
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: context.root, sessionId: 'session-new', status: 'idle' });
      throw new Error(`unexpected non-stalled changed clear command ${args.join(' ')}`);
    }
  });
  const delivered = await deliverRotationCommand(fixture.dependencies, request);
  assert(
    delivered.kind === 'cleared' &&
      delivered.replacementSessionId === 'session-new' &&
      fixture.agentPromptCount() === 1,
    'expected non-stalled clear failure to observe the replacement session before failing'
  );
}

function withRotation(state: LivenessState, rotation: RotationState): LivenessState {
  return parseLivenessState(
    renderLivenessState({
      ...state,
      lanes: { ...state.lanes, ws: { ...state.lanes.ws, rotation } }
    }),
    'rotation fixture state'
  );
}

export function failedReplacementState(context: WatchdogSelfTestContext): LivenessState {
  return withRotation(context.makeState(), {
    baselineHead: 'base',
    expectedPath: 'HANDOFF-2026-08-01-session2.md',
    failedAt: '2026-08-01T00:00:00.000Z',
    kind: 'failed',
    observedHead: null,
    reason: 'fixture failure',
    sourceSessionId: 'session-old'
  });
}

function workspaceDeclaration(workspaceId: string, paneId: string, sessionId: string): SessionDeclaration {
  return {
    claimantExecutable: 'claude',
    claimantPid: workspaceId === 'workspace-a' ? 41 : 42,
    claimantStartedAt: '2026-08-01T00:00:00.000Z',
    cwd: 'D:/repo',
    declaredAt: '2026-08-01T00:00:00.000Z',
    paneId,
    sessionId,
    workspaceId
  };
}

function observedWorkspaceLane(
  workspaceId: string,
  paneId: string,
  selectedSessionId: string,
  recognizedSessionId: string
): ObservedWorkspaceIssueMasterLane {
  const reasons = selectedSessionId === recognizedSessionId ? [] : ['degraded:session-registry-recognition-mismatch'];
  return {
    degradedReasons: reasons,
    health: reasons.length === 0 ? { kind: 'ok', reasons: [] } : { kind: 'degraded', reasons },
    identity: { kind: 'selected', declaration: workspaceDeclaration(workspaceId, paneId, selectedSessionId) },
    issueMaster: {
      paneId,
      revision: 1,
      rootRefusal: null,
      selection: 'matched',
      sessionId: recognizedSessionId,
      stateChangeSeq: 1,
      status: 'idle',
      tabId: `tab-${workspaceId}`
    }
  };
}

export function twoWorkspaceObservation(context: WatchdogSelfTestContext): BoardObservation {
  return {
    currentObservationExtensions: {},
    driver: context.makeState().driver,
    health: { kind: 'degraded', reasons: ['workspace-b:degraded:session-registry-recognition-mismatch'] },
    lanes: {
      'workspace-a': observedWorkspaceLane('workspace-a', 'pane-a', 'session-a', 'session-a'),
      'workspace-b': observedWorkspaceLane('workspace-b', 'pane-b', 'successor-b', 'predecessor-b')
    },
    observedAt: '2026-08-01T00:00:00.000Z',
    targets: []
  };
}

export function twoWorkspaceSnapshot(activeWorkspaceId: string): string {
  const agents = [
    ['workspace-a', 'pane-a', 'tab-workspace-a', 'session-a'],
    ['workspace-b', 'pane-b', 'tab-workspace-b', 'predecessor-b']
  ].map(([workspaceId, paneId, tabId, sessionId]) => ({
    agent: 'claude',
    agent_session: { value: sessionId },
    agent_status: workspaceId === activeWorkspaceId ? 'working' : 'idle',
    cwd: 'D:/repo',
    pane_id: paneId,
    revision: workspaceId === activeWorkspaceId ? 2 : 1,
    state_change_seq: workspaceId === activeWorkspaceId ? 2 : 1,
    tab_id: tabId,
    workspace_id: workspaceId
  }));
  return JSON.stringify({
    id: '1',
    result: {
      snapshot: {
        agents,
        layouts: agents.map((agent) => ({
          panes: [{ pane_id: agent.pane_id, rect: { height: 1, width: 1, x: 0, y: 0 } }],
          tab_id: agent.tab_id,
          workspace_id: agent.workspace_id
        })),
        panes: agents.map((agent) => ({ pane_id: agent.pane_id })),
        protocol: 1,
        tabs: agents.map((agent) => ({
          label: 'ISSUE-MASTER',
          tab_id: agent.tab_id,
          workspace_id: agent.workspace_id
        })),
        version: '1'
      },
      type: 'session_snapshot'
    }
  });
}

export async function assertWorkspaceIsolationCase(
  context: WatchdogSelfTestContext,
  blockedWorkspaceId: 'workspace-a' | 'workspace-b',
  activeWorkspaceId: 'workspace-a' | 'workspace-b'
): Promise<void> {
  const observation = twoWorkspaceObservation(context);
  const initial = nextState(null, observation);
  const previous = withCommittedTransport(initial, {
    actionFingerprint: 'pending-action',
    committedAt: '2026-08-01T00:00:00.000Z',
    prompt: 'pending wake',
    reason: 'run-status',
    workspaceId: blockedWorkspaceId
  });
  const selectedSessions: string[] = [];
  const paneTargets: string[] = [];
  const fixture = context.createPollFixture({
    observe: (): BoardObservation => observation,
    previous,
    readContextSidecar: (sessionId: string): ContextMetric => {
      selectedSessions.push(sessionId);
      return {
        contextWindow: {
          contextWindowSize: 200_000,
          totalInputTokens: 150_000,
          totalOutputTokens: 0,
          usedPercentage: 75
        },
        sessionId,
        updatedAt: '2026-08-01T00:00:00.000Z'
      };
    },
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return twoWorkspaceSnapshot(activeWorkspaceId);
      if (args[0] === 'agent' && args[1] === 'prompt') {
        paneTargets.push(args[2]);
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected workspace-isolation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  const activePane = activeWorkspaceId === 'workspace-a' ? 'pane-a' : 'pane-b';
  const activeSession = activeWorkspaceId === 'workspace-a' ? 'session-a' : 'successor-b';
  assert(
    result.lanes[activeWorkspaceId].rotation.kind === 'handoff-requested' &&
      result.lanes[blockedWorkspaceId].rotation.kind === 'monitoring',
    'expected one workspace rotation without mutating the committed lane'
  );
  assert(
    selectedSessions.join('|') === activeSession && paneTargets.every((paneId) => paneId === activePane),
    'expected registry-selected sidecar and pane delivery to stay workspace-local'
  );
}

function rotationWakeStarvationState(context: WatchdogSelfTestContext): LivenessState {
  const initial = nextState(null, context.wakeObservation());
  return bindLaneWakeMonitor(
    withCommittedTransport(
      {
        ...initial,
        lanes: {
          ws: {
            ...initial.lanes.ws,
            rotation: { kind: 'monitoring', sessionId: 'session-successor', heldEvaluations: 0 }
          }
        }
      },
      {
        actionFingerprint: 'predecessor-action',
        committedAt: '2026-08-01T00:00:00.000Z',
        prompt: 'predecessor wake',
        reason: 'run-status',
        workspaceId: 'ws'
      }
    ),
    {
      at: '2026-08-01T00:00:00.000Z',
      expectedAction: 'predecessor-action',
      paneId: 'pane-im',
      sessionId: 'session-im',
      workspaceId: 'ws'
    }
  );
}

export function assertWakeStarvationPolicyBoundaries(context: WatchdogSelfTestContext): void {
  const request = {
    at: '2026-08-01T00:01:00.000Z',
    session: { paneId: 'pane-im', sessionId: 'session-successor' },
    workspaceId: 'ws'
  };
  const failed = failedReplacementState(context).lanes.ws.rotation;
  const monitoring = { kind: 'monitoring' as const, sessionId: 'session-successor', heldEvaluations: 0 };
  const adopted = laneAdoption({ ...request, previousRotation: failed, rotation: monitoring });
  assert(
    adopted.length === 1 && adopted[0].paneId === 'pane-im' && adopted[0].sessionId === 'session-successor',
    'expected transition to successor monitoring to emit one lane adoption'
  );
  assert(
    laneAdoption({ ...request, previousRotation: monitoring, rotation: monitoring }).length === 0 &&
      laneAdoption({ ...request, previousRotation: failed, rotation: failed }).length === 0 &&
      laneAdoption({
        ...request,
        previousRotation: failed,
        rotation: { kind: 'monitoring', sessionId: null, heldEvaluations: 0 }
      }).length === 0,
    'expected steady, incomplete, and null-session rotations not to emit an adoption'
  );
}

function inFlightSuccessorState(context: WatchdogSelfTestContext): LivenessState {
  const initial = nextState(null, context.wakeObservation());
  return bindLaneWakeMonitor(
    {
      ...initial,
      lanes: {
        ws: {
          ...initial.lanes.ws,
          rotation: {
            addingCommit: 'adding-commit',
            baselineHead: 'base',
            clearCommand: '/fixture-clear',
            heldEvaluations: 0,
            clearRequestedAt: '2026-08-01T00:00:50.000Z',
            deadlineAt: '2026-08-01T00:20:00.000Z',
            expectedPath: 'HANDOFF-2026-08-01-session1.md',
            kind: 'resume-requested',
            observedHead: 'head',
            predecessorPath: null,
            replacementSessionId: 'session-successor',
            requestedAt: '2026-08-01T00:00:00.000Z',
            resumeRequestedAt: '2026-08-01T00:00:55.000Z',
            sourcePaneId: 'pane-im',
            sourceSessionId: 'session-im',
            verifiedAt: '2026-08-01T00:00:40.000Z'
          }
        }
      }
    },
    {
      at: '2026-08-01T00:00:00.000Z',
      expectedAction: 'predecessor-action',
      paneId: 'pane-im',
      sessionId: 'session-im',
      workspaceId: 'ws'
    }
  );
}

function successorObservation(
  context: WatchdogSelfTestContext,
  request: { observedAt: string; status: 'idle' | 'working'; targetFingerprint: string }
): BoardObservation {
  const observation = context.wakeObservation();
  const identity = observation.lanes.ws.identity;
  if (identity.kind !== 'selected') throw new Error('expected selected adoption fixture identity');
  return {
    ...observation,
    observedAt: request.observedAt,
    lanes: {
      ws: {
        ...observation.lanes.ws,
        identity: { kind: 'selected', declaration: { ...identity.declaration, sessionId: 'session-successor' } },
        issueMaster: {
          ...observation.lanes.ws.issueMaster,
          sessionId: 'session-successor',
          stateChangeSeq: request.status === 'working' ? 2 : 1,
          status: request.status
        }
      }
    },
    targets: observation.targets.map((target) => ({
      ...target,
      targetFingerprint: request.targetFingerprint
    }))
  };
}

async function assertIntegratedSuccessorAdoptionCase(context: WatchdogSelfTestContext): Promise<void> {
  const adoptionFixture = context.createPollFixture({
    observe: (): BoardObservation =>
      successorObservation(context, {
        observedAt: '2026-08-01T00:01:00.000Z',
        status: 'working',
        targetFingerprint: 'target'
      }),
    previous: inFlightSuccessorState(context),
    runHerdr: (args: readonly string[]): string => {
      throw new Error(`unexpected successor adoption command ${args.join(' ')}`);
    }
  });
  const adopted = await pollWatchdogOnce(context.scope, adoptionFixture.dependencies);
  const epochs = parseIssueMasterMonitorEpochState(adopted.extensions);
  const binding = monitorBinding(epochs, laneBindingKey('ws'));
  assert(
    [
      adopted.lanes.ws.rotation.kind,
      adopted.lanes.ws.rotation.kind === 'monitoring' ? adopted.lanes.ws.rotation.sessionId : null,
      binding?.epoch,
      binding?.session_id,
      classifyMonitorWatcher(epochs, laneWakeWatcherKey('ws')).kind,
      adoptionFixture.agentPromptCount()
    ].join('|') === 'monitoring|session-successor|2|session-successor|retired|0',
    'expected the integrated rotation poll to adopt the successor and retire the predecessor watcher once'
  );
  const paneTargets: string[] = [];
  const wakeFixture = context.createPollFixture({
    observe: (): BoardObservation =>
      successorObservation(context, {
        observedAt: '2026-08-01T00:02:00.000Z',
        status: 'idle',
        targetFingerprint: 'successor-target'
      }),
    previous: adopted,
    readContextSidecar: () => null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') {
        paneTargets.push(args[2]);
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected successor wake command ${args.join(' ')}`);
    }
  });
  const woken = await pollWatchdogOnce(context.scope, wakeFixture.dependencies);
  assert(
    [
      woken.lanes.ws.transport.kind,
      woken.lanes.ws.rotation.kind,
      woken.lanes.ws.rotation.kind === 'monitoring' ? woken.lanes.ws.rotation.sessionId : null,
      paneTargets.join('|'),
      wakeFixture.agentPromptCount()
    ].join('|') === 'delivered|monitoring|session-successor|pane-im|1',
    'expected the adopted successor to receive one actionable wake on the existing pane'
  );
}

async function assertTopologyHealthCases(
  context: WatchdogSelfTestContext,
  staleObservation: BoardObservation
): Promise<void> {
  for (const topology of [
    { expectedHealth: 'dead' as const, selection: 'absent' as const },
    { expectedHealth: 'ambiguous' as const, selection: 'duplicate-tabs' as const }
  ]) {
    const reasons = [topology.selection];
    const topologyObservation: BoardObservation = {
      ...staleObservation,
      lanes: {
        ws: {
          ...staleObservation.lanes.ws,
          degradedReasons: reasons,
          health: { kind: topology.expectedHealth, reasons },
          identity: { kind: 'absent' },
          issueMaster: {
            paneId: null,
            revision: null,
            rootRefusal: null,
            selection: topology.selection,
            sessionId: null,
            stateChangeSeq: null,
            status: null,
            tabId: null
          }
        }
      }
    };
    const topologyFixture = context.createPollFixture({
      observe: (): BoardObservation => topologyObservation,
      previous: rotationWakeStarvationState(context),
      runHerdr: (args: readonly string[]): string => {
        throw new Error(`unexpected topology rotation wake command ${args.join(' ')}`);
      }
    });
    const result = await pollWatchdogOnce(context.scope, topologyFixture.dependencies);
    const parsed = parseLivenessState(renderLivenessState(result), `${topology.selection} wake-starvation result`);
    assert(
      result.lanes.ws.transport.kind === 'idle' &&
        result.lanes.ws.health.kind === topology.expectedHealth &&
        result.health.kind === topology.expectedHealth &&
        parsed.lanes.ws.health.kind === topology.expectedHealth,
      `expected ${topology.selection} wake starvation to retain ${topology.expectedHealth} health and round-trip`
    );
  }
}

export async function assertRotationWakeStarvationCases(context: WatchdogSelfTestContext): Promise<void> {
  await assertIntegratedSuccessorAdoptionCase(context);
  const staleObservation = { ...context.wakeObservation(), observedAt: '2026-08-01T00:30:00.000Z' };
  await assertTopologyHealthCases(context, staleObservation);
  const unselectedObservation: BoardObservation = {
    ...staleObservation,
    lanes: {
      ws: {
        ...staleObservation.lanes.ws,
        degradedReasons: ['degraded:session-registry-absent'],
        health: { kind: 'degraded', reasons: ['degraded:session-registry-absent'] },
        identity: { kind: 'absent' }
      }
    }
  };
  const unreconcilableFixture = context.createPollFixture({
    observe: (): BoardObservation => unselectedObservation,
    previous: rotationWakeStarvationState(context),
    runHerdr: (args: readonly string[]): string => {
      throw new Error(`unexpected unreconcilable rotation wake command ${args.join(' ')}`);
    }
  });
  const retired = await pollWatchdogOnce(context.scope, unreconcilableFixture.dependencies);
  assert(
    retired.lanes.ws.transport.kind === 'idle' &&
      retired.health.kind === 'degraded' &&
      retired.health.reasons.includes('ws:degraded:wake-starved'),
    'expected an unreconcilable lane to retire and expose its stale predecessor wake without delivering'
  );
  const paneTargets: string[] = [];
  const fixture = context.createPollFixture({
    observe: (): BoardObservation => ({ ...staleObservation, observedAt: '2026-08-01T00:31:00.000Z' }),
    previous: retired,
    readContextSidecar: (sessionId) => ({
      contextWindow: {
        contextWindowSize: 200_000,
        totalInputTokens: 1,
        totalOutputTokens: 0,
        usedPercentage: 0
      },
      sessionId,
      updatedAt: '2026-08-01T00:31:00.000Z'
    }),
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt') {
        paneTargets.push(args[2]);
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected rotation wake recovery command ${args.join(' ')}`);
    }
  });
  const recovered = await pollWatchdogOnce(context.scope, fixture.dependencies);
  assert(
    recovered.lanes.ws.transport.kind === 'delivered' &&
      recovered.health.kind === 'ok' &&
      paneTargets.join('|') === 'pane-im' &&
      fixture.agentPromptCount() === 1,
    'expected the recovered lane to clear wake-starved health and deliver once to the existing pane'
  );
}
