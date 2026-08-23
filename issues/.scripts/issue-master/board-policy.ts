import type { IssuesOrchestrator } from '../lifecycle';
import type { BoardPushKnobs, BoardPushRecord, BoardPushState, BoardRow } from './board-model';
import {
  DEFAULT_BOARD_NEXT_STEP_WEIGHT,
  DEFAULT_BOARD_PHASE_WEIGHT,
  DEFAULT_BOARD_PUSH_AGE_FLOOR_MINUTES,
  DEFAULT_BOARD_PUSH_THRESHOLD,
  DEFAULT_BOARD_QUEUE_WEIGHT,
  DEFAULT_BOARD_SLOT_WEIGHT,
  boardRecord
} from './board-model';

export type BoardPushReason = 'age-floor' | 'escalation' | 'quiescence' | 'threshold';

export type BoardPushDecision =
  | { kind: 'hold'; debt: number; nextState: BoardPushState }
  | { kind: 'render'; debt: number; nextState: BoardPushState; reason: BoardPushReason };

export function boardPushKnobs(orchestrator: IssuesOrchestrator | undefined): BoardPushKnobs {
  const {
    age_floor_minutes = DEFAULT_BOARD_PUSH_AGE_FLOOR_MINUTES,
    next_step_weight = DEFAULT_BOARD_NEXT_STEP_WEIGHT,
    phase_weight = DEFAULT_BOARD_PHASE_WEIGHT,
    queue_weight = DEFAULT_BOARD_QUEUE_WEIGHT,
    slot_weight = DEFAULT_BOARD_SLOT_WEIGHT,
    threshold = DEFAULT_BOARD_PUSH_THRESHOLD
  } = orchestrator?.board_push ?? {};
  return {
    ageFloorMs: age_floor_minutes * 60_000,
    nextStepWeight: next_step_weight,
    phaseWeight: phase_weight,
    queueWeight: queue_weight,
    slotWeight: slot_weight,
    threshold
  };
}

function rowWeight(before: BoardPushRecord | undefined, now: BoardPushRecord, knobs: BoardPushKnobs): number {
  if (before === undefined) return knobs.phaseWeight;
  return (
    (before.phase === now.phase ? 0 : knobs.phaseWeight) +
    (before.next_step === now.next_step ? 0 : knobs.nextStepWeight) +
    (before.slots === now.slots && before.anomaly === now.anomaly ? 0 : knobs.slotWeight) +
    (before.queue === now.queue ? 0 : knobs.queueWeight)
  );
}

// Debt is a pure function of the last rendered board and the current one. Nothing accumulates
// across observations, so a board can never be owed twice for the same change, and a render that
// was never delivered never inflates the next decision.
export function boardDebt(state: BoardPushState, rows: readonly BoardRow[], knobs: BoardPushKnobs): number {
  const byKey = new Map(state.rows.map((record) => [record.target_key, record]));
  const present = new Set(rows.map((row) => row.targetKey));
  const departed = state.rows.filter((record) => !present.has(record.target_key)).length * knobs.phaseWeight;
  return rows.reduce((total, row) => total + rowWeight(byKey.get(row.targetKey), boardRecord(row), knobs), departed);
}

function selectReason(request: {
  ageDue: boolean;
  debt: number;
  escalationEdge: boolean;
  knobs: BoardPushKnobs;
  quiescenceEdge: boolean;
}): BoardPushReason | null {
  if (request.escalationEdge) return 'escalation';
  if (request.debt === 0) return null;
  if (request.debt >= request.knobs.threshold) return 'threshold';
  if (request.quiescenceEdge) return 'quiescence';
  return request.ageDue ? 'age-floor' : null;
}

// Four event-driven triggers, no timer: accumulated significance, the edge into quiescence, the
// first unhealthy observation since the last board, and an age comparison performed when an
// observation arrives. A zero-debt observation renders nothing except on the escalation edge,
// because an identical board is noise.
export function evaluateBoardPush(
  state: BoardPushState,
  rows: readonly BoardRow[],
  context: { knobs: BoardPushKnobs; nowMs: number; observedAt: string; unhealthy: boolean; working: boolean }
): BoardPushDecision {
  const debt = boardDebt(state, rows, context.knobs);
  const renderedAtMs = state.renderedAt === null ? null : Date.parse(state.renderedAt);
  const reason = selectReason({
    ageDue: renderedAtMs === null || context.nowMs - renderedAtMs >= context.knobs.ageFloorMs,
    debt,
    escalationEdge: context.unhealthy && !state.unhealthy,
    knobs: context.knobs,
    quiescenceEdge: state.working && !context.working
  });
  const latched = { ...state, unhealthy: context.unhealthy, working: context.working };
  if (reason === null) return { kind: 'hold', debt, nextState: latched };
  return {
    kind: 'render',
    debt,
    nextState: { ...latched, renderedAt: context.observedAt, rows: rows.map(boardRecord) },
    reason
  };
}
