import type { ActionObservation, TargetObservation } from './liveness-model';
import { emptyTargetReconcileFacts } from './liveness-model';
import { assert } from './liveness-policy';
import {
  classifyWakeReason,
  emptyInputWaitState,
  dueStalenessEntries,
  emptyStalenessState,
  emptyWakeObservableState,
  ISSUE_MASTER_INPUT_WAITS_EXTENSION_KEY,
  ISSUE_MASTER_INPUT_WAITS_PROTOCOL,
  ISSUE_MASTER_WAKE_OBSERVABLES_EXTENSION_KEY,
  observeInputWaits,
  observeWakeObservables,
  nextStalenessState,
  parseInputWaitState,
  parseStalenessState,
  parseWakeObservableState,
  wakeActionKey,
  writeInputWaitState,
  writeStalenessState,
  withDeliveredStaleness,
  writeWakeObservableState,
  type InputWaitState,
  type WakeObservableState
} from './wake-observables';

function assertThrows(run: () => unknown, fragment: string): void {
  let message: string | null = null;
  try {
    run();
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  assert(message !== null && message.includes(fragment), `expected a rejection containing ${fragment}, got ${message}`);
}

function action(semanticKey: string, outcome: ActionObservation['outcome']): ActionObservation {
  return { actionId: `id-${semanticKey}`, fingerprint: 'fp', outcome, prompt: '/x', semanticKey, slot: 'b' };
}

function target(request: {
  actions?: readonly ActionObservation[];
  phase?: TargetObservation['phase'];
  targetKey?: string;
}): TargetObservation {
  return {
    actionObservations: request.actions ?? [],
    authorizedActions: [],
    benchStateKeyFingerprint: null,
    containment: null,
    inputWaitKeys: [],
    phase: request.phase ?? 'I-ready',
    quietReason: null,
    reconcile: emptyTargetReconcileFacts(),
    targetFingerprint: 'tf',
    targetKey: request.targetKey ?? 'issue:alpha',
    targetPath: 'alpha'
  };
}

function state(targets: readonly TargetObservation[]): WakeObservableState {
  return observeWakeObservables(targets);
}

function runDerivationSelfTests(): void {
  const observed = state([
    target({ targetKey: 'issue:beta', actions: [action('implementation_execute', 'authorized')] }),
    target({
      targetKey: 'issue:alpha',
      actions: [action('check_review', 'target-unsettled'), action('repair_execute', 'covered-by-driver')]
    })
  ]);
  assert(
    observed.targets.map((entry) => entry.target_key).join(',') === 'issue:alpha,issue:beta',
    'expected observables ordered by target key'
  );
  assert(
    observed.targets[0].pane_blocked_keys.join(',') === 'b|check_review' &&
      observed.targets[0].driver_blocked_keys.join(',') === 'b|repair_execute' &&
      observed.targets[0].action_keys.join(',') === 'b|check_review,b|repair_execute',
    'expected pane and driver occupancy to be recorded separately from the observed action set'
  );
  assert(
    wakeActionKey({ semanticKey: 'implementation_execute', slot: 'a' }) === 'a|implementation_execute',
    'expected the action key to carry the slot'
  );
}

function runCodecSelfTests(): void {
  const observed = state([target({ actions: [action('implementation_execute', 'occupied-input')] })]);
  const extensions = writeWakeObservableState({ other: { kept: true } }, observed);
  assert(extensions.other !== undefined, 'expected foreign extension namespaces to survive the write');
  const parsed = parseWakeObservableState(extensions);
  assert(
    JSON.stringify(parsed) === JSON.stringify(observed),
    `expected a byte-stable round trip, got ${JSON.stringify(parsed)}`
  );
  assert(
    JSON.stringify(parseWakeObservableState({})) === JSON.stringify(emptyWakeObservableState()),
    'expected an absent namespace to parse as empty rather than to fail'
  );
  assertThrows(
    () =>
      parseWakeObservableState({
        [ISSUE_MASTER_WAKE_OBSERVABLES_EXTENSION_KEY]: { protocol: 'issue-master-wake-observables/v2', targets: [] }
      }),
    'expected issue-master-wake-observables/v1'
  );
  assertThrows(
    () =>
      parseWakeObservableState({
        [ISSUE_MASTER_WAKE_OBSERVABLES_EXTENSION_KEY]: {
          protocol: 'issue-master-wake-observables/v1',
          targets: [{ ...JSON.parse(JSON.stringify(observed.targets[0])), extra: true }]
        }
      }),
    'unexpected key'
  );
}

function runInputWaitCodecSelfTests(): void {
  const waits: InputWaitState = {
    protocol: ISSUE_MASTER_INPUT_WAITS_PROTOCOL,
    current: ['b|repair_execute', 'a|check_review'],
    delivered: ['b|implementation_execute']
  };
  const parsed = parseInputWaitState(writeInputWaitState({ other: { kept: true } }, waits));
  assert(
    parsed.current.join(',') === 'a|check_review,b|repair_execute' &&
      parsed.delivered.join(',') === 'b|implementation_execute',
    'expected stable sorted input-wait state'
  );
  assert(
    JSON.stringify(parseInputWaitState({})) === JSON.stringify(emptyInputWaitState()),
    'expected an absent input-wait namespace to parse as empty'
  );
  assert(
    observeInputWaits([
      { ...target({ targetKey: 'issue:beta' }), inputWaitKeys: ['b|implementation_execute'] },
      { ...target({ targetKey: 'issue:alpha' }), inputWaitKeys: ['a|check_review', 'b|implementation_execute'] }
    ]).join(',') ===
      'issue:alpha|a|check_review,issue:alpha|b|implementation_execute,issue:beta|b|implementation_execute',
    'expected a sorted target-qualified union of waits'
  );
  assertThrows(
    () =>
      parseInputWaitState({
        [ISSUE_MASTER_INPUT_WAITS_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_INPUT_WAITS_PROTOCOL,
          current: [],
          delivered: [],
          extra: true
        }
      }),
    'unexpected key'
  );
  assertThrows(
    () =>
      parseInputWaitState({
        [ISSUE_MASTER_INPUT_WAITS_EXTENSION_KEY]: {
          protocol: 'issue-master-input-waits/v2',
          current: [],
          delivered: []
        }
      }),
    ISSUE_MASTER_INPUT_WAITS_PROTOCOL
  );
}

function runStalenessSelfTests(): void {
  const blocked = state([target({ actions: [action('implementation_execute', 'target-unsettled')] })]);
  const first = nextStalenessState(emptyStalenessState(), blocked, '2026-08-01T00:00:00.000Z');
  const carried = nextStalenessState(first, blocked, '2026-08-01T00:01:00.000Z');
  assert(
    carried.entries[0].first_observed_at === '2026-08-01T00:00:00.000Z' &&
      dueStalenessEntries(carried, Date.parse('2026-08-01T00:02:00.000Z')).length === 1,
    'expected a blocked key to retain its first observation and become due at 120 seconds'
  );
  const delivered = withDeliveredStaleness(carried, '2026-08-01T00:02:00.000Z');
  assert(
    dueStalenessEntries(delivered, Date.parse('2026-08-01T00:03:00.000Z')).length === 0,
    'expected one delivery for an unchanged expiry'
  );
  const cleared = nextStalenessState(delivered, state([]), '2026-08-01T00:03:00.000Z');
  const rearmed = nextStalenessState(cleared, blocked, '2026-08-01T00:04:00.000Z');
  assert(
    rearmed.entries[0].first_observed_at === '2026-08-01T00:04:00.000Z' && rearmed.entries[0].delivered_at === null,
    'expected a cleared and re-blocked key to re-arm'
  );
  const parsed = parseStalenessState(writeStalenessState({}, rearmed));
  assert(JSON.stringify(parsed) === JSON.stringify(rearmed), 'expected staleness codec round trip');
  assertThrows(
    () =>
      parseStalenessState({
        issue_master_staleness: {
          protocol: 'issue-master-staleness/v1',
          entries: [{ ...rearmed.entries[0], extra: true }]
        }
      }),
    'unexpected key'
  );
}

// One classification per observable, each proved by moving exactly that observable and nothing else.
function runClassificationSelfTests(): void {
  const settled = [action('implementation_execute', 'authorized')];
  const paneBlocked = [action('implementation_execute', 'target-unsettled')];
  const driverBlocked = [action('implementation_execute', 'covered-by-driver')];
  assert(
    classifyWakeReason(emptyWakeObservableState(), state([target({ actions: settled })])) === 'lifecycle',
    'expected a target with no prior record to read as a lifecycle change'
  );
  assert(
    classifyWakeReason(
      state([target({ actions: settled, phase: 'I-ready' })]),
      state([target({ actions: settled, phase: 'C-ready' })])
    ) === 'lifecycle',
    'expected a phase move to read as lifecycle'
  );
  assert(
    classifyWakeReason(
      state([target({ actions: settled })]),
      state([target({ actions: [action('check_review', 'authorized')] })])
    ) === 'run-status',
    'expected a different action set at the same phase to read as run-status'
  );
  assert(
    classifyWakeReason(state([target({ actions: paneBlocked })]), state([target({ actions: settled })])) ===
      'agent-settled',
    'expected a released pane to read as agent-settled'
  );
  assert(
    classifyWakeReason(state([target({ actions: driverBlocked })]), state([target({ actions: settled })])) ===
      'agent-settled',
    'expected a released driver hold to read as agent-settled too'
  );
  assert(
    classifyWakeReason(state([target({ actions: settled })]), state([target({ actions: settled })])) === 'file-change',
    'expected an unmoved observable set to fall through to the residual file-change reason'
  );
  assert(
    classifyWakeReason(state([target({ actions: settled })]), state([])) === 'lifecycle',
    'expected a target leaving the board to read as lifecycle'
  );
}

// A poll can move several targets at once; the wake must name the most structural of them so the
// issue-master reads the phase boundary before the surface edit.
function runPrioritySelfTest(): void {
  const previous = state([
    target({ targetKey: 'issue:alpha', actions: [action('implementation_execute', 'target-unsettled')] }),
    target({ targetKey: 'issue:beta', actions: [action('check_review', 'authorized')], phase: 'C-ready' })
  ]);
  const next = state([
    target({ targetKey: 'issue:alpha', actions: [action('implementation_execute', 'authorized')] }),
    target({ targetKey: 'issue:beta', actions: [action('check_review', 'authorized')], phase: 'D-merge' })
  ]);
  assert(
    classifyWakeReason(previous, next) === 'lifecycle',
    'expected the phase boundary to outrank the released pane'
  );
}

export function runWakeObservableSelfTests(): void {
  runDerivationSelfTests();
  runCodecSelfTests();
  runInputWaitCodecSelfTests();
  runStalenessSelfTests();
  runClassificationSelfTests();
  runPrioritySelfTest();
}
