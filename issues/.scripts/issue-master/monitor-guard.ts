import type { WorkspaceIssueMasterLane } from './liveness-model';
import { readPersistedLivenessState } from './liveness-persistence';

export type MonitorGuardLane = Pick<WorkspaceIssueMasterLane, 'identity' | 'rotation'>;

export type MonitorGuardLaneVerdict =
  | { kind: 'live'; observedSessionId: string }
  | { kind: 'retired'; observedSessionId: string }
  | { kind: 'unknown'; reason: 'identity-unresolved' };

export type MonitorGuardVerdict = MonitorGuardLaneVerdict | { kind: 'unknown'; reason: 'lane-absent' | 'state-absent' };

// Exit codes are the loop contract: 0 keeps the monitor running (live or unknown — a dead or
// mid-rotation watchdog must never retire monitors), 3 retires it, 2 is a usage error, and a
// parse failure propagates as a real error instead of being classified.
export const MONITOR_GUARD_RETIRED_EXIT_CODE = 3;

// The lane's selected registry declaration is the only proof of which session currently owns
// the issue-master pane; the rotation surface is consulted only while no declaration is
// selected, and only its steady `monitoring` shape names a session at all.
export function classifyMonitorGuardLane(lane: MonitorGuardLane, armedSessionId: string): MonitorGuardLaneVerdict {
  const observed =
    lane.identity.kind === 'selected'
      ? lane.identity.declaration.sessionId
      : lane.rotation.kind === 'monitoring'
        ? lane.rotation.sessionId
        : null;
  if (observed === null) return { kind: 'unknown', reason: 'identity-unresolved' };
  return observed === armedSessionId
    ? { kind: 'live', observedSessionId: observed }
    : { kind: 'retired', observedSessionId: observed };
}

export function evaluateMonitorGuard(
  controlRoot: string,
  workspaceId: string,
  armedSessionId: string
): MonitorGuardVerdict {
  const state = readPersistedLivenessState(controlRoot, workspaceId);
  if (state === null) return { kind: 'unknown', reason: 'state-absent' };
  const lane = state.lanes[workspaceId];
  if (lane === undefined) return { kind: 'unknown', reason: 'lane-absent' };
  return classifyMonitorGuardLane(lane, armedSessionId);
}

function argumentValue(argv: readonly string[], flag: string): string | null {
  const index = argv.indexOf(flag);
  const value = index === -1 ? undefined : argv[index + 1];
  return value === undefined || value.startsWith('--') ? null : value;
}

export function runMonitorGuardCli(argv: readonly string[], controlRoot = process.cwd()): number {
  const workspaceId = argumentValue(argv, '--workspace');
  const armedSessionId = argumentValue(argv, '--session');
  if (workspaceId === null || armedSessionId === null) {
    console.error(
      'usage: issue-master-liveness.ts monitor-guard --workspace <workspace-id> --session <armed-session-id>'
    );
    return 2;
  }
  const verdict = evaluateMonitorGuard(controlRoot, workspaceId, armedSessionId);
  console.log(JSON.stringify({ guard: 'issue-master-monitor', workspaceId, armedSessionId, ...verdict }));
  return verdict.kind === 'retired' ? MONITOR_GUARD_RETIRED_EXIT_CODE : 0;
}
