#!/usr/bin/env bun
/**
 * PERSONAL-BROWSER DENY HOOK (PreToolUse)
 *
 * Denies every mcp__claude-in-chrome__* call carrying agent_id (subagents and
 * forks). The settings matcher selects the tool names; this handler only
 * checks the caller. Subagents use connectors/browser-automation (blepsis)
 * instead; main-session calls (no agent_id) pass silently.
 */

import { emit, exitAllow, readRequiredHookStdinJson, writeHookSpecificOutput } from '../infrastructure/hook-logger';

async function main(): Promise<void> {
  const res = await readRequiredHookStdinJson();
  if (!res.ok) {
    console.error(`invalid hook payload: ${res.error.message}`);
    process.exit(1);
  }

  const data = res.data;
  if (data.raw.hook_event_name !== 'PreToolUse') {
    console.error('pretool-personal-browser: expected PreToolUse event');
    process.exit(1);
  }

  if (data.agentId !== null) {
    const reason: string = `personal-browser-forbidden: ${data.toolName} called by agent ${data.agentId}; use connectors/browser-automation (blepsis)`;
    emit('BLOCK', 'personal-browser-forbidden', reason, { tool: data.toolName, agent_id: data.agentId });
    writeHookSpecificOutput('PreToolUse', { permissionDecision: 'deny', permissionDecisionReason: reason });
    process.exit(0);
  }

  exitAllow();
}

main();
