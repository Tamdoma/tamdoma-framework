#!/usr/bin/env bun
/**
 * SUBAGENTSTOP SKILL HOOK
 *
 * Observational infrastructure only. Completes the Skill dispatch bound to
 * the stopping worker through the shared completeDispatch path, but only at
 * the worker's terminal stop: a correlated stop judged against the
 * agent-lifecycle ledger must carry the worker's successful handback in auto
 * mode, none of its own background shells listed running, and a terminal
 * latest stop on every background Agent child it launched. Any earlier stop
 * is a suspension that leaves the record, window and slot open and stores
 * its conditions on the record. A stop that arrives before its forked
 * receipt is held until the receipt binds the agent; a stop for an unknown
 * agent is held until it expires.
 *
 * Always exits 0: a stop hook never blocks the worker shutdown.
 */

import { exitAllow, readHookStdinJson } from '../infrastructure/hook-logger';
import { captureHookStdin } from './dispatch-costs';
import { parseHandoffFile } from '../infrastructure/handoff';
import { holdPendingStop, queueSuspensionNotice, readHookState, recordAgentStop, recordSuspendedStop, replayCommand, resolveDispatchByAgent } from '../infrastructure/hook-state';
import { rejudgeSuspendedWorkerStop } from '../infrastructure/absent-child-proof';
import type { StopCondition, SuspendedStop } from '../infrastructure/hook-state';
import { waitForForkComplete, resolveHandbackOffer } from '../infrastructure/effort-evidence';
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

function backgroundTasksOf(raw: Record<string, unknown>): SuspendedStop['background_tasks'] {
  const tasks = raw.background_tasks;
  if (!Array.isArray(tasks)) return undefined;
  return tasks.filter(
    (task): task is { id?: string; type?: string; status?: string } =>
      task !== null && typeof task === 'object' && !Array.isArray(task)
  ).map((task) => ({
    id: typeof task.id === 'string' ? task.id : undefined,
    type: typeof task.type === 'string' ? task.type : undefined,
    status: typeof task.status === 'string' ? task.status : undefined
  }));
}

export type StopOutcome = 'held' | 'completed' | 'noop' | 'suspended' | 'terminal';

export async function handleSubagentStop(raw: Record<string, unknown>, forkWaitMs?: number): Promise<StopOutcome> {
  const sessionId = firstNonEmptyString([raw.session_id, raw.sessionId]);
  if (sessionId !== null) {
    try { refreshLease(sessionId, leaseNow()); } catch {}
  }
  const agentId = firstNonEmptyString([raw.agent_id, raw.agentId]);
  if (!sessionId || !agentId) return 'noop';

  const lastAssistantMessage = firstNonEmptyString([raw.last_assistant_message, raw.lastAssistantMessage]);
  const agentTranscriptPath = firstNonEmptyString([raw.agent_transcript_path, raw.agentTranscriptPath]);
  const effortLevel = effortLevelOf(raw);
  const permissionMode = firstNonEmptyString([raw.permission_mode, raw.permissionMode]);
  const backgroundTasks = backgroundTasksOf(raw);

  // The handback obligation is transcript evidence, judged once per stop.
  // A present-but-unknown first read gets the fork wait and one re-resolve:
  // the transcript may still be mid-flush. An absent path is unknown with
  // no re-read. The frozen resolution rides the judged ledger stop; a
  // stopped worker's transcript only grows, so the drain and replay never
  // re-read it.
  let offer = resolveHandbackOffer(agentTranscriptPath, agentId, sessionId);
  if (offer.state === 'unknown' && agentTranscriptPath !== null) {
    try {
      waitForForkComplete(agentTranscriptPath, agentId, sessionId, lastAssistantMessage, forkWaitMs);
    } catch (error) {
      console.log(`[subagentstop-skill] Evidence wait warning: ${(error as Error).message}`);
    }
    offer = resolveHandbackOffer(agentTranscriptPath, agentId, sessionId);
  }

  // The rule is judged on the ledger first so a child's terminal stop lands
  // on its own entry whether or not it binds a dispatch.
  const recorded = recordAgentStop(sessionId, agentId, {
    offer,
    last_assistant_message: lastAssistantMessage ?? undefined,
    background_tasks: backgroundTasks
  });

  const dispatch = resolveDispatchByAgent(sessionId, agentId);
  if (!dispatch) {
    try {
      holdPendingStop(sessionId, agentId, lastAssistantMessage ?? undefined, {
        agent_transcript_path: agentTranscriptPath ?? undefined,
        effort_level: effortLevel ?? undefined,
        rule_outcome: recorded.outcome,
        stop_event_index: recorded.stop_event_index,
        conditions: recorded.conditions,
        permission_mode: permissionMode ?? undefined,
        background_tasks: backgroundTasks
      });
    } catch (error) {
      console.log(`[subagentstop-skill] Hold warning: ${(error as Error).message}`);
    }
    return 'held';
  }

  // Suspension judged on the ledger alone is re-judged at the recorded
  // instant only when every failed condition names an absent child and no
  // condition names a child the stop's own task snapshot lists live; any
  // other obligation suspends without transcript reads. A proven-terminal
  // re-judge falls into the shared completion path carrying the child
  // proofs; a still-suspended one records the proof's refusal details and
  // queues one deduped notice (unresolved Agent launches stay silent).
  const rejudge = recorded.outcome === 'suspended'
    && recorded.conditions.length > 0
    && recorded.conditions.every((condition) => condition.kind === 'child-not-terminal')
    && !recorded.conditions.some((condition) =>
      (backgroundTasks ?? []).some((task) => task.id !== undefined && task.id === condition.id))
    ? rejudgeSuspendedWorkerStop(readHookState(true), sessionId, agentId, {
      offer,
      background_tasks: backgroundTasks,
      at: recorded.at
    }, agentTranscriptPath)
    : null;

  const effective = rejudge ?? recorded;
  const recovered = rejudge !== null && rejudge.outcome === 'terminal' ? rejudge.recovered_children ?? [] : [];

  if (effective.outcome === 'suspended') {
    try {
      recordSuspendedStop(dispatch.window_key, {
        at: recorded.at,
        agent_transcript_path: agentTranscriptPath ?? undefined,
        last_assistant_message: lastAssistantMessage ?? undefined,
        background_tasks: backgroundTasks,
        permission_mode: permissionMode ?? undefined,
        effort_level: effortLevel ?? undefined,
        conditions: effective.conditions
      });
    } catch (error) {
      console.log(`[subagentstop-skill] Suspension warning: ${(error as Error).message}`);
    }
    if (rejudge !== null
      && effective.conditions.every((condition) => condition.kind === 'child-not-terminal')
      && !effective.conditions.some((condition) => condition.detail.includes('Agent child'))) {
      try {
        const line = `Skill ${dispatch.skill} suspended on background children: `
          + effective.conditions.map((condition) => `child ${condition.id ?? 'unknown'}: ${condition.detail}`).join('; ')
          + `. Replay: ${replayCommand(dispatch)}`;
        queueSuspensionNotice(dispatch.window_key, line,
          JSON.stringify(effective.conditions.map((condition) => [condition.kind, condition.id ?? '', condition.detail])));
      } catch (error) {
        console.log(`[subagentstop-skill] Notice warning: ${(error as Error).message}`);
      }
    }
    return 'suspended';
  }

  if (agentTranscriptPath !== null) {
    try {
      waitForForkComplete(agentTranscriptPath, agentId, sessionId, lastAssistantMessage, forkWaitMs);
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
      // The handback report is the evidence HALT and status:failed read; the
      // stop after a handback carries an empty last message (H5).
      terminalEvidence: recorded.handback ?? lastAssistantMessage ?? undefined,
      effortEvidence: {
        kind: 'fork',
        transcriptPath: agentTranscriptPath,
        agentId,
        sessionId,
        hookEffortLevel: effortLevel,
        lastAssistantMessage
      },
      ...(recovered.length > 0 ? { recovered_children: recovered } : {})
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
