#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { renameAtomicSync } from '../atomic-rename';
import type { FileLockRequest } from '../lifecycle';
import { normalizeRepoPath, withFileLock } from '../lifecycle';
import type { VerificationAuditEvent } from './verification-audit';
import { appendVerificationAudit } from './verification-audit';
import { parseVerificationLedger, renderVerificationLedger } from './verification-codec';
import type { VerificationRevisionResult } from './verification-freshness';
import { reviseVerificationLedger } from './verification-freshness';
import type {
  VerificationEntry,
  VerificationEntryDraft,
  VerificationLedger,
  VerificationQualitySelfCheck,
  VerificationRequirement,
  VerificationRevision,
  VerificationTier
} from './verification-model';
import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import {
  VERIFICATION_DIRECTORY,
  VERIFICATION_ENTRY_ID_PREFIX,
  VERIFICATION_LEDGER_FILE_NAME,
  VERIFICATION_LEDGER_PROTOCOL,
  nextVerificationEntryId,
  upsertVerificationEntry,
  verificationEntryIdentity,
  verificationLedger,
  verificationLegacyLedgerFileName,
  verificationOutputFileName,
  verificationTargetSegment
} from './verification-model';
import type { VerificationRequirementDraft } from './verification-requirements';
import {
  matchVerificationRequirement,
  registerVerificationRequirement,
  retireVerificationRequirement,
  verificationRequirements
} from './verification-requirements';

export function verificationDirectory(controlRoot: string): string {
  return path.join(controlRoot, ...VERIFICATION_DIRECTORY.split('/'));
}

// One target, one directory: the ledger and every preserved log sit inside it, so a clear removes a
// single tree and `reap`'s directory-shaped run-store classifier sees the whole footprint.
export function verificationTargetDirectory(controlRoot: string, targetKey: string): string {
  return path.join(verificationDirectory(controlRoot), verificationTargetSegment(targetKey));
}

export function verificationLedgerPath(controlRoot: string, targetKey: string): string {
  return path.join(verificationTargetDirectory(controlRoot, targetKey), VERIFICATION_LEDGER_FILE_NAME);
}

function legacyVerificationLedgerPath(controlRoot: string, targetKey: string): string {
  return path.join(verificationDirectory(controlRoot), verificationLegacyLedgerFileName(targetKey));
}

export function verificationOutputPath(controlRoot: string, targetKey: string, entryId: string): string {
  return path.join(verificationTargetDirectory(controlRoot, targetKey), verificationOutputFileName(entryId));
}

function parseLedgerAt(filePath: string, targetKey: string): VerificationLedger {
  const ledger = parseVerificationLedger(fs.readFileSync(filePath, 'utf8'), path.basename(filePath));
  if (ledger.targetKey !== targetKey)
    throw new Error(
      `Verification ledger identity conflict ${JSON.stringify({ filePath, stored: ledger.targetKey, requested: targetKey })}`
    );
  return ledger;
}

// Reads the current layout and falls back to a pre-move flat ledger without touching it: relocating
// belongs to the locked write path below, so asking the question never moves a file out from under a
// concurrent reader.
export function readVerificationLedger(request: {
  controlRoot: string;
  targetKey: string;
}): VerificationLedger | undefined {
  const filePath = verificationLedgerPath(request.controlRoot, request.targetKey);
  if (fs.existsSync(filePath)) return parseLedgerAt(filePath, request.targetKey);
  const legacyPath = legacyVerificationLedgerPath(request.controlRoot, request.targetKey);
  if (!fs.existsSync(legacyPath)) return undefined;
  return parseLedgerAt(legacyPath, request.targetKey);
}

// A temp file plus rename never leaves a reader a half-written ledger; arbitration between writers
// belongs to the locked callers below. The write is also the relocation: a pre-move flat ledger the
// read above fell back to is removed once its content stands at the current path, so one target
// never holds two ledgers.
export function writeVerificationLedger(request: { controlRoot: string; ledger: VerificationLedger }): string {
  const filePath = verificationLedgerPath(request.controlRoot, request.ledger.targetKey);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs.writeFileSync(temporaryPath, renderVerificationLedger(request.ledger), 'utf8');
  renameAtomicSync(temporaryPath, filePath);
  fs.rmSync(legacyVerificationLedgerPath(request.controlRoot, request.ledger.targetKey), { force: true });
  return filePath;
}

// `withFileLock` creates its lock directory non-recursively, so the store root has to exist before
// the lock is acquired rather than at write time.
function ledgerLockRequest(controlRoot: string, filePath: string): FileLockRequest {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return { filePath, displayPath: normalizeRepoPath(path.relative(controlRoot, filePath)), purpose: 'verification' };
}

export interface VerificationLedgerWrite extends VerificationRevisionResult {
  filePath: string;
}

// Every write path is a read, a revision, and a rewrite under one lock: a recorded result always
// lands against the revision the caller observed, and two writers serialize instead of one silently
// discarding the other's entry.
function withRevisedLedger<Extra>(
  request: { controlRoot: string; targetKey: string; revision: VerificationRevision },
  apply: (ledger: VerificationLedger) => { ledger: VerificationLedger; extra: Extra }
): VerificationLedgerWrite & { extra: Extra } {
  const filePath = verificationLedgerPath(request.controlRoot, request.targetKey);
  return withFileLock(ledgerLockRequest(request.controlRoot, filePath), () => {
    const stored = readVerificationLedger(request);
    const revised =
      stored === undefined
        ? { ledger: verificationLedger({ targetKey: request.targetKey, revision: request.revision }), staled: [] }
        : reviseVerificationLedger({ ledger: stored, revision: request.revision });
    const applied = apply(revised.ledger);
    return {
      ledger: applied.ledger,
      extra: applied.extra,
      staled: revised.staled,
      filePath: writeVerificationLedger({ controlRoot: request.controlRoot, ledger: applied.ledger })
    };
  });
}

function verificationRequirementSnapshot(requirement: VerificationRequirement): string {
  return JSON.stringify([requirement.id, verificationEntryIdentity(requirement)]);
}

// The revision-only write: it records what the new revision invalidated without adding evidence, so
// staleness is durable even if the command that prompted the check never runs.
export function reviseStoredVerificationLedger(request: {
  controlRoot: string;
  targetKey: string;
  revision: VerificationRevision;
}): VerificationLedgerWrite {
  const write = withRevisedLedger(request, (ledger) => ({ ledger, extra: undefined }));
  appendExpiryAuditLines(request, write.staled);
  return write;
}

export interface VerificationEntryWrite extends VerificationLedgerWrite {
  entry: VerificationEntry;
}

// A recorded certificate is always fresh: recording is the act of observing the current revision, so
// neither the caller nor the runner can hand the store a result already labelled stale — only a later
// revision expires one, and only with a reason. The run and every expiry it caused also land as
// audit lines, which is where run-by-run history lives from here on.
export function recordVerificationEntry(request: {
  controlRoot: string;
  targetKey: string;
  revision: VerificationRevision;
  draft: VerificationEntryDraft;
  resolvedRequirement?: VerificationRequirement;
  preservedOutput?: string;
}): VerificationEntryWrite {
  const write = withRevisedLedger(request, (ledger) => {
    if (request.draft.requirementId !== undefined) {
      const matched = matchVerificationRequirement({
        requirements: verificationRequirements(
          ledger.requirements,
          ledger.changedFiles.map((digest) => digest.path)
        ),
        command: request.draft.command,
        tier: request.draft.tier,
        statedId: request.draft.requirementId
      });
      if (matched.kind === 'matched' && matched.requirement.source !== 'full-gate') {
        if (request.resolvedRequirement === undefined)
          throw new Error(
            `Verification requirement ${JSON.stringify(request.draft.requirementId)} was recorded without its resolution snapshot`
          );
        if (
          verificationRequirementSnapshot(matched.requirement) !==
          verificationRequirementSnapshot(request.resolvedRequirement)
        )
          throw new Error(
            `Verification requirement ${JSON.stringify(request.draft.requirementId)} changed between resolution and record`
          );
      }
    }
    const id = entryIdFor({
      ledger,
      draft: request.draft,
      controlRoot: request.controlRoot,
      targetKey: request.targetKey
    });
    const outputPath = preserveOutput({ ...request, entryId: id });
    const upserted = upsertVerificationEntry({
      ledger,
      entry: { ...request.draft, ...outputPath, freshness: 'fresh' }
    });
    const entry = { ...upserted.entry, id };
    return {
      ledger: {
        ...upserted.ledger,
        certificates: upserted.ledger.certificates.map((candidate) =>
          candidate.id === upserted.entry.id ? entry : candidate
        )
      },
      extra: entry
    };
  });
  appendLedgerAudit({ ...request, event: 'record', detail: { certificate: write.extra } });
  appendExpiryAuditLines(request, write.staled);
  return { ledger: write.ledger, staled: write.staled, filePath: write.filePath, entry: write.extra };
}

// A skipped re-run adds no certificate — nothing was observed — so the only durable trace it can
// leave is this line, and leaving it is what separates a memoized skip from a silent one. It names
// the green certificate the skip stands on and the coverage hash that matched, which is everything a
// reader needs to check the skip was owed.
export function recordVerificationSkip(request: {
  controlRoot: string;
  targetKey: string;
  certificateId: string;
  command: string;
  cwd: string;
  tier: VerificationTier;
  coverageHash: string;
}): string {
  return appendLedgerAudit({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    event: 'skipped-unchanged',
    detail: {
      certificateId: request.certificateId,
      command: request.command,
      cwd: request.cwd,
      tier: request.tier,
      coverageHash: request.coverageHash
    }
  });
}

function appendLedgerAudit(request: {
  controlRoot: string;
  targetKey: string;
  event: VerificationAuditEvent;
  detail: Readonly<Record<string, unknown>>;
}): string {
  return appendVerificationAudit({
    targetDirectory: verificationTargetDirectory(request.controlRoot, request.targetKey),
    targetKey: request.targetKey,
    event: request.event,
    detail: request.detail
  });
}

function appendExpiryAuditLines(
  request: { controlRoot: string; targetKey: string },
  staled: readonly { entryId: string; reason: string; changedPaths: readonly string[] }[]
): void {
  for (const mark of staled)
    appendLedgerAudit({
      ...request,
      event: 'expiry',
      detail: {
        certificateId: mark.entryId,
        reason: mark.reason,
        ...(mark.changedPaths.length === 0 ? {} : { changedPaths: mark.changedPaths })
      }
    });
}

export interface VerificationRequirementWrite extends VerificationLedgerWrite {
  requirement: VerificationRequirement;
}

// Registration is a ledger write like any other, so it serializes against a concurrent record and
// re-keys to the observed revision on the way through.
export function registerStoredVerificationRequirement(request: {
  controlRoot: string;
  targetKey: string;
  revision: VerificationRevision;
  draft: VerificationRequirementDraft;
}): VerificationRequirementWrite {
  const write = withRevisedLedger(request, (ledger) => {
    const registered = registerVerificationRequirement({ stored: ledger.requirements, draft: request.draft });
    return { ledger: { ...ledger, requirements: registered.requirements }, extra: registered.requirement };
  });
  appendExpiryAuditLines(request, write.staled);
  return { ledger: write.ledger, staled: write.staled, filePath: write.filePath, requirement: write.extra };
}

export function retireStoredVerificationRequirement(request: {
  controlRoot: string;
  targetKey: string;
  revision: VerificationRevision;
  requirementId: string;
}): VerificationRequirementWrite {
  const write = withRevisedLedger(request, (ledger) => {
    const retired = retireVerificationRequirement({ stored: ledger.requirements, id: request.requirementId });
    const removedCertificateIds = ledger.certificates
      .filter((certificate) => certificate.requirementId === request.requirementId)
      .map((certificate) => certificate.id);
    return {
      ledger: {
        ...ledger,
        requirements: retired.requirements,
        certificates: ledger.certificates.filter((certificate) => certificate.requirementId !== request.requirementId)
      },
      extra: { requirement: retired.requirement, removedCertificateIds }
    };
  });
  appendExpiryAuditLines(request, write.staled);
  appendLedgerAudit({
    ...request,
    event: 'retirement',
    detail: { requirement: write.extra.requirement, removedCertificateIds: write.extra.removedCertificateIds }
  });
  return { ledger: write.ledger, staled: write.staled, filePath: write.filePath, requirement: write.extra.requirement };
}

export type VerificationResetResult =
  | { outcome: 'absent'; targetKey: string }
  | { outcome: 'reset'; targetKey: string; filePath: string; auditPath: string; archivedProtocol: string };

// The migration path, which is not a migration: an older store is archived verbatim into the audit
// sidecar and restarted empty on the current protocol, carrying forward only the revision identity
// it was keyed to. Roughly nine in ten of a live v1 store's entries were already stale, so each
// issue owed about one fresh gate anyway. The raw file is read as generic JSON rather than through
// the boundary parser, because refusing the older protocol is exactly what the parser is for.
export function resetVerificationLedger(request: { controlRoot: string; targetKey: string }): VerificationResetResult {
  const filePath = verificationLedgerPath(request.controlRoot, request.targetKey);
  return withFileLock(ledgerLockRequest(request.controlRoot, filePath), () => {
    const storedPath = fs.existsSync(filePath)
      ? filePath
      : legacyVerificationLedgerPath(request.controlRoot, request.targetKey);
    if (!fs.existsSync(storedPath)) return { outcome: 'absent', targetKey: request.targetKey };
    const raw = fs.readFileSync(storedPath, 'utf8');
    const archived = JSON.parse(raw) as Record<string, unknown>;
    const auditPath = appendLedgerAudit({
      ...request,
      event: 'reset',
      detail: { archivedPath: normalizeRepoPath(path.relative(request.controlRoot, storedPath)), ledger: archived }
    });
    const written = writeVerificationLedger({
      controlRoot: request.controlRoot,
      ledger: emptyLedgerFrom(archived, request.targetKey)
    });
    return {
      outcome: 'reset',
      targetKey: request.targetKey,
      filePath: written,
      auditPath,
      archivedProtocol: typeof archived.protocol === 'string' ? archived.protocol : 'unknown'
    };
  });
}

// The revision identity every ledger protocol has carried under the same key names, so the restarted
// store answers for the same revision the archived one did and the next record revises normally.
function emptyLedgerFrom(archived: Record<string, unknown>, targetKey: string): VerificationLedger {
  const carried = (key: string): string | undefined => {
    const value = archived[key];
    return typeof value === 'string' ? value : undefined;
  };
  const baseCommit = carried('baseCommit');
  const diffFingerprint = carried('diffFingerprint');
  const planHash = carried('planHash');
  if (baseCommit === undefined || diffFingerprint === undefined || planHash === undefined)
    throw new Error(
      `Verification ledger for ${targetKey} states no revision identity to carry forward; observed keys ${JSON.stringify(Object.keys(archived).sort())}`
    );
  const headCommit = carried('headCommit');
  const payloadHash = carried('payloadHash');
  return {
    protocol: VERIFICATION_LEDGER_PROTOCOL,
    targetKey,
    baseCommit,
    ...(headCommit === undefined ? {} : { headCommit }),
    diffFingerprint,
    planHash,
    ...(payloadHash === undefined ? {} : { payloadHash }),
    changedFiles: carriedChangedFiles(archived.changedFiles),
    requirements: [],
    certificates: []
  };
}

// The inventory the archived fingerprint was computed over, kept so the restarted store's fingerprint
// and its file list still describe one revision. An archive whose inventory does not read as digests
// contributes none rather than a half-read one.
function carriedChangedFiles(value: unknown): readonly ChangedFileDigest[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry !== 'object' || entry === null) return [];
    const digest = entry as Record<string, unknown>;
    return typeof digest.path === 'string' && typeof digest.contentHash === 'string'
      ? [{ path: digest.path, contentHash: digest.contentHash }]
      : [];
  });
}

// The id is resolved inside the lock, before the output file is named, so a log file can never carry
// an id a concurrent writer took first.
function entryIdFor(request: {
  ledger: VerificationLedger;
  draft: VerificationEntryDraft;
  controlRoot: string;
  targetKey: string;
}): string {
  const identity = verificationEntryIdentity(request.draft);
  const prior = request.ledger.certificates.find((candidate) => verificationEntryIdentity(candidate) === identity);
  if (prior !== undefined) return prior.id;
  const nextFromLedger = nextVerificationEntryId(request.ledger.certificates);
  const highestPreserved = verificationLedgerEntries(
    verificationTargetDirectory(request.controlRoot, request.targetKey)
  ).reduce((highest, entryId) => {
    const match = /^V-(\d{2,})$/.exec(entryId);
    return match === null ? highest : Math.max(highest, Number(match[1]));
  }, 0);
  const nextNumber = Math.max(Number(nextFromLedger.slice(VERIFICATION_ENTRY_ID_PREFIX.length)), highestPreserved + 1);
  return `${VERIFICATION_ENTRY_ID_PREFIX}${String(nextNumber).padStart(2, '0')}`;
}

// Every run's output gets a file, passing or failing, and the receipt cites it by path. That is what
// lets the caller echo ten lines instead of a suite's worth of stdout: the bytes are on disk under
// the entry's id, so nothing has to ride into a model turn to remain available. A run that preserves
// nothing removes the superseded entry's log rather than leaving a prior result's bytes under a live
// id.
function preserveOutput(request: {
  controlRoot: string;
  targetKey: string;
  entryId: string;
  preservedOutput?: string;
}): { outputPath?: string } {
  const filePath = verificationOutputPath(request.controlRoot, request.targetKey, request.entryId);
  if (request.preservedOutput === undefined) {
    fs.rmSync(filePath, { force: true });
    return {};
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, request.preservedOutput, 'utf8');
  return { outputPath: normalizeRepoPath(path.relative(request.controlRoot, filePath)) };
}

export function recordVerificationQualitySelfCheck(request: {
  controlRoot: string;
  targetKey: string;
  revision: VerificationRevision;
  qualitySelfCheck: VerificationQualitySelfCheck;
}): VerificationLedgerWrite {
  const write = withRevisedLedger(request, (ledger) => ({
    ledger: { ...ledger, qualitySelfCheck: request.qualitySelfCheck },
    extra: undefined
  }));
  appendExpiryAuditLines(request, write.staled);
  return write;
}

export interface VerificationClearResult {
  outcome: 'cleared' | 'absent';
  targetKey: string;
  removed: readonly string[];
}

// What a target's directory holds, named the way every other run store names its entries: the ledger
// and one id per preserved log, extension stripped. A transient lock directory is not an entry.
export function verificationLedgerEntries(directory: string): readonly string[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && path.extname(entry.name) !== '')
    .map((entry) => entry.name.slice(0, -path.extname(entry.name).length))
    .sort();
}

// The ledger is per-target operational state, so it is consumed the way the recovery packets are: the
// merge that removes the issue folder clears the target's directory, and `reap` clears an abandoned
// target's through this same function. Without it a reused slug would read a predecessor's
// full-suite pass as its own merge gate. A pre-move flat ledger is swept here too, so a target
// abandoned before the layout moved leaves nothing behind.
export function clearVerificationLedger(request: { controlRoot: string; targetKey: string }): VerificationClearResult {
  const directory = verificationTargetDirectory(request.controlRoot, request.targetKey);
  const legacyPath = legacyVerificationLedgerPath(request.controlRoot, request.targetKey);
  const removed = [
    ...verificationLedgerEntries(directory),
    ...(fs.existsSync(legacyPath) ? [verificationLegacyLedgerFileName(request.targetKey)] : [])
  ];
  if (removed.length === 0) return { outcome: 'absent', targetKey: request.targetKey, removed: [] };
  readVerificationLedger(request);
  fs.rmSync(directory, { recursive: true, force: true });
  fs.rmSync(legacyPath, { force: true });
  return { outcome: 'cleared', targetKey: request.targetKey, removed };
}

// The encoded target segments the store currently holds.
export function verificationLedgerTargets(directory: string): readonly string[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}
