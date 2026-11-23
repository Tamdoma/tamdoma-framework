/**
 * ABSENT CHILD PROOF
 *
 * Shared infrastructure for child-terminal proofs the lifecycle ledger
 * cannot carry: a launched child with no provable terminal stop is judged
 * from its own transcript by proveAbsentChildTerminal, and
 * rejudgeSuspendedWorkerStop re-judges one stored suspended stop under the
 * terminal rule with that judge bound. Completion replay and the live stop
 * paths share this module; the ledger's own writers stay transcript-free
 * and only the hook-layer consumers read child transcripts.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import {
  inspectWorkerTranscript,
  isHandbackResult,
  resolveHandbackOffer
} from './effort-evidence';
import type { TranscriptEntry } from './effort-evidence';
import {
  deriveSiblingAgentTranscriptPath,
  evaluateAgentStopBefore
} from './hook-state-tracking';
import type { AbsentChildJudgment, AgentStopInput, AgentStopVerdict, JudgedStop } from './hook-state-tracking';
import type { AgentLifecycleEvent, HookStateData } from './hook-state-core';

// Terminal proof for one launched child the ledger cannot prove terminal —
// no entry (pruned under the pre-#361 TTL) or a retained entry without a
// terminal stop: the child's own transcript at the derived path is the
// surviving first-hand record. It proves the child terminal when every
// line parses, its offer resolution is not unknown, no launch is
// unresolved — except that a harness-ended child's open background Bash
// launch counts resolved when the worker stop's recorded task snapshot
// lists no task with the launch's recorded host task id — and the last
// attributed entry is an accepted terminal entry —
// the correlated successful SubagentHandback result, an end_turn
// assistant reply with non-empty text and no tool_use, or a harness-ended
// reply (any other non-null stop_reason, no tool_use) that owes no
// handback — stamped strictly before the worker stop it was judged
// against and not followed by a recorded child start (childEvents, the
// retained entry's events before that stop; an ended or earlier-execution
// ending never counts). An offered child also owes a successful handback:
// the terminal handback result itself, or one anywhere before a
// final-reply terminal, mirroring the ledger receipt
// evaluateAgentStopBefore reads. Untimed metadata records
// (api-request-blob and kin) never refuse; only the terminal entry's
// timestamp is read. Any failure returns the detail the child-not-terminal
// condition carries, naming the child.
export function proveAbsentChildTerminal(childAgentId: string, sessionId: string, workerTranscriptPath: string | null, workerStopAt: number, childEvents: AgentLifecycleEvent[], workerStopTasks: Array<{ id?: string; type?: string; status?: string }> | undefined): AbsentChildJudgment {
  const childPath = deriveSiblingAgentTranscriptPath(workerTranscriptPath, childAgentId);
  if (childPath === null) {
    return { reason: `child ${childAgentId} transcript path cannot be derived (no worker transcript on record)` };
  }
  let content: string;
  try {
    content = fs.readFileSync(childPath, 'utf8');
  } catch {
    return { reason: `child ${childAgentId} transcript missing or unreadable: ${childPath}` };
  }
  const entries: TranscriptEntry[] = [];
  for (const line of content.split('\n')) {
    if (line.trim() === '') continue;
    try {
      const parsed: unknown = JSON.parse(line);
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { reason: `child ${childAgentId} transcript has an unparseable line` };
      }
      entries.push(parsed as TranscriptEntry);
    } catch {
      return { reason: `child ${childAgentId} transcript has an unparseable line` };
    }
  }
  const offer = resolveHandbackOffer(childPath, childAgentId, sessionId);
  if (offer.state === 'unknown') {
    return { reason: `child ${childAgentId} offer evidence unknown (${offer.detail ?? 'unreadable offer evidence'})` };
  }
  const inspection = inspectWorkerTranscript(childPath, childAgentId, sessionId);
  const terminal = inspection.terminal;
  // A harness-ended child's background Bash launch counts terminal only
  // when the recorded worker-stop task snapshot is present and lists no
  // task with the launch's recorded host task id — the host's own
  // registry proves the shell outlived its child (#567). An absent
  // snapshot, a listed id under any status or type, an unrecorded id and
  // Agent launches all keep refusing; every other terminal shape keeps
  // the unfiltered refusal.
  let openLaunches = inspection.openLaunches;
  if (terminal?.shape === 'ended' && openLaunches.length > 0) {
    if (workerStopTasks === undefined) {
      return { reason: `child ${childAgentId} transcript has open launches: ${openLaunches.map((launch) => launch.label).join(', ')}; worker stop recorded no background_tasks snapshot` };
    }
    openLaunches = openLaunches.filter(
      (launch) => launch.kind !== 'bash'
        || launch.taskId === null
        || workerStopTasks.some((task) => task.id === launch.taskId));
  }
  if (openLaunches.length > 0) {
    return { reason: `child ${childAgentId} transcript has open launches: ${openLaunches.map((launch) => launch.label).join(', ')}` };
  }
  if (terminal === null) {
    return { reason: `child ${childAgentId} transcript does not end on a successful handback, an end_turn reply or a harness-ended reply` };
  }
  if (offer.state === 'offered' && terminal.shape === 'final-reply'
    && !entries.some((entry, index) => index < terminal.index && isHandbackResult(entry, entries, index))) {
    return { reason: `child ${childAgentId} was offered and has no successful handback` };
  }
  const stamp = terminal.timestamp;
  const terminalAt = typeof stamp === 'string' ? Date.parse(stamp) : Number.NaN;
  if (!Number.isFinite(terminalAt)) {
    return { reason: `child ${childAgentId} terminal entry has no parseable timestamp` };
  }
  if (terminalAt >= workerStopAt) {
    return { reason: `child ${childAgentId} terminal stamped at or after the worker stop` };
  }
  // A recorded start after the offered ending means the child resumed: the
  // ending belongs to an earlier execution and proves nothing.
  if (childEvents.some((event) => event.kind === 'start' && event.at > terminalAt)) {
    return { reason: `child ${childAgentId} transcript ending predates a recorded start before the worker stop` };
  }
  return {
    proof: {
      agent_id: childAgentId,
      transcript_path: childPath,
      transcript_sha256: crypto.createHash('sha256').update(content).digest('hex'),
      handback_timestamp: stamp as string,
      terminal: terminal.shape === 'ended' ? 'failed-terminal' : terminal.shape
    }
  };
}

// Re-judges one stored suspended worker stop under the terminal rule with
// the transcript judge bound for children the ledger cannot prove
// terminal: the stop's frozen offer and task snapshot are replayed at its
// ledger position and frozen child cut so later child events never lift an
// earlier verdict.
export function rejudgeSuspendedWorkerStop(
  state: HookStateData,
  sessionId: string,
  agentId: string,
  stop: { offer?: AgentStopInput['offer']; background_tasks?: AgentStopInput['background_tasks'] } & JudgedStop,
  workerTranscriptPath: string | null
): AgentStopVerdict {
  return evaluateAgentStopBefore(state, sessionId, agentId, {
    offer: stop.offer,
    background_tasks: stop.background_tasks
  }, stop, (childId, childEvents) =>
    proveAbsentChildTerminal(childId, sessionId, workerTranscriptPath, stop.at, childEvents, stop.background_tasks));
}
