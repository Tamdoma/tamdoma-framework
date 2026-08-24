import {
  livenessStatePath,
  renderLivenessState,
  replacePersistedLivenessState,
  type LivenessState
} from '../../issue-master-liveness';
import type { BoardObservation } from '../liveness-model';
import type { HerdrEventConnectionState } from '../../pair-orchestrator';
import type { WatchdogScope } from './watchdog-contract';

export function persistWatchdogLivenessState(request: {
  scope: WatchdogScope;
  state: LivenessState;
  record(filePath: string, content: string): void;
}): void {
  const { scope, state } = request;
  const persisted = replacePersistedLivenessState(scope.controlRoot, scope.workspaceId, state);
  request.record(livenessStatePath(scope.controlRoot, scope.workspaceId), renderLivenessState(persisted));
}

export function withEventSourceState(
  observation: BoardObservation,
  eventSourceState: HerdrEventConnectionState
): BoardObservation {
  const reason = `herdr-event-source:${eventSourceState}`;
  const lanes = Object.fromEntries(
    Object.entries(observation.lanes).map(([workspaceId, lane]) => {
      if (eventSourceState === 'connected') return [workspaceId, lane];
      const degradedReasons = [...new Set([...lane.degradedReasons, reason])].sort();
      return [
        workspaceId,
        {
          ...lane,
          degradedReasons,
          health:
            lane.health.kind === 'ambiguous' || lane.health.kind === 'dead'
              ? { kind: lane.health.kind, reasons: degradedReasons }
              : { kind: 'degraded' as const, reasons: degradedReasons }
        }
      ];
    })
  );
  return {
    ...observation,
    lanes,
    currentObservationExtensions: {
      ...observation.currentObservationExtensions,
      issue_master_event_source: { protocol: 'issue-master-event-source/v1', state: eventSourceState }
    }
  };
}
