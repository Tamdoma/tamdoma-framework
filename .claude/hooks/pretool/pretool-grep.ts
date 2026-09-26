#!/usr/bin/env bun
/**
 * PRETOOL GREP HOOK
 *
 * PreToolUse hook for Grep tool.
 *
 * Reserved for future grep-specific enforcement. Currently fail-open.
 */

import { readHookStdinJson, exitAllow } from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  if (hookData.sessionId !== null) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }

  try {
    const { toolName } = hookData;

    // Only handle Grep tool
    if (toolName !== 'Grep') {
      exitAllow();
    }

    exitAllow();
  } catch {
    // On any error, fail silently and allow the operation
    exitAllow();
  }
}

main();
