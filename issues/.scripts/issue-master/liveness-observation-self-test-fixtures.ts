import type { ActivePairTarget } from '../lifecycle';
import type { DiscoveredPair, NonCurrentRunStatusRead } from '../pair-orchestrator';
import type { CommandRequest } from './liveness-model';

export const STATUS_REQUEST: CommandRequest = {
  command: 'bun',
  args: ['issues/.scripts/lifecycle.ts', 'status-read', 'issue', 'sample'],
  cwd: 'D:/repo',
  timeoutMs: 15_000
};

export function nonCurrentStatusRaw(verdict: NonCurrentRunStatusRead['verdict']): string {
  const status =
    verdict === 'legacy'
      ? { protocol: 'completion-records/v1', next_step: 'implementation.execute', records: {} }
      : verdict === 'unsupported-future'
        ? { protocol: 'completion-records/v9', content: { future: true } }
        : undefined;
  return JSON.stringify({
    slug: 'sample',
    phase: 'I-ready',
    runStatusFilePath: 'issues/open/sample/run-status.yaml',
    verdict,
    drivable: false,
    remedy: { action: 'repair' },
    diagnostic: { field: 'protocol', message: verdict },
    ...(status === undefined ? {} : { status })
  });
}

export function currentStatusRaw(statusState: 'absent' | 'present'): string {
  return JSON.stringify({
    slug: 'sample',
    phase: 'I-ready',
    runStatusFilePath: 'issues/open/sample/run-status.yaml',
    statusState,
    status:
      statusState === 'absent'
        ? null
        : { protocol: 'completion-records/v2', next_step: 'implementation.execute', records: {} },
    terminalSentence: statusState === 'absent' ? null : 'fixture'
  });
}

export const ARTIFACT_TARGET: ActivePairTarget = {
  target: 'issue',
  slug: 'sample',
  phase: 'I-ready',
  stateFilePath: 'issues/open/sample/state.yaml',
  controlRoot: 'D:/repo',
  pairRoot: 'issues/open/sample',
  pairFilePath: 'issues/open/sample/pair.yaml',
  artifactRoot: 'issues/open/sample',
  sharedArtifactPaths: []
};

export function discoveredPair(tabId: string): DiscoveredPair {
  const pane = (slot: 'a' | 'b') => ({
    slot,
    runtime: slot === 'a' ? ('claude' as const) : ('pi' as const),
    sessionId: `session-${slot}`,
    status: 'idle' as const,
    paneId: `pane-${slot}`,
    tabId,
    workspaceId: 'workspace',
    cwd: 'D:/repo',
    rect: { height: 1, width: 1, x: slot === 'a' ? 0 : 1, y: 0 }
  });
  return {
    tabId,
    workspaceId: 'workspace',
    label: 'sample',
    repoRoot: 'D:/repo',
    protocol: 1,
    version: '1',
    slots: { a: pane('a'), b: pane('b') }
  };
}
