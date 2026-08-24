#!/usr/bin/env bun

import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import { contentDigest, diffFingerprint } from '../task-recovery/recovery-fingerprint';
import type {
  FullSuiteRerunReason,
  VerificationEntry,
  VerificationLedger,
  VerificationRequirement,
  VerificationRevision,
  VerificationStaleReason,
  VerificationTier
} from './verification-model';
import { verificationEntryIdentity, verificationLedger } from './verification-model';
import { certificateFor, verificationRequirements } from './verification-requirements';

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

// The content identity of what one command covers at one revision, and the whole memoization input:
// the covered slice of the changed-file inventory, hashed the way the whole inventory is. A file the
// inventory does not list is identical to the merge base by construction, so it cannot contribute a
// difference and its absence is not a gap.
export function verificationCoverageHash(request: {
  coverage: VerificationCoverage;
  changedFiles: readonly ChangedFileDigest[];
}): string {
  const coveredPaths = [...new Set(request.coverage.coveredPaths)].sort((left, right) => left.localeCompare(right));
  const contentFingerprint = diffFingerprint(
    request.changedFiles.filter((digest) => verificationCovers(request.coverage, digest.path))
  );
  return contentDigest(Buffer.from(JSON.stringify([request.coverage.tier, coveredPaths, contentFingerprint]), 'utf8'));
}

// Paths that record what the lifecycle is doing rather than what it ships: seeds, plans, position
// files, slot state, continuity notes. No verification command executes them, so an edit to one
// cannot change any suite's result — and expiring the full gate on every plan write is what made a
// one-line repair pay a full-suite run per bookkeeping edit. They are excluded from the staleness
// delta only: the ledger's own `changedFiles` inventory still lists them, which is what merge
// acceptance reads, so the merge-time inventory sees everything it always did.
export const VERIFICATION_BOOKKEEPING_PATHS: readonly string[] = [
  'issues/open/',
  'issues/closed/',
  'issues/continuity/',
  'issues/run/',
  'issues/precedents.md',
  'issues/token-ledger.yaml'
];

export function isVerificationBookkeepingPath(changedPath: string): boolean {
  return VERIFICATION_BOOKKEEPING_PATHS.some(
    (declared) => changedPath === declared || (declared.endsWith('/') && changedPath.startsWith(declared))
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

// How many triggering paths an expiry mark names before truncating: enough to attribute a wave to a
// lane's edit batch or a base advance without copying a whole inventory into the audit sidecar.
export const EXPIRY_AUDIT_PATH_LIMIT = 8;

export interface VerificationStaleMark {
  entryId: string;
  reason: VerificationStaleReason;
  // The covered paths whose change triggered a `diff-fingerprint-changed` expiry, capped at
  // EXPIRY_AUDIT_PATH_LIMIT. 2026-08-23 measured 161 expiries across three lanes with no way to say
  // which path expired which certificate; this is that attribution. Empty for every other reason,
  // whose trigger is a stated fact rather than a path.
  changedPaths: readonly string[];
}

export interface VerificationRevisionResult {
  ledger: VerificationLedger;
  staled: readonly VerificationStaleMark[];
}

// Re-keys the ledger to the stated revision and expires exactly the certificates that revision
// invalidated. An already-expired certificate keeps the reason it first went stale: the earliest
// cause is the one a reviewer has to answer, and re-attributing it to a later revision would hide
// it. Whole-store expiry — a changed plan requirement, a regenerated payload — is accepted here
// because under requirement-driven obligations it costs at most one gate re-run, never a
// reproduction order per stale row.
export function reviseVerificationLedger(request: {
  ledger: VerificationLedger;
  revision: VerificationRevision;
}): VerificationRevisionResult {
  const changedPaths = changedPathsSince(request.ledger.changedFiles, request.revision.changedFiles).filter(
    (changedPath) => !isVerificationBookkeepingPath(changedPath)
  );
  const staled = request.ledger.certificates.flatMap((entry) => {
    if (entry.freshness === 'stale') return [];
    const reason = verificationStaleReason({ entry, ledger: request.ledger, revision: request.revision, changedPaths });
    if (reason === undefined) return [];
    const triggering =
      reason === 'diff-fingerprint-changed'
        ? changedPaths.filter((changedPath) => verificationCovers(entry, changedPath)).slice(0, EXPIRY_AUDIT_PATH_LIMIT)
        : [];
    return [{ entryId: entry.id, reason, changedPaths: triggering }];
  });
  const reasonById = new Map(staled.map((mark) => [mark.entryId, mark.reason]));
  const certificates = request.ledger.certificates.map((entry) => {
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
  return { ledger: { ...rekeyed, requirements: request.ledger.requirements, certificates, ...selfCheck }, staled };
}

export type FullSuiteGuardVerdict =
  | { kind: 'not-full-tier' }
  | { kind: 'first-full-run'; reason?: FullSuiteRerunReason }
  | { kind: 'repeat-with-reason'; priorEntryId: string; reason: FullSuiteRerunReason }
  | { kind: 'unjustified-repeat'; priorEntryId: string };

// Blocks. A second full run against a revision whose full-gate requirement is already satisfied is
// legitimate whenever the operator or a reviewer wants it — but it has to say which of the closed
// reasons it is, and `unjustified-repeat` is the verdict the runner refuses on. The prior pass is
// found through the full-gate requirement's certificate rather than by matching command strings, so
// a repeat spelled differently is still a repeat.
export function fullSuiteRepeatGuard(request: {
  ledger: VerificationLedger;
  tier: VerificationTier;
  reason?: FullSuiteRerunReason;
}): FullSuiteGuardVerdict {
  if (request.tier !== 'full') return { kind: 'not-full-tier' };
  const gate = verificationMergeGate(request.ledger);
  if (gate.kind === 'blocked')
    return request.reason === undefined
      ? { kind: 'first-full-run' }
      : { kind: 'first-full-run', reason: request.reason };
  return request.reason === undefined
    ? { kind: 'unjustified-repeat', priorEntryId: gate.entryId }
    : { kind: 'repeat-with-reason', priorEntryId: gate.entryId, reason: request.reason };
}

// Why a re-run was not skipped, in the order the rules are evaluated. Every one of them is the
// fail-closed answer: the verb runs the command unless it can name the green certificate whose covered
// bytes are byte-for-byte the ones this run would read.
export const VERIFICATION_MEMO_RUN_REASONS = [
  'memoization-declined',
  'full-tier-run',
  'no-green-run',
  'requirement-changed',
  'risk-critical-reproduction',
  'coverage-undeclared',
  'coverage-changed'
] as const;

export type VerificationMemoRunReason = (typeof VERIFICATION_MEMO_RUN_REASONS)[number];

export type VerificationMemoVerdict =
  { kind: 'run'; reason: VerificationMemoRunReason } | { kind: 'skip'; certificateId: string; coverageHash: string };

function greenCertificate(
  ledger: VerificationLedger,
  entry: { command: string; cwd: string; tier: VerificationTier }
): VerificationEntry | undefined {
  const identity = verificationEntryIdentity(entry);
  const prior = ledger.certificates.find((candidate) => verificationEntryIdentity(candidate) === identity);
  if (prior === undefined) return undefined;
  if (prior.freshness !== 'fresh') return undefined;
  return prior.exitCode === 0 ? prior : undefined;
}

function memoEvidenceRunReason(request: {
  ledger: VerificationLedger;
  revision: VerificationRevision;
  entry: { requirementId?: string };
  prior: VerificationEntry;
}): VerificationMemoRunReason | undefined {
  if (request.prior.requirementId !== request.entry.requirementId) return 'requirement-changed';
  const riskCritical = request.ledger.requirements.some(
    (candidate) => candidate.id === request.entry.requirementId && candidate.riskCritical === true
  );
  if (riskCritical && request.prior.revisionFingerprint !== request.revision.diffFingerprint)
    return 'risk-critical-reproduction';
  return request.prior.coverageHash === undefined ? 'coverage-undeclared' : undefined;
}

// Pure. Whether re-executing this command against this revision could produce anything the ledger
// does not already hold. It can only answer no when a green certificate for the same identity still
// stands for this revision and the bytes under its declared coverage are unchanged — so a stale
// certificate still forces a re-run, exactly as before, and the full gate is never skipped: it
// declares no covered paths, so there is nothing to compare and final acceptance never rests on a
// skip chain.
export function verificationMemoVerdict(request: {
  ledger: VerificationLedger;
  revision: VerificationRevision;
  entry: {
    command: string;
    cwd: string;
    tier: VerificationTier;
    coveredPaths: readonly string[];
    requirementId?: string;
  };
  memoize: boolean;
}): VerificationMemoVerdict {
  if (!request.memoize) return { kind: 'run', reason: 'memoization-declined' };
  if (request.entry.tier === 'full') return { kind: 'run', reason: 'full-tier-run' };
  if (request.entry.coveredPaths.length === 0) return { kind: 'run', reason: 'coverage-undeclared' };
  const prior = greenCertificate(request.ledger, request.entry);
  if (prior === undefined) return { kind: 'run', reason: 'no-green-run' };
  const evidenceRunReason = memoEvidenceRunReason({ ...request, prior });
  if (evidenceRunReason !== undefined) return { kind: 'run', reason: evidenceRunReason };
  const coverageHash = verificationCoverageHash({
    coverage: request.entry,
    changedFiles: request.revision.changedFiles
  });
  return coverageHash === prior.coverageHash
    ? { kind: 'skip', certificateId: prior.id, coverageHash }
    : { kind: 'run', reason: 'coverage-changed' };
}

export type VerificationMergeGate =
  | { kind: 'satisfied'; entryId: string; command: string }
  | { kind: 'blocked'; reason: 'no-full-entry' | 'stale-full-entry' | 'failed-full-entry' };

// The final-merge invariant, stated once and only here: merge readiness is a fresh, passing,
// full-tier result — now read as the implicit full-gate requirement's certificate. There is no
// other expression of it, so no consumer can assemble merge readiness out of focused certificates
// or out of an expired full run.
export function verificationMergeGate(ledger: VerificationLedger): VerificationMergeGate {
  const full = ledger.certificates.filter((entry) => entry.tier === 'full');
  const satisfied = full.find((entry) => entry.freshness === 'fresh' && entry.exitCode === 0);
  if (satisfied !== undefined) return { kind: 'satisfied', entryId: satisfied.id, command: satisfied.command };
  if (full.length === 0) return { kind: 'blocked', reason: 'no-full-entry' };
  return full.some((entry) => entry.freshness === 'fresh')
    ? { kind: 'blocked', reason: 'failed-full-entry' }
    : { kind: 'blocked', reason: 'stale-full-entry' };
}

// Why a requirement is still owed. This is the reuse half of the ledger's contract and its only
// mechanical part: it says which recorded results a reviewer may take as given, never whether the
// diff meets its contract. Judgment is never on this list.
export const VERIFICATION_REPRODUCTION_REASONS = [
  'no-certificate',
  'stale-evidence',
  'recorded-failure',
  'coverage-challenged',
  'risk-critical-surface'
] as const;

export type VerificationReproductionReason = (typeof VERIFICATION_REPRODUCTION_REASONS)[number];

export const VERIFICATION_OBLIGATION_STATES = ['satisfied', 'open', 'disputed'] as const;

export type VerificationObligationState = (typeof VERIFICATION_OBLIGATION_STATES)[number];

export interface VerificationObligation {
  requirementId: string;
  command: string;
  cwd: string;
  tier: VerificationTier;
  state: 'open' | 'disputed';
  reason: VerificationReproductionReason;
  // The certificate that failed to satisfy the requirement, when one exists — what a consumer cites
  // when it disputes the classification.
  certificateId?: string;
  // Reproduce once at the QA/acceptance boundary, not at every repair pass. Set exactly when the
  // expired certificate was green and its command is slow: the evidence has to be reproduced before
  // acceptance, but re-buying a multi-minute run per edit batch was 2026-08-23's dominant
  // verification cost (34 diff-gate re-runs, ~102 minutes). Never set on a risk-critical
  // requirement, a recorded failure, or an absent certificate — those stay immediate.
  settleOnly?: true;
}

// One requirement's standing, in the declared order. An absent certificate and an expired one are
// both "no evidence for this revision"; a recorded failure is a red gate the consumer has to see
// for itself; a challenged coverage claim is disputed rather than merely open, because somebody
// asserted the command does not cover what it says. The risk case is last: a still-passing focused
// or affected requirement whose coverage includes a surface the caller named risk-critical is
// reproduced rather than reused. The full tier is deliberately exempt from it — it covers the
// repository, so every risky path is inside it, and reproducing it is exactly the duplicate the
// repeat guard exists to refuse.
function obligationReason(request: {
  requirement: VerificationRequirement;
  certificate: VerificationEntry | undefined;
  riskyPaths: readonly string[];
  revisionFingerprint: string;
}): VerificationReproductionReason | undefined {
  const { certificate, requirement } = request;
  if (certificate === undefined) return 'no-certificate';
  if (certificate.staleReason === 'coverage-challenged') return 'coverage-challenged';
  if (certificate.freshness === 'stale') return 'stale-evidence';
  if (certificate.exitCode !== 0) return 'recorded-failure';
  if (requirement.tier === 'full') return undefined;
  const risky =
    requirement.riskCritical === true ||
    request.riskyPaths.some((riskyPath) => verificationCovers(requirement, riskyPath));
  if (!risky) return undefined;
  // Once per revision, not once per consumer. The certificate the first consumer produced against
  // this exact revision is the reproduction; a second consumer running the same command minutes later
  // reproduces nothing that was not already reproduced, and that duplicate is what both review slots
  // were paying. A certificate carried forward from an earlier revision it merely survived, or one
  // written before the field existed, is not that reproduction and still owes one.
  return certificate.revisionFingerprint === request.revisionFingerprint ? undefined : 'risk-critical-surface';
}

// A command is slow when one run costs more than an edit loop can casually re-buy. The threshold
// separates the second-scale self-tests, which re-run harmlessly at any boundary, from the
// minute-scale diff gates whose per-edit reproduction was the measured churn.
export const SLOW_CERTIFICATE_SETTLE_SECONDS = 120;

// Whether a stale-evidence obligation defers to the acceptance boundary: the prior run passed, and
// re-running it costs minutes. A failing prior run must re-run immediately — the repair loop needs
// the verdict — and a risk-critical requirement owes its reproduction per revision by contract.
function settlesAtAcceptance(request: {
  requirement: VerificationRequirement;
  certificate: VerificationEntry;
}): boolean {
  if (request.requirement.riskCritical === true) return false;
  if (request.certificate.exitCode !== 0) return false;
  const elapsedSeconds =
    (Date.parse(request.certificate.completedAt) - Date.parse(request.certificate.startedAt)) / 1000;
  return elapsedSeconds >= SLOW_CERTIFICATE_SETTLE_SECONDS;
}

export interface VerificationEvidenceSummary {
  // Requirement ids whose certificate stands for this revision. The obligation list is the
  // complement, so the two together are the whole requirement set and nothing else.
  satisfied: readonly string[];
  reproduce: readonly VerificationObligation[];
  mergeGate: VerificationMergeGate;
}

// The whole of what a packet tells a consumer about recorded evidence, and the inversion this
// module exists for: obligations are `requirements - fresh passing certificates`, so the list is
// bounded by the requirement count no matter how many runs, variants, or expiries the store holds.
export function verificationEvidenceSummary(request: {
  ledger: VerificationLedger;
  riskyPaths: readonly string[];
}): VerificationEvidenceSummary {
  const standings = verificationRequirements(
    request.ledger.requirements,
    request.ledger.changedFiles.map((digest) => digest.path)
  ).map((requirement) => {
    const certificate = certificateFor({
      certificates: request.ledger.certificates,
      requirementId: requirement.id
    });
    return {
      requirement,
      certificate,
      reason: obligationReason({
        requirement,
        certificate,
        riskyPaths: request.riskyPaths,
        revisionFingerprint: request.ledger.diffFingerprint
      })
    };
  });
  return {
    satisfied: standings.filter((standing) => standing.reason === undefined).map((standing) => standing.requirement.id),
    reproduce: standings.flatMap((standing) =>
      standing.reason === undefined
        ? []
        : [
            {
              requirementId: standing.requirement.id,
              command: standing.requirement.command,
              cwd: standing.requirement.cwd,
              tier: standing.requirement.tier,
              state: standing.reason === 'coverage-challenged' ? ('disputed' as const) : ('open' as const),
              reason: standing.reason,
              ...(standing.certificate === undefined ? {} : { certificateId: standing.certificate.id }),
              ...(standing.reason === 'stale-evidence' &&
              standing.certificate !== undefined &&
              settlesAtAcceptance({ requirement: standing.requirement, certificate: standing.certificate })
                ? { settleOnly: true as const }
                : {})
            }
          ]
    ),
    mergeGate: verificationMergeGate(request.ledger)
  };
}
