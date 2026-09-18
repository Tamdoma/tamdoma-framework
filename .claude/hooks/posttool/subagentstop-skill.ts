#!/usr/bin/env bun
/**
 * SUBAGENTSTOP SKILL HOOK
 *
 * Observational infrastructure only. Completes the Skill dispatch bound to the
 * stopping worker through the shared completeDispatch path. A stop that
 * arrives before its forked receipt is held until the receipt binds the
 * agent; a stop for an unknown agent is held until it expires.
 *
 * Always exits 0: a stop hook never blocks the worker shutdown.
 */

import { exitAllow, readHookStdinJson } from '../infrastructure/hook-logger';
import { captureHookStdin } from './dispatch-costs';
import { parseHandoffFile } from '../infrastructure/handoff';
import { holdPendingStop, resolveDispatchByAgent } from '../infrastructure/hook-state';
import { completeDispatch } from './skill-completion';

function firstNonEmptyString(values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value !== '') {
      return value;
    }
  }
  return null;
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  const raw = hookData.raw;
  captureHookStdin('subagentstop', raw);
  const sessionId = firstNonEmptyString([raw.session_id, raw.sessionId]);
  const agentId = firstNonEmptyString([raw.agent_id, raw.agentId]);
  if (!sessionId || !agentId) exitAllow();

  const terminalEvidence = firstNonEmptyString([raw.last_assistant_message, raw.lastAssistantMessage]) ?? undefined;
  const dispatch = resolveDispatchByAgent(sessionId, agentId);
  if (!dispatch) {
    try {
      holdPendingStop(sessionId, agentId, terminalEvidence);
    } catch (error) {
      console.log(`[subagentstop-skill] Hold warning: ${(error as Error).message}`);
    }
    exitAllow();
  }

  const parsed = dispatch.handoff_path ? parseHandoffFile(dispatch.handoff_path) : null;
  try {
    completeDispatch(dispatch, {
      skillName: dispatch.skill,
      argsPath: dispatch.handoff_path,
      handoff: parsed ? parsed.handoff : null,
      terminalEvidence
    });
  } catch (error) {
    console.log(`[subagentstop-skill] Completion warning: ${(error as Error).message}`);
  }
  exitAllow();
}

main();
