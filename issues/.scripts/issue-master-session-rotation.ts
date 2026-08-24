#!/usr/bin/env bun

export { parseHandoffBridge, parseStatuslineMetric, renderHandoffBridge } from './issue-master/session-rotation-codec';
export type {
  AdvanceRotationRequest,
  AdvanceRotationResult,
  ClearDeliveryResult,
  ContextMetric,
  GitObservationRequest,
  HandoffBridgeState,
  ObservationResult,
  OperatorClearMarker,
  PathObservationResult,
  RotationEffects,
  RotationSession,
  RotationState,
  RotationWarning
} from './issue-master/session-rotation-codec';
export {
  advanceSessionRotation,
  expectedSuccessorPath,
  highestRootHandoff,
  ROTATION_HOLD_ESCALATION_EVALUATIONS
} from './issue-master/session-rotation-policy';

if (import.meta.main && process.argv.includes('--self-test')) {
  import('./issue-master/session-rotation-self-test')
    .then(({ runSelfTest }) => runSelfTest())
    .catch((error) => {
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
      process.exit(1);
    });
}
