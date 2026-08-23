import type { SessionSnapshot } from '../pair-orchestrator';
import type { JsonValue, TargetObservation } from './liveness-model';
import { issueMasterContainmentState, writeIssueMasterContainmentState } from './liveness-containment';
import {
  ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
  observeMergerAttention,
  writeMergerAttentionState
} from './merger-attention';

export function currentBoardObservationExtensions(
  targets: readonly TargetObservation[],
  request: {
    controlRoot: string;
    workspaceId: string;
    snapshot: SessionSnapshot;
    effects: { runHerdr: (args: readonly string[]) => string };
  }
): Readonly<Record<string, JsonValue>> {
  return writeMergerAttentionState(writeIssueMasterContainmentState({}, issueMasterContainmentState(targets)), {
    protocol: ISSUE_MASTER_MERGER_ATTENTION_PROTOCOL,
    current: observeMergerAttention({
      controlRoot: request.controlRoot,
      workspaceId: request.workspaceId,
      snapshot: request.snapshot,
      readDetectionSurface: (paneId) => request.effects.runHerdr(['pane', 'read', paneId, '--source', 'detection'])
    }),
    delivered_key: null
  });
}
