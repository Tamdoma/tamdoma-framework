/**
 * HOOK STATE GATES
 *
 * Pending halt and parallel override state.
 * Private module behind the './hook-state' facade.
 */

import * as gates from './gates';
import { TIMING_DEFAULTS } from './gates';
import { readHookState, writeHookState } from './hook-state-core';
import type {
  PendingHaltState,
  ParallelOverrideState
} from './hook-state-core';

const getTiming = (key: string): number => TIMING_DEFAULTS[key] || 0;


export const PENDING_HALT_TTL_MS = getTiming('pending_halt_ttl_ms');

// ============================================================================
// PENDING HALT STATE (HALT-aware locking)
// ============================================================================

/**
 * Set pending halt state when skill returns HALT: MISSING_INPUT
 */
export function setPendingHalt({ skill, missingInputs, reason }: {
  skill: string;
  missingInputs: string[];
  reason: string;
}): void {
  const state = readHookState();
  state.pending_halt = {
    skill,
    missingInputs,
    reason,
    timestamp: Date.now()
  };
  writeHookState(state);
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
  const state = readHookState();
  delete state.pending_halt;
  writeHookState(state);
}

// ============================================================================
// PARALLEL OVERRIDE STATE (Parallel Execution Enforcement)
// ============================================================================

export const PARALLEL_OVERRIDE_TTL_MS = getTiming('parallel_override_ttl_ms');

/**
 * Set parallel override from explicit user command
 * ONLY accept overrides from UserPromptSubmit, not from Agent prompts
 */
export function setParallelOverride(type: string): ParallelOverrideState {
  const state = readHookState();
  state.parallel_override = {
    type,
    createdAt: Date.now()
  };
  writeHookState(state);
  return state.parallel_override;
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
  const state = readHookState();
  delete state.parallel_override;
  writeHookState(state);
}
