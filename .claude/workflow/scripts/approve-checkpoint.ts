#!/usr/bin/env bun
/**
 * approve-checkpoint.ts - operator approval of an open checkpoint gate.
 *
 * The gate must carry the operator prompt's stamp (written by the
 * UserPromptSubmit hook while the gate awaits) and must not be owned by an
 * approval skill. Runs the same checked transition SKIP uses; a refusal
 * leaves the gate untouched.
 *
 *   approve-checkpoint.ts --phase <phase>
 *
 * Exit 0 on resolution; exit 1 with one stderr line on any refusal; exit 2 on
 * any other argument shape.
 */

import { formatCheckpointApprovalCommand, getCheckpointGate, readLiveHeldFiles, renderHeldPrint, resolveCheckpointGate } from '../../hooks/infrastructure/hook-state';
import type { CheckpointResolutionResult } from '../../hooks/infrastructure/hook-state';
import { formatInvalidSelection, readEffectivePhaseSnapshot } from '../../hooks/infrastructure/phase-actor';

const USAGE = 'usage: approve-checkpoint.ts --phase <phase>';

function refuse(message: string): never {
  process.stderr.write(`approve-checkpoint: refused: ${message}\n`);
  process.exit(1);
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--phase' || args[1] === '') {
    process.stderr.write(`${USAGE}\n`);
    process.exit(2);
  }
  const phase = args[1];

  const gate = getCheckpointGate();
  if (gate === null) {
    refuse('no checkpoint gate is open');
  }
  if (gate.phase !== phase) {
    refuse(`phase "${phase}" is not the open gate (gate: "${gate.phase}")`);
  }
  if (gate.prompt_stamp === undefined) {
    refuse(`gate for "${phase}" holds no operator prompt stamp; send the approval as a prompt first`);
  }
  if (gate.approval_skill !== undefined) {
    const snapshotRead = readEffectivePhaseSnapshot();
    const bindings = snapshotRead.kind === 'snapshot' ? snapshotRead.snapshot.blueprintBindings : {};
    refuse(`gate for "${phase}" is resolved only through ${gate.approval_skill}.\n${formatCheckpointApprovalCommand(gate, bindings)}`);
  }
  if (gate.status !== 'awaiting_user') {
    refuse(`gate for "${phase}" is ${gate.status}, not awaiting_user`);
  }

  let resolution: CheckpointResolutionResult;
  try {
    resolution = resolveCheckpointGate({
      action: 'approve', phase, owner: 'approve-checkpoint',
      proof: { kind: 'stamp', stampedGate: { ...gate, prompt_stamp: gate.prompt_stamp } }
    });
  } catch (error) {
    refuse(error instanceof Error ? error.message : String(error));
  }

  if (resolution.status !== 'resolved') {
    const message = resolution.status === 'invalid-selection'
      ? formatInvalidSelection(resolution)
      : resolution.status === 'invalid-gate'
        ? resolution.message
        : resolution.reason;
    refuse(message);
  }

  const heldLines = renderHeldPrint(readLiveHeldFiles().entries);
  process.stdout.write(`Checkpoint approved for "${phase}"; next phase may proceed.\n`);
  for (const line of heldLines) {
    process.stdout.write(`${line}\n`);
  }
  process.exit(0);
}

if (import.meta.main) {
  main();
}
