/**
 * EFFORT EVIDENCE - transcript observation and record builder
 *
 * Resolves fork and inline transcript evidence into effort-evidence/v1
 * records. Fork completeness: the child transcript exists, every assistant
 * entry carries the dispatch's agentId and sessionId, and the last assistant
 * entry ended with stop_reason end_turn. Inline intervals run from the
 * tool_result of the dispatch's Skill call to the next Skill tool_use or a
 * real operator prompt; user tool_result records never close them.
 * Classification itself lives in effort-guard.ts (classifyEvidence).
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { specPath } from './paths';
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
  hookEffortLevel: string | null;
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
    hook_effort_level: string | null;
    host_versions: string[];
    assistant_messages: number;
  };
  status: EvidenceStatus;
  reason: string | null;
  source: EvidenceSource;
  supersedes: string | null;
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
}

export interface InlineInterval {
  entries: TranscriptEntry[];
  end: IntervalEnd | null;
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

/** Latest `version` stamp in a transcript, scanning back to front; null when unreadable or unstamped. */
export function latestVersionStamp(transcriptPath: string): string | null {
  const entries = readTranscriptEntries(transcriptPath);
  if (entries === null) return null;
  for (let i = entries.length - 1; i >= 0; i--) {
    const version = entries[i].version;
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

function collectObserved(entries: TranscriptEntry[], hookEffortLevel: string | null, complete: boolean): EvidenceObserved {
  const models: string[] = [];
  const efforts: string[] = [];
  const hostVersions: string[] = [];
  for (const entry of entries) {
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
    hookEffortLevel,
    hostVersions,
    complete,
    assistantMessages: entries.length,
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
  return 'hook-effort-mismatch';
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
      hook_effort_level: fields.observed.hookEffortLevel,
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
function isHandbackResult(entry: TranscriptEntry, entries: TranscriptEntry[], index: number): boolean {
  if (entry.type !== 'user') return false;
  const result = entry.toolUseResult;
  const succeeded = typeof result === 'object' && result !== null && !Array.isArray(result)
    && (result as Record<string, unknown>).success === true;
  if (!succeeded || entry.toolEndsTurn !== true) return false;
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

// One scan of a worker's attributed transcript entries for the legacy
// terminal evidence a pre-ledger replay needs: every async Agent launch and
// background Bash launch it recorded (reported by name), plus the first
// successful SubagentHandback message. A transcript ending on the handback
// result with no launches is terminal evidence for a pre-ledger record.
export function inspectWorkerTranscript(
  transcriptPath: string,
  agentId: string,
  sessionId: string,
): { launches: string[]; handbackMessage: string | null } {
  const entries = readTranscriptEntries(transcriptPath) ?? [];
  const launches: string[] = [];
  let handbackMessage: string | null = null;
  for (const entry of entries) {
    if (entry.agentId !== agentId || entry.sessionId !== sessionId) continue;
    for (const block of contentBlocks(entry)) {
      if (block.type !== 'tool_use') continue;
      const input = block.input;
      const background = input !== null && typeof input === 'object' && !Array.isArray(input)
        && Boolean((input as Record<string, unknown>).run_in_background);
      if (block.name === 'Agent' && background) {
        launches.push(`Agent child ${typeof block.id === 'string' ? block.id : 'unknown'}`);
      }
      if (block.name === 'Bash' && background) {
        const taskId = typeof (input as Record<string, unknown>).taskId === 'string'
          ? (input as Record<string, unknown>).taskId
          : typeof block.id === 'string' ? block.id : 'unknown';
        launches.push(`Bash background task ${taskId}`);
      }
      if (block.name === 'SubagentHandback' && typeof block.id === 'string') {
        for (const result of entries) {
          if (result.agentId !== agentId || result.sessionId !== sessionId) continue;
          if (result.type !== 'user' || toolResultToolUseId(result) !== block.id) continue;
          const succeeded = typeof result.toolUseResult === 'object' && result.toolUseResult !== null && !Array.isArray(result.toolUseResult)
            && (result.toolUseResult as Record<string, unknown>).success === true;
          if (succeeded && result.toolEndsTurn === true && handbackMessage === null) {
            const message = (input as Record<string, unknown>)?.message;
            handbackMessage = typeof message === 'string' ? message : '';
          }
        }
      }
    }
  }
  return { launches, handbackMessage };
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

  const observed = collectObserved(assistantEntries, input.hookEffortLevel, complete);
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
 */
export function findInlineInterval(transcriptPath: string, startToolUseId: string): InlineInterval {
  const entries = readTranscriptEntries(transcriptPath) ?? [];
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
  const scanned = findInlineInterval(input.transcriptPath, input.startToolUseId);
  // The transcript scan decides completeness; a caller-supplied boundary never
  // closes an interval the scan left open, so the record keeps end: null.
  const complete = scanned.end !== null;
  const observed = collectObserved(scanned.entries, null, complete);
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
      hookEffortLevel: null,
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
