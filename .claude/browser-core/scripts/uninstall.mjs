#!/usr/bin/env node
/**
 * browser-core uninstaller.
 *
 * Removes ~/.claude/skills/browser-core/ and ~/.codex/skills/browser-core/.
 * Leaves ~/.tamdoma/browser-core/ runtime state alone. To remove runtime
 * state as well, delete that directory manually.
 */

import { rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const TARGETS = [
  join(homedir(), '.claude', 'skills', 'browser-core'),
  join(homedir(), '.codex', 'skills', 'browser-core'),
];

async function main() {
  let removed = 0;
  for (const target of TARGETS) {
    if (existsSync(target)) {
      await rm(target, { recursive: true, force: true });
      console.log(`[browser-core uninstall] removed: ${target}`);
      removed++;
    } else {
      console.log(`[browser-core uninstall] not present: ${target}`);
    }
  }
  if (removed === 0) console.log('[browser-core uninstall] nothing to remove');
  else console.log(`[browser-core uninstall] removed ${removed} location(s)`);
}

main().catch((err) => {
  const msg = err instanceof Error ? err.stack || err.message : String(err);
  console.error(`[browser-core uninstall] failed: ${msg}`);
  process.exit(1);
});
