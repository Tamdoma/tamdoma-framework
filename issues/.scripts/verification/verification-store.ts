#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { FileLockRequest } from '../lifecycle';
import { normalizeRepoPath, withFileLock } from '../lifecycle';
import { parseVerificationLedger, renderVerificationLedger } from './verification-codec';
import type { VerificationRevisionResult } from './verification-freshness';
import { reviseVerificationLedger } from './verification-freshness';
import type {
  VerificationEntry,
  VerificationEntryDraft,
  VerificationLedger,
  VerificationQualitySelfCheck,
  VerificationRevision
} from './verification-model';
import {
  VERIFICATION_DIRECTORY,
  VERIFICATION_LEDGER_FILE_NAME,
  nextVerificationEntryId,
  upsertVerificationEntry,
  verificationEntryIdentity,
  verificationLedger,
  verificationLegacyLedgerFileName,
  verificationOutputFileName,
  verificationTargetSegment
} from './verification-model';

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
  fs.renameSync(temporaryPath, filePath);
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

// The revision-only write: it records what the new revision invalidated without adding evidence, so
// staleness is durable even if the command that prompted the check never runs.
export function reviseStoredVerificationLedger(request: {
  controlRoot: string;
  targetKey: string;
  revision: VerificationRevision;
}): VerificationLedgerWrite {
  return withRevisedLedger(request, (ledger) => ({ ledger, extra: undefined }));
}

export interface VerificationEntryWrite extends VerificationLedgerWrite {
  entry: VerificationEntry;
}

// A recorded entry is always fresh: recording is the act of observing the current revision, so
// neither the caller nor the runner can hand the store a result already labelled stale — only a later
// revision marks one, and only with a reason.
export function recordVerificationEntry(request: {
  controlRoot: string;
  targetKey: string;
  revision: VerificationRevision;
  draft: VerificationEntryDraft;
  preservedOutput?: string;
}): VerificationEntryWrite {
  const write = withRevisedLedger(request, (ledger) => {
    const id = entryIdFor(ledger, request.draft);
    const outputPath = preserveOutput({ ...request, entryId: id });
    const upserted = upsertVerificationEntry({
      ledger,
      entry: { ...request.draft, ...outputPath, freshness: 'fresh' }
    });
    return { ledger: upserted.ledger, extra: upserted.entry };
  });
  return { ledger: write.ledger, staled: write.staled, filePath: write.filePath, entry: write.extra };
}

// The id is resolved inside the lock, before the output file is named, so a log file can never carry
// an id a concurrent writer took first.
function entryIdFor(ledger: VerificationLedger, draft: VerificationEntryDraft): string {
  const identity = verificationEntryIdentity(draft);
  const prior = ledger.entries.find((candidate) => verificationEntryIdentity(candidate) === identity);
  return prior === undefined ? nextVerificationEntryId(ledger.entries) : prior.id;
}

// Only preserved output gets a file. The digest is recorded either way, so a passing command's
// output is still identifiable without a log riding into a model turn. A run that preserves nothing
// removes the superseded entry's log rather than leaving a prior failure's bytes under a live id.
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
  return withRevisedLedger(request, (ledger) => ({
    ledger: { ...ledger, qualitySelfCheck: request.qualitySelfCheck },
    extra: undefined
  }));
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
