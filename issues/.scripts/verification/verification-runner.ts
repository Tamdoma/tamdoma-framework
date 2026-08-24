#!/usr/bin/env bun

import { contentDigest } from '../task-recovery/recovery-fingerprint';
import type { FullSuiteGuardVerdict, VerificationMemoVerdict } from './verification-freshness';
import {
  fullSuiteRepeatGuard,
  verificationCoverageHash,
  verificationEvidenceSummary,
  verificationMemoVerdict
} from './verification-freshness';
import type {
  FullSuiteRerunReason,
  VerificationEntry,
  VerificationEntryDraft,
  VerificationLedger,
  VerificationRequirement,
  VerificationRevision,
  VerificationTier
} from './verification-model';
import { FULL_SUITE_RERUN_REASONS } from './verification-model';
import { containsFullGate, matchVerificationRequirement, verificationRequirements } from './verification-requirements';
import type { VerificationEntryWrite, VerificationLedgerWrite } from './verification-store';
import { recordVerificationEntry, recordVerificationSkip, reviseStoredVerificationLedger } from './verification-store';
import { runVerificationCommand, verificationEnvironmentFingerprint } from './verification-effects';

// The adapter boundary. Every module beside this one decides; verification-effects owns command,
// clock, and process reads for this runner.

export interface VerificationCommandOutcome {
  exitCode: number;
  output: string;
  startedAt: string;
  completedAt: string;
}

export interface VerificationRunnerEffects {
  runCommand(request: { command: string; cwd: string }): VerificationCommandOutcome;
  environmentFingerprint(): string;
}

export interface VerificationRunRequest {
  controlRoot: string;
  targetKey: string;
  revision: VerificationRevision;
  command: string;
  cwd: string;
  tier: VerificationTier;
  purpose: string;
  checklistIds: readonly string[];
  coveredPaths: readonly string[];
  commandDigest?: string;
  rerunReason?: FullSuiteRerunReason;
  requirementId?: string;
  // Whether this caller will accept a skip. The accept and merge gates decline it, which is where
  // that policy belongs: the verb knows when a re-run would read identical bytes, and only the gate
  // knows whether it wants the run anyway.
  memoize: boolean;
  effects: VerificationRunnerEffects;
}

export interface VerificationRanResult extends VerificationEntryWrite {
  kind: 'ran';
  guard: FullSuiteGuardVerdict;
  outcome: VerificationCommandOutcome;
  // Obligation counts either side of this run: the receipt's whole statement of what the run bought.
  obligationsBefore: number;
  obligationsAfter: number;
  // Set when the command's execution contains the full gate, so the run was recorded at the tier it
  // actually reached rather than the one the caller stated.
  elevatedFrom?: VerificationTier;
}

// A skip is a ledger write like a run: the revision it was assessed against is durable, and the
// certificate it names is the evidence it stands on. It adds no certificate of its own — nothing new
// was observed — so the record of it lives in the audit sidecar, which is what makes the skip
// auditable rather than silent.
export interface VerificationSkippedResult extends VerificationLedgerWrite {
  kind: 'skipped-unchanged';
  entry: VerificationEntry;
  coverageHash: string;
  auditPath: string;
  obligations: number;
}

export type VerificationRunResult = VerificationRanResult | VerificationSkippedResult;

const FAILURE_TAIL_LINES = 50;

export function verificationReceiptLines(result: VerificationRunResult): readonly string[] {
  if (result.kind === 'skipped-unchanged')
    return [
      `verification: skipped-unchanged (${result.entry.command})`,
      `relies on: ${result.entry.id} green at ${result.entry.completedAt}`,
      `tier: ${result.entry.tier}`,
      `coverage: ${result.coverageHash}`,
      `fingerprint: ${result.ledger.diffFingerprint}`,
      `requirement: ${result.entry.requirementId ?? 'none'}`,
      `obligations: ${result.obligations}`,
      `audit: ${result.auditPath}`
    ];
  const outputPath = result.entry.outputPath ?? '(none)';
  if (result.outcome.exitCode !== 0) {
    const outputLines = result.outcome.output.split(/\r?\n/);
    if (outputLines.at(-1) === '') outputLines.pop();
    return [
      `verification: ${result.entry.id} FAILED exit ${result.outcome.exitCode} (${result.entry.command})`,
      ...outputLines.slice(-FAILURE_TAIL_LINES),
      `full output: ${outputPath}`
    ];
  }
  return [
    `verification: ${result.entry.id} recorded`,
    `command: ${result.entry.command}`,
    `tier: ${result.entry.tier}${result.elevatedFrom === undefined ? '' : ` (contains the full gate; stated ${result.elevatedFrom})`}`,
    `exit: ${result.outcome.exitCode}`,
    `duration: ${durationSeconds(result.outcome)}s`,
    `fingerprint: ${result.ledger.diffFingerprint}`,
    `requirement: ${result.entry.requirementId ?? 'none'}`,
    `obligations: ${result.obligationsBefore} -> ${result.obligationsAfter}`,
    `output: ${outputPath}`
  ];
}

function durationSeconds(outcome: { startedAt: string; completedAt: string }): string {
  return ((Date.parse(outcome.completedAt) - Date.parse(outcome.startedAt)) / 1000).toFixed(1);
}

function draftFrom(
  request: VerificationRunRequest,
  scope: VerificationRunScope,
  outcome: VerificationCommandOutcome,
  requirementId: string | undefined
): VerificationEntryDraft {
  return {
    ...(requirementId === undefined ? {} : { requirementId }),
    command: request.command,
    cwd: request.cwd,
    tier: scope.tier,
    purpose: request.purpose,
    checklistIds: request.checklistIds,
    coveredPaths: scope.coveredPaths,
    startedAt: outcome.startedAt,
    completedAt: outcome.completedAt,
    exitCode: outcome.exitCode,
    outputDigest: contentDigest(Buffer.from(outcome.output, 'utf8')),
    environmentFingerprint: request.effects.environmentFingerprint(),
    ...(request.commandDigest === undefined ? {} : { commandDigest: request.commandDigest }),
    ...(request.rerunReason === undefined ? {} : { rerunReason: request.rerunReason }),
    // A full-tier run declares no covered paths, so it has no coverage identity to memoize against —
    // which is the mechanical reason the gate is never skipped.
    ...(scope.tier === 'full'
      ? {}
      : { coverageHash: verificationCoverageHash({ coverage: scope, changedFiles: request.revision.changedFiles }) }),
    revisionFingerprint: request.revision.diffFingerprint
  };
}

interface VerificationRunScope {
  tier: VerificationTier;
  coveredPaths: readonly string[];
  elevatedFrom?: VerificationTier;
}

// What this run actually verifies, as opposed to what the caller called it. A command containing the
// full gate reaches the repository whatever tier the caller stated, and a full-tier result declares no
// covered paths by invariant, so the declaration the caller passed is dropped rather than recorded as
// a narrower claim than the run supports.
function runScope(request: VerificationRunRequest): VerificationRunScope {
  if (!containsFullGate(request.command)) return { tier: request.tier, coveredPaths: request.coveredPaths };
  return {
    tier: 'full',
    coveredPaths: [],
    ...(request.tier === 'full' ? {} : { elevatedFrom: request.tier })
  };
}

// Which requirement this run answers, resolved before the command starts so a mis-stated id costs
// nothing. An unmatched run is legitimate — the edit loop's focused checks answer no registered
// requirement — but an ambiguous one is refused rather than guessed.
function resolveRequirement(
  ledger: VerificationLedger,
  request: VerificationRunRequest,
  scope: VerificationRunScope
): VerificationRequirement | undefined {
  const match = matchVerificationRequirement({
    requirements: verificationRequirements(
      ledger.requirements,
      ledger.changedFiles.map((digest) => digest.path)
    ),
    command: request.command,
    tier: scope.tier,
    ...(request.requirementId === undefined ? {} : { statedId: request.requirementId })
  });
  if (match.kind === 'ambiguous')
    throw new Error(
      `Command ${JSON.stringify(request.command)} matches verification requirements ${JSON.stringify(match.requirementIds)}; state which with --requirement <id>`
    );
  return match.kind === 'matched' ? match.requirement : undefined;
}

// Revise first, then guard, then run, then record. The revision write is durable before the command
// starts, so an interrupted gate still leaves the invalidation it was answering; the guard is
// assessed against the already-revised ledger, so an expired prior full pass is never mistaken for a
// duplicate; and the refusal happens before the command runs, which is the whole point of blocking
// rather than reporting. The command runs outside the ledger lock — a full suite holds it for
// minutes otherwise.
export function runVerification(request: VerificationRunRequest): VerificationRunResult {
  const revised = reviseStoredVerificationLedger({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    revision: request.revision
  });
  const scope = runScope(request);
  const guard = fullSuiteRepeatGuard({
    ledger: revised.ledger,
    tier: scope.tier,
    ...(request.rerunReason === undefined ? {} : { reason: request.rerunReason })
  });
  if (guard.kind === 'unjustified-repeat')
    throw new Error(
      `The full-gate requirement is already satisfied at this revision by certificate ${guard.priorEntryId}; rerun it only with --reason <${FULL_SUITE_RERUN_REASONS.join('|')}>`
    );
  // Resolved before the memo check, not after: a run naming a requirement that does not exist, or a
  // command matching two of them, is refused whether or not the verb was going to execute it.
  const resolvedRequirement = resolveRequirement(revised.ledger, request, scope);
  const requirementId = resolvedRequirement?.id;
  const memo = memoVerdict(revised.ledger, request, scope, requirementId);
  if (memo.kind === 'skip') return skipResult({ request, revised, memo });
  const obligationsBefore = verificationEvidenceSummary({ ledger: revised.ledger, riskyPaths: [] }).reproduce.length;
  const outcome = request.effects.runCommand({ command: request.command, cwd: request.cwd });
  const write = recordVerificationEntry({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    revision: request.revision,
    draft: draftFrom(request, scope, outcome, requirementId),
    resolvedRequirement,
    // Every run's output is preserved and cited by path, passing or failing, so the receipt can be
    // ten lines and the bytes stay available without riding into a model turn.
    preservedOutput: outcome.output
  });
  return {
    kind: 'ran',
    ...write,
    guard,
    outcome,
    obligationsBefore,
    obligationsAfter: verificationEvidenceSummary({ ledger: write.ledger, riskyPaths: [] }).reproduce.length,
    ...(scope.elevatedFrom === undefined ? {} : { elevatedFrom: scope.elevatedFrom })
  };
}

function memoVerdict(
  ledger: VerificationLedger,
  request: VerificationRunRequest,
  scope: VerificationRunScope,
  requirementId: string | undefined
): VerificationMemoVerdict {
  return verificationMemoVerdict({
    ledger,
    revision: request.revision,
    entry: {
      command: request.command,
      cwd: request.cwd,
      tier: scope.tier,
      coveredPaths: scope.coveredPaths,
      ...(requirementId === undefined ? {} : { requirementId })
    },
    memoize: request.memoize
  });
}

// The skip's own record. The certificate it relies on is looked up rather than passed through, so the
// audit line names the id a reader can go and read, and the revision write the skip was decided
// against is already durable from the revise above.
function skipResult(request: {
  request: VerificationRunRequest;
  revised: VerificationLedgerWrite;
  memo: { kind: 'skip'; certificateId: string; coverageHash: string };
}): VerificationSkippedResult {
  const { ledger } = request.revised;
  const entry = ledger.certificates.find((candidate) => candidate.id === request.memo.certificateId);
  if (entry === undefined)
    throw new Error(
      `Verification skip cites certificate ${request.memo.certificateId}, which the revised ledger does not hold; certificate ids are ${JSON.stringify(ledger.certificates.map((candidate) => candidate.id))}`
    );
  const auditPath = recordVerificationSkip({
    controlRoot: request.request.controlRoot,
    targetKey: request.request.targetKey,
    certificateId: entry.id,
    command: request.request.command,
    cwd: request.request.cwd,
    tier: entry.tier,
    coverageHash: request.memo.coverageHash
  });
  return {
    kind: 'skipped-unchanged',
    ...request.revised,
    entry,
    coverageHash: request.memo.coverageHash,
    auditPath,
    obligations: verificationEvidenceSummary({ ledger, riskyPaths: [] }).reproduce.length
  };
}

// stdout and stderr are interleaved into one stream because that is what a human reading a failed
// gate needs; the digest is over exactly the bytes the log preserves.
export const nodeVerificationRunnerEffects: VerificationRunnerEffects = {
  runCommand: runVerificationCommand,
  environmentFingerprint: verificationEnvironmentFingerprint
};
