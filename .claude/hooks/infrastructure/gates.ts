/**
 * UNIFIED GATE MODULE
 *
 * Provides consistent gate management for workflow control points.
 * Gates are like traffic lights that can block or allow operations.
 *
 * Gate Types:
 * - checkpoint_gate: Post-phase approval (manual clear only)
 * - pending_halt: Missing input resolution (manual clear)
 * - parallel_override: Sequential execution allow (consumed)
 * - pending_log_read: Log consumption enforcement (consumed)
 */

import type { Gate, GateType, GateStatusValue, GateTypeDef, GateClearOn } from '../types';

export const TIMING_DEFAULTS: Record<string, number> = {
  pending_halt_ttl_ms: 1800000,
  parallel_override_ttl_ms: 300000
};

export function getTiming(key: string): number {
  return TIMING_DEFAULTS[key] || 300000;
}

export const GATE_TYPES: Record<GateType, GateTypeDef> = {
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
