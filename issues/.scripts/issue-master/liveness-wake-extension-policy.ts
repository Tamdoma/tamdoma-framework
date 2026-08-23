import {
  BOUND_REASON_LIMIT,
  DEADMAN_MS,
  type AuthorizedActionSummary,
  type JsonValue,
  type LivenessState,
  type WakeReason,
  type WorkspaceIssueMasterLane
} from './liveness-model';
import {
  earliestStalenessDeadline,
  PANE_STALENESS_MS,
  STALL_ALARM_HOLD_MS,
  parseInputWaitState,
  parseStalenessState,
  parseStallAlarmState,
  writeInputWaitState,
  writeStalenessState,
  withDeliveredStaleness
} from './wake-observables';
import { parseReconcileState } from './reconcile';
import { parseMergerAttentionState, writeMergerAttentionState } from './merger-attention';

export const WATCHDOG_DEADLINE_RETRY_MS = 1_000;
// Retry cadence for a latched-deadman wake whose delivery deferred (occupied or unsettled pane
// surface); the latch is already authorized, so the retry needs no idleness and stays bounded.
export const LATCHED_DELIVERY_RETRY_MS = 60_000;

export function blockReason(actions: readonly AuthorizedActionSummary[]): string {
  const joined = actions
    .map((action) => `${action.targetPath} ${action.actionId}[${action.slot}]`)
    .sort()
    .join(', ');
  return joined.length <= BOUND_REASON_LIMIT
    ? `Wake required for ${joined}`
    : `Wake required for ${joined.slice(0, BOUND_REASON_LIMIT - 1)}…`;
}

export function wakePrompt(changed: readonly string[], reason: WakeReason): string {
  return `/issue-master wake changed=${changed.length === 0 ? 'none' : [...changed].sort().join(',')} reason=${reason}`;
}

// The merger's question rides in the prompt because the issue-master cannot read the merger pane
// before acting on the wake; double quotes flatten to single quotes to keep the prompt one
// unambiguous quoted argument.
export function wakePromptWithEvidence(state: LivenessState, changed: readonly string[], reason: WakeReason): string {
  const base = wakePrompt(changed, reason);
  if (reason !== 'merger-attention') return base;
  const current = parseMergerAttentionState(state.extensions).current;
  return current === null ? base : `${base} question="${current.question.replace(/"/g, "'")}"`;
}

export function mergerAttentionWakeDue(state: LivenessState): boolean {
  const attention = parseMergerAttentionState(state.extensions);
  return attention.current !== null && attention.current.key !== attention.delivered_key;
}

function sameStringList(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((entry, index) => entry === right[index]);
}

function targetPathFromKey(value: string): string {
  if (value.startsWith('issue:')) return value.slice(6);
  const parts = value.split(':');
  if (parts.length === 3 && parts[0] === 'series') return `${parts[1]}/${parts[2]}`;
  throw new Error(`Unsupported target key ${JSON.stringify(value)}`);
}

export function inputWaitWakeDue(state: LivenessState): boolean {
  const waits = parseInputWaitState(state.extensions);
  return !sameStringList(waits.current, waits.delivered);
}

export function inputWaitTargetPaths(state: LivenessState): readonly string[] {
  return [
    ...new Set(parseInputWaitState(state.extensions).current.map((entry) => targetPathFromKey(entry.split('|')[0])))
  ].sort();
}

export function stalenessTargetPaths(state: LivenessState, nowMs: number): readonly string[] {
  return [
    ...new Set(
      parseStalenessState(state.extensions)
        .entries.filter(
          (entry) => entry.delivered_at === null && nowMs - Date.parse(entry.first_observed_at) >= PANE_STALENESS_MS
        )
        .map((entry) => targetPathFromKey(entry.target_key))
    )
  ].sort();
}

export function reconcileTargetPaths(state: LivenessState): readonly string[] {
  return [...new Set(parseReconcileState(state.extensions).differences.map((entry) => entry.target_path))].sort();
}

export function wakeTargetPaths(state: LivenessState, reason: WakeReason, nowMs: number): readonly string[] {
  if (reason === 'input-wait') return inputWaitTargetPaths(state);
  if (reason === 'merger-attention') return [];
  if (reason === 'reconcile') return reconcileTargetPaths(state);
  return reason === 'staleness' ? stalenessTargetPaths(state, nowMs) : state.changedSlugs;
}

export function deliveredWakeExtensions(
  state: LivenessState,
  reason: WakeReason,
  deliveredAt: string
): Readonly<Record<string, JsonValue>> {
  if (reason === 'input-wait')
    return writeInputWaitState(state.extensions, {
      ...parseInputWaitState(state.extensions),
      delivered: parseInputWaitState(state.extensions).current
    });
  if (reason === 'merger-attention') {
    const attention = parseMergerAttentionState(state.extensions);
    return attention.current === null
      ? state.extensions
      : writeMergerAttentionState(state.extensions, { ...attention, delivered_key: attention.current.key });
  }
  return reason === 'staleness'
    ? writeStalenessState(state.extensions, withDeliveredStaleness(parseStalenessState(state.extensions), deliveredAt))
    : state.extensions;
}

// The stall-alarm horizon for lanes the selectable path cannot see: a busy pane never reaches
// strict idleness, so its next meaningful poll is either the hold expiry of an already-armed
// alarm or the staleness maturity that would arm one. Without this, a busy lane's owed wake
// waited on the full deadman horizon.
function stallLaneDeadlines(state: LivenessState, blockedWorkspaceIds: ReadonlySet<string>): readonly number[] {
  const stallEntries = parseStallAlarmState(state.extensions).entries;
  const staleness = earliestStalenessDeadline(parseStalenessState(state.extensions));
  return Object.entries(state.lanes)
    .filter(
      ([workspaceId, lane]) =>
        !blockedWorkspaceIds.has(workspaceId) &&
        lane.identity.kind === 'selected' &&
        lane.issueMaster.selection === 'matched' &&
        lane.issueMaster.status !== 'idle' &&
        lane.transport.kind !== 'committed' &&
        lane.transport.kind !== 'latched-deadman'
    )
    .flatMap(([workspaceId]) => {
      const entry = stallEntries.find((candidate) => candidate.workspace_id === workspaceId);
      if (entry !== undefined) return [Date.parse(entry.first_due_at) + STALL_ALARM_HOLD_MS];
      return staleness === null ? [] : [staleness];
    });
}

export function nextWatchdogDeadline(
  state: LivenessState,
  nowMs: number,
  blockedWorkspaceIds: ReadonlySet<string> = new Set()
): { atMs: number; kind: 'deadman' | 'staleness-deadline' } {
  const selectableLanes = Object.entries(state.lanes)
    .filter(
      ([workspaceId, lane]) =>
        !blockedWorkspaceIds.has(workspaceId) &&
        lane.identity.kind === 'selected' &&
        lane.issueMaster.selection === 'matched' &&
        (lane.issueMaster.status === 'idle' || lane.transport.kind === 'latched-deadman') &&
        lane.transport.kind !== 'committed'
    )
    .map(([, lane]) => lane);
  const selectableStaleness =
    selectableLanes.length === 0 ? null : earliestStalenessDeadline(parseStalenessState(state.extensions));
  const staleness = [selectableStaleness ?? Infinity, ...stallLaneDeadlines(state, blockedWorkspaceIds)].reduce(
    (earliest, candidate) => Math.min(earliest, candidate),
    Infinity
  );
  const deadman = selectableLanes
    .map((lane) =>
      lane.transport.kind === 'latched-deadman' ? nowMs + LATCHED_DELIVERY_RETRY_MS : laneDeadmanAtMs(lane, nowMs)
    )
    .reduce((earliest, candidate) => Math.min(earliest, candidate), nowMs + DEADMAN_MS);
  const selected: { atMs: number; kind: 'deadman' | 'staleness-deadline' } =
    staleness !== Infinity && staleness <= deadman
      ? { atMs: staleness, kind: 'staleness-deadline' }
      : { atMs: deadman, kind: 'deadman' };
  return { ...selected, atMs: Math.max(selected.atMs, nowMs + WATCHDOG_DEADLINE_RETRY_MS) };
}

export function laneDeadmanAtMs(lane: WorkspaceIssueMasterLane, nowMs: number): number {
  const activityMs = lane.lastActivityAt === null ? null : Date.parse(lane.lastActivityAt);
  const wakeMs = lane.lastWake === null ? null : Date.parse(lane.lastWake.sentAt);
  const baseline = activityMs === null ? wakeMs : wakeMs === null ? activityMs : Math.max(activityMs, wakeMs);
  return baseline === null ? nowMs + DEADMAN_MS : baseline + DEADMAN_MS;
}

export function withCommittedTransport(
  state: LivenessState,
  request: {
    actionFingerprint: string;
    committedAt: string;
    prompt: string;
    reason: WakeReason;
    workspaceId: string;
  }
): LivenessState {
  const lane = state.lanes[request.workspaceId];
  if (lane === undefined) throw new Error(`Missing workspace lane ${request.workspaceId}`);
  return {
    ...state,
    lanes: {
      ...state.lanes,
      [request.workspaceId]: {
        ...lane,
        transport: {
          kind: 'committed',
          actionFingerprint: request.actionFingerprint,
          committedAt: request.committedAt,
          prompt: request.prompt,
          reason: request.reason
        }
      }
    }
  };
}

export function withDeliveredTransport(
  state: LivenessState,
  request: {
    actionFingerprint: string;
    committedAt: string;
    deliveredAt: string;
    prompt: string;
    reason: WakeReason;
    workspaceId: string;
  }
): LivenessState {
  const lane = state.lanes[request.workspaceId];
  if (lane === undefined) throw new Error(`Missing workspace lane ${request.workspaceId}`);
  const changedSlugs = wakeTargetPaths(state, request.reason, Date.parse(request.deliveredAt));
  const lastWake = {
    actionFingerprint: request.actionFingerprint,
    changedSlugs,
    prompt: request.prompt,
    reason: request.reason,
    sentAt: request.deliveredAt
  };
  const transport = {
    kind: 'delivered' as const,
    actionFingerprint: request.actionFingerprint,
    committedAt: request.committedAt,
    deliveredAt: request.deliveredAt,
    prompt: request.prompt,
    reason: request.reason
  };
  return {
    ...state,
    extensions: deliveredWakeExtensions(state, request.reason, request.deliveredAt),
    lanes: {
      ...state.lanes,
      [request.workspaceId]: {
        ...lane,
        lastSuccessfullyDeliveredActionFingerprint: request.actionFingerprint,
        transport,
        lastWake
      }
    }
  };
}
