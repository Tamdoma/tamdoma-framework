#!/usr/bin/env bun

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { atomicWrite } from './atomic-write';
import { preflight } from './preflight';
import { reconcileProof } from './reconcile';
import { runDryRun } from './run-dry-run';
import { readHandoff, resolveWorkspaceRoot, type EvidenceTier, type HandoffEnvelope, type ProofResult, type ProofSource } from './lib/types';

interface ExecutionLogBase {
  proof_source_type: ProofSource['type'];
  evidence_tier: EvidenceTier;
  proof_files: string[];
}

export type ExecutionLog =
  | (ExecutionLogBase & { mode: 'dry-run' })
  | (ExecutionLogBase & { mode: 'write'; written: boolean; output_path: string; reason: string; renderer_content_hash: string });

export function runChangelog(handoff: HandoffEnvelope): ExecutionLog {
  preflight(handoff);
  const proof = reconcileProof(handoff);
  const log = executePipeline(handoff, proof);
  const logPath = join(resolveWorkspaceRoot(handoff.inputs.workspace_root), handoff.outputs.log_path);
  mkdirSync(dirname(logPath), { recursive: true });
  writeFileSync(logPath, `${JSON.stringify(log, null, 2)}\n`);
  return log;
}

function executePipeline(handoff: HandoffEnvelope, proof: ProofResult): ExecutionLog {
  const base: ExecutionLogBase = {
    proof_source_type: handoff.inputs.proof_source.type,
    evidence_tier: proof.evidenceTier,
    proof_files: proof.changedFiles
  };
  if (handoff.inputs.mode === 'dry-run') {
    runDryRun(handoff);
    return { ...base, mode: 'dry-run' };
  }
  const writeResult = atomicWrite(handoff);
  return { ...base, mode: 'write', written: writeResult.written, output_path: writeResult.output_path, reason: writeResult.reason, renderer_content_hash: writeResult.renderer_content_hash };
}

if (import.meta.main) {
  console.log(JSON.stringify(runChangelog(readHandoff(Bun.argv[2] || '')), null, 2));
}
