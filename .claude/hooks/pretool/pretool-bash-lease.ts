#!/usr/bin/env bun
/**
 * PRETOOL BASH LEASE HOOK
 *
 * PreToolUse hook for Bash tool.
 *
 * No Bash enforcement. Refreshes the session lease and allows.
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

main();
