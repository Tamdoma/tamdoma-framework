#!/usr/bin/env bun
/**
 * RECHECK COMPLETION - replay one exact dispatch attempt
 *
 * Usage: bun .claude/hooks/scripts/recheck-completion.ts --step <name>
 *           [--session <session_id> --window <window_key> --opened_at <ms>]
 *
 * Replays the selected skill_dispatches record through the shared completer
 * (completeDispatch): an existing claim stands, progression runs unscoped
 * under this process's lease lock, and a worker is never re-run. The selector
 * names one exact attempt (session, window key, admission time); a saved
 * selector never acts on a later attempt that replaced the named one.
 * `--step` alone acts on the single candidate; with several, it
 * prints each candidate's selector and acts on none.
 *
 * Registry-inline records pass eligibility, claim inside the lease lock
 * when unclaimed, and complete from their log without worker evidence.
 * A blocked inline record re-judges through this same route, including a
 * killed run; a passed record refuses. Fork-context skills retain these
 * replay kinds: a deferred progression re-verifies effort from the worker
 * transcript and drains through the completer; every other unclaimed
 * fork-context record replays through the one fork route — a never-bound
 * record (PostToolUse:Skill receipt lost) recovers its worker id from the
 * caller transcript's forked receipt, and any unclaimed record re-judges
 * the worker's latest ledger stop, binds and claims the exact attempt in
 * one checked write, then completes. A stop stored terminal with
 * no later SubagentStart is trusted outright (its outcome already judged
 * that stop's own live tasks and children at record time, so the frozen
 * suspended snapshot is superseded, and ledger position decides, never a
 * timestamp cut); a stop still stored suspended re-judges its retained
 * snapshot — the record's suspended_stop, else the still-held
 * pending_skill_stops entry, and a launched-shell entry with neither is
 * refused, never judged on an empty list — against the lifecycle ledger
 * (only child
 * terminal stops recorded before that stop count, a launched child the
 * ledger cannot prove terminal — retained or pruned — proves terminal from
 * its own transcript: ending on the correlated successful handback result,
 * an end_turn reply with a successful handback anywhere when it was
 * offered, or a harness-ended reply that owes no handback, each stamped
 * before that stop and not followed by a recorded child start; an
 * ended child's open background Bash launch counts resolved when the
 * stop's recorded task snapshot lists no task with the launch's
 * recorded host task id; a worker
 * SubagentStart after it keeps it suspended); a killed run
 * re-completes from its landed log with rebuilt fork evidence; every other
 * claimed record replays as before. Terminal evidence is the ledger for
 * post-ledger records and, for pre-ledger records, a transcript with no
 * async Agent or background Bash launch that ends on its own successful
 * handback or, when the worker was never offered one, on its own end_turn
 * final reply. The deferred, fork-completion and suspended routes share
 * the one stop re-judge; live SubagentStop evaluation never reads child
 * transcripts.
 *
 * Report shapes (stdout): `completed` exit 0; `verified; phase still waits
 * on: <names>` exit 1 (the attempt verified, close blockers remain);
 * `unresolved: <reason>` exit 1 (verification or terminality failed);
 * `refused: <reason>` exit 1 (selector or eligibility); usage exit 2.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { specPath } from '../infrastructure/paths';
import { parseHandoffFile } from '../infrastructure/handoff';
import {
  buildForkEvidence,
  inspectWorkerTranscript,
  isHandbackResult,
  resolveHandbackOffer
} from '../infrastructure/effort-evidence';
import type { EffortEvidenceRecord, WorkerTerminal } from '../infrastructure/effort-evidence';
import { readHookState } from '../infrastructure/hook-state';
import type { AgentLifecycleEntry, AgentLifecycleEvent, HookStateData, PendingSkillStop, SkillDispatch } from '../infrastructure/hook-state';
import {
  bindAndClaimDispatchAttempt,
  claimDispatch,
  clearEffortFailure,
  deriveAgentTranscriptPath,
  deriveSiblingAgentTranscriptPath,
  evaluateAgentStopBefore,
  lifecycleEventPosition,
  readLedgerEntry,
  noStartAfterStop,
  parseTranscriptLine,
  pendingSkillStopKey,
  recordTranscriptPath,
  recoverForkedReceipt,
  replayCommand,
  resolveDispatchIdentity,
  takeDeferredProgression
} from '../infrastructure/hook-state';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { isInlineSkill } from '../infrastructure/skill-registry';
import type { AbsentChildJudgment } from '../infrastructure/hook-state-tracking';
import type { RecoveredChildProof } from '../infrastructure/hook-state-core';
import type { TranscriptEntry } from '../infrastructure/effort-evidence';
import { writeFailure } from './effort-evidence-reconcile';
import { readEffectivePhaseSnapshot } from '../infrastructure/phase-actor';
import { attemptEvidenceClear, readResidueFreshness } from '../infrastructure/residue-triage';
import { withLeaseLock } from '../infrastructure/session-lease';
import { completeDispatch, completeDispatchResult, formatCompletionNotice } from '../posttool/skill-completion';
import type { CompletionResult } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

const RECHECK_CLAIM_LIVE_MS = 5 * 60 * 1000;

const USAGE = 'usage: recheck-completion.ts --step <name> [--session <session_id> --window <window_key> --opened_at <ms>]';

interface Selector {
  session: string;
  window: string;
  opened_at: number;
}

interface CliArgs {
  step: string;
  selector: Selector | null;
}

function parseArgs(argv: string[]): CliArgs | null {
  let step: string | null = null;
  let session: string | null = null;
  let window: string | null = null;
  let opened: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--step') {
      step = argv[++i] ?? null;
    } else if (arg === '--session') {
      session = argv[++i] ?? null;
    } else if (arg === '--window') {
      window = argv[++i] ?? null;
    } else if (arg === '--opened_at') {
      opened = argv[++i] ?? null;
    } else {
      return null;
    }
  }
  if (step === null || step === '') return null;
  const partial = session !== null || window !== null || opened !== null;
  if (!partial) return { step, selector: null };
  const openedAt = opened !== null ? Number(opened) : Number.NaN;
  if (session === null || window === null || !Number.isFinite(openedAt)) return null;
  return { step, selector: { session, window, opened_at: openedAt } };
}

// Workspace state.md phase; null when the snapshot is missing or unparsable.
function workspacePhase(): string | null {
  const result = readEffectivePhaseSnapshot();
  return result.kind === 'snapshot' ? result.snapshot.phase : null;
}

// The phase or skill name a record is addressed by: blueprint records match
// on handoff.phase, direct-mode records on the dispatched skill name.
function stepOf(dispatch: SkillDispatch, handoff: ParsedHandoff | null): string {
  return typeof handoff?.phase === 'string' && handoff.phase !== '' ? handoff.phase : dispatch.skill;
}

function dispatchIdOf(record: SkillDispatch): string {
  return record.session_id + ':' + (record.tool_use_id ?? record.window_key);
}

interface Match {
  dispatch: SkillDispatch;
  handoff: ParsedHandoff | null;
  phase: string | null;
}

function matchFor(record: SkillDispatch): Match {
  const handoff = record.handoff_path === '' ? null : parseHandoffFile(record.handoff_path)?.handoff ?? null;
  return { dispatch: record, handoff, phase: typeof handoff?.phase === 'string' && handoff.phase !== '' ? handoff.phase : null };
}

// Candidates naming the step: unfinished records first, so a --step scan
// never hands back a passed sibling ahead of an open one; with no
// unfinished record the passed ones stand so 'completion already passed'
// still reports.
function candidatesForStep(state: HookStateData, step: string): Match[] {
  const matches: Match[] = [];
  const passed: Match[] = [];
  for (const record of Object.values(state.skill_dispatches ?? {})) {
    const match = matchFor(record);
    const names = match.phase !== null ? match.phase === step : record.skill === step;
    if (!names) continue;
    (record.completion_outcome === 'passed' ? passed : matches).push(match);
  }
  matches.sort((a, b) => b.dispatch.opened_at - a.dispatch.opened_at);
  passed.sort((a, b) => b.dispatch.opened_at - a.dispatch.opened_at);
  return matches.length > 0 ? matches : passed;
}

// The one attempt a selector resolves to, re-checked inside the lease lock
// before any write. A replaced or archived attempt is refused, never
// silently retargeted.
function resolveSelector(state: HookStateData, step: string, selector: Selector):
  | { match: Match }
  | { refused: string } {
  const record = state.skill_dispatches?.[selector.window];
  if (record === undefined) {
    return state.attempt_records?.[`${selector.window}:${selector.opened_at}`] !== undefined
      ? { refused: `archived attempt ${selector.opened_at} lacks replay inputs (live record required)` }
      : { refused: `no attempt matches ${selector.session}/${selector.window}/${selector.opened_at}` };
  }
  if (record.session_id !== selector.session || record.opened_at !== selector.opened_at) {
    return { refused: `attempt ${selector.session}/${selector.opened_at} was replaced by ${record.session_id}/${record.opened_at}` };
  }
  const match = matchFor(record);
  const names = match.phase !== null ? match.phase === step : record.skill === step;
  if (!names) {
    return { refused: `attempt names step '${stepOf(record, match.handoff)}', not '${step}'` };
  }
  return { match };
}

type ReplayKind = 'deferred' | 'suspended' | 'killed' | 'completion';

interface Attempt {
  match: Match;
  kind: ReplayKind;
}

function replayKind(state: HookStateData, record: SkillDispatch): ReplayKind {
  if (state.deferred_progressions?.[dispatchIdOf(record)] !== undefined) return 'deferred';
  // A completed record keeps suspended_stop as its last suspension; only an
  // unclaimed (never completed) record replays the suspension itself.
  if (record.suspended_stop !== undefined && record.completed_at === undefined) return 'suspended';
  if (record.completed_at !== undefined && typeof record.failure_evidence === 'string' && record.failure_evidence.startsWith('killed run:')) return 'killed';
  return 'completion';
}

function latestEvidenceRecord(dispatchId: string): EffortEvidenceRecord | null {
  let content: string;
  try {
    content = fs.readFileSync(specPath('orchestrator', 'effort-evidence.jsonl'), 'utf8');
  } catch {
    return null;
  }
  let latest: EffortEvidenceRecord | null = null;
  for (const line of content.split('\n')) {
    if (line.trim() === '') continue;
    try {
      const record = JSON.parse(line) as EffortEvidenceRecord;
      if (record.dispatch_id === dispatchId) latest = record;
    } catch {
      continue;
    }
  }
  return latest;
}

// The worker's transcript and agent for an evidence rebuild: the retained
// suspended stop first, then the still-held pending stop a lost receipt
// left behind, then the latest evidence record, then the path derived
// from the caller transcript (sibling when the caller is itself a
// subagent). The record's own agent_id wins over the judged agent only
// when present (a never-bound record carries none).
function workerTranscript(state: HookStateData, record: SkillDispatch, agentId: string | undefined): { transcriptPath: string | null; agentId: string | null; held: PendingSkillStop | null } {
  const resolvedAgent = record.agent_id ?? agentId ?? null;
  const held = resolvedAgent !== null
    ? state.pending_skill_stops?.[pendingSkillStopKey(record.session_id, resolvedAgent)] ?? null
    : null;
  const stop = record.suspended_stop;
  if (stop?.agent_transcript_path !== undefined) {
    return { transcriptPath: stop.agent_transcript_path, agentId: resolvedAgent, held };
  }
  if (held?.agent_transcript_path !== undefined) {
    return { transcriptPath: held.agent_transcript_path, agentId: resolvedAgent, held };
  }
  const latest = latestEvidenceRecord(dispatchIdOf(record));
  if (latest?.transcript_path) {
    return { transcriptPath: latest.transcript_path, agentId: latest.agent_id ?? resolvedAgent, held };
  }
  if (resolvedAgent !== null) {
    const caller = recordTranscriptPath(record, {});
    if (caller !== null) {
      const derived = record.caller_agent_id !== undefined || path.basename(path.dirname(caller)) === 'subagents'
        ? deriveSiblingAgentTranscriptPath(caller, resolvedAgent)
        : deriveAgentTranscriptPath(caller, record.session_id, resolvedAgent);
      return { transcriptPath: derived, agentId: resolvedAgent, held };
    }
  }
  return { transcriptPath: null, agentId: resolvedAgent, held };
}

function ledgerEntry(state: HookStateData, record: SkillDispatch): AgentLifecycleEntry | null {
  return record.agent_id === undefined
    ? null
    : readLedgerEntry(state, record.session_id, record.agent_id) ?? null;
}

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
function proveAbsentChildTerminal(childAgentId: string, sessionId: string, workerTranscriptPath: string | null, workerStopAt: number, childEvents: AgentLifecycleEvent[], workerStopTasks: Array<{ id?: string; type?: string; status?: string }> | undefined): AbsentChildJudgment {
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

// The shared re-judge one replay route runs where the stored stop outcome
// was trusted before. The worker's latest stop is picked by ledger position
// (findLastIndex), never by timestamp: a later terminal stop supersedes an
// earlier suspended one even when their `at` values coincide. A stop stored
// terminal needs no re-evaluation — recordAgentStop computed that outcome
// from the stop's own live background_tasks and children, so the stored
// verdict already proves the shells ended and the frozen suspended snapshot
// is superseded (#514). A stop stored suspended is re-evaluated under
// evaluateAgentStopBefore with the transcript judge for pruned children.
// Returns the terminal evidence the route's completer reads plus
// the recovered-child proofs, or the refusal line (without the
// 'unresolved: ' prefix) naming what still stands.
function rejudgeLatestWorkerStop(state: HookStateData, dispatch: SkillDispatch, agentId: string | undefined):
  | { terminal: { evidence: string | undefined; lastMessage: string | null; recovered: RecoveredChildProof[]; stopIndex: number } }
  | { refused: string } {
  if (agentId === undefined) return { refused: 'no bound worker agent' };
  const entry = readLedgerEntry(state, dispatch.session_id, agentId);
  if (entry === undefined) return { refused: `no lifecycle evidence for agent ${agentId}` };
  const stopOffset = entry.events.findLastIndex((event) => event.kind === 'stop');
  if (stopOffset === -1) return { refused: `no recorded stop for agent ${agentId}` };
  const stopIndex = lifecycleEventPosition(entry, stopOffset);
  if (!noStartAfterStop(state, dispatch.session_id, agentId, stopIndex)) {
    return { refused: `worker ${agentId} still running` };
  }
  const latestStop = entry.events[stopOffset];
  if (latestStop.outcome === 'terminal') {
    return {
      terminal: {
        evidence: entry.handback?.message ?? latestStop.message ?? dispatch.suspended_stop?.last_assistant_message,
        lastMessage: latestStop.message ?? dispatch.suspended_stop?.last_assistant_message ?? null,
        recovered: [],
        stopIndex
      }
    };
  }
  const source = workerTranscript(state, dispatch, agentId);
  const parentTranscript = source.transcriptPath;
  // The task snapshot rides the record's suspended stop first, then the
  // still-held pending stop a lost receipt left behind. A suspended latest
  // stop with launched shells and neither snapshot is refused, never
  // judged on an empty list.
  const tasks = dispatch.suspended_stop?.background_tasks ?? source.held?.background_tasks;
  if (entry.launched_shells.length > 0 && tasks === undefined) {
    return { refused: `latest suspended stop for agent ${agentId} lacks its task snapshot; ${entry.launched_shells.length} launched shell(s) unjudged` };
  }
  // The stop was judged on the offer resolution frozen on its event. A
  // pre-leaf record without a snapshot re-resolves the same transcript the
  // stop was judged on (a stopped worker's transcript never shrinks).
  const offer = latestStop.offer ?? resolveHandbackOffer(parentTranscript, agentId, dispatch.session_id);
  const verdict = evaluateAgentStopBefore(state, dispatch.session_id, agentId, {
    offer,
    background_tasks: tasks
  }, latestStop.at, (childId, childEvents) =>
    proveAbsentChildTerminal(childId, dispatch.session_id, parentTranscript, latestStop.at, childEvents, tasks));
  if (verdict.outcome !== 'terminal') {
    return { refused: verdict.conditions.map(conditionReason).join('; ') };
  }
  return {
    terminal: {
      evidence: entry.handback?.message ?? latestStop.message ?? dispatch.suspended_stop?.last_assistant_message,
      lastMessage: latestStop.message ?? dispatch.suspended_stop?.last_assistant_message ?? null,
      recovered: verdict.recovered_children ?? [],
      stopIndex
    }
  };
}

// The reply text of the terminal entry a final-reply worker ended on,
// read once more at the index inspectWorkerTranscript records. The index
// counts parsed entries while this walk counts non-empty lines; the two
// coincide here because every transcript reaching this read has already
// passed resolveHandbackOffer, which refuses unknown on any unparseable
// line, so the entry can never be absent or misaligned.
function terminalReplyText(transcriptPath: string, index: number): string | null {
  let content: string;
  try {
    content = fs.readFileSync(transcriptPath, 'utf8');
  } catch {
    return null;
  }
  const line = content.split('\n').filter((text) => text.trim() !== '')[index];
  const entry = line === undefined ? null : parseTranscriptLine(line);
  if (entry === null) return null;
  const message = entry.message;
  const contentBlocks = message !== null && typeof message === 'object' && !Array.isArray(message)
    ? (message as { content?: unknown }).content
    : null;
  if (!Array.isArray(contentBlocks)) return null;
  const text = contentBlocks
    .filter((block): block is Record<string, unknown> => block !== null && typeof block === 'object')
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text as string)
    .join('');
  return text === '' ? null : text;
}

// Terminal evidence for a pre-ledger record: the worker transcript carries
// no open async Agent or background Bash launch and ends on an accepted
// terminal entry — its own successful handback, or its own end_turn final
// reply when the worker was never offered a handback (the contract a
// never-delivered fork leaves behind). An offered worker without a
// handback, unreadable or unattributed offer evidence, a harness-ended
// reply, a tool-call ending and open launches all refuse in that order.
// Returns the accepted terminal's shape, the evidence text the caller
// feeds the completer, and for a final reply the reply text
// lastAssistantMessage needs to prove the transcript closed on it (null
// on a handback).
function legacyTerminalEvidence(state: HookStateData, record: SkillDispatch, agentId: string | undefined):
  | { terminal: { shape: 'handback' | 'final-reply'; evidence: string; lastMessage: string | null }; transcriptPath: string; agentId: string | null }
  | { unresolved: string; terminalShape?: WorkerTerminal['shape'] | null } {
  // terminalShape is set on every refusal after the transcript inspection
  // ran (the refused terminal's shape, null when there is no terminal
  // entry); the deferred route maps those to its handback-only reason.
  const postInspection = (reason: string, terminal: WorkerTerminal | null) =>
    ({ unresolved: reason, terminalShape: terminal === null ? null : terminal.shape });
  const source = workerTranscript(state, record, agentId);
  if (source.transcriptPath === null || source.agentId === null) {
    return { unresolved: 'no worker transcript or agent on record' };
  }
  const inspection = inspectWorkerTranscript(source.transcriptPath, source.agentId, record.session_id);
  if (inspection.launches.length > 0) {
    return { unresolved: 'recorded launches still open: ' + inspection.launches.join(', ') };
  }
  if (inspection.handbackMessage !== null) {
    return { terminal: { shape: 'handback', evidence: inspection.handbackMessage, lastMessage: null }, transcriptPath: source.transcriptPath, agentId: source.agentId };
  }
  const offer = resolveHandbackOffer(source.transcriptPath, source.agentId, record.session_id);
  if (offer.state === 'unknown') {
    return postInspection('handback offer evidence unreadable (' + (offer.detail ?? 'unreadable offer evidence') + ')', inspection.terminal);
  }
  const terminal = inspection.terminal;
  if (terminal === null) {
    return postInspection('worker transcript does not end on a handback or final reply', null);
  }
  if (terminal.shape === 'ended') {
    return postInspection('worker transcript ended without a final reply or handback', terminal);
  }
  if (offer.state === 'offered') {
    return postInspection('worker was offered SubagentHandback and has not handed back', terminal);
  }
  const reply = terminalReplyText(source.transcriptPath, terminal.index);
  if (reply === null) {
    return postInspection('worker transcript final-reply entry carries no text', terminal);
  }
  return { terminal: { shape: 'final-reply', evidence: reply, lastMessage: reply }, transcriptPath: source.transcriptPath, agentId: source.agentId };
}

function conditionReason(condition: { kind: string; id?: string; detail: string }): string {
  return condition.kind === 'missing-handback'
    ? 'worker was offered SubagentHandback and has not handed back'
    : condition.kind === 'offer-unknown'
      ? `handback offer evidence unreadable (${condition.detail})`
      : condition.kind === 'shell-running'
        ? `background shell ${condition.id} still running`
        : condition.detail;
}

// A deferred record re-verifies effort from the worker transcript: on a
// verified rebuild its progression drains through the shared completer; a
// mismatch writes the failure and keeps the deferral; anything else leaves
// the deferral and reports unresolved.
function replayDeferred(state: HookStateData, attempt: Attempt, held: Parameters<typeof completeDispatch>[2]): string {
  const { dispatch } = attempt.match;
  const dispatchId = dispatchIdOf(dispatch);
  const ledger = ledgerEntry(state, dispatch);
  let terminalEvidence: string | undefined;
  let lastMessage: string | null = null;
  let recovered: RecoveredChildProof[] = [];
  if (ledger === null) {
    const terminal = legacyTerminalEvidence(state, dispatch, dispatch.agent_id);
    if ('unresolved' in terminal) {
      // The deferred route stays handback-only: every refusal after the
      // transcript inspection ran keeps its pre-leaf reason; the earlier
      // source and launch failures keep theirs.
      return terminal.terminalShape === undefined
        ? 'unresolved: ' + terminal.unresolved
        : 'unresolved: worker transcript does not end on its own successful handback';
    }
    // A final reply proves the worker ended but cannot re-deliver the
    // report its deferral holds.
    if (terminal.terminal.shape !== 'handback') {
      return 'unresolved: worker transcript does not end on its own successful handback';
    }
    terminalEvidence = terminal.terminal.evidence;
  } else {
    const rejudge = rejudgeLatestWorkerStop(state, dispatch, dispatch.agent_id);
    if ('refused' in rejudge) return 'unresolved: ' + rejudge.refused;
    terminalEvidence = rejudge.terminal.evidence;
    lastMessage = rejudge.terminal.lastMessage;
    recovered = rejudge.terminal.recovered;
  }
  const source = workerTranscript(state, dispatch, dispatch.agent_id);
  if (source.transcriptPath === null || dispatch.expected_pin === undefined) {
    return 'unresolved: no worker transcript to rebuild effort from';
  }
  const input = {
    kind: 'fork' as const,
    transcriptPath: source.transcriptPath,
    agentId: source.agentId,
    sessionId: dispatch.session_id,
    hookEffortLevel: dispatch.suspended_stop?.effort_level ?? null,
    lastAssistantMessage: lastMessage
  };
  const rebuilt = buildForkEvidence(dispatch.expected_pin, input, {
    session_id: dispatch.session_id,
    skill: dispatch.skill,
    worker: null,
    handoff_path: dispatch.handoff_path !== '' ? dispatch.handoff_path : null,
    tool_use_id: dispatch.tool_use_id ?? null,
    agent_id: source.agentId,
    source: 'cli-replay',
    supersedes: null
  });
  rebuilt.dispatch_id = dispatchId;

  if (rebuilt.status === 'unverified') {
    return `unresolved: effort still unverified (${rebuilt.reason ?? 'unknown'})`;
  }
  if (rebuilt.status === 'mismatch') {
    appendReplayEvidence(rebuilt);
    writeFailure(dispatchId, dispatch.skill, rebuilt.handoff_path, rebuilt);
    return `unresolved: effort mismatch (${rebuilt.reason ?? 'unknown'})`;
  }
  clearEffortFailure(dispatchId);
  // The verified drain replays the record itself, not the reconciler's
  // dispatch-less drain: context delivery gets its fork context through
  // effortEvidence, and the completer's own recordEffortEvidence appends the
  // cli-replay verified record before gates and progression run.
  const deferred = takeDeferredProgression(dispatchId);
  if (deferred === null) {
    return 'unresolved: deferred progression already drained';
  }
  const result = completeDispatchResult(dispatch, {
    skillName: deferred.skillName,
    argsPath: dispatch.window_key,
    handoff: attempt.match.handoff,
    toolOutput: 'Log: ' + deferred.logPath + '\n' + (terminalEvidence ?? ''),
    effortEvidence: {
      kind: 'fork' as const,
      transcriptPath: input.transcriptPath,
      agentId: input.agentId,
      sessionId: input.sessionId,
      hookEffortLevel: input.hookEffortLevel,
      lastAssistantMessage: input.lastAssistantMessage
    },
    recovered_children: recovered.length > 0 ? recovered : undefined,
    evidenceSource: 'cli-replay',
    recheck: true
  }, held);
  return result === null
    ? 'unresolved: completer returned no result'
    : result.outcome === 'passed' ? 'verified' : 'unresolved: ' + formatCompletionNotice(result);
}

function appendReplayEvidence(record: EffortEvidenceRecord): void {
  const filePath = specPath('orchestrator', 'effort-evidence.jsonl');
  fs.mkdirSync(specPath('orchestrator'), { recursive: true });
  fs.appendFileSync(filePath, JSON.stringify(record) + '\n');
}

// The one fork route for unclaimed records: a suspended record re-judges
// its retained stop, a never-bound record (lost receipt) recovers its
// worker from the caller transcript first. Both prove the latest ledger
// stop terminal — or the legacy transcript rule for pre-ledger records —
// then bind and claim the exact attempt in one checked write and complete
// through the shared completer.
function replayForkAttempt(state: HookStateData, attempt: Attempt, held: Parameters<typeof completeDispatch>[2]): CompletionResult | string {
  const { dispatch } = attempt.match;
  let agentId = dispatch.agent_id;
  let taskId: string | undefined;
  const transcriptKnown = dispatch.tool_use_id !== undefined && recordTranscriptPath(dispatch, {}) !== null;
  if (dispatch.agent_id === undefined || transcriptKnown) {
    const recovered = recoverForkedReceipt(dispatch);
    if ('refused' in recovered) {
      if (dispatch.agent_id === undefined) return 'refused: ' + recovered.refused;
    } else if (dispatch.agent_id === undefined) {
      agentId = recovered.receipt.agentId;
      taskId = recovered.receipt.taskId;
    } else if (recovered.receipt.agentId !== dispatch.agent_id) {
      return `refused: another agent ${dispatch.agent_id} is bound to this attempt; the receipt names ${recovered.receipt.agentId}`;
    }
  }
  if (agentId === undefined) {
    return 'refused: no bound worker agent and no forked receipt in the caller transcript';
  }
  const hasLedger = readLedgerEntry(state, dispatch.session_id, agentId) !== undefined;
  let terminalEvidence: string | undefined;
  let lastMessage: string | null = null;
  let recovered: RecoveredChildProof[] = [];
  let judgedStopIndex = -1;
  if (hasLedger) {
    const rejudge = rejudgeLatestWorkerStop(state, dispatch, agentId);
    if ('refused' in rejudge) return 'unresolved: ' + rejudge.refused;
    terminalEvidence = rejudge.terminal.evidence;
    lastMessage = rejudge.terminal.lastMessage;
    recovered = rejudge.terminal.recovered;
    judgedStopIndex = rejudge.terminal.stopIndex;
  } else {
    const terminal = legacyTerminalEvidence(state, dispatch, agentId);
    if ('unresolved' in terminal) return 'unresolved: ' + terminal.unresolved;
    terminalEvidence = terminal.terminal.evidence;
    lastMessage = terminal.terminal.lastMessage;
  }
  const source = workerTranscript(state, dispatch, agentId);
  if (source.transcriptPath === null) {
    return 'unresolved: no worker transcript to rebuild effort from';
  }
  const write = bindAndClaimDispatchAttempt(dispatch.window_key, {
    session_id: dispatch.session_id,
    opened_at: dispatch.opened_at,
    tool_use_id: dispatch.tool_use_id,
    agent_id: agentId,
    task_id: taskId,
    judged_latest_stop_index: judgedStopIndex,
    claimed_at: dispatch.claimed_at,
    completed_at: dispatch.completed_at
  });
  if (write.status !== 'bound-claimed') {
    return 'refused: ' + write.reason;
  }
  // The completer checks the claim and the bound identity off this
  // snapshot: mirror the mutation's writes.
  dispatch.agent_id = write.record.agent_id;
  dispatch.task_id = write.record.task_id;
  dispatch.forked = write.record.forked;
  dispatch.claimed_at = write.record.claimed_at;
  const result = completeDispatchResult(dispatch, {
    skillName: dispatch.skill,
    argsPath: dispatch.handoff_path,
    handoff: attempt.match.handoff,
    terminalEvidence,
    effortEvidence: {
      kind: 'fork' as const,
      transcriptPath: source.transcriptPath,
      agentId: source.agentId,
      sessionId: dispatch.session_id,
      hookEffortLevel: dispatch.suspended_stop?.effort_level ?? source.held?.effort_level ?? null,
      lastAssistantMessage: lastMessage ?? source.held?.last_assistant_message ?? null
    },
    recovered_children: recovered.length > 0 ? recovered : undefined,
    evidenceSource: 'cli-replay',
    recheck: true
  }, held);
  return result ?? 'unresolved: completer returned no result';
}

// A fork completes again only on current terminal evidence plus the
// landed log: the ledger or the legacy transcript rule, rebuilt fork effort,
// and the completer's own gates (a HALT or failed handback still blocks).
function replayForkCompletion(state: HookStateData, attempt: Attempt, held: Parameters<typeof completeDispatch>[2]): CompletionResult | string {
  const { dispatch, handoff } = attempt.match;
  const ledger = ledgerEntry(state, dispatch);
  let terminalEvidence: string | undefined;
  let lastMessage: string | null = null;
  let recovered: RecoveredChildProof[] = [];
  let effort: ReturnType<typeof workerTranscript> | null = null;
  if (ledger !== null) {
    const rejudge = rejudgeLatestWorkerStop(state, dispatch, dispatch.agent_id);
    if ('refused' in rejudge) return 'unresolved: ' + rejudge.refused;
    terminalEvidence = rejudge.terminal.evidence;
    lastMessage = rejudge.terminal.lastMessage;
    recovered = rejudge.terminal.recovered;
    effort = workerTranscript(state, dispatch, dispatch.agent_id);
  } else {
    const terminal = legacyTerminalEvidence(state, dispatch, dispatch.agent_id);
    if ('unresolved' in terminal) return 'unresolved: ' + terminal.unresolved;
    terminalEvidence = terminal.terminal.evidence;
    lastMessage = terminal.terminal.lastMessage;
    effort = { transcriptPath: terminal.transcriptPath, agentId: terminal.agentId, held: null };
  }
  if (effort.transcriptPath === null) {
    return 'unresolved: no worker transcript to rebuild effort from';
  }
  const logExists = (typeof handoff?.outputs?.log_path === 'string' || typeof dispatch.log_path === 'string');
  if (!logExists) {
    return 'unresolved: worker log never landed';
  }
  const result = completeDispatchResult(dispatch, {
    skillName: dispatch.skill,
    argsPath: dispatch.handoff_path,
    handoff,
    terminalEvidence,
    effortEvidence: {
      kind: 'fork' as const,
      transcriptPath: effort.transcriptPath,
      agentId: effort.agentId,
      sessionId: dispatch.session_id,
      hookEffortLevel: dispatch.suspended_stop?.effort_level ?? null,
      lastAssistantMessage: lastMessage
    },
    recovered_children: recovered.length > 0 ? recovered : undefined,
    evidenceSource: 'cli-replay',
    recheck: true
  }, held);
  return result ?? 'unresolved: completer returned no result';
}

type Eligibility = { eligible: true } | { eligible: false; reason: string };

function eligibility(match: Match, phaseNow: string | null): Eligibility {
  const { dispatch, phase } = match;
  if (dispatch.completion_outcome === 'passed' || (phase !== null && phaseNow !== phase)) {
    return { eligible: false, reason: 'completion already passed' };
  }
  if (dispatch.completed_at === undefined) {
    if (dispatch.claimed_at === undefined) {
      return { eligible: true };
    }
    return Date.now() - dispatch.claimed_at < RECHECK_CLAIM_LIVE_MS
      ? { eligible: false, reason: 'completion still running' }
      : { eligible: true };
  }
  return { eligible: true };
}

// The record after the replay, matched by identity fields rather than the
// state-map key. An advance deletes the departed phase's records, so a
// missing record after a phase move is the expected shape.
function refreshedRecord(dispatch: SkillDispatch): SkillDispatch | undefined {
  return Object.values(readHookState(true).skill_dispatches ?? {})
    .find((record) => record.window_key === dispatch.window_key && record.opened_at === dispatch.opened_at);
}

// Close blockers that remain for the phase after the attempt verified:
// pending signals and other unfinished or failed records naming this phase.
function stillWaiting(state: HookStateData, step: string, exceptKey: string): string[] {
  const names: string[] = [];
  for (const [key, failure] of Object.entries(state.effort_failures ?? {})) {
    if (failure.phase === step) names.push(`effort_failures ${key}`);
  }
  for (const [key, deferred] of Object.entries(state.deferred_progressions ?? {})) {
    const entryPhase = deferred.handoff_path !== null
      ? parseHandoffFile(deferred.handoff_path)?.handoff.phase ?? 'direct-mode'
      : 'direct-mode';
    if (entryPhase === step) names.push(`deferred_progressions ${key}`);
  }
  const fresh = readResidueFreshness();
  for (const [key, record] of Object.entries(state.skill_dispatches ?? {})) {
    if (key === exceptKey) continue;
    const match = matchFor(record);
    if ((match.phase ?? record.skill) !== step) continue;
    if (record.completed_at === undefined || (record.failure_evidence !== undefined && !attemptEvidenceClear(state, { key, log_path: record.log_path, opened_at: record.opened_at, failure_evidence: record.failure_evidence, completion_outcome: record.completion_outcome }, fresh))) {
      names.push(`dispatch ${key}`);
    }
  }
  return names.sort();
}

// Read-only attempt resolution, run twice: once before the lease lock so
// the executor can stamp this attempt's missing gate runs, and again
// inside the lock before any write so a concurrent claim or replacement
// is never acted on. A refusal carries the exact lines main prints.
function resolveAttempt(state: HookStateData, args: CliArgs): { match: Match } | { lines: string[] } {
  if (args.selector !== null) {
    const resolved = resolveSelector(state, args.step, args.selector);
    return 'refused' in resolved
      ? { lines: [`recheck-completion: refused: ${resolved.refused}`] }
      : { match: resolved.match };
  }
  const candidates = candidatesForStep(state, args.step);
  if (candidates.length === 0) {
    return { lines: [`recheck-completion: unknown step '${args.step}'`] };
  }
  if (candidates.length > 1) {
    return {
      lines: [
        `recheck-completion: step '${args.step}' names ${candidates.length} attempts; select one:`,
        ...candidates.map((candidate) => `candidate: ${replayCommand(candidate.dispatch)}`)
      ]
    };
  }
  return { match: candidates[0] };
}

function main(): number {
  const args = parseArgs(process.argv.slice(2));
  if (args === null) {
    console.error(USAGE);
    return 2;
  }

  // Execute the resolved attempt's missing gates before taking the lease
  // lock: gate scripts never run under the lock. Executing for an attempt
  // the locked re-resolve later refuses is harmless — the stamped runs
  // stay bound to that attempt for the completion that replays it.
  const preResolution = resolveAttempt(readHookState(true), args);
  if ('match' in preResolution) {
    const { dispatch, handoff } = preResolution.match;
    executeVerificationGates({
      skillName: resolveDispatchIdentity(dispatch.skill, handoff),
      handoff,
      phase: preResolution.match.phase ?? 'direct-mode',
      dispatch,
      attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at }
    });
  }

  return withLeaseLock(null, (held) => {
    const state = readHookState(true);
    const resolution = resolveAttempt(state, args);
    if (!('match' in resolution)) {
      for (const line of resolution.lines) {
        console.log(line);
      }
      return 1;
    }
    const match = resolution.match;

    const { dispatch } = match;
    const kind = replayKind(readHookState(true), dispatch);

    // Only registry-inline skills finish without worker evidence. A fork
    // skill the host ran inline retains its pinned reconciliation path.
    const inlineAttempt = isInlineSkill(dispatch.skill);
    if (kind === 'deferred' && !inlineAttempt) {
      const outcome = replayDeferred(readHookState(true), { match, kind }, held);
      if (outcome !== 'verified') {
        console.log(`recheck-completion: ${outcome}`);
        return 1;
      }
      return reportVerified(state, args.step, dispatch);
    }
    const gate = eligibility(match, workspacePhase());
    if (!gate.eligible) {
      console.log(`recheck-completion: refused: ${gate.reason} (step '${args.step}')`);
      return 1;
    }
    if (inlineAttempt) {
      // No worker ever bound, so the attempt claims itself inside this lock
      // and completes through the shared completer. Gates already ran on
      // the pre-resolution attempt before the lock.
      if (dispatch.claimed_at === undefined) {
        if (!claimDispatch(dispatch.window_key)) {
          console.log(`recheck-completion: refused: attempt claim lost for step '${args.step}'`);
          return 1;
        }
        dispatch.claimed_at = Date.now();
      }
      const result = completeDispatchResult(dispatch, {
        skillName: dispatch.skill,
        argsPath: dispatch.window_key,
        handoff: match.handoff,
        opened_at: dispatch.opened_at,
        recheck: true
      }, held);
      return reportAfterCompleting(result ?? 'unresolved: completer returned no result', args.step, dispatch);
    }
    if (dispatch.claimed_at === undefined) {
      // The one fork route for unclaimed records: suspended, never-bound
      // (lost receipt) and bound-but-unclaimed all bind or claim through
      // the checked write after terminal proof.
      const outcome = replayForkAttempt(readHookState(true), { match, kind }, held);
      return reportAfterCompleting(outcome, args.step, dispatch);
    }
    if (kind === 'killed' || dispatch.agent_id !== undefined || latestEvidenceRecord(dispatchIdOf(dispatch))?.dispatch_kind === 'fork') {
      const outcome = replayForkCompletion(readHookState(true), { match, kind }, held);
      return reportAfterCompleting(outcome, args.step, dispatch);
    }
    const result = completeDispatchResult(dispatch, {
      skillName: dispatch.skill,
      argsPath: dispatch.window_key,
      handoff: match.handoff,
      opened_at: dispatch.opened_at,
      recheck: true
    }, held);
    return reportAfterCompleting(result ?? 'unresolved: completer returned no result', args.step, dispatch);
  });
}

// Completion-path reporting: `completed` when the phase moved or the record
// passed; `verified; still waits` when the attempt verified but other work
// blocks the close; `unresolved` when the completer blocked.
function reportAfterCompleting(outcome: CompletionResult | string, step: string, dispatch: SkillDispatch): number {
  if (typeof outcome === 'string') {
    console.log(`recheck-completion: ${outcome}`);
    return 1;
  }
  if (outcome.outcome === 'blocked') {
    console.log(`recheck-completion: unresolved: ${formatCompletionNotice(outcome)}`);
    return 1;
  }
  return reportVerified(readHookState(true), step, dispatch);
}

function matchPhaseFinished(dispatch: SkillDispatch): boolean {
  const handoff = parseHandoffFile(dispatch.handoff_path)?.handoff ?? null;
  const phase = typeof handoff?.phase === 'string' && handoff.phase !== '' ? handoff.phase : null;
  return phase !== null && workspacePhase() !== phase;
}

function reportVerified(before: HookStateData, step: string, dispatch: SkillDispatch): number {
  const finished = matchPhaseFinished(dispatch);
  if (finished) {
    console.log(`recheck-completion: step '${step}' completed`);
    return 0;
  }
  const waiting = stillWaiting(readHookState(true), step, dispatch.window_key);
  if (waiting.length > 0) {
    console.log(`recheck-completion: verified; phase '${step}' still waits on: ${waiting.join('; ')}`);
    return 1;
  }
  console.log(`recheck-completion: step '${step}' completed`);
  return 0;
}

if (import.meta.main) {
  process.exit(main());
}
