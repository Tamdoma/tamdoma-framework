import { parseLivenessState } from './liveness-codec';
import {
  ESCALATION_HOLD_MS,
  ESCALATION_REPEAT_MS,
  ISSUE_MASTER_ESCALATION_EXTENSION_KEY,
  ISSUE_MASTER_ESCALATION_PROTOCOL,
  emptyIssueMasterEscalationState,
  evaluateEscalation,
  parseIssueMasterEscalationState,
  writeIssueMasterEscalationState,
  type EscalationEvaluation,
  type EscalationState
} from './liveness-escalation';
import type { HealthState, LivenessState } from './liveness-model';
import { renderLivenessState } from './liveness-persistence';
import { assert, nextState } from './liveness-policy';
import { assertThrows, baseObservation } from './liveness-self-test-fixtures';

const AMBIGUOUS: HealthState = { kind: 'ambiguous', reasons: ['duplicate-tabs'] };
const DEAD: HealthState = { kind: 'dead', reasons: ['absent'] };
const HEALTHY: HealthState = { kind: 'ok', reasons: [] };
const DEGRADED: HealthState = { kind: 'degraded', reasons: ['diagnostics-malformed'] };
const START_MS = Date.parse('2026-08-01T00:00:00.000Z');

function evaluate(escalationState: EscalationState, health: HealthState, nowMs: number): EscalationEvaluation {
  return evaluateEscalation({
    escalationState,
    health,
    holdMs: ESCALATION_HOLD_MS,
    nowMs,
    repeatMs: ESCALATION_REPEAT_MS
  });
}

function escalationFixtureState(): LivenessState {
  return {
    ...nextState(null, baseObservation([])),
    targetFingerprints: {},
    boardFingerprint: 'board',
    changedSlugs: [],
    authorizedActions: [],
    authorizedActionFingerprint: null,
    extensions: {}
  };
}

function assertHoldAndRepeatSemantics(opened: EscalationEvaluation): EscalationEvaluation {
  const beforeHold = evaluate(opened.observedState, AMBIGUOUS, START_MS + ESCALATION_HOLD_MS - 1);
  assert(beforeHold.action === 'none', 'expected no escalation one millisecond before the hold');

  const atHold = evaluate(opened.observedState, AMBIGUOUS, START_MS + ESCALATION_HOLD_MS);
  assert(atHold.action === 'escalate', 'expected an escalation exactly at the hold boundary');
  assert(
    atHold.action === 'escalate' && atHold.observedState.episode?.last_escalated_at === null,
    'expected the observed state to leave the cadence slot unconsumed'
  );
  assert(
    atHold.action === 'escalate' && atHold.deliveredState.episode?.last_escalated_at === '2026-08-01T00:30:00.000Z',
    'expected the delivered state to consume the cadence slot'
  );
  assert(
    atHold.action === 'escalate' &&
      atHold.payloadFacts.muteMs === ESCALATION_HOLD_MS &&
      atHold.payloadFacts.kind === 'ambiguous',
    'expected payload facts to carry the mute duration and health kind'
  );
  return atHold;
}

function assertDedupAndTransition(delivered: EscalationState): void {
  assert(
    evaluate(delivered, AMBIGUOUS, START_MS + ESCALATION_HOLD_MS + ESCALATION_REPEAT_MS - 1).action === 'none',
    'expected dedup inside the repeat interval'
  );
  assert(
    evaluate(delivered, AMBIGUOUS, START_MS + ESCALATION_HOLD_MS + ESCALATION_REPEAT_MS).action === 'escalate',
    'expected a repeat escalation at the repeat interval'
  );

  const transitioned = evaluate(delivered, DEAD, START_MS + ESCALATION_HOLD_MS + ESCALATION_REPEAT_MS);
  assert(
    transitioned.action === 'escalate' && transitioned.payloadFacts.kind === 'dead',
    'expected an ambiguous-to-dead transition to report the new kind'
  );
  assert(
    transitioned.observedState.episode?.first_unhealthy_at === '2026-08-01T00:00:00.000Z',
    'expected an ambiguous-to-dead transition to stay inside the same episode'
  );
}

function assertRecoverySemantics(opened: EscalationEvaluation, delivered: EscalationState): void {
  const undeliveredClose = evaluate(opened.observedState, HEALTHY, START_MS + 60_000);
  assert(
    undeliveredClose.action === 'none' && undeliveredClose.observedState.episode === null,
    'expected an episode that never escalated to close silently'
  );
  assert(
    evaluate(emptyIssueMasterEscalationState(), HEALTHY, START_MS).action === 'none',
    'expected healthy observations with no episode to stay quiet'
  );
  assert(
    evaluate(emptyIssueMasterEscalationState(), DEGRADED, START_MS).action === 'none',
    'expected degraded health to produce no escalation'
  );

  const allClear = evaluate(delivered, HEALTHY, START_MS + ESCALATION_HOLD_MS + 60_000);
  assert(allClear.action === 'all-clear', 'expected recovery after a sent escalation to emit one all-clear');
  assert(
    allClear.action === 'all-clear' && allClear.observedState.episode !== null,
    'expected an undelivered all-clear to retain the episode for retry'
  );
  assert(
    allClear.action === 'all-clear' && allClear.deliveredState.episode === null,
    'expected a delivered all-clear to reset escalation state'
  );
  assert(
    allClear.action === 'all-clear' && allClear.payloadFacts.kind === 'ambiguous',
    'expected the all-clear to name the kind that was muting'
  );

  const afterRecovery = allClear.action === 'all-clear' ? allClear.deliveredState : emptyIssueMasterEscalationState();
  const freshEpisode = evaluate(afterRecovery, AMBIGUOUS, START_MS + 10_000_000);
  assert(freshEpisode.action === 'none', 'expected a fresh episode after recovery to restart its own hold');
  assert(
    evaluate(freshEpisode.observedState, AMBIGUOUS, START_MS + 10_000_000 + ESCALATION_HOLD_MS).action === 'escalate',
    'expected the fresh episode to escalate after its own full hold'
  );
}

function assertCodecSemantics(openState: EscalationState): void {
  const roundTripped = parseLivenessState(
    renderLivenessState({
      ...escalationFixtureState(),
      extensions: writeIssueMasterEscalationState({ foreign: { keep: true } }, openState)
    }),
    'escalation-round-trip'
  );
  assert(
    JSON.stringify(parseIssueMasterEscalationState(roundTripped.extensions)) === JSON.stringify(openState),
    'expected escalation state to survive a render/parse round trip'
  );
  assert(
    JSON.stringify(roundTripped.extensions.foreign) === JSON.stringify({ keep: true }),
    'expected an unrelated extension namespace to survive an escalation write'
  );

  assertThrows(
    () =>
      parseIssueMasterEscalationState({
        [ISSUE_MASTER_ESCALATION_EXTENSION_KEY]: { protocol: 'issue-master-escalation/v0', episode: null }
      }),
    `${ISSUE_MASTER_ESCALATION_EXTENSION_KEY}.protocol`
  );
  assertThrows(
    () =>
      parseIssueMasterEscalationState({
        [ISSUE_MASTER_ESCALATION_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_ESCALATION_PROTOCOL,
          episode: null,
          unexpected: 1
        }
      }),
    'unexpected key(s): unexpected'
  );
  assertThrows(
    () =>
      parseIssueMasterEscalationState({
        [ISSUE_MASTER_ESCALATION_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_ESCALATION_PROTOCOL,
          episode: {
            first_unhealthy_at: '2026-08-01T00:00:00.000Z',
            last_kind: 'flapping',
            last_reasons: [],
            last_escalated_at: null
          }
        }
      }),
    `${ISSUE_MASTER_ESCALATION_EXTENSION_KEY}.episode.last_kind`
  );
}

export function runLivenessEscalationSelfTests(): void {
  assert(
    parseIssueMasterEscalationState({}).episode === null,
    'expected an absent escalation namespace to parse as an empty state'
  );
  assert(
    parseIssueMasterEscalationState({}).protocol === ISSUE_MASTER_ESCALATION_PROTOCOL,
    'expected the empty escalation state to carry the current protocol'
  );

  const opened = evaluate(emptyIssueMasterEscalationState(), AMBIGUOUS, START_MS);
  assert(
    opened.action === 'none' && opened.observedState.episode?.first_unhealthy_at === '2026-08-01T00:00:00.000Z',
    'expected the first unhealthy observation to open an episode without escalating'
  );

  const atHold = assertHoldAndRepeatSemantics(opened);
  const delivered = atHold.action === 'escalate' ? atHold.deliveredState : emptyIssueMasterEscalationState();
  assertDedupAndTransition(delivered);
  assertRecoverySemantics(opened, delivered);
  assertCodecSemantics(atHold.observedState);
}
