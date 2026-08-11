#!/usr/bin/env bun

import type { TaskRecoveryPacket } from './recovery-model';

// Pure. Nothing here spawns, writes, or reads: an interrupted step is resumed by the parent that
// asks this question, and the answer names the next thing that parent does — never an agent.
export type TaskRecoveryDecision =
  | {
      kind: 'resume-at-next-action';
      packet: TaskRecoveryPacket;
      nextExactAction: string;
    }
  | {
      kind: 'reconcile-then-resume';
      packet: TaskRecoveryPacket;
      recordedFingerprint: string;
      observedFingerprint: string;
    }
  | {
      kind: 'reconstruct';
      reason: 'no-packet';
    };

export function decideTaskRecovery(request: {
  packet: TaskRecoveryPacket | undefined;
  observedFingerprint: string;
}): TaskRecoveryDecision {
  const packet = request.packet;
  // No packet is the only reconstruct case, and it is self-limiting: reconstruction ends by writing
  // the packet, so the same question asked again resolves through one of the branches above.
  if (packet === undefined) return { kind: 'reconstruct', reason: 'no-packet' };
  if (packet.diffFingerprint === request.observedFingerprint)
    return { kind: 'resume-at-next-action', packet, nextExactAction: packet.nextExactAction };
  return {
    kind: 'reconcile-then-resume',
    packet,
    recordedFingerprint: packet.diffFingerprint,
    observedFingerprint: request.observedFingerprint
  };
}
