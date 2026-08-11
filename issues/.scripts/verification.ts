#!/usr/bin/env bun

import { execFileSync } from 'child_process';
import * as path from 'path';
import { artifactTargetKey, normalizeRepoPath, readConfig, resolveControlRoot } from './lifecycle';
import { contentDigest, nodeRecoveryEvidenceEffects, observeChangedFiles, diffFingerprint } from './task-recovery';
import { reviseVerificationLedger, verificationEvidenceSummary } from './verification/verification-freshness';
import type { FullSuiteRerunReason, VerificationRevision, VerificationTier } from './verification/verification-model';
import { FULL_SUITE_RERUN_REASONS, VERIFICATION_TIERS, verificationLedger } from './verification/verification-model';
import { nodeVerificationRunnerEffects, runVerification } from './verification/verification-runner';
import {
  clearVerificationLedger,
  readVerificationLedger,
  recordVerificationQualitySelfCheck,
  verificationLedgerPath
} from './verification/verification-store';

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
  VerificationRevision,
  VerificationStaleReason,
  VerificationTier
} from './verification/verification-model';
export {
  VERIFICATION_REPRODUCTION_REASONS,
  assessFullSuiteRun,
  changedPathsSince,
  reviseVerificationLedger,
  verificationCovers,
  verificationEvidenceSummary,
  verificationMergeGate,
  verificationReproductionReason,
  verificationStaleReason
} from './verification/verification-freshness';
export type {
  FullSuiteGuardVerdict,
  VerificationEvidenceSummary,
  VerificationMergeGate,
  VerificationReproductionMark,
  VerificationReproductionReason,
  VerificationRevisionResult,
  VerificationStaleMark
} from './verification/verification-freshness';
export { parseVerificationLedger, renderVerificationLedger } from './verification/verification-codec';
export {
  clearVerificationLedger,
  readVerificationLedger,
  recordVerificationEntry,
  recordVerificationQualitySelfCheck,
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
  VerificationLedgerWrite
} from './verification/verification-store';
export { nodeVerificationRunnerEffects, runVerification } from './verification/verification-runner';
export type {
  VerificationCommandOutcome,
  VerificationRunRequest,
  VerificationRunResult,
  VerificationRunnerEffects
} from './verification/verification-runner';

const USAGE =
  'Usage: verification.ts <status|entries|record|self-check|clear> <issue <slug>|series <series> <leaf>> [flags]';

const FLAGS: readonly string[] = [
  '--worktree',
  '--plan',
  '--command',
  '--tier',
  '--purpose',
  '--covers',
  '--checklist',
  '--reason',
  '--command-digest',
  '--payload-hash',
  '--plan-requirements-changed',
  '--challenge',
  '--standard',
  '--evidence',
  '--finding'
];

type FlagValues = ReadonlyMap<string, readonly string[]>;

export function parseVerificationFlags(args: readonly string[]): FlagValues {
  return args.reduce<Map<string, readonly string[]>>((values, token, index) => {
    if (index % 2 === 1) return values;
    if (!FLAGS.includes(token)) throw new Error(`Unknown flag ${JSON.stringify(token)}\n${USAGE}`);
    const value = args[index + 1];
    if (value === undefined) throw new Error(`Flag ${token} requires a value`);
    return values.set(token, [...(values.get(token) ?? []), value]);
  }, new Map<string, readonly string[]>());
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
  const execRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  return resolveControlRoot(execRoot, readConfig(execRoot));
}

function readWorktreeBytes(worktreePath: string, relativePath: string): Buffer {
  const bytes = nodeRecoveryEvidenceEffects.readFileBytes(path.join(worktreePath, relativePath));
  if (bytes === undefined) throw new Error(`${relativePath} is absent in ${worktreePath}`);
  return bytes;
}

// One git pass produces the whole revision: the changed-file inventory with per-file content hashes,
// the fingerprint over it, the plan hash, and the observed head. The four facts no worktree can
// report — a changed verification requirement, a regenerated payload, a challenged entry, and the
// current command definition — are stated by the caller.
function observeRevision(values: FlagValues): VerificationRevision {
  const worktreePath = required(values, '--worktree');
  const changedFiles = observeChangedFiles({ worktreePath, effects: nodeRecoveryEvidenceEffects });
  const payloadHash = once(values, '--payload-hash');
  const command = once(values, '--command');
  const commandDigest = once(values, '--command-digest');
  return {
    observedHead: nodeRecoveryEvidenceEffects.headCommit(worktreePath),
    diffFingerprint: diffFingerprint(changedFiles),
    planHash: contentDigest(readWorktreeBytes(worktreePath, required(values, '--plan'))),
    ...(payloadHash === undefined ? {} : { payloadHash }),
    changedFiles,
    planRequirementsChanged: once(values, '--plan-requirements-changed') === 'true',
    environmentFingerprint: nodeVerificationRunnerEffects.environmentFingerprint(),
    ...(command === undefined || commandDigest === undefined ? {} : { commandDigests: { [command]: commandDigest } }),
    coverageChallengedEntryIds: many(values, '--challenge')
  };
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
  const revision = observeRevision(values);
  const stored = readVerificationLedger({ controlRoot, targetKey });
  const ledger =
    stored === undefined
      ? verificationLedger({ targetKey, revision })
      : reviseVerificationLedger({ ledger: stored, revision }).ledger;
  emit({
    targetKey,
    ledgerPath: normalizeRepoPath(path.relative(controlRoot, verificationLedgerPath(controlRoot, targetKey))),
    recorded: stored !== undefined,
    observedFingerprint: revision.diffFingerprint,
    ...verificationEvidenceSummary({ ledger, riskyPaths: riskyChangedPaths(controlRoot, revision) }),
    entries: ledger.entries.map((entry) => ({
      id: entry.id,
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

function runRecord(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const commandDigest = once(values, '--command-digest');
  const controlRoot = controlRootFromCwd();
  const result = runVerification({
    controlRoot,
    targetKey,
    revision: observeRevision(values),
    command: required(values, '--command'),
    cwd: required(values, '--worktree'),
    tier: tierFrom(values),
    purpose: required(values, '--purpose'),
    checklistIds: many(values, '--checklist'),
    coveredPaths: many(values, '--covers'),
    ...(commandDigest === undefined ? {} : { commandDigest }),
    ...reasonFrom(values),
    effects: nodeVerificationRunnerEffects
  });
  emit({
    outcome: 'recorded',
    targetKey,
    filePath: normalizeRepoPath(path.relative(controlRoot, result.filePath)),
    guard: result.guard,
    staled: result.staled,
    entry: result.entry
  });
}

function runSelfCheck(args: readonly string[]): void {
  const { targetKey, rest } = parseVerificationTarget(args);
  const values = parseVerificationFlags(rest);
  const worktreePath = required(values, '--worktree');
  const standardPath = required(values, '--standard');
  const write = recordVerificationQualitySelfCheck({
    controlRoot: controlRootFromCwd(),
    targetKey,
    revision: observeRevision(values),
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
  if (verb === 'record') return runRecord(args);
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
