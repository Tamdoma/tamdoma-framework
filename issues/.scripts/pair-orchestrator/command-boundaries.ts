#!/usr/bin/env bun

import type { CommandFailureClass, JsonObject, JsonValue, RuntimeKind } from './driver-model';
import { RECOVERY_TEMPLATE_PLACEHOLDER } from './driver-model';
import type { HandoverContender } from './session-lock-contract';

export const CONSUMED_CONFIG_KEYS = [
  { key: 'enabled', purpose: 'durable watch-loop kill switch' },
  { key: 'rebuttal_rounds', purpose: 'round-2 artifact interpretation' },
  { key: 'gates.implementation_synth', purpose: 'conditional faithful-synthesis authorization' },
  { key: 'gates.merge', purpose: 'merge release notice or auto-drain policy' },
  { key: 'prompts', purpose: 'semantic prompt templates' },
  { key: 'grammar', purpose: 'runtime invocation, clear, and model/effort switch commands' },
  { key: 'steps', purpose: 'per-step, per-slot model role and effort overrides' },
  { key: 'model_roles', purpose: 'per-runtime role to model-and-effort binding' },
  { key: 'model_routing', purpose: 'shadow | implementer | consultant | all rollout tier' },
  { key: 'context_ceiling', purpose: 'per-runtime context ceilings' },
  { key: 'context_policy', purpose: 'per-step | per-phase | ceiling-only context reset cadence' },
  { key: 'c_fix_loop_cap', purpose: 'per-driver-run repair cap' }
] as const;

export const TEMPLATE_PLACEHOLDERS = ['skill', 'phase_folder', 'slot', 'target_path'] as const;

// The switch grammars carry exactly one value each: the concrete model the role resolved to, and
// the reasoning effort the step asked for. They are not prompt templates and share no placeholders
// with them, so a `{skill}` in a switch command is a config error rather than a silent no-op.
export const GRAMMAR_SWITCH_PLACEHOLDERS = {
  model_command: 'model',
  effort_command: 'effort'
} as const;

export type TemplatePlaceholder = (typeof TEMPLATE_PLACEHOLDERS)[number];

export const RECOVERY_TEMPLATE_PLACEHOLDERS = [...TEMPLATE_PLACEHOLDERS, RECOVERY_TEMPLATE_PLACEHOLDER] as const;

export const REFUSAL_CLASSES = [
  'snapshot-envelope',
  'missing-layout-entry',
  'extra-pane',
  'pair-count',
  'unknown-runtime',
  'mixed-repo',
  'workspace-mismatch',
  'stacked-layout',
  'ambiguous-geometry',
  'invalid-tab-label',
  'no-binding',
  'ambiguous-binding',
  'series-root-tab',
  'grammar-missing',
  'model-role-missing',
  'model-escalation-missing',
  'skill-missing',
  'slot-marker-missing',
  'slot-grammar-slotless',
  'pair-slot-swapped',
  'run-status-absent',
  'run-status-malformed',
  'transcript-model',
  'pair-record-incompatible',
  'pair-identity-changed',
  'focused-pane',
  'stage-join',
  'stale-action',
  'context-boundary',
  'malformed-boundary',
  'c-fix-cap',
  'pane-envelope',
  'pair-structure',
  'pair-duplicate-claim',
  'pair-unbound',
  'pair-evidence-absent',
  'driver-live',
  'bind-evidence-missing'
] as const;

export type RefusalClass = (typeof REFUSAL_CLASSES)[number];

export class OrchestratorRefusalError extends Error {
  readonly reason: RefusalClass;
  readonly details: Readonly<Record<string, string | number>>;
  readonly commandFailure: CommandExecutionError | null;

  constructor(
    reason: RefusalClass,
    message: string,
    details: Readonly<Record<string, string | number>> = {},
    commandFailure: CommandExecutionError | null = null
  ) {
    super(message);
    this.name = 'OrchestratorRefusalError';
    this.reason = reason;
    this.details = details;
    this.commandFailure = commandFailure;
  }
}

export function requireOrchestratorRefusal(error: unknown): void {
  if (!(error instanceof OrchestratorRefusalError)) throw error;
}

export class BoundaryParseError extends Error {
  readonly boundary: string;
  readonly source: string;

  constructor(boundary: string, source: string, message: string) {
    super(`${boundary} boundary error at ${source}: ${message}`);
    this.name = 'BoundaryParseError';
    this.boundary = boundary;
    this.source = source;
  }
}

export function refuse(
  reason: RefusalClass,
  message: string,
  details: Readonly<Record<string, string | number>> = {},
  commandFailure: CommandExecutionError | null = null
): never {
  throw new OrchestratorRefusalError(reason, message, details, commandFailure);
}

export function parseJson(raw: string, source: string): JsonValue {
  try {
    return JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError('JSON', source, error.message);
    throw error;
  }
}

export function asObject(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new BoundaryParseError('JSON', field, 'expected an object');
  }
  return value;
}

export function asArray(value: JsonValue, field: string): JsonValue[] {
  if (!Array.isArray(value)) throw new BoundaryParseError('JSON', field, 'expected an array');
  return value;
}

export function asString(value: JsonValue, field: string): string {
  if (typeof value !== 'string') throw new BoundaryParseError('JSON', field, 'expected a string');
  return value;
}

export function asNumber(value: JsonValue, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new BoundaryParseError('JSON', field, 'expected a finite number');
  }
  return value;
}

export function asBoolean(value: JsonValue, field: string): boolean {
  if (typeof value !== 'boolean') throw new BoundaryParseError('JSON', field, 'expected a boolean');
  return value;
}

export function required(record: JsonObject, key: string, field: string): JsonValue {
  const value = record[key];
  if (value === undefined) throw new BoundaryParseError('JSON', field, `missing ${key}`);
  return value;
}

export function optional(record: JsonObject, key: string): JsonValue | undefined {
  return record[key];
}

export function parseHandoverContender(value: JsonValue, source: string): HandoverContender {
  const record = asObject(value, source);
  assertExactKeys(record, ['sessionId', 'pid', 'startedAt', 'workspaceId', 'paneId'], source);
  const pid = asNumber(required(record, 'pid', source), `${source}.pid`);
  if (!Number.isInteger(pid) || pid <= 0) throw new BoundaryParseError('handover', source, `invalid pid ${pid}`);
  return {
    sessionId: asString(required(record, 'sessionId', source), `${source}.sessionId`),
    pid,
    startedAt: asString(required(record, 'startedAt', source), `${source}.startedAt`),
    workspaceId: asString(required(record, 'workspaceId', source), `${source}.workspaceId`),
    paneId: asString(required(record, 'paneId', source), `${source}.paneId`)
  };
}

export function assertExactKeys(record: JsonObject, keys: readonly string[], field: string): void {
  const unexpected = Object.keys(record).filter((key) => !keys.includes(key));
  if (unexpected.length > 0) {
    throw new BoundaryParseError('JSON', field, `unexpected key(s): ${unexpected.join(', ')}`);
  }
}

export function assertOneOf<T extends string>(value: string, values: readonly T[], field: string): T {
  if (values.includes(value as T)) return value as T;
  throw new BoundaryParseError('JSON', field, `expected one of ${values.join(', ')}, got ${JSON.stringify(value)}`);
}

export interface SnapshotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SnapshotAgent {
  agent: string;
  sessionId: string;
  status: AgentStatus;
  cwd: string;
  paneId: string;
  tabId: string;
  workspaceId: string;
  revision: number;
  stateChangeSeq: number;
}

export interface SnapshotLayoutPane {
  paneId: string;
  rect: SnapshotRect;
}

export interface SnapshotLayout {
  tabId: string;
  workspaceId: string;
  panes: readonly SnapshotLayoutPane[];
}

export interface SnapshotTab {
  tabId: string;
  workspaceId: string;
  label: string;
}

export interface SessionSnapshot {
  id: string;
  agents: readonly SnapshotAgent[];
  layouts: readonly SnapshotLayout[];
  tabs: readonly SnapshotTab[];
  paneIds: readonly string[];
  protocol: number;
  version: string;
}

export function selectSnapshotSession(snapshot: SessionSnapshot, workspaceId: string, paneId: string): string {
  const candidates = snapshot.agents.filter((agent) => agent.workspaceId === workspaceId && agent.paneId === paneId);
  if (candidates.length !== 1) {
    throw new BoundaryParseError(
      'snapshot',
      'agent_session',
      `expected one current session for ${JSON.stringify({ workspaceId, paneId })}, found ${candidates.length}`
    );
  }
  return candidates[0].sessionId;
}

export interface PaneListEntry {
  paneId: string;
  tabId: string;
  workspaceId: string;
  cwd: string;
  runtime?: RuntimeKind;
  sessionId?: string;
  status: AgentStatus;
}

export interface PaneLayoutObservation {
  tabId: string;
  workspaceId: string;
  panes: readonly SnapshotLayoutPane[];
}

export type AgentStatus = 'idle' | 'working' | 'blocked' | 'done' | 'unknown';

export const AGENT_STATUSES: readonly AgentStatus[] = ['idle', 'working', 'blocked', 'done', 'unknown'];

export function parseSnapshotAgent(value: JsonValue, index: number): SnapshotAgent | null {
  const field = `snapshot.agents[${index}]`;
  const record = asObject(value, field);
  const sessionValue = optional(record, 'agent_session');
  // An agent without a registered session is a mid-registration transient (a just-launched
  // runtime reports status before its session lands); it is not adoptable yet, so drop it
  // from the snapshot instead of refusing — pair-count containment handles the short pair.
  if (sessionValue === undefined) return null;
  const session = asObject(sessionValue, `${field}.agent_session`);
  const sessionIdValue = optional(session, 'value');
  if (sessionIdValue === undefined) return null;
  return {
    agent: asString(required(record, 'agent', field), `${field}.agent`),
    sessionId: asString(sessionIdValue, `${field}.agent_session.value`),
    status: assertOneOf(
      asString(required(record, 'agent_status', field), `${field}.agent_status`),
      AGENT_STATUSES,
      `${field}.agent_status`
    ),
    cwd: asString(required(record, 'cwd', field), `${field}.cwd`),
    paneId: asString(required(record, 'pane_id', field), `${field}.pane_id`),
    tabId: asString(required(record, 'tab_id', field), `${field}.tab_id`),
    workspaceId: asString(required(record, 'workspace_id', field), `${field}.workspace_id`),
    revision: asNumber(required(record, 'revision', field), `${field}.revision`),
    stateChangeSeq: asNumber(required(record, 'state_change_seq', field), `${field}.state_change_seq`)
  };
}

export function parseSnapshotRect(value: JsonValue, field: string): SnapshotRect {
  const record = asObject(value, field);
  return {
    x: asNumber(required(record, 'x', field), `${field}.x`),
    y: asNumber(required(record, 'y', field), `${field}.y`),
    width: asNumber(required(record, 'width', field), `${field}.width`),
    height: asNumber(required(record, 'height', field), `${field}.height`)
  };
}

export interface CommandRequest {
  command: string;
  args: readonly string[];
  cwd: string;
  timeoutMs: number;
  signal?: AbortSignal;
}

export class CommandExecutionError extends Error {
  readonly request: CommandRequest;
  readonly failureClass: CommandFailureClass;
  readonly exitStatus: number | null;
  readonly stdout: string;
  readonly stderr: string;

  constructor(
    ...[request, failureClass, exitStatus, stdout, stderr, reason]: [
      CommandRequest,
      CommandFailureClass,
      number | null,
      string,
      string,
      string
    ]
  ) {
    super(
      `${reason}: ${JSON.stringify({ command: request.command, args: request.args, cwd: request.cwd, timeoutMs: request.timeoutMs, exitStatus, stdout, stderr })}`
    );
    this.name = 'CommandExecutionError';
    this.request = request;
    this.failureClass = failureClass;
    this.exitStatus = exitStatus;
    this.stdout = stdout;
    this.stderr = stderr;
  }
}
