import type { RuntimeKind, Slot } from '../pair-orchestrator';
import {
  asArray,
  asNullableString,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  required
} from './json-boundary';
import { BoundaryParseError, type JsonValue, type TargetObservation } from './liveness-model';

export const DEAD_PANE_RECOVERY_EXTENSION_KEY = 'issue_master_dead_pane_recovery';
export const DEAD_PANE_RECOVERY_PROTOCOL = 'issue-master-dead-pane-recovery/v1';
// A launched agent needs time to reach the runtime's ready surface before its absence can clear.
export const DEAD_PANE_RESPAWN_RETRY_MS = 120_000;
// Three launches that never produced a recognized agent prove the pane cannot be repaired by
// launching into it — a shell that refuses the runtime, a pane herdr no longer holds at all.
export const DEAD_PANE_RESPAWN_CAP = 3;

export interface DeadPaneRecoveryRecord {
  attempts: number;
  interrupted_step: string | null;
  key: string;
  last_attempt_at: string | null;
  pane_id: string;
  runtime: RuntimeKind;
  slot: Slot;
  target_key: string;
}

export interface DeadPaneRecoveryState {
  protocol: typeof DEAD_PANE_RECOVERY_PROTOCOL;
  records: readonly DeadPaneRecoveryRecord[];
}

export interface DeadPaneRespawn {
  readonly paneId: string;
  readonly runtime: RuntimeKind;
  readonly slot: Slot;
  readonly targetKey: string;
}

export interface DeadPaneBlock {
  readonly interruptedStep: string | null;
  readonly key: string;
  readonly reason: string;
  readonly targetKey: string;
}

export interface DeadPaneRemediation {
  readonly blocks: readonly DeadPaneBlock[];
  readonly respawns: readonly DeadPaneRespawn[];
  readonly state: DeadPaneRecoveryState;
}

const RECORD_KEYS = [
  'attempts',
  'interrupted_step',
  'key',
  'last_attempt_at',
  'pane_id',
  'runtime',
  'slot',
  'target_key'
] as const;

export const DEAD_PANE_BLOCK_REASON = 'dead:dead-pane-unrecoverable';

export function emptyDeadPaneRecoveryState(): DeadPaneRecoveryState {
  return { protocol: DEAD_PANE_RECOVERY_PROTOCOL, records: [] };
}

export function deadPaneKey(targetKey: string, slot: Slot): string {
  return `${targetKey}|slot-${slot}`;
}

function parseRecord(value: JsonValue, field: string): DeadPaneRecoveryRecord {
  const record = asObject(value, field);
  assertExactKeys(record, RECORD_KEYS, field);
  const attempts = asNumber(required(record, 'attempts', field), `${field}.attempts`);
  if (!Number.isInteger(attempts) || attempts < 0)
    throw new BoundaryParseError('json', `${field}.attempts`, `expected a counter, got ${attempts}`);
  return {
    attempts,
    interrupted_step: asNullableString(required(record, 'interrupted_step', field), `${field}.interrupted_step`),
    key: asString(required(record, 'key', field), `${field}.key`),
    last_attempt_at: asNullableString(required(record, 'last_attempt_at', field), `${field}.last_attempt_at`),
    pane_id: asString(required(record, 'pane_id', field), `${field}.pane_id`),
    runtime: assertOneOf(
      asString(required(record, 'runtime', field), `${field}.runtime`),
      ['claude', 'pi'],
      `${field}.runtime`
    ),
    slot: assertOneOf(asString(required(record, 'slot', field), `${field}.slot`), ['a', 'b'], `${field}.slot`),
    target_key: asString(required(record, 'target_key', field), `${field}.target_key`)
  };
}

export function parseDeadPaneRecoveryState(extensions: Readonly<Record<string, JsonValue>>): DeadPaneRecoveryState {
  const raw = extensions[DEAD_PANE_RECOVERY_EXTENSION_KEY];
  if (raw === undefined) return emptyDeadPaneRecoveryState();
  const field = DEAD_PANE_RECOVERY_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'records'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== DEAD_PANE_RECOVERY_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${DEAD_PANE_RECOVERY_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  return {
    protocol: DEAD_PANE_RECOVERY_PROTOCOL,
    records: asArray(required(record, 'records', field), `${field}.records`)
      .map((entry, index) => parseRecord(entry, `${field}.records[${index}]`))
      .sort((left, right) => left.key.localeCompare(right.key))
  };
}

export function writeDeadPaneRecoveryState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: DeadPaneRecoveryState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [DEAD_PANE_RECOVERY_EXTENSION_KEY]: {
      protocol: state.protocol,
      records: [...state.records]
        .sort((left, right) => left.key.localeCompare(right.key))
        .map((entry) => ({ ...entry }))
    }
  };
}

export function sameDeadPaneRecoveryState(left: DeadPaneRecoveryState, right: DeadPaneRecoveryState): boolean {
  return JSON.stringify(left.records) === JSON.stringify(right.records);
}

interface DeadPaneVerdict {
  block: DeadPaneBlock | null;
  record: DeadPaneRecoveryRecord;
  respawn: DeadPaneRespawn | null;
}

type DeadPaneIdentity = Omit<DeadPaneRecoveryRecord, 'attempts' | 'last_attempt_at'>;

// The step in flight when the pane died is pinned on first sighting and never re-read: a dead pane's
// target has already stopped advancing, so a later read would only record the same step under a
// different name if the operator moved it by hand.
function deadPaneIdentity(
  declaration: { paneId: string; runtime: RuntimeKind; slot: Slot },
  previous: DeadPaneRecoveryRecord | undefined,
  target: { nextStep: string | null; targetKey: string }
): DeadPaneIdentity {
  return {
    interrupted_step: previous?.interrupted_step ?? target.nextStep,
    key: deadPaneKey(target.targetKey, declaration.slot),
    pane_id: declaration.paneId,
    runtime: declaration.runtime,
    slot: declaration.slot,
    target_key: target.targetKey
  };
}

function decideDeadPane(request: {
  declaration: { paneId: string; runtime: RuntimeKind; slot: Slot };
  now: string;
  nowMs: number;
  previous: DeadPaneRecoveryRecord | undefined;
  target: Pick<TargetObservation, 'targetKey'> & { nextStep: string | null };
}): DeadPaneVerdict {
  const { declaration, now, nowMs, previous, target } = request;
  const identity = deadPaneIdentity(declaration, previous, target);
  const attempts = previous?.attempts ?? 0;
  const lastAttemptAt = previous?.last_attempt_at ?? null;
  const held = { ...identity, attempts, last_attempt_at: lastAttemptAt };
  if (attempts >= DEAD_PANE_RESPAWN_CAP) {
    return {
      block: {
        interruptedStep: identity.interrupted_step,
        key: identity.key,
        reason: DEAD_PANE_BLOCK_REASON,
        targetKey: target.targetKey
      },
      record: held,
      respawn: null
    };
  }
  if (lastAttemptAt !== null && nowMs - Date.parse(lastAttemptAt) < DEAD_PANE_RESPAWN_RETRY_MS)
    return { block: null, record: held, respawn: null };
  return {
    block: null,
    record: { ...identity, attempts: attempts + 1, last_attempt_at: now },
    respawn: {
      paneId: declaration.paneId,
      runtime: declaration.runtime,
      slot: declaration.slot,
      targetKey: target.targetKey
    }
  };
}

// The dead-agent duty. Chunk 01's reconciler names the dead panes; this decides what happens to
// each one. A respawn is launch-and-let-the-launcher-arbitrate: `launch-agent.ts` refuses a pane
// that already holds a recognized agent, so a race against a recovering pane costs one refusal
// rather than a second agent. A pane that survives the attempt cap stops being retried and becomes
// a named block carrying the step its dispatch died on, which is what keeps that dispatch from
// disappearing with the process. A record whose pane is no longer dead is dropped: the pane
// recovered, and its owed step is the reconciler's ordinary `dispatch-owed` business again.
export function remediateDeadPanes(request: {
  extensions: Readonly<Record<string, JsonValue>>;
  now: string;
  nowMs: number;
  targets: readonly TargetObservation[];
}): DeadPaneRemediation {
  const previous = new Map(parseDeadPaneRecoveryState(request.extensions).records.map((entry) => [entry.key, entry]));
  const verdicts = request.targets.flatMap((target) =>
    target.reconcile.deadPanes.map((declaration) =>
      decideDeadPane({
        declaration,
        now: request.now,
        nowMs: request.nowMs,
        previous: previous.get(deadPaneKey(target.targetKey, declaration.slot)),
        target: { targetKey: target.targetKey, nextStep: target.reconcile.nextStep }
      })
    )
  );
  return {
    blocks: verdicts.flatMap((verdict) => (verdict.block === null ? [] : [verdict.block])),
    respawns: verdicts.flatMap((verdict) => (verdict.respawn === null ? [] : [verdict.respawn])),
    state: {
      protocol: DEAD_PANE_RECOVERY_PROTOCOL,
      records: verdicts.map((verdict) => verdict.record).sort((left, right) => left.key.localeCompare(right.key))
    }
  };
}
