import { parseLivenessState } from './liveness-codec';
import type { LivenessState } from './liveness-model';
import { renderLivenessState } from './liveness-persistence';
import { assert, nextState, withDeliveredTransport } from './liveness-policy';
import {
  actionFixture,
  assertThrows,
  baseObservation,
  FIXTURE_WORKSPACE_ID,
  knownV1Fixture,
  withoutOutcomes
} from './liveness-self-test-fixtures';

export function assertKnownProtocolConversions(): void {
  const current = nextState(null, baseObservation([actionFixture()]));
  const v1 = knownV1Fixture(current);
  const converted = parseLivenessState(JSON.stringify(v1), 'known-v1');
  assert(Object.keys(converted.lanes).length === 0, 'expected v1 lane-local evidence to cold start');
  assert(
    converted.extensions.custom !== undefined && converted.extensions.session_handoff_bridge === undefined,
    'expected non-handoff v1 extension preservation and legacy handoff bridge removal'
  );
  assertThrows(() => parseLivenessState(JSON.stringify({ ...v1, extra: true }), 'malformed-v1'), 'unexpected key');
  assertThrows(
    () => parseLivenessState(JSON.stringify({ ...v1, protocol: 'issue-master-liveness/v5' }), 'future'),
    'unsupported protocol'
  );
  assertKnownV2Conversion(current);
  assertKnownV3Conversion(current);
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
    converted.protocol === 'issue-master-liveness/v4' &&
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
    converted.protocol === 'issue-master-liveness/v4' && converted.driver.outcomes.length === 0,
    'expected v3 driver evidence to migrate with empty outcomes'
  );
}
