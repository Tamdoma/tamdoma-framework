/**
 * HOOK STATE GATES
 *
 * Pending halt and parallel override state.
 * Private module behind the './hook-state' facade.
 */

import * as gates from './gates';
import { appendRetiredSignal, mutateHookStateStrict, readHookState } from './hook-state-core';
import type {
  PendingHaltState,
  ParallelOverrideState,
  SignalOrigin
} from './hook-state-core';

export const PENDING_HALT_TTL_MS = gates.getTiming('pending_halt_ttl_ms');

// ============================================================================
// PENDING HALT STATE (HALT-aware locking)
// ============================================================================

/**
 * Set pending halt state when skill returns HALT: MISSING_INPUT
 */
export function setPendingHalt({ skill, missingInputs, reason, origin, isRetired }: {
  skill: string;
  missingInputs: string[];
  reason: string;
  origin?: SignalOrigin | null;
  isRetired?: () => boolean;
}): void {
  mutateHookStateStrict((state) => {
    if (isRetired?.() === true) {
      appendRetiredSignal(state, {
        kind: 'halt',
        skill,
        reason,
        origin: origin ?? null,
        retired_at: new Date().toISOString()
      });
      return;
    }
    state.pending_halt = {
      skill,
      missingInputs,
      reason,
      timestamp: Date.now(),
      ...(origin ? { origin } : {})
    };
  });
}

/**
 * Get pending halt state
 * Uses gates.js for expiry checking
 */
export function getPendingHalt(): PendingHaltState | null {
  const state = readHookState();
  const halt = state.pending_halt;

  if (!halt) return null;

  // Use gates.js to check if gate is still active
  const gate = gates.fromLegacyFormat('pending_halt', halt);
  if (!gate || !gates.isGateActive(gate)) {
    return null;
  }

  return halt;
}

/**
 * Clear pending halt after inputs resolved
 */
export function clearPendingHalt(): void {
  mutateHookStateStrict((state) => {
    delete state.pending_halt;
  });
}

// ============================================================================
// PARALLEL OVERRIDE STATE (Parallel Execution Enforcement)
// ============================================================================

export const PARALLEL_OVERRIDE_TTL_MS = gates.getTiming('parallel_override_ttl_ms');

/**
 * Set parallel override from explicit user command
 * ONLY accept overrides from UserPromptSubmit, not from Agent prompts
 */
export function setParallelOverride(type: string): ParallelOverrideState {
  return mutateHookStateStrict((state) => {
    state.parallel_override = {
      type,
      createdAt: Date.now()
    };
    return state.parallel_override;
  });
}

/**
 * Get parallel override (if not expired)
 * Uses gates.js for expiry checking
 */
export function getParallelOverride(): ParallelOverrideState | null {
  const state = readHookState();
  const override = state.parallel_override;

  if (!override) return null;

  // Use gates.js to check if gate is still active
  const gate = gates.fromLegacyFormat('parallel_override', override);
  if (!gate || !gates.isGateActive(gate)) {
    return null;
  }

  return override;
}

/**
 * Clear parallel override
 */
export function clearParallelOverride(): void {
  mutateHookStateStrict((state) => {
    delete state.parallel_override;
  });
}
