import type {
  IssuesOrchestrator,
  OpenedRunStatusBlockEvent,
  RunStatusBlockRoute,
  RunStatusToken,
  VersionedRunStatus
} from '../lifecycle';
import { createVersionedRunStatus } from '../lifecycle';
import { assert } from './liveness-policy';
import {
  DEFAULT_BOARD_NEXT_STEP_WEIGHT,
  DEFAULT_BOARD_PHASE_WEIGHT,
  DEFAULT_BOARD_PUSH_AGE_FLOOR_MINUTES,
  DEFAULT_BOARD_PUSH_THRESHOLD,
  DEFAULT_BOARD_QUEUE_WEIGHT,
  DEFAULT_BOARD_SLOT_WEIGHT,
  ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY,
  ISSUE_MASTER_BOARD_PUSH_PROTOCOL,
  boardRecord,
  emptyBoardPushState,
  parseBoardPushState,
  type BoardPushKnobs,
  type BoardPushState,
  type BoardRow,
  writeBoardPushState
} from './board-model';
import { boardDebt, boardPushKnobs, evaluateBoardPush } from './board-policy';
import { finalizeBoardPush } from './board-push';
import { boardChangedCount, boardHeader, boardNextStepCell, renderBoard } from './board-render';
import { parkedAnomaly, slotsCell } from './board-sources';
import type { DiscoveredPair } from '../pair-orchestrator';
import { assertThrows } from './liveness-self-test-fixtures';

const KNOBS: BoardPushKnobs = { ...boardPushKnobs(undefined), ageFloorMs: 60_000 };

const OBSERVED_AT = '2026-08-12T10:00:00.000Z';

function row(
  request: {
    anomaly?: string;
    label?: string;
    nextStep?: string;
    phase?: BoardRow['phase'];
    queue?: string;
    slots?: string;
    targetKey?: string;
    wallOwner?: boolean;
  } = {}
): BoardRow {
  return {
    anomaly: request.anomaly ?? '',
    label: request.label ?? 'alpha',
    nextStep: request.nextStep ?? 'implementation.execute',
    phase: request.phase ?? 'I-ready',
    queue: request.queue ?? '',
    slots: request.slots ?? 'A idle, B idle',
    targetKey: request.targetKey ?? 'issue:alpha',
    wallOwner: request.wallOwner ?? false
  };
}

function state(
  request: {
    renderedAt?: string | null;
    rows?: readonly BoardRow[];
    unhealthy?: boolean;
    working?: boolean;
  } = {}
): BoardPushState {
  return {
    ...emptyBoardPushState(),
    renderedAt: request.renderedAt ?? null,
    rows: (request.rows ?? []).map(boardRecord),
    unhealthy: request.unhealthy ?? false,
    working: request.working ?? false
  };
}

function recentState(rows: readonly BoardRow[]): BoardPushState {
  return state({ renderedAt: OBSERVED_AT, rows });
}

function context(
  overrides: Partial<Parameters<typeof evaluateBoardPush>[2]> = {}
): Parameters<typeof evaluateBoardPush>[2] {
  return {
    knobs: KNOBS,
    nowMs: Date.parse(OBSERVED_AT),
    observedAt: OBSERVED_AT,
    unhealthy: false,
    working: false,
    ...overrides
  };
}

function runRenderedAtCodecSelfTest(): void {
  assertThrows(
    () =>
      parseBoardPushState({
        [ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_BOARD_PUSH_PROTOCOL,
          renderedAt: 'not-a-date',
          rows: [],
          unhealthy: false,
          working: false
        }
      }),
    'issue_master_board_push.renderedAt'
  );
  assertThrows(
    () =>
      parseBoardPushState({
        [ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_BOARD_PUSH_PROTOCOL,
          renderedAt: '2026-08-12T10:00:00Z',
          rows: [],
          unhealthy: false,
          working: false
        }
      }),
    'issue_master_board_push.renderedAt'
  );
}

function runCodecSelfTests(): void {
  const observed = state({
    renderedAt: OBSERVED_AT,
    rows: [row({ label: 'alpha', targetKey: 'issue:alpha' }), row({ label: 'beta', targetKey: 'issue:beta' })],
    unhealthy: true,
    working: true
  });
  assert(
    JSON.stringify(parseBoardPushState(writeBoardPushState({}, observed))) === JSON.stringify(observed),
    'expected board push codec round-trip'
  );
  assert(
    JSON.stringify(parseBoardPushState({})) === JSON.stringify(emptyBoardPushState()),
    'expected an absent board push namespace to parse as empty'
  );
  assertThrows(
    () =>
      parseBoardPushState({
        [ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]: {
          protocol: 'issue-master-board-push/v2',
          renderedAt: null,
          rows: [],
          unhealthy: false,
          working: false
        }
      }),
    ISSUE_MASTER_BOARD_PUSH_PROTOCOL
  );
  assertThrows(
    () =>
      parseBoardPushState({
        [ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_BOARD_PUSH_PROTOCOL,
          renderedAt: null,
          rows: [],
          unhealthy: false,
          working: false,
          extra: true
        }
      }),
    'unexpected key'
  );
  assertThrows(
    () =>
      parseBoardPushState({
        [ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_BOARD_PUSH_PROTOCOL,
          renderedAt: null,
          rows: [],
          unhealthy: 'yes',
          working: false
        }
      }),
    'issue_master_board_push.unhealthy'
  );
  assertThrows(
    () =>
      parseBoardPushState({
        [ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]: {
          protocol: ISSUE_MASTER_BOARD_PUSH_PROTOCOL,
          renderedAt: null,
          rows: [],
          unhealthy: false,
          working: 0
        }
      }),
    'issue_master_board_push.working'
  );
}

function runDebtSelfTests(): void {
  assert(boardDebt(emptyBoardPushState(), [row()], KNOBS) === KNOBS.phaseWeight, 'expected new target debt');
  assert(
    boardDebt(recentState([row({ phase: 'I-draft' })]), [row()], KNOBS) === KNOBS.phaseWeight,
    'expected phase move debt'
  );
  assert(
    boardDebt(recentState([row({ nextStep: 'fidelity.audit' })]), [row()], KNOBS) === KNOBS.nextStepWeight,
    'expected next-step move debt'
  );
  assert(
    boardDebt(recentState([row({ slots: 'A working, B idle' })]), [row()], KNOBS) === KNOBS.slotWeight,
    'expected slot move debt'
  );
  assert(
    boardDebt(recentState([row({ queue: 'queued behind issue:beta' })]), [row()], KNOBS) === KNOBS.queueWeight,
    'expected queue move debt'
  );
  assert(boardDebt(recentState([row()]), [], KNOBS) === KNOBS.phaseWeight, 'expected departed target debt');
  assert(boardDebt(recentState([row()]), [row()], KNOBS) === 0, 'expected identical rows to have no debt');
}

function runThresholdSelfTests(): void {
  const threshold = evaluateBoardPush(
    emptyBoardPushState(),
    [row(), row({ label: 'beta', targetKey: 'issue:beta' })],
    context()
  );
  assert(threshold.kind === 'render' && threshold.reason === 'threshold', 'expected threshold render');
  const belowThreshold = evaluateBoardPush(recentState([]), [row()], context());
  assert(belowThreshold.kind === 'hold', 'expected below-threshold change to hold');
}

function runQuiescenceSelfTests(): void {
  const quiescence = evaluateBoardPush(
    state({ renderedAt: OBSERVED_AT, rows: [row({ nextStep: 'fidelity.audit' })], working: true }),
    [row()],
    context({ working: false })
  );
  assert(quiescence.kind === 'render' && quiescence.reason === 'quiescence', 'expected quiescence render');
  const quietQuiescence = evaluateBoardPush(
    state({ renderedAt: OBSERVED_AT, rows: [row()], working: true }),
    [row()],
    context()
  );
  assert(quietQuiescence.kind === 'hold', 'expected quiescence without debt to hold');
}

function runEscalationSelfTests(): void {
  const escalation = evaluateBoardPush(recentState([row()]), [row()], context({ unhealthy: true }));
  assert(escalation.kind === 'render' && escalation.reason === 'escalation', 'expected escalation edge render');
  const latchedEscalation = evaluateBoardPush(
    state({ renderedAt: OBSERVED_AT, rows: [row()], unhealthy: true }),
    [row()],
    context({ unhealthy: true })
  );
  assert(latchedEscalation.kind === 'hold', 'expected escalation edge to latch');
}

function runAgeSelfTests(): void {
  const elapsed = parseBoardPushState(
    writeBoardPushState({}, state({ renderedAt: '2026-08-12T09:58:59.000Z', rows: [row()] }))
  );
  const ageFloor = evaluateBoardPush(elapsed, [row({ queue: 'queued behind issue:beta' })], context());
  assert(ageFloor.kind === 'render' && ageFloor.reason === 'age-floor', 'expected age-floor render');
  const ageWithoutChange = evaluateBoardPush(
    state({ renderedAt: '2026-08-12T09:58:59.000Z', rows: [row()] }),
    [row()],
    context()
  );
  assert(ageWithoutChange.kind === 'hold', 'expected age floor without debt to hold');
}

function runStateTransitionSelfTests(): void {
  const renderState = evaluateBoardPush(emptyBoardPushState(), [row()], context());
  assert(
    renderState.kind === 'render' &&
      renderState.nextState.renderedAt === OBSERVED_AT &&
      JSON.stringify(renderState.nextState.rows) === JSON.stringify([boardRecord(row())]),
    'expected render to advance board state'
  );
  const heldState = evaluateBoardPush(
    state({ renderedAt: OBSERVED_AT, rows: [row()], unhealthy: true, working: true }),
    [row()],
    context({ unhealthy: true, working: true })
  );
  assert(
    heldState.kind === 'hold' &&
      heldState.nextState.working === true &&
      heldState.nextState.unhealthy === true &&
      heldState.nextState.renderedAt === OBSERVED_AT &&
      JSON.stringify(heldState.nextState.rows) === JSON.stringify([boardRecord(row())]),
    'expected hold to latch edges without replacing the board'
  );
}

function runRenderFailureSelfTest(): void {
  const previous = recentState([row()]);
  const renderDecision = evaluateBoardPush(previous, [row()], context({ unhealthy: true }));
  let persisted = previous;
  assertThrows(
    () =>
      finalizeBoardPush(
        renderDecision,
        () => {
          throw new Error('commit read failed');
        },
        (nextState) => {
          persisted = nextState;
        }
      ),
    'commit read failed'
  );
  assert(persisted === previous, 'expected a failed board artifact to preserve the prior rendered state');
  const retryDecision = evaluateBoardPush(persisted, [row()], context({ unhealthy: true }));
  const boardPath = finalizeBoardPush(
    retryDecision,
    () => 'issues/run/issue-master/workspace/board-latest.md',
    (nextState) => {
      persisted = nextState;
    }
  );
  assert(
    retryDecision.kind === 'render' && boardPath !== null && persisted === retryDecision.nextState,
    'expected the next successful qualifying observation to render and persist the board'
  );
}

function runDecisionSelfTests(): void {
  runThresholdSelfTests();
  runQuiescenceSelfTests();
  runEscalationSelfTests();
  runAgeSelfTests();
  runStateTransitionSelfTests();
  runRenderFailureSelfTest();
}

function runRenderSelfTests(): void {
  assert(renderBoard('Header', [], []).includes('No active targets.'), 'expected empty board rendering');
  const rendered = renderBoard('Header', [row(), row({ label: 'a-longer-label', targetKey: 'issue:beta' })], []);
  const tableLines = rendered.split('\n').filter((line) => line.startsWith('|'));
  assert(new Set(tableLines.map((line) => line.length)).size === 1, 'expected board table alignment');
  assert(rendered.includes('*alpha'), 'expected an absent previous row to be marked');
  assert(
    !renderBoard('Header', [row()], [boardRecord(row())]).includes('*alpha'),
    'expected an unchanged row to be unmarked'
  );
  assert(
    boardNextStepCell(row({ nextStep: 'next', slots: 'A working', queue: 'queued', anomaly: 'oops' })) ===
      'next - A working; queued; oops' &&
      boardNextStepCell(row({ nextStep: '', slots: '', queue: '', anomaly: '' })) === '-',
    'expected next-step detail composition'
  );
  const identical = [boardRecord(row())];
  assert(
    boardHeader(OBSERVED_AT, 'abc123', boardChangedCount(identical, [row()])).includes('0 row(s) changed'),
    'expected an identical board to report zero changed rows'
  );
  const threePrevious = [
    boardRecord(row()),
    boardRecord(row({ label: 'beta', targetKey: 'issue:beta' })),
    boardRecord(row({ label: 'gamma', targetKey: 'issue:gamma' }))
  ];
  const threeCurrent = [
    row(),
    row({ label: 'beta', targetKey: 'issue:beta', phase: 'I-draft' }),
    row({ label: 'gamma', targetKey: 'issue:gamma', queue: 'queued behind issue:delta' })
  ];
  assert(
    boardHeader(OBSERVED_AT, 'abc123', boardChangedCount(threePrevious, threeCurrent)).includes('2 row(s) changed'),
    'expected the board header to count two changed rows out of three'
  );
  assert(
    boardChangedCount([boardRecord(row()), boardRecord(row({ label: 'beta', targetKey: 'issue:beta' }))], [row()]) ===
      1,
    'expected a departed target to count as a changed row'
  );
  const debtFirst = renderBoard(
    'Header',
    [row(), row({ label: 'zeta-wall-owner', targetKey: 'issue:zeta', wallOwner: true })],
    []
  );
  const bodyLines = debtFirst
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .slice(2);
  assert(
    bodyLines[0].includes('zeta-wall-owner') && bodyLines[1].includes('alpha'),
    'expected a wall-owning row ordered ahead of label order'
  );
}

function runDefaultKnobSelfTests(): void {
  const defaults = boardPushKnobs(undefined);
  assert(
    defaults.threshold === DEFAULT_BOARD_PUSH_THRESHOLD &&
      defaults.ageFloorMs === DEFAULT_BOARD_PUSH_AGE_FLOOR_MINUTES * 60_000 &&
      defaults.phaseWeight === DEFAULT_BOARD_PHASE_WEIGHT &&
      defaults.nextStepWeight === DEFAULT_BOARD_NEXT_STEP_WEIGHT &&
      defaults.slotWeight === DEFAULT_BOARD_SLOT_WEIGHT &&
      defaults.queueWeight === DEFAULT_BOARD_QUEUE_WEIGHT,
    'expected board push knob defaults'
  );
}

function runPartialKnobSelfTests(): void {
  const defaults = boardPushKnobs(undefined);
  const partial: IssuesOrchestrator = {
    board_push: { threshold: 9, queue_weight: 4 },
    checkpoint_context_threshold: { claude: 1 },
    issue_master_context_threshold: 1
  };
  const configured = boardPushKnobs(partial);
  assert(
    configured.threshold === 9 &&
      configured.queueWeight === 4 &&
      configured.ageFloorMs === defaults.ageFloorMs &&
      configured.phaseWeight === defaults.phaseWeight &&
      configured.nextStepWeight === defaults.nextStepWeight &&
      configured.slotWeight === defaults.slotWeight,
    'expected partial board push knobs to override only configured keys'
  );
}

function runKnobSelfTests(): void {
  runDefaultKnobSelfTests();
  runPartialKnobSelfTests();
}

function boardPair(): DiscoveredPair {
  const pane = (slot: 'a' | 'b', paneId: string) => ({
    slot,
    runtime: 'pi' as const,
    sessionId: 'session',
    status: slot === 'a' ? ('working' as const) : ('idle' as const),
    paneId,
    tabId: 'tab',
    workspaceId: 'workspace',
    cwd: 'D:/repo',
    rect: { x: 0, y: 0, width: 1, height: 1 }
  });
  return {
    tabId: 'tab',
    workspaceId: 'workspace',
    label: 'sample',
    repoRoot: 'D:/repo',
    protocol: 1,
    version: '1.0.0',
    slots: { a: pane('a', 'pane-a'), b: pane('b', 'pane-b') }
  };
}

function runPendingQuestionBoardSelfTests(): void {
  const pair = boardPair();
  const marker = {
    protocol: 'pending-question/v1' as const,
    pane_id: 'pane-b',
    question_id: 'question-1',
    opened_at: '2026-08-18T10:00:00.000Z'
  };
  assert(
    slotsCell(pair, { markers: new Map([['pane-b', marker]]), failures: new Set() }, () => null) ===
      'A working, B waiting-on-operator question=question-1',
    'expected a valid pending question to render on the on-demand board'
  );
  assert(
    slotsCell(
      pair,
      {
        markers: new Map([['pane-b', { ...marker, question_id: 'question-2' }]]),
        failures: new Set()
      },
      () => null
    ) === 'A working, B waiting-on-operator question=question-2',
    'expected a replacement pending question to replace the on-demand board identity'
  );
  assert(
    slotsCell(pair, { markers: new Map([['pane-b', marker]]), failures: new Set(['pane-a']) }, () => null) ===
      'A unknown, B waiting-on-operator question=question-1',
    'expected a malformed pane marker to render unknown beside a valid marker'
  );
  assert(
    slotsCell(pair, { markers: new Map(), failures: new Set() }, () => null) === 'A working, B idle',
    'expected unaffected panes to retain their existing status'
  );
}

// Problems 8.2: a settled pane claim is cross-checked against its prompt surface; a composer that is
// not a recognizable prompt contradicts the claim and the board says so instead of repeating it.
function runSettledSurfaceBoardSelfTests(): void {
  const pair = boardPair();
  const donePair: DiscoveredPair = {
    ...pair,
    slots: { a: pair.slots.a, b: { ...pair.slots.b, status: 'done' } }
  };
  const empty = { markers: new Map<string, never>(), failures: new Set<string>() };
  assert(
    slotsCell(donePair, empty, () => ({ kind: 'non-input', reason: 'unrecognized-surface' })) ===
      'A working, B done (unsettled surface)',
    'expected a settled claim over a non-input surface to render annotated'
  );
  assert(
    slotsCell(donePair, empty, () => ({ kind: 'empty-input' })) === 'A working, B done',
    'expected a settled claim over an empty prompt to render plain'
  );
  assert(
    slotsCell(donePair, empty, () => null) === 'A working, B done',
    'expected a failed surface read to render the claimed status plain'
  );
  const surfaceReads: string[] = [];
  slotsCell(pair, empty, (pane) => {
    surfaceReads.push(pane.paneId);
    return null;
  });
  assert(
    surfaceReads.length === 1 && surfaceReads[0] === 'pane-b',
    'expected the surface reader to run only for settled panes'
  );
}

// W4: a block the house-rule table did not cover holds at `block.resolve`, and the board says
// `parked` rather than leaving the operator to read a bare recovery token as work in progress.
function runParkedRowSelfTests(): void {
  const opened = (route: RunStatusBlockRoute): OpenedRunStatusBlockEvent => ({
    event: 'opened',
    block_id: '11111111-1111-4111-8111-111111111111',
    source_step: 'implementation.execute',
    slot: 'b',
    recorded_at: '2026-08-14T00:00:00.000Z',
    blocking_clause: 'clause',
    evidence: 'evidence',
    route
  });
  const status = (nextStep: RunStatusToken, events: readonly OpenedRunStatusBlockEvent[]): VersionedRunStatus =>
    createVersionedRunStatus(nextStep, {}, undefined, { events: [...events] });

  assert(
    parkedAnomaly(status('block.resolve', [opened({ kind: 'operator-decision', necessity: 'why' })])) === 'parked',
    'expected an uncovered operator-decision block to render the row parked'
  );
  assert(
    parkedAnomaly(status('block.resolve', [opened({ kind: 'pre-existing-quality-failure' })])) === 'parked',
    'expected an unresolved pre-existing-quality-failure block to render the row parked'
  );
  assert(
    parkedAnomaly(status('block.resolve', [opened({ kind: 'consult-round', route_target: 'implementation' })])) === '',
    'expected a route with its own automatic recovery to stay unmarked'
  );
  assert(
    parkedAnomaly(status('implementation.execute', [])) === '',
    'expected a target that is not at block.resolve to stay unmarked'
  );

  const parkedStatus = status('block.resolve', [opened({ kind: 'operator-decision', necessity: 'operator scope' })]);
  const parkedRow = row({ nextStep: parkedStatus.next_step, anomaly: parkedAnomaly(parkedStatus) });
  const renderedParked = renderBoard('Header', [parkedRow], []);
  assert(
    renderedParked.includes('| block.resolve - A idle, B idle; parked |') &&
      renderedParked.split('parked').length - 1 === 1,
    `expected a rendered board next-step cell to contain parked, got ${renderedParked}`
  );
}

export function runBoardSelfTests(): void {
  runPendingQuestionBoardSelfTests();
  runSettledSurfaceBoardSelfTests();
  runParkedRowSelfTests();
  runCodecSelfTests();
  runRenderedAtCodecSelfTest();
  runDebtSelfTests();
  runDecisionSelfTests();
  runRenderSelfTests();
  runKnobSelfTests();
}
