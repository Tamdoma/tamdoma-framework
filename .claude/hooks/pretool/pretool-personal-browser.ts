#!/usr/bin/env bun
/**
 * PERSONAL-BROWSER DENY HOOK (PreToolUse)
 *
 * Denies every mcp__claude-in-chrome__* call carrying agent_id (subagents and
 * forks), with one exception: a subagent whose agent_type is
 * arch-competition-reader passes silently. A fork running as general-purpose
 * is denied. The settings matcher selects the tool names; this handler only
 * checks the caller. Subagents use connectors/browser-automation (blepsis)
 * instead; main-session calls (no agent_id) pass silently.
 */

import { emit, exitAllow, readRequiredHookStdinJson, writeHookSpecificOutput } from '../infrastructure/hook-logger';
import { appendLedgerLine } from '../infrastructure/block-ledger';
import { captureHookStdin } from '../posttool/dispatch-costs';

const COMPETITION_READER_AGENT: string = 'arch-competition-reader';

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

  captureHookStdin('pretool-browser', data.raw);

  if (data.agentId !== null && data.agentType === COMPETITION_READER_AGENT) {
    exitAllow();
  }

  if (data.agentId !== null) {
    const reason: string = `personal-browser-forbidden: ${data.toolName} called by agent ${data.agentId} type ${data.agentType ?? 'none'}; use connectors/browser-automation (blepsis)`;
    emit('BLOCK', 'personal-browser-forbidden', reason, { tool: data.toolName, agent_id: data.agentId, agent_type: data.agentType });
    const write = appendLedgerLine(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), {
      source: 'hook', rule: 'personal-browser', code: 'personal-browser-forbidden',
      skill: null, session: data.sessionId, attempt: null, file: null,
      diagnostic: reason
    });
    if (!write.ok) console.error(`[tamdoma][ERROR][block-ledger-write-failed] path=${write.path ?? 'unresolved'} error=${write.error}`);
    writeHookSpecificOutput('PreToolUse', { permissionDecision: 'deny', permissionDecisionReason: reason });
    process.exit(0);
  }

  exitAllow();
}

main();
