#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseVerificationLedger } from '../../verification/verification-codec';
import { verificationLedgerRepoPath } from '../../verification/verification-model';
import { clipRunStatusDiagnosticText } from './run-status-block-contract';

// `pre-existing-quality-failure` states a machine fact: a gate was already red outside this issue's
// diff. `blocking_clause` and `evidence` are agent-written prose, and a pass that summarises a gate
// it ran can name a plausible file rather than the one the command actually printed — block
// `d78a899b` did exactly that, claiming a `docs/overview.md` formatting failure for a run whose real
// output was four absent maintainer paths, and cost 14.4 minutes of lane time to disprove.
// The run's own bytes are already on disk under its verification entry, so a pass that cites the
// entry gets the command's output written for it instead of its summary of it.

// How much of the cited run's tail is worth carrying. The block's own notification clip is the outer
// bound; this keeps the head of the record readable when the clip is not reached.
const PRESERVED_OUTPUT_TAIL_LINES = 20;

export const QUALITY_FAILURE_UNVERIFIED_NOTICE =
  "UNVERIFIED: this block names no verification entry, so its cause is the pass's own prose and no recorded run confirms it. Cite the failing run as `verification_entry` to have its output recorded here instead.";

export type QualityFailureEvidence =
  | { outcome: 'derived'; evidence: string }
  | { outcome: 'unverified'; evidence: string }
  | { outcome: 'refused'; message: string; allowed: readonly string[] };

function preservedOutputTail(controlRoot: string, outputPath: string | undefined): string {
  if (outputPath === undefined) return '';
  const absolutePath = path.join(controlRoot, outputPath);
  if (!fs.existsSync(absolutePath)) return '';
  const lines = fs.readFileSync(absolutePath, 'utf8').trimEnd().split('\n');
  return lines.slice(-PRESERVED_OUTPUT_TAIL_LINES).join('\n');
}

// The verdict is derived from the cited run and nothing else. A missing citation is admissible and
// marked; a citation that does not support the claim is refused, because a pass that names a run
// which passed has misread the run it is standing on.
export function qualityFailureEvidence(request: {
  controlRoot: string;
  targetKey: string;
  entryId: string | undefined;
  evidence: string;
}): QualityFailureEvidence {
  const { controlRoot, targetKey, entryId, evidence } = request;
  if (entryId === undefined)
    return {
      outcome: 'unverified',
      evidence: clipRunStatusDiagnosticText(`${evidence}\n${QUALITY_FAILURE_UNVERIFIED_NOTICE}`)
    };
  const repoPath = verificationLedgerRepoPath(targetKey);
  const absolutePath = path.join(controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) {
    return {
      outcome: 'refused',
      message: `no verification ledger for ${targetKey}; ${entryId} was never recorded`,
      allowed: ['record the failing run first', 'open no block']
    };
  }
  const ledger = parseVerificationLedger(fs.readFileSync(absolutePath, 'utf8'), repoPath);
  const entry = ledger.certificates.find((candidate) => candidate.id === entryId);
  if (entry === undefined) {
    return {
      outcome: 'refused',
      message: `${entryId} is not in this target's verification ledger`,
      allowed: ['cite a recorded entry', 'record the failing run first']
    };
  }
  if (entry.exitCode === 0) {
    return {
      outcome: 'refused',
      message: `${entryId} exited 0; it records no quality failure`,
      allowed: ['cite the run that went red', 'open no block']
    };
  }
  const tail = preservedOutputTail(controlRoot, entry.outputPath);
  return {
    outcome: 'derived',
    evidence: clipRunStatusDiagnosticText(
      `${entryId} exited ${entry.exitCode} for ${JSON.stringify(entry.command)}${tail === '' ? '' : `\n${tail}`}`
    )
  };
}
