#!/usr/bin/env bun

import * as path from 'path';
import { VERIFICATION_DIRECTORY, verificationTargetSegment } from '../verification/verification-model';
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

// `exhausted` is `held` that can no longer end on its own: the budget is spent, so no further
// reading will ever be taken and only an operator can break the hold. The caller reports it under a
// distinct exit class so a stall that is by construction permanent stops rendering as ordinary
// waiting.
// `abandoned` is the release `exhausted` could never make: the budget is spent AND the target
// recorded no verification across every reading, so the dispatch is not running rather than merely
// unobservable. That distinction is the whole point — a hold that stands on absence of evidence is
// the stall an operator has to break by hand, and one that stands on evidence of death can resume
// itself.
export type OwnedBenchReobservation = { verdict: 'ended' | 'held' | 'exhausted' | 'abandoned'; record: OwnedBench };

// A lane writes one `V-NNN.log` per check it runs, so the size of the target's verification
// directory only moves while a pass is doing work. Read from the control root the driver already
// holds, through the directory listing it already has: no worktree path, no file timestamps, and
// nothing emitted by the agent — a heartbeat that costs neither a token nor a process.
//
// `baseline` decides nothing. Without a recorded count there is no comparison to make, so the first
// reading records one and still pays for an end observation rather than inventing a verdict.
type HeartbeatReading = { kind: 'beating' | 'silent' | 'baseline'; count: number } | { kind: 'unreadable' };

async function readDispatchHeartbeat(runtime: PairIterationRuntime, record: OwnedBench): Promise<HeartbeatReading> {
  const directory = path.join(
    runtime.options.execRoot,
    ...VERIFICATION_DIRECTORY.split('/'),
    verificationTargetSegment(targetKey(runtime.adopted.target))
  );
  if (!(await runtime.effects.fileExists(directory))) return { kind: 'unreadable' };
  const count = (await runtime.effects.listDirectory(directory)).length;
  const previous = record.ownerHeartbeat;
  if (previous === undefined) return { kind: 'baseline', count };
  // Any movement counts, not growth alone: the journal reaper can retire logs, and a shrinking
  // directory is still the tree changing under a live lane. Reading that as silence would spend the
  // budget on a working pass, and a false hold costs an operator far less than a false re-dispatch.
  return { kind: count === previous ? 'silent' : 'beating', count };
}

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

async function persistHeldBench(runtime: PairIterationRuntime, held: OwnedBench): Promise<OwnedBenchReobservation> {
  runtime.operational.benched.set(runtime.adopted.pair.tabId, held);
  await persistOwnedBenches(runtime.options.execRoot, runtime.effects, runtime.operational);
  return { verdict: 'held', record: held };
}

// Returns the record to resume against as well as the verdict: an inconclusive reading spends one
// of the bounded attempts, and that count has to reach the store or a fresh run would restart the
// budget on a bench it inherited mid-way through.
export async function reobserveOwnedBench(
  runtime: PairIterationRuntime,
  record: OwnedBench,
  pane: PairPane
): Promise<OwnedBenchReobservation> {
  const heartbeat = await readDispatchHeartbeat(runtime, record);
  // A lane that is recording verifications is running, and there is nothing for an end observation
  // to settle. Holding without spending a reading is what stops a working pass from being escalated
  // as unresolved: t4K spent 90 minutes reported `owned-unresolved` while its pane wrote V-171
  // through V-176.
  if (heartbeat.kind === 'beating') return persistHeldBench(runtime, { ...record, ownerHeartbeat: heartbeat.count });
  const spent = record.ownerReobservations ?? 0;
  if (spent >= OWNED_BENCH_REOBSERVE_LIMIT)
    return { verdict: heartbeat.kind === 'silent' ? 'abandoned' : 'exhausted', record };
  const reading = await readOwnedBenchEnd(runtime, record, pane);
  if (reading.kind === 'ended') return { verdict: 'ended', record };
  const held: OwnedBench = {
    ...record,
    ownerReobservations: spent + 1,
    ...(heartbeat.kind === 'unreadable' ? {} : { ownerHeartbeat: heartbeat.count })
  };
  const outcome = await persistHeldBench(runtime, held);
  if (spent + 1 === OWNED_BENCH_REOBSERVE_LIMIT) await notifyStalledOwnedBench(runtime, held, reading.reason);
  return outcome;
}
