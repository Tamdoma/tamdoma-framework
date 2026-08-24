#!/usr/bin/env bun

import {
  parseArtifactState,
  parseDiagnosticsRecord,
  parsePairFile,
  type BenchResumePolicy,
  type DiscoveredPair
} from '../pair-orchestrator';
import { latestCoverage } from './liveness-boundaries';
import {
  BENIGN_REPEAT_EXIT_CLASSES,
  classifyDriverCoverage,
  driverAcknowledgedStep,
  driverFailureEvidence,
  FAILURE_EXIT_CLASSES,
  SUPPRESSION_REPEAT_LIMIT
} from './liveness-driver-coverage';
import type { DriverObservation, DriverOutcomeSummary } from './liveness-model';
import { observationFromDecision } from './liveness-observation';
import { assert } from './liveness-policy';
import { statusFixture } from './liveness-self-test-fixtures';

const FIXTURE_NOW = '2026-08-01T00:10:00.000Z';

function liveCoverage(resumePolicy: BenchResumePolicy): DriverObservation {
  return {
    coverage: [{ benchStateKeyFingerprint: 'bench', reference: 'd1', resumePolicy, targetKey: 'issue:fixture' }],
    outcomes: [],
    cursor: 'd1',
    kind: 'live',
    pid: 3,
    runId: 'run-1'
  };
}

function assertCoverageClassification(): void {
  assert(
    classifyDriverCoverage({
      driver: {
        coverage: [],
        outcomes: [],
        cursor: null,
        kind: 'absent',
        pid: null,
        reason: 'watch-process-missing',
        runId: null
      },
      targetKey: 'issue:fixture',
      benchFingerprint: 'bench',
      now: FIXTURE_NOW
    }) === 'uncovered',
    'expected absent driver supervision work'
  );
  assert(
    classifyDriverCoverage({
      driver: {
        coverage: [],
        outcomes: [],
        cursor: null,
        kind: 'degraded',
        pid: 3,
        reason: 'diagnostics-malformed',
        runId: 'run-1'
      },
      targetKey: 'issue:fixture',
      benchFingerprint: 'bench',
      now: FIXTURE_NOW
    }) === 'degraded',
    'expected degraded live driver to fail quiet'
  );
  assert(
    classifyDriverCoverage({
      driver: liveCoverage('cooldown-retry'),
      targetKey: 'issue:fixture',
      benchFingerprint: 'bench',
      now: FIXTURE_NOW
    }) === 'covered',
    'expected cooldown retry to remain driver-covered'
  );
  assert(
    classifyDriverCoverage({
      driver: liveCoverage('pending-owner'),
      targetKey: 'issue:fixture',
      benchFingerprint: 'bench',
      now: FIXTURE_NOW
    }) === 'covered',
    'expected pending owner to remain driver-covered'
  );
  assert(
    classifyDriverCoverage({
      driver: liveCoverage('state-change-only'),
      targetKey: 'issue:fixture',
      benchFingerprint: 'bench',
      now: FIXTURE_NOW
    }) === 'residue',
    'expected matching state-change-only bench residue'
  );
  assert(
    classifyDriverCoverage({
      driver: liveCoverage('state-change-only'),
      targetKey: 'issue:fixture',
      benchFingerprint: 'stale',
      now: FIXTURE_NOW
    }) === 'failing',
    'expected a state-change-only bench whose state already moved to stop extending coverage'
  );
  assertStateChangeBenchFailure();
  assertFailureEvidence();
  assertChangedCoverage();
}

function assertStateChangeBenchFailure(): void {
  assert(
    driverFailureEvidence({
      driver: liveCoverage('state-change-only'),
      targetKey: 'issue:fixture',
      benchFingerprint: 'stale',
      now: FIXTURE_NOW
    })?.reason === 'bench-state-changed',
    'expected a stale state-change-only bench to surface its specific reason'
  );
}

function outcomeDriver(
  overrides: Partial<Extract<DriverOutcomeSummary, { outcome: 'suppressed' }>>
): DriverObservation {
  return {
    coverage: [],
    outcomes: [
      {
        targetKey: 'issue:fixture',
        phase: 'I-ready',
        nextStep: 'implementation.execute',
        exitClass: 'owned-pending',
        outcome: 'suppressed',
        reason: 'owned-pending',
        reference: 'd1',
        repeatCount: 1,
        observedAt: '2026-08-01T00:09:30.000Z',
        ...overrides
      }
    ],
    cursor: 'd1',
    kind: 'live',
    pid: 3,
    runId: 'run-1'
  };
}

// Deliverable 1's contract: a journal row that reports failure or a storm is not progress. The
// bench fingerprint is present in every case, so the only thing separating these from `covered` is
// what the outcome says.
function assertFailureEvidence(): void {
  const request = (driver: DriverObservation): Parameters<typeof classifyDriverCoverage>[0] => ({
    driver,
    targetKey: 'issue:fixture',
    benchFingerprint: 'bench',
    now: FIXTURE_NOW,
    step: { phase: 'I-ready', nextStep: 'implementation.execute' }
  });
  for (const exitClass of FAILURE_EXIT_CLASSES) {
    assert(
      classifyDriverCoverage(request(outcomeDriver({ exitClass, reason: exitClass }))) === 'failing',
      `expected ${exitClass} evidence to stop extending coverage`
    );
    assert(
      driverFailureEvidence(request(outcomeDriver({ exitClass, reason: exitClass })))?.exitClass === exitClass,
      `expected ${exitClass} evidence to name its own reason`
    );
  }
  assert(
    classifyDriverCoverage(request(outcomeDriver({ repeatCount: SUPPRESSION_REPEAT_LIMIT }))) === 'suppressed',
    'expected a suppression inside the repeat bound to stay an ordinary suppression'
  );
  const stormOverrides = { exitClass: 'stale', reason: 'stale', repeatCount: SUPPRESSION_REPEAT_LIMIT + 2 };
  assert(
    classifyDriverCoverage(request(outcomeDriver(stormOverrides))) === 'failing',
    'expected a suppression storm past the repeat bound to escalate'
  );
  assert(
    driverAcknowledgedStep(request(outcomeDriver(stormOverrides))) === false,
    'expected a suppression storm to count as unacknowledged'
  );
  for (const exitClass of BENIGN_REPEAT_EXIT_CLASSES) {
    assert(
      classifyDriverCoverage(
        request(outcomeDriver({ exitClass, reason: exitClass, repeatCount: SUPPRESSION_REPEAT_LIMIT + 2 }))
      ) === 'suppressed',
      `expected repeated ${exitClass} against a named owner to stay an ordinary suppression`
    );
  }
  // An owned bench that has spent its re-observation budget holds forever and takes no further
  // reading, so its repeats are the one owner-shaped suppression that must not read as benign.
  assert(
    classifyDriverCoverage(
      request(
        outcomeDriver({
          exitClass: 'owned-unresolved',
          reason: 'owned-unresolved',
          repeatCount: SUPPRESSION_REPEAT_LIMIT + 2
        })
      )
    ) === 'failing',
    'expected an owned bench past its re-observation budget to escalate instead of repeating benignly'
  );
  assert(
    driverAcknowledgedStep(
      request({
        ...outcomeDriver({}),
        outcomes: [
          {
            targetKey: 'issue:fixture',
            phase: 'I-ready',
            nextStep: 'implementation.execute',
            exitClass: 'dispatched',
            outcome: 'dispatch-started',
            startEvidence: 'observed-start',
            reference: 'd1',
            repeatCount: 1,
            observedAt: '2026-08-01T00:09:30.000Z'
          }
        ]
      })
    ),
    'expected a current-step dispatch start to acknowledge the step'
  );
}

function assertChangedCoverage(): void {
  const changed = latestCoverage([
    parseDiagnosticsRecord(
      '{"reference":"d1","kind":"bench","timestamp":"2026-08-01T00:00:00.000Z","pair":"fixture","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"old-bench","resumePolicy":"state-change-only"}',
      'old coverage'
    ),
    parseDiagnosticsRecord(
      '{"reference":"d2","kind":"decision-outcome","timestamp":"2026-08-01T00:00:30.000Z","pair":"fixture","tabId":"tab-1","target":"issue:fixture","phase":"I-ready","nextStep":"implementation.execute","exitClass":"owned-pending","outcome":"suppressed","reason":"owned-pending","classification":"idle","repeatCount":1}',
      'current outcome'
    ),
    parseDiagnosticsRecord(
      '{"reference":"d3","kind":"bench","timestamp":"2026-08-01T00:01:00.000Z","pair":"fixture","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"changed-bench","resumePolicy":"state-change-only"}',
      'changed coverage'
    )
  ]);
  const driver: DriverObservation = {
    coverage: changed.coverage,
    outcomes: changed.outcomes,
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
    changed.outcomes[0]?.outcome === 'suppressed' && changed.cursor === 'd3',
    'expected latest outcome and bench coverage to remain independent under interleaving'
  );
  assert(
    classifyDriverCoverage({
      driver: driver,
      targetKey: 'issue:fixture',
      benchFingerprint: 'changed-bench',
      now: FIXTURE_NOW
    }) === 'residue',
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

function benchObservationRequest(): Parameters<typeof observationFromDecision>[0] {
  const status = statusFixture('implementation.execute');
  return {
    artifacts: parseArtifactState(
      {
        implementationA: '',
        implementationB: '',
        implementationPlan: '',
        planningA: '',
        planningB: '',
        planningPlan: '',
        planningAlignment: ''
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
    now: FIXTURE_NOW,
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
  };
}

function assertBenchObservation(): void {
  const request = benchObservationRequest();
  const observation = observationFromDecision(request);
  assert(
    observation.authorizedActions.length === 0 || observation.authorizedActions[0]?.class === 'supervision-residue',
    'expected bench observation to be action-compatible'
  );
  assert(
    observation.quietReason?.includes('failing:state-change-only:bench-state-changed') === true,
    `expected a stale state-change-only bench to name its failure, got ${observation.quietReason}`
  );

  const startup = observationFromDecision({
    ...request,
    driver: { kind: 'live', coverage: [], outcomes: [], cursor: null, pid: 3, runId: 'run-2' }
  });
  assert(startup.quietReason === null, 'expected a new live run with a null cursor to receive startup grace');

  const missing = observationFromDecision({
    ...request,
    driver: { kind: 'live', coverage: [], outcomes: [], cursor: 'd1', pid: 3, runId: 'run-2' }
  });
  assert(
    missing.quietReason?.includes('no-current-driver-evidence') === true,
    `expected missing current evidence to degrade after driver work, got ${missing.quietReason}`
  );

  assertOutcomeEvidencePrecedence(request);
}

function assertOutcomeEvidencePrecedence(request: Parameters<typeof observationFromDecision>[0]): void {
  const suppression = {
    targetKey: 'issue:fixture',
    phase: 'I-ready',
    nextStep: 'implementation.execute' as const,
    exitClass: 'owned-pending',
    outcome: 'suppressed' as const,
    reason: 'owned-pending',
    reference: 'd2',
    repeatCount: 1,
    observedAt: '2026-08-01T00:06:00.000Z'
  };
  const suppressed = observationFromDecision({
    ...request,
    driver: { kind: 'live', coverage: [], outcomes: [suppression], cursor: 'd2', pid: 3, runId: 'run-2' }
  });
  assert(
    suppressed.quietReason?.includes('suppressed:owned-pending') === true,
    `expected current suppression evidence to degrade, got ${suppressed.quietReason}`
  );
  assertCycleOutcomeEvidence(request, suppression);

  const started = observationFromDecision({
    ...request,
    driver: {
      kind: 'live',
      coverage: [],
      outcomes: [{ ...suppression, outcome: 'dispatch-started', startEvidence: 'observed-start' }],
      cursor: 'd3',
      pid: 3,
      runId: 'run-2'
    }
  });
  assert(started.quietReason === null, 'expected current dispatch-started evidence to cover the target');

  const oldStep = observationFromDecision({
    ...request,
    driver: {
      kind: 'live',
      coverage: [],
      outcomes: [{ ...suppression, nextStep: 'fidelity.audit' }],
      cursor: 'd4',
      pid: 3,
      runId: 'run-2'
    }
  });
  assert(oldStep.quietReason === null, 'expected a fresh old-step outcome to avoid false current-step degradation');

  const staleOldStep = observationFromDecision({
    ...request,
    driver: {
      kind: 'live',
      coverage: [],
      outcomes: [{ ...suppression, nextStep: 'fidelity.audit', observedAt: '2026-08-01T00:00:30.000Z' }],
      cursor: 'd4',
      pid: 3,
      runId: 'run-2'
    }
  });
  assert(
    staleOldStep.quietReason?.includes('no-current-driver-evidence') === true,
    `expected an old-step outcome past the evidence grace window to degrade, got ${staleOldStep.quietReason}`
  );

  const ageUnknownOldStep = observationFromDecision({
    ...request,
    driver: {
      kind: 'live',
      coverage: [],
      outcomes: [{ ...suppression, nextStep: 'fidelity.audit', observedAt: '' }],
      cursor: 'd4',
      pid: 3,
      runId: 'run-2'
    }
  });
  assert(
    ageUnknownOldStep.quietReason === null,
    'expected an age-unknown old-step outcome to keep the pre-observedAt covered reading'
  );
}

function assertCycleOutcomeEvidence(
  request: Parameters<typeof observationFromDecision>[0],
  suppression: Extract<Extract<DriverObservation, { kind: 'live' }>['outcomes'][number], { outcome: 'suppressed' }>
): void {
  const cycleSuppressed = observationFromDecision({
    ...request,
    driver: {
      kind: 'live',
      coverage: [],
      outcomes: [{ ...suppression, exitClass: 'cycle-pending', reason: 'cycle-pending' }],
      cursor: 'd2-cycle',
      pid: 3,
      runId: 'run-2'
    }
  });
  assert(
    cycleSuppressed.quietReason?.includes('suppressed:cycle-pending') === true,
    `expected cycle suppression evidence to propagate to liveness, got ${cycleSuppressed.quietReason}`
  );
}

export function runLivenessCoverageSelfTests(): void {
  assertCoverageClassification();
  assertBenchObservation();
}
