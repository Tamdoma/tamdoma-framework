#!/usr/bin/env bun
/**
 * enter-blueprint.ts - checked blueprint selection. Runs the shared entry
 * function inside withProgression. Unfinished blueprint-mode records block
 * entry unless their handoffs name the leaving blueprint and its saved phase
 * is 'completed'. The function writes the leaving walk's receipt before
 * deleting the blueprint-mode records and their deferrals. In the same
 * callback it writes the admin-select-blueprint step 5 fields plus
 * blueprint_bindings with index 0 or the declared entry phase's index and a
 * fresh phase_entered_at and clears checkpoint_gate and the pending-checkpoint
 * lines.
 *
 *   enter-blueprint.ts <blueprint> [--bind <key>=<value> ...] [--at <phase>]
 *
 * Exit 0 after the tuple write; exit 1 with the refused reason (open records,
 * BLUEPRINT_BINDING_INVALID, ENTRY_PHASE_NOT_DECLARED); exit 2 on usage.
 */

import { withProgression, enterBlueprintChecked } from '../../hooks/infrastructure/hook-state';
import type { BlueprintEntryInput, BlueprintEntryResult } from '../../hooks/infrastructure/hook-state';
import { withLeaseLock } from '../../hooks/infrastructure/session-lease';

const USAGE =
  'usage: enter-blueprint.ts <blueprint> [--bind <key>=<value> ...] [--at <phase>]';

function parseArgs(argv: string[]): BlueprintEntryInput {
  let blueprint: string | null = null;
  let atPhase: string | null = null;
  const bindings: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--bind') {
      const pair = argv[++i];
      if (pair === undefined || !pair.includes('=')) {
        throw new Error(USAGE + '\n--bind takes <key>=<value>');
      }
      const eq = pair.indexOf('=');
      const key = pair.slice(0, eq);
      if (key === '') {
        throw new Error(USAGE + '\n--bind key must be non-empty');
      }
      bindings[key] = pair.slice(eq + 1);
    } else if (arg === '--at') {
      const value = argv[++i];
      if (value === undefined) {
        throw new Error(USAGE + '\n--at takes <phase>');
      }
      atPhase = value;
    } else if (!arg.startsWith('-') && blueprint === null) {
      blueprint = arg;
    } else {
      throw new Error(USAGE);
    }
  }
  if (!blueprint) {
    throw new Error(USAGE);
  }
  return { blueprint, bindings, atPhase };
}

function main(): void {
  let input: BlueprintEntryInput;
  try {
    input = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
    process.exit(2);
  }

  let result: BlueprintEntryResult;
  try {
    result = withLeaseLock(null, () => withProgression<BlueprintEntryResult>((state, snapshot, content) =>
      enterBlueprintChecked(state, snapshot, content, input)));
  } catch (error) {
    process.stderr.write(`enter-blueprint: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }

  if (result.status === 'entered') {
    process.stdout.write(
      `enter-blueprint: entered ${result.blueprint} at ${result.phase} (index ${result.phaseIndex}, entered_at ${result.enteredAt})\n`
    );
    if (result.receiptPath !== null) {
      process.stdout.write(`receipt: ${result.receiptPath}\n`);
    }
    process.exit(0);
  }
  process.stderr.write(`enter-blueprint: refused: ${result.message}\n`);
  process.exit(1);
}

if (import.meta.main) {
  main();
}
