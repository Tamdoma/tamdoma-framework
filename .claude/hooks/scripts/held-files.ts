#!/usr/bin/env bun
/**
 * HELD FILES - live open-hold list
 *
 * Usage: bun .claude/hooks/scripts/held-files.ts
 *
 * Prints readLiveHeldFiles().lines, one held entry per line; the read prunes
 * committed/resolved entries and marks missing ones once. The automatic
 * print points emit renderHeldPrint's grouped form instead — this reader
 * stays the full list it names. Empty prints nothing. Always exits 0.
 */

import { readLiveHeldFiles } from '../infrastructure/step-commit';

function main(): void {
  for (const line of readLiveHeldFiles().lines) {
    console.log(line);
  }
}

main();
process.exit(0);
