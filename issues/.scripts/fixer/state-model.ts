#!/usr/bin/env bun

export const FIXER_STATE_PROTOCOL = 'fixer-state/v2' as const;

export interface FixerPaneState {
  paneId: string;
  lastRevision: number | null;
  pendingSettleConfirmation: boolean;
  compactRequestedAtInputTokens: number | null;
}

export interface FixerQueuedNotification {
  text: string;
  heldTries: number;
}

export interface FixerHandoffRequest {
  baselineHead: string;
  requestedAtMs: number;
}

export type FixerRestartStage =
  | { kind: 'idle' }
  | { baselineHead: string; kind: 'handoff-requested'; requestedAtMs: number }
  | { acknowledged: boolean; baselineHead: string; kind: 'clear-sent'; requestedAtMs: number }
  | { baselineHead: string; kind: 'restart-prompted'; promptedAtMs: number; requestedAtMs: number };

export interface FixerStallState {
  fingerprint: string;
  firstSeenAtMs: number;
  lastNotifiedAtMs: number | null;
}

export interface FixerState {
  protocol: typeof FIXER_STATE_PROTOCOL;
  panes: readonly FixerPaneState[];
  queuedNotification: FixerQueuedNotification | null;
  handoffRequest: FixerHandoffRequest | null;
  restartStage: FixerRestartStage;
  unchangedStall: FixerStallState | null;
  intakeFingerprint: string | null;
  intakeNotifiedAtMs: number | null;
  // The session id the last successful restart cleared. Immediately after a /clear the cleared
  // session's declaration is still a live claimant with the freshest sidecar (the successor has not
  // written one yet), so pane resolution keeps returning the ghost and its frozen token reading. The
  // threshold trigger is suppressed while resolution still names this id; the successor's first
  // sidecar write flips resolution and re-arms monitoring.
  lastClearedSessionId: string | null;
}
