#!/usr/bin/env bun

import { runExecFileSync } from './child-process';
import * as path from 'path';
import { artifactTargetKey, normalizeRepoPath, readConfig, resolveControlRoot } from './lifecycle';
import {
  contentDigest,
  diffFingerprint,
  nodeRecoveryEvidenceEffects,
  observeBaseChangedFiles
} from './verification/recovery-fingerprint';
import {
  reviseVerificationLedger,
  verificationEvidenceSummary,
  verificationMergeGate
} from './verification/verification-freshness';
import type { VerificationMergeGate } from './verification/verification-freshness';
import type {
  FullSuiteRerunReason,
  VerificationLedger,
  VerificationRevision,
  VerificationTier
} from './verification/verification-model';
import { FULL_SUITE_RERUN_REASONS, VERIFICATION_TIERS, verificationLedger } from './verification/verification-model';
import {
  nodeVerificationRunnerEffects,
  runVerification,
  verificationReceiptLines
} from './verification/verification-runner';
import {
  clearVerificationLedger,
  readVerificationLedger,
  recordVerificationQualitySelfCheck,
  registerStoredVerificationRequirement,
  resetVerificationLedger,
  retireStoredVerificationRequirement,
  verificationLedgerPath
} from './verification/verification-store';
import { directoryScaleCoveredPaths, verificationRequirements } from './verification/verification-requirements';

// Stable capability contract. Chunk 18 wires the skills and the merge flow to this entry module
// rather than deep-importing the domain.
export {
  ADVISORY_FINDING_ID_PATTERN,
  FULL_SUITE_RERUN_REASONS,
  VERIFICATION_DIRECTORY,
  VERIFICATION_FRESHNESS_STATES,
  VERIFICATION_LEDGER_EXTENSION,
  VERIFICATION_LEDGER_FILE_NAME,
  VERIFICATION_LEDGER_PROTOCOL,
  VERIFICATION_OUTPUT_EXTENSION,
  VERIFICATION_STALE_REASONS,
  VERIFICATION_REQUIREMENT_SOURCES,
  VERIFICATION_TIERS,
  assertVerificationCoverage,
  nextVerificationEntryId,
  upsertVerificationEntry,
  verificationEntryIdentity,
  verificationLedger,
  verificationLedgerRepoPath,
  verificationOutputFileName,
  verificationTargetSegment
} from './verification/verification-model';
export type {
  FullSuiteRerunReason,
  VerificationEntry,
  VerificationEntryDraft,
  VerificationFreshness,
  VerificationLedger,
  VerificationQualitySelfCheck,
  VerificationRequirement,
  VerificationRequirementSource,
  VerificationRevision,
  VerificationStaleReason,
  VerificationTier
} from './verification/verification-model';
export {
  VERIFICATION_BOOKKEEPING_PATHS,
  VERIFICATION_MEMO_RUN_REASONS,
  VERIFICATION_REPRODUCTION_REASONS,
  changedPathsSince,
  fullSuiteRepeatGuard,
  isVerificationBookkeepingPath,
  reviseVerificationLedger,
  verificationCoverageHash,
  verificationCovers,
  verificationEvidenceSummary,
  verificationMemoVerdict,
  verificationMergeGate,
  verificationStaleReason
} from './verification/verification-freshness';
export type {
  FullSuiteGuardVerdict,
  VerificationEvidenceSummary,
  VerificationMemoRunReason,
  VerificationMemoVerdict,
  VerificationMergeGate,
  VerificationObligation,
  VerificationReproductionReason,
  VerificationRevisionResult,
  VerificationStaleMark
} from './verification/verification-freshness';
export {
  CRITICAL_GATE_PATHS,
  FULL_GATE_COMMAND,
  FULL_GATE_CONTAINING_COMMANDS,
  FULL_GATE_REQUIREMENT,
  FULL_GATE_REQUIREMENT_ID,
  GATE_SCOPES,
  ORDINARY_GATE_COMMAND,
  PROTECTED_GATE_COMMAND,
  PROTECTED_GATE_PATHS,
  VERIFICATION_RESET_VERB,
  certificateFor,
  containsFullGate,
  directoryScaleCoveredPaths,
  fullGateRequirementFor,
  gateScopeFor,
  matchVerificationRequirement,
  verificationRequirements
} from './verification/verification-requirements';
export type {
  GateScope,
  VerificationRequirementDraft,
  VerificationRequirementMatch
} from './verification/verification-requirements';
export { VERIFICATION_AUDIT_PROTOCOL, appendVerificationAudit } from './verification/verification-audit';
export type { VerificationAuditEvent, VerificationAuditLine } from './verification/verification-audit';
export { parseVerificationLedger, renderVerificationLedger } from './verification/verification-codec';
export {
  clearVerificationLedger,
  readVerificationLedger,
  recordVerificationEntry,
  recordVerificationQualitySelfCheck,
  recordVerificationSkip,
  registerStoredVerificationRequirement,
  resetVerificationLedger,
  retireStoredVerificationRequirement,
  reviseStoredVerificationLedger,
  verificationDirectory,
  verificationLedgerEntries,
  verificationLedgerPath,
  verificationLedgerTargets,
  verificationOutputPath,
  verificationTargetDirectory,
  writeVerificationLedger
} from './verification/verification-store';
export type {
  VerificationClearResult,
  VerificationEntryWrite,
  VerificationLedgerWrite,
  VerificationRequirementWrite,
  VerificationResetResult
} from './verification/verification-store';
export {
  nodeVerificationRunnerEffects,
  runVerification,
  verificationReceiptLines
} from './verification/verification-runner';
export type {
  VerificationCommandOutcome,
  VerificationRanResult,
  VerificationRunRequest,
  VerificationRunResult,
  VerificationRunnerEffects,
  VerificationSkippedResult
} from './verification/verification-runner';

const USAGE =
  'Usage: verification.ts <status|entries|require|record|reset|self-check|clear> <issue <slug>|series <series> <leaf>> [flags]';

const FLAGS: readonly string[] = [
  '--worktree',
  '--plan',
  '--command',
  '--tier',
  '--purpose',
  '--covers',
  '--checklist',
  '--reason',
  '--requirement',
  '--retire',
  '--command-digest',
  '--payload-hash',
  '--plan-requirements-changed',
  '--challenge',
  '--standard',
  '--evidence',
  '--finding'
];

// `--fresh` is where the accept and merge gates decline memoization. The policy is theirs, not the
// verb's: the verb can tell that a re-run would read identical bytes, and only a gate knows whether
// it wants the command executed regardless.
const VALUELESS_FLAGS: readonly string[] = ['--risk-critical', '--fresh'];

type FlagValues = ReadonlyMap<string, readonly string[]>;

// A valueless flag is its own presence, so the parser walks the tokens rather than assuming every
// odd position is a value.
export function parseVerificationFlags(args: readonly string[]): FlagValues {
  const values = new Map<string, readonly string[]>();
  let index = 0;
  while (index < args.length) {
    const token = args[index];
    const valueless = VALUELESS_FLAGS.includes(token);
    if (!valueless && !FLAGS.includes(token)) throw new Error(`Unknown flag ${JSON.stringify(token)}\n${USAGE}`);
    const value = valueless ? 'true' : args[index + 1];
    if (value === undefined) throw new Error(`Flag ${token} requires a value`);
    values.set(token, [...(values.get(token) ?? []), value]);
    index += valueless ? 1 : 2;
  }
  return values;
}

function many(values: FlagValues, flag: string): readonly string[] {
  return values.get(flag) ?? [];
}

function once(values: FlagValues, flag: string): string | undefined {
  const found = many(values, flag);
  if (found.length > 1) throw new Error(`Flag ${flag} may appear at most once`);
  return found[0];
}

function required(values: FlagValues, flag: string): string {
  const value = once(values, flag);
  if (value === undefined) throw new Error(`${flag} is required\n${USAGE}`);
  return value;
}

function oneOf<Value extends string>(value: string, allowed: readonly Value[], flag: string): Value {
  const match = allowed.find((option) => option === value);
  if (match === undefined) throw new Error(`${flag} must be one of ${allowed.join(', ')}`);
  return match;
}

export function parseVerificationTarget(args: readonly string[]): { targetKey: string; rest: readonly string[] } {
  const [kind, ...tail] = args;
  if (kind === 'issue' && tail.length >= 1)
    return { targetKey: artifactTargetKey({ target: 'issue', slug: tail[0] }), rest: tail.slice(1) };
  if (kind === 'series' && tail.length >= 2)
    return { targetKey: artifactTargetKey({ target: 'series', series: tail[0], leaf: tail[1] }), rest: tail.slice(2) };
  throw new Error(USAGE);
}

function controlRootFromCwd(): string {
  const execRoot = runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  return resolveControlRoot(execRoot, readConfig(execRoot));
}

function readWorktreeBytes(worktreePath: string, relativePath: string): Buffer {
  const bytes = nodeRecoveryEvidenceEffects.readFileBytes(path.join(worktreePath, relativePath));
  if (bytes === undefined) throw new Error(`${relativePath} is absent in ${worktreePath}`);
  return bytes;
}

// One revision observation produces the changed-file inventory with per-file content hashes,
// the fingerprint over it, the plan hash, and the observed head. The four facts no worktree can
// report — a changed verification requirement, a regenerated payload, a challenged entry, and the
// current command definition — are stated by the caller.
interface RevisionObservationRequest {
  controlRoot: string;
  targetKey: string;
  worktreePath: string;
  planPath: string;
  planRequirementsChanged: boolean;
  environmentFingerprint: string;
  payloadHash?: string;
  commandDigests?: Readonly<Record<string, string>>;
  coverageChallengedEntryIds?: readonly string[];
}

function observeRevision(request: RevisionObservationRequest): VerificationRevision {
  const observedHead = nodeRecoveryEvidenceEffects.headCommit(request.worktreePath);
  const changedFiles = observeBaseChangedFiles({
    controlRoot: request.controlRoot,
    worktreePath: request.worktreePath,
    headCommit: observedHead
  }).digests;
  return {
    observedHead,
    diffFingerprint: diffFingerprint(changedFiles),
    planHash: contentDigest(readWorktreeBytes(request.worktreePath, request.planPath)),
    ...(request.payloadHash === undefined ? {} : { payloadHash: request.payloadHash }),
    changedFiles,
    planRequirementsChanged: request.planRequirementsChanged,
    environmentFingerprint: request.environmentFingerprint,
    ...(request.commandDigests === undefined ? {} : { commandDigests: request.commandDigests }),
    ...(request.coverageChallengedEntryIds === undefined
      ? {}
      : { coverageChallengedEntryIds: request.coverageChallengedEntryIds })
  };
}

function revisionObservationRequestFromFlags(
  values: FlagValues,
  controlRoot: string,
  targetKey: string
): RevisionObservationRequest {
  const worktreePath = required(values, '--worktree');
  const planPath = required(values, '--plan');
  const command = once(values, '--command');
  const commandDigest = once(values, '--command-digest');
  const payloadHash = once(values, '--payload-hash');
  return {
    controlRoot,
    targetKey,
    worktreePath,
    planPath,
    planRequirementsChanged: once(values, '--plan-requirements-changed') === 'true',
    environmentFingerprint: nodeVerificationRunnerEffects.environmentFingerprint(),
    ...(payloadHash === undefined ? {} : { payloadHash }),
    ...(command === undefined || commandDigest === undefined ? {} : { commandDigests: { [command]: commandDigest } }),
    coverageChallengedEntryIds: many(values, '--challenge')
  };
}

function observeRevisionFromFlags(values: FlagValues, controlRoot: string, targetKey: string): VerificationRevision {
  return observeRevision(revisionObservationRequestFromFlags(values, controlRoot, targetKey));
}

interface RevisionAwareVerificationEvidence {
  revision: VerificationRevision;
  ledger: VerificationLedger;
  recorded: boolean;
}

function readRevisionAwareEvidence(request: RevisionObservationRequest): RevisionAwareVerificationEvidence {
  const revision = observeRevision(request);
  const stored = readVerificationLedger({ controlRoot: request.controlRoot, targetKey: request.targetKey });
  const ledger =
    stored === undefined
      ? verificationLedger({ targetKey: request.targetKey, revision })
      : reviseVerificationLedger({ ledger: stored, revision }).ledger;
  return { revision, ledger, recorded: stored !== undefined };
}

export function readRevisionAwareMergeGate(request: {
  controlRoot: string;
  targetKey: string;
  worktreePath: string;
  planPath: string;
}): VerificationMergeGate {
  return verificationMergeGate(
    readRevisionAwareEvidence({
      ...request,
      planRequirementsChanged: false,
      environmentFingerprint: nodeVerificationRunnerEffects.environmentFingerprint()
    }).ledger
  );
}

function emit(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

// The changed paths the repository's own grounding declares as contract-carrying. They are the only
// representable statement of "risk-critical surface", and they are what turns a still-passing
// focused result into a reproduction obligation rather than reusable evidence.
function riskyChangedPaths(controlRoot: string, revision: VerificationRevision): readonly string[] {
  const grounding = readConfig(controlRoot).grounding;
  const declared = new Set(grounding === 'none' ? [] : (grounding.surfaces ?? []));
  return revision.changedFiles.map((digest) => digest.path).filter((changedPath) => declared.has(changedPath));
}

// Read-only: it observes the revision and reports what that revision would invalidate, the merge
// gate, what may be reused, what must be reproduced, and the entry roster — without writing, so
// asking the question never changes the answer.
function runStatus(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const controlRoot = controlRootFromCwd();
  const evidence = readRevisionAwareEvidence(revisionObservationRequestFromFlags(values, controlRoot, targetKey));
  emit({
    targetKey,
    ledgerPath: normalizeRepoPath(path.relative(controlRoot, verificationLedgerPath(controlRoot, targetKey))),
    recorded: evidence.recorded,
    observedFingerprint: evidence.revision.diffFingerprint,
    requirements: verificationRequirements(
      evidence.ledger.requirements,
      evidence.ledger.changedFiles.map((digest) => digest.path)
    ),
    ...verificationEvidenceSummary({
      ledger: evidence.ledger,
      riskyPaths: riskyChangedPaths(controlRoot, evidence.revision)
    }),
    certificates: evidence.ledger.certificates.map((entry) => ({
      id: entry.id,
      ...(entry.requirementId === undefined ? {} : { requirementId: entry.requirementId }),
      command: entry.command,
      tier: entry.tier,
      exitCode: entry.exitCode,
      freshness: entry.freshness,
      ...(entry.staleReason === undefined ? {} : { staleReason: entry.staleReason })
    }))
  });
}

function runEntries(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  if (rest.length !== 0) throw new Error(`entries takes a target only\n${USAGE}`);
  const ledger = readVerificationLedger({ controlRoot: controlRootFromCwd(), targetKey });
  emit(ledger === undefined ? { outcome: 'absent', targetKey } : { outcome: 'present', ledger });
}

function tierFrom(values: FlagValues): VerificationTier {
  return oneOf(required(values, '--tier'), VERIFICATION_TIERS, '--tier');
}

function reasonFrom(values: FlagValues): { rerunReason?: FullSuiteRerunReason } {
  const reason = once(values, '--reason');
  return reason === undefined ? {} : { rerunReason: oneOf(reason, FULL_SUITE_RERUN_REASONS, '--reason') };
}

// One requirement registration. Idempotent on the command it names, so a plan pass that re-runs this
// never opens a second obligation for the same run; `--retire <id>` is the only way one leaves the
// set, and the retirement lands in the audit sidecar.
function runRequire(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const controlRoot = controlRootFromCwd();
  const revision = observeRevisionFromFlags(values, controlRoot, targetKey);
  const retire = once(values, '--retire');
  if (retire !== undefined) {
    const retired = retireStoredVerificationRequirement({ controlRoot, targetKey, revision, requirementId: retire });
    return emit({ outcome: 'retired', targetKey, requirement: retired.requirement });
  }
  const riskCritical = once(values, '--risk-critical') === 'true';
  const coveredPaths = many(values, '--covers');
  const registered = registerStoredVerificationRequirement({
    controlRoot,
    targetKey,
    revision,
    draft: {
      command: required(values, '--command'),
      cwd: required(values, '--worktree'),
      // A registered requirement is what the plan asks for before the QA pass; the repository-wide
      // gate is the implicit requirement and is never registered.
      tier: 'affected',
      source: riskCritical ? 'risk' : 'plan',
      coveredPaths,
      ...(riskCritical ? { riskCritical } : {})
    }
  });
  // Flagged, not refused: a directory-scale coverage claim stales on any edit anywhere beneath it, so
  // registering one turns `affected` back into `full` for this requirement. The plan author is the
  // only one who can narrow it, so the flag rides the registration receipt they are already reading.
  const directoryScale = directoryScaleCoveredPaths(coveredPaths);
  emit({
    outcome: 'registered',
    targetKey,
    requirement: registered.requirement,
    ...(directoryScale.length === 0 ? {} : { directoryScaleCoveredPaths: directoryScale })
  });
}

// The receipt, not the record. Success states what the run bought in one screen — the full output
// already sits in the entry's `.log` artifact, cited by path — and failure states the tail a reader
// has to see plus where the rest is. Nothing else is echoed: a suite's stdout riding into a model
// turn is the cost this verb exists to stop paying.
function receipt(lines: readonly string[]): void {
  process.stdout.write(`${lines.join('\n')}\n`);
}

function runRecord(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const commandDigest = once(values, '--command-digest');
  const requirementId = once(values, '--requirement');
  const controlRoot = controlRootFromCwd();
  const result = runVerification({
    controlRoot,
    targetKey,
    revision: observeRevisionFromFlags(values, controlRoot, targetKey),
    command: required(values, '--command'),
    cwd: required(values, '--worktree'),
    tier: tierFrom(values),
    purpose: required(values, '--purpose'),
    checklistIds: many(values, '--checklist'),
    coveredPaths: many(values, '--covers'),
    ...(commandDigest === undefined ? {} : { commandDigest }),
    ...(requirementId === undefined ? {} : { requirementId }),
    ...reasonFrom(values),
    memoize: once(values, '--fresh') !== 'true',
    effects: nodeVerificationRunnerEffects
  });
  receipt(verificationReceiptLines(result));
  if (result.kind === 'ran' && result.outcome.exitCode !== 0) process.exitCode = 1;
}

// Archive and restart. It is the only verb an older-protocol store accepts, and it neither migrates
// nor interprets what it archives.
function runReset(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  if (rest.length !== 0) throw new Error(`reset takes a target only\n${USAGE}`);
  const controlRoot = controlRootFromCwd();
  const result = resetVerificationLedger({ controlRoot, targetKey });
  emit(
    result.outcome === 'absent'
      ? result
      : {
          ...result,
          filePath: normalizeRepoPath(path.relative(controlRoot, result.filePath)),
          auditPath: normalizeRepoPath(path.relative(controlRoot, result.auditPath))
        }
  );
}

function runSelfCheck(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const worktreePath = required(values, '--worktree');
  const standardPath = required(values, '--standard');
  const controlRoot = controlRootFromCwd();
  const write = recordVerificationQualitySelfCheck({
    controlRoot,
    targetKey,
    revision: observeRevisionFromFlags(values, controlRoot, targetKey),
    qualitySelfCheck: {
      standardHash: contentDigest(readWorktreeBytes(worktreePath, standardPath)),
      measuredAt: new Date().toISOString(),
      evidencePath: required(values, '--evidence'),
      findingIds: many(values, '--finding')
    }
  });
  emit({ outcome: 'recorded', targetKey, staled: write.staled, qualitySelfCheck: write.ledger.qualitySelfCheck });
}

function runClear(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  if (rest.length !== 0) throw new Error(`clear takes a target only\n${USAGE}`);
  emit(clearVerificationLedger({ controlRoot: controlRootFromCwd(), targetKey }));
}

export function runVerificationCli(argv: readonly string[]): void {
  const [verb, ...args] = argv;
  if (verb === 'status') return runStatus(args);
  if (verb === 'entries') return runEntries(args);
  if (verb === 'require') return runRequire(args);
  if (verb === 'record') return runRecord(args);
  if (verb === 'reset') return runReset(args);
  if (verb === 'self-check') return runSelfCheck(args);
  if (verb === 'clear') return runClear(args);
  throw new Error(USAGE);
}

if (import.meta.main) {
  if (process.argv[2] === '--self-test' && process.argv.length === 3) {
    import('./verification/verification-self-test')
      .then(({ runVerificationSelfTest }) => {
        runVerificationSelfTest();
        console.log('verification: self-test ok');
      })
      .catch((error: Error) => {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
      });
  } else runVerificationCli(process.argv.slice(2));
}
