import { assert } from '../checkpoint-context-codec';
import {
  CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY,
  CHECKPOINT_CONTEXT_ROTATION_PROTOCOL,
  type JsonObject,
  type JsonValue
} from '../checkpoint-context-model';
import { pruneCheckpointState, recordCheckpointObservation, sortCheckpointScopes } from '../checkpoint-context-policy';
import {
  parseCheckpointContextRotationState,
  withTracker,
  writeCheckpointContextRotationState
} from '../checkpoint-context-state';
import type { CheckpointScenario } from './checkpoint-context-scenario-self-test';

function jsonObject(value: JsonValue | undefined, label: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`Expected ${label} object`);
  return value;
}

function assertRoundTripAndPruning(scenario: CheckpointScenario): void {
  const rendered = writeCheckpointContextRotationState({ custom: { keep: true } }, scenario.cleared);
  const parsed = parseCheckpointContextRotationState(rendered);
  assert(parsed.trackers['issue:alpha|a']?.sessionId === 'session-a2', 'expected parse/render round-trip');
  assert(
    jsonObject(writeCheckpointContextRotationState({ custom: { keep: true } }, parsed).custom, 'custom').keep === true,
    'expected foreign extension preservation'
  );
  const pruned = pruneCheckpointState(
    withTracker(parsed, scenario.scopeB, { observedRecords: [], sessionId: 'session-b1', stage: null }),
    [scenario.scopeA]
  );
  assert(pruned.trackers['issue:beta|b'] === undefined, 'expected missing target pruning');
  assert(
    sortCheckpointScopes([scenario.scopeB, scenario.scopeA])[0] === scenario.scopeA,
    'expected deterministic sorting'
  );
}

function assertStrictNamespace(): void {
  let rejected = false;
  try {
    parseCheckpointContextRotationState({
      checkpoint_context_rotation: { extra: true, protocol: CHECKPOINT_CONTEXT_ROTATION_PROTOCOL, trackers: {} }
    });
  } catch (error) {
    rejected = error instanceof Error && error.message.includes('Unexpected checkpoint_context_rotation field');
  }
  assert(rejected, 'expected strict namespace parsing');
}

function assertMalformedStageRejected(
  validExtension: JsonObject,
  mutate: (stage: JsonObject, tracker: JsonObject) => void,
  message: string
): void {
  const malformed = structuredClone(validExtension);
  const trackers = jsonObject(malformed.trackers, 'trackers');
  const tracker = jsonObject(trackers['issue:alpha|a'], 'tracker');
  const stage = jsonObject(tracker.stage, 'stage');
  mutate(stage, tracker);
  let rejected = false;
  try {
    parseCheckpointContextRotationState({ [CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY]: malformed });
  } catch (error) {
    rejected = error instanceof Error;
  }
  assert(rejected, message);
}

function assertMalformedClearStages(scenario: CheckpointScenario): void {
  const extension = jsonObject(
    writeCheckpointContextRotationState({}, scenario.cleared)[CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY],
    'checkpoint extension'
  );
  assertMalformedStageRejected(
    extension,
    (stage) => {
      jsonObject(stage.fingerprint, 'fingerprint').targetKey = 'issue:other';
    },
    'expected mismatched tracker fingerprint rejection'
  );
  assertMalformedStageRejected(
    extension,
    (_stage, tracker) => {
      tracker.sessionId = 'session-other';
    },
    'expected mismatched tracker session rejection'
  );
  assertMalformedStageRejected(
    extension,
    (stage) => {
      stage.threshold = -0.1;
    },
    'expected invalid threshold rejection'
  );
  assertMalformedStageRejected(
    extension,
    (stage) => {
      stage.usedTokens = -0.1;
    },
    'expected invalid used tokens rejection'
  );
  assertMalformedStageRejected(
    extension,
    (stage) => {
      stage.usedTokens = 1.1;
    },
    'expected non-integer used tokens rejection'
  );
  assertMalformedStageRejected(
    extension,
    (stage) => {
      stage.replacementSessionId = 'session-a1';
    },
    'expected unchanged replacement session rejection'
  );
}

function assertMalformedObservations(scenario: CheckpointScenario): void {
  const malformed = jsonObject(
    writeCheckpointContextRotationState({}, scenario.aboveObserved)[CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY],
    'observation extension'
  );
  const tracker = jsonObject(jsonObject(malformed.trackers, 'trackers')['issue:alpha|a'], 'tracker');
  delete jsonObject(tracker.stage, 'stage').disposition;
  let rejected = false;
  try {
    parseCheckpointContextRotationState({ [CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY]: malformed });
  } catch (error) {
    rejected = error instanceof Error;
  }
  assert(rejected, 'expected missing checkpoint disposition rejection');
  const provenFresh = recordCheckpointObservation({
    disposition: 'proven-fresh',
    fingerprint: scenario.laterFingerprint,
    observedRecords: [
      ...scenario.baselineRecords,
      { key: 'planning.rebuttal.round1.a', value: 'complete' },
      { key: 'planning.rebuttal.round2.classify', value: 'not-required' }
    ],
    scope: scenario.scopeA,
    state: scenario.belowThreshold,
    threshold: 150
  });
  const malformedFresh = jsonObject(
    writeCheckpointContextRotationState({}, provenFresh)[CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY],
    'proven fresh extension'
  );
  const freshTracker = jsonObject(jsonObject(malformedFresh.trackers, 'trackers')['issue:alpha|a'], 'tracker');
  jsonObject(freshTracker.stage, 'stage').usedTokens = 0;
  rejected = false;
  try {
    parseCheckpointContextRotationState({ [CHECKPOINT_CONTEXT_ROTATION_EXTENSION_KEY]: malformedFresh });
  } catch (error) {
    rejected = error instanceof Error;
  }
  assert(rejected, 'expected proven-fresh usage rejection');
}

export function runCheckpointContextCodecSelfTests(scenario: CheckpointScenario): void {
  assertRoundTripAndPruning(scenario);
  assertStrictNamespace();
  assertMalformedClearStages(scenario);
  assertMalformedObservations(scenario);
}
