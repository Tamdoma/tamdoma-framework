#!/usr/bin/env bun
/**
 * rewind-phase.ts - checked rewind to an earlier blueprint phase.
 *
 * Moves the saved phase tuple back to --to's phase with a fresh
 * phase_entered_at, prunes every record class attributed to phases at or
 * after the target (dispatch and attempt records by handoff attribution,
 * deferred progressions by handoff_path, the rest by their own phase
 * field), clears checkpoint_gate, and re-arms the manual checkpoint gate
 * when the target is a manual checkpoint phase.
 *
 *   rewind-phase.ts --to <phase>
 *
 * Exit 0 after the rewind; exit 1 with the refused reason (stale tuple,
 * target not earlier, unfinished dispatch, open blueprint_call frame); exit
 * 2 on usage errors.
 */

import { withProgression, rewindChecked } from '../../hooks/infrastructure/hook-state';
import type { RewindResult } from '../../hooks/infrastructure/hook-state';
import { formatInvalidSelection } from '../../hooks/infrastructure/phase-actor';
import { withLeaseLock } from '../../hooks/infrastructure/session-lease';

const USAGE = 'usage: rewind-phase.ts --to <phase>';

function main(): void {
  const argv = process.argv.slice(2);
  let targetPhase: string | null = null;
  let usageError = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--to') {
      const value = argv[++i];
      if (value === undefined || value.startsWith('-')) {
        usageError = true;
        break;
      }
      targetPhase = value;
    } else {
      usageError = true;
      break;
    }
  }
  if (usageError || targetPhase === null) {
    process.stderr.write(USAGE + '\n');
    process.exit(2);
  }

  let result: RewindResult;
  try {
    result = withLeaseLock(null, () => withProgression<RewindResult>((state, snapshot, content) =>
      rewindChecked(state, snapshot, content, targetPhase as string)));
  } catch (error) {
    process.stderr.write('rewind-phase: ' + (error instanceof Error ? error.message : String(error)) + '\n');
    process.exit(1);
  }

  if (result.status === 'rewound') {
    process.stdout.write('rewind-phase: rewound ' + result.from + ' -> ' + result.to + ' (index ' + result.phaseIndex + ', entered_at ' + result.enteredAt + ')\n');
    process.stdout.write('pruned: ' + result.pruned + '\n');
    process.exit(0);
  }
  const message = result.status === 'refused'
    ? result.message
    : result.status === 'unavailable'
      ? 'no active blueprint phase sequence (' + result.reason + ')'
      : formatInvalidSelection(result);
  process.stderr.write('rewind-phase: refused: ' + message + '\n');
  process.exit(1);
}

if (import.meta.main) {
  main();
}
