/**
 * HOOK STATE GATES
 *
 * Parallel override state.
 * Private module behind the './hook-state' facade.
 */

import * as gates from './gates';
import { mutateHookStateStrict, readHookState } from './hook-state-core';
import type { ParallelOverrideState } from './hook-state-core';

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
