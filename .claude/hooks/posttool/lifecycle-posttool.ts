#!/usr/bin/env bun
/**
 * LIFECYCLE POSTTOOL HOOK (PostToolUse, matchers Agent | Bash | SubagentHandback)
 *
 * Observational infrastructure only. Feeds the agent-lifecycle ledger that
 * the terminal-stop rule reads:
 * - Agent:    async launch receipts record the child id on the launcher.
 * - Bash:     `tool_response.backgroundTaskId` records a background shell.
 *             Foreground responses carry no `backgroundTaskId`, so the hook
 *             returns before any state read on the many foreground calls.
 * - SubagentHandback: `tool_response.success: true` records the worker's
 *             report (`tool_input.message`); the host acknowledgement in the
 *             result's own `message` is not the report.
 *
 * Always exits 0: a receipt hook never blocks the pipeline.
 */

import { exitAllow, readHookStdinJson } from '../infrastructure/hook-logger';
import { captureHookStdin } from './dispatch-costs';
import { recordAgentLaunch, recordHandback, recordShellLaunch } from '../infrastructure/hook-state';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

function firstNonEmptyString(values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value !== '') {
      return value;
    }
  }
  return null;
}

function responseRecord(raw: Record<string, unknown>): Record<string, unknown> | null {
  const response = raw.tool_response;
  if (typeof response !== 'object' || response === null || Array.isArray(response)) {
    return null;
  }
  return response as Record<string, unknown>;
}

export function handleLifecyclePosttool(raw: Record<string, unknown>): void {
  const sessionId = firstNonEmptyString([raw.session_id, raw.sessionId]);
  const agentId = firstNonEmptyString([raw.agent_id, raw.agentId]);
  if (sessionId === null || agentId === null) return;
  const response = responseRecord(raw);
  if (response === null) return;
  const toolName = firstNonEmptyString([raw.tool_name, raw.toolName]);
  const toolUseId = firstNonEmptyString([raw.tool_use_id, raw.toolUseId]) ?? '';

  try {
    if (toolName === 'Agent') {
      // Async launches only: a foreground Agent's response arrives after the
      // child finished (status: completed) and tracks no background work.
      if (response.isAsync === true) {
        const child = firstNonEmptyString([response.agentId, response.agent_id]);
        if (child !== null) recordAgentLaunch(sessionId, agentId, child);
      }
    } else if (toolName === 'Bash') {
      const task = firstNonEmptyString([response.backgroundTaskId, response.background_task_id]);
      if (task !== null) recordShellLaunch(sessionId, agentId, task);
    } else if (toolName === 'SubagentHandback') {
      if (response.success === true) {
        const input = raw.tool_input;
        const message = typeof input === 'object' && input !== null && !Array.isArray(input)
          ? firstNonEmptyString([(input as Record<string, unknown>).message])
          : null;
        recordHandback(sessionId, agentId, toolUseId, message ?? '');
      }
    }
  } catch (error) {
    console.log(`[lifecycle-posttool] Ledger warning: ${(error as Error).message}`);
  }
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  const raw = hookData.raw;
  captureHookStdin('lifecycle', raw);
  if (hookData.sessionId) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }
  handleLifecyclePosttool(raw);
  exitAllow();
}

if (import.meta.main) {
  main();
}
