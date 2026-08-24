import type { FixerPaneObservation } from '../cycle';
import { FIXER_PROTOCOL, type FixerConfig } from '../config-model';
import { FIXER_STATE_PROTOCOL, type FixerState } from '../state-model';

export function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`fixer self-test failed: ${message}`);
}

export const config: FixerConfig = {
  protocol: FIXER_PROTOCOL,
  workspaceId: 'workspace-fixture',
  notificationPane: 'notify-pane',
  handoffPath: 'issues/continuity/FIXER-HANDOFF.md',
  stallAgeMs: 60_000,
  stallRepeatMs: 900_000,
  orchestratorRestartAtInputTokens: 150_000,
  compactCommands: { claude: '/compact', pi: '/compact' },
  panes: [
    {
      label: 'orchestrator',
      paneId: 'orch-pane',
      runtime: 'claude',
      mode: 'orchestrator',
      turnEnd: 'idle-plus-revision'
    },
    {
      label: 'worker',
      paneId: 'worker-pane',
      runtime: 'pi',
      mode: 'worker',
      turnEnd: 'settle-plus-busy-scan',
      compactAtInputTokens: 150_000
    },
    {
      label: 'observer',
      paneId: 'observer-pane',
      runtime: 'claude',
      mode: 'issue-master-observer',
      turnEnd: 'idle-plus-revision'
    }
  ]
};

export const state: FixerState = {
  protocol: FIXER_STATE_PROTOCOL,
  panes: config.panes.map((row) => ({
    paneId: row.paneId,
    lastRevision: 1,
    pendingSettleConfirmation: false,
    compactRequestedAtInputTokens: null
  })),
  queuedNotification: null,
  handoffRequest: null,
  restartStage: { kind: 'idle' },
  unchangedStall: null,
  intakeFingerprint: null,
  intakeNotifiedAtMs: null,
  lastClearedSessionId: null
};

export function observations(): readonly FixerPaneObservation[] {
  return config.panes.map((row) => ({
    row,
    revision: row.mode === 'worker' ? 2 : 1,
    sessionId: `${row.paneId}-session`,
    status: row.mode === 'worker' ? 'idle' : 'done',
    surface: { kind: 'empty-input' },
    totalInputTokens: row.mode === 'worker' || row.mode === 'orchestrator' ? 150_000 : 0
  }));
}
