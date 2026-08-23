#!/usr/bin/env bun

// Attribution completeness, made checkable. The ledger prices a target one pass at a time; each
// pane's own transcript prices the whole session. Those two numbers must agree, and the only way to
// know they do is to subtract them — a hole in the ledger shows up here as an observed total the
// rows do not account for, rather than as a caveat somebody remembers to write down.
//
// The tolerance is stated, not guessed: turns that ran outside any driver dispatch (an operator's
// own message in the pane, a hand-delivered pass nobody ledgered) are exactly what the gap is for.

import type { TokenLedgerEntry } from '../lifecycle';
import { isTokenLedgerChildRow, isTokenLedgerPacketChildRow, tokenLedgerDispatchRows } from '../lifecycle';
import type { HostEffects } from './connector-contract';
import type { RuntimeKind, Slot } from './driver-model';
import { transcriptEvidence } from './adoption-evidence';

// A pass may legitimately move the pane's total without a row of its own — a clear command, a
// runtime's own bookkeeping turn. Beyond this share of the observed total the gap is a hole in the
// ledger, not noise, and the report says so.
export const COST_RECONCILIATION_TOLERANCE = 0.05;

export interface CostReconciliationPane {
  slot: Slot;
  runtime: RuntimeKind;
  sessionId: string;
}

export interface CostReconciliationRow {
  slot: Slot;
  runtime: RuntimeKind;
  // Absent where the runtime prices nothing in its transcript: there is no observation to reconcile
  // against, which is a different answer from a reconciled zero.
  observedUsd?: number;
  ledgeredUsd: number;
  gapUsd?: number;
  verdict: 'reconciled' | 'unreconciled' | 'unpriced';
}

export interface CostReconciliationReport {
  targetKey: string;
  tolerance: number;
  rows: readonly CostReconciliationRow[];
  verdict: 'reconciled' | 'unreconciled' | 'unpriced';
}

// Every dollar the ledger attributes to one slot: the pane's own dispatches, plus the children that
// slot spawned, because their spend lands on the same pane's account. Packet children are always
// the implementation lane's (slot b); a judgment child row names its spawning slot itself.
export function ledgeredCostForSlot(entries: readonly TokenLedgerEntry[], slot: Slot): number {
  const dispatches = tokenLedgerDispatchRows(entries)
    .filter((row) => row.slot === slot)
    .reduce((sum, row) => sum + (row.costUsd ?? 0), 0);
  const children = entries
    .filter(isTokenLedgerChildRow)
    .filter((row) => (isTokenLedgerPacketChildRow(row) ? slot === 'b' : row.slot === slot))
    .reduce((sum, row) => sum + row.costUsd, 0);
  return dispatches + children;
}

function reconcileRow(
  pane: CostReconciliationPane,
  observed: number | undefined,
  ledgered: number
): CostReconciliationRow {
  const base = { slot: pane.slot, runtime: pane.runtime, ledgeredUsd: ledgered };
  if (observed === undefined) return { ...base, verdict: 'unpriced' };
  const gapUsd = observed - ledgered;
  // Measured against the observed total rather than an absolute dollar figure: the same missing pass
  // is noise on a $40 pane and the whole story on a $0.40 one.
  const within = observed === 0 ? gapUsd === 0 : Math.abs(gapUsd) <= observed * COST_RECONCILIATION_TOLERANCE;
  return { ...base, observedUsd: observed, gapUsd, verdict: within ? 'reconciled' : 'unreconciled' };
}

async function observedCostForPane(
  pane: CostReconciliationPane,
  effects: Pick<HostEffects, 'findTranscript'>
): Promise<number | undefined> {
  const source = await effects.findTranscript(pane.runtime, pane.sessionId);
  const evidence = transcriptEvidence(pane.runtime, source, pane.sessionId, true);
  return evidence.kind === 'usage' ? evidence.usage.cumulativeCostUsd : undefined;
}

export async function reconcileTargetCost(request: {
  targetKey: string;
  entries: readonly TokenLedgerEntry[];
  panes: readonly CostReconciliationPane[];
  effects: Pick<HostEffects, 'findTranscript'>;
}): Promise<CostReconciliationReport> {
  const rows = await Promise.all(
    request.panes.map(async (pane) =>
      reconcileRow(
        pane,
        await observedCostForPane(pane, request.effects),
        ledgeredCostForSlot(request.entries, pane.slot)
      )
    )
  );
  return {
    targetKey: request.targetKey,
    tolerance: COST_RECONCILIATION_TOLERANCE,
    rows,
    // One unreconciled pane makes the target unreconciled: the report exists to fail loudly, and a
    // per-pane verdict nobody aggregates is the manual audit this replaces.
    verdict: rows.some((row) => row.verdict === 'unreconciled')
      ? 'unreconciled'
      : rows.every((row) => row.verdict === 'unpriced')
        ? 'unpriced'
        : 'reconciled'
  };
}
