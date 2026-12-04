/**
 * EFFORT EVIDENCE - transcript observation and record builder
 *
 * Resolves fork and inline transcript evidence into effort-evidence/v1
 * records. Fork completeness: the child transcript exists, every assistant
 * entry carries the dispatch's agentId and sessionId, and the last assistant
 * entry ended with stop_reason end_turn. Inline intervals run from the
 * tool_result of the dispatch's Skill call to the next Skill tool_use or a
 * real operator prompt; user tool_result records never close them.
 * Assistant entries the host writes with model "<synthetic>" (no effort,
 * zero usage) are not model requests: collectObserved skips them, so
 * models, efforts, host versions and the message count describe real
 * requests only. Classification itself lives in effort-guard.ts
 * (classifyEvidence).
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { specPath } from './paths';
import type { RecoveredChildProof, TranscriptPosition } from './hook-state-core';
import { firstLineOffsetWith, positionHolds, readTranscriptLinesForward } from './transcript-position';
import {
  HOST_VERSION_FLOOR,
  classifyEvidence,
  compareVersions,
} from './effort-guard';
import type {
  EvidenceExpected,
  EvidenceObserved,
  EvidenceStatus,
} from './effort-guard';

export interface ForkObservationInput {
  kind: 'fork';
  transcriptPath: string | null;
  agentId: string | null;
  sessionId: string;
  // The stop's last_assistant_message: arrival equality is judged against
  // it, not against stop_reason. Null when the source carries none
  // (TaskStop, cli reconcile).
  lastAssistantMessage: string | null;
}

export interface InlineObservationInput {
  kind: 'inline';
  transcriptPath: string;
  startToolUseId: string;
  endToolUseId: string | null;
  operatorPromptUuid: string | null;
  // The admission stamp copied onto the pending entry: the interval locate
  // resumes there instead of re-reading the history.
  startPosition?: TranscriptPosition | null;
}

export type EffortObservationInput = ForkObservationInput | InlineObservationInput;

export type EvidenceSource =
  | 'subagentstop'
  | 'early-stop'
  | 'taskstop'
  | 'inline-reconcile'
  | 'cli-reconcile'
  | 'cli-replay';

export interface EvidenceMeta {
  session_id: string;
  skill: string;
  worker: string | null;
  handoff_path: string | null;
  tool_use_id: string | null;
  agent_id: string | null;
  source: EvidenceSource;
  supersedes: string | null;
}

export type IntervalEnd =
  | { kind: 'skill_tool_use'; tool_use_id: string }
  | { kind: 'operator_prompt'; uuid: string };

export interface EvidenceInterval {
  start_tool_use_id: string;
  end: IntervalEnd | null;
}

export interface EffortEvidenceRecord {
  schema: 'effort-evidence/v1';
  record_id: string;
  dispatch_id: string;
  session_id: string;
  dispatch_kind: 'fork' | 'inline' | 'no-model-request';
  skill: string;
  worker: string | null;
  handoff_path: string | null;
  tool_use_id: string | null;
  agent_id: string | null;
  transcript_path: string | null;
  interval: EvidenceInterval | null;
  expected: EvidenceExpected;
  observed: {
    models: string[];
    efforts: string[];
    host_versions: string[];
    assistant_messages: number;
  };
  status: EvidenceStatus;
  reason: string | null;
  source: EvidenceSource;
  supersedes: string | null;
  // Children the completion recovered from their own transcripts (no
  // lifecycle entry), one proof each: agent id, transcript path, sha256 of
  // the transcript content, the accepted terminal entry's timestamp and
  // which terminal shape was accepted. Written only when every absent
  // child's proof passed; absent on every other record.
  // (pruned-child-replay, pruned-child-terminal)
  recovered_children?: RecoveredChildProof[];
  recorded_at: string;
}

export interface TranscriptEntry {
  type?: unknown;
  sessionId?: unknown;
  agentId?: unknown;
  isSidechain?: unknown;
  isMeta?: unknown;
  isCompactSummary?: unknown;
  uuid?: unknown;
  version?: unknown;
  effort?: unknown;
  message?: unknown;
  toolUseResult?: unknown;
  toolEndsTurn?: unknown;
  attachment?: unknown;
}

export interface InlineInterval {
  entries: TranscriptEntry[];
  end: IntervalEnd | null;
}

const TAIL_WINDOW = 64 * 1024;

// Segments of `content.split('\n')` in reverse order, reading the file from
// its end backward in growing windows: the final segment (no trailing\n// newline) first, then each newline-terminated line oldest-boundary last.
// The window grows until a segment's opening line is complete or the file
// start is reached, so a line longer than the first window still yields
// whole. Never reads before the needed boundary.
export function* readTranscriptLinesBackward(transcriptPath: string): Generator<string> {
  let fd: number;
  try {
    fd = fs.openSync(transcriptPath, 'r');
  } catch {
    return;
  }
  try {
    const size = fs.fstatSync(fd).size;
    let end = size;
    let tail = '';
    while (end > 0) {
      const start = Math.max(0, end - TAIL_WINDOW);
      const buffer = Buffer.alloc(end - start);
      fs.readSync(fd, buffer, 0, end - start, start);
      const text = buffer.toString('utf8') + tail;
      const lastBreak = text.lastIndexOf('\n');
      if (lastBreak === -1) {
        tail = text;
        end = start;
        continue;
      }
      const lines = text.split('\n');
      tail = lines[0];
      for (let i = lines.length - 1; i >= 1; i -= 1) {
        yield lines[i];
      }
      end = start;
    }
    if (tail !== '') {
      yield tail;
    }
  } finally {
    fs.closeSync(fd);
  }
}

function parseTranscriptEntry(line: string): TranscriptEntry | null {
  try {
    const entry: TranscriptEntry | null = JSON.parse(line);
    return entry !== null && typeof entry === 'object' && !Array.isArray(entry) ? entry : null;
  } catch {
    return null;
  }
}

function* readTranscriptEntriesForward(transcriptPath: string, fromByte: number): Generator<TranscriptEntry> {
  for (const line of readTranscriptLinesForward(transcriptPath, fromByte)) {
    const entry: TranscriptEntry | null = parseTranscriptEntry(line.text);
    if (entry !== null) yield entry;
  }
}

function readTranscriptEntries(transcriptPath: string): TranscriptEntry[] | null {
  let content: string;
  try {
    content = fs.readFileSync(transcriptPath, 'utf8');
  } catch {
    return null;
  }
  const entries: TranscriptEntry[] = [];
  for (const line of content.split('\n')) {
    if (line.trim() === '') continue;
    try {
      const entry: TranscriptEntry | null = JSON.parse(line);
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return null;
      entries.push(entry);
    } catch {
      continue;
    }
  }
  return entries;
}

// An attachment entry a hook appends after the run's real entries
// (hook_cancelled, hook_non_blocking_error and kin; the subtype lives in
// attachment.type, see the committed hook_success fixture): skipped when
// picking the terminal entry only — a user or assistant entry can never
// be skipped, and a non-'hook_' attachment still decides.
function isHookTrailer(entry: TranscriptEntry): boolean {
  if (entry.type !== 'attachment') return false;
  const attachment = entry.attachment;
  if (attachment === null || typeof attachment !== 'object' || Array.isArray(attachment)) return false;
  const subtype = (attachment as { type?: unknown }).type;
  return typeof subtype === 'string' && subtype.startsWith('hook_');
}

/** Latest `version` stamp in a transcript, reading backward from the end to the stamped line; null when unreadable or unstamped. */
export function latestVersionStamp(transcriptPath: string): string | null {
  for (const line of readTranscriptLinesBackward(transcriptPath)) {
    if (line.trim() === '') continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }
    // Non-object lines (the base aborted the whole scan here) are skipped:
    // the tail's stamp still wins.
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
    const version = (parsed as { version?: unknown }).version;
    if (typeof version === 'string' && version !== '') return version;
  }
  return null;
}

function messageContent(entry: TranscriptEntry): unknown[] | null {
  const message = entry.message;
  if (message === null || typeof message !== 'object') return null;
  const content = (message as { content?: unknown }).content;
  return Array.isArray(content) ? content : null;
}

function contentBlocks(entry: TranscriptEntry): Array<Record<string, unknown>> {
  const content = messageContent(entry);
  if (content === null) return [];
  return content.filter(
    (block): block is Record<string, unknown> => block !== null && typeof block === 'object',
  );
}

function hasToolResultBlock(entry: TranscriptEntry): boolean {
  return contentBlocks(entry).some((block) => block.type === 'tool_result');
}

function skillToolUseId(entry: TranscriptEntry): string | null {
  for (const block of contentBlocks(entry)) {
    if (block.type === 'tool_use' && block.name === 'Skill' && typeof block.id === 'string') {
      return block.id;
    }
  }
  return null;
}

function isOperatorPrompt(entry: TranscriptEntry): boolean {
  return entry.type === 'user'
    && entry.isSidechain === false
    && entry.isMeta !== true
    && entry.isCompactSummary !== true
    && !hasToolResultBlock(entry);
}

function collectObserved(entries: TranscriptEntry[], complete: boolean): EvidenceObserved {
  const real = entries.filter((entry) => {
    const message = entry.message;
    return !(message !== null && typeof message === 'object'
      && (message as { model?: unknown }).model === '<synthetic>');
  });
  const models: string[] = [];
  const efforts: string[] = [];
  const hostVersions: string[] = [];
  for (const entry of real) {
    const message = entry.message;
    const model = message !== null && typeof message === 'object'
      ? (message as { model?: unknown }).model
      : undefined;
    if (typeof model === 'string') models.push(model);
    if (typeof entry.effort === 'string') efforts.push(entry.effort);
    if (typeof entry.version === 'string') hostVersions.push(entry.version);
  }
  return {
    models,
    efforts,
    hostVersions,
    complete,
    assistantMessages: real.length,
  };
}

function mismatchReason(expected: EvidenceExpected, observed: EvidenceObserved): string {
  if (observed.models.length !== observed.assistantMessages
    || observed.models.some((model) => model !== expected.model)) {
    return 'model-mismatch';
  }
  if (observed.efforts.length !== observed.assistantMessages
    || observed.efforts.some((effort) => effort !== expected.effort)) {
    return 'effort-mismatch';
  }
  if (observed.hostVersions.length !== observed.assistantMessages
    || observed.hostVersions.some((version) => compareVersions(version, HOST_VERSION_FLOOR) < 0)) {
    return 'host-version-below-floor';
  }
  return 'unclassified-mismatch';
}

function buildRecord(
  expected: EvidenceExpected,
  meta: EvidenceMeta,
  fields: {
    dispatch_kind: 'fork' | 'inline' | 'no-model-request';
    transcript_path: string | null;
    interval: EvidenceInterval | null;
    observed: EvidenceObserved;
    status: EvidenceStatus;
    reason: string | null;
  },
): EffortEvidenceRecord {
  return {
    schema: 'effort-evidence/v1',
    record_id: crypto.randomUUID(),
    dispatch_id: meta.session_id + ':' + meta.tool_use_id,
    session_id: meta.session_id,
    dispatch_kind: fields.dispatch_kind,
    skill: meta.skill,
    worker: meta.worker,
    handoff_path: meta.handoff_path,
    tool_use_id: meta.tool_use_id,
    agent_id: meta.agent_id,
    transcript_path: fields.transcript_path,
    interval: fields.interval,
    expected,
    observed: {
      models: fields.observed.models,
      efforts: fields.observed.efforts,
      host_versions: fields.observed.hostVersions,
      assistant_messages: fields.observed.assistantMessages,
    },
    status: fields.status,
    reason: fields.reason,
    source: meta.source,
    supersedes: meta.supersedes,
    recorded_at: new Date().toISOString(),
  };
}

function assistantText(entry: TranscriptEntry): string {
  const content = messageContent(entry);
  if (content === null) return '';
  return content
    .filter((block): block is Record<string, unknown> => block !== null && typeof block === 'object')
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text as string)
    .join('');
}

function toolResultToolUseId(entry: TranscriptEntry): string | null {
  for (const block of contentBlocks(entry)) {
    if (block.type === 'tool_result' && typeof block.tool_use_id === 'string' && block.tool_use_id !== '') {
      return block.tool_use_id;
    }
  }
  return null;
}

// The result entry of the worker's successful SubagentHandback: a user entry
// whose toolUseResult succeeded and whose toolEndsTurn closed the run,
// correlated to a prior tool_use block named SubagentHandback. The result's
// own message is only the host acknowledgement.
export function isHandbackResult(entry: TranscriptEntry, entries: TranscriptEntry[], index: number): boolean {
  if (!isSuccessfulHandbackResult(entry)) return false;
  const toolUseId = toolResultToolUseId(entry);
  if (toolUseId === null) return false;
  for (let i = index - 1; i >= 0; i -= 1) {
    const prior = entries[i];
    if (prior.type !== 'assistant') continue;
    for (const block of contentBlocks(prior)) {
      if (block.type === 'tool_use' && block.id === toolUseId) {
        return block.name === 'SubagentHandback';
      }
    }
  }
  return false;
}

function isSuccessfulHandbackResult(entry: TranscriptEntry): boolean {
  if (entry.type !== 'user') return false;
  const result = entry.toolUseResult;
  const succeeded = typeof result === 'object' && result !== null && !Array.isArray(result)
    && (result as Record<string, unknown>).success === true;
  return succeeded && entry.toolEndsTurn === true && toolResultToolUseId(entry) !== null;
}

// Arrival proof for a forked run: the last attributed entry (user or
// assistant carrying the dispatch's agentId and sessionId) closes the run
// the stop reports. `stop_reason` is not read: a finished handback run keeps
// it null.
function lastEntryClosesRun(
  entries: TranscriptEntry[],
  agentId: string,
  lastAssistantMessage: string | null,
): boolean {
  const attributed = entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => (entry.type === 'assistant' || entry.type === 'user')
      && entry.agentId === agentId);
  const last = attributed[attributed.length - 1];
  if (last === undefined) return false;
  if (last.entry.type === 'user') {
    return isHandbackResult(last.entry, entries, last.index);
  }
  return lastAssistantMessage !== null && lastAssistantMessage !== ''
    && assistantText(last.entry) === lastAssistantMessage;
}

// The task id a background launch's tool result records, from the host's
// `Command running in background with ID: <id>` line (p10 line 17 shape).
function launchResultTaskId(entries: TranscriptEntry[], launchToolUseId: string): string | null {
  for (const entry of entries) {
    if (entry.type !== 'user') continue;
    for (const block of contentBlocks(entry)) {
      if (block.type !== 'tool_result' || block.tool_use_id !== launchToolUseId) continue;
      const content = block.content;
      const text = typeof content === 'string'
        ? content
        : Array.isArray(content)
          ? content.map((part) => (typeof part === 'object' && part !== null && (part as { text?: unknown }).text !== undefined ? String((part as { text?: unknown }).text) : '')).join('')
          : '';
      const match = /Command running in background with ID:\s*([A-Za-z0-9_-]+)/.exec(text);
      if (match !== null) return match[1];
    }
  }
  return null;
}

// One tag inside a host <task-notification> text, or null when absent.
function noticeTag(content: string, tag: string): string | null {
  const match = new RegExp('<' + tag + '>([^<]+)</' + tag + '>').exec(content);
  return match === null ? null : match[1].trim();
}

// The text a tool_result block carries, whether the host wrote it as one
// string or a list of text parts.
function toolResultText(content: unknown): string {
  return typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content.map((part) => (typeof part === 'object' && part !== null && (part as { text?: unknown }).text !== undefined ? String((part as { text?: unknown }).text) : '')).join('')
      : '';
}

interface TaskNotice {
  index: number;
  toolUseId: string | null;
  taskId: string | null;
  status: string | null;
}

interface ShellScanLaunch {
  kind: 'bash' | 'agent';
  label: string;
  index: number;
  toolUseId: string | null;
  taskId: string | null;
}

interface ShellScanCore {
  launches: ShellScanLaunch[];
  notices: TaskNotice[];
  taskStops: Array<{ taskId: string; index: number }>;
}

// One pass over the entries attributed to this worker collecting the raw
// shell facts: every async Agent or background Bash launch (encounter
// order, transcript line index), every host <task-notification>, and every
// result of the worker's own TaskStop calls that names a task id — the
// tool_result text parsing to JSON with a string task_id, or the entry's
// toolUseResult object carrying one. Launch task ids fill in afterward
// from each Bash launch result's `Command running in background with ID:`
// line, against the attributed entries only.
function scanShellFacts(entries: TranscriptEntry[], agentId: string, sessionId: string): ShellScanCore {
  const launches: ShellScanLaunch[] = [];
  const notices: TaskNotice[] = [];
  const stopCallIds = new Set<string>();
  const stopCandidates: Array<{ toolUseId: string; index: number; textId: string | null; resultId: string | null }> = [];
  const attributedEntries: TranscriptEntry[] = [];

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.agentId !== agentId || entry.sessionId !== sessionId) continue;
    attributedEntries.push(entry);
    if (entry.type === 'user' && entry.isMeta === true
      && (entry as { origin?: unknown }).origin !== null && typeof (entry as { origin?: unknown }).origin === 'object') {
      const origin = (entry as { origin: { kind?: unknown; producer?: unknown } }).origin;
      const content = entry.message !== null && typeof entry.message === 'object'
        ? (entry.message as { content?: unknown }).content : undefined;
      if (origin.kind === 'task-notification' && origin.producer === 'session-task' && typeof content === 'string'
        && content.includes('<task-notification>')) {
        notices.push({
          index: i,
          toolUseId: noticeTag(content, 'tool-use-id'),
          taskId: noticeTag(content, 'task-id'),
          status: noticeTag(content, 'status'),
        });
      }
    }
    for (const block of contentBlocks(entry)) {
      if (block.type === 'tool_result' && typeof block.tool_use_id === 'string' && block.tool_use_id !== '') {
        const parsed = parseTranscriptEntry(toolResultText(block.content));
        const record = entry.toolUseResult;
        stopCandidates.push({
          toolUseId: block.tool_use_id,
          index: i,
          textId: typeof (parsed as { task_id?: unknown } | null)?.task_id === 'string' ? (parsed as { task_id: string }).task_id : null,
          resultId: record !== null && typeof record === 'object' && !Array.isArray(record)
            && typeof (record as Record<string, unknown>).task_id === 'string'
            ? (record as Record<string, unknown>).task_id as string
            : null,
        });
      }
      if (block.type !== 'tool_use') continue;
      if (block.name === 'TaskStop' && typeof block.id === 'string') {
        stopCallIds.add(block.id);
      }
      const input = block.input;
      const background = input !== null && typeof input === 'object' && !Array.isArray(input)
        && Boolean((input as Record<string, unknown>).run_in_background);
      const id = typeof block.id === 'string' ? block.id : null;
      if (block.name === 'Agent' && background) {
        launches.push({ kind: 'agent', label: `Agent child ${id ?? 'unknown'}`, index: i, toolUseId: id, taskId: null });
      }
      if (block.name === 'Bash' && background) {
        const name = typeof (input as Record<string, unknown>).taskId === 'string'
          ? (input as Record<string, unknown>).taskId
          : id ?? 'unknown';
        launches.push({ kind: 'bash', label: `Bash background task ${name}`, index: i, toolUseId: id, taskId: null });
      }
    }
  }

  for (const launch of launches) {
    if (launch.toolUseId !== null && launch.kind === 'bash') {
      launch.taskId = launchResultTaskId(attributedEntries, launch.toolUseId);
    }
  }

  const taskStops: Array<{ taskId: string; index: number }> = [];
  for (const candidate of stopCandidates) {
    if (!stopCallIds.has(candidate.toolUseId)) continue;
    if (candidate.textId !== null) taskStops.push({ taskId: candidate.textId, index: candidate.index });
    if (candidate.resultId !== null && candidate.resultId !== candidate.textId) {
      taskStops.push({ taskId: candidate.resultId, index: candidate.index });
    }
  }

  return { launches, notices, taskStops };
}

// The shell facts of a worker's attributed transcript entries, raw: no
// closing verdict, no terminal bound. Unreadable transcripts scan empty.
export interface ShellScan {
  launches: Array<{ toolUseId: string | null; taskId: string | null; index: number }>;
  notices: Array<{ taskId: string | null; toolUseId: string | null; status: string | null; index: number }>;
  taskStops: Array<{ taskId: string; index: number }>;
}
export function scanWorkerShells(transcriptPath: string, agentId: string, sessionId: string): ShellScan {
  const scan = scanShellFacts(readTranscriptEntries(transcriptPath) ?? [], agentId, sessionId);
  return {
    launches: scan.launches
      .filter((launch) => launch.kind === 'bash')
      .map((launch) => ({ toolUseId: launch.toolUseId, taskId: launch.taskId, index: launch.index })),
    notices: scan.notices.map((notice) => ({ taskId: notice.taskId, toolUseId: notice.toolUseId, status: notice.status, index: notice.index })),
    taskStops: scan.taskStops,
  };
}

interface LegacyLaunch {
  kind: 'bash' | 'agent';
  label: string;
  index: number;
  toolUseId: string | null;
  taskId: string | null;
}

// One open launch as the replay's child judge reads it: its kind, the label
// `launches` already reports, and the host task id the Bash launch's tool
// result recorded (null when the result carried none; always null for
// Agent launches).
export interface OpenLaunch {
  kind: 'bash' | 'agent';
  label: string;
  taskId: string | null;
}


// The accepted terminal shape of an attributed transcript: the last
// attributed non-trailer entry is the correlated successful
// SubagentHandback result ('handback'), an assistant entry with
// stop_reason end_turn, non-empty text and no tool_use block ('final-
// reply'), or an assistant entry whose stop_reason is non-null and not
// end_turn/tool_use/pause_turn with no tool_use block ('ended': the
// harness ended the run; its text carries no requirement). Anything else
// — a tool_use, a pending or failed tool result, a reply without
// end_turn or a harness stop — is no terminal entry (null). Trailing
// attributed attachment entries whose attachment.type begins with
// 'hook_' never decide the terminal entry; every other trailing entry
// does. 'ended' is terminal evidence only for a judged child, never a
// successful worker ending: handbackMessage stays unset for it.
// index is the transcript line index, timestamp the entry's raw timestamp
// field for the caller to parse and bound.
export interface WorkerTerminal {
  shape: 'handback' | 'final-reply' | 'ended';
  index: number;
  timestamp: unknown;
}

// One scan of a worker's attributed transcript entries for the legacy
// terminal evidence a pre-ledger replay needs: every async Agent launch and
// every background Bash launch it recorded (`launches` reports the labels,
// `openLaunches` the same set as records the child judge filters), the
// first successful SubagentHandback message, and the accepted terminal
// entry. A
// transcript ending on the handback result with no launches is terminal
// evidence for a pre-ledger record; the pruned-child replay also accepts a
// final-reply terminal. A background Bash launch is closed only by its host
// notice (terminal-signals Q1): an attributed user entry with isMeta, origin
// task-notification / session-task, <tool-use-id> equal to the launch's
// tool_use id, <task-id> equal to the id the launch result recorded when it
// recorded one, <status>completed</status>, placed after the launch and
// before the terminal entry. Agent launches never close.
export function inspectWorkerTranscript(
  transcriptPath: string,
  agentId: string,
  sessionId: string,
): { launches: string[]; openLaunches: OpenLaunch[]; handbackMessage: string | null; terminal: WorkerTerminal | null } {
  const entries = readTranscriptEntries(transcriptPath) ?? [];
  // Launches and notices come from the shared shell scan (one pass over the
  // attributed entries); this pass adds the handback tracking and the
  // attributed list the terminal pick needs.
  const scan = scanShellFacts(entries, agentId, sessionId);
  const launches: LegacyLaunch[] = scan.launches;
  const notices: TaskNotice[] = scan.notices;
  let finalCallIndex = -1;
  let finalCallId: string | null = null;
  let finalCallMessage: string | null = null;
  const attributed: Array<{ entry: TranscriptEntry; index: number }> = [];

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.agentId !== agentId || entry.sessionId !== sessionId) continue;
    attributed.push({ entry, index: i });
    for (const block of contentBlocks(entry)) {
      if (block.type !== 'tool_use') continue;
      const input = block.input;
      if (block.name === 'SubagentHandback' && typeof block.id === 'string') {
        finalCallIndex = i;
        finalCallId = block.id;
        const message = (input as Record<string, unknown>)?.message;
        finalCallMessage = typeof message === 'string' ? message : '';
      }
    }
  }

  // The last attributed non-trailer entry is the terminal entry the run
  // ended on: the final handback call's successful result, an end_turn
  // assistant reply with non-empty text and no tool_use block, or a
  // harness-ended reply (any other non-null stop_reason, no tool_use).
  // Trailing attributed hook attachments (hook_cancelled,
  // hook_non_blocking_error and kin — what a lost SubagentStop leaves
  // after the real entries) are skipped for this pick only; launches,
  // notices and offer evidence still read them. Everything else — a
  // tool_use, a pending or failed result, a reply without end_turn or a
  // harness stop — has no terminal.
  let last: { entry: TranscriptEntry; index: number } | undefined;
  for (let i = attributed.length - 1; i >= 0; i -= 1) {
    const candidate = attributed[i];
    if (isHookTrailer(candidate.entry)) continue;
    last = candidate;
    break;
  }
  let terminal: WorkerTerminal | null = null;
  if (last !== undefined) {
    if (last.entry.type === 'user' && isHandbackResult(last.entry, entries, last.index)) {
      terminal = { shape: 'handback', index: last.index, timestamp: (last.entry as { timestamp?: unknown }).timestamp };
    } else if (last.entry.type === 'assistant'
      && (last.entry.message !== null && typeof last.entry.message === 'object')) {
      const stopReason = (last.entry.message as { stop_reason?: unknown }).stop_reason;
      const hasToolUse = contentBlocks(last.entry).some((block) => block.type === 'tool_use');
      if (stopReason === 'end_turn'
        && assistantText(last.entry) !== ''
        && !hasToolUse) {
        terminal = { shape: 'final-reply', index: last.index, timestamp: (last.entry as { timestamp?: unknown }).timestamp };
      } else if (stopReason !== null && stopReason !== undefined
        && stopReason !== 'end_turn' && stopReason !== 'tool_use' && stopReason !== 'pause_turn'
        && !hasToolUse) {
        terminal = { shape: 'ended', index: last.index, timestamp: (last.entry as { timestamp?: unknown }).timestamp };
      }
    }
  }

  // A notice closes a Bash launch only when it arrives after the launch and
  // before the terminal entry, names the launch, and reports completed. With
  // no terminal entry nothing closes: the launch stays open either way.
  const closedIds = new Set<string>();
  for (const launch of launches) {
    if (launch.kind !== 'bash' || launch.toolUseId === null || terminal === null) continue;
    const closed = notices.some((notice) =>
      notice.index > launch.index
      && notice.index < terminal.index
      && notice.toolUseId === launch.toolUseId
      && notice.status === 'completed'
      && (launch.taskId === null || notice.taskId === launch.taskId));
    if (closed) closedIds.add(launch.toolUseId);
  }

  // The handback message stands only when the last attributed
  // non-trailer entry is the final call's successful result.
  const handbackMessage = terminal !== null && terminal.shape === 'handback'
    ? finalCallMessage
    : null;

  const openLaunches: OpenLaunch[] = launches
    .filter((launch) => launch.toolUseId === null || !closedIds.has(launch.toolUseId))
    .map((launch) => ({ kind: launch.kind, label: launch.label, taskId: launch.taskId }));

  return {
    launches: openLaunches.map((launch) => launch.label),
    openLaunches,
    handbackMessage,
    terminal,
  };
}

export interface HandbackOffer {
  state: 'offered' | 'not-offered' | 'unknown';
  detail: string | null;
}

// The transcript evidence the host writes when a worker is owed (or freed
// from) a SubagentHandback: a `deferred_tools_delta` attachment listing it
// in addedNames or removedNames, the offer system-reminder, the enforcement
// reminder, a worker SubagentHandback tool_use, its refusal result, and the
// countermand reminder.
const HANDBACK_OFFER_REMINDER = 'Your final report is delivered through SubagentHandback';
const HANDBACK_ENFORCE_PREFIX = '[handback-send-enforce]';
const HANDBACK_COUNTERMAND = 'SubagentHandback is not available in this run';

type OfferSignal = 'offered' | 'not-offered';

// Whether an entry carries offer evidence and, when it does, the state it
// sets. Only typed signals count: isMeta user text matching one of the
// fixed strings, an own deferred_tools_delta adding or removing
// SubagentHandback, the worker's own SubagentHandback tool_use, or a refused
// result for one of the worker's prior SubagentHandback calls — the
// harness's own evidence that no handback can be recorded, read from
// toolUseResult's success field, never the message wording.
function offerSignal(entry: TranscriptEntry, priorHandbackCallIds: Set<string>): OfferSignal | null {
  if (entry.type === 'attachment') {
    const attachment = entry.attachment;
    if (attachment === null || typeof attachment !== 'object' || Array.isArray(attachment)) return null;
    const record = attachment as Record<string, unknown>;
    if (record.type !== 'deferred_tools_delta') return null;
    const added = record.addedNames;
    if (Array.isArray(added) && added.includes('SubagentHandback')) return 'offered';
    const removed = record.removedNames;
    return Array.isArray(removed) && removed.includes('SubagentHandback') ? 'not-offered' : null;
  }
  if (entry.type === 'user') {
    if (entry.isMeta === true) {
      const content = entryText(entry);
      if (content === null) return null;
      if (content.includes(HANDBACK_COUNTERMAND)) return 'not-offered';
      if (content.includes(HANDBACK_ENFORCE_PREFIX) || content.includes(HANDBACK_OFFER_REMINDER)) return 'offered';
      return null;
    }
    const result = entry.toolUseResult;
    const refused = typeof result === 'object' && result !== null && !Array.isArray(result)
      && (result as Record<string, unknown>).success === false;
    const toolUseId = toolResultToolUseId(entry);
    return refused && toolUseId !== null && priorHandbackCallIds.has(toolUseId) ? 'not-offered' : null;
  }
  if (entry.type === 'assistant') {
    return contentBlocks(entry).some(
      (block) => block.type === 'tool_use' && block.name === 'SubagentHandback',
    ) ? 'offered' : null;
  }
  return null;
}

function entryText(entry: TranscriptEntry): string | null {
  const message = entry.message;
  if (message === null || typeof message !== 'object' || Array.isArray(message)) return null;
  const content = (message as Record<string, unknown>).content;
  if (typeof content === 'string') return content;
  const blocks = contentBlocks(entry);
  const text = blocks.filter((block) => block.type === 'text').map((block) => block.text).join('');
  return text === '' ? null : text;
}

// Resolve whether this worker was offered the SubagentHandback contract
// from its own transcript. `offered` when the latest own signal is an
// offer, `not-offered` when the latest own signal is the countermand, an
// own tools-delta removal, a refused SubagentHandback call, or no own
// signal exists, `unknown`
// whenever the evidence cannot be trusted: no path, an unreadable file, an
// unparseable line, or a signal-shaped entry whose sessionId/agentId does
// not name this worker. A signal that cannot be attributed can never
// attest absence of the offer, so it resolves unknown rather than
// not-offered.
export function resolveHandbackOffer(transcriptPath: string | null, agentId: string, sessionId: string): HandbackOffer {
  if (transcriptPath === null) {
    return { state: 'unknown', detail: 'no worker transcript path on the stop event' };
  }
  let content: string;
  try {
    content = fs.readFileSync(transcriptPath, 'utf8');
  } catch {
    return { state: 'unknown', detail: `worker transcript unreadable: ${transcriptPath}` };
  }
  let offer: HandbackOffer = { state: 'not-offered', detail: null };
  // The worker's own SubagentHandback tool_use ids seen so far; a refused
  // result is offer evidence only when it answers one of these calls.
  const priorHandbackCallIds = new Set<string>();
  for (const line of content.split('\n')) {
    if (line.trim() === '') continue;
    let entry: TranscriptEntry;
    try {
      const parsed: unknown = JSON.parse(line);
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { state: 'unknown', detail: `worker transcript has a non-object line: ${transcriptPath}` };
      }
      entry = parsed as TranscriptEntry;
    } catch {
      return { state: 'unknown', detail: `worker transcript has an unparseable line: ${transcriptPath}` };
    }
    if (entry.sessionId === sessionId && entry.agentId === agentId) {
      for (const block of contentBlocks(entry)) {
        if (block.type === 'tool_use' && block.name === 'SubagentHandback' && typeof block.id === 'string') {
          priorHandbackCallIds.add(block.id);
        }
      }
    }
    const signal = offerSignal(entry, priorHandbackCallIds);
    if (signal === null) continue;
    if (entry.sessionId !== sessionId || entry.agentId !== agentId) {
      return { state: 'unknown', detail: `offer-shaped transcript entry is not attributed to agent ${agentId} in session ${sessionId}` };
    }
    offer = signal === 'offered'
      ? { state: 'offered', detail: 'SubagentHandback was offered to the worker' }
      : { state: 'not-offered', detail: 'the SubagentHandback offer was withdrawn' };
  }
  return offer;
}

export function buildForkEvidence(
  expected: EvidenceExpected,
  input: ForkObservationInput,
  meta: EvidenceMeta,
): EffortEvidenceRecord {
  const entries = input.transcriptPath === null ? null : readTranscriptEntries(input.transcriptPath);
  const assistantEntries = (entries ?? []).filter((entry) => entry.type === 'assistant');

  let reason: string | null = null;
  let complete = false;
  if (entries === null) {
    reason = 'missing-transcript';
  } else if (assistantEntries.length === 0) {
    reason = 'no-assistant-entries';
  } else if (!assistantEntries.every(
    (entry) => entry.agentId === input.agentId && entry.sessionId === input.sessionId,
  )) {
    reason = 'unattributed-entries';
  } else if (input.agentId !== null && lastEntryClosesRun(entries, input.agentId, input.lastAssistantMessage)) {
    complete = true;
  } else {
    reason = 'incomplete-transcript';
  }

  const observed = collectObserved(assistantEntries, complete);
  const status = classifyEvidence(expected, observed);
  if (status === 'mismatch') {
    reason = mismatchReason(expected, observed);
  } else if (status !== 'unverified') {
    reason = null;
  }
  return buildRecord(expected, meta, {
    dispatch_kind: 'fork',
    transcript_path: input.transcriptPath,
    interval: null,
    observed,
    status,
    reason,
  });
}

/**
 * Scan a main transcript for the inline interval opened by the Skill call's
 * tool_result. Returns the main-lane assistant entries inside the interval
 * and the boundary that closed it, or null end when still open. A missing
 * start tool_result yields an empty open interval.
 *
 * `startPosition` bounds the parse to bytes at and after the stored stamp
 * when it still holds for this exact file (same path, dev and inode, no
 * shrink); a missing or stale position falls back to locating the first
 * line mentioning the id by substring and parsing forward from it.
 */
export function findInlineInterval(transcriptPath: string, startToolUseId: string, startPosition?: TranscriptPosition | null): InlineInterval {
  let entries: Iterable<TranscriptEntry>;
  const positioned = startPosition !== undefined && startPosition !== null
    && startPosition.path === transcriptPath
    && positionHolds(startPosition);
  if (positioned) {
    entries = readTranscriptEntriesForward(transcriptPath, startPosition.byte);
  } else {
    // No usable stamp (absent, or bound to another file or a shrunk
    // transcript): locate the start call's line by its id substring and
    // parse forward from that byte.
    const start = firstLineOffsetWith(transcriptPath, startToolUseId);
    entries = start === null ? [] : readTranscriptEntriesForward(transcriptPath, start);
  }
  const intervalEntries: TranscriptEntry[] = [];
  let started = false;
  for (const entry of entries) {
    if (entry.isSidechain === true) continue;
    if (!started) {
      if (
        entry.type === 'user'
        && contentBlocks(entry).some(
          (block) => block.type === 'tool_result' && block.tool_use_id === startToolUseId,
        )
      ) {
        started = true;
      }
      continue;
    }
    if (entry.type === 'assistant') {
      const toolUseId = skillToolUseId(entry);
      if (toolUseId !== null) {
        return { entries: intervalEntries, end: { kind: 'skill_tool_use', tool_use_id: toolUseId } };
      }
      intervalEntries.push(entry);
      continue;
    }
    if (isOperatorPrompt(entry)) {
      const uuid = typeof entry.uuid === 'string' ? entry.uuid : '';
      return { entries: intervalEntries, end: { kind: 'operator_prompt', uuid } };
    }
  }
  return { entries: intervalEntries, end: null };
}

export function buildInlineEvidence(
  expected: EvidenceExpected,
  input: InlineObservationInput,
  meta: EvidenceMeta,
): EffortEvidenceRecord {
  const scanned = findInlineInterval(input.transcriptPath, input.startToolUseId, input.startPosition);
  // The transcript scan decides completeness; a caller-supplied boundary never
  // closes an interval the scan left open, so the record keeps end: null.
  const complete = scanned.end !== null;
  const observed = collectObserved(scanned.entries, complete);
  const status = classifyEvidence(expected, observed);
  const reason = status === 'unverified'
    ? 'interval-open'
    : status === 'mismatch'
      ? mismatchReason(expected, observed)
      : null;
  return buildRecord(expected, meta, {
    dispatch_kind: status === 'no-model-request' ? 'no-model-request' : 'inline',
    transcript_path: input.transcriptPath,
    interval: { start_tool_use_id: input.startToolUseId, end: scanned.end },
    observed,
    status,
    reason,
  });
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

const FORK_WAIT_MS = 5000;
const FORK_POLL_MS = 50;
const PROBE_PIN: EvidenceExpected = { model: '', effort: '' };
const PROBE_META: EvidenceMeta = {
  session_id: '',
  skill: '',
  worker: null,
  handoff_path: null,
  tool_use_id: null,
  agent_id: null,
  source: 'subagentstop',
  supersedes: null
};

/**
 * Poll the child transcript until it classifies as complete (the last
 * attributed entry is the handback result or matches the stop's last
 * message) or the wait expires. A mismatch cannot resolve by waiting, so it
 * stops the poll early. Shared by both fork-completion sites: the
 * SubagentStop hook and the PostToolUse early-stop drain, where a held stop
 * completes through the forked receipt.
 */
export function waitForForkComplete(transcriptPath: string, agentId: string, sessionId: string, lastAssistantMessage: string | null = null, maxWaitMs: number = FORK_WAIT_MS): void {
  const deadline = Date.now() + maxWaitMs;
  for (;;) {
    const probe = buildForkEvidence(PROBE_PIN, {
      kind: 'fork',
      transcriptPath,
      agentId,
      sessionId,
      lastAssistantMessage
    }, PROBE_META);
    if (probe.status !== 'unverified' || probe.reason === 'unattributed-entries') {
      return;
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) return;
    sleepSync(Math.min(FORK_POLL_MS, remaining));
  }
}

export function appendEvidence(record: EffortEvidenceRecord): void {
  const filePath = specPath('orchestrator', 'effort-evidence.jsonl');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.appendFileSync(filePath, JSON.stringify(record) + '\n');
}
