import type { IssuePhase } from '../lifecycle';
import type { JsonValue } from './liveness-model';
import { BoundaryParseError } from './liveness-model';
import { asArray, asBoolean, asObject, asString, assertExactKeys, required } from './json-boundary';

export const ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY = 'issue_master_board_push';
export const ISSUE_MASTER_BOARD_PUSH_PROTOCOL = 'issue-master-board-push/v1';

export const DEFAULT_BOARD_PUSH_THRESHOLD = 6;
export const DEFAULT_BOARD_PUSH_AGE_FLOOR_MINUTES = 45;
export const DEFAULT_BOARD_PHASE_WEIGHT = 3;
export const DEFAULT_BOARD_NEXT_STEP_WEIGHT = 2;
export const DEFAULT_BOARD_SLOT_WEIGHT = 1;
export const DEFAULT_BOARD_QUEUE_WEIGHT = 1;

// One rendered line. `label` is the full slug (also the Herdr tab label); `detail` fields stay
// separate from `nextStep` because the trigger weights price a phase move differently from a slot
// settling, and a composed cell cannot be priced.
export interface BoardRow {
  anomaly: string;
  label: string;
  nextStep: string;
  phase: IssuePhase;
  queue: string;
  slots: string;
  targetKey: string;
  // Debt-first ordering: true when a continuity debt row names this target as its owner, so the
  // board surfaces the wall-owning work ahead of the targets its walls would park.
  wallOwner: boolean;
}

export interface BoardPushKnobs {
  ageFloorMs: number;
  nextStepWeight: number;
  phaseWeight: number;
  queueWeight: number;
  slotWeight: number;
  threshold: number;
}

export interface BoardPushRecord {
  anomaly: string;
  label: string;
  next_step: string;
  phase: string;
  queue: string;
  slots: string;
  target_key: string;
}

// The last board actually shown to the operator, plus the two edge latches. Debt is deliberately
// not stored: it is recomputed against `rows` on every observation, so it can never drift from
// what the operator last saw.
export interface BoardPushState {
  protocol: typeof ISSUE_MASTER_BOARD_PUSH_PROTOCOL;
  renderedAt: string | null;
  rows: readonly BoardPushRecord[];
  unhealthy: boolean;
  working: boolean;
}

const RECORD_KEYS = ['anomaly', 'label', 'next_step', 'phase', 'queue', 'slots', 'target_key'] as const;

export function emptyBoardPushState(): BoardPushState {
  return { protocol: ISSUE_MASTER_BOARD_PUSH_PROTOCOL, renderedAt: null, rows: [], unhealthy: false, working: false };
}

export function boardRecord(row: BoardRow): BoardPushRecord {
  return {
    anomaly: row.anomaly,
    label: row.label,
    next_step: row.nextStep,
    phase: row.phase,
    queue: row.queue,
    slots: row.slots,
    target_key: row.targetKey
  };
}

function parseRecord(value: JsonValue, field: string): BoardPushRecord {
  const record = asObject(value, field);
  assertExactKeys(record, RECORD_KEYS, field);
  const text = (key: (typeof RECORD_KEYS)[number]): string => asString(required(record, key, field), `${field}.${key}`);
  return {
    anomaly: text('anomaly'),
    label: text('label'),
    next_step: text('next_step'),
    phase: text('phase'),
    queue: text('queue'),
    slots: text('slots'),
    target_key: text('target_key')
  };
}

function parseRenderedAt(value: JsonValue, field: string): string | null {
  if (value === null) return null;
  const renderedAt = asString(value, field);
  if (!Number.isFinite(Date.parse(renderedAt)) || new Date(renderedAt).toISOString() !== renderedAt)
    throw new BoundaryParseError('json', field, 'expected an ISO timestamp');
  return renderedAt;
}

export function parseBoardPushState(extensions: Readonly<Record<string, JsonValue>>): BoardPushState {
  const raw = extensions[ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY];
  if (raw === undefined) return emptyBoardPushState();
  const field = ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'renderedAt', 'rows', 'unhealthy', 'working'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_BOARD_PUSH_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_BOARD_PUSH_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  return {
    protocol: ISSUE_MASTER_BOARD_PUSH_PROTOCOL,
    renderedAt: parseRenderedAt(required(record, 'renderedAt', field), `${field}.renderedAt`),
    rows: asArray(required(record, 'rows', field), `${field}.rows`)
      .map((entry, index) => parseRecord(entry, `${field}.rows[${index}]`))
      .sort((left, right) => left.target_key.localeCompare(right.target_key)),
    unhealthy: asBoolean(required(record, 'unhealthy', field), `${field}.unhealthy`),
    working: asBoolean(required(record, 'working', field), `${field}.working`)
  };
}

export function writeBoardPushState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: BoardPushState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_BOARD_PUSH_EXTENSION_KEY]: {
      protocol: state.protocol,
      renderedAt: state.renderedAt,
      rows: [...state.rows]
        .sort((left, right) => left.target_key.localeCompare(right.target_key))
        .map((row) => ({ ...row })),
      unhealthy: state.unhealthy,
      working: state.working
    }
  };
}
