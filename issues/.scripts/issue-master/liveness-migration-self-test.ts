import { parseLivenessState } from './liveness-codec';
import type { BoardObservation, LivenessState } from './liveness-model';
import { renderLivenessState } from './liveness-persistence';
import { assert, nextState, withDeliveredTransport } from './liveness-policy';
import {
  actionFixture,
  assertThrows,
  baseObservation,
  emptyContainmentExtensions,
  FIXTURE_WORKSPACE_ID,
  knownV1Fixture,
  withoutOutcomes
} from './liveness-self-test-fixtures';
import { withEventSourceState } from './watchdog/event-source-observation';

export function assertKnownProtocolConversions(): void {
  const current = nextState(null, baseObservation([actionFixture()]));
  assertPostconditionSurfaceCoverageRoundTrip(current);
  const v1 = knownV1Fixture(current);
  const converted = parseLivenessState(JSON.stringify(v1), 'known-v1');
  assert(Object.keys(converted.lanes).length === 0, 'expected v1 lane-local evidence to cold start');
  assert(
    converted.extensions.custom !== undefined && converted.extensions.session_handoff_bridge === undefined,
    'expected non-handoff v1 extension preservation and legacy handoff bridge removal'
  );
  assertThrows(() => parseLivenessState(JSON.stringify({ ...v1, extra: true }), 'malformed-v1'), 'unexpected key');
  assertThrows(
    () => parseLivenessState(JSON.stringify({ ...v1, protocol: 'issue-master-liveness/v7' }), 'future'),
    'unsupported protocol'
  );
  assertKnownV2Conversion(current);
  assertKnownV3Conversion(current);
  assertKnownV4Conversion(current);
  assertKnownV5Conversion(current);
}

function assertPostconditionSurfaceCoverageRoundTrip(current: LivenessState): void {
  const state: LivenessState = {
    ...current,
    driver: {
      coverage: [
        {
          benchStateKeyFingerprint: 'postcondition-surface',
          reference: 'd1',
          resumePolicy: 'postcondition-surface',
          targetKey: 'issue:fixture'
        }
      ],
      outcomes: [],
      cursor: 'd1',
      kind: 'live',
      pid: 123,
      runId: 'run'
    }
  };
  const parsed = parseLivenessState(renderLivenessState(state), 'postcondition-surface coverage');
  assert(
    parsed.driver.coverage[0]?.resumePolicy === 'postcondition-surface',
    'expected postcondition-surface driver coverage to round trip'
  );
}

// A v2 file differs only in the wake vocabulary, so the migration is proved on the one lane field
// that carried it: both the transport reason and the wake reason must land on `run-status` together,
// because the delivered-transport invariant compares them to each other.
function assertKnownV2Conversion(current: LivenessState): void {
  const delivered = withDeliveredTransport(current, {
    actionFingerprint: current.authorizedActions[0].fingerprint,
    committedAt: '2026-08-01T00:00:00.000Z',
    deliveredAt: '2026-08-01T00:00:01.000Z',
    prompt: '/issue-master wake changed=fixture reason=digest',
    reason: 'run-status',
    workspaceId: FIXTURE_WORKSPACE_ID
  });
  const rendered = JSON.parse(renderLivenessState(delivered)) as Record<string, unknown>;
  const legacyDriver = withoutOutcomes(rendered.driver as Record<string, unknown>);
  const v2 = JSON.parse(
    JSON.stringify({ ...rendered, protocol: 'issue-master-liveness/v2', driver: legacyDriver }).replaceAll(
      '"run-status"',
      '"digest"'
    )
  ) as Record<string, unknown>;
  const converted = parseLivenessState(JSON.stringify(v2), 'known-v2');
  const lane = converted.lanes[FIXTURE_WORKSPACE_ID];
  assert(
    converted.protocol === 'issue-master-liveness/v6' &&
      converted.driver.outcomes.length === 0 &&
      lane.transport.kind === 'delivered' &&
      lane.transport.reason === 'run-status' &&
      lane.lastWake?.reason === 'run-status',
    'expected the v2 digest bucket to migrate to run-status with empty driver outcomes'
  );
}

// A v3 file already carries the widened wake vocabulary and differs from v4 only by the absent
// driver outcome collection, so the conversion is proved on exactly that field.
function assertKnownV3Conversion(current: LivenessState): void {
  const rendered = JSON.parse(renderLivenessState(current)) as Record<string, unknown>;
  const driver = rendered.driver as Record<string, unknown>;
  const legacyDriver = withoutOutcomes(driver);
  const converted = parseLivenessState(
    JSON.stringify({ ...rendered, protocol: 'issue-master-liveness/v3', driver: legacyDriver }),
    'known-v3'
  );
  assert(
    converted.protocol === 'issue-master-liveness/v6' && converted.driver.outcomes.length === 0,
    'expected v3 driver evidence to migrate with empty outcomes'
  );
}

function assertKnownV4Conversion(current: LivenessState): void {
  const rendered = JSON.parse(renderLivenessState(current)) as Record<string, unknown>;
  const extensions = rendered.extensions as Record<string, unknown>;
  delete extensions.issue_master_staleness;
  const converted = parseLivenessState(
    JSON.stringify({ ...rendered, protocol: 'issue-master-liveness/v4', extensions }),
    'known-v4'
  );
  assert(
    converted.protocol === 'issue-master-liveness/v6' && converted.extensions.issue_master_staleness !== undefined,
    'expected v4 to migrate with an empty staleness extension'
  );
}

// A v5 file is shape-identical to the current protocol and differs only in the wake vocabulary
// `reconcile` joined, so the conversion is proved on the retag alone.
function assertKnownV5Conversion(current: LivenessState): void {
  const rendered = JSON.parse(renderLivenessState(current)) as Record<string, unknown>;
  const converted = parseLivenessState(
    JSON.stringify({ ...rendered, protocol: 'issue-master-liveness/v5' }),
    'known-v5'
  );
  assert(
    converted.protocol === 'issue-master-liveness/v6' && converted.extensions.issue_master_reconcile !== undefined,
    'expected v5 to retag onto the current protocol with its reconcile extension intact'
  );
}

function deadLaneObservation(): BoardObservation {
  return {
    currentObservationExtensions: emptyContainmentExtensions(),
    driver: {
      kind: 'absent',
      coverage: [],
      outcomes: [],
      cursor: null,
      pid: null,
      reason: 'watch-process-missing',
      runId: null
    },
    health: { kind: 'ok', reasons: [] },
    lanes: {
      ws: {
        issueMaster: {
          selection: 'absent',
          paneId: null,
          revision: null,
          rootRefusal: null,
          sessionId: null,
          stateChangeSeq: null,
          status: null,
          tabId: null
        },
        identity: { kind: 'absent' },
        degradedReasons: ['absent'],
        health: { kind: 'dead', reasons: ['absent'] }
      }
    },
    observedAt: '2026-08-01T00:00:00.000Z',
    targets: []
  };
}

// A pre-fix writer persisted dead/ambiguous lanes whose health missed transient reasons
// that degradedReasons unioned in, and derived the aggregate from that stale health.
// Current files must round trip; legacy bad files must heal; anything else still throws.
export function assertDeadLaneTransientReasonHealing(): void {
  const transient = 'herdr-event-source:reconnecting';
  const observation = withEventSourceState(deadLaneObservation(), 'reconnecting');
  const observedLane = observation.lanes.ws;
  assert(
    observedLane.health.kind === 'dead' &&
      observedLane.health.reasons.join('|') === observedLane.degradedReasons.join('|'),
    'expected event-source union to keep dead lane health aligned with degraded reasons'
  );
  const good = nextState(null, observation);
  const roundTrip = parseLivenessState(renderLivenessState(good), 'event-source dead lane').lanes.ws.health;
  assert(
    roundTrip.kind === 'dead' && roundTrip.reasons.includes(transient),
    'expected dead lane with transient event-source reason to round trip'
  );
  const bad: LivenessState = {
    ...good,
    health: { kind: 'dead', reasons: good.health.reasons.filter((reason) => reason !== `ws:${transient}`) },
    lanes: { ws: { ...good.lanes.ws, health: { kind: 'dead', reasons: ['absent'] } } }
  };
  const healed = parseLivenessState(renderLivenessState(bad), 'legacy dead lane heal');
  assert(
    healed.lanes.ws.health.kind === 'dead' && healed.lanes.ws.health.reasons.join('|') === `absent|${transient}`,
    'expected persisted dead lane health to heal to the degraded reason union'
  );
  assert(
    healed.health.kind === 'dead' && healed.health.reasons.includes(`ws:${transient}`),
    'expected healed aggregate health to regain the lane-qualified transient reason'
  );
  const disjoint: LivenessState = {
    ...good,
    lanes: { ws: { ...good.lanes.ws, health: { kind: 'dead', reasons: ['unrelated-reason'] } } }
  };
  assertThrows(
    () => parseLivenessState(renderLivenessState(disjoint), 'disjoint dead lane'),
    'lane health reasons must match degraded reasons'
  );
}
