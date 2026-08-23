#!/usr/bin/env bun

import { readConfig, resolveControlRoot } from '../lifecycle';
import { asArray, asObject, asString, assertExactKeys, assertOneOf, required } from './json-boundary';
import { BoundaryParseError, type JsonValue, type TargetObservation } from './liveness-model';
import { requiredWorkspaceId } from './board-sources';

export const ISSUE_MASTER_RECONCILE_EXTENSION_KEY = 'issue_master_reconcile';
export const ISSUE_MASTER_RECONCILE_PROTOCOL = 'issue-master-reconcile/v1';

// The level-triggered backstop. Every wake rule above this one is a latency optimisation: this list
// is recomputed from disk and pane state on every event, so a missed edge — known or novel — is
// re-derived on the next event instead of stalling the board until a human relays it.
export const RECONCILE_DIFFERENCE_KINDS = [
  'dead-pane',
  'dispatch-owed',
  'driver-failure',
  'merge-completed',
  'merge-ready'
] as const;

export type ReconcileDifferenceKind = (typeof RECONCILE_DIFFERENCE_KINDS)[number];

export interface ReconcileDifference {
  key: string;
  kind: ReconcileDifferenceKind;
  reason: string;
  target_key: string;
  target_path: string;
}

export interface ReconcileState {
  protocol: typeof ISSUE_MASTER_RECONCILE_PROTOCOL;
  differences: readonly ReconcileDifference[];
}

const DIFFERENCE_KEYS = ['key', 'kind', 'reason', 'target_key', 'target_path'] as const;

// The merger's own next step. A target that reaches it is board work for a seat the pair driver has
// no dispatch vocabulary for, so nothing else can authorise a wake toward it.
const MERGE_EXECUTE_STEP = 'merge.execute';

export function emptyReconcileState(): ReconcileState {
  return { protocol: ISSUE_MASTER_RECONCILE_PROTOCOL, differences: [] };
}

function difference(
  kind: ReconcileDifferenceKind,
  target: Pick<TargetObservation, 'targetKey' | 'targetPath'>,
  detail: string,
  reason: string
): ReconcileDifference {
  return {
    key: `${kind}|${target.targetKey}|${detail}`,
    kind,
    reason,
    target_key: target.targetKey,
    target_path: target.targetPath
  };
}

function targetDifferences(target: TargetObservation): readonly ReconcileDifference[] {
  const facts = target.reconcile;
  const step = facts.nextStep ?? '-';
  return [
    ...(facts.failureReason === null
      ? []
      : [difference('driver-failure', target, `${step}|${facts.failureReason}`, facts.failureReason)]),
    ...(target.phase === 'D-merge' && facts.nextStep === MERGE_EXECUTE_STEP
      ? [difference('merge-ready', target, step, `merge candidate awaiting ${MERGE_EXECUTE_STEP}`)]
      : []),
    ...(dispatchOwed(target)
      ? [difference('dispatch-owed', target, step, `no driver acknowledgement for ${step}`)]
      : []),
    ...facts.deadPanes.map((declaration) =>
      difference(
        'dead-pane',
        target,
        `slot-${declaration.slot}`,
        `declared pane ${declaration.paneId} for slot ${declaration.slot} is absent from herdr`
      )
    )
  ];
}

// The owed-bell join: disk says a step is due, the driver's journal never acknowledged that exact
// step, and no authorised action exists to deliver it. A pane that is occupied or unsettled is a
// live driver mid-work, so it is excluded — the redelivery can never double-fire against one.
function dispatchOwed(target: TargetObservation): boolean {
  const facts = target.reconcile;
  return (
    facts.nextStep !== null &&
    !facts.acknowledged &&
    !facts.paneBlocked &&
    facts.coverage !== null &&
    target.authorizedActions.length === 0 &&
    !(target.phase === 'D-merge' && facts.nextStep === MERGE_EXECUTE_STEP)
  );
}

export function reconcileDifferences(request: {
  previousTargetKeys: readonly string[];
  targets: readonly TargetObservation[];
}): readonly ReconcileDifference[] {
  const present = new Set(request.targets.map((target) => target.targetKey));
  const completed = request.previousTargetKeys
    .filter((targetKey) => targetKey.startsWith('issue:') || targetKey.startsWith('series:'))
    .filter((targetKey) => !present.has(targetKey))
    .map((targetKey) =>
      difference(
        'merge-completed',
        { targetKey, targetPath: targetPathFromKey(targetKey) },
        'left-board',
        'target left the board; post-merge duties are owed'
      )
    );
  return [...request.targets.flatMap(targetDifferences), ...completed].sort((left, right) =>
    left.key.localeCompare(right.key)
  );
}

function targetPathFromKey(value: string): string {
  if (value.startsWith('issue:')) return value.slice(6);
  if (value.startsWith('seed:')) return value.slice(5);
  const parts = value.split(':');
  if (parts.length === 3 && parts[0] === 'series') return `${parts[1]}/${parts[2]}`;
  throw new Error(`Unsupported target key ${JSON.stringify(value)}`);
}

function parseDifference(value: JsonValue, field: string): ReconcileDifference {
  const record = asObject(value, field);
  assertExactKeys(record, DIFFERENCE_KEYS, field);
  return {
    key: asString(required(record, 'key', field), `${field}.key`),
    kind: assertOneOf(
      asString(required(record, 'kind', field), `${field}.kind`),
      RECONCILE_DIFFERENCE_KINDS,
      `${field}.kind`
    ),
    reason: asString(required(record, 'reason', field), `${field}.reason`),
    target_key: asString(required(record, 'target_key', field), `${field}.target_key`),
    target_path: asString(required(record, 'target_path', field), `${field}.target_path`)
  };
}

export function parseReconcileState(extensions: Readonly<Record<string, JsonValue>>): ReconcileState {
  const raw = extensions[ISSUE_MASTER_RECONCILE_EXTENSION_KEY];
  if (raw === undefined) return emptyReconcileState();
  const field = ISSUE_MASTER_RECONCILE_EXTENSION_KEY;
  const record = asObject(raw, field);
  assertExactKeys(record, ['protocol', 'differences'], field);
  const protocol = asString(required(record, 'protocol', field), `${field}.protocol`);
  if (protocol !== ISSUE_MASTER_RECONCILE_PROTOCOL)
    throw new BoundaryParseError(
      'json',
      `${field}.protocol`,
      `expected ${ISSUE_MASTER_RECONCILE_PROTOCOL}, got ${JSON.stringify(protocol)}`
    );
  return {
    protocol: ISSUE_MASTER_RECONCILE_PROTOCOL,
    differences: asArray(required(record, 'differences', field), `${field}.differences`)
      .map((entry, index) => parseDifference(entry, `${field}.differences[${index}]`))
      .sort((left, right) => left.key.localeCompare(right.key))
  };
}

export function writeReconcileState(
  extensions: Readonly<Record<string, JsonValue>>,
  state: ReconcileState
): Readonly<Record<string, JsonValue>> {
  return {
    ...extensions,
    [ISSUE_MASTER_RECONCILE_EXTENSION_KEY]: {
      protocol: state.protocol,
      differences: [...state.differences]
        .sort((left, right) => left.key.localeCompare(right.key))
        .map((entry) => ({ ...entry }))
    }
  };
}

export function renderReconcileDifferences(differences: readonly ReconcileDifference[]): string {
  if (differences.length === 0) return 'Reconcile: 0 differences; board matches disk.\n';
  return `${[
    `Reconcile: ${String(differences.length)} differences`,
    ...differences.map((entry) => `- ${entry.kind} ${entry.target_path} ${entry.reason}`)
  ].join('\n')}\n`;
}

// The single-pass operator surface over the same pure function the watchdog cycle runs: one board
// observation in, the difference list out. It carries no schedule of its own — the watchdog's herdr
// event consumer is what runs this sweep in production.
export async function runReconcileCli(argv: readonly string[]): Promise<number> {
  if (argv.length !== 0) {
    console.error('Usage: issue-master-liveness.ts reconcile');
    return 1;
  }
  const workspaceId = requiredWorkspaceId('reconcile');
  if (workspaceId === null) return 1;
  const execRoot = process.cwd();
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const { observeBoard } = await import('./liveness-observation');
  const { readPersistedLivenessState } = await import('./liveness-persistence');
  const previous = readPersistedLivenessState(controlRoot, workspaceId);
  const observation = observeBoard(execRoot, workspaceId, previous);
  console.log(
    renderReconcileDifferences(
      reconcileDifferences({
        previousTargetKeys: Object.keys(previous?.targetFingerprints ?? {}),
        targets: observation.targets
      })
    )
  );
  return 0;
}
