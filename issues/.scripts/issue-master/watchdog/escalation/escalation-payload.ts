#!/usr/bin/env bun

import type { EscalationPayloadFacts } from '../../../issue-master-liveness';
import type { EscalationAction, EscalationPayload, HeldGatesRead } from './escalation-model';
import { ESCALATION_SUMMARY_LIMIT, HELD_GATES_LINE_LIMIT } from './escalation-model';

export function formatDurationMs(milliseconds: number): string {
  const totalMinutes = Math.floor(milliseconds / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours === 0 ? `${minutes}m` : `${hours}h ${minutes}m`;
}

export function escalationSummary(action: EscalationAction, facts: EscalationPayloadFacts): string {
  const prefix =
    action === 'escalate'
      ? `issue-master watchdog: wakes muted ${formatDurationMs(facts.muteMs)} - health ${facts.kind}`
      : `issue-master watchdog: recovered after ${formatDurationMs(facts.muteMs)} - was ${facts.kind}`;
  const reasons = facts.reasons.join(', ');
  if (reasons.length === 0) return prefix;
  const room = ESCALATION_SUMMARY_LIMIT - prefix.length;
  if (reasons.length + 3 <= room) return `${prefix} (${reasons})`;
  return room <= 4 ? prefix : `${prefix} (${reasons.slice(0, room - 4)}…)`;
}

export function heldGatesLine(gates: HeldGatesRead): string {
  if (gates.kind === 'unavailable') return 'Gate enumeration unavailable.';
  if (gates.gates.length === 0) return 'No operator-gated next_steps currently held.';
  const listed: string[] = [];
  let width = 0;
  for (const gate of gates.gates) {
    if (width + gate.length + 2 > HELD_GATES_LINE_LIMIT) break;
    listed.push(gate);
    width += gate.length + 2;
  }
  const omitted = gates.gates.length - listed.length;
  const suffix = omitted === 0 ? '' : ` (+${omitted} more)`;
  return `Operator gates held: ${listed.join('; ')}${suffix}.`;
}

export function escalationPayload(request: {
  action: EscalationAction;
  facts: EscalationPayloadFacts;
  gates: HeldGatesRead;
  repeatMs: number;
}): EscalationPayload {
  return {
    summary: escalationSummary(request.action, request.facts),
    whats_new: [
      `Muted for ${formatDurationMs(request.facts.muteMs)}; unhealthy since ${request.facts.firstUnhealthyAt}.`,
      heldGatesLine(request.gates),
      request.action === 'escalate'
        ? `Repeats every ${formatDurationMs(request.repeatMs)} until health recovers; no wake is delivered while muted.`
        : 'Health recovered; escalation cadence stopped and wake delivery resumed.'
    ]
  };
}
