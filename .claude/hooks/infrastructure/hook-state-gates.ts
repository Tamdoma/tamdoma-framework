/**
 * HOOK STATE GATES
 *
 * Spawn gate, intent gates, pending halt, and parallel/spawn overrides.
 * Private module behind the './hook-state' facade.
 */

import * as gates from './gates';
import { TIMING_DEFAULTS } from './gates';
import { readHookState, writeHookState } from './hook-state-core';
import type {
  SpawnGateState,
  IntentGateState,
  PendingHaltState,
  ParallelOverrideState,
  SpawnOverrideState
} from './hook-state-core';

const getTiming = (key: string): number => TIMING_DEFAULTS[key] || 0;


export const SPAWN_GATE_TTL_MS = getTiming('spawn_gate_ttl_ms');
export const PENDING_HALT_TTL_MS = getTiming('pending_halt_ttl_ms');

// ============================================================================
// SPAWN GATE STATE (Input Validation Enforcement)
// ============================================================================

/**
 * Set spawn gate when inputs are missing/unclear
 * Forces orchestrator to wait for user PROCEED before spawning
 */
export function setSpawnGate(skill: string, reason: string): void {
  const state = readHookState();
  state.spawn_gate = {
    skill,
    awaitingProceed: true,
    createdAt: Date.now(),
    proceedConfirmedAt: null,
    reason
  };
  writeHookState(state);
}

/**
 * Confirm spawn gate when user types PROCEED
 */
export function confirmSpawnProceed(skill: string): boolean {
  const state = readHookState();
  if (!state.spawn_gate) return false;

  // Check TTL
  if (Date.now() - state.spawn_gate.createdAt > SPAWN_GATE_TTL_MS) {
    delete state.spawn_gate;
    writeHookState(state);
    return false;
  }

  // Skill match is optional for confirmation (user typed PROCEED)
  state.spawn_gate.awaitingProceed = false;
  state.spawn_gate.proceedConfirmedAt = Date.now();
  writeHookState(state);
  return true;
}

/**
 * Get current spawn gate state
 * Uses gates.js for expiry checking
 */
export function getSpawnGate(): SpawnGateState | null {
  const state = readHookState();
  const legacyGate = state.spawn_gate;

  if (!legacyGate) return null;

  // Use gates.js to check if gate is still active
  const gate = gates.fromLegacyFormat('spawn_gate', legacyGate);
  if (!gate || !gates.isGateActive(gate)) {
    return null;
  }

  return legacyGate;
}

/**
 * Clear spawn gate after successful spawn or expiry
 */
export function clearSpawnGate(): void {
  const state = readHookState();
  delete state.spawn_gate;
  writeHookState(state);
}

// ============================================================================
// INTENT GATE STATE (Deterministic User Confirmation)
// ============================================================================
//
// Intent gates provide unforgeable user confirmation for spawns (and future
// operations like deletes, publishes). Unlike the handoff's `proceed: true`
// field which can be written by the orchestrator, intent gates can only be
// confirmed by UserPromptSubmit observing the user's actual PROCEED input.
//
// Flow:
// 1. spawn-gate issues an intent gate when spawn is attempted
// 2. User types PROCEED (or PROCEED B1 for batch)
// 3. UserPromptSubmit confirms the gate
// 4. spawn-gate consumes the gate and allows spawn
//
// Security: Gate IDs are unguessable (timestamp + random). Confirmation can
// only be set by the UserPromptSubmit hook, not by orchestrator file writes.
// ============================================================================

export const INTENT_GATE_TTL_MS = getTiming('intent_gate_ttl_ms') || 300000; // 5 min default

/**
 * Issue a new intent gate for spawn confirmation
 */
export function issueIntentGate({ kind, scope, consumeLimit = 1 }: {
  kind: string;
  scope: { skill?: string; batchId?: string | null; handoffIds?: string[] };
  consumeLimit?: number;
}): IntentGateState {
  const state = readHookState(true); // bypass cache for atomic read-modify-write
  state.intent_gates = state.intent_gates || {};

  // Generate unguessable ID
  const id = `ig_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();

  // Generate human-friendly alias for batch spawns (B1, B2, etc.)
  let alias: string | null = null;
  if (scope.batchId || consumeLimit > 1) {
    state.batch_alias_counter = (state.batch_alias_counter || 0) + 1;
    alias = `B${state.batch_alias_counter}`;
  }

  const gate: IntentGateState = {
    id,
    type: 'intent_gate',
    kind,
    alias,
    scope,
    createdAt: now,
    expiresAt: now + INTENT_GATE_TTL_MS,
    confirmedAt: null,
    consumedAt: null,
    consumeCount: 0,
    consumeLimit
  };

  state.intent_gates[id] = gate;

  // For single spawns (no alias), track as pending for implicit PROCEED matching
  if (!alias) {
    state.pending_spawn_gate_id = id;
  }

  writeHookState(state);
  return gate;
}

/**
 * Confirm an intent gate (called by UserPromptSubmit when user types PROCEED)
 */
export function confirmIntentGate({ id, alias }: {
  id?: string;
  alias?: string;
} = {}): { ok: boolean; reason?: string; gate?: IntentGateState } {
  const state = readHookState(true); // bypass cache
  state.intent_gates = state.intent_gates || {};

  let gate: IntentGateState | null = null;

  if (id) {
    // Explicit ID confirmation
    gate = state.intent_gates[id] || null;
  } else if (alias) {
    // Find by batch alias (case-insensitive)
    gate = Object.values(state.intent_gates).find(
      (g: IntentGateState) => g.alias?.toLowerCase() === alias.toLowerCase() && !g.confirmedAt
    ) || null;
  } else {
    // Implicit: use pending_spawn_gate_id for single spawns
    const pendingId = state.pending_spawn_gate_id;
    if (pendingId) {
      gate = state.intent_gates[pendingId] || null;
    }
  }

  if (!gate) {
    return { ok: false, reason: 'no_pending_gate' };
  }

  // Check expiry
  if (Date.now() > gate.expiresAt) {
    delete state.intent_gates[gate.id];
    if (state.pending_spawn_gate_id === gate.id) {
      delete state.pending_spawn_gate_id;
    }
    writeHookState(state);
    return { ok: false, reason: 'expired' };
  }

  // Already confirmed is idempotent success
  if (gate.confirmedAt) {
    return { ok: true, gate };
  }

  // Confirm the gate
  gate.confirmedAt = Date.now();
  state.intent_gates[gate.id] = gate;
  writeHookState(state);

  return { ok: true, gate };
}

/**
 * Consume an intent gate (called by spawn-gate when spawn is allowed)
 */
export function consumeIntentGate({ skill, batchId }: {
  skill: string;
  batchId?: string | null;
}): { ok: boolean; reason?: string; gate?: IntentGateState } {
  const state = readHookState(true); // bypass cache
  state.intent_gates = state.intent_gates || {};

  // Find matching confirmed gate
  let gate: IntentGateState | null = null;

  // First try pending_spawn_gate_id for single spawns
  const pendingId = state.pending_spawn_gate_id;
  if (pendingId && state.intent_gates[pendingId]) {
    const pending = state.intent_gates[pendingId];
    // Require BOTH skill match AND batchId match (when gate has batchId)
    if (pending.confirmedAt &&
        pending.scope.skill?.toLowerCase() === skill?.toLowerCase() &&
        (!pending.scope.batchId || pending.scope.batchId === batchId)) {
      gate = pending;
    }
  }

  // If not found, search by batchId + skill match
  if (!gate && batchId) {
    gate = Object.values(state.intent_gates).find(
      (g: IntentGateState) => g.confirmedAt &&
           g.scope.batchId === batchId &&
           g.scope.skill?.toLowerCase() === skill?.toLowerCase() &&
           g.consumeCount < g.consumeLimit
    ) || null;
  }

  // If still not found, search by skill name (only for non-batch flows)
  // Restrict to gates without batchId to prevent cross-batch consumption
  if (!gate && !batchId) {
    gate = Object.values(state.intent_gates).find(
      (g: IntentGateState) => g.confirmedAt &&
           !g.scope.batchId &&
           g.scope.skill?.toLowerCase() === skill?.toLowerCase() &&
           g.consumeCount < g.consumeLimit
    ) || null;
  }

  if (!gate) {
    return { ok: false, reason: 'not_confirmed' };
  }

  // Check expiry
  if (Date.now() > gate.expiresAt) {
    delete state.intent_gates[gate.id];
    if (state.pending_spawn_gate_id === gate.id) {
      delete state.pending_spawn_gate_id;
    }
    writeHookState(state);
    return { ok: false, reason: 'expired' };
  }

  // Check if already fully consumed
  if (gate.consumedAt && gate.consumeCount >= gate.consumeLimit) {
    return { ok: false, reason: 'already_consumed' };
  }

  // Consume one use
  gate.consumeCount++;
  gate.lastConsumedFor = skill;
  gate.lastConsumedAt = Date.now();

  if (gate.consumeCount >= gate.consumeLimit) {
    gate.consumedAt = Date.now();
    // Clear from pending
    if (state.pending_spawn_gate_id === gate.id) {
      delete state.pending_spawn_gate_id;
    }
    // Keep gate for audit trail, will be cleaned by TTL
  }

  state.intent_gates[gate.id] = gate;
  writeHookState(state);

  return { ok: true, gate };
}

/**
 * Get pending intent gate for current spawn (if any)
 */
export function getPendingIntentGate(): IntentGateState | null {
  const state = readHookState();
  if (!state.pending_spawn_gate_id) return null;

  const gate = state.intent_gates?.[state.pending_spawn_gate_id];
  if (!gate) return null;

  // Check expiry
  if (Date.now() > gate.expiresAt) return null;

  return gate;
}

/**
 * Clear all unconfirmed intent gates.
 * Useful when stale pending confirmations need to be discarded.
 */
export function cleanupPendingIntentGates(): void {
  const state = readHookState(true);
  if (!state.intent_gates) return;
  let changed = false;
  for (const id of Object.keys(state.intent_gates)) {
    if (!state.intent_gates[id].confirmedAt) {
      delete state.intent_gates[id];
      changed = true;
    }
  }
  if (state.pending_spawn_gate_id) {
    delete state.pending_spawn_gate_id;
    changed = true;
  }
  if (changed) writeHookState(state);
}

/**
 * Clear all expired intent gates (housekeeping)
 * Called periodically to prevent state bloat
 */
export function cleanupExpiredIntentGates(): void {
  const state = readHookState(true);
  if (!state.intent_gates) return;

  const now = Date.now();
  let changed = false;

  for (const id of Object.keys(state.intent_gates)) {
    if (now > state.intent_gates[id].expiresAt) {
      delete state.intent_gates[id];
      if (state.pending_spawn_gate_id === id) {
        delete state.pending_spawn_gate_id;
      }
      changed = true;
    }
  }

  if (changed) {
    writeHookState(state);
  }
}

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
 * ONLY accept overrides from UserPromptSubmit, not from Task prompts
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

// ============================================================================
// SPAWN OVERRIDE STATE (User-Only Spawn Bypass)
// ============================================================================
//
// Spawn override allows bypassing spawn confirmation for the next spawn.
// SECURITY: Can ONLY be set by UserPromptSubmit (user types SPAWN OVERRIDE).
// Task prompt content scanning is NOT accepted — prevents LLM self-bypass.
// One-shot: consumed on first use (cleared after next spawn).
// ============================================================================

/**
 * Set spawn override from explicit user command
 * ONLY accept from UserPromptSubmit, not from Task prompts
 */
export function setSpawnOverride(type: string): SpawnOverrideState {
  const state = readHookState();
  state.spawn_override = {
    type,
    createdAt: Date.now()
  };
  writeHookState(state);
  return state.spawn_override;
}

/**
 * Get spawn override (if not expired)
 * Uses gates.js for expiry checking (same TTL as spawn gate)
 */
export function getSpawnOverride(): SpawnOverrideState | null {
  const state = readHookState();
  const override = state.spawn_override;

  if (!override) return null;

  // Use gates.js to check if gate is still active
  const gate = gates.fromLegacyFormat('spawn_gate', override);
  if (!gate || !gates.isGateActive(gate)) {
    return null;
  }

  return override;
}

/**
 * Clear spawn override (one-shot: consumed after use)
 */
export function clearSpawnOverride(): void {
  const state = readHookState();
  delete state.spawn_override;
  writeHookState(state);
}
