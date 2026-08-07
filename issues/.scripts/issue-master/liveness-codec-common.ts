import { ISSUE_PHASES } from '../lifecycle';
import type {
  AuthorizedActionSummary,
  DriverCoverageSummary,
  DriverObservation,
  HealthState,
  IssueMasterObservation,
  JsonObject,
  JsonValue,
  LastWakeState,
  TransportState
} from './liveness-model';
import { AGENT_STATUSES, BoundaryParseError, RESUME_POLICIES } from './liveness-model';
import {
  asArray,
  asNullableString,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  required
} from './liveness-policy';

export const ROOT_V2_KEYS = [
  'protocol',
  'observedAt',
  'targetFingerprints',
  'boardFingerprint',
  'changedSlugs',
  'authorizedActions',
  'authorizedActionFingerprint',
  'driver',
  'health',
  'lanes',
  'extensions'
] as const;

export const ROOT_V1_KEYS = [
  'protocol',
  'observedAt',
  'targetFingerprints',
  'boardFingerprint',
  'changedSlugs',
  'authorizedActions',
  'authorizedActionFingerprint',
  'lastSuccessfullyDeliveredActionFingerprint',
  'issueMaster',
  'activityFingerprint',
  'lastActivityAt',
  'driver',
  'health',
  'transport',
  'lastWake',
  'extensions'
] as const;

export function parseAuthorizedActionSummary(value: JsonValue, field: string): AuthorizedActionSummary {
  const record = asObject(value, field);
  assertExactKeys(
    record,
    ['targetKey', 'targetPath', 'phase', 'actionId', 'slot', 'semanticKey', 'prompt', 'class', 'fingerprint'],
    field
  );
  return {
    targetKey: asString(required(record, 'targetKey', field), `${field}.targetKey`),
    targetPath: asString(required(record, 'targetPath', field), `${field}.targetPath`),
    phase: assertOneOf(asString(required(record, 'phase', field), `${field}.phase`), ISSUE_PHASES, `${field}.phase`),
    actionId: asString(required(record, 'actionId', field), `${field}.actionId`),
    slot: assertOneOf(asString(required(record, 'slot', field), `${field}.slot`), ['a', 'b'] as const, `${field}.slot`),
    semanticKey: asString(required(record, 'semanticKey', field), `${field}.semanticKey`),
    prompt: asString(required(record, 'prompt', field), `${field}.prompt`),
    class: assertOneOf(
      asString(required(record, 'class', field), `${field}.class`),
      ['supervision-residue', 'supervision-work'] as const,
      `${field}.class`
    ),
    fingerprint: asString(required(record, 'fingerprint', field), `${field}.fingerprint`)
  };
}

export function parseDriverCoverageSummary(value: JsonValue, field: string): DriverCoverageSummary {
  const record = asObject(value, field);
  assertExactKeys(record, ['targetKey', 'benchStateKeyFingerprint', 'reference', 'resumePolicy'], field);
  return {
    targetKey: asString(required(record, 'targetKey', field), `${field}.targetKey`),
    benchStateKeyFingerprint: asString(
      required(record, 'benchStateKeyFingerprint', field),
      `${field}.benchStateKeyFingerprint`
    ),
    reference: asString(required(record, 'reference', field), `${field}.reference`),
    resumePolicy: assertOneOf(
      asString(required(record, 'resumePolicy', field), `${field}.resumePolicy`),
      RESUME_POLICIES,
      `${field}.resumePolicy`
    )
  };
}

function parseRootRefusal(value: JsonValue, field: string): IssueMasterObservation['rootRefusal'] {
  if (value === null) return null;
  const record = asObject(value, field);
  assertExactKeys(record, ['controlRoot', 'processCwd'], field);
  return {
    controlRoot: asString(required(record, 'controlRoot', field), `${field}.controlRoot`),
    processCwd: asNullableString(required(record, 'processCwd', field), `${field}.processCwd`)
  };
}

export function parseIssueMasterObservation(value: JsonValue, field: string): IssueMasterObservation {
  const record = asObject(value, field);
  // rootRefusal is absent in states persisted before ownership refusals became
  // legible; absence parses as null rather than invalidating the whole state file.
  const { rootRefusal: rootRefusalValue, ...rest } = record;
  assertExactKeys(rest, ['selection', 'paneId', 'revision', 'sessionId', 'stateChangeSeq', 'status', 'tabId'], field);
  return {
    selection: assertOneOf(
      asString(required(record, 'selection', field), `${field}.selection`),
      [
        'absent',
        'duplicate-agents',
        'duplicate-panes',
        'duplicate-tabs',
        'matched',
        'root-inconclusive',
        'wrong-root',
        'wrong-runtime'
      ] as const,
      `${field}.selection`
    ),
    paneId: asNullableString(required(record, 'paneId', field), `${field}.paneId`),
    rootRefusal:
      rootRefusalValue === undefined ? null : parseRootRefusal(rootRefusalValue, `${field}.rootRefusal`),
    revision:
      required(record, 'revision', field) === null
        ? null
        : asNumber(required(record, 'revision', field), `${field}.revision`),
    sessionId: asNullableString(required(record, 'sessionId', field), `${field}.sessionId`),
    stateChangeSeq:
      required(record, 'stateChangeSeq', field) === null
        ? null
        : asNumber(required(record, 'stateChangeSeq', field), `${field}.stateChangeSeq`),
    status:
      required(record, 'status', field) === null
        ? null
        : assertOneOf(
            asString(required(record, 'status', field), `${field}.status`),
            AGENT_STATUSES,
            `${field}.status`
          ),
    tabId: asNullableString(required(record, 'tabId', field), `${field}.tabId`)
  };
}

export function parseHealthState(value: JsonValue, field: string): HealthState {
  const record = asObject(value, field);
  assertExactKeys(record, ['kind', 'reasons'], field);
  const kind = assertOneOf(
    asString(required(record, 'kind', field), `${field}.kind`),
    ['ok', 'ambiguous', 'dead', 'degraded'] as const,
    `${field}.kind`
  );
  const reasons = asArray(required(record, 'reasons', field), `${field}.reasons`).map((entry, index) =>
    asString(entry, `${field}.reasons[${index}]`)
  );
  if ((kind === 'ok') !== (reasons.length === 0))
    throw new BoundaryParseError('liveness-state', field, `${kind} health has invalid reasons`);
  return kind === 'ok' ? { kind, reasons: [] } : { kind, reasons };
}

export function parseTransportState(value: JsonValue, field: string): TransportState {
  const record = asObject(value, field);
  const kind = assertOneOf(
    asString(required(record, 'kind', field), `${field}.kind`),
    ['idle', 'latched-deadman', 'committed', 'delivered'] as const,
    `${field}.kind`
  );
  if (kind === 'idle') {
    assertExactKeys(record, ['kind'], field);
    return { kind };
  }
  if (kind === 'latched-deadman') {
    assertExactKeys(record, ['kind', 'dueAt', 'sessionId'], field);
    return {
      kind,
      dueAt: asString(required(record, 'dueAt', field), `${field}.dueAt`),
      sessionId: asString(required(record, 'sessionId', field), `${field}.sessionId`)
    };
  }
  const reason = assertOneOf(
    asString(required(record, 'reason', field), `${field}.reason`),
    ['deadman', 'digest'] as const,
    `${field}.reason`
  );
  if (kind === 'committed') {
    assertExactKeys(record, ['kind', 'actionFingerprint', 'committedAt', 'prompt', 'reason'], field);
    return {
      kind,
      actionFingerprint: asString(required(record, 'actionFingerprint', field), `${field}.actionFingerprint`),
      committedAt: asString(required(record, 'committedAt', field), `${field}.committedAt`),
      prompt: asString(required(record, 'prompt', field), `${field}.prompt`),
      reason
    };
  }
  assertExactKeys(record, ['kind', 'actionFingerprint', 'committedAt', 'deliveredAt', 'prompt', 'reason'], field);
  return {
    kind,
    actionFingerprint: asString(required(record, 'actionFingerprint', field), `${field}.actionFingerprint`),
    committedAt: asString(required(record, 'committedAt', field), `${field}.committedAt`),
    deliveredAt: asString(required(record, 'deliveredAt', field), `${field}.deliveredAt`),
    prompt: asString(required(record, 'prompt', field), `${field}.prompt`),
    reason
  };
}

export function parseLastWakeState(value: JsonValue, field: string): LastWakeState {
  const record = asObject(value, field);
  assertExactKeys(record, ['actionFingerprint', 'changedSlugs', 'prompt', 'reason', 'sentAt'], field);
  return {
    actionFingerprint: asString(required(record, 'actionFingerprint', field), `${field}.actionFingerprint`),
    changedSlugs: asArray(required(record, 'changedSlugs', field), `${field}.changedSlugs`).map((entry, index) =>
      asString(entry, `${field}.changedSlugs[${index}]`)
    ),
    prompt: asString(required(record, 'prompt', field), `${field}.prompt`),
    reason: assertOneOf(
      asString(required(record, 'reason', field), `${field}.reason`),
      ['deadman', 'digest'] as const,
      `${field}.reason`
    ),
    sentAt: asString(required(record, 'sentAt', field), `${field}.sentAt`)
  };
}

function parseAbsentDriverReason(reason: string, field: string): 'watch-process-missing' {
  if (reason === 'orch-tab-missing') return 'watch-process-missing';
  return assertOneOf(reason, ['watch-process-missing'] as const, field);
}

export function parseDriverObservation(value: JsonValue, field: string): DriverObservation {
  const record = asObject(value, field);
  const kind = assertOneOf(
    asString(required(record, 'kind', field), `${field}.kind`),
    ['absent', 'degraded', 'live'] as const,
    `${field}.kind`
  );
  if (kind === 'live') {
    assertExactKeys(record, ['kind', 'coverage', 'cursor', 'pid', 'runId'], field);
    return {
      kind,
      coverage: parseCoverage(record, field),
      cursor: asNullableString(required(record, 'cursor', field), `${field}.cursor`),
      pid: asNumber(required(record, 'pid', field), `${field}.pid`),
      runId: asString(required(record, 'runId', field), `${field}.runId`)
    };
  }
  assertExactKeys(record, ['kind', 'coverage', 'cursor', 'pid', 'reason', 'runId'], field);
  const coverage = parseCoverage(record, field);
  const cursor = asNullableString(required(record, 'cursor', field), `${field}.cursor`);
  const reason = asString(required(record, 'reason', field), `${field}.reason`);
  if (kind === 'absent') {
    if (required(record, 'pid', field) !== null || required(record, 'runId', field) !== null)
      throw new BoundaryParseError('liveness-state', field, 'absent driver identifiers must be null');
    return {
      kind,
      coverage,
      cursor,
      pid: null,
      reason: parseAbsentDriverReason(reason, `${field}.reason`),
      runId: null
    };
  }
  return {
    kind,
    coverage,
    cursor,
    pid: required(record, 'pid', field) === null ? null : asNumber(required(record, 'pid', field), `${field}.pid`),
    reason,
    runId: asNullableString(required(record, 'runId', field), `${field}.runId`)
  };
}

function parseCoverage(record: JsonObject, field: string): readonly DriverCoverageSummary[] {
  return asArray(required(record, 'coverage', field), `${field}.coverage`).map((entry, index) =>
    parseDriverCoverageSummary(entry, `${field}.coverage[${index}]`)
  );
}

function hasNoIssueMasterEvidence(issueMaster: IssueMasterObservation): boolean {
  return (
    issueMaster.paneId === null &&
    issueMaster.revision === null &&
    issueMaster.sessionId === null &&
    issueMaster.stateChangeSeq === null &&
    issueMaster.status === null &&
    issueMaster.tabId === null
  );
}

function hasOnlyTabEvidence(issueMaster: IssueMasterObservation): boolean {
  return (
    issueMaster.paneId === null &&
    issueMaster.revision === null &&
    issueMaster.sessionId === null &&
    issueMaster.stateChangeSeq === null &&
    issueMaster.status === null &&
    issueMaster.tabId !== null
  );
}

function hasCompleteIssueMasterEvidence(issueMaster: IssueMasterObservation): boolean {
  return (
    issueMaster.paneId !== null &&
    issueMaster.revision !== null &&
    issueMaster.sessionId !== null &&
    issueMaster.stateChangeSeq !== null &&
    issueMaster.status !== null &&
    issueMaster.tabId !== null
  );
}

export function assertIssueMasterInvariants(issueMaster: IssueMasterObservation, field: string): void {
  if (
    issueMaster.rootRefusal !== null &&
    issueMaster.selection !== 'wrong-root' &&
    issueMaster.selection !== 'root-inconclusive'
  )
    throw new BoundaryParseError(
      'liveness-state',
      field,
      `${issueMaster.selection} issue-master state cannot carry root-refusal evidence`
    );
  if (issueMaster.selection === 'absent') {
    if (!hasNoIssueMasterEvidence(issueMaster) && !hasOnlyTabEvidence(issueMaster))
      throw new BoundaryParseError(
        'liveness-state',
        field,
        'absent issue-master state must carry at most tabId evidence'
      );
    return;
  }
  if (issueMaster.selection === 'duplicate-tabs') {
    if (!hasNoIssueMasterEvidence(issueMaster))
      throw new BoundaryParseError(
        'liveness-state',
        field,
        `${issueMaster.selection} issue-master state must be fully null`
      );
    return;
  }
  if (issueMaster.selection === 'duplicate-panes' || issueMaster.selection === 'duplicate-agents') {
    if (!hasOnlyTabEvidence(issueMaster))
      throw new BoundaryParseError(
        'liveness-state',
        field,
        `${issueMaster.selection} issue-master state must carry only tabId evidence`
      );
    return;
  }
  if (!hasCompleteIssueMasterEvidence(issueMaster))
    throw new BoundaryParseError(
      'liveness-state',
      field,
      `${issueMaster.selection} issue-master state must be fully populated`
    );
}
