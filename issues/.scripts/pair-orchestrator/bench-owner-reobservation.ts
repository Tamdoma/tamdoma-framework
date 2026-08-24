#!/usr/bin/env bun

import { notifyOnce } from './adoption-evidence';
import { persistOwnedBenches } from './bench-owner-store';
import { CommandExecutionError } from './command-boundaries';
import { paneNarrationContext } from './connector-contract';
import { targetKey } from './lifecycle-boundary-codec';
import type { PairPane } from './pair-discovery';
import type { PairIterationRuntime } from './pair-iteration-runtime';
import type { BenchActionRef, BenchRecord } from './postcondition-policy';
import { benchOwnerStartedDelivery } from './postcondition-policy';

// An owned bench holds while its action is still pending in a live session. That is equally true of
// a pass still running and of a pass that ended without recording anything, and the driver's own
// end observation is the only thing that has ever told those apart — so the resume re-runs it
// rather than inventing a second end-detection rule.
//
// It is deliberately fail-closed. Releasing onto a pass that is still running re-dispatches over
// live work an operator cannot get back; holding a bench whose pass is already over is a stall an
// operator can break by hand. So only a definite `ended` verdict releases, and every other reading
// — no persisted delivery, a pane or session that is no longer the one dispatched to, a detached or
// unobserved read, a connector failure — holds.
//
// Each reading costs a settle window, so the re-observation stops after this many inconclusive
// attempts and reports the hold once instead of re-reading it on every pass forever.
export const OWNED_BENCH_REOBSERVE_LIMIT = 3;

type OwnedBench = BenchRecord & { owner: BenchActionRef };

type EndReading = { kind: 'ended' } | { kind: 'inconclusive'; reason: string };

export type OwnedBenchReobservation = { verdict: 'ended' | 'held'; record: OwnedBench };

async function readOwnedBenchEnd(
  runtime: PairIterationRuntime,
  record: OwnedBench,
  pane: PairPane
): Promise<EndReading> {
  const delivery = record.ownerDelivery;
  if (delivery === undefined) return { kind: 'inconclusive', reason: 'no-delivery-evidence' };
  if (delivery.paneId !== pane.paneId) return { kind: 'inconclusive', reason: 'pane-replaced' };
  // A replaced session carries a fresh, empty transcript that a re-observation would read as a
  // completed turn. The identity check is what stops that from being reported as an end.
  if (delivery.sessionId !== pane.sessionId) return { kind: 'inconclusive', reason: 'session-replaced' };
  try {
    const end = await runtime.connector.observeEnd(
      benchOwnerStartedDelivery(delivery, pane),
      runtime.signal,
      paneNarrationContext(runtime.adopted.pair.label, record.owner.slot, record.owner.id)
    );
    return end.kind === 'ended' ? { kind: 'ended' } : { kind: 'inconclusive', reason: end.kind };
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    return { kind: 'inconclusive', reason: 'connector-unreadable' };
  }
}

function notifyStalledOwnedBench(runtime: PairIterationRuntime, record: OwnedBench, reason: string): Promise<boolean> {
  return notifyOnce(runtime.operational, runtime.connector, runtime.effects, {
    key: `${targetKey(runtime.adopted.target)}|owned-bench-unresolved|${record.key}`,
    title: `Owned dispatch unresolved: ${runtime.adopted.pair.label}`,
    body: `${record.owner.id} slot ${record.owner.slot} was dispatched and its end was never observed; ${OWNED_BENCH_REOBSERVE_LIMIT} re-observations were inconclusive (${reason}). The bench holds rather than re-dispatch over a pass that may still be running. Operator decision required.`,
    pair: runtime.adopted.pair.label,
    event: {
      channel: 'log',
      kind: 'bench',
      target: runtime.adopted.pair.label,
      reason: `owned dispatch ${record.owner.id} unresolved after ${OWNED_BENCH_REOBSERVE_LIMIT} inconclusive re-observations (${reason})`
    }
  });
}

// Returns the record to resume against as well as the verdict: an inconclusive reading spends one
// of the bounded attempts, and that count has to reach the store or a fresh run would restart the
// budget on a bench it inherited mid-way through.
export async function reobserveOwnedBench(
  runtime: PairIterationRuntime,
  record: OwnedBench,
  pane: PairPane
): Promise<OwnedBenchReobservation> {
  const spent = record.ownerReobservations ?? 0;
  if (spent >= OWNED_BENCH_REOBSERVE_LIMIT) return { verdict: 'held', record };
  const reading = await readOwnedBenchEnd(runtime, record, pane);
  if (reading.kind === 'ended') return { verdict: 'ended', record };
  const held: OwnedBench = { ...record, ownerReobservations: spent + 1 };
  runtime.operational.benched.set(runtime.adopted.pair.tabId, held);
  await persistOwnedBenches(runtime.options.execRoot, runtime.effects, runtime.operational);
  if (spent + 1 === OWNED_BENCH_REOBSERVE_LIMIT) await notifyStalledOwnedBench(runtime, held, reading.reason);
  return { verdict: 'held', record: held };
}
