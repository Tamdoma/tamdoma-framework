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

  // Prevents a forked agent from recording a mockup selection, which sets the
  // selected artifact, its hash and the selection log on state.md and retires
  // the other variants. Accepts the main session running the script, and a
  // fork running any other Bash command.
  const command: string = hookData.toolInput.command as string;
  if (hookData.agentId && /select-mockup\.ts/.test(command)) {
    const message: string = '[tamdoma][BLOCK][selection-writer] select-mockup.ts refuses forked callers (agent_id present). Use the Read or Grep tool to read the file.';
    exitBlock({
      rule: 'bash-lease',
      code: 'selection-writer',
      skill: null,
      session: hookData.sessionId,
      attempt: typeof hookData.raw.tool_use_id === 'string' ? hookData.raw.tool_use_id : null,
      file: null,
      diagnostic: message + ' command=' + command
    }, message);
  }

  exitAllow();
}

main();
