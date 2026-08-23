import type { JsonObject, JsonValue } from './liveness-model';
import type {
  ContextMetric,
  HandoffBase,
  HandoffBridgeState,
  RotationState,
  VerifiedHandoff
} from './session-rotation-model';

class BoundaryParseError extends Error {
  constructor(source: string, message: string) {
    super(`session-handoff boundary error at ${source}: ${message}`);
    this.name = 'BoundaryParseError';
  }
}

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function assertBoundaryError(action: () => void, message: string): void {
  try {
    action();
  } catch (error) {
    if (error instanceof BoundaryParseError) return;
    throw error;
  }
  throw new Error(message);
}

function parseJson(raw: string, source: string): JsonValue {
  try {
    return JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError(source, error.message);
    throw error;
  }
}

function asNullableString(value: JsonValue, source: string): string | null {
  if (value === null) return null;
  return asString(value, source);
}

function asNumber(value: JsonValue, source: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new BoundaryParseError(source, 'expected a finite number');
  return value;
}

function asObject(value: JsonValue, source: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new BoundaryParseError(source, 'expected an object');
  return value;
}

function asString(value: JsonValue, source: string): string {
  if (typeof value !== 'string' || value.length === 0)
    throw new BoundaryParseError(source, 'expected a non-empty string');
  return value;
}

function required(record: JsonObject, key: string, source: string): JsonValue {
  const value = record[key];
  if (value === undefined) throw new BoundaryParseError(source, `missing ${key}`);
  return value;
}

function assertExactKeys(record: JsonObject, keys: readonly string[], source: string): void {
  const unexpected = Object.keys(record).filter((key) => !keys.includes(key));
  if (unexpected.length > 0) throw new BoundaryParseError(source, `unexpected key(s): ${unexpected.join(', ')}`);
  const missing = keys.filter((key) => record[key] === undefined);
  if (missing.length > 0) throw new BoundaryParseError(source, `missing key(s): ${missing.join(', ')}`);
}

function assertIsoDate(value: string, source: string): string {
  if (!Number.isFinite(Date.parse(value))) throw new BoundaryParseError(source, 'expected an ISO date');
  return value;
}

function parseHandoffBase(record: JsonObject, source: string): HandoffBase {
  const held = record['held_evaluations'];
  return {
    baselineHead: asString(required(record, 'baseline_head', source), `${source}.baseline_head`),
    // held_evaluations tolerated absent: handoff states persisted before the delivery-stage
    // hold-escalation counter existed carry no count, and zero is exactly their meaning.
    heldEvaluations: held === undefined ? 0 : asNumber(held, `${source}.held_evaluations`),
    deadlineAt: assertIsoDate(
      asString(required(record, 'deadline_at', source), `${source}.deadline_at`),
      `${source}.deadline_at`
    ),
    expectedPath: asString(required(record, 'expected_path', source), `${source}.expected_path`),
    predecessorPath: asNullableString(required(record, 'predecessor_path', source), `${source}.predecessor_path`),
    requestedAt: assertIsoDate(
      asString(required(record, 'requested_at', source), `${source}.requested_at`),
      `${source}.requested_at`
    ),
    sourcePaneId: asString(required(record, 'source_pane_id', source), `${source}.source_pane_id`),
    sourceSessionId: asString(required(record, 'source_session_id', source), `${source}.source_session_id`)
  };
}

function parseVerifiedHandoff(record: JsonObject, source: string): VerifiedHandoff {
  return {
    ...parseHandoffBase(record, source),
    addingCommit: asString(required(record, 'adding_commit', source), `${source}.adding_commit`),
    observedHead: asString(required(record, 'observed_head', source), `${source}.observed_head`),
    verifiedAt: assertIsoDate(
      asString(required(record, 'verified_at', source), `${source}.verified_at`),
      `${source}.verified_at`
    )
  };
}

function parseFailedRotation(record: JsonObject, source: string): Extract<RotationState, { kind: 'failed' }> {
  assertExactKeys(
    record,
    ['kind', 'source_session_id', 'baseline_head', 'expected_path', 'observed_head', 'reason', 'failed_at'],
    source
  );
  return {
    kind: 'failed',
    sourceSessionId: asString(required(record, 'source_session_id', source), `${source}.source_session_id`),
    baselineHead: asString(required(record, 'baseline_head', source), `${source}.baseline_head`),
    expectedPath: asString(required(record, 'expected_path', source), `${source}.expected_path`),
    observedHead: asNullableString(required(record, 'observed_head', source), `${source}.observed_head`),
    reason: asString(required(record, 'reason', source), `${source}.reason`),
    failedAt: assertIsoDate(
      asString(required(record, 'failed_at', source), `${source}.failed_at`),
      `${source}.failed_at`
    )
  };
}

export function parseRotation(value: JsonValue, source: string): RotationState {
  const record = asObject(value, source);
  const kind = asString(required(record, 'kind', source), `${source}.kind`);
  const baseKeys = [
    'kind',
    'source_session_id',
    'source_pane_id',
    'baseline_head',
    'predecessor_path',
    'expected_path',
    'requested_at',
    'deadline_at',
    ...(record['held_evaluations'] === undefined ? [] : ['held_evaluations'])
  ];
  const verifiedKeys = [...baseKeys, 'adding_commit', 'observed_head', 'verified_at'];
  if (kind === 'monitoring') {
    // held_evaluations tolerated absent: monitoring states persisted before the hold-escalation
    // counter existed carry no count, and a fresh count of zero is exactly their meaning.
    const held = record['held_evaluations'];
    assertExactKeys(
      record,
      held === undefined ? ['kind', 'session_id'] : ['kind', 'session_id', 'held_evaluations'],
      source
    );
    return {
      kind,
      sessionId: asNullableString(required(record, 'session_id', source), `${source}.session_id`),
      heldEvaluations: held === undefined ? 0 : asNumber(held, `${source}.held_evaluations`)
    };
  }
  if (kind === 'handoff-requested') {
    assertExactKeys(record, baseKeys, source);
    return { kind, ...parseHandoffBase(record, source) };
  }
  if (kind === 'handoff-verified') {
    assertExactKeys(record, verifiedKeys, source);
    return { kind, ...parseVerifiedHandoff(record, source) };
  }
  if (kind === 'clear-requested') {
    assertExactKeys(record, [...verifiedKeys, 'clear_command', 'clear_requested_at'], source);
    return {
      kind,
      ...parseVerifiedHandoff(record, source),
      clearCommand: asString(required(record, 'clear_command', source), `${source}.clear_command`),
      clearRequestedAt: assertIsoDate(
        asString(required(record, 'clear_requested_at', source), `${source}.clear_requested_at`),
        `${source}.clear_requested_at`
      )
    };
  }
  if (kind === 'resume-requested') {
    assertExactKeys(
      record,
      [...verifiedKeys, 'clear_command', 'clear_requested_at', 'replacement_session_id', 'resume_requested_at'],
      source
    );
    return {
      kind,
      ...parseVerifiedHandoff(record, source),
      clearCommand: asString(required(record, 'clear_command', source), `${source}.clear_command`),
      clearRequestedAt: assertIsoDate(
        asString(required(record, 'clear_requested_at', source), `${source}.clear_requested_at`),
        `${source}.clear_requested_at`
      ),
      replacementSessionId: asString(
        required(record, 'replacement_session_id', source),
        `${source}.replacement_session_id`
      ),
      resumeRequestedAt: assertIsoDate(
        asString(required(record, 'resume_requested_at', source), `${source}.resume_requested_at`),
        `${source}.resume_requested_at`
      )
    };
  }
  if (kind !== 'failed') throw new BoundaryParseError(source, `unexpected rotation kind ${JSON.stringify(kind)}`);
  return parseFailedRotation(record, source);
}

export function parseHandoffBridge(value: JsonValue | undefined, source: string): HandoffBridgeState {
  if (value === undefined) return { rotation: { kind: 'monitoring', sessionId: null, heldEvaluations: 0 } };
  const record = asObject(value, source);
  assertExactKeys(record, ['rotation'], source);
  return {
    rotation: parseRotation(required(record, 'rotation', source), `${source}.rotation`)
  };
}

function renderHandoffBase(state: HandoffBase): JsonObject {
  return {
    source_session_id: state.sourceSessionId,
    source_pane_id: state.sourcePaneId,
    baseline_head: state.baselineHead,
    predecessor_path: state.predecessorPath,
    expected_path: state.expectedPath,
    requested_at: state.requestedAt,
    deadline_at: state.deadlineAt,
    held_evaluations: state.heldEvaluations
  };
}

function renderVerifiedHandoff(state: VerifiedHandoff): JsonObject {
  return {
    ...renderHandoffBase(state),
    adding_commit: state.addingCommit,
    observed_head: state.observedHead,
    verified_at: state.verifiedAt
  };
}

export function renderRotation(state: RotationState): JsonObject {
  if (state.kind === 'monitoring')
    return { kind: state.kind, session_id: state.sessionId, held_evaluations: state.heldEvaluations };
  if (state.kind === 'handoff-requested') return { kind: state.kind, ...renderHandoffBase(state) };
  if (state.kind === 'handoff-verified') return { kind: state.kind, ...renderVerifiedHandoff(state) };
  if (state.kind === 'clear-requested') {
    return {
      kind: state.kind,
      ...renderVerifiedHandoff(state),
      clear_command: state.clearCommand,
      clear_requested_at: state.clearRequestedAt
    };
  }
  if (state.kind === 'resume-requested') {
    return {
      kind: state.kind,
      ...renderVerifiedHandoff(state),
      clear_command: state.clearCommand,
      clear_requested_at: state.clearRequestedAt,
      replacement_session_id: state.replacementSessionId,
      resume_requested_at: state.resumeRequestedAt
    };
  }
  return {
    kind: state.kind,
    source_session_id: state.sourceSessionId,
    baseline_head: state.baselineHead,
    expected_path: state.expectedPath,
    observed_head: state.observedHead,
    reason: state.reason,
    failed_at: state.failedAt
  };
}

export function renderHandoffBridge(state: HandoffBridgeState): JsonObject {
  return { rotation: renderRotation(state.rotation) };
}

export function parseStatuslineMetric(
  raw: string,
  updatedAt: string,
  source = 'statusline stdin'
): ContextMetric | null {
  const record = asObject(parseJson(raw, source), source);
  const sessionId = asString(required(record, 'session_id', source), `${source}.session_id`);
  const context = asObject(required(record, 'context_window', source), `${source}.context_window`);
  const usedValue = required(context, 'used_percentage', `${source}.context_window`);
  const totalInputTokens = asNumber(
    required(context, 'total_input_tokens', `${source}.context_window`),
    `${source}.context_window.total_input_tokens`
  );
  const totalOutputTokens = asNumber(
    required(context, 'total_output_tokens', `${source}.context_window`),
    `${source}.context_window.total_output_tokens`
  );
  const contextWindowSize = asNumber(
    required(context, 'context_window_size', `${source}.context_window`),
    `${source}.context_window.context_window_size`
  );
  if (totalInputTokens < 0 || totalOutputTokens < 0)
    throw new BoundaryParseError(source, 'token totals must be non-negative');
  if (contextWindowSize <= 0) throw new BoundaryParseError(source, 'context_window_size must be positive');
  if (usedValue === null) return null;
  const usedPercentage = asNumber(usedValue, `${source}.context_window.used_percentage`);
  if (usedPercentage < 0 || usedPercentage > 100)
    throw new BoundaryParseError(source, 'used_percentage must be between 0 and 100');
  return {
    sessionId,
    contextWindow: { totalInputTokens, totalOutputTokens, usedPercentage, contextWindowSize },
    updatedAt: assertIsoDate(updatedAt, `${source}.updated_at`)
  };
}
