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
import { buildForkEvidence } from '../infrastructure/effort-evidence';
import { completeDispatch } from './skill-completion';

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

const FORK_WAIT_MS = 5000;
const FORK_POLL_MS = 50;
const PROBE_PIN = { model: '', effort: '' };
const PROBE_META = {
  session_id: '',
  skill: '',
  worker: null,
  handoff_path: null,
  tool_use_id: null,
  agent_id: null,
  source: 'subagentstop' as const,
  supersedes: null
};

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// Poll the child transcript until it classifies as complete (last attributed
// assistant entry ends with stop_reason end_turn) or the wait expires. A
// mismatch cannot resolve by waiting, so it stops the poll early.
function waitForForkComplete(transcriptPath: string, agentId: string, sessionId: string): void {
  const deadline = Date.now() + FORK_WAIT_MS;
  for (;;) {
    const probe = buildForkEvidence(PROBE_PIN, {
      kind: 'fork',
      transcriptPath,
      agentId,
      sessionId,
      hookEffortLevel: null
    }, PROBE_META);
    if (probe.status !== 'unverified' || probe.reason === 'unattributed-entries') {
      return;
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) return;
    sleepSync(Math.min(FORK_POLL_MS, remaining));
  }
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
    exitAllow();
  }

  if (agentTranscriptPath !== null) {
    try {
      waitForForkComplete(agentTranscriptPath, agentId, sessionId);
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
  exitAllow();
}

main();
