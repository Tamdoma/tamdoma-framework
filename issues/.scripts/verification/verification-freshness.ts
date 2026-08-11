#!/usr/bin/env bun

import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import type {
  FullSuiteRerunReason,
  VerificationEntry,
  VerificationLedger,
  VerificationRevision,
  VerificationStaleReason,
  VerificationTier
} from './verification-model';
import { verificationLedger } from './verification-model';

// Pure policy. Nothing here runs a command, reads a file, or reads a clock: staleness is a function
// of the recorded evidence and the stated revision, so two readers of one ledger always agree.

export interface VerificationCoverage {
  tier: VerificationTier;
  coveredPaths: readonly string[];
}

// A `full` run covers the repository, so every change reaches it. Every other tier covers exactly the
// prefixes it declared — this is the whole of the proportional-invalidation mapping, and it is what
// keeps an unrelated file change from invalidating a focused result.
export function verificationCovers(coverage: VerificationCoverage, changedPath: string): boolean {
  if (coverage.tier === 'full') return true;
  return coverage.coveredPaths.some(
    (prefix) => changedPath === prefix || changedPath.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`)
  );
}

// The delta between two revisions, by content rather than by name: a file edited in place appears in
// both inventories under the same path and is still a change.
export function changedPathsSince(
  previous: readonly ChangedFileDigest[],
  next: readonly ChangedFileDigest[]
): readonly string[] {
  const before = new Map(previous.map((digest) => [digest.path, digest.contentHash]));
  const after = new Map(next.map((digest) => [digest.path, digest.contentHash]));
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((changedPath) => before.get(changedPath) !== after.get(changedPath))
    .sort((left, right) => left.localeCompare(right));
}

export interface VerificationStaleRequest {
  entry: VerificationEntry;
  ledger: VerificationLedger;
  revision: VerificationRevision;
  changedPaths: readonly string[];
}

// The six triggers, evaluated in the declared order so one entry always reports the same reason. The
// diff trigger is the proportional one; a changed plan requirement and a regenerated payload
// invalidate the whole ledger, because neither states which command it affected.
export function verificationStaleReason(request: VerificationStaleRequest): VerificationStaleReason | undefined {
  const { entry, ledger, revision } = request;
  const currentCommandDigest = revision.commandDigests?.[entry.command];
  const rules: readonly (readonly [VerificationStaleReason, boolean])[] = [
    ['diff-fingerprint-changed', request.changedPaths.some((changedPath) => verificationCovers(entry, changedPath))],
    ['plan-requirements-changed', revision.planRequirementsChanged],
    [
      'generated-payload-changed',
      ledger.payloadHash !== undefined &&
        revision.payloadHash !== undefined &&
        ledger.payloadHash !== revision.payloadHash
    ],
    [
      'environment-changed',
      entry.environmentFingerprint !== undefined &&
        revision.environmentFingerprint !== undefined &&
        entry.environmentFingerprint !== revision.environmentFingerprint
    ],
    [
      'command-definition-changed',
      entry.commandDigest !== undefined &&
        currentCommandDigest !== undefined &&
        entry.commandDigest !== currentCommandDigest
    ],
    ['coverage-challenged', (revision.coverageChallengedEntryIds ?? []).includes(entry.id)]
  ];
  return rules.find(([, triggered]) => triggered)?.[0];
}

export interface VerificationStaleMark {
  entryId: string;
  reason: VerificationStaleReason;
}

export interface VerificationRevisionResult {
  ledger: VerificationLedger;
  staled: readonly VerificationStaleMark[];
}

// Re-keys the ledger to the stated revision and marks exactly the entries that revision invalidated.
// An already-stale entry keeps the reason it first went stale: the earliest cause is the one a
// reviewer has to answer, and re-attributing it to a later revision would hide it.
export function reviseVerificationLedger(request: {
  ledger: VerificationLedger;
  revision: VerificationRevision;
}): VerificationRevisionResult {
  const changedPaths = changedPathsSince(request.ledger.changedFiles, request.revision.changedFiles);
  const staled = request.ledger.entries.flatMap((entry) => {
    if (entry.freshness === 'stale') return [];
    const reason = verificationStaleReason({ entry, ledger: request.ledger, revision: request.revision, changedPaths });
    return reason === undefined ? [] : [{ entryId: entry.id, reason }];
  });
  const reasonById = new Map(staled.map((mark) => [mark.entryId, mark.reason]));
  const entries = request.ledger.entries.map((entry) => {
    const reason = reasonById.get(entry.id);
    return reason === undefined ? entry : { ...entry, freshness: 'stale' as const, staleReason: reason };
  });
  const rekeyed = verificationLedger({
    targetKey: request.ledger.targetKey,
    revision: request.revision,
    existingBaseCommit: request.ledger.baseCommit
  });
  // The quality self-check measured one diff revision and means nothing against another, so it is
  // dropped rather than carried with a stale marker.
  const selfCheck =
    request.ledger.qualitySelfCheck !== undefined && request.ledger.diffFingerprint === request.revision.diffFingerprint
      ? { qualitySelfCheck: request.ledger.qualitySelfCheck }
      : {};
  return { ledger: { ...rekeyed, entries, ...selfCheck }, staled };
}

export type FullSuiteGuardVerdict =
  | { kind: 'not-full-tier' }
  | { kind: 'first-full-run'; reason?: FullSuiteRerunReason }
  | { kind: 'repeat-with-reason'; priorEntryId: string; reason: FullSuiteRerunReason }
  | { kind: 'unjustified-repeat'; priorEntryId: string };

// Reports; never blocks. A second full run against an unchanged revision is legitimate whenever the
// operator or a reviewer wants it — the control is that the run has to say which of the closed
// reasons it is, and `unjustified-repeat` is the ledger recording that it did not.
export function assessFullSuiteRun(request: {
  ledger: VerificationLedger;
  command: string;
  cwd: string;
  tier: VerificationTier;
  reason?: FullSuiteRerunReason;
}): FullSuiteGuardVerdict {
  if (request.tier !== 'full') return { kind: 'not-full-tier' };
  const prior = request.ledger.entries.find(
    (entry) =>
      entry.tier === 'full' &&
      entry.command === request.command &&
      entry.cwd === request.cwd &&
      entry.freshness === 'fresh' &&
      entry.exitCode === 0
  );
  if (prior === undefined)
    return request.reason === undefined
      ? { kind: 'first-full-run' }
      : { kind: 'first-full-run', reason: request.reason };
  return request.reason === undefined
    ? { kind: 'unjustified-repeat', priorEntryId: prior.id }
    : { kind: 'repeat-with-reason', priorEntryId: prior.id, reason: request.reason };
}

export type VerificationMergeGate =
  | { kind: 'satisfied'; entryId: string; command: string }
  | { kind: 'blocked'; reason: 'no-full-entry' | 'stale-full-entry' | 'failed-full-entry' };

// The final-merge invariant, stated once and only here: merge readiness is a fresh, passing,
// full-tier result. There is no other expression of it, so no consumer can assemble merge readiness
// out of focused entries or out of a stale full run.
export function verificationMergeGate(ledger: VerificationLedger): VerificationMergeGate {
  const full = ledger.entries.filter((entry) => entry.tier === 'full');
  const satisfied = full.find((entry) => entry.freshness === 'fresh' && entry.exitCode === 0);
  if (satisfied !== undefined) return { kind: 'satisfied', entryId: satisfied.id, command: satisfied.command };
  if (full.length === 0) return { kind: 'blocked', reason: 'no-full-entry' };
  return full.some((entry) => entry.freshness === 'fresh')
    ? { kind: 'blocked', reason: 'failed-full-entry' }
    : { kind: 'blocked', reason: 'stale-full-entry' };
}

// What a consumer of somebody else's evidence still has to run for itself. This is the reuse half of
// the ledger's contract and its only mechanical part: it says which recorded results a reviewer may
// take as given, never whether the diff meets its contract. Judgment is never on this list.
export const VERIFICATION_REPRODUCTION_REASONS = [
  'stale-evidence',
  'recorded-failure',
  'risk-critical-surface'
] as const;

export type VerificationReproductionReason = (typeof VERIFICATION_REPRODUCTION_REASONS)[number];

export interface VerificationReproductionMark {
  entryId: string;
  command: string;
  reason: VerificationReproductionReason;
}

// A stale result does not stand for this revision at all, and a recorded failure is a red gate the
// consumer has to see for itself. The third reason is the risk case: a still-passing focused or
// affected result whose declared coverage includes a surface the caller named risk-critical is
// reproduced rather than reused. A `full` result is deliberately exempt from that third reason — it
// covers the repository, so "the change touched a risky path" is true of every full entry, and
// reproducing it is exactly the duplicate `assessFullSuiteRun` exists to make visible.
export function verificationReproductionReason(request: {
  entry: VerificationEntry;
  riskyPaths: readonly string[];
}): VerificationReproductionReason | undefined {
  if (request.entry.freshness === 'stale') return 'stale-evidence';
  if (request.entry.exitCode !== 0) return 'recorded-failure';
  if (request.entry.tier === 'full') return undefined;
  return request.riskyPaths.some((riskyPath) => verificationCovers(request.entry, riskyPath))
    ? 'risk-critical-surface'
    : undefined;
}

export interface VerificationEvidenceSummary {
  freshEntryIds: readonly string[];
  staleEntryIds: readonly string[];
  reproduce: readonly VerificationReproductionMark[];
  mergeGate: VerificationMergeGate;
}

// The whole of what a packet tells a consumer about recorded evidence. `freshEntryIds` and
// `staleEntryIds` are the factual split; `reproduce` is the obligation, which is why a fresh entry
// can appear on both — fresh means the record stands for this revision, not that citing it is
// enough.
export function verificationEvidenceSummary(request: {
  ledger: VerificationLedger;
  riskyPaths: readonly string[];
}): VerificationEvidenceSummary {
  const marks = request.ledger.entries.flatMap((entry) => {
    const reason = verificationReproductionReason({ entry, riskyPaths: request.riskyPaths });
    return reason === undefined ? [] : [{ entryId: entry.id, command: entry.command, reason }];
  });
  return {
    freshEntryIds: request.ledger.entries.filter((entry) => entry.freshness === 'fresh').map((entry) => entry.id),
    staleEntryIds: request.ledger.entries.filter((entry) => entry.freshness === 'stale').map((entry) => entry.id),
    reproduce: marks,
    mergeGate: verificationMergeGate(request.ledger)
  };
}
