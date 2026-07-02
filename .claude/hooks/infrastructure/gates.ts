/**
 * UNIFIED GATE MODULE
 *
 * Provides consistent gate management for workflow control points.
 * Gates are like traffic lights that can block or allow operations.
 *
 * Gate Types:
 * - spawn_gate: Input validation hold (consumed on PROCEED)
 * - checkpoint_gate: Post-phase approval (manual clear only)
 * - pending_halt: Missing input resolution (manual clear)
 * - parallel_override: Sequential execution allow (consumed)
 * - pending_log_read: Log consumption enforcement (consumed)
 */

import type { Gate, GateType, GateStatusValue, GateTypeDef, GateClearOn } from '../types';

// Single source for gate TTL defaults. intent_gate_ttl_ms is consumed only by
// hook-state.ts exports; gate expiry here reads just the GATE_TYPES ttlKeys.
export const TIMING_DEFAULTS: Record<string, number> = {
  spawn_gate_ttl_ms: 300000,
  pending_halt_ttl_ms: 1800000,
  intent_gate_ttl_ms: 300000,
  parallel_override_ttl_ms: 300000
};

function getTiming(key: string): number {
  return TIMING_DEFAULTS[key] || 300000;
}

export const GATE_TYPES: Record<GateType, GateTypeDef> = {
  spawn_gate: {
    clearOn: 'consumed',
    ttlKey: 'spawn_gate_ttl_ms',
    description: 'Input validation hold'
  },
  checkpoint_gate: {
    clearOn: 'manual',
    ttlKey: null,
    description: 'Post-phase approval'
  },
  pending_halt: {
    clearOn: 'manual',
    ttlKey: 'pending_halt_ttl_ms',
    description: 'Missing input resolution'
  },
  parallel_override: {
    clearOn: 'consumed',
    ttlKey: 'parallel_override_ttl_ms',
    description: 'Sequential execution override'
  },
  pending_log_read: {
    clearOn: 'consumed',
    ttlKey: null,
    description: 'Log consumption enforcement'
  }
};

export const GATE_STATUS: Record<string, GateStatusValue> = {
  ACTIVE: 'active',
  PENDING: 'pending',
  CONSUMED: 'consumed',
  EXPIRED: 'expired',
  CLEARED: 'cleared'
};

/**
 * Create a new gate.
 */
export function createGate(
  type: GateType,
  metadata: Record<string, unknown> = {},
  initialStatus: GateStatusValue = GATE_STATUS.ACTIVE
): Gate {
  const typeDef = GATE_TYPES[type];
  if (!typeDef) {
    throw new Error(`Unknown gate type: ${type}`);
  }

  const now = Date.now();
  let expiresAt: number | null = null;

  if (typeDef.ttlKey) {
    const ttl = getTiming(typeDef.ttlKey);
    if (ttl) {
      expiresAt = now + ttl;
    }
  }

  return {
    type,
    status: initialStatus,
    clearOn: typeDef.clearOn,
    createdAt: now,
    expiresAt,
    metadata
  };
}

/**
 * Check if a gate is currently active (blocking).
 */
export function isGateActive(gate: Gate | null): boolean {
  if (!gate) return false;

  if (gate.status !== GATE_STATUS.ACTIVE && gate.status !== GATE_STATUS.PENDING) {
    return false;
  }

  if (gate.expiresAt && Date.now() > gate.expiresAt) {
    return false;
  }

  return true;
}

/**
 * Check if a gate has expired.
 */
export function isGateExpired(gate: Gate | null): boolean {
  if (!gate) return false;
  if (!gate.expiresAt) return false;
  return Date.now() > gate.expiresAt;
}

/**
 * Consume a gate (for one-shot gates).
 */
export function consumeGate(gate: Gate | null): Gate | null {
  if (!gate) return null;
  if (gate.clearOn !== 'consumed') {
    throw new Error(`Gate type ${gate.type} cannot be consumed (clearOn=${gate.clearOn})`);
  }

  return {
    ...gate,
    status: GATE_STATUS.CONSUMED,
    consumedAt: Date.now()
  };
}

/**
 * Clear a gate manually.
 */
export function clearGate(gate: Gate | null, reason?: string): Gate | null {
  if (!gate) return null;

  return {
    ...gate,
    status: GATE_STATUS.CLEARED,
    clearedAt: Date.now(),
    clearReason: reason || 'manual'
  };
}

/**
 * Update gate status.
 */
export function updateGateStatus(
  gate: Gate | null,
  newStatus: GateStatusValue,
  additionalMetadata: Record<string, unknown> = {}
): Gate | null {
  if (!gate) return null;
  if (!Object.values(GATE_STATUS).includes(newStatus)) {
    throw new Error(`Invalid gate status: ${newStatus}`);
  }

  return {
    ...gate,
    status: newStatus,
    updatedAt: Date.now(),
    metadata: { ...gate.metadata, ...additionalMetadata }
  };
}

/**
 * Get remaining TTL for a gate in milliseconds.
 */
export function getRemainingTTL(gate: Gate | null): number | null {
  if (!gate || !gate.expiresAt) return null;
  const remaining = gate.expiresAt - Date.now();
  return remaining > 0 ? remaining : 0;
}

/**
 * Fields fromLegacyFormat reads from persisted legacy gate state. Extra fields
 * on the caller's state object ride along into metadata via the spread.
 */
export interface LegacyGateFields {
  status?: GateStatusValue;
  createdAt?: number;
  timestamp?: number;
  set_at?: number;
  consumed?: unknown;
  proceedConfirmedAt?: number | null;
}

/**
 * Convert legacy gate format to canonical format.
 */
export function fromLegacyFormat(type: GateType, legacyGate: LegacyGateFields | null): Gate | null {
  if (!legacyGate) return null;

  const typeDef = GATE_TYPES[type];
  if (!typeDef) return null;

  const gate: Gate = {
    type,
    status: legacyGate.status || GATE_STATUS.ACTIVE,
    clearOn: typeDef.clearOn,
    createdAt: legacyGate.createdAt || legacyGate.timestamp || legacyGate.set_at || Date.now(),
    expiresAt: null,
    metadata: { ...legacyGate }
  };

  if (typeDef.ttlKey) {
    const ttl = getTiming(typeDef.ttlKey);
    if (ttl) {
      gate.expiresAt = gate.createdAt + ttl;
    }
  }

  if (legacyGate.consumed || legacyGate.proceedConfirmedAt) {
    gate.status = GATE_STATUS.CONSUMED;
  }

  return gate;
}

/**
 * Convert canonical gate to legacy format.
 */
export function toLegacyFormat(gate: Gate | null): Record<string, unknown> | null {
  if (!gate) return null;

  const legacy: Record<string, unknown> = { ...gate.metadata };

  legacy.createdAt = gate.createdAt;
  legacy.status = gate.status;

  if (gate.type === 'spawn_gate' && gate.status === GATE_STATUS.CONSUMED) {
    legacy.proceedConfirmedAt = gate.consumedAt || Date.now();
    legacy.awaitingProceed = false;
  }

  return legacy;
}

// CLI mode
if (require.main === module) {
  console.log('Gate Module');
  console.log('===========');
  console.log('');
  console.log('Gate Types:');
  for (const [type, def] of Object.entries(GATE_TYPES)) {
    console.log(`  ${type}: ${def.description} (clearOn: ${def.clearOn})`);
  }
  console.log('');
  console.log('Gate Statuses:', Object.values(GATE_STATUS).join(', '));
}
