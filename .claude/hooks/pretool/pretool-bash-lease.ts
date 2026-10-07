#!/usr/bin/env bun
/**
 * PRETOOL BASH LEASE HOOK
 *
 * PreToolUse hook for Bash tool.
 *
 * Refreshes the session lease and refuses forked selection-writer calls.
 */

import { readHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  if (hookData.sessionId !== null) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }

  if (hookData.agentId && /select-mockup\.ts/.test(hookData.toolInput.command as string)) {
    exitBlock('[tamdoma][BLOCK][selection-writer] select-mockup.ts refuses forked callers (agent_id present)');
  }

  exitAllow();
}

main();
