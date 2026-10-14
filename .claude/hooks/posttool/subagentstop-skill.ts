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
import { waitForForkComplete } from '../infrastructure/effort-evidence';
import { completeDispatch } from './skill-completion';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

function firstNonEmptyString(values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value !== '') {
      return value;
    }
  }
  return null;
}

function effortLevelOf(raw: Record<string, unknown>): string | null {
  const effort = raw.effort;
  if (typeof effort !== 'object' || effort === null || Array.isArray(effort)) {
    return null;
  }
  const level = (effort as Record<string, unknown>).level;
  return typeof level === 'string' && level !== '' ? level : null;
}



export async function handleSubagentStop(raw: Record<string, unknown>, forkWaitMs?: number): Promise<'held' | 'completed' | 'noop'> {
  const sessionId = firstNonEmptyString([raw.session_id, raw.sessionId]);
  if (sessionId !== null) {
    try { refreshLease(sessionId, leaseNow()); } catch {}
  }
  const agentId = firstNonEmptyString([raw.agent_id, raw.agentId]);
  if (!sessionId || !agentId) return 'noop';

  const terminalEvidence = firstNonEmptyString([raw.last_assistant_message, raw.lastAssistantMessage]) ?? undefined;
  const agentTranscriptPath = firstNonEmptyString([raw.agent_transcript_path, raw.agentTranscriptPath]);
  const effortLevel = effortLevelOf(raw);
  const dispatch = resolveDispatchByAgent(sessionId, agentId);
  if (!dispatch) {
    try {
      holdPendingStop(sessionId, agentId, terminalEvidence, {
        agent_transcript_path: agentTranscriptPath ?? undefined,
        effort_level: effortLevel ?? undefined
      });
    } catch (error) {
      console.log(`[subagentstop-skill] Hold warning: ${(error as Error).message}`);
    }
    return 'held';
  }

  if (agentTranscriptPath !== null) {
    try {
      waitForForkComplete(agentTranscriptPath, agentId, sessionId, forkWaitMs);
    } catch (error) {
      console.log(`[subagentstop-skill] Evidence wait warning: ${(error as Error).message}`);
    }
  }

  const parsed = dispatch.handoff_path ? parseHandoffFile(dispatch.handoff_path) : null;
  try {
    completeDispatch(dispatch, {
      skillName: dispatch.skill,
      argsPath: dispatch.handoff_path,
      handoff: parsed ? parsed.handoff : null,
      terminalEvidence,
      effortEvidence: {
        kind: 'fork',
        transcriptPath: agentTranscriptPath,
        agentId,
        sessionId,
        hookEffortLevel: effortLevel
      }
    });
  } catch (error) {
    console.log(`[subagentstop-skill] Completion warning: ${(error as Error).message}`);
  }
  return 'completed';
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  const raw = hookData.raw;
  captureHookStdin('subagentstop', raw);
  await handleSubagentStop(raw);
  exitAllow();
}

if (import.meta.main) {
  main();
}
