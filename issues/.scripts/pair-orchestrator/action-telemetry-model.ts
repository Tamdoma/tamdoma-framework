#!/usr/bin/env bun

import type { Slot } from './driver-model';

export const ACTION_TELEMETRY_PROTOCOL_V1 = 'orchestrator-action/v1' as const;
export const ACTION_TELEMETRY_PROTOCOL = 'orchestrator-action/v2' as const;

export type ActionTelemetryProtocol = typeof ACTION_TELEMETRY_PROTOCOL_V1 | typeof ACTION_TELEMETRY_PROTOCOL;

export const ACTION_TELEMETRY_DIRECTORY = 'issues/run/orchestrator-telemetry';
export const ACTION_TELEMETRY_FILE_NAME = 'actions.jsonl';
export const ACTION_TELEMETRY_ROLLED_FILE_NAME = 'actions.1.jsonl';

// One rolled file, matching the chunk's retention rule. The diagnostics run store keeps the newest
// N whole run files instead, but that convention needs a run identity per file; this store is a
// single durable stream across runs, so size is the only bound available to it.
export const ACTION_TELEMETRY_ROTATION_BYTES = 4 * 1024 * 1024;

// Both stores write `.jsonl` under `issues/run/`, so a diagnostics assertion needs a way to tell
// a telemetry append apart from the diagnostics append it is actually measuring.
export function isActionTelemetryFilePath(filePath: string): boolean {
  const name = filePath.split(/[\\/]/).pop() ?? '';
  return name === ACTION_TELEMETRY_FILE_NAME || name === ACTION_TELEMETRY_ROLLED_FILE_NAME;
}

export type ActionTelemetryOutcome = 'success' | 'stop';

export type ActionAnomalyKind = 'repeated-full-read' | 'duplicate-child-identity' | 'unexplained-context-growth';

export interface ActionAnomaly {
  kind: ActionAnomalyKind;
  detail: string;
  count: number;
}

export interface ActionTelemetryRecord {
  protocol: ActionTelemetryProtocol;
  targetKey: string;
  actionId: string;
  semanticKey: string;
  slot: Slot;
  runtime: string;
  startedAt: string;
  completedAt: string;
  outcome: ActionTelemetryOutcome;
  outcomeReason: string;
  retryCount: number;
  clearCount: number;
  // Stage 2 of the context rollout: the reset a `per-step` context policy would have taken before
  // this action, recorded under `per-phase` without being executed. Absent when nothing was shadowed.
  shadowClearReason?: string;
  parentSessionId?: string;
  modelCalls?: number;
  toolCalls?: number;
  childSpawnCount?: number;
  childFailureCount?: number;
  compactionCount?: number;
  contextTokenCount?: number;
  outputTokens?: number;
  diffFingerprint?: string;
  // The staffing role this action resolved to, and the concrete model it was routed to. Under the
  // default `shadow` tier the role is recorded and `resolvedModel` stays absent: that pair is what
  // makes a tier flip measurable against its own shadow baseline.
  //
  // The two key names predate the role vocabulary and deliberately keep the old spelling: this
  // protocol parses under exact-key validation, so renaming a key would make every already-written
  // row unparseable. The values carry role names from W7a on, and rows written before it carry the
  // old class names — both parse, because these are open strings rather than a closed enum.
  modelClass?: string;
  modelClassSource?: string;
  resolvedModel?: string;
  boundModel?: string;
  effort?: string;
  dispatchContextTokens?: number;
  // The binary verdict a `*-classify` action settled, and how it was settled — `model` for a
  // dispatched turn, `derived` for one the alignment artifact answered mechanically. Recorded so the
  // round's value stays measurable: without the verdict beside the spend, "does round 2 earn its
  // dispatch?" can only be answered by re-reading every issue's artifacts. Open strings, like
  // `modelClass` beside them, so a later vocabulary does not make written rows unparseable.
  classifyVerdict?: string;
  classifySource?: string;
  anomalies?: readonly ActionAnomaly[];
}

// The `runtime` a record carries when no pane ran it. Not a `RuntimeKind`: the field is an open
// string precisely so a non-pane writer can name itself instead of borrowing a pane's identity.
export const DERIVED_RECORD_RUNTIME = 'lifecycle';

export const ACTION_TELEMETRY_OPTIONAL_COUNTS = [
  'modelCalls',
  'toolCalls',
  'childSpawnCount',
  'childFailureCount',
  'compactionCount',
  'contextTokenCount',
  'outputTokens'
] as const;

export type ActionTelemetryOptionalCount = (typeof ACTION_TELEMETRY_OPTIONAL_COUNTS)[number];

export const USAGE_GROUP_FIELDS = ['target', 'semantic-key', 'slot', 'outcome'] as const;

export type UsageGroupField = (typeof USAGE_GROUP_FIELDS)[number];

export const DEFAULT_USAGE_GROUP_FIELDS: readonly UsageGroupField[] = ['target', 'semantic-key'];

export type UsageReportSums = { readonly [Field in ActionTelemetryOptionalCount]?: number };

export interface UsageReportGroup extends UsageReportSums {
  key: string;
  actions: number;
  successes: number;
  stops: number;
  retryCount: number;
  clearCount: number;
}

export interface UsageReport {
  protocol: typeof ACTION_TELEMETRY_PROTOCOL;
  since?: string;
  groupBy: readonly UsageGroupField[];
  groups: readonly UsageReportGroup[];
  totals: UsageReportGroup;
  anomalies: readonly ActionAnomaly[];
}

function groupFieldValue(record: ActionTelemetryRecord, field: UsageGroupField): string {
  if (field === 'target') return record.targetKey;
  if (field === 'semantic-key') return record.semanticKey;
  return field === 'slot' ? record.slot : record.outcome;
}

function usageReportGroupKey(record: ActionTelemetryRecord, fields: readonly UsageGroupField[]): string {
  return fields.map((field) => groupFieldValue(record, field)).join('|');
}

// A sum is reported only when at least one record in the group carried the field, so an adapter
// that cannot observe a counter leaves it absent in the report rather than contributing a zero.
function sumOptionalCounts(records: readonly ActionTelemetryRecord[]): UsageReportSums {
  return ACTION_TELEMETRY_OPTIONAL_COUNTS.reduce<UsageReportSums>((sums, field) => {
    const present = records.map((record) => record[field]).filter((value): value is number => value !== undefined);
    return present.length === 0 ? sums : { ...sums, [field]: present.reduce((total, value) => total + value, 0) };
  }, {});
}

function usageReportGroup(key: string, records: readonly ActionTelemetryRecord[]): UsageReportGroup {
  return {
    key,
    actions: records.length,
    successes: records.filter((record) => record.outcome === 'success').length,
    stops: records.filter((record) => record.outcome === 'stop').length,
    retryCount: records.reduce((total, record) => total + record.retryCount, 0),
    clearCount: records.reduce((total, record) => total + record.clearCount, 0),
    ...sumOptionalCounts(records)
  };
}

// A durable boundary is an action that advanced the lifecycle phase. Context that keeps growing on
// the same pane after such a boundary, with no clear taken, is the anti-pattern the plan names:
// the pane is carrying a finished phase's context into the next one.
export function detectUnexplainedContextGrowth(records: readonly ActionTelemetryRecord[]): readonly ActionAnomaly[] {
  const paneKey = (record: ActionTelemetryRecord): string => `${record.targetKey}|${record.slot}`;
  const panes = new Map<string, ActionTelemetryRecord[]>();
  records.forEach((record) => {
    const existing = panes.get(paneKey(record));
    if (existing === undefined) panes.set(paneKey(record), [record]);
    else existing.push(record);
  });
  return [...panes.entries()].flatMap(([key, pane]): readonly ActionAnomaly[] => {
    const growth = pane.filter((record, index) => {
      const previous = index === 0 ? undefined : pane[index - 1];
      if (previous?.outcomeReason !== 'phase-progress') return false;
      if (record.clearCount !== 0) return false;
      return (
        previous.contextTokenCount !== undefined &&
        record.contextTokenCount !== undefined &&
        record.contextTokenCount > previous.contextTokenCount
      );
    });
    return growth.length === 0
      ? []
      : [{ kind: 'unexplained-context-growth', detail: key, count: growth.length } as const];
  });
}

function mergeAnomalies(anomalies: readonly ActionAnomaly[]): readonly ActionAnomaly[] {
  const merged = new Map<string, ActionAnomaly>();
  anomalies.forEach((anomaly) => {
    const key = `${anomaly.kind}|${anomaly.detail}`;
    const existing = merged.get(key);
    merged.set(key, existing === undefined ? anomaly : { ...existing, count: existing.count + anomaly.count });
  });
  return [...merged.values()].sort(
    (left, right) => right.count - left.count || left.detail.localeCompare(right.detail)
  );
}

export function summarizeUsageReport(
  records: readonly ActionTelemetryRecord[],
  request: { groupBy: readonly UsageGroupField[]; since?: string }
): UsageReport {
  const since = request.since;
  const selected = since === undefined ? records : records.filter((record) => record.completedAt >= since);
  const keys = [...new Set(selected.map((record) => usageReportGroupKey(record, request.groupBy)))].sort();
  return {
    protocol: ACTION_TELEMETRY_PROTOCOL,
    ...(request.since === undefined ? {} : { since: request.since }),
    groupBy: request.groupBy,
    groups: keys.map((key) =>
      usageReportGroup(
        key,
        selected.filter((record) => usageReportGroupKey(record, request.groupBy) === key)
      )
    ),
    totals: usageReportGroup('all', selected),
    anomalies: mergeAnomalies([
      ...selected.flatMap((record) => record.anomalies ?? []),
      ...detectUnexplainedContextGrowth(selected)
    ])
  };
}
