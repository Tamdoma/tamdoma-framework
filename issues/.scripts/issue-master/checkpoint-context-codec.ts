import {
  ISSUE_PHASES,
  RUN_STATUS_RECORD_VALUE_OPTIONS,
  workflowRunStatusRecordOwner,
  type IssuePhase,
  type WorkflowRunStatusRecordKey,
  type WorkflowRunStatusRecordValue
} from '../lifecycle';
import type { Slot } from '../pair-orchestrator';
import {
  type CheckpointFingerprint,
  type CheckpointStage,
  type CheckpointSuccessorAttempt,
  type CheckpointSuccessorExpectation,
  type CheckpointTracker,
  type CompletedWorkflowRecord,
  type JsonObject,
  type JsonPrimitive,
  type JsonValue
} from './checkpoint-context-model';

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function parseJsonObject(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Expected ${field} to be an object`);
  }
  return value;
}

export function parseString(value: JsonValue, field: string): string {
  if (typeof value !== 'string') throw new Error(`Expected ${field} to be a string`);
  return value;
}

function parseNumber(value: JsonValue, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Expected ${field} to be a finite number`);
  return value;
}

function parsePrimitiveRecord(value: JsonValue, field: string): Readonly<Record<string, JsonPrimitive>> {
  const record = parseJsonObject(value, field);
  return Object.fromEntries(
    Object.entries(record).map(([key, entry]) => {
      if (entry !== null && typeof entry === 'object') throw new Error(`Expected ${field}.${key} to be a primitive`);
      return [key, entry];
    })
  );
}

export function assertExactKeys(record: JsonObject, allowed: readonly string[], field: string): void {
  const extras = Object.keys(record).filter((key) => !allowed.includes(key));
  if (extras.length > 0) throw new Error(`Unexpected ${field} field(s): ${extras.join(', ')}`);
}

export function isWorkflowRecordKey(value: string): value is WorkflowRunStatusRecordKey {
  return value in RUN_STATUS_RECORD_VALUE_OPTIONS && value !== 'merge.landed';
}

function parseWorkflowRecord(value: JsonValue, field: string): CompletedWorkflowRecord {
  const record = parseJsonObject(value, field);
  assertExactKeys(record, ['key', 'value'], field);
  const key = parseString(record.key, `${field}.key`);
  if (!isWorkflowRecordKey(key)) throw new Error(`Expected ${field}.key to be a workflow run-status record key`);
  const parsedValue = parseString(record.value, `${field}.value`);
  const allowed = RUN_STATUS_RECORD_VALUE_OPTIONS[key] as readonly string[];
  if (!allowed.includes(parsedValue)) throw new Error(`Expected ${field}.value to be one of ${allowed.join(', ')}`);
  return { key, value: parsedValue as WorkflowRunStatusRecordValue };
}

function parseFingerprint(value: JsonValue, field: string): CheckpointFingerprint {
  const record = parseJsonObject(value, field);
  assertExactKeys(record, ['targetKey', 'slot', 'sessionId', 'record'], field);
  const slot = parseString(record.slot, `${field}.slot`);
  if (slot !== 'a' && slot !== 'b') throw new Error(`Expected ${field}.slot to be a or b`);
  return {
    targetKey: parseString(record.targetKey, `${field}.targetKey`),
    slot,
    sessionId: parseString(record.sessionId, `${field}.sessionId`),
    record: parseWorkflowRecord(record.record, `${field}.record`)
  };
}

function parseSuccessorAttempt(value: JsonValue, field: string): CheckpointSuccessorAttempt {
  const record = parseJsonObject(value, field);
  assertExactKeys(record, ['actionId', 'semanticKey'], field);
  return {
    actionId: parseString(record.actionId, `${field}.actionId`),
    semanticKey: parseString(record.semanticKey, `${field}.semanticKey`)
  };
}

function parseSuccessorExpectation(value: JsonValue, field: string): CheckpointSuccessorExpectation {
  const record = parseJsonObject(value, field);
  assertExactKeys(record, ['actionId', 'semanticKey', 'phase'], field);
  const phase = parseString(record.phase, `${field}.phase`);
  if (!ISSUE_PHASES.includes(phase as IssuePhase)) throw new Error(`Expected ${field}.phase to be an issue phase`);
  return {
    actionId: parseString(record.actionId, `${field}.actionId`),
    semanticKey: parseString(record.semanticKey, `${field}.semanticKey`),
    phase: phase as IssuePhase
  };
}

function parseObservedStage(
  record: JsonObject,
  field: string
): Extract<CheckpointStage, { kind: 'checkpoint-observed' }> {
  assertExactKeys(record, ['kind', 'disposition', 'fingerprint', 'threshold', 'usedTokens'], field);
  const disposition = parseString(record.disposition, `${field}.disposition`);
  if (disposition !== 'above-threshold' && disposition !== 'below-threshold' && disposition !== 'proven-fresh')
    throw new Error(`Expected ${field}.disposition to be above-threshold, below-threshold, or proven-fresh`);
  const fingerprint = parseFingerprint(record.fingerprint, `${field}.fingerprint`);
  const threshold = parseNumber(record.threshold, `${field}.threshold`);
  if (disposition === 'proven-fresh') {
    if (record.usedTokens !== undefined) throw new Error(`Expected ${field}.usedTokens to be absent for proven-fresh`);
    return { kind: 'checkpoint-observed', disposition, fingerprint, threshold };
  }
  return {
    kind: 'checkpoint-observed',
    disposition,
    fingerprint,
    threshold,
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}

function parseClearRequestedStage(
  record: JsonObject,
  field: string
): Extract<CheckpointStage, { kind: 'clear-requested' }> {
  assertExactKeys(record, ['kind', 'expectedSuccessor', 'fingerprint', 'threshold', 'usedTokens'], field);
  return {
    kind: 'clear-requested',
    expectedSuccessor:
      record.expectedSuccessor === null
        ? null
        : parseSuccessorExpectation(record.expectedSuccessor, `${field}.expectedSuccessor`),
    fingerprint: parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    threshold: parseNumber(record.threshold, `${field}.threshold`),
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}

function parseClearedStage(
  record: JsonObject,
  field: string
): Extract<CheckpointStage, { kind: 'cleared-with-replacement-session' }> {
  assertExactKeys(
    record,
    ['kind', 'expectedSuccessor', 'fingerprint', 'replacementSessionId', 'successorAttempt', 'threshold', 'usedTokens'],
    field
  );
  return {
    kind: 'cleared-with-replacement-session',
    expectedSuccessor:
      record.expectedSuccessor === null
        ? null
        : parseSuccessorExpectation(record.expectedSuccessor, `${field}.expectedSuccessor`),
    fingerprint: parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    replacementSessionId: parseString(record.replacementSessionId, `${field}.replacementSessionId`),
    successorAttempt:
      record.successorAttempt === null
        ? null
        : parseSuccessorAttempt(record.successorAttempt, `${field}.successorAttempt`),
    threshold: parseNumber(record.threshold, `${field}.threshold`),
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}

function parseDeliveredStage(
  record: JsonObject,
  field: string
): Extract<CheckpointStage, { kind: 'successor-delivered' }> {
  assertExactKeys(
    record,
    ['kind', 'attempt', 'expectedSuccessor', 'fingerprint', 'replacementSessionId', 'threshold', 'usedTokens'],
    field
  );
  return {
    kind: 'successor-delivered',
    attempt: parseSuccessorAttempt(record.attempt, `${field}.attempt`),
    expectedSuccessor: parseSuccessorExpectation(record.expectedSuccessor, `${field}.expectedSuccessor`),
    fingerprint: parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    replacementSessionId: parseString(record.replacementSessionId, `${field}.replacementSessionId`),
    threshold: parseNumber(record.threshold, `${field}.threshold`),
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}

function parseNoSuccessorStage(record: JsonObject, field: string): Extract<CheckpointStage, { kind: 'no-successor' }> {
  assertExactKeys(
    record,
    ['kind', 'expectedSuccessor', 'fingerprint', 'reason', 'replacementSessionId', 'threshold', 'usedTokens'],
    field
  );
  return {
    kind: 'no-successor',
    expectedSuccessor:
      record.expectedSuccessor === null
        ? null
        : parseSuccessorExpectation(record.expectedSuccessor, `${field}.expectedSuccessor`),
    fingerprint: parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    reason: parseString(record.reason, `${field}.reason`),
    replacementSessionId: parseString(record.replacementSessionId, `${field}.replacementSessionId`),
    threshold: parseNumber(record.threshold, `${field}.threshold`),
    usedTokens: parseNumber(record.usedTokens, `${field}.usedTokens`)
  };
}

function parseFailedStage(
  record: JsonObject,
  field: string
): Extract<CheckpointStage, { kind: 'failed-with-evidence' }> {
  assertExactKeys(record, ['kind', 'evidence', 'fingerprint', 'reason'], field);
  return {
    kind: 'failed-with-evidence',
    evidence: parsePrimitiveRecord(record.evidence, `${field}.evidence`),
    fingerprint: record.fingerprint === null ? null : parseFingerprint(record.fingerprint, `${field}.fingerprint`),
    reason: parseString(record.reason, `${field}.reason`)
  };
}

function parseStage(value: JsonValue, field: string): CheckpointStage {
  const record = parseJsonObject(value, field);
  const kind = parseString(record.kind, `${field}.kind`);
  if (kind === 'checkpoint-observed') return parseObservedStage(record, field);
  if (kind === 'clear-requested') return parseClearRequestedStage(record, field);
  if (kind === 'cleared-with-replacement-session') return parseClearedStage(record, field);
  if (kind === 'successor-delivered') return parseDeliveredStage(record, field);
  if (kind === 'no-successor') return parseNoSuccessorStage(record, field);
  if (kind === 'failed-with-evidence') return parseFailedStage(record, field);
  throw new Error(`Unknown ${field}.kind ${JSON.stringify(kind)}`);
}

function assertNonEmpty(value: string, field: string): void {
  if (value.length === 0) throw new Error(`Expected ${field} to be non-empty`);
}

// Both are absolute token counts, independent of the model's native context window.
function assertThreshold(value: number, field: string): void {
  if (!Number.isInteger(value) || value <= 0) throw new Error(`Expected ${field} to be a positive integer`);
}

function assertUsedTokens(value: number, field: string): void {
  if (!Number.isInteger(value) || value < 0) throw new Error(`Expected ${field} to be a non-negative integer`);
}

export function attemptsEqual(left: CheckpointSuccessorAttempt, right: CheckpointSuccessorAttempt): boolean {
  return left.actionId === right.actionId && left.semanticKey === right.semanticKey;
}

export function fingerprintsEqual(left: CheckpointFingerprint, right: CheckpointFingerprint): boolean {
  return (
    left.targetKey === right.targetKey &&
    left.slot === right.slot &&
    left.sessionId === right.sessionId &&
    recordIdentity(left.record) === recordIdentity(right.record)
  );
}

export function stageFingerprint(stage: CheckpointStage): CheckpointFingerprint | null {
  return stage.fingerprint;
}

export function compareCompletedRecords(left: CompletedWorkflowRecord, right: CompletedWorkflowRecord): number {
  return recordIdentity(left).localeCompare(recordIdentity(right));
}

export function recordIdentity(record: CompletedWorkflowRecord): string {
  return `${record.key}:${record.value}`;
}

export function recordSet(records: readonly CompletedWorkflowRecord[]): ReadonlySet<string> {
  return new Set(records.map(recordIdentity));
}

function validateFingerprint(fingerprint: CheckpointFingerprint, key: string, field: string): void {
  assertNonEmpty(fingerprint.targetKey, `${field}.targetKey`);
  assertNonEmpty(fingerprint.sessionId, `${field}.sessionId`);
  if (`${fingerprint.targetKey}|${fingerprint.slot}` !== key)
    throw new Error(`Expected ${field} to match tracker ${key}`);
  const owner = workflowRunStatusRecordOwner(fingerprint.record.key);
  if (owner.kind !== 'slot' || owner.slot !== fingerprint.slot)
    throw new Error(`Expected ${field}.record to be owned by slot ${fingerprint.slot}`);
}

function validateExpectedSuccessor(expected: CheckpointSuccessorExpectation | null, field: string): void {
  if (expected === null) return;
  assertNonEmpty(expected.actionId, `${field}.actionId`);
  assertNonEmpty(expected.semanticKey, `${field}.semanticKey`);
}

function validateThresholdStage(
  stage: Exclude<CheckpointStage, { kind: 'failed-with-evidence' }>,
  field: string
): void {
  assertThreshold(stage.threshold, `${field}.threshold`);
  if (stage.kind === 'checkpoint-observed') {
    if (stage.disposition === 'proven-fresh') {
      if (stage.usedTokens !== undefined) throw new Error(`Expected ${field}.usedTokens to be absent for proven-fresh`);
      return;
    }
    assertUsedTokens(stage.usedTokens, `${field}.usedTokens`);
    if (stage.disposition === 'above-threshold' && stage.usedTokens < stage.threshold)
      throw new Error(`Expected ${field}.usedTokens to meet threshold`);
    if (stage.disposition === 'below-threshold' && stage.usedTokens >= stage.threshold)
      throw new Error(`Expected ${field}.usedTokens to be below threshold`);
    return;
  }
  assertUsedTokens(stage.usedTokens, `${field}.usedTokens`);
  if (stage.usedTokens < stage.threshold) throw new Error(`Expected ${field}.usedTokens to meet threshold`);
}

function parseTrackerIdentity(key: string, field: string): { slot: Slot } {
  const separator = key.lastIndexOf('|');
  if (separator <= 0) throw new Error(`Expected ${field} key to identify a target and slot`);
  const target = key.slice(0, separator);
  const slot = key.slice(separator + 1);
  if (slot !== 'a' && slot !== 'b') throw new Error(`Expected ${field} key to identify a target and slot`);
  if (!target.startsWith('issue:') && !target.startsWith('series:'))
    throw new Error(`Expected ${field} key to identify a target and slot`);
  return { slot };
}

function validateObservedRecords(
  records: readonly CompletedWorkflowRecord[],
  slot: Slot,
  field: string
): ReadonlySet<string> {
  const observed = new Set<string>();
  for (const record of records) {
    const identity = recordIdentity(record);
    if (observed.has(identity)) throw new Error(`Expected ${field} to be unique`);
    observed.add(identity);
    const owner = workflowRunStatusRecordOwner(record.key);
    if (owner.kind !== 'slot' || owner.slot !== slot) throw new Error(`Expected ${field} to be owned by slot ${slot}`);
  }
  return observed;
}

function validatePostClearStage(
  stage: Extract<
    CheckpointStage,
    { kind: 'cleared-with-replacement-session' | 'no-successor' | 'successor-delivered' }
  >,
  trackerSessionId: string,
  field: string
): void {
  assertNonEmpty(stage.replacementSessionId, `${field}.replacementSessionId`);
  if (stage.replacementSessionId === stage.fingerprint.sessionId)
    throw new Error(`Expected ${field}.replacementSessionId to differ from the checkpoint session`);
  if (trackerSessionId !== stage.replacementSessionId)
    throw new Error(`Expected tracker session to match ${field}.replacementSessionId`);
  validateExpectedSuccessor(stage.expectedSuccessor, `${field}.expectedSuccessor`);
}

function validateStageFingerprint(request: {
  field: string;
  key: string;
  observed: ReadonlySet<string>;
  stage: CheckpointStage;
}): void {
  const fingerprint = stageFingerprint(request.stage);
  if (fingerprint === null) return;
  validateFingerprint(fingerprint, request.key, `${request.field}.fingerprint`);
  if (!request.observed.has(recordIdentity(fingerprint.record)))
    throw new Error(`Expected observed records to contain ${request.field}.fingerprint.record`);
}

function validateClearedStage(
  stage: Extract<CheckpointStage, { kind: 'cleared-with-replacement-session' }>,
  trackerSessionId: string,
  field: string
): void {
  validateThresholdStage(stage, field);
  validatePostClearStage(stage, trackerSessionId, field);
  if (stage.successorAttempt === null) return;
  assertNonEmpty(stage.successorAttempt.actionId, `${field}.successorAttempt.actionId`);
  assertNonEmpty(stage.successorAttempt.semanticKey, `${field}.successorAttempt.semanticKey`);
  if (stage.expectedSuccessor === null || !attemptsEqual(stage.successorAttempt, stage.expectedSuccessor))
    throw new Error(`Expected ${field}.successorAttempt to match the expected successor`);
}

function validateStageDetails(stage: CheckpointStage, trackerSessionId: string, field: string): void {
  switch (stage.kind) {
    case 'failed-with-evidence':
      return assertNonEmpty(stage.reason, `${field}.reason`);
    case 'checkpoint-observed':
      validateThresholdStage(stage, field);
      if (trackerSessionId !== stage.fingerprint.sessionId)
        throw new Error(`Expected tracker session to match ${field}.fingerprint.sessionId`);
      return;
    case 'clear-requested':
      validateThresholdStage(stage, field);
      validateExpectedSuccessor(stage.expectedSuccessor, `${field}.expectedSuccessor`);
      if (trackerSessionId !== stage.fingerprint.sessionId)
        throw new Error(`Expected tracker session to match ${field}.fingerprint.sessionId`);
      return;
    case 'cleared-with-replacement-session':
      return validateClearedStage(stage, trackerSessionId, field);
    case 'successor-delivered':
      validateThresholdStage(stage, field);
      validatePostClearStage(stage, trackerSessionId, field);
      if (!attemptsEqual(stage.attempt, stage.expectedSuccessor))
        throw new Error(`Expected ${field}.attempt to match the expected successor`);
      return;
    case 'no-successor':
      validateThresholdStage(stage, field);
      validatePostClearStage(stage, trackerSessionId, field);
      return assertNonEmpty(stage.reason, `${field}.reason`);
  }
}

export function validateTrackerSemantics(key: string, tracker: CheckpointTracker, field: string): void {
  assertNonEmpty(tracker.sessionId, `${field}.sessionId`);
  const identity = parseTrackerIdentity(key, field);
  const observed = validateObservedRecords(tracker.observedRecords, identity.slot, `${field}.observedRecords`);
  const stage = tracker.stage;
  if (stage === null) return;
  validateStageFingerprint({ field: `${field}.stage`, key, observed, stage });
  validateStageDetails(stage, tracker.sessionId, `${field}.stage`);
}

export function parseTracker(value: JsonValue, field: string): CheckpointTracker {
  const record = parseJsonObject(value, field);
  assertExactKeys(record, ['observedRecords', 'sessionId', 'stage'], field);
  if (!Array.isArray(record.observedRecords)) throw new Error(`Expected ${field}.observedRecords to be an array`);
  return {
    observedRecords: record.observedRecords
      .map((entry, index) => parseWorkflowRecord(entry, `${field}.observedRecords[${index}]`))
      .sort(compareCompletedRecords),
    sessionId: parseString(record.sessionId, `${field}.sessionId`),
    stage: record.stage === null ? null : parseStage(record.stage, `${field}.stage`)
  };
}
