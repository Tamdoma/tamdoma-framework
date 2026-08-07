import {
  parseArtifactState,
  parseDiagnosticsRecord,
  parsePairFile,
  type BenchResumePolicy,
  type DiscoveredPair
} from '../pair-orchestrator';

import { latestCoverage } from './liveness-boundaries';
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
import { classifyDriverCoverage, observationFromDecision } from './liveness-observation';
import { renderLivenessState } from './liveness-persistence';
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
  assertThrows,
  baseObservation,
  emptyContainmentExtensions,
  FIXTURE_WORKSPACE_ID,
  knownV1Fixture,
  observationAt,
  statusFixture
} from './liveness-self-test-fixtures';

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

function assertKnownV1Conversion(): void {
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
    () => parseLivenessState(JSON.stringify({ ...v1, protocol: 'issue-master-liveness/v3' }), 'future'),
    'unsupported protocol'
  );
}

function deliveredDigestState(): LivenessState {
  const wake = evaluateWatchdog(null, baseObservation([actionFixture()]), Date.parse('2026-08-01T00:00:00.000Z'));
  assert(
    wake.kind === 'wake-pane' && wake.reason === 'digest' && wake.prompt.includes('changed=fixture'),
    'expected digest wake'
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
    reappeared.kind === 'wake-pane' && reappeared.reason === 'digest',
    'expected the same action to wake after an intervening empty board'
  );
  return delivered;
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
    working.kind === 'quiet' && working.nextState.lanes[FIXTURE_WORKSPACE_ID].transport.kind === 'latched-deadman',
    'expected due deadman to latch while working'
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
    working.kind === 'quiet' && working.nextState.lanes[FIXTURE_WORKSPACE_ID].transport.kind === 'latched-deadman',
    'expected a later deadman to latch after an earlier delivery'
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
      driver: { coverage: [], cursor: null, kind: 'degraded', pid: 4, reason: 'diagnostics-malformed', runId: 'run' },
      health: { kind: 'degraded', reasons: ['diagnostics-malformed'] }
    },
    Date.parse('2026-08-01T00:29:00.000Z')
  );
  assert(degraded.kind === 'quiet', 'expected degraded driver to stay quiet');
}

function liveCoverage(resumePolicy: BenchResumePolicy): DriverObservation {
  return {
    coverage: [{ benchStateKeyFingerprint: 'bench', reference: 'd1', resumePolicy, targetKey: 'issue:fixture' }],
    cursor: 'd1',
    kind: 'live',
    pid: 3,
    runId: 'run-1'
  };
}

function assertCoverageClassification(): void {
  assert(
    classifyDriverCoverage(
      { coverage: [], cursor: null, kind: 'absent', pid: null, reason: 'watch-process-missing', runId: null },
      'issue:fixture',
      'bench'
    ) === 'uncovered',
    'expected absent driver supervision work'
  );
  assert(
    classifyDriverCoverage(
      { coverage: [], cursor: null, kind: 'degraded', pid: 3, reason: 'diagnostics-malformed', runId: 'run-1' },
      'issue:fixture',
      'bench'
    ) === 'degraded',
    'expected degraded live driver to fail quiet'
  );
  assert(
    classifyDriverCoverage(liveCoverage('cooldown-retry'), 'issue:fixture', 'bench') === 'covered',
    'expected cooldown retry to remain driver-covered'
  );
  assert(
    classifyDriverCoverage(liveCoverage('pending-owner'), 'issue:fixture', 'bench') === 'covered',
    'expected pending owner to remain driver-covered'
  );
  assert(
    classifyDriverCoverage(liveCoverage('state-change-only'), 'issue:fixture', 'bench') === 'residue',
    'expected matching state-change-only bench residue'
  );
  assert(
    classifyDriverCoverage(liveCoverage('state-change-only'), 'issue:fixture', 'stale') === 'covered',
    'expected stale bench key to remain driver-covered'
  );
  assertChangedCoverage();
}

function assertChangedCoverage(): void {
  const changed = latestCoverage([
    parseDiagnosticsRecord(
      '{"reference":"d1","kind":"bench","timestamp":"2026-08-01T00:00:00.000Z","pair":"fixture","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"old-bench","resumePolicy":"state-change-only"}',
      'old coverage'
    ),
    parseDiagnosticsRecord(
      '{"reference":"d2","kind":"bench","timestamp":"2026-08-01T00:01:00.000Z","pair":"fixture","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"changed-bench","resumePolicy":"state-change-only"}',
      'changed coverage'
    )
  ]);
  const driver: DriverObservation = {
    coverage: changed.coverage,
    cursor: changed.cursor,
    kind: 'live',
    pid: 3,
    runId: 'run-1'
  };
  assert(
    changed.coverage[0]?.benchStateKeyFingerprint === 'changed-bench',
    'expected latest liveness coverage to receive the changed bench fingerprint'
  );
  assert(
    classifyDriverCoverage(driver, 'issue:fixture', 'changed-bench') === 'residue',
    'expected changed same-policy coverage to expose current supervision residue'
  );
}

function pairFixture(): DiscoveredPair {
  const paneBase = {
    cwd: 'd:/repo',
    runtime: 'claude' as const,
    status: 'idle' as const,
    tabId: 'tab-1',
    workspaceId: 'ws'
  };
  return {
    label: 'fixture',
    protocol: 1,
    repoRoot: 'd:/repo',
    slots: {
      a: { ...paneBase, paneId: 'pane-a', rect: { height: 10, width: 10, x: 0, y: 0 }, sessionId: 'a', slot: 'a' },
      b: { ...paneBase, paneId: 'pane-b', rect: { height: 10, width: 10, x: 11, y: 0 }, sessionId: 'b', slot: 'b' }
    },
    tabId: 'tab-1',
    version: '1',
    workspaceId: 'ws'
  };
}

function assertBenchObservation(): void {
  const status = statusFixture('implementation.execute');
  const observation = observationFromDecision({
    artifacts: parseArtifactState(
      {
        implementationA: '',
        implementationB: '',
        implementationPlan: '',
        planningA: '',
        planningB: '',
        planningPlan: ''
      },
      status
    ),
    config: {
      checkpoint_context_threshold: { claude: 120000 },
      grammar: { claude: { clear_command: '/clear', invocation: '/{skill}' } },
      issue_master_context_threshold: 150000,
      prompts: { implementation_execute: '{skill} {target_path}' }
    },
    controlRoot: 'D:/repo',
    decision: {
      actions: [{ id: 'implementation-execute', kind: 'standard', semanticKey: 'implementation_execute', slot: 'b' }],
      kind: 'dispatch'
    },
    driver: liveCoverage('state-change-only'),
    pair: pairFixture(),
    pairFile: parsePairFile(
      'a:\n  runtime: claude\n  model: m\n  role: strategist\n  tab_id: tab-1\n  workspace_id: ws\n  pane_id: pane-a\n  session_id: a\nb:\n  runtime: claude\n  model: m\n  role: implementer\n  tab_id: tab-1\n  workspace_id: ws\n  pane_id: pane-b\n  session_id: b\n',
      'pair.yaml'
    ),
    phase: 'I-ready',
    readSurface: () => ({ kind: 'empty-input' }),
    status,
    target: {
      artifactRoot: 'issues/open/fixture',
      controlRoot: 'd:/repo',
      pairFilePath: 'issues/open/fixture/pair.yaml',
      pairRoot: 'issues/open/fixture',
      phase: 'I-ready',
      sharedArtifactPaths: [],
      slug: 'fixture',
      stateFilePath: 'issues/open/fixture/state.yaml',
      target: 'issue'
    },
    targetRef: { phase: 'I-ready', slug: 'fixture', stateFilePath: 'issues/open/fixture/state.yaml', target: 'issue' }
  });
  assert(
    observation.authorizedActions.length === 0 || observation.authorizedActions[0]?.class === 'supervision-residue',
    'expected bench observation to be action-compatible'
  );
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
      phase: 'I-ready',
      quietReason: null,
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

export function runLivenessPolicySelfTests(): { deliveredDeadman: LivenessState; elapsed: number } {
  assertRoundTripAndStop();
  assertLegacyAbsentReasonNormalization();
  assertKnownV1Conversion();
  const deliveredDeadman = assertDeliveredDeadman(deliveredDigestState());
  assertHealthPolicy();
  assertCoverageClassification();
  const changed = changedSlugs({ 'issue:fixture': 'x', 'issue:gone': 'old' }, [
    baseObservation([actionFixture()]).targets[0]
  ]);
  assert(changed.join('|') === 'fixture|gone', `expected changed slug detection, got ${changed.join('|')}`);
  assertBenchObservation();
  return { deliveredDeadman, elapsed: runBenchmark() };
}
