#!/usr/bin/env bun

import type { TaskRecoveryPacket } from '../task-recovery';
import type { ChildRole, SemanticExecutionPolicy } from '../lifecycle/execution-policy';

// What the driver does when a dispatched model task stops without progress. Deliberately absent:
// any route that dispatches a fresh full-role agent for the same step. A stopped implementation is
// resumed by the agent that holds it, at the exact action its recovery packet names.
//
// Distinct from the single delivery retry in `dispatch.ts`, which answers a different question —
// whether the prompt reached the pane at all — and is untouched by this routing.
export type ModelTaskFailureRoute =
  | { kind: 'parent-continuation'; nextExactAction: string }
  | { kind: 'narrow-remainder'; childRole: ChildRole; nextExactAction: string }
  | { kind: 'block'; reason: ModelTaskFailureBlock };

export type ModelTaskFailureBlock = 'no-recovery-packet' | 'step-recorded-complete';

export interface ModelTaskFailureRequest {
  packet: TaskRecoveryPacket | undefined;
  policy: SemanticExecutionPolicy;
  // Children already occupying the step's budget. Narrowing the remainder is legal only where the
  // policy still has room for one, and never where the policy's budget is zero to begin with.
  occupiedChildBudget: number;
}

// Pure. Consulting the packet is the whole decision: the packet states what was completed and what
// the exact next action is, so the answer is which of them continues and who continues it.
export function routeModelTaskFailure(request: ModelTaskFailureRequest): ModelTaskFailureRoute {
  const { packet, policy } = request;
  // No packet is an explicit block rather than a retry. The holder died before recording anything
  // resumable, and the step's own `reconstruct` branch — not the driver — rebuilds that evidence.
  if (packet === undefined) return { kind: 'block', reason: 'no-recovery-packet' };
  // A completed packet under a stopped dispatch is a contradiction between two records; resolving
  // it changes what the lifecycle believes, so it belongs to the operator.
  if (packet.status === 'completed') return { kind: 'block', reason: 'step-recorded-complete' };
  const remainder = policy.allowedChildRoles[0];
  const blocking = packet.findings.some((finding) => finding.severity === 'blocking');
  return blocking && remainder !== undefined && request.occupiedChildBudget < policy.maxChildren
    ? { kind: 'narrow-remainder', childRole: remainder, nextExactAction: packet.nextExactAction }
    : { kind: 'parent-continuation', nextExactAction: packet.nextExactAction };
}

export function renderModelTaskFailureRoute(route: ModelTaskFailureRoute): string {
  if (route.kind === 'block') return `recovery blocked (${route.reason})`;
  return route.kind === 'parent-continuation'
    ? `recovery resume in parent at: ${route.nextExactAction}`
    : `recovery resume via bounded ${route.childRole} at: ${route.nextExactAction}`;
}
