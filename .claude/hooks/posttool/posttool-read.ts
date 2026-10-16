#!/usr/bin/env bun
/**
 * POST-READ HOOK (PostToolUse)
 *
 * Refreshes the session lease on every Read, then allows.
 */

import { readHookStdinJson, exitAllow } from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  if (hookData.sessionId !== null) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }

  exitAllow();
}

if (require.main === module) {
  main();
}
