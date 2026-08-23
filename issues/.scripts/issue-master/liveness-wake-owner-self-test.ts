import { parseLivenessState } from './liveness-codec';
import type { DriverObservation } from './liveness-model';
import { renderLivenessState } from './liveness-persistence';
import { assert, nextState } from './liveness-policy';
import { baseObservation } from './liveness-self-test-fixtures';

const WAKE_OWNER: DriverObservation = {
  kind: 'degraded',
  coverage: [],
  outcomes: [],
  cursor: null,
  pid: 4242,
  reason: 'wake-pass-owner',
  runId: null
};

export function runLivenessWakeOwnerSelfTests(): void {
  const state = nextState(null, baseObservation([], 'idle', WAKE_OWNER));
  const parsed = parseLivenessState(renderLivenessState(state), 'wake-owner roundtrip');
  assert(
    parsed.driver.kind === 'degraded' && parsed.driver.reason === 'wake-pass-owner',
    `expected wake owner observation to survive persistence, got ${JSON.stringify(parsed.driver)}`
  );
  assert(
    parsed.health.kind === 'degraded' && parsed.health.reasons.includes('wake-pass-owner'),
    `expected aggregate health to retain wake owner reason, got ${JSON.stringify(parsed.health)}`
  );
}
