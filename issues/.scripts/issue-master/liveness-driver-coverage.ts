#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import type { VersionedParsedRunStatus } from '../pair-orchestrator';
import type { DriverObservation } from './liveness-model';

export type DriverCoverageClass = 'covered' | 'degraded' | 'residue' | 'suppressed' | 'uncovered';

export type DriverCoverageRequest = {
  driver: DriverObservation;
  targetKey: string;
  benchFingerprint: string | null;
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
  return request.step === undefined ? 'covered' : classifyOutcomeEvidence(driver, targetKeyValue, request.step);
}

// The per-step outcome join for a driveable, unbenched target: a matching current-step suppression
// degrades, a matching start covers, an old-step outcome covers, and total silence degrades only
// after the run's cursor proves the driver has completed policy work in this run.
function classifyOutcomeEvidence(
  driver: Extract<DriverObservation, { kind: 'live' }>,
  targetKeyValue: string,
  step: { phase: IssuePhase; nextStep: VersionedParsedRunStatus['next_step'] }
): DriverCoverageClass {
  const targetOutcome = driver.outcomes.find((entry) => entry.targetKey === targetKeyValue);
  const outcome =
    targetOutcome?.phase === step.phase && targetOutcome.nextStep === step.nextStep ? targetOutcome : undefined;
  if (outcome?.outcome === 'suppressed') return 'suppressed';
  if (outcome?.outcome === 'dispatch-started') return 'covered';
  if (targetOutcome !== undefined) return 'covered';
  return driver.cursor === null ? 'covered' : 'uncovered';
}
