#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import type { VersionedParsedRunStatus } from '../pair-orchestrator';
import type { DriverCoverageClass, DriverObservation, DriverOutcomeSummary } from './liveness-model';

export type { DriverCoverageClass } from './liveness-model';

// How long an outcome recorded for an earlier step keeps counting as coverage for the current one.
// A healthy driver reaches a freshly advanced step within seconds of its settle observation; a
// wedged loop never reaches it, and before this bound the two were indistinguishable — the target
// read as covered forever and the board stalled silently.
export const DRIVER_EVIDENCE_GRACE_MS = 300_000;

// Exit classes whose journal row reports a failed dispatch rather than progress. The driver keeps
// journaling while it fails, so counting these rows as coverage is what made the watchdog silent
// exactly when the driver was failing.
export const FAILURE_EXIT_CLASSES: readonly string[] = ['command-transport', 'retry-exhausted'];

// Emitted suppression repeats climb 1, 2, 4, 8 …, so escalating past two emissions bounds a
// suppression storm at the fourth repeat of the same target/next_step instead of never.
export const SUPPRESSION_REPEAT_LIMIT = 2;

// Suppressions whose repetition is the healthy signature of waiting on a named owner, not a storm.
// `owned-pending` re-confirms on every pass that the step's action is owned by an in-flight
// dispatch, and it only stays that class while the owned bench still has re-observation budget to
// spend. A spent budget takes no further reading, so that hold can never end on its own — it
// reports `owned-unresolved`, deliberately absent from this list, and escalates on repeat.
// `wip-queued` waits on another lane's footprint whose owner's own health is where a wedge would
// surface. `cycle-pending` is named loudly once via the footprint-cycle notification and then pends
// by design until the operator releases a D-merge gate. None of these carry wedge evidence, so
// their repeats never escalate.
export const BENIGN_REPEAT_EXIT_CLASSES: readonly string[] = ['owned-pending', 'wip-queued', 'cycle-pending'];

export type DriverCoverageRequest = {
  driver: DriverObservation;
  targetKey: string;
  benchFingerprint: string | null;
  now: string;
  step?: { phase: IssuePhase; nextStep: VersionedParsedRunStatus['next_step'] };
};

// Progress evidence, not journaling evidence: a failure or a storm names itself here so the
// observation can surface the driver's own reason instead of a generic silence.
export interface DriverFailureEvidence {
  exitClass: string;
  reason: string;
  repeatCount: number;
}

function staleStateChangeFailure(request: DriverCoverageRequest): DriverFailureEvidence | null {
  if (request.driver.kind !== 'live' || request.benchFingerprint === null) return null;
  const coverage = request.driver.coverage.find((entry) => entry.targetKey === request.targetKey);
  return coverage?.resumePolicy === 'state-change-only' &&
    coverage.benchStateKeyFingerprint !== request.benchFingerprint
    ? { exitClass: 'state-change-only', reason: 'bench-state-changed', repeatCount: 1 }
    : null;
}

function currentStepOutcome(
  driver: DriverObservation,
  targetKeyValue: string,
  step: DriverCoverageRequest['step']
): DriverOutcomeSummary | undefined {
  if (driver.kind !== 'live' || step === undefined) return undefined;
  const outcome = driver.outcomes.find((entry) => entry.targetKey === targetKeyValue);
  return outcome?.phase === step.phase && outcome.nextStep === step.nextStep ? outcome : undefined;
}

export function outcomeFailureEvidence(outcome: DriverOutcomeSummary): DriverFailureEvidence | null {
  const reason = outcome.outcome === 'suppressed' ? outcome.reason : outcome.startEvidence;
  if (FAILURE_EXIT_CLASSES.includes(outcome.exitClass))
    return { exitClass: outcome.exitClass, reason, repeatCount: outcome.repeatCount };
  if (
    outcome.outcome === 'suppressed' &&
    outcome.repeatCount > SUPPRESSION_REPEAT_LIMIT &&
    !BENIGN_REPEAT_EXIT_CLASSES.includes(outcome.exitClass)
  )
    return {
      exitClass: outcome.exitClass,
      reason: `${reason} repeat=${String(outcome.repeatCount)}`,
      repeatCount: outcome.repeatCount
    };
  return null;
}

export function driverFailureEvidence(request: DriverCoverageRequest): DriverFailureEvidence | null {
  const outcome = currentStepOutcome(request.driver, request.targetKey, request.step);
  if (outcome !== undefined) {
    const evidence = outcomeFailureEvidence(outcome);
    if (evidence !== null) return evidence;
  }
  return staleStateChangeFailure(request);
}

// The driver acknowledged this exact step only when it journaled a start for it. A suppression row
// — including a storm that journals on every cycle — is explicitly not an acknowledgement.
export function driverAcknowledgedStep(request: DriverCoverageRequest): boolean {
  return currentStepOutcome(request.driver, request.targetKey, request.step)?.outcome === 'dispatch-started';
}

export function classifyDriverCoverage(request: DriverCoverageRequest): DriverCoverageClass {
  const { driver, targetKey: targetKeyValue, benchFingerprint } = request;
  if (driver.kind === 'absent') return 'uncovered';
  if (driver.kind === 'degraded') return 'degraded';
  if (driverFailureEvidence(request) !== null) return 'failing';
  if (benchFingerprint === null) return 'covered';
  const coverage = driver.coverage.find((entry) => entry.targetKey === targetKeyValue);
  if (coverage !== undefined) {
    if (coverage.resumePolicy !== 'state-change-only') return 'covered';
    // A bench downgraded to state-change-only is waiting for a state change it has already been
    // given: a fingerprint mismatch means the state moved and the driver did not.
    return coverage.benchStateKeyFingerprint === benchFingerprint ? 'residue' : 'failing';
  }
  return request.step === undefined
    ? 'covered'
    : classifyOutcomeEvidence(driver, targetKeyValue, request.now, request.step);
}

// The per-step outcome join for a driveable, unbenched target: a matching current-step suppression
// degrades, a matching start covers, an old-step outcome covers only within the evidence grace
// window, and total silence degrades only after the run's cursor proves the driver has completed
// policy work in this run. An old-step outcome past the grace window is a wedged loop, not a
// driver on its way: the step advanced, the poll is one second, and nothing has been journaled
// for the current step since.
function classifyOutcomeEvidence(
  driver: Extract<DriverObservation, { kind: 'live' }>,
  targetKeyValue: string,
  now: string,
  step: { phase: IssuePhase; nextStep: VersionedParsedRunStatus['next_step'] }
): DriverCoverageClass {
  const targetOutcome = driver.outcomes.find((entry) => entry.targetKey === targetKeyValue);
  const outcome =
    targetOutcome?.phase === step.phase && targetOutcome.nextStep === step.nextStep ? targetOutcome : undefined;
  if (outcome?.outcome === 'suppressed') return 'suppressed';
  if (outcome?.outcome === 'dispatch-started') return 'covered';
  if (targetOutcome !== undefined) return staleOutcomeEvidence(targetOutcome.observedAt, now);
  return driver.cursor === null ? 'covered' : 'uncovered';
}

// Age-unknown evidence (a summary persisted before observedAt existed, or an unparseable stamp)
// keeps the old always-covered reading rather than declaring a stall it cannot prove.
function staleOutcomeEvidence(observedAt: string, now: string): DriverCoverageClass {
  const observedMs = Date.parse(observedAt);
  const nowMs = Date.parse(now);
  if (Number.isNaN(observedMs) || Number.isNaN(nowMs)) return 'covered';
  return nowMs - observedMs > DRIVER_EVIDENCE_GRACE_MS ? 'uncovered' : 'covered';
}
