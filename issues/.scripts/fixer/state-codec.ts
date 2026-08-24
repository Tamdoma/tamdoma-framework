#!/usr/bin/env bun

import {
  FIXER_STATE_PROTOCOL,
  type FixerHandoffRequest,
  type FixerPaneState,
  type FixerQueuedNotification,
  type FixerRestartStage,
  type FixerStallState,
  type FixerState
} from './state-model';

export { FIXER_STATE_PROTOCOL } from './state-model';
export type {
  FixerHandoffRequest,
  FixerPaneState,
  FixerQueuedNotification,
  FixerRestartStage,
  FixerStallState,
  FixerState
} from './state-model';

type JsonPrimitive = boolean | null | number | string;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
type JsonRecord = { [key: string]: JsonValue };

interface StateField {
  label: string;
  field: string;
}

export class FixerStateError extends Error {
  readonly label: string;

  constructor(label: string, detail: string) {
    super(`Expected ${label} ${detail}`);
    this.name = 'FixerStateError';
    this.label = label;
  }
}

function asRecord(value: JsonValue, label: string, field: string): JsonRecord {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) return value;
  throw new FixerStateError(label, `${field} to be a mapping`);
}

function assertExactFields(record: JsonRecord, allowed: readonly string[], context: StateField): void {
  const unexpected = Object.keys(record).find((key) => !allowed.includes(key));
  if (unexpected !== undefined)
    throw new FixerStateError(
      context.label,
      `${context.field}.${unexpected} is not allowed; expected only ${allowed.join(', ')}`
    );
}

function required(record: JsonRecord, request: { field: string; label: string; parent: string }): JsonValue {
  const value = record[request.field];
  if (value === undefined) throw new FixerStateError(request.label, `${request.parent}.${request.field} to be present`);
  return value;
}

function asString(value: JsonValue, label: string, field: string): string {
  if (typeof value === 'string' && value.trim().length > 0) return value;
  throw new FixerStateError(label, `${field} to be a non-empty string`);
}

function asNonNegativeInteger(value: JsonValue, label: string, field: string): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) return value;
  throw new FixerStateError(label, `${field} to be a non-negative integer`);
}

function asBoolean(value: JsonValue, label: string, field: string): boolean {
  if (typeof value === 'boolean') return value;
  throw new FixerStateError(label, `${field} to be a boolean`);
}

function asNullableNonNegativeInteger(value: JsonValue, label: string, field: string): number | null {
  if (value === null) return null;
  return asNonNegativeInteger(value, label, field);
}

// Optional with a null default so state files written before the field existed still parse: a
// watchdog relaunched over an old state.json must not die on its own upgrade.
function asOptionalNullableString(value: JsonValue | undefined, label: string, field: string): string | null {
  if (value === undefined || value === null) return null;
  return asString(value, label, field);
}

function asOptionalNullableNonNegativeInteger(
  value: JsonValue | undefined,
  label: string,
  field: string
): number | null {
  if (value === undefined || value === null) return null;
  return asNonNegativeInteger(value, label, field);
}

function parsePane(value: JsonValue, label: string, index: number): FixerPaneState {
  const field = `panes[${index + 1}]`;
  const record = asRecord(value, label, field);
  assertExactFields(record, ['paneId', 'lastRevision', 'pendingSettleConfirmation', 'compactRequestedAtInputTokens'], {
    label,
    field
  });
  return {
    paneId: asString(required(record, { field: 'paneId', label, parent: field }), label, `${field}.paneId`),
    lastRevision: asNullableNonNegativeInteger(
      required(record, { field: 'lastRevision', label, parent: field }),
      label,
      `${field}.lastRevision`
    ),
    pendingSettleConfirmation: asBoolean(
      required(record, { field: 'pendingSettleConfirmation', label, parent: field }),
      label,
      `${field}.pendingSettleConfirmation`
    ),
    compactRequestedAtInputTokens: asNullableNonNegativeInteger(
      required(record, { field: 'compactRequestedAtInputTokens', label, parent: field }),
      label,
      `${field}.compactRequestedAtInputTokens`
    )
  };
}

function parseQueuedNotification(value: JsonValue, label: string): FixerQueuedNotification | null {
  if (value === null) return null;
  const field = 'queuedNotification';
  const record = asRecord(value, label, field);
  assertExactFields(record, ['text', 'heldTries'], { label, field });
  return {
    text: asString(required(record, { field: 'text', label, parent: field }), label, `${field}.text`),
    heldTries: asNonNegativeInteger(
      required(record, { field: 'heldTries', label, parent: field }),
      label,
      `${field}.heldTries`
    )
  };
}

function parseHandoffRequest(value: JsonValue, label: string): FixerHandoffRequest | null {
  if (value === null) return null;
  const field = 'handoffRequest';
  const record = asRecord(value, label, field);
  assertExactFields(record, ['baselineHead', 'requestedAtMs'], { label, field });
  return {
    baselineHead: asString(
      required(record, { field: 'baselineHead', label, parent: field }),
      label,
      `${field}.baselineHead`
    ),
    requestedAtMs: asNonNegativeInteger(
      required(record, { field: 'requestedAtMs', label, parent: field }),
      label,
      `${field}.requestedAtMs`
    )
  };
}

function restartRequest(record: JsonRecord, label: string, field: string): FixerHandoffRequest {
  return {
    baselineHead: asString(
      required(record, { field: 'baselineHead', label, parent: field }),
      label,
      `${field}.baselineHead`
    ),
    requestedAtMs: asNonNegativeInteger(
      required(record, { field: 'requestedAtMs', label, parent: field }),
      label,
      `${field}.requestedAtMs`
    )
  };
}

function parseRestartStage(value: JsonValue, label: string): FixerRestartStage {
  const field = 'restartStage';
  const record = asRecord(value, label, field);
  const kind = asString(required(record, { field: 'kind', label, parent: field }), label, `${field}.kind`);
  if (kind === 'idle') {
    assertExactFields(record, ['kind'], { label, field });
    return { kind };
  }
  if (kind === 'handoff-requested') {
    assertExactFields(record, ['kind', 'baselineHead', 'requestedAtMs'], { label, field });
    return { ...restartRequest(record, label, field), kind };
  }
  if (kind === 'clear-sent') {
    assertExactFields(record, ['kind', 'baselineHead', 'requestedAtMs', 'acknowledged'], { label, field });
    return {
      acknowledged: asBoolean(
        required(record, { field: 'acknowledged', label, parent: field }),
        label,
        `${field}.acknowledged`
      ),
      ...restartRequest(record, label, field),
      kind
    };
  }
  if (kind === 'restart-prompted') {
    assertExactFields(record, ['kind', 'baselineHead', 'requestedAtMs', 'promptedAtMs'], { label, field });
    return {
      ...restartRequest(record, label, field),
      kind,
      promptedAtMs: asNonNegativeInteger(
        required(record, { field: 'promptedAtMs', label, parent: field }),
        label,
        `${field}.promptedAtMs`
      )
    };
  }
  throw new FixerStateError(label, `${field}.kind to be a known restart stage`);
}

function parseUnchangedStall(value: JsonValue, label: string): FixerStallState | null {
  if (value === null) return null;
  const field = 'unchangedStall';
  const record = asRecord(value, label, field);
  assertExactFields(record, ['fingerprint', 'firstSeenAtMs', 'lastNotifiedAtMs'], { label, field });
  return {
    fingerprint: asString(
      required(record, { field: 'fingerprint', label, parent: field }),
      label,
      `${field}.fingerprint`
    ),
    firstSeenAtMs: asNonNegativeInteger(
      required(record, { field: 'firstSeenAtMs', label, parent: field }),
      label,
      `${field}.firstSeenAtMs`
    ),
    lastNotifiedAtMs: asNullableNonNegativeInteger(
      required(record, { field: 'lastNotifiedAtMs', label, parent: field }),
      label,
      `${field}.lastNotifiedAtMs`
    )
  };
}

function parseJson(raw: string, label: string): JsonValue {
  try {
    return JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new FixerStateError(label, `to parse as JSON: ${error.message}`);
    throw error;
  }
}

export function parseFixerState(raw: string, label: string): FixerState {
  const record = asRecord(parseJson(raw, label), label, 'the fixer state');
  assertExactFields(
    record,
    [
      'protocol',
      'panes',
      'queuedNotification',
      'handoffRequest',
      'restartStage',
      'unchangedStall',
      'intakeFingerprint',
      'intakeNotifiedAtMs',
      'lastClearedSessionId'
    ],
    { label, field: 'the fixer state' }
  );
  if (record.protocol !== FIXER_STATE_PROTOCOL && record.protocol !== 'fixer-state/v1')
    throw new FixerStateError(
      label,
      `protocol to be fixer-state/v1 or ${FIXER_STATE_PROTOCOL}, got ${JSON.stringify(record.protocol)}`
    );
  const panesValue = required(record, { field: 'panes', label, parent: 'the fixer state' });
  if (!Array.isArray(panesValue)) throw new FixerStateError(label, 'panes to be a list');
  const panes = panesValue.map((pane, index) => parsePane(pane, label, index));
  const duplicatePane = panes.find(
    (pane, index) => panes.findIndex((candidate) => candidate.paneId === pane.paneId) !== index
  );
  if (duplicatePane !== undefined)
    throw new FixerStateError(label, `panes.paneId to be unique; duplicate ${duplicatePane.paneId}`);
  return {
    protocol: FIXER_STATE_PROTOCOL,
    panes,
    queuedNotification: parseQueuedNotification(
      required(record, { field: 'queuedNotification', label, parent: 'the fixer state' }),
      label
    ),
    handoffRequest: parseHandoffRequest(
      required(record, { field: 'handoffRequest', label, parent: 'the fixer state' }),
      label
    ),
    restartStage: parseRestartStage(
      required(record, { field: 'restartStage', label, parent: 'the fixer state' }),
      label
    ),
    unchangedStall: parseUnchangedStall(
      required(record, { field: 'unchangedStall', label, parent: 'the fixer state' }),
      label
    ),
    intakeFingerprint: asOptionalNullableString(record.intakeFingerprint, label, 'intakeFingerprint'),
    intakeNotifiedAtMs: asOptionalNullableNonNegativeInteger(record.intakeNotifiedAtMs, label, 'intakeNotifiedAtMs'),
    lastClearedSessionId: asOptionalNullableString(record.lastClearedSessionId, label, 'lastClearedSessionId')
  };
}

function renderRestartStage(stage: FixerRestartStage): JsonRecord {
  if (stage.kind === 'idle') return { kind: stage.kind };
  if (stage.kind === 'handoff-requested')
    return { kind: stage.kind, baselineHead: stage.baselineHead, requestedAtMs: stage.requestedAtMs };
  if (stage.kind === 'clear-sent')
    return {
      kind: stage.kind,
      baselineHead: stage.baselineHead,
      requestedAtMs: stage.requestedAtMs,
      acknowledged: stage.acknowledged
    };
  return {
    kind: stage.kind,
    baselineHead: stage.baselineHead,
    requestedAtMs: stage.requestedAtMs,
    promptedAtMs: stage.promptedAtMs
  };
}

export function renderFixerState(state: FixerState): string {
  const rendered: JsonRecord = {
    protocol: FIXER_STATE_PROTOCOL,
    panes: state.panes.map((pane): JsonRecord => ({
      paneId: pane.paneId,
      lastRevision: pane.lastRevision,
      pendingSettleConfirmation: pane.pendingSettleConfirmation,
      compactRequestedAtInputTokens: pane.compactRequestedAtInputTokens
    })),
    queuedNotification:
      state.queuedNotification === null
        ? null
        : { text: state.queuedNotification.text, heldTries: state.queuedNotification.heldTries },
    handoffRequest:
      state.handoffRequest === null
        ? null
        : { baselineHead: state.handoffRequest.baselineHead, requestedAtMs: state.handoffRequest.requestedAtMs },
    restartStage: renderRestartStage(state.restartStage),
    unchangedStall:
      state.unchangedStall === null
        ? null
        : {
            fingerprint: state.unchangedStall.fingerprint,
            firstSeenAtMs: state.unchangedStall.firstSeenAtMs,
            lastNotifiedAtMs: state.unchangedStall.lastNotifiedAtMs
          },
    intakeFingerprint: state.intakeFingerprint,
    intakeNotifiedAtMs: state.intakeNotifiedAtMs,
    lastClearedSessionId: state.lastClearedSessionId
  };
  return `${JSON.stringify(rendered, null, 2)}\n`;
}
