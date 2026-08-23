#!/usr/bin/env bun

import {
  parseLivenessState,
  renderLivenessState,
  type DriverObservation,
  type LivenessState,
  type TransportState
} from '../../../../issue-master-liveness';
import { type ActivePairTarget, type PresentRunStatusRead } from '../../../../lifecycle';
import { type AgentStatus } from '../../../../pair-orchestrator';
import type { CheckpointHostDependencies, SerializedStateUpdater } from '../../watchdog-contract';
import { normalizePath } from '../../../path-normalization';

export function checkpointTestTarget(
  controlRoot: string,
  phase: ActivePairTarget['phase'] = 'P-draft'
): ActivePairTarget {
  return {
    target: 'issue',
    slug: 'checkpoint-fixture',
    phase,
    stateFilePath: 'issues/open/checkpoint-fixture/state.yaml',
    controlRoot: normalizePath(controlRoot),
    pairRoot: 'issues/open/checkpoint-fixture',
    pairFilePath: 'issues/open/checkpoint-fixture/pair.yaml',
    artifactRoot: 'issues/open/checkpoint-fixture',
    sharedArtifactPaths: []
  };
}

export function emptyCheckpointHostDependencies(): CheckpointHostDependencies {
  const unexpected = (): never => {
    throw new Error('unexpected empty checkpoint host access');
  };
  return {
    activeTargets: (): readonly ActivePairTarget[] => [],
    mergePairSession: unexpected,
    readArtifacts: unexpected,
    readConfig: unexpected,
    readPairFile: unexpected,
    readTargetStatus: unexpected,
    readTranscript: unexpected
  };
}

export function checkpointStatus(
  records: PresentRunStatusRead['status']['records'],
  nextStep: PresentRunStatusRead['status']['next_step'] = 'planning.rebuttal.round1.a',
  phase: PresentRunStatusRead['phase'] = 'P-draft'
): PresentRunStatusRead {
  return {
    slug: 'checkpoint-fixture',
    phase,
    runStatusFilePath: 'issues/open/checkpoint-fixture/run-status.yaml',
    statusState: 'present',
    status: { protocol: 'completion-records/v2', next_step: nextStep, records },
    terminalSentence: 'fixture'
  };
}

export function checkpointSnapshotRaw(
  controlRoot: string,
  request: { runtime?: 'claude' | 'pi'; sessionId?: string; status?: AgentStatus }
): string {
  const runtime = request.runtime ?? 'claude';
  const sessionId = request.sessionId ?? 'session-a1';
  const status = request.status ?? 'idle';
  return JSON.stringify({
    id: 'checkpoint',
    result: {
      type: 'session_snapshot',
      snapshot: {
        agents: [
          {
            agent: runtime,
            agent_session: { value: sessionId },
            agent_status: status,
            cwd: controlRoot,
            pane_id: 'pane-a',
            tab_id: 'tab-checkpoint',
            workspace_id: 'ws',
            revision: 1,
            state_change_seq: status === 'working' ? 2 : 1
          },
          {
            agent: 'pi',
            agent_session: { value: 'session-b1' },
            agent_status: 'idle',
            cwd: controlRoot,
            pane_id: 'pane-b',
            tab_id: 'tab-checkpoint',
            workspace_id: 'ws',
            revision: 1,
            state_change_seq: 1
          }
        ],
        layouts: [
          {
            tab_id: 'tab-checkpoint',
            workspace_id: 'ws',
            panes: [
              { pane_id: 'pane-a', rect: { x: 0, y: 0, width: 80, height: 40 } },
              { pane_id: 'pane-b', rect: { x: 82, y: 0, width: 80, height: 40 } }
            ]
          }
        ],
        tabs: [{ tab_id: 'tab-checkpoint', workspace_id: 'ws', label: 'issue:checkpoint-fixture' }],
        panes: [{ pane_id: 'pane-a' }, { pane_id: 'pane-b' }],
        protocol: 1,
        version: '1'
      }
    }
  });
}

export function checkpointLivenessState(
  driver: DriverObservation,
  extensions: LivenessState['extensions'] = {},
  transport: TransportState = { kind: 'idle' }
): LivenessState {
  return parseLivenessState(
    renderLivenessState({
      protocol: 'issue-master-liveness/v6',
      observedAt: '2026-08-01T00:00:00.000Z',
      targetFingerprints: {},
      boardFingerprint: 'checkpoint-board',
      changedSlugs: [],
      authorizedActions: [],
      authorizedActionFingerprint: null,
      lanes: {
        ws: {
          activityFingerprint: 'issue-master-activity',
          degradedReasons: [],
          health: { kind: 'ok', reasons: [] },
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
              workspaceId: 'ws'
            }
          },
          issueMaster: {
            selection: 'matched',
            paneId: 'pane-im',
            revision: 1,
            rootRefusal: null,
            sessionId: 'session-im',
            stateChangeSeq: 1,
            status: 'idle',
            tabId: 'tab-im'
          },
          lastActivityAt: '2026-08-01T00:00:00.000Z',
          lastSuccessfullyDeliveredActionFingerprint: null,
          lastWake: null,
          rotation: { kind: 'monitoring', sessionId: 'session-im', heldEvaluations: 0 },
          transport
        }
      },
      driver,
      health: driver.kind === 'degraded' ? { kind: 'degraded', reasons: [driver.reason] } : { kind: 'ok', reasons: [] },
      extensions
    }),
    'checkpoint liveness fixture'
  );
}

export function checkpointMemoryUpdater(initial: LivenessState): {
  state(): LivenessState;
  updater: SerializedStateUpdater;
} {
  let current = initial;
  return {
    state: (): LivenessState => current,
    updater: {
      commitWake: (nextState: LivenessState): Promise<LivenessState> => {
        current = nextState;
        return Promise.resolve(current);
      },
      mutate: (transform: (current: LivenessState) => LivenessState): Promise<LivenessState> => {
        current = transform(current);
        return Promise.resolve(current);
      },
      readLatest: (): Promise<LivenessState> => Promise.resolve(current)
    }
  };
}
