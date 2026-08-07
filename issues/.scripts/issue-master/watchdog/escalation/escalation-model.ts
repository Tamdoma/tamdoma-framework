#!/usr/bin/env bun

export const ESCALATION_SUMMARY_LIMIT = 200;

export const HELD_GATES_LINE_LIMIT = 600;

export const ESCALATION_DELIVERY_TIMEOUT_MS = 30_000;

export type EscalationAction = 'all-clear' | 'escalate';

export interface EscalationPayload {
  summary: string;
  whats_new: readonly string[];
}

export interface EscalationKnobs {
  holdMs: number;
  repeatMs: number;
}

export type HeldGatesRead = { gates: readonly string[]; kind: 'available' } | { kind: 'unavailable' };

export type EscalationDeliveryResult =
  | { kind: 'delivered' }
  | { kind: 'delivery-failed'; reason: string; status: number | null; stderr: string }
  | { kind: 'spawn-unresolvable'; probedPaths: readonly string[] };

export type EscalationWarningRecord =
  | {
      action: EscalationAction;
      boundary: 'escalation';
      kind: 'delivery-failed';
      reason: string;
      status: number | null;
      stderr: string;
    }
  | { action: EscalationAction; boundary: 'escalation'; kind: 'spawn-unresolvable'; probedPaths: readonly string[] }
  | { boundary: 'escalation'; kind: 'gates-unavailable'; reason: string };

export interface EscalationDeliveryRequest {
  action: EscalationAction;
  controlRoot: string;
  payload: EscalationPayload;
}
