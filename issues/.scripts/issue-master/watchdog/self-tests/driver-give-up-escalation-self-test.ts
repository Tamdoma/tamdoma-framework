#!/usr/bin/env bun

import { ESCALATION_HOLD_MS, parseIssueMasterEscalationState } from '../../../issue-master-liveness';
import { assert } from '../watchdog-contract';
import { parseLivenessState } from '../../liveness-codec';
import type { BoardObservation } from '../../liveness-model';
import { renderLivenessState } from '../../liveness-persistence';
import { nextState } from '../../liveness-policy';
import {
  LANE_LAUNCH_FAILURE_CAP,
  emptyLaneReconcileState,
  laneGiveUpReason,
  writeLaneReconcileState
} from '../../lane-reconciliation';
import { pollWatchdogOnce } from '../poll-cycle-api';
import type { EscalationDeliveryRequest } from '../escalation/escalation-model';
import type { WatchdogSelfTestContext } from './self-test-context';

const START = '2026-08-01T00:00:00.000Z';
const START_MS = Date.parse(START);

// The driver lane's ledger already at its launch-failure cap: the state the incident this test pins
// was observed in, where reconciliation gives up rather than launching again.
function cappedDriverExtensions(base: Readonly<Record<string, unknown>>) {
  const empty = emptyLaneReconcileState();
  return writeLaneReconcileState(base as never, {
    ...empty,
    lanes: {
      ...empty.lanes,
      driver: { absent_since: START, consecutive_failures: LANE_LAUNCH_FAILURE_CAP, last_launch_at: null }
    }
  });
}

export async function assertDriverGiveUpEscalates(context: WatchdogSelfTestContext): Promise<void> {
  const base = context.quietObservation();
  const seeded = nextState(null, { ...base, observedAt: START });
  const previous = parseLivenessState(
    renderLivenessState({ ...seeded, extensions: cappedDriverExtensions(seeded.extensions) }),
    'capped driver previous state'
  );
  const runHerdr = (args: readonly string[]): string => {
    if (args.join(' ') === 'api snapshot') return context.snapshotRaw({ cwd: context.root, status: 'idle' });
    if (args[0] === 'agent' && args[1] === 'prompt') return context.agentResultRaw('working');
    throw new Error(`unexpected capped-driver poll command ${args.join(' ')}`);
  };
  const observe = (observedAt: string) => (): BoardObservation => ({ ...base, observedAt, targets: [] });

  const blocked = context.createPollFixture({ observe: observe(START), previous, runHerdr, startMs: START_MS });
  const blockedState = await pollWatchdogOnce(context.scope, blocked.dependencies);
  assert(blocked.driverSpawns.length === 0, 'expected a capped driver lane to attempt no further launch');
  assert(
    blocked.warnings.every((record) => !('boundary' in record) || record.boundary !== 'supervision-lane'),
    'expected the capped driver give-up to emit no recurring supervision-lane warning'
  );
  assert(
    blockedState.health.kind === 'dead' && blockedState.health.reasons.includes(laneGiveUpReason('driver')),
    `expected the give-up to reach persisted health, got ${JSON.stringify(blockedState.health)}`
  );
  assert(
    parseIssueMasterEscalationState(blockedState.extensions).episode !== null,
    'expected the give-up to open an escalation episode'
  );

  const deliveries: EscalationDeliveryRequest[] = [];
  const held = context.createPollFixture({
    deliverEscalation: (delivery: EscalationDeliveryRequest) => {
      deliveries.push(delivery);
      return { kind: 'delivered' as const };
    },
    observe: observe(new Date(START_MS + ESCALATION_HOLD_MS).toISOString()),
    previous: blockedState,
    runHerdr,
    startMs: START_MS + ESCALATION_HOLD_MS
  });
  await pollWatchdogOnce(context.scope, held.dependencies);
  assert(
    deliveries.length === 1 && deliveries[0].action === 'escalate',
    `expected exactly one escalation at the hold boundary, got ${deliveries.length}`
  );
  assert(
    deliveries[0].payload.summary.includes(laneGiveUpReason('driver')),
    'expected the delivered payload to name the driver give-up reason'
  );
}
