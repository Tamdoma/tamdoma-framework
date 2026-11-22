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

  // Prevents a forked agent from running scripts that write selection or
  // checkpoint state: select-mockup.ts sets the selected artifact, its hash
  // and the selection log on state.md and retires the other variants;
  // approve-checkpoint.ts resolves the open checkpoint gate. Accepts the main
  // session running the scripts, and a fork running any other Bash command.
  const command: string = hookData.toolInput.command as string;
  const selectionWriter = /(select-mockup|approve-checkpoint)\.ts/.exec(command);
  if (hookData.agentId && selectionWriter) {
    const message: string = '[tamdoma][BLOCK][selection-writer] ' + selectionWriter[1] + '.ts refuses forked callers (agent_id present). Use the Read or Grep tool to read the file.';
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
