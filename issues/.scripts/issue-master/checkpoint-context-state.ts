import type { TargetRef } from '../pair-orchestrator';
import {
  assertExactKeys,
  parseJsonObject,
  parseString,
  parseTracker,
  validateTrackerSemantics
} from './checkpoint-context-codec';
import {
  CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY,
  CHECKPOINT_CONTEXT_ROTATION_PROTOCOL,
  type CheckpointContextRotationState,
  type CheckpointFingerprint,
  type CheckpointScope,
  type CheckpointStage,
  type CheckpointSuccessorAttempt,
  type CheckpointSuccessorExpectation,
  type CheckpointTracker,
  type CheckpointTrackerRecord,
  type JsonValue
} from './checkpoint-context-model';

export function trackerKey(scope: CheckpointScope): string {
  return `${targetKey(scope.target)}|${scope.slot}`;
}

export function targetKey(target: TargetRef): string {
  return target.target === 'issue' ? `issue:${target.slug}` : `series:${target.series}:${target.leaf}`;
}

function copyTrackers(trackers: Readonly<Record<string, CheckpointTracker>>): Record<string, CheckpointTrackerRecord> {
  return Object.fromEntries(
    Object.entries(trackers).map(([key, tracker]) => [
      key,
      {
        observedRecords: [...tracker.observedRecords],
        sessionId: tracker.sessionId,
        stage: tracker.stage
      }
    ])
  );
}

export function withTracker(
  state: CheckpointContextRotationState,
  scope: CheckpointScope,
  tracker: CheckpointTracker
): CheckpointContextRotationState {
  const trackers = copyTrackers(state.trackers);
  trackers[trackerKey(scope)] = {
    observedRecords: [...tracker.observedRecords],
    sessionId: tracker.sessionId,
    stage: tracker.stage
  };
  return { protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL, trackers };
}

export function emptyCheckpointContextRotationState(): CheckpointContextRotationState {
  return { protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL, trackers: {} };
}

export function parseCheckpointContextRotationState(
  extensions: Readonly<Record<string, JsonValue>>
): CheckpointContextRotationState {
  const raw = extensions[CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY];
  if (raw === undefined) return emptyCheckpointContextRotationState();
  const record = parseJsonObject(raw, CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY);
  assertExactKeys(record, ['protocol', 'trackers'], CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY);
  const protocol = parseString(record.protocol, `${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.protocol`);
  if (protocol !== CHECKPOINT_CONTEXT_ROTATION_PROTOCOL)
    throw new Error(
      `Expected ${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.protocol to be ${CHECKPOINT_CONTEXT_ROTATION_PROTOCOL}`
    );
  const trackersRecord = parseJsonObject(record.trackers, `${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.trackers`);
  const trackers = Object.fromEntries(
    Object.keys(trackersRecord)
      .sort()
      .map((key) => {
        const tracker = parseTracker(
          trackersRecord[key],
          `${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.trackers.${key}`
        );
        validateTrackerSemantics(key, tracker, `${CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY}.trackers.${key}`);
        return [key, tracker];
      })
  );
  return {
    protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL,
    trackers
  };
}

function fingerprintToJson(fingerprint: CheckpointFingerprint): JsonValue {
  return {
    record: { key: fingerprint.record.key, value: fingerprint.record.value },
    sessionId: fingerprint.sessionId,
    slot: fingerprint.slot,
    targetKey: fingerprint.targetKey
  };
}

function attemptToJson(attempt: CheckpointSuccessorAttempt): JsonValue {
  return { actionId: attempt.actionId, semanticKey: attempt.semanticKey };
}

function expectationToJson(expectation: CheckpointSuccessorExpectation | null): JsonValue {
  return expectation === null
    ? null
    : { actionId: expectation.actionId, phase: expectation.phase, semanticKey: expectation.semanticKey };
}

function stageToJson(stage: CheckpointStage): JsonValue {
  if (stage.kind === 'checkpoint-observed') {
    return stage.disposition === 'proven-fresh'
      ? {
          disposition: stage.disposition,
          fingerprint: fingerprintToJson(stage.fingerprint),
          kind: stage.kind,
          threshold: stage.threshold
        }
      : {
          disposition: stage.disposition,
          fingerprint: fingerprintToJson(stage.fingerprint),
          kind: stage.kind,
          threshold: stage.threshold,
          usedTokens: stage.usedTokens
        };
  }
  if (stage.kind === 'clear-requested') {
    return {
      expectedSuccessor: expectationToJson(stage.expectedSuccessor),
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage.kind === 'cleared-with-replacement-session') {
    return {
      expectedSuccessor: expectationToJson(stage.expectedSuccessor),
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      replacementSessionId: stage.replacementSessionId,
      successorAttempt: stage.successorAttempt === null ? null : attemptToJson(stage.successorAttempt),
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage.kind === 'successor-delivered') {
    return {
      attempt: attemptToJson(stage.attempt),
      expectedSuccessor: expectationToJson(stage.expectedSuccessor),
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      replacementSessionId: stage.replacementSessionId,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  if (stage.kind === 'no-successor') {
    return {
      expectedSuccessor: expectationToJson(stage.expectedSuccessor),
      fingerprint: fingerprintToJson(stage.fingerprint),
      kind: stage.kind,
      reason: stage.reason,
      replacementSessionId: stage.replacementSessionId,
      threshold: stage.threshold,
      usedTokens: stage.usedTokens
    };
  }
  return {
    evidence: { ...stage.evidence },
    fingerprint: stage.fingerprint === null ? null : fingerprintToJson(stage.fingerprint),
    kind: stage.kind,
    reason: stage.reason
  };
}

export function writeCheckpointContextRotationState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: CheckpointContextRotationState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY]: {
      protocol: state.protocol,
      trackers: Object.fromEntries(
        Object.entries(state.trackers)
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([key, tracker]) => [
            key,
            {
              observedRecords: tracker.observedRecords.map((record) => ({ key: record.key, value: record.value })),
              sessionId: tracker.sessionId,
              stage: tracker.stage === null ? null : stageToJson(tracker.stage)
            }
          ])
      )
    }
  };
}
