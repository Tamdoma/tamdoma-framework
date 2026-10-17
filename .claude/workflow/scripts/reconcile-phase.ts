#!/usr/bin/env bun
/**
 * reconcile-phase.ts - checked repair of a stale phase tuple.
 *
 * Resolves the walk's saved phase name to its index in the effective phase
 * sequence and writes current_phase_index (plus a fresh phase_entered_at when
 * the saved one is absent) in one withProgression transition. Live references
 * remap by their own name: checkpoint_gate phaseIndex/phase_entered_at and
 * cohort_tracker.slotIndex. History is never rewritten: checkpoint_outcomes
 * keys and dispatch records keep their bytes.
 *
 *   reconcile-phase.ts
 *
 * Exit 0 after a realign or a no-op; exit 1 with the refused reason; exit 2 on
 * any argument.
 */

import { withProgression, reconcileChecked } from '../../hooks/infrastructure/hook-state';
import type { ReconcilePhaseResult } from '../../hooks/infrastructure/hook-state';
import { formatInvalidSelection } from '../../hooks/infrastructure/phase-actor';
import { withLeaseLock } from '../../hooks/infrastructure/session-lease';

const USAGE = 'usage: reconcile-phase.ts';

function main(): void {
  if (process.argv.slice(2).length > 0) {
    process.stderr.write(`${USAGE}\n`);
    process.exit(2);
  }

  let result: ReconcilePhaseResult;
  try {
    result = withLeaseLock(null, () => withProgression<ReconcilePhaseResult>((state, snapshot, content) =>
      reconcileChecked(state, snapshot, content)));
  } catch (error) {
    process.stderr.write(`reconcile-phase: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }

  if (result.status === 'realigned') {
    process.stdout.write(`reconcile-phase: realigned ${result.changes.join('; ')}\n`);
    process.exit(0);
  }
  if (result.status === 'noop') {
    process.stdout.write('reconcile-phase: already consistent\n');
    process.exit(0);
  }
  if (result.status === 'refused') {
    process.stderr.write(`reconcile-phase: refused: ${result.message}\n`);
    process.exit(1);
  }
  const message = result.status === 'unavailable'
    ? `no active blueprint phase sequence (${result.reason})`
    : formatInvalidSelection(result);
  process.stderr.write(`reconcile-phase: refused: ${message}\n`);
  process.exit(1);
}

if (import.meta.main) {
  main();
}
