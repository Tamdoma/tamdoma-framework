import { DEADMAN_MS, type LivenessState, type WorkspaceIssueMasterLane } from '../liveness-model';
import {
  advanceMonitorEpoch,
  bindMonitorWatcher,
  classifyMonitorWatcher,
  laneBindingKey,
  laneWakeWatcherKey,
  monitorBinding,
  parseIssueMasterMonitorEpochState,
  reconcileMonitorBinding,
  retireMonitorWatchers,
  writeIssueMasterMonitorEpochState,
  type MonitorEpochState
} from '../monitor-epochs';

interface ObservedLaneBinding {
  paneId: string;
  sessionId: string;
}

function observedLaneBinding(lane: WorkspaceIssueMasterLane): ObservedLaneBinding | null {
  const paneId = lane.issueMaster.paneId;
  const sessionId = lane.identity.kind === 'selected' ? lane.identity.declaration.sessionId : null;
  return paneId === null || sessionId === null ? null : { paneId, sessionId };
}

function sortedLanes(state: LivenessState): readonly (readonly [string, WorkspaceIssueMasterLane])[] {
  return Object.entries(state.lanes).sort(([left], [right]) => left.localeCompare(right));
}

function reconcileLaneEpochs(state: LivenessState): MonitorEpochState {
  let epochs = parseIssueMasterMonitorEpochState(state.extensions);
  for (const [workspaceId, lane] of sortedLanes(state)) {
    const observed = observedLaneBinding(lane);
    if (observed === null) continue;
    epochs = reconcileMonitorBinding(epochs, {
      at: state.observedAt,
      bindingKey: laneBindingKey(workspaceId),
      paneId: observed.paneId,
      sessionId: observed.sessionId
    });
  }
  return epochs;
}

function withMonitorEpochs(state: LivenessState, epochs: MonitorEpochState): LivenessState {
  return { ...state, extensions: writeIssueMasterMonitorEpochState(state.extensions, epochs) };
}

export function isWakeStarved(state: LivenessState, lane: WorkspaceIssueMasterLane): boolean {
  return (
    lane.transport.kind === 'committed' &&
    Date.parse(state.observedAt) - Date.parse(lane.transport.committedAt) >= DEADMAN_MS &&
    lane.transport.actionFingerprint !== state.authorizedActionFingerprint
  );
}

// A committed wake is the lane's own predecessor monitor: it is a send whose delivery was
// never confirmed, and today it latches forever, blocking every later wake. Once the epoch
// its watcher was bound to has advanced — the pane was replaced or the session rotated —
// the wake can no longer be confirmed against anything live, so it retires to idle.
export function retireStaleLaneMonitors(state: LivenessState): LivenessState {
  const epochs = reconcileLaneEpochs(state);
  const lanes = Object.fromEntries(
    sortedLanes(state).map(([workspaceId, lane]) => [
      workspaceId,
      lane.transport.kind === 'committed' &&
      (classifyMonitorWatcher(epochs, laneWakeWatcherKey(workspaceId)).kind === 'retired' || isWakeStarved(state, lane))
        ? { ...lane, transport: { kind: 'idle' as const } }
        : lane
    ])
  );
  return withMonitorEpochs({ ...state, lanes }, epochs);
}

export function bindLaneWakeMonitor(
  state: LivenessState,
  request: { at: string; expectedAction: string; paneId: string; sessionId: string; workspaceId: string }
): LivenessState {
  return withMonitorEpochs(
    state,
    bindMonitorWatcher(parseIssueMasterMonitorEpochState(state.extensions), {
      at: request.at,
      bindingKey: laneBindingKey(request.workspaceId),
      expectedAction: request.expectedAction,
      paneId: request.paneId,
      sessionId: request.sessionId,
      targetKey: 'issue-master-board',
      watcherKey: laneWakeWatcherKey(request.workspaceId),
      workspaceId: request.workspaceId
    })
  );
}

export function retireLaneWakeMonitor(state: LivenessState, workspaceId: string): LivenessState {
  return withMonitorEpochs(
    state,
    retireMonitorWatchers(parseIssueMasterMonitorEpochState(state.extensions), laneBindingKey(workspaceId))
  );
}

// The rotation boundary retires the predecessor's monitors immediately instead of waiting
// for the next poll to notice the replacement session.
export function advanceLaneEpochOnAdoption(
  state: LivenessState,
  request: { at: string; paneId: string; sessionId: string; workspaceId: string }
): LivenessState {
  const epochs = parseIssueMasterMonitorEpochState(state.extensions);
  const binding = monitorBinding(epochs, laneBindingKey(request.workspaceId));
  if (binding?.pane_id === request.paneId && binding.session_id === request.sessionId) return state;
  return withMonitorEpochs(
    state,
    advanceMonitorEpoch(epochs, {
      at: request.at,
      bindingKey: laneBindingKey(request.workspaceId),
      cause: 'acknowledged-clear',
      paneId: request.paneId,
      sessionId: request.sessionId
    })
  );
}
