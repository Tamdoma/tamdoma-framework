#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import type { VersionedParsedRunStatus } from '../pair-orchestrator';
import type { DriverObservation } from './liveness-model';

export type DriverCoverageClass = 'covered' | 'degraded' | 'residue' | 'suppressed' | 'uncovered';

// How long an outcome recorded for an earlier step keeps counting as coverage for the current one.
// A healthy driver reaches a freshly advanced step within seconds of its settle observation; a
// wedged loop never reaches it, and before this bound the two were indistinguishable — the target
// read as covered forever and the board stalled silently.
export const DRIVER_EVIDENCE_GRACE_MS = 300_000;

export type DriverCoverageRequest = {
  driver: DriverObservation;
  targetKey: string;
  benchFingerprint: string | null;
  now: string;
  step?: { phase: IssuePhase; nextStep: VersionedParsedRunStatus['next_step'] };
};

export function classifyDriverCoverage(request: DriverCoverageRequest): DriverCoverageClass {
  const { driver, targetKey: targetKeyValue, benchFingerprint } = request;
  if (driver.kind === 'absent') return 'uncovered';
  if (driver.kind === 'degraded') return 'degraded';
  if (benchFingerprint === null) return 'covered';
  const coverage = driver.coverage.find((entry) => entry.targetKey === targetKeyValue);
  if (coverage !== undefined)
    return coverage.benchStateKeyFingerprint === benchFingerprint && coverage.resumePolicy === 'state-change-only'
      ? 'residue'
      : 'covered';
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
