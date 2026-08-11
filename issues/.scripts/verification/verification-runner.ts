#!/usr/bin/env bun

import { spawnSync } from 'child_process';
import * as os from 'os';
import { contentDigest } from '../task-recovery/recovery-fingerprint';
import type { FullSuiteGuardVerdict } from './verification-freshness';
import { assessFullSuiteRun } from './verification-freshness';
import type {
  FullSuiteRerunReason,
  VerificationEntryDraft,
  VerificationRevision,
  VerificationTier
} from './verification-model';
import type { VerificationEntryWrite } from './verification-store';
import { recordVerificationEntry, reviseStoredVerificationLedger } from './verification-store';

// The adapter boundary. Every module beside this one decides; this one is the only place a
// verification command actually runs, and the only place a clock or a process is read.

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
  effects: VerificationRunnerEffects;
}

export interface VerificationRunResult extends VerificationEntryWrite {
  guard: FullSuiteGuardVerdict;
  outcome: VerificationCommandOutcome;
}

function draftFrom(request: VerificationRunRequest, outcome: VerificationCommandOutcome): VerificationEntryDraft {
  return {
    command: request.command,
    cwd: request.cwd,
    tier: request.tier,
    purpose: request.purpose,
    checklistIds: request.checklistIds,
    coveredPaths: request.coveredPaths,
    startedAt: outcome.startedAt,
    completedAt: outcome.completedAt,
    exitCode: outcome.exitCode,
    outputDigest: contentDigest(Buffer.from(outcome.output, 'utf8')),
    environmentFingerprint: request.effects.environmentFingerprint(),
    ...(request.commandDigest === undefined ? {} : { commandDigest: request.commandDigest }),
    ...(request.rerunReason === undefined ? {} : { rerunReason: request.rerunReason })
  };
}

// Revise first, then run, then record. The revision write is durable before the command starts, so an
// interrupted `quality` run still leaves the invalidation it was answering; and the guard is assessed
// against the already-revised ledger, so a stale prior full pass is never mistaken for a duplicate.
// The command runs outside the ledger lock — a full suite holds it for minutes otherwise.
export function runVerification(request: VerificationRunRequest): VerificationRunResult {
  const revised = reviseStoredVerificationLedger({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    revision: request.revision
  });
  const guard = assessFullSuiteRun({
    ledger: revised.ledger,
    command: request.command,
    cwd: request.cwd,
    tier: request.tier,
    ...(request.rerunReason === undefined ? {} : { reason: request.rerunReason })
  });
  const outcome = request.effects.runCommand({ command: request.command, cwd: request.cwd });
  const write = recordVerificationEntry({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    revision: request.revision,
    draft: draftFrom(request, outcome),
    // Failure output is preserved to a file and cited by path; a passing command leaves its digest
    // only, so no log ever rides into a model turn.
    ...(outcome.exitCode === 0 ? {} : { preservedOutput: outcome.output })
  });
  return { ...write, guard, outcome };
}

// stdout and stderr are interleaved into one stream because that is what a human reading a failed
// gate needs; the digest is over exactly the bytes the log preserves.
export const nodeVerificationRunnerEffects: VerificationRunnerEffects = {
  runCommand: (request) => {
    const startedAt = new Date().toISOString();
    const result = spawnSync(request.command, {
      cwd: request.cwd,
      shell: true,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024
    });
    if (result.error !== undefined) throw result.error;
    return {
      exitCode: result.status ?? 1,
      output: `${result.stdout}${result.stderr}`,
      startedAt,
      completedAt: new Date().toISOString()
    };
  },
  environmentFingerprint: () =>
    contentDigest(Buffer.from(JSON.stringify([process.platform, process.arch, process.version, os.release()]), 'utf8'))
};
