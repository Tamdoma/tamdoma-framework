import { type IssuePhase, type RunStatusToken } from '../lifecycle';
import { type AgentStatus, type Slot, type VersionedParsedRunStatus } from '../pair-orchestrator';

import type {
  AuthorizedActionSummary,
  BoardObservation,
  DriverObservation,
  IssueMasterObservation,
  LivenessState,
  TargetObservation
} from './liveness-model';
import { LIVENESS_PROTOCOL_V1 } from './liveness-model';
import { emptyIssueMasterContainmentState, writeIssueMasterContainmentState } from './liveness-containment';
import { actionSummaryFingerprint, deriveHealth, targetFingerprint } from './liveness-policy';

export function emptyContainmentExtensions(): BoardObservation['currentObservationExtensions'] {
  return writeIssueMasterContainmentState({}, emptyIssueMasterContainmentState());
}

export const FIXTURE_WORKSPACE_ID = 'workspace-im';

export function statusFixture(nextStep: RunStatusToken): VersionedParsedRunStatus {
  return { kind: 'versioned-v2', protocol: 'completion-records/v2', next_step: nextStep, records: {} };
}

export function baseObservation(
  actions: readonly AuthorizedActionSummary[],
  issueMasterStatus: AgentStatus = 'idle',
  lastDriver: DriverObservation = {
    kind: 'absent',
    coverage: [],
    outcomes: [],
    cursor: null,
    pid: null,
    reason: 'watch-process-missing',
    runId: null
  }
): BoardObservation {
  const target: TargetObservation = {
    actionObservations: actions.map((action) => ({
      actionId: action.actionId,
      fingerprint: action.fingerprint,
      outcome: 'authorized',
      prompt: action.prompt,
      semanticKey: action.semanticKey,
      slot: action.slot
    })),
    authorizedActions: actions,
    benchStateKeyFingerprint: null,
    containment: null,
    phase: 'I-ready',
    quietReason: null,
    targetKey: actions[0]?.targetKey ?? 'issue:fixture',
    targetPath: actions[0]?.targetPath ?? 'fixture',
    targetFingerprint: ''
  };
  const completeTarget = { ...target, targetFingerprint: targetFingerprint(target) };
  const issueMaster: IssueMasterObservation = {
    selection: 'matched',
    paneId: 'pane-im',
    revision: 4,
    rootRefusal: null,
    sessionId: 'session-im',
    stateChangeSeq: 8,
    status: issueMasterStatus,
    tabId: 'tab-im'
  };
  const lanes: BoardObservation['lanes'] = {
    [FIXTURE_WORKSPACE_ID]: {
      issueMaster,
      identity: {
        kind: 'selected',
        declaration: {
          claimantExecutable: 'claude',
          claimantPid: 42,
          claimantStartedAt: '2026-08-01T00:00:00.000Z',
          cwd: 'D:/repo',
          declaredAt: '2026-08-01T00:00:00.000Z',
          paneId: 'pane-im',
          sessionId: 'session-im',
          workspaceId: FIXTURE_WORKSPACE_ID
        }
      },
      degradedReasons: [],
      health: { kind: 'ok', reasons: [] }
    }
  };
  return {
    observedAt: '2026-08-01T00:00:00.000Z',
    currentObservationExtensions: emptyContainmentExtensions(),
    targets: [completeTarget],
    lanes,
    driver: lastDriver,
    health: deriveHealth(lanes, lastDriver, [completeTarget])
  };
}

export function actionFixture(overrides: Partial<AuthorizedActionSummary> = {}): AuthorizedActionSummary {
  const base = {
    targetKey: 'issue:fixture',
    targetPath: 'fixture',
    phase: 'I-ready' as IssuePhase,
    actionId: 'implementation-execute',
    slot: 'b' as Slot,
    semanticKey: 'implementation_execute',
    prompt: '/implement-issue issues/open/fixture/implementation',
    class: 'supervision-work' as const
  };
  const merged = { ...base, ...overrides };
  return { ...merged, fingerprint: actionSummaryFingerprint(merged) };
}

// Legacy protocol fixtures carry the driver record without the v4 outcome collection.
export function withoutOutcomes(driver: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(driver).filter(([key]) => key !== 'outcomes'));
}

export function knownV1Fixture(current: LivenessState): object {
  const lane = current.lanes[FIXTURE_WORKSPACE_ID];
  const legacyDriver = withoutOutcomes(current.driver);
  return {
    protocol: LIVENESS_PROTOCOL_V1,
    observedAt: current.observedAt,
    targetFingerprints: current.targetFingerprints,
    boardFingerprint: current.boardFingerprint,
    changedSlugs: current.changedSlugs,
    authorizedActions: current.authorizedActions,
    authorizedActionFingerprint: current.authorizedActionFingerprint,
    lastSuccessfullyDeliveredActionFingerprint: lane.lastSuccessfullyDeliveredActionFingerprint,
    issueMaster: lane.issueMaster,
    activityFingerprint: lane.activityFingerprint,
    lastActivityAt: lane.lastActivityAt,
    driver: legacyDriver,
    health: current.health,
    transport: lane.transport,
    lastWake: lane.lastWake,
    extensions: { custom: { retained: true }, session_handoff_bridge: { protocol: 'legacy' } }
  };
}

export function assertThrows(run: () => void, expected: string): void {
  try {
    run();
  } catch (error) {
    if (error instanceof Error && error.message.includes(expected)) return;
    throw error;
  }
  throw new Error(`Expected error containing ${JSON.stringify(expected)}`);
}

export function observationAt(timestamp: string, status: AgentStatus = 'idle', stateChangeSeq = 8): BoardObservation {
  const base = baseObservation([], status);
  const lane = base.lanes[FIXTURE_WORKSPACE_ID];
  return {
    ...base,
    observedAt: timestamp,
    lanes: {
      ...base.lanes,
      [FIXTURE_WORKSPACE_ID]: {
        ...lane,
        issueMaster: {
          selection: 'matched',
          paneId: 'pane-im',
          revision: 4,
          rootRefusal: null,
          sessionId: 'session-im',
          stateChangeSeq,
          status,
          tabId: 'tab-im'
        }
      }
    }
  };
}
