#!/usr/bin/env bun

// Operational telemetry for one semantic action. Pure observation: nothing here is read by a
// lifecycle or dispatch decision, and every fault degrades to a warning.
//
// What the pane transcript genuinely exposes, and what it does not:
//   - claude records carry `message.content` blocks, so model calls, tool calls, child (`Task`)
//     spawns, child tool-result failures and compaction summaries are all countable inside the
//     window that starts at the dispatched prompt.
//   - pi records carry only `role`, `model` and `usage`; they represent no tool, child or
//     compaction event at all. Those counters are therefore ABSENT for pi rather than zero — a
//     zero would claim the driver looked and saw none.
//   - Child-agent context pressure ("child approaching compaction") is NOT observable here: a
//     child runs in its own session whose records never land in the parent pane transcript. It
//     stays unwired until a child-session registry exists.
//   - Duplicate child identity is detected only within a single action window. Cross-action
//     duplicates are the durable child registry's question, not the transcript's.
//   - Context growth after a durable boundary is a cross-action shape, so it is derived in the
//     report from consecutive records rather than emitted per action.

import type { ActionAnomaly, ActionTelemetryOutcome, ActionTelemetryRecord } from './action-telemetry-model';
import type { ChildActivitySummary } from './child-registry';
import { ACTION_TELEMETRY_PROTOCOL } from './action-telemetry-model';
import type { ActionTelemetryWriteEffects } from './action-telemetry-store';
import { appendActionTelemetryRecord } from './action-telemetry-store';
import { optional } from './command-boundaries';
import type { JsonObject, JsonValue, RuntimeKind, Slot } from './driver-model';
import { normalizedPromptHead, parseJsonLines } from './prompt-templates';
import type { RunStatusRecordKey, RunStatusRecords } from '../lifecycle';
import type { DriveAction } from './reducer-model';

export interface ActionWindowObservation {
  modelCalls: number;
  toolCalls: number;
  childSpawnCount: number;
  childFailureCount: number;
  compactionCount: number;
  anomalies: readonly ActionAnomaly[];
}

function asJsonObject(value: JsonValue | undefined): JsonObject | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : undefined;
}

function asText(value: JsonValue | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

// Deliberately tolerant, unlike the fail-closed codec next door: this reads a third-party stream
// whose unknown block shapes must be skipped, not refused.
function contentBlocks(record: JsonObject): readonly JsonObject[] {
  const content = asJsonObject(record.message)?.content;
  if (!Array.isArray(content)) return [];
  return content.flatMap((entry): readonly JsonObject[] => {
    const block = asJsonObject(entry);
    return block === undefined ? [] : [block];
  });
}

function recordPromptHead(record: JsonObject): string | undefined {
  const message = asJsonObject(record.message);
  if (message === undefined || message.role !== 'user') return undefined;
  const text = Array.isArray(message.content)
    ? contentBlocks(record)
        .flatMap((block): readonly string[] => (block.type === 'text' ? [asText(block.text) ?? ''] : []))
        .join('\n')
    : (asText(message.content) ?? '');
  const head = normalizedPromptHead(text);
  return head.length === 0 ? undefined : head;
}

function repeatedAnomalies(kind: ActionAnomaly['kind'], identities: readonly string[]): readonly ActionAnomaly[] {
  const counts = identities.reduce<Map<string, number>>(
    (tally, identity) => tally.set(identity, (tally.get(identity) ?? 0) + 1),
    new Map()
  );
  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([detail, count]) => ({ kind, detail, count }))
    .sort((left, right) => right.count - left.count || left.detail.localeCompare(right.detail));
}

function fullReadIdentity(block: JsonObject): readonly string[] {
  const input = asJsonObject(block.input);
  if (input === undefined) return [];
  const filePath = asText(input.file_path);
  if (filePath === undefined) return [];
  // A ranged read is a deliberate slice; only a whole-file re-read is the anti-pattern.
  return optional(input, 'offset') === undefined && optional(input, 'limit') === undefined ? [filePath] : [];
}

function childIdentity(block: JsonObject): readonly string[] {
  const input = asJsonObject(block.input);
  if (input === undefined) return [];
  return [`${asText(input.subagent_type) ?? 'unspecified'}|${asText(input.description) ?? ''}`];
}

export function observeClaudeActionWindow(
  raw: string,
  sessionId: string,
  sourcePath: string,
  promptHead: string
): ActionWindowObservation | undefined {
  const records = parseJsonLines(raw, sourcePath).filter((record) => record.sessionId === sessionId);
  const start = records.reduce<number>(
    (found, record, index) => (recordPromptHead(record) === promptHead ? index : found),
    -1
  );
  if (start < 0) return undefined;
  const window = records.slice(start + 1);
  const toolUses = window.flatMap((record) => contentBlocks(record).filter((block) => block.type === 'tool_use'));
  const spawns = toolUses.filter((block) => block.name === 'Task');
  const spawnIds = new Set(spawns.flatMap((block) => (typeof block.id === 'string' ? [block.id] : [])));
  const failures = window
    .flatMap((record) => contentBlocks(record))
    .filter((block) => block.type === 'tool_result' && block.is_error === true)
    .filter((block) => typeof block.tool_use_id === 'string' && spawnIds.has(block.tool_use_id));
  return {
    modelCalls: window.filter((record) => record.type === 'assistant').length,
    toolCalls: toolUses.length,
    childSpawnCount: spawns.length,
    childFailureCount: failures.length,
    compactionCount: window.filter((record) => record.isCompactSummary === true).length,
    anomalies: [
      ...repeatedAnomalies(
        'repeated-full-read',
        toolUses.filter((block) => block.name === 'Read').flatMap(fullReadIdentity)
      ),
      ...repeatedAnomalies('duplicate-child-identity', spawns.flatMap(childIdentity))
    ]
  };
}

export interface ActionTelemetryEffects extends ActionTelemetryWriteEffects {
  warn(message: string): void;
}

export interface ActionTelemetryTranscript {
  sourcePath: string;
  raw: string;
}

export interface ActionTelemetryUsage {
  contextTokenCount: number;
  outputTokens?: number;
}

export interface ActionTelemetryRequest {
  execRoot: string;
  targetKey: string;
  actionId: string;
  semanticKey: string;
  slot: Slot;
  runtime: RuntimeKind;
  sessionId: string;
  promptHead: string;
  startedAt: string;
  completedAt: string;
  outcome: ActionTelemetryOutcome;
  outcomeReason: string;
  retryCount: number;
  clearCount: number;
  shadowClearReason?: string;
  // The resolved staffing role and its provenance, always; the concrete model only when the
  // active rollout tier actually routed the action.
  modelClass?: string;
  modelClassSource?: string;
  resolvedModel?: string;
  boundModel?: string;
  effort?: string;
  classifyVerdict?: string;
  classifySource?: string;
  diffFingerprint: string;
  // The caller already reads the pane transcript and its usage for the context ceiling and the
  // token ledger, so both arrive as thunks rather than being parsed a second time here.
  readTranscript: () => Promise<ActionTelemetryTranscript | undefined>;
  readUsage: () => Promise<ActionTelemetryUsage | undefined>;
  // The durable child registry, where the dispatched step keeps one. It observes every runtime and
  // every action window, so where it answers it outranks the transcript-only counts below.
  readChildActivity: () => Promise<ChildActivitySummary | undefined>;
  effects: ActionTelemetryEffects;
  // Narration stays the caller's concern: the driver loop owns the operational channel, and this
  // module owning it would put the whole diagnostics rendering chain behind an instrumentation write.
  narrate: (reason: string) => void;
}

const CLASSIFY_RECORD_KEYS: Readonly<Partial<Record<DriveAction['semanticKey'], RunStatusRecordKey>>> = {
  unified_escalation_classify: 'unified.escalation.classify',
  planning_rebuttal_round2_classify: 'planning.rebuttal.round2.classify',
  implementation_rebuttal_round1_classify: 'implementation.rebuttal.round1.classify',
  implementation_rebuttal_round2_classify: 'implementation.rebuttal.round2.classify'
};

export function modelClassificationFields(
  action: DriveAction,
  records: RunStatusRecords,
  successful: boolean
): Pick<ActionTelemetryRequest, 'classifyVerdict' | 'classifySource'> {
  if (!successful) return {};
  const recordKey = CLASSIFY_RECORD_KEYS[action.semanticKey];
  const verdict = recordKey === undefined ? undefined : records[recordKey];
  return verdict === undefined ? {} : { classifyVerdict: verdict, classifySource: 'model' };
}

// The registry counts what actually happened to child identities across every runtime; the
// transcript counts what one claude pane represented inside one window. Where both answer, the
// registry wins, and the transcript's remaining counters still ride along.
function childCounts(
  observation: ActionWindowObservation | undefined,
  activity: ChildActivitySummary | undefined
): { childSpawnCount?: number; childFailureCount?: number } {
  if (activity !== undefined) return { childSpawnCount: activity.spawnCount, childFailureCount: activity.failureCount };
  return observation === undefined
    ? {}
    : { childSpawnCount: observation.childSpawnCount, childFailureCount: observation.childFailureCount };
}

// The class is recorded on every routable action; the concrete model only once a tier actually
// routes it. A record carrying a class and no model is the shadow baseline the tier flip is measured
// against, so the two must never be collapsed into one field.
function modelFields(
  request: ActionTelemetryRequest
): Pick<ActionTelemetryRecord, 'modelClass' | 'modelClassSource' | 'resolvedModel' | 'boundModel' | 'effort'> {
  return {
    ...(request.modelClass === undefined ? {} : { modelClass: request.modelClass }),
    ...(request.modelClassSource === undefined ? {} : { modelClassSource: request.modelClassSource }),
    ...(request.resolvedModel === undefined ? {} : { resolvedModel: request.resolvedModel }),
    ...(request.boundModel === undefined ? {} : { boundModel: request.boundModel }),
    ...(request.effort === undefined ? {} : { effort: request.effort })
  };
}

function telemetryRecord(
  request: ActionTelemetryRequest,
  source: ActionTelemetryTranscript | undefined,
  usage: ActionTelemetryUsage | undefined,
  activity: ChildActivitySummary | undefined
): ActionTelemetryRecord {
  const observation =
    source === undefined || request.runtime !== 'claude'
      ? undefined
      : observeClaudeActionWindow(source.raw, request.sessionId, source.sourcePath, request.promptHead);
  return {
    protocol: ACTION_TELEMETRY_PROTOCOL,
    targetKey: request.targetKey,
    actionId: request.actionId,
    semanticKey: request.semanticKey,
    slot: request.slot,
    runtime: request.runtime,
    startedAt: request.startedAt,
    completedAt: request.completedAt,
    outcome: request.outcome,
    outcomeReason: request.outcomeReason,
    retryCount: request.retryCount,
    clearCount: request.clearCount,
    ...(request.shadowClearReason === undefined ? {} : { shadowClearReason: request.shadowClearReason }),
    ...modelFields(request),
    ...(request.classifyVerdict === undefined ? {} : { classifyVerdict: request.classifyVerdict }),
    ...(request.classifySource === undefined ? {} : { classifySource: request.classifySource }),
    parentSessionId: request.sessionId,
    ...(observation === undefined
      ? {}
      : {
          modelCalls: observation.modelCalls,
          toolCalls: observation.toolCalls,
          compactionCount: observation.compactionCount
        }),
    ...childCounts(observation, activity),
    ...(usage === undefined ? {} : { ...usage, dispatchContextTokens: usage.contextTokenCount }),
    diffFingerprint: request.diffFingerprint,
    ...(observation === undefined || observation.anomalies.length === 0 ? {} : { anomalies: observation.anomalies })
  };
}

function narrateAnomalies(request: ActionTelemetryRequest, record: ActionTelemetryRecord): void {
  (record.anomalies ?? []).forEach((anomaly) => {
    request.narrate(`${request.actionId} ${anomaly.kind} x${anomaly.count} (${anomaly.detail})`);
  });
}

export async function emitActionTelemetry(request: ActionTelemetryRequest): Promise<void> {
  try {
    const source = await request.readTranscript();
    const record = telemetryRecord(request, source, await request.readUsage(), await request.readChildActivity());
    await appendActionTelemetryRecord({ execRoot: request.execRoot, record, effects: request.effects });
    narrateAnomalies(request, record);
  } catch (error) {
    request.effects.warn(
      JSON.stringify({
        event: 'pair-orchestrator-action-telemetry-write-failed',
        targetKey: request.targetKey,
        actionId: request.actionId,
        slot: request.slot,
        runtime: request.runtime,
        message: error instanceof Error ? error.message : String(error)
      })
    );
  }
}
