#!/usr/bin/env bun

import type { NarrationEvent } from './driver-model';

// One blanket settle window answered four different questions with the same number: whether a
// prompt was ever delivered, whether a pane is free to take work, how long a provably working agent
// may keep working, and when silence has become a stall. Each wait site now names its own question,
// so the four can move independently. Nothing here weakens the evidence a settled pane must
// produce — a class sets how long the driver waits before it stops asking and how loudly it says so
// while waiting, never what counts as completion.
export type SettleClass = 'agent-liveness' | 'delivery-acknowledgement' | 'long-tool-run' | 'true-stall';

export interface SettleWindow {
  readonly settleClass: SettleClass;
  readonly timeoutMs: number;
  // A window that extends on evidence never expires while the pane keeps proving it is working; it
  // only slices to re-confirm that evidence. Every other window expires into its own named outcome.
  readonly extendsOnEvidence: boolean;
}

export const SETTLE_WINDOWS: Readonly<Record<SettleClass, SettleWindow>> = {
  // An unacknowledged prompt is a transport failure, not slow work, so it fails fast and explicitly
  // instead of being absorbed into an agent-liveness wait.
  'delivery-acknowledgement': {
    settleClass: 'delivery-acknowledgement',
    timeoutMs: 15_000,
    extendsOnEvidence: false
  },
  // Waiting for a pane to be free before dispatching into it.
  'agent-liveness': { settleClass: 'agent-liveness', timeoutMs: 120_000, extendsOnEvidence: false },
  // A pane observed 'working' is the evidence, so this wait is open-ended and the timeout is only
  // the re-confirmation slice. Re-confirming a working pane every two minutes bought nothing but a
  // repeated warning that reads like a stall.
  'long-tool-run': { settleClass: 'long-tool-run', timeoutMs: 300_000, extendsOnEvidence: true },
  // Neither working nor producing completion evidence: the window expires into a named, actionable
  // outcome rather than into a completion claim.
  'true-stall': { settleClass: 'true-stall', timeoutMs: 120_000, extendsOnEvidence: false }
};

export function settleWindow(settleClass: SettleClass): SettleWindow {
  return SETTLE_WINDOWS[settleClass];
}

// The delivered-and-working line is a log, not a warning: it is the one narration that used to make
// an operator kick a pane that was doing exactly what it was asked to do.
export function longToolRunNarration(request: { paneId: string; target: string }): NarrationEvent {
  return {
    channel: 'log',
    kind: 'settle',
    target: request.target,
    reason: `pane ${request.paneId} is delivered and working past the ${SETTLE_WINDOWS['long-tool-run'].timeoutMs}ms long-tool-run slice; the wait extends on that evidence and needs no kick`
  };
}

export function compactionHoldNarration(request: { paneId: string; target: string }): NarrationEvent {
  return {
    channel: 'log',
    kind: 'settle',
    target: request.target,
    reason: `pane ${request.paneId} settled on a compaction boundary with no assistant turn after it; holding the wait open because that label is not completion evidence`
  };
}

export function trueStallNarration(request: { paneId: string; status: string; target: string }): NarrationEvent {
  return {
    channel: 'warn',
    kind: 'settle',
    target: request.target,
    reason: `pane ${request.paneId} reads ${request.status} but produced no completion evidence within the ${SETTLE_WINDOWS['true-stall'].timeoutMs}ms true-stall window; the dispatch is recorded unobserved — read the pane and the run status before resending`
  };
}
