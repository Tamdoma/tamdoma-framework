/**
 * HOOK STATE GATES
 *
 * Spawn gate, intent gates, pending halt, and parallel/spawn overrides.
 * Private module behind the './hook-state' facade.
 */

import * as gates from './gates';
import { TIMING_DEFAULTS } from './gates';
import { mutateHookStateStrict, readHookState, writeHookState, withState } from './hook-state-core';
import type {
  SpawnGateState,
  IntentGateState,
  PendingHaltState,
  ParallelOverrideState,
  SpawnOverrideState,
  SpawnAuthorizationRecord,
  SpawnAuthorizationSource,
  ProvisionalSpawnAdmissionRecord,
  SpawnGrantState,
  HookStateData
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

function intentScopeKey(skill: string, batchId: string | null, handoffId: string): string {
  return JSON.stringify([skill.toLowerCase(), batchId ? `batch:${batchId}` : `handoff:${handoffId}`]);
}

function provisionalAdmissionRecord(
  source: SpawnAuthorizationSource,
  parentHandoffId?: string,
  sessionId?: string
): ProvisionalSpawnAdmissionRecord {
  return {
    source,
    admittedAt: Date.now(),
    ...(parentHandoffId ? { parentHandoffId } : {}),
    ...(sessionId ? { sessionId } : {})
  };
}

export type SpawnAdmissionResult =
  | { outcome: 'admitted'; record: ProvisionalSpawnAdmissionRecord }
  | { outcome: 'reclaimed'; record: ProvisionalSpawnAdmissionRecord }
  | { outcome: 'duplicate'; record: SpawnAuthorizationRecord };

function existingSpawnAdmission(
  state: HookStateData,
  handoffId: string
): Exclude<SpawnAdmissionResult, { outcome: 'admitted' }> | null {
  const finalized = state.authorized_handoffs;
  if (finalized && Object.prototype.hasOwnProperty.call(finalized, handoffId)) {
    return { outcome: 'duplicate', record: finalized[handoffId] };
  }
  const provisional = state.provisional_spawn_admissions;
  if (provisional && Object.prototype.hasOwnProperty.call(provisional, handoffId)) {
    const record = provisional[handoffId];
    provisional[handoffId] = { ...record };
    return { outcome: 'reclaimed', record };
  }
  return null;
}

function insertProvisionalSpawnAdmission(
  state: HookStateData,
  handoffId: string,
  record: ProvisionalSpawnAdmissionRecord
): SpawnAdmissionResult {
  const existing = existingSpawnAdmission(state, handoffId);
  if (existing) {
    return existing;
  }
  const records = state.provisional_spawn_admissions || Object.create(null);
  state.provisional_spawn_admissions = records;
  records[handoffId] = record;
  return { outcome: 'admitted', record };
}

interface IntentGateMatch {
  skill: string;
  batchId: string | null;
  handoffId: string;
}

function gateMatchesRequest(gate: IntentGateState, request: IntentGateMatch): boolean {
  if (!gate.confirmedAt || gate.scope.skill?.toLowerCase() !== request.skill.toLowerCase()) {
    return false;
  }
  return gate.scope.batchId
    ? gate.scope.batchId === request.batchId
    : gate.scope.handoffId === request.handoffId;
}

function findConfirmedGate(state: HookStateData, request: IntentGateMatch): IntentGateState | null {
  const pendingId = state.pending_spawn_gate_id;
  const pending = pendingId ? state.intent_gates?.[pendingId] : undefined;
  if (pending && gateMatchesRequest(pending, request)) {
    return pending;
  }
  return Object.values(state.intent_gates || {}).find((gate) =>
    gateMatchesRequest(gate, request) && gate.consumeCount < gate.consumeLimit
  ) || null;
}

function consumeConfirmedGate(state: HookStateData, gate: IntentGateState, skill: string): void {
  gate.consumeCount++;
  gate.lastConsumedFor = skill;
  gate.lastConsumedAt = Date.now();
  if (gate.consumeCount < gate.consumeLimit) {
    state.intent_gates![gate.id] = gate;
    return;
  }
  gate.consumedAt = Date.now();
  if (state.pending_spawn_gate_id === gate.id) {
    delete state.pending_spawn_gate_id;
  }
  delete state.intent_gates![gate.id];
}

function removeSupersededIntentGates(state: HookStateData, scopeKey: string): void {
  for (const [gateId, gate] of Object.entries(state.intent_gates || {})) {
    if (gate.scope.scopeKey !== scopeKey || gate.consumeCount >= gate.consumeLimit) {
      continue;
    }
    delete state.intent_gates![gateId];
    if (state.pending_spawn_gate_id === gateId) {
      delete state.pending_spawn_gate_id;
    }
  }
}

function nextIntentGateAlias(state: HookStateData, batchId: string | null, consumeLimit: number): string | null {
  if (!batchId && consumeLimit <= 1) {
    return null;
  }
  state.batch_alias_counter = (state.batch_alias_counter || 0) + 1;
  return `B${state.batch_alias_counter}`;
}

type ImplicitIntentGateSelection =
  | { kind: 'selected'; gate: IntentGateState; repairPointer: boolean }
  | { kind: 'none' }
  | { kind: 'ambiguous' };

function isImplicitIntentGateCandidate(gate: IntentGateState): boolean {
  return gate.alias === null && gate.consumeCount < gate.consumeLimit;
}

function selectImplicitIntentGate(state: HookStateData): ImplicitIntentGateSelection {
  const pendingId = state.pending_spawn_gate_id;
  const pending = pendingId ? state.intent_gates?.[pendingId] : undefined;
  if (pending && isImplicitIntentGateCandidate(pending)) {
    return { kind: 'selected', gate: pending, repairPointer: false };
  }
  const candidates = Object.values(state.intent_gates || {}).filter(isImplicitIntentGateCandidate);
  if (candidates.length === 0) {
    return { kind: 'none' };
  }
  return candidates.length === 1
    ? { kind: 'selected', gate: candidates[0], repairPointer: true }
    : { kind: 'ambiguous' };
}

/**
 * Issue a new intent gate for spawn confirmation
 */
export function issueIntentGate({ kind, scope, consumeLimit = 1 }: {
  kind: string;
  scope: { skill: string; batchId?: string | null; handoffId: string };
  consumeLimit?: number;
}): IntentGateState {
  const state = readHookState(true); // bypass cache for atomic read-modify-write
  state.intent_gates = state.intent_gates || {};
  const batchId = scope.batchId || null;
  const scopeKey = intentScopeKey(scope.skill, batchId, scope.handoffId);
  removeSupersededIntentGates(state, scopeKey);
  const id = `ig_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  const alias = nextIntentGateAlias(state, batchId, consumeLimit);
  const gate: IntentGateState = {
    id,
    type: 'intent_gate',
    kind,
    alias,
    scope: { skill: scope.skill, batchId, handoffId: scope.handoffId, scopeKey },
    createdAt: now,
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
    const selection = selectImplicitIntentGate(state);
    if (selection.kind === 'ambiguous') {
      return { ok: false, reason: 'ambiguous_pending_gates' };
    }
    if (selection.kind === 'selected') {
      gate = selection.gate;
      if (selection.repairPointer) {
        state.pending_spawn_gate_id = gate.id;
      }
    }
  }

  if (!gate) {
    return { ok: false, reason: 'no_pending_gate' };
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
export function consumeIntentGateAndAuthorize({ skill, batchId, handoffId }: {
  skill: string;
  batchId?: string | null;
  handoffId: string;
}):
  | { ok: true; admission: SpawnAdmissionResult; gate?: IntentGateState }
  | { ok: false; reason: 'not_confirmed' | 'already_consumed' } {
  return mutateHookStateStrict((state) => {
    state.intent_gates ||= {};
    const existing = existingSpawnAdmission(state, handoffId);
    if (existing) {
      return { ok: true as const, admission: existing };
    }
    const gate = findConfirmedGate(state, { skill, batchId: batchId || null, handoffId });
    if (!gate) {
      return { ok: false as const, reason: 'not_confirmed' as const };
    }
    if (gate.consumedAt && gate.consumeCount >= gate.consumeLimit) {
      return { ok: false as const, reason: 'already_consumed' as const };
    }
    consumeConfirmedGate(state, gate, skill);
    const admission = insertProvisionalSpawnAdmission(
      state,
      handoffId,
      provisionalAdmissionRecord('confirmed-gate')
    );
    return { ok: true as const, admission, gate };
  });
}

/**
 * Get pending intent gate for current spawn (if any)
 */
export function getPendingIntentGate({ skill, batchId, handoffId }: {
  skill: string;
  batchId?: string | null;
  handoffId: string;
}): IntentGateState | null {
  const state = readHookState();
  const scopeKey = intentScopeKey(skill, batchId || null, handoffId);
  return Object.values(state.intent_gates || {}).find(
    (gate) => gate.scope.scopeKey === scopeKey && gate.consumeCount < gate.consumeLimit
  ) || null;
}

export function getDefaultPendingIntentGate(): IntentGateState | null {
  const state = readHookState();
  const pendingId = state.pending_spawn_gate_id;
  if (pendingId && state.intent_gates?.[pendingId]) {
    return state.intent_gates[pendingId];
  }

  return Object.values(state.intent_gates || {}).find(
    (gate) => gate.consumeCount < gate.consumeLimit
  ) || null;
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

export function getAuthorizedHandoff(handoffId: string): SpawnAuthorizationRecord | null {
  const records = readHookState(true).authorized_handoffs;
  return records && Object.prototype.hasOwnProperty.call(records, handoffId)
    ? records[handoffId]
    : null;
}

export function getAuthorizedHandoffCount(): number {
  return Object.keys(readHookState(true).authorized_handoffs || {}).length;
}

export function getProvisionalSpawnAdmission(handoffId: string): ProvisionalSpawnAdmissionRecord | null {
  const records = readHookState(true).provisional_spawn_admissions;
  return records && Object.prototype.hasOwnProperty.call(records, handoffId)
    ? records[handoffId]
    : null;
}

function removeIntentGatesForAdmission(
  state: HookStateData,
  handoffId: string,
  intentScope: { skill: string; batchId?: string | null }
): void {
  const scopeKey = intentScopeKey(intentScope.skill, intentScope.batchId || null, handoffId);
  for (const [gateId, gate] of Object.entries(state.intent_gates || {})) {
    if (gate.scope.scopeKey === scopeKey) {
      delete state.intent_gates![gateId];
      if (state.pending_spawn_gate_id === gateId) {
        delete state.pending_spawn_gate_id;
      }
    }
  }
}

export function recordProvisionalSpawnAdmission({
  handoffId,
  source,
  parentHandoffId,
  sessionId,
  intentScope
}: {
  handoffId: string;
  source: SpawnAuthorizationSource;
  parentHandoffId?: string;
  sessionId?: string;
  intentScope?: { skill: string; batchId?: string | null };
}): SpawnAdmissionResult {
  return mutateHookStateStrict((state) => {
    const admission = insertProvisionalSpawnAdmission(
      state,
      handoffId,
      provisionalAdmissionRecord(source, parentHandoffId, sessionId)
    );
    if (admission.outcome !== 'duplicate' && intentScope) {
      removeIntentGatesForAdmission(state, handoffId, intentScope);
    }
    return admission;
  });
}

export function reclaimProvisionalSpawnAdmission(handoffId: string): ProvisionalSpawnAdmissionRecord | null {
  return mutateHookStateStrict((state) => {
    const records = state.provisional_spawn_admissions;
    if (!records || !Object.prototype.hasOwnProperty.call(records, handoffId)) {
      return null;
    }
    const record = records[handoffId];
    records[handoffId] = { ...record };
    return record;
  });
}

export function finalizeProvisionalSpawnAdmission(handoffId: string):
  | { outcome: 'finalized'; record: SpawnAuthorizationRecord }
  | { outcome: 'missing-provisional' } {
  return mutateHookStateStrict((state) => {
    const provisional = state.provisional_spawn_admissions;
    if (!provisional || !Object.prototype.hasOwnProperty.call(provisional, handoffId)) {
      return { outcome: 'missing-provisional' as const };
    }
    const admitted = provisional[handoffId];
    const record: SpawnAuthorizationRecord = {
      source: admitted.source,
      authorizedAt: admitted.admittedAt,
      ...(admitted.parentHandoffId ? { parentHandoffId: admitted.parentHandoffId } : {}),
      ...(admitted.sessionId ? { sessionId: admitted.sessionId } : {})
    };
    const finalized = state.authorized_handoffs || Object.create(null);
    state.authorized_handoffs = finalized;
    finalized[handoffId] = record;
    delete provisional[handoffId];
    return { outcome: 'finalized' as const, record };
  });
}

export function rearmPendingSpawnGate(gateId: string): boolean {
  return mutateHookStateStrict((state) => {
    const gate = state.intent_gates?.[gateId];
    if (!gate || !isImplicitIntentGateCandidate(gate)) {
      return false;
    }
    state.pending_spawn_gate_id = gate.id;
    return true;
  });
}

export function setSpawnGrant(sessionId: string): SpawnGrantState {
  const grant: SpawnGrantState = { sessionId, grantedAt: Date.now() };
  withState((state) => {
    state.spawn_grant = grant;
  });
  return grant;
}

export function clearSpawnGrant(): boolean {
  let cleared = false;
  withState((state) => {
    cleared = Boolean(state.spawn_grant);
    delete state.spawn_grant;
  });
  return cleared;
}

export function getSpawnGrantForSession(sessionId: string | null): SpawnGrantState | null {
  const grant = readHookState().spawn_grant;
  return sessionId && grant?.sessionId === sessionId ? grant : null;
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

export function consumeSpawnOverrideAndAuthorize(handoffId: string): {
  ok: true;
  admission: SpawnAdmissionResult;
} | {
  ok: false;
  reason: 'no_override';
} {
  return mutateHookStateStrict((state) => {
    const existing = existingSpawnAdmission(state, handoffId);
    if (existing) {
      return { ok: true as const, admission: existing };
    }
    const override = state.spawn_override;
    const gate = override ? gates.fromLegacyFormat('spawn_gate', override) : null;
    if (!override || !gate || !gates.isGateActive(gate)) {
      return { ok: false as const, reason: 'no_override' as const };
    }
    const admission = insertProvisionalSpawnAdmission(
      state,
      handoffId,
      provisionalAdmissionRecord('spawn-override')
    );
    delete state.spawn_override;
    return { ok: true as const, admission };
  });
}
