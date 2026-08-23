#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import type {
  AuthorizedActionSummary,
  BoardObservation,
  LivenessState,
  TargetObservation,
  TargetReconcileFacts,
  WatchdogEvaluation
} from './liveness-model';
import { emptyTargetReconcileFacts } from './liveness-model';
import { assert, deriveHealth, evaluateWatchdog, nextState, targetFingerprint } from './liveness-policy';
import {
  emptyReconcileState,
  parseReconcileState,
  reconcileDifferences,
  renderReconcileDifferences,
  writeReconcileState,
  type ReconcileDifferenceKind
} from './reconcile';
import { assertThrows, baseObservation } from './liveness-self-test-fixtures';

const NOW = '2026-08-01T00:00:00.000Z';
const NOW_MS = Date.parse(NOW);

function reconcileTarget(request: {
  actions?: readonly AuthorizedActionSummary[];
  facts?: Partial<TargetReconcileFacts>;
  phase?: IssuePhase;
  targetPath?: string;
}): TargetObservation {
  const targetPath = request.targetPath ?? 'fixture';
  const target: TargetObservation = {
    actionObservations: [],
    authorizedActions: request.actions ?? [],
    benchStateKeyFingerprint: null,
    containment: null,
    inputWaitKeys: [],
    phase: request.phase ?? 'I-ready',
    quietReason: null,
    reconcile: { ...emptyTargetReconcileFacts(), ...request.facts },
    targetFingerprint: '',
    targetKey: `issue:${targetPath}`,
    targetPath
  };
  return { ...target, targetFingerprint: targetFingerprint(target) };
}

function observationWith(targets: readonly TargetObservation[]): BoardObservation {
  const base = baseObservation([]);
  return {
    ...base,
    targets,
    health: deriveHealth({ driver: base.driver, lanes: base.lanes, targets })
  };
}

function wakeFor(previous: LivenessState | null, targets: readonly TargetObservation[]): WatchdogEvaluation {
  return evaluateWatchdog(previous, observationWith(targets), NOW_MS);
}

function assertReconcileWake(evaluation: WatchdogEvaluation, kind: ReconcileDifferenceKind, message: string): void {
  assert(evaluation.kind === 'wake-pane' && evaluation.reason === 'reconcile', message);
  assert(
    parseReconcileState(evaluation.nextState.extensions).differences.some((entry) => entry.kind === kind),
    `${message} (expected a ${kind} difference)`
  );
}

// Incident 1: a dispatch that failed transport twice and benched keeps journaling, so the target
// stayed inside the driver-evidence grace and the watchdog never woke.
function assertTransportFailureBench(): void {
  assertReconcileWake(
    wakeFor(null, [
      reconcileTarget({
        facts: {
          coverage: 'failing',
          failureReason: 'command-transport:command transport failure',
          nextStep: 'implementation.execute'
        }
      })
    ]),
    'driver-failure',
    'expected a transport-failure bench to wake through the reconciler'
  );
}

// Incident 2: owned-pending suppression re-journals on every cycle, so coverage never lapsed for the
// storm's whole duration. The storm counts as unacknowledged, so the owed bell survives it.
function assertSuppressionStorm(): void {
  const evaluation = wakeFor(null, [
    reconcileTarget({
      facts: {
        acknowledged: false,
        coverage: 'failing',
        failureReason: 'owned-pending:owned-pending repeat=8',
        nextStep: 'implementation.execute'
      }
    })
  ]);
  assertReconcileWake(evaluation, 'driver-failure', 'expected a suppression storm to wake through the reconciler');
  assertReconcileWake(evaluation, 'dispatch-owed', 'expected a suppression storm to leave the step unacknowledged');
}

// Incident 3: merge finalize removed the target from the board and nothing woke the issue-master for
// its post-merge duties until the operator typed into the pane.
function assertMergeCompletionWake(): void {
  const before = nextState(
    null,
    observationWith([
      reconcileTarget({
        facts: { acknowledged: true, coverage: 'covered', nextStep: 'merge.execute' },
        phase: 'D-merge'
      })
    ])
  );
  assertReconcileWake(
    wakeFor(before, []),
    'merge-completed',
    'expected merge completion to wake the issue-master for post-merge duties'
  );
}

function assertProvisionalPairDoesNotReportMergeCompletion(): void {
  assert(
    reconcileDifferences({ previousTargetKeys: ['seed:intake'], targets: [] }).length === 0,
    'expected a provisional seed pair to stay outside lifecycle merge-completion evidence'
  );
}

// Incident 4: `merge.execute` is merger-seat work outside the driver's dispatch vocabulary, so a
// D-merge arrival produced no authorized action and the null-fingerprint gate stayed shut.
function assertMergeReadyWake(): void {
  assertReconcileWake(
    wakeFor(null, [
      reconcileTarget({
        facts: { acknowledged: true, coverage: 'covered', nextStep: 'merge.execute' },
        phase: 'D-merge'
      })
    ]),
    'merge-ready',
    'expected a D-merge arrival to wake without an authorized driver action'
  );
}

// Incident 5: the completion edge of a resumed amendment step never chained the follow-on execute
// dispatch. Disk says the step is owed; the journal never acknowledged it.
function assertPostAmendmentDispatchChain(): void {
  assertReconcileWake(
    wakeFor(null, [
      reconcileTarget({ facts: { acknowledged: false, coverage: 'covered', nextStep: 'implementation.execute' } })
    ]),
    'dispatch-owed',
    'expected an unacknowledged next_step to wake even while the driver reads as covered'
  );
}

function assertDeadPaneDetection(): void {
  assertReconcileWake(
    wakeFor(null, [
      reconcileTarget({
        facts: {
          acknowledged: true,
          coverage: 'covered',
          deadPanes: [{ paneId: 'wR:p9', runtime: 'pi' as const, slot: 'b' as const }],
          nextStep: 'implementation.execute'
        }
      })
    ]),
    'dead-pane',
    'expected a declared pane absent from herdr to appear in the difference list'
  );
}

// The healthy path keeps its own gate: an acknowledged step on a covered target with a live pane
// owes nothing, so the reconciler adds no wake and no fingerprint churn.
function assertHealthyBoardStaysQuiet(): void {
  const healthy = [
    reconcileTarget({ facts: { acknowledged: true, coverage: 'covered', nextStep: 'implementation.execute' } })
  ];
  const state = nextState(null, observationWith(healthy));
  assert(
    parseReconcileState(state.extensions).differences.length === 0,
    'expected an acknowledged, covered target to owe nothing'
  );
  assert(
    state.authorizedActionFingerprint === null && wakeFor(null, healthy).kind === 'quiet',
    'expected a healthy board with no authorized action to stay quiet'
  );
}

// A blocked pane is a live driver mid-work; redelivery must not double-fire against it.
function assertLiveDriverIsNotDoubleFired(): void {
  const state = nextState(
    null,
    observationWith([
      reconcileTarget({
        facts: { acknowledged: false, coverage: 'covered', nextStep: 'implementation.execute', paneBlocked: true }
      })
    ])
  );
  assert(
    parseReconcileState(state.extensions).differences.length === 0,
    'expected an occupied pane to suppress the owed-bell redelivery'
  );
}

// A delivered reconcile wake acknowledges its own difference set, so an unchanged board does not
// re-wake on the next event.
function assertDeliveredReconcileWakeSettles(): void {
  const targets = [
    reconcileTarget({ facts: { acknowledged: true, coverage: 'covered', nextStep: 'merge.execute' }, phase: 'D-merge' })
  ];
  const first = wakeFor(null, targets);
  assert(first.kind === 'wake-pane', 'expected the first D-merge arrival to wake');
  const delivered = {
    ...first.nextState,
    lanes: Object.fromEntries(
      Object.entries(first.nextState.lanes).map(([workspaceId, lane]) => [
        workspaceId,
        { ...lane, lastSuccessfullyDeliveredActionFingerprint: first.actionFingerprint }
      ])
    )
  };
  assert(wakeFor(delivered, targets).kind === 'quiet', 'expected a delivered reconcile wake to settle the board');
}

function assertReconcileCodec(): void {
  const differences = reconcileDifferences({
    previousTargetKeys: [],
    targets: [
      reconcileTarget({
        facts: { coverage: 'failing', failureReason: 'command-transport:x', nextStep: 'implementation.execute' }
      })
    ]
  });
  const written = writeReconcileState({}, { ...emptyReconcileState(), differences });
  assert(
    parseReconcileState(written).differences.length === differences.length,
    'expected the reconcile extension to round trip'
  );
  assert(parseReconcileState({}).differences.length === 0, 'expected an absent reconcile extension to read empty');
  assertThrows(
    () => parseReconcileState({ issue_master_reconcile: { protocol: 'issue-master-reconcile/v2', differences: [] } }),
    'expected issue-master-reconcile/v1'
  );
  assert(
    renderReconcileDifferences([]).startsWith('Reconcile: 0 differences') &&
      renderReconcileDifferences(differences).includes('driver-failure'),
    'expected the single-pass render to name the difference list'
  );
}

export function runReconcileSelfTests(): void {
  assertTransportFailureBench();
  assertSuppressionStorm();
  assertMergeCompletionWake();
  assertProvisionalPairDoesNotReportMergeCompletion();
  assertMergeReadyWake();
  assertPostAmendmentDispatchChain();
  assertDeadPaneDetection();
  assertHealthyBoardStaysQuiet();
  assertLiveDriverIsNotDoubleFired();
  assertDeliveredReconcileWakeSettles();
  assertReconcileCodec();
}
