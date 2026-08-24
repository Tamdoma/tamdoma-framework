import { parseLivenessState } from './liveness-codec';
import type {
  DriverObservation,
  HealthState,
  IssueMasterObservation,
  BoardObservation,
  LivenessState,
  TargetObservation,
  TransportState
} from './liveness-model';
import { emptyTargetReconcileFacts } from './liveness-model';
import { renderLivenessState } from './liveness-persistence';
import { runLivenessCoverageSelfTests } from './liveness-coverage-self-test';
import { assertDeadLaneTransientReasonHealing, assertKnownProtocolConversions } from './liveness-migration-self-test';
import { assertPaneStalenessPolicy } from './liveness-staleness-self-test';
import {
  assert,
  changedSlugs,
  evaluateStop,
  evaluateWatchdog,
  nextState,
  targetFingerprint,
  withCommittedTransport,
  withDeliveredTransport
} from './liveness-policy';
import {
  actionFixture,
  baseObservation,
  emptyContainmentExtensions,
  FIXTURE_WORKSPACE_ID,
  inputWaitObservation,
  observationAt
} from './liveness-self-test-fixtures';
import { assertProvisionalPairProjection } from './provisional-pair-self-test';

function assertRoundTripAndStop(): void {
  const parsed = parseLivenessState(
    renderLivenessState({
      ...nextState(null, baseObservation([actionFixture()])),
      extensions: { custom: { ok: true } }
    }),
    'roundtrip'
  );
  assert(parsed.extensions.custom !== undefined, 'expected extension preservation');
  const blocked = evaluateStop(null, baseObservation([actionFixture()]));
  assert(
    blocked.kind === 'block-stop' && blocked.reason.includes('fixture implementation-execute[b]'),
    'expected stop block reason'
  );
  assert(evaluateStop(null, baseObservation([])).kind === 'quiet', 'expected quiet stop evaluation');
}

function assertLegacyAbsentReasonNormalization(): void {
  const rendered = renderLivenessState(nextState(null, baseObservation([actionFixture()])));
  assert(
    rendered.split('"watch-process-missing"').length === 2,
    'expected exactly one absent reason literal in the rendered state'
  );
  const parsed = parseLivenessState(rendered.replace('"watch-process-missing"', '"orch-tab-missing"'), 'legacy');
  assert(
    parsed.driver.kind === 'absent' && parsed.driver.reason === 'watch-process-missing',
    `expected the retired absent reason to normalize, got ${JSON.stringify(parsed.driver)}`
  );
}

function deliveredDigestState(): LivenessState {
  const wake = evaluateWatchdog(null, baseObservation([actionFixture()]), Date.parse('2026-08-01T00:00:00.000Z'));
  assert(
    wake.kind === 'wake-pane' && wake.reason === 'lifecycle' && wake.prompt.includes('changed=fixture'),
    'expected a first-sighting wake to name the lifecycle observable'
  );
  const delivered = withDeliveredTransport(
    withCommittedTransport(wake.nextState, {
      actionFingerprint: wake.actionFingerprint,
      committedAt: '2026-08-01T00:00:01.000Z',
      prompt: wake.prompt,
      reason: wake.reason,
      workspaceId: FIXTURE_WORKSPACE_ID
    }),
    {
      actionFingerprint: wake.actionFingerprint,
      committedAt: '2026-08-01T00:00:01.000Z',
      deliveredAt: '2026-08-01T00:00:02.000Z',
      prompt: wake.prompt,
      reason: wake.reason,
      workspaceId: FIXTURE_WORKSPACE_ID
    }
  );
  const quiet = evaluateWatchdog(delivered, baseObservation([actionFixture()]), Date.parse('2026-08-01T00:05:00.000Z'));
  assert(quiet.kind === 'quiet', 'expected same digest to stay quiet after delivery');
  const empty = evaluateWatchdog(quiet.nextState, baseObservation([]), Date.parse('2026-08-01T00:06:00.000Z'));
  assert(
    empty.kind === 'quiet' && empty.nextState.authorizedActionFingerprint === null,
    'expected an empty board after delivery to stay quiet'
  );
  const reappeared = evaluateWatchdog(
    empty.nextState,
    baseObservation([actionFixture()]),
    Date.parse('2026-08-01T00:07:00.000Z')
  );
  assert(
    reappeared.kind === 'wake-pane' && reappeared.reason === 'run-status',
    'expected the same action to wake after an intervening empty board, naming the action set that returned'
  );
  return delivered;
}

function mixedInputWaitObservation(): BoardObservation {
  const observation = baseObservation([actionFixture({ targetKey: 'issue:alpha', targetPath: 'alpha' })]);
  const target = { ...observation.targets[0], inputWaitKeys: ['b|implementation_execute'] };
  return { ...observation, targets: [{ ...target, targetFingerprint: targetFingerprint(target) }] };
}

type WakePaneEvaluation = Extract<ReturnType<typeof evaluateWatchdog>, { kind: 'wake-pane' }>;

function deliverWake(wake: WakePaneEvaluation, committedAt: string, deliveredAt: string): LivenessState {
  return withDeliveredTransport(
    withCommittedTransport(wake.nextState, {
      actionFingerprint: wake.actionFingerprint,
      committedAt,
      prompt: wake.prompt,
      reason: wake.reason,
      workspaceId: FIXTURE_WORKSPACE_ID
    }),
    {
      actionFingerprint: wake.actionFingerprint,
      committedAt,
      deliveredAt,
      prompt: wake.prompt,
      reason: wake.reason,
      workspaceId: FIXTURE_WORKSPACE_ID
    }
  );
}

function assertInputWaitRoundTrip(delivered: LivenessState): void {
  const roundTrip = parseLivenessState(renderLivenessState(delivered), 'input-wait roundtrip');
  assert(
    roundTrip.protocol === 'issue-master-liveness/v6' &&
      roundTrip.lanes[FIXTURE_WORKSPACE_ID].lastWake?.reason === 'input-wait' &&
      roundTrip.lanes[FIXTURE_WORKSPACE_ID].lastWake?.changedSlugs.join(',') === 'alpha',
    'expected a v4 input-wait transport and last-wake record to round trip with the reported target'
  );
}

function assertInputWaitPolicy(): void {
  const first = evaluateWatchdog(
    null,
    inputWaitObservation(['alpha'], ['alpha', 'beta']),
    Date.parse('2026-08-01T00:00:00.000Z')
  );
  assert(
    first.kind === 'wake-pane' &&
      first.reason === 'input-wait' &&
      first.prompt === '/issue-master wake changed=alpha reason=input-wait' &&
      first.nextState.authorizedActionFingerprint === null,
    'expected an input wait to wake independently of an authorized action without naming an ordinary sibling'
  );
  const pending = evaluateWatchdog(
    first.nextState,
    inputWaitObservation(['alpha'], ['alpha', 'beta']),
    Date.parse('2026-08-01T00:00:01.000Z')
  );
  assert(
    pending.kind === 'wake-pane' &&
      pending.reason === 'input-wait' &&
      pending.actionFingerprint === first.actionFingerprint,
    'expected refused delivery to remain due with a stable input-wait fingerprint'
  );
  const delivered = deliverWake(first, '2026-08-01T00:00:01.000Z', '2026-08-01T00:00:02.000Z');
  assertInputWaitRoundTrip(delivered);
  const unchanged = evaluateWatchdog(
    delivered,
    inputWaitObservation(['alpha'], ['alpha', 'beta']),
    Date.parse('2026-08-01T00:00:03.000Z')
  );
  assert(unchanged.kind === 'quiet', 'expected a delivered unchanged waiting set to stay quiet');
  const expanded = evaluateWatchdog(
    unchanged.nextState,
    inputWaitObservation(['alpha', 'beta'], ['alpha', 'beta']),
    Date.parse('2026-08-01T00:00:04.000Z')
  );
  assert(
    expanded.kind === 'wake-pane' && expanded.prompt.includes('changed=alpha,beta'),
    'expected one wake to name the full expanded waiting set'
  );
  const expandedDelivered = deliverWake(expanded, '2026-08-01T00:00:05.000Z', '2026-08-01T00:00:06.000Z');
  const cleared = evaluateWatchdog(
    expandedDelivered,
    inputWaitObservation([], ['alpha', 'beta']),
    Date.parse('2026-08-01T00:00:07.000Z')
  );
  assert(
    cleared.kind === 'wake-pane' && cleared.prompt === '/issue-master wake changed=none reason=input-wait',
    'expected clearing the delivered waiting set to wake with changed=none'
  );
}

function assertInputWaitPreservesDigestWake(): void {
  const observation = mixedInputWaitObservation();
  const inputWaitWake = evaluateWatchdog(null, observation, Date.parse('2026-08-01T00:10:00.000Z'));
  assert(
    inputWaitWake.kind === 'wake-pane' &&
      inputWaitWake.reason === 'input-wait' &&
      inputWaitWake.nextState.authorizedActionFingerprint !== null &&
      inputWaitWake.actionFingerprint !== inputWaitWake.nextState.authorizedActionFingerprint,
    'expected input-wait precedence to retain its own fingerprint on a mixed board'
  );
  const delivered = deliverWake(inputWaitWake, '2026-08-01T00:10:01.000Z', '2026-08-01T00:10:02.000Z');
  const digestWake = evaluateWatchdog(delivered, observation, Date.parse('2026-08-01T00:10:03.000Z'));
  assert(
    digestWake.kind === 'wake-pane' &&
      digestWake.reason === 'file-change' &&
      digestWake.actionFingerprint === digestWake.nextState.authorizedActionFingerprint,
    'expected the preempted digest wake to remain due after input-wait delivery'
  );
}

function assertInputWaitKeepsDeliveredDigestQuiet(deliveredDigest: LivenessState): void {
  const observation = baseObservation([actionFixture()]);
  const target = { ...observation.targets[0], inputWaitKeys: ['b|implementation_execute'] };
  const waiting = { ...observation, targets: [{ ...target, targetFingerprint: targetFingerprint(target) }] };
  const inputWaitWake = evaluateWatchdog(deliveredDigest, waiting, Date.parse('2026-08-01T00:10:04.000Z'));
  assert(
    inputWaitWake.kind === 'wake-pane' &&
      inputWaitWake.reason === 'input-wait' &&
      inputWaitWake.actionFingerprint === inputWaitWake.nextState.authorizedActionFingerprint,
    'expected input-wait over an unchanged delivered digest to retain the digest fingerprint'
  );
  const delivered = deliverWake(inputWaitWake, '2026-08-01T00:10:05.000Z', '2026-08-01T00:10:06.000Z');
  const roundTrip = parseLivenessState(renderLivenessState(delivered), 'delivered digest input-wait roundtrip');
  const unchanged = evaluateWatchdog(roundTrip, waiting, Date.parse('2026-08-01T00:10:07.000Z'));
  assert(unchanged.kind === 'quiet', 'expected input-wait over an unchanged delivered digest to stay quiet');
}

function assertDeadmanTiming(prior: LivenessState): ReturnType<typeof evaluateWatchdog> {
  const startup = evaluateWatchdog(
    null,
    observationAt('2026-08-01T00:00:00.000Z'),
    Date.parse('2026-08-01T00:00:00.000Z')
  );
  assert(startup.kind === 'quiet', 'expected startup deadman to stay quiet');
  const before = evaluateWatchdog(
    prior,
    observationAt('2026-08-01T00:29:59.000Z'),
    Date.parse('2026-08-01T00:29:59.000Z')
  );
  assert(before.kind === 'quiet', 'expected 29:59 deadman to stay quiet');
  const deadline = evaluateWatchdog(
    prior,
    observationAt('2026-08-01T00:30:00.000Z'),
    Date.parse('2026-08-01T00:30:00.000Z')
  );
  assert(deadline.kind === 'wake-pane' && deadline.reason === 'deadman', 'expected 30:00 deadman wake');
  const working = evaluateWatchdog(
    prior,
    observationAt('2026-08-01T00:30:00.000Z', 'working'),
    Date.parse('2026-08-01T00:30:00.000Z')
  );
  assert(
    working.kind === 'wake-pane' &&
      working.reason === 'deadman' &&
      working.nextState.lanes[FIXTURE_WORKSPACE_ID].transport.kind === 'latched-deadman',
    'expected a due deadman to latch and deliver in the same cycle while working'
  );
  const stillWorking = evaluateWatchdog(
    working.nextState,
    observationAt('2026-08-01T00:31:00.000Z', 'working', 9),
    Date.parse('2026-08-01T00:31:00.000Z')
  );
  assert(
    stillWorking.kind === 'wake-pane' && stillWorking.reason === 'deadman',
    'expected an undelivered latched deadman to stay deliverable while the pane never reads idle'
  );
  const latched = evaluateWatchdog(
    working.nextState,
    observationAt('2026-08-01T00:31:00.000Z', 'idle', 9),
    Date.parse('2026-08-01T00:31:00.000Z')
  );
  assert(latched.kind === 'wake-pane' && latched.reason === 'deadman', 'expected latched deadman to wake once idle');
  return deadline;
}

function assertDeliveredDeadman(delivered: LivenessState): LivenessState {
  const priorTransport: TransportState = { kind: 'idle' };
  const priorLane = delivered.lanes[FIXTURE_WORKSPACE_ID];
  const prior = {
    ...delivered,
    observedAt: '2026-08-01T00:00:00.000Z',
    lanes: {
      ...delivered.lanes,
      [FIXTURE_WORKSPACE_ID]: {
        ...priorLane,
        lastActivityAt: '2026-08-01T00:00:00.000Z',
        lastSuccessfullyDeliveredActionFingerprint: null,
        lastWake: null,
        transport: priorTransport
      }
    }
  };
  const initialWake = evaluateWatchdog(prior, baseObservation([]), Date.parse('2026-08-01T00:30:00.000Z'));
  assert(initialWake.kind === 'wake-pane' && initialWake.reason === 'deadman', 'expected deadman wake');
  const deadline = assertDeadmanTiming(prior);
  assert(deadline.kind === 'wake-pane', 'expected deadline wake fixture');
  const deliveredDeadman = withDeliveredTransport(
    withCommittedTransport(deadline.nextState, {
      actionFingerprint: deadline.actionFingerprint,
      committedAt: '2026-08-01T00:30:01.000Z',
      prompt: deadline.prompt,
      reason: deadline.reason,
      workspaceId: FIXTURE_WORKSPACE_ID
    }),
    {
      actionFingerprint: deadline.actionFingerprint,
      committedAt: '2026-08-01T00:30:01.000Z',
      deliveredAt: '2026-08-01T00:30:02.000Z',
      prompt: deadline.prompt,
      reason: deadline.reason,
      workspaceId: FIXTURE_WORKSPACE_ID
    }
  );
  const after = evaluateWatchdog(
    deliveredDeadman,
    observationAt('2026-08-01T00:31:00.000Z'),
    Date.parse('2026-08-01T00:31:00.000Z')
  );
  assert(after.kind === 'quiet', 'expected delivery to clear pending deadman until a new deadline');
  assertPostDeliveryLatch(deliveredDeadman);
  return deliveredDeadman;
}

function assertPostDeliveryLatch(deliveredDeadman: LivenessState): void {
  const working = evaluateWatchdog(
    deliveredDeadman,
    observationAt('2026-08-01T01:00:02.000Z', 'working'),
    Date.parse('2026-08-01T01:00:02.000Z')
  );
  assert(
    working.kind === 'wake-pane' &&
      working.reason === 'deadman' &&
      working.nextState.lanes[FIXTURE_WORKSPACE_ID].transport.kind === 'latched-deadman',
    'expected a later deadman to latch and deliver after an earlier delivery'
  );
  const latched = evaluateWatchdog(
    working.nextState,
    observationAt('2026-08-01T01:01:00.000Z', 'idle', 10),
    Date.parse('2026-08-01T01:01:00.000Z')
  );
  assert(
    latched.kind === 'wake-pane' && latched.reason === 'deadman',
    'expected the post-delivery deadman latch to survive working-to-idle activity'
  );
}

function assertHealthPolicy(): void {
  const dead = evaluateWatchdog(
    null,
    {
      ...baseObservation([]),
      health: { kind: 'dead', reasons: ['absent'] },
      lanes: {
        [FIXTURE_WORKSPACE_ID]: {
          ...baseObservation([]).lanes[FIXTURE_WORKSPACE_ID],
          issueMaster: {
            paneId: null,
            revision: null,
            rootRefusal: null,
            selection: 'absent',
            sessionId: null,
            stateChangeSeq: null,
            status: null,
            tabId: null
          },
          health: { kind: 'dead', reasons: ['absent'] }
        }
      }
    },
    Date.parse('2026-08-01T00:00:00.000Z')
  );
  assert(dead.kind === 'record-dead', 'expected dead issue master record');
  const degraded = evaluateWatchdog(
    null,
    {
      ...baseObservation([]),
      driver: {
        coverage: [],
        outcomes: [],
        cursor: null,
        kind: 'degraded',
        pid: 4,
        reason: 'diagnostics-malformed',
        runId: 'run'
      },
      health: { kind: 'degraded', reasons: ['diagnostics-malformed'] }
    },
    Date.parse('2026-08-01T00:29:00.000Z')
  );
  assert(degraded.kind === 'quiet', 'expected degraded driver to stay quiet');
}

function benchmarkObservation(): BoardObservation {
  const actions = Array.from({ length: 100 }, (_, index) =>
    actionFixture({ targetKey: `issue:fixture-${index}`, targetPath: `fixture-${index}` })
  );
  const issueMaster: IssueMasterObservation = {
    paneId: 'pane',
    revision: 1,
    rootRefusal: null,
    selection: 'matched',
    sessionId: 'session',
    stateChangeSeq: 1,
    status: 'idle',
    tabId: 'tab'
  };
  const driver: DriverObservation = {
    coverage: [],
    outcomes: [],
    cursor: null,
    kind: 'absent',
    pid: null,
    reason: 'watch-process-missing',
    runId: null
  };
  const health: HealthState = { kind: 'ok', reasons: [] };
  const targets = actions.map((action): TargetObservation => {
    const target: TargetObservation = {
      actionObservations: [
        {
          actionId: action.actionId,
          fingerprint: action.fingerprint,
          outcome: 'authorized',
          prompt: action.prompt,
          semanticKey: action.semanticKey,
          slot: action.slot
        }
      ],
      authorizedActions: [action],
      benchStateKeyFingerprint: null,
      containment: null,
      inputWaitKeys: [],
      phase: 'I-ready',
      quietReason: null,
      reconcile: emptyTargetReconcileFacts(),
      targetFingerprint: '',
      targetKey: action.targetKey,
      targetPath: action.targetPath
    };
    return { ...target, targetFingerprint: targetFingerprint(target) };
  });
  const base = baseObservation([]);
  return {
    currentObservationExtensions: emptyContainmentExtensions(),
    driver,
    health,
    lanes: {
      [FIXTURE_WORKSPACE_ID]: {
        ...base.lanes[FIXTURE_WORKSPACE_ID],
        issueMaster
      }
    },
    observedAt: '2026-08-01T00:00:00.000Z',
    targets
  };
}

function runBenchmark(): number {
  const observation = benchmarkObservation();
  const started = Date.now();
  let state: LivenessState | null = null;
  for (let index = 0; index < 100; index += 1) {
    state = evaluateWatchdog(state, observation, Date.parse('2026-08-01T00:00:00.000Z') + index).nextState;
  }
  const elapsed = Date.now() - started;
  assert(elapsed < 2_000, `expected 100 targets x100 benchmark under 2s, got ${elapsed}ms`);
  return elapsed;
}

export async function runLivenessPolicySelfTests(): Promise<{ deliveredDeadman: LivenessState; elapsed: number }> {
  assertRoundTripAndStop();
  assertLegacyAbsentReasonNormalization();
  assertKnownProtocolConversions();
  assertDeadLaneTransientReasonHealing();
  assertInputWaitPolicy();
  assertInputWaitPreservesDigestWake();
  assertPaneStalenessPolicy();
  await assertProvisionalPairProjection();
  const deliveredDigest = deliveredDigestState();
  assertInputWaitKeepsDeliveredDigestQuiet(deliveredDigest);
  const deliveredDeadman = assertDeliveredDeadman(deliveredDigest);
  assertHealthPolicy();
  runLivenessCoverageSelfTests();
  const changed = changedSlugs({ 'issue:fixture': 'x', 'issue:gone': 'old' }, [
    baseObservation([actionFixture()]).targets[0]
  ]);
  assert(changed.join('|') === 'fixture|gone', `expected changed slug detection, got ${changed.join('|')}`);
  return { deliveredDeadman, elapsed: runBenchmark() };
}
