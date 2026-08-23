#!/usr/bin/env bun

import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import { taskRecoveryCommits } from '../task-recovery/recovery-model';

// Mechanical evidence, recorded once per diff revision. The ledger holds what a deterministic
// command did — never whether the diff meets its contract, which stays duplicated across reviewers
// because that duplication is the framework's value. Reuse of a fresh deterministic result is not
// lost independence.

// Two vocabularies, one store. v2 is every ledger that records no memoization input; v3 adds the two
// certificate keys memoization and once-per-revision reuse need. A file is written at the lowest
// version that can express it, so a store that never memoized stays readable by a reader that
// predates memoization, and the moment one certificate carries a coverage hash the file says v3 —
// which is what makes a frozen v2 reader answer `unsupported-future` on the protocol instead of
// `malformed` on a key it has no vocabulary for.
export const VERIFICATION_LEDGER_PROTOCOL = 'verification-ledger/v2' as const;

export const VERIFICATION_MEMO_LEDGER_PROTOCOL = 'verification-ledger/v3' as const;

export const VERIFICATION_LEDGER_PROTOCOLS = [VERIFICATION_LEDGER_PROTOCOL, VERIFICATION_MEMO_LEDGER_PROTOCOL] as const;

export type VerificationLedgerProtocol = (typeof VERIFICATION_LEDGER_PROTOCOLS)[number];

export const HIGHEST_VERIFICATION_LEDGER_VERSION = 3;

export const VERIFICATION_DIRECTORY = 'issues/run/verification';

export const VERIFICATION_LEDGER_EXTENSION = '.json';

// The ledger sits inside the target's own directory rather than beside it, so a target's whole
// footprint is one directory — which is the shape `reap`'s run-store classifier reads.
export const VERIFICATION_LEDGER_FILE_NAME = `ledger${VERIFICATION_LEDGER_EXTENSION}`;

export const VERIFICATION_OUTPUT_EXTENSION = '.log';

// The three tiers `execution-policy.ts` already names in `verificationMode`, minus its `none`: a step
// that verifies nothing records no entry at all.
export const VERIFICATION_TIERS = ['focused', 'affected', 'full'] as const;

export type VerificationTier = (typeof VERIFICATION_TIERS)[number];

export const VERIFICATION_FRESHNESS_STATES = ['fresh', 'stale'] as const;

export type VerificationFreshness = (typeof VERIFICATION_FRESHNESS_STATES)[number];

// The closed list of ways a recorded result stops standing for the current revision. Every one of
// them is a fact the caller supplies or the store observes — never a judgement.
export const VERIFICATION_STALE_REASONS = [
  'diff-fingerprint-changed',
  'plan-requirements-changed',
  'generated-payload-changed',
  'environment-changed',
  'command-definition-changed',
  'coverage-challenged'
] as const;

export type VerificationStaleReason = (typeof VERIFICATION_STALE_REASONS)[number];

// The closed list a second full run against one unchanged revision must cite. The guard records the
// citation; it never withholds the run.
export const FULL_SUITE_RERUN_REASONS = [
  'environment-changed',
  'prior-output-incomplete',
  'reviewer-requested-reproduction',
  'flake-confirmation',
  'command-definition-changed',
  'diff-changed'
] as const;

export type FullSuiteRerunReason = (typeof FULL_SUITE_RERUN_REASONS)[number];

// Where a requirement came from: the implicit repository-wide gate, a command the plan named, or a
// reproduction duty attached to a risky surface. `verification-requirements.ts` owns the policy;
// this module owns the vocabulary the codec and the store persist.
export const VERIFICATION_REQUIREMENT_SOURCES = ['full-gate', 'plan', 'risk'] as const;

export type VerificationRequirementSource = (typeof VERIFICATION_REQUIREMENT_SOURCES)[number];

export interface VerificationRequirement {
  id: string;
  command: string;
  cwd: string;
  tier: VerificationTier;
  source: VerificationRequirementSource;
  // Repo-relative prefixes the command exercises, on the same terms as a certificate's: empty
  // exactly when the tier is `full`, which covers the repository by definition.
  coveredPaths: readonly string[];
  // A surface whose reproduction is owed by each consumer rather than reused from a peer's run.
  riskCritical?: boolean;
}

export interface VerificationEntry {
  id: string;
  // The requirement this run answers, when it answers one. A certificate without it is recorded
  // evidence that satisfies nothing — the edit loop's focused runs are exactly that — so it can
  // never turn into an obligation either.
  requirementId?: string;
  command: string;
  cwd: string;
  tier: VerificationTier;
  purpose: string;
  checklistIds: readonly string[];
  // Repo-relative path prefixes the command actually exercises, and the only input proportional
  // invalidation has: an unrelated file change must leave a focused result alone. Empty exactly when
  // the tier is `full`, which covers the repository by definition.
  coveredPaths: readonly string[];
  startedAt: string;
  completedAt: string;
  exitCode: number;
  outputDigest: string;
  outputPath?: string;
  environmentFingerprint?: string;
  commandDigest?: string;
  rerunReason?: FullSuiteRerunReason;
  // The content identity of the covered slice of the revision this run answered, and the memoization
  // input: an identical hash at a later revision means the command would read the same bytes. Absent
  // on a full-tier run, which declares no paths, and on any record written before the field existed —
  // both of which therefore never memoize.
  coverageHash?: string;
  // The revision this run was recorded against, as opposed to the revisions it has merely survived.
  // A risk-critical reproduction is owed once per revision, so reuse needs to know which one produced
  // the certificate, not only that nothing has invalidated it since.
  revisionFingerprint?: string;
  freshness: VerificationFreshness;
  staleReason?: VerificationStaleReason;
}

// What a caller states about a run it just performed. The id, the preserved-output locator, and the
// freshness pair are the store's to assign — a caller cannot label its own result stale, and cannot
// name a log file an id it does not hold.
export type VerificationEntryDraft = Omit<VerificationEntry, 'id' | 'outputPath' | 'freshness' | 'staleReason'>;

// A certificate is one entry standing for one requirement at one revision. The word names the role,
// not a second shape: the store keys and supersedes it exactly as it always did.
export type VerificationCertificate = VerificationEntry;

// One evidence set per diff revision. The changed-file inventory is the ledger's own `changedFiles`
// at this revision and the advisory measurements live in the referenced evidence file, so this block
// carries only what identifies and locates them.
export interface VerificationQualitySelfCheck {
  standardHash: string;
  measuredAt: string;
  evidencePath: string;
  findingIds: readonly string[];
}

export interface VerificationLedger {
  protocol: VerificationLedgerProtocol;
  targetKey: string;
  baseCommit: string;
  headCommit?: string;
  diffFingerprint: string;
  planHash: string;
  payloadHash?: string;
  // Path plus content hash rather than bare paths: the delta between two revisions is what decides
  // which entries go stale, and a file edited in place has the same path in both lists.
  changedFiles: readonly ChangedFileDigest[];
  // What the issue owes, minus the implicit full gate, which is code-constructed rather than
  // stored so that no ledger can exist without it.
  requirements: readonly VerificationRequirement[];
  certificates: readonly VerificationEntry[];
  qualitySelfCheck?: VerificationQualitySelfCheck;
}

// The revision an observation reports, plus the four facts no worktree observation can supply. A
// caller states them; the ledger records what they invalidated. The commit the work started from is
// not observable once commits land on top of it, so the revision reports the observed head and the
// ledger carries the base forward.
export interface VerificationRevision {
  observedHead: string;
  diffFingerprint: string;
  planHash: string;
  payloadHash?: string;
  changedFiles: readonly ChangedFileDigest[];
  planRequirementsChanged: boolean;
  environmentFingerprint?: string;
  commandDigests?: Readonly<Record<string, string>>;
  coverageChallengedEntryIds?: readonly string[];
}

export const VERIFICATION_ENTRY_ID_PREFIX = 'V-';

const ENTRY_ID_PATTERN = /^V-(\d{2,})$/;

export const ADVISORY_FINDING_ID_PATTERN = /^AQ-[A-Z][A-Z0-9]*-\d{2,}$/;

// An entry's identity is what it verified, not when: a rerun of the same command in the same place at
// the same tier supersedes the earlier result rather than accumulating beside it. That keeps the
// ledger bounded and keeps "one fresh full pass per revision" a decidable question.
export function verificationEntryIdentity(entry: { command: string; cwd: string; tier: VerificationTier }): string {
  return JSON.stringify([entry.command, entry.cwd, entry.tier]);
}

// Ids are stable across reruns of one identity, because a recovery packet and a reviewer both cite
// them. A new identity takes the next unused number.
export function nextVerificationEntryId(certificates: readonly VerificationEntry[]): string {
  const highest = certificates.reduce((carry, entry) => {
    const match = ENTRY_ID_PATTERN.exec(entry.id);
    return match === null ? carry : Math.max(carry, Number(match[1]));
  }, 0);
  return `${VERIFICATION_ENTRY_ID_PREFIX}${String(highest + 1).padStart(2, '0')}`;
}

// The lowest protocol that can express this ledger, recomputed rather than carried: the version is a
// property of what the certificates hold, so it can never drift from the file it labels.
export function verificationLedgerProtocol(ledger: {
  certificates: readonly VerificationEntry[];
}): VerificationLedgerProtocol {
  return ledger.certificates.some(
    (certificate) => certificate.coverageHash !== undefined || certificate.revisionFingerprint !== undefined
  )
    ? VERIFICATION_MEMO_LEDGER_PROTOCOL
    : VERIFICATION_LEDGER_PROTOCOL;
}

export function assertVerificationCoverage(entry: { tier: VerificationTier; coveredPaths: readonly string[] }): void {
  if (entry.tier === 'full' && entry.coveredPaths.length !== 0)
    throw new Error('A full-tier verification entry covers the repository and declares no covered paths');
  if (entry.tier !== 'full' && entry.coveredPaths.length === 0)
    throw new Error(`A ${entry.tier}-tier verification entry must declare the paths its command exercises`);
}

export function verificationLedger(request: {
  targetKey: string;
  revision: VerificationRevision;
  existingBaseCommit?: string;
}): VerificationLedger {
  const { revision } = request;
  const commits = taskRecoveryCommits({
    ...(request.existingBaseCommit === undefined ? {} : { existingBaseCommit: request.existingBaseCommit }),
    observedHead: revision.observedHead
  });
  return {
    protocol: VERIFICATION_LEDGER_PROTOCOL,
    targetKey: request.targetKey,
    ...commits,
    diffFingerprint: revision.diffFingerprint,
    planHash: revision.planHash,
    ...(revision.payloadHash === undefined ? {} : { payloadHash: revision.payloadHash }),
    changedFiles: revision.changedFiles,
    requirements: [],
    certificates: []
  };
}

// Pure. The upsert replaces the entry sharing this one's identity and keeps that entry's id, so a
// citation written before the rerun still names the evidence it meant.
export function upsertVerificationEntry(request: {
  ledger: VerificationLedger;
  entry: Omit<VerificationEntry, 'id'>;
}): { ledger: VerificationLedger; entry: VerificationEntry } {
  assertVerificationCoverage(request.entry);
  const identity = verificationEntryIdentity(request.entry);
  const prior = request.ledger.certificates.find((candidate) => verificationEntryIdentity(candidate) === identity);
  const entry: VerificationEntry = {
    id: prior === undefined ? nextVerificationEntryId(request.ledger.certificates) : prior.id,
    ...request.entry
  };
  const certificates =
    prior === undefined
      ? [...request.ledger.certificates, entry]
      : request.ledger.certificates.map((candidate) => (candidate.id === entry.id ? entry : candidate));
  return { ledger: { ...request.ledger, certificates }, entry };
}

// `:` is legal in a target key and illegal in a Windows path component, so the ledger file name is
// percent-encoded the way `artifactRegistryFileName` encodes the same key.
export function verificationTargetSegment(targetKey: string): string {
  if (targetKey.length === 0) throw new Error('Verification target key must be a non-empty string');
  return encodeURIComponent(targetKey);
}

// The repo-relative locator a packet or a report cites. Built here rather than at each consumer, so
// the store layout has exactly one definition.
export function verificationLedgerRepoPath(targetKey: string): string {
  return `${VERIFICATION_DIRECTORY}/${verificationTargetSegment(targetKey)}/${VERIFICATION_LEDGER_FILE_NAME}`;
}

// The pre-move layout: a flat ledger file beside the target's output directory. Retained only so the
// store can relocate one it finds; nothing writes this path any more.
export function verificationLegacyLedgerFileName(targetKey: string): string {
  return `${verificationTargetSegment(targetKey)}${VERIFICATION_LEDGER_EXTENSION}`;
}

export function verificationOutputFileName(entryId: string): string {
  if (!ENTRY_ID_PATTERN.test(entryId)) throw new Error(`Verification entry id ${JSON.stringify(entryId)} is malformed`);
  return `${entryId}${VERIFICATION_OUTPUT_EXTENSION}`;
}
