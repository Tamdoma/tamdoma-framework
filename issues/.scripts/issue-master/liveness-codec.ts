import type {
  HealthState,
  IssueMasterObservation,
  JsonObject,
  JsonValue,
  LastWakeState,
  LivenessState,
  TransportState,
  WorkspaceIssueMasterLane
} from './liveness-model';
import {
  BOUND_REASON_LIMIT,
  BoundaryParseError,
  LEGACY_DIGEST_WAKE_REASON,
  LIVENESS_PROTOCOL,
  LIVENESS_PROTOCOL_V1,
  LIVENESS_PROTOCOL_V2,
  LIVENESS_PROTOCOL_V3,
  LIVENESS_PROTOCOL_V4,
  LIVENESS_PROTOCOL_V5
} from './liveness-model';
import { emptyStalenessState, writeStalenessState } from './wake-observables';
import {
  asArray,
  asNullableString,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  parseJson,
  required
} from './liveness-policy';
import { parseSessionDeclaration } from './session-registry-codec';
import type { SessionRegistryVerdict } from './session-registry-model';
import { parseRotation } from './session-rotation-state-codec';
import {
  assertIssueMasterInvariants,
  healPersistedAggregateHealth,
  healPersistedLaneHealth,
  parseAuthorizedActionSummary,
  parseDriverObservation,
  parseLegacyDriverObservation,
  parseHealthState,
  parseIssueMasterObservation,
  parseLastWakeState,
  parseTransportState,
  ROOT_V1_KEYS,
  ROOT_V2_KEYS
} from './liveness-codec-common';
import { laneGiveUpReason, SUPERVISION_LANES } from './lane-reconciliation';

const SUPERVISION_DEAD_REASONS = SUPERVISION_LANES.map(laneGiveUpReason);

function parseIdentity(value: JsonValue, field: string): SessionRegistryVerdict {
  const record = asObject(value, field);
  const kind = assertOneOf(
    asString(required(record, 'kind', field), `${field}.kind`),
    ['absent', 'claimant-mismatch', 'ambiguous-claimant', 'selected'] as const,
    `${field}.kind`
  );
  if (kind === 'absent' || kind === 'claimant-mismatch') {
    assertExactKeys(record, ['kind'], field);
    return { kind };
  }
  if (kind === 'selected') {
    assertExactKeys(record, ['kind', 'declaration'], field);
    return {
      kind,
      declaration: parseSessionDeclaration(
        JSON.stringify(required(record, 'declaration', field)),
        `${field}.declaration`
      )
    };
  }
  assertExactKeys(record, ['kind', 'candidates'], field);
  const candidates = asArray(required(record, 'candidates', field), `${field}.candidates`).map((candidate, index) =>
    parseSessionDeclaration(JSON.stringify(candidate), `${field}.candidates[${index}]`)
  );
  if (candidates.length < 2)
    throw new BoundaryParseError(
      'liveness-state',
      field,
      'ambiguous claimant identity requires at least two candidates'
    );
  return { kind, candidates };
}

function parseLane(value: JsonValue, workspaceId: string, field: string): WorkspaceIssueMasterLane {
  const record = asObject(value, field);
  assertExactKeys(
    record,
    [
      'issueMaster',
      'identity',
      'degradedReasons',
      'health',
      'activityFingerprint',
      'lastActivityAt',
      'lastSuccessfullyDeliveredActionFingerprint',
      'transport',
      'lastWake',
      'rotation'
    ],
    field
  );
  const degradedReasons = asArray(required(record, 'degradedReasons', field), `${field}.degradedReasons`).map(
    (reason, index) => asString(reason, `${field}.degradedReasons[${index}]`)
  );
  const lane: WorkspaceIssueMasterLane = {
    issueMaster: parseIssueMasterObservation(required(record, 'issueMaster', field), `${field}.issueMaster`),
    identity: parseIdentity(required(record, 'identity', field), `${field}.identity`),
    degradedReasons,
    health: healPersistedLaneHealth(
      parseHealthState(required(record, 'health', field), `${field}.health`),
      degradedReasons
    ),
    activityFingerprint: asNullableString(
      required(record, 'activityFingerprint', field),
      `${field}.activityFingerprint`
    ),
    lastActivityAt: asNullableString(required(record, 'lastActivityAt', field), `${field}.lastActivityAt`),
    lastSuccessfullyDeliveredActionFingerprint: asNullableString(
      required(record, 'lastSuccessfullyDeliveredActionFingerprint', field),
      `${field}.lastSuccessfullyDeliveredActionFingerprint`
    ),
    transport: parseTransportState(required(record, 'transport', field), `${field}.transport`),
    lastWake:
      required(record, 'lastWake', field) === null
        ? null
        : parseLastWakeState(required(record, 'lastWake', field), `${field}.lastWake`),
    rotation: parseRotation(required(record, 'rotation', field), `${field}.rotation`)
  };
  assertLaneInvariants(workspaceId, lane, field);
  return lane;
}

function assertLaneInvariants(workspaceId: string, lane: WorkspaceIssueMasterLane, source: string): void {
  assertIssueMasterInvariants(lane.issueMaster, `${source}.issueMaster`);
  const reasons = [...lane.degradedReasons];
  if (
    reasons.some((reason) => reason.length === 0 || reason.length > BOUND_REASON_LIMIT) ||
    new Set(reasons).size !== reasons.length ||
    [...reasons].sort().join('\0') !== reasons.join('\0')
  )
    throw new BoundaryParseError('liveness-state', source, 'lane degraded reasons must be bounded, unique, and sorted');
  if (lane.health.reasons.join('\0') !== reasons.join('\0'))
    throw new BoundaryParseError('liveness-state', source, 'lane health reasons must match degraded reasons');
  assertIdentityInvariants(workspaceId, lane, source);
  assertLaneHealthInvariants(lane, source);
  assertLaneActivityInvariants(lane, source);
  assertLaneDeliveryInvariants(lane, source);
}

function assertIdentityInvariants(workspaceId: string, lane: WorkspaceIssueMasterLane, source: string): void {
  if (lane.issueMaster.selection !== 'matched') {
    if (lane.identity.kind !== 'absent')
      throw new BoundaryParseError('liveness-state', source, 'unmatched topology cannot carry registry identity');
    return;
  }
  if (lane.identity.kind === 'selected') {
    const declaration = lane.identity.declaration;
    if (declaration.workspaceId !== workspaceId || declaration.paneId !== lane.issueMaster.paneId)
      throw new BoundaryParseError(
        'liveness-state',
        source,
        'selected declaration does not match workspace/pane topology'
      );
  }
  if (lane.identity.kind === 'ambiguous-claimant') {
    const mismatched = lane.identity.candidates.some(
      (candidate) => candidate.workspaceId !== workspaceId || candidate.paneId !== lane.issueMaster.paneId
    );
    if (mismatched)
      throw new BoundaryParseError(
        'liveness-state',
        source,
        'ambiguous candidates do not match workspace/pane topology'
      );
  }
}

function assertLaneHealthInvariants(lane: WorkspaceIssueMasterLane, source: string): void {
  const topologyAmbiguous = ['duplicate-agents', 'duplicate-panes', 'duplicate-tabs', 'root-inconclusive'].includes(
    lane.issueMaster.selection
  );
  const expected =
    topologyAmbiguous || lane.identity.kind === 'ambiguous-claimant'
      ? 'ambiguous'
      : lane.issueMaster.selection !== 'matched'
        ? 'dead'
        : lane.degradedReasons.length === 0
          ? 'ok'
          : 'degraded';
  if (lane.health.kind !== expected)
    throw new BoundaryParseError('liveness-state', source, `expected ${expected} lane health, got ${lane.health.kind}`);
}

function assertLaneActivityInvariants(lane: WorkspaceIssueMasterLane, source: string): void {
  const usable = lane.issueMaster.selection === 'matched' && lane.identity.kind === 'selected';
  const complete = lane.activityFingerprint !== null && lane.lastActivityAt !== null;
  const empty = lane.activityFingerprint === null && lane.lastActivityAt === null;
  if ((usable && !complete) || (!usable && !empty))
    throw new BoundaryParseError(
      'liveness-state',
      source,
      'lane activity evidence does not match usable registry identity'
    );
}

function laneDeliveryFingerprintValid(lane: WorkspaceIssueMasterLane): boolean {
  return lane.lastWake === null
    ? lane.lastSuccessfullyDeliveredActionFingerprint === null
    : lane.lastSuccessfullyDeliveredActionFingerprint === lane.lastWake.actionFingerprint;
}

function laneLatchedDeadmanValid(lane: WorkspaceIssueMasterLane): boolean {
  if (lane.transport.kind !== 'latched-deadman') return true;
  return lane.identity.kind === 'selected' && lane.transport.sessionId === lane.identity.declaration.sessionId;
}

function laneDeliveredTransportValid(lane: WorkspaceIssueMasterLane): boolean {
  if (lane.transport.kind !== 'delivered') return true;
  const wake = lane.lastWake;
  return (
    wake !== null &&
    lane.lastSuccessfullyDeliveredActionFingerprint === lane.transport.actionFingerprint &&
    wake.actionFingerprint === lane.transport.actionFingerprint &&
    wake.prompt === lane.transport.prompt &&
    wake.reason === lane.transport.reason &&
    wake.sentAt === lane.transport.deliveredAt
  );
}

function assertLaneDeliveryInvariants(lane: WorkspaceIssueMasterLane, source: string): void {
  if (!laneDeliveryFingerprintValid(lane))
    throw new BoundaryParseError(
      'liveness-state',
      source,
      'lastWake must match the last successful delivery fingerprint'
    );
  if (!laneLatchedDeadmanValid(lane))
    throw new BoundaryParseError('liveness-state', source, 'latched deadman must match selected registry session');
  if (!laneDeliveredTransportValid(lane))
    throw new BoundaryParseError(
      'liveness-state',
      source,
      'delivered transport must match lane wake and delivery evidence'
    );
}

function parseCurrent(record: JsonObject, source: string, legacyDriver: boolean): LivenessState {
  assertExactKeys(record, ROOT_V2_KEYS, source);
  const laneRecord = asObject(required(record, 'lanes', source), `${source}.lanes`);
  const lanes = Object.fromEntries(
    Object.keys(laneRecord)
      .sort()
      .map((workspaceId) => [
        workspaceId,
        parseLane(laneRecord[workspaceId], workspaceId, `${source}.lanes.${workspaceId}`)
      ])
  );
  const parsed = parseRepositoryState(record, source, lanes, legacyDriver);
  const state = { ...parsed, health: healPersistedAggregateHealth(parsed.health, lanes) };
  assertAggregateHealthInvariants(state, source);
  return state;
}

function parseRepositoryState(
  record: JsonObject,
  source: string,
  lanes: Readonly<Record<string, WorkspaceIssueMasterLane>>,
  legacyDriver: boolean
): LivenessState {
  const targetRecord = asObject(required(record, 'targetFingerprints', source), `${source}.targetFingerprints`);
  return {
    protocol: LIVENESS_PROTOCOL,
    observedAt: asString(required(record, 'observedAt', source), `${source}.observedAt`),
    targetFingerprints: Object.fromEntries(
      Object.keys(targetRecord)
        .sort()
        .map((key) => [key, asString(targetRecord[key], `${source}.targetFingerprints.${key}`)])
    ),
    boardFingerprint: asString(required(record, 'boardFingerprint', source), `${source}.boardFingerprint`),
    changedSlugs: asArray(required(record, 'changedSlugs', source), `${source}.changedSlugs`).map((entry, index) =>
      asString(entry, `${source}.changedSlugs[${index}]`)
    ),
    authorizedActions: asArray(required(record, 'authorizedActions', source), `${source}.authorizedActions`).map(
      (entry, index) => parseAuthorizedActionSummary(entry, `${source}.authorizedActions[${index}]`)
    ),
    authorizedActionFingerprint: asNullableString(
      required(record, 'authorizedActionFingerprint', source),
      `${source}.authorizedActionFingerprint`
    ),
    driver: legacyDriver
      ? parseLegacyDriverObservation(required(record, 'driver', source), `${source}.driver`)
      : parseDriverObservation(required(record, 'driver', source), `${source}.driver`),
    health: parseHealthState(required(record, 'health', source), `${source}.health`),
    lanes,
    extensions: asObject(required(record, 'extensions', source), `${source}.extensions`)
  };
}

function assertDriverHealthInvariant(state: LivenessState, source: string): void {
  const reasons: readonly string[] = state.health.reasons;
  if (state.driver.kind === 'degraded' && !reasons.includes(state.driver.reason))
    throw new BoundaryParseError(
      'liveness-state',
      source,
      `aggregate health omits driver reason ${JSON.stringify(state.driver.reason)}`
    );
}

function expectedAggregateHealthKind(state: LivenessState, hasSupervisionDeadReason: boolean): HealthState['kind'] {
  const laneValues = Object.values(state.lanes);
  if (laneValues.some((lane) => lane.health.kind === 'ambiguous')) return 'ambiguous';
  if (laneValues.some((lane) => lane.health.kind === 'dead')) return 'dead';
  if (state.health.reasons.length === 0) return 'ok';
  return hasSupervisionDeadReason ? 'dead' : 'degraded';
}

function assertAggregateHealthInvariants(state: LivenessState, source: string): void {
  const qualifiedLaneReasons = Object.entries(state.lanes).flatMap(([workspaceId, lane]) =>
    lane.degradedReasons.map((reason) => `${workspaceId}:${reason}`)
  );
  const expectedLaneReasons = new Set(qualifiedLaneReasons);
  const aggregateReasons: readonly string[] = state.health.reasons;
  const hasSupervisionDeadReason = aggregateReasons.some((reason) => SUPERVISION_DEAD_REASONS.includes(reason));
  for (const reason of expectedLaneReasons) {
    if (!aggregateReasons.includes(reason))
      throw new BoundaryParseError(
        'liveness-state',
        source,
        `aggregate health omits lane reason ${JSON.stringify(reason)}`
      );
  }
  for (const reason of aggregateReasons) {
    const belongsToLane = Object.keys(state.lanes).some((workspaceId) => reason.startsWith(`${workspaceId}:`));
    if (belongsToLane && !expectedLaneReasons.has(reason))
      throw new BoundaryParseError(
        'liveness-state',
        source,
        `aggregate health contains orphan lane reason ${JSON.stringify(reason)}`
      );
  }
  assertDriverHealthInvariant(state, source);
  const expectedKind = expectedAggregateHealthKind(state, hasSupervisionDeadReason);
  if (state.health.kind !== expectedKind)
    throw new BoundaryParseError(
      'liveness-state',
      source,
      `expected aggregate ${expectedKind} health, got ${state.health.kind}`
    );
}

interface LegacyLaneEvidence {
  activityFingerprint: string | null;
  health: HealthState;
  issueMaster: IssueMasterObservation;
  lastActivityAt: string | null;
  lastSuccessfullyDeliveredActionFingerprint: string | null;
  lastWake: LastWakeState | null;
  transport: TransportState;
}

function parseV1(record: JsonObject, source: string): LivenessState {
  assertExactKeys(record, ROOT_V1_KEYS, source);
  const legacy = parseLegacyLane(record, source);
  assertLegacyInvariants(legacy, source);
  const extensions = Object.fromEntries(
    Object.entries(asObject(required(record, 'extensions', source), `${source}.extensions`)).filter(
      ([namespace]) => namespace !== 'session_handoff_bridge'
    )
  );
  const driver = parseLegacyDriverObservation(required(record, 'driver', source), `${source}.driver`);
  const laneReason = legacy.issueMaster.selection === 'matched' ? null : legacy.issueMaster.selection;
  const repositoryReasons = [
    ...new Set([
      ...legacy.health.reasons.filter((reason) => reason !== laneReason),
      ...(driver.kind === 'degraded' ? [driver.reason] : [])
    ])
  ].sort();
  const convertedRecord: JsonObject = {
    protocol: LIVENESS_PROTOCOL,
    observedAt: required(record, 'observedAt', source),
    targetFingerprints: required(record, 'targetFingerprints', source),
    boardFingerprint: required(record, 'boardFingerprint', source),
    changedSlugs: required(record, 'changedSlugs', source),
    authorizedActions: required(record, 'authorizedActions', source),
    authorizedActionFingerprint: required(record, 'authorizedActionFingerprint', source),
    driver: required(record, 'driver', source),
    health:
      repositoryReasons.length === 0 ? { kind: 'ok', reasons: [] } : { kind: 'degraded', reasons: repositoryReasons },
    lanes: {},
    extensions
  };
  return parseCurrent(convertedRecord, source, true);
}

function parseLegacyLane(record: JsonObject, source: string): LegacyLaneEvidence {
  return {
    issueMaster: parseIssueMasterObservation(required(record, 'issueMaster', source), `${source}.issueMaster`),
    activityFingerprint: asNullableString(
      required(record, 'activityFingerprint', source),
      `${source}.activityFingerprint`
    ),
    lastActivityAt: asNullableString(required(record, 'lastActivityAt', source), `${source}.lastActivityAt`),
    health: parseHealthState(required(record, 'health', source), `${source}.health`),
    transport: parseTransportState(required(record, 'transport', source), `${source}.transport`),
    lastWake:
      required(record, 'lastWake', source) === null
        ? null
        : parseLastWakeState(required(record, 'lastWake', source), `${source}.lastWake`),
    lastSuccessfullyDeliveredActionFingerprint: asNullableString(
      required(record, 'lastSuccessfullyDeliveredActionFingerprint', source),
      `${source}.lastSuccessfullyDeliveredActionFingerprint`
    )
  };
}

function legacyActivityValid(legacy: LegacyLaneEvidence): boolean {
  const matched = legacy.issueMaster.selection === 'matched';
  const activityComplete = legacy.activityFingerprint !== null && legacy.lastActivityAt !== null;
  const activityEmpty = legacy.activityFingerprint === null && legacy.lastActivityAt === null;
  return matched ? activityComplete : activityEmpty;
}

function legacyHealthValid(legacy: LegacyLaneEvidence): boolean {
  const selection = legacy.issueMaster.selection;
  if (['duplicate-agents', 'duplicate-panes', 'duplicate-tabs'].includes(selection))
    return legacy.health.kind === 'ambiguous';
  if (selection !== 'matched') return legacy.health.kind === 'dead';
  return !['ambiguous', 'dead'].includes(legacy.health.kind);
}

function assertLegacyInvariants(legacy: LegacyLaneEvidence, source: string): void {
  assertIssueMasterInvariants(legacy.issueMaster, `${source}.issueMaster`);
  if (!legacyActivityValid(legacy))
    throw new BoundaryParseError('liveness-state', source, 'invalid v1 activity evidence');
  if (!legacyHealthValid(legacy)) throw new BoundaryParseError('liveness-state', source, 'invalid v1 health evidence');
  assertLegacyDeliveryInvariants(legacy, source);
}

function assertLegacyDeliveryInvariants(legacy: LegacyLaneEvidence, source: string): void {
  if (legacy.lastWake === null) {
    if (legacy.lastSuccessfullyDeliveredActionFingerprint !== null)
      throw new BoundaryParseError('liveness-state', source, 'v1 delivery fingerprint requires lastWake evidence');
  } else if (legacy.lastSuccessfullyDeliveredActionFingerprint !== legacy.lastWake.actionFingerprint) {
    throw new BoundaryParseError('liveness-state', source, 'invalid v1 delivery fingerprint');
  }
  if (legacy.transport.kind !== 'delivered') return;
  if (
    legacy.lastWake === null ||
    legacy.transport.actionFingerprint !== legacy.lastWake.actionFingerprint ||
    legacy.transport.prompt !== legacy.lastWake.prompt ||
    legacy.transport.reason !== legacy.lastWake.reason ||
    legacy.transport.deliveredAt !== legacy.lastWake.sentAt
  )
    throw new BoundaryParseError('liveness-state', source, 'invalid v1 delivered transport evidence');
}

// v2 differs from v3 in one closed list, so the migration is a token rewrite rather than a reshape:
// every persisted `digest` becomes `run-status`, which is what the bucket meant. Rewriting both the
// transport and the wake record keeps the delivered-transport invariant satisfied, because that
// invariant compares the two reasons to each other.
function migratedWakeReason(value: JsonValue): JsonValue {
  return value === LEGACY_DIGEST_WAKE_REASON ? 'run-status' : value;
}

function migratedLaneReasons(value: JsonValue, field: string): JsonValue {
  const lane = asObject(value, field);
  const transport = asObject(required(lane, 'transport', field), `${field}.transport`);
  const lastWake = required(lane, 'lastWake', field);
  return {
    ...lane,
    transport:
      transport.reason === undefined ? transport : { ...transport, reason: migratedWakeReason(transport.reason) },
    lastWake:
      lastWake === null
        ? null
        : {
            ...asObject(lastWake, `${field}.lastWake`),
            reason: migratedWakeReason(asObject(lastWake, `${field}.lastWake`).reason)
          }
  };
}

function parseV2(record: JsonObject, source: string): LivenessState {
  const laneRecord = asObject(required(record, 'lanes', source), `${source}.lanes`);
  return parseCurrent(
    {
      ...record,
      protocol: LIVENESS_PROTOCOL,
      lanes: Object.fromEntries(
        Object.keys(laneRecord).map((workspaceId) => [
          workspaceId,
          migratedLaneReasons(laneRecord[workspaceId], `${source}.lanes.${workspaceId}`)
        ])
      )
    },
    source,
    true
  );
}

function parseV4(record: JsonObject, source: string): LivenessState {
  const extensions = asObject(required(record, 'extensions', source), `${source}.extensions`);
  return parseCurrent(
    {
      ...record,
      protocol: LIVENESS_PROTOCOL,
      extensions: writeStalenessState(extensions, emptyStalenessState())
    },
    source,
    false
  );
}

export function parseLivenessState(raw: string, source: string): LivenessState {
  const record = asObject(parseJson(raw, source), source);
  const protocol = asString(required(record, 'protocol', source), `${source}.protocol`);
  if (protocol === LIVENESS_PROTOCOL_V1) return parseV1(record, source);
  if (protocol === LIVENESS_PROTOCOL_V2) return parseV2(record, source);
  if (protocol === LIVENESS_PROTOCOL_V3) return parseCurrent(record, source, true);
  if (protocol === LIVENESS_PROTOCOL_V4) return parseV4(record, source);
  // v5 differs from the current protocol only in the wake vocabulary, which no persisted v5 record
  // can carry a v6 token for, so retagging is the whole migration.
  if (protocol === LIVENESS_PROTOCOL_V5) return parseCurrent({ ...record, protocol: LIVENESS_PROTOCOL }, source, false);
  if (protocol === LIVENESS_PROTOCOL) return parseCurrent(record, source, false);
  throw new BoundaryParseError('liveness-state', source, `unsupported protocol ${JSON.stringify(protocol)}`);
}
