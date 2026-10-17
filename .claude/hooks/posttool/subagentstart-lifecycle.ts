#!/usr/bin/env bun
/**
 * SUBAGENTSTART LIFECYCLE HOOK
 *
 * Observational infrastructure only. Appends a start event to the agent's
 * lifecycle ledger entry; a start after a stop means that stop was not the
 * agent's terminal stop.
 *
 * Always exits 0: a start hook never blocks the worker launch.
 */

import { exitAllow, readHookStdinJson } from '../infrastructure/hook-logger';
import { captureHookStdin } from './dispatch-costs';
import { recordAgentStart } from '../infrastructure/hook-state';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

export function handleSubagentStart(raw: Record<string, unknown>): void {
  const sessionId = [raw.session_id, raw.sessionId].find(
    (value): value is string => typeof value === 'string' && value !== ''
  ) ?? null;
  const agentId = [raw.agent_id, raw.agentId].find(
    (value): value is string => typeof value === 'string' && value !== ''
  ) ?? null;
  if (sessionId === null || agentId === null) return;
  try {
    recordAgentStart(sessionId, agentId);
  } catch (error) {
    console.log(`[subagentstart-lifecycle] Ledger warning: ${(error as Error).message}`);
  }
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  const raw = hookData.raw;
  captureHookStdin('subagentstart', raw);
  if (hookData.sessionId) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }
  handleSubagentStart(raw);
  exitAllow();
}

if (import.meta.main) {
  main();
}
