#!/usr/bin/env bun

// The attribution report has to fail on the thing it exists to catch — a pane whose ledgered dollars
// do not add up to what the pane actually spent — and stay quiet when they do. Both cases are seeded
// here rather than observed, so the tolerance is exercised on purpose from both sides.

import type { TokenLedgerEntry } from '../lifecycle';
import type { TranscriptSource } from './transcript-policy';
import type { RuntimeKind } from './driver-model';
import { COST_RECONCILIATION_TOLERANCE, ledgeredCostForSlot, reconcileTargetCost } from './cost-reconciliation';
import { assert } from './test-harness';

const PANES = [
  { slot: 'a', runtime: 'claude', sessionId: 'claude-session' },
  { slot: 'b', runtime: 'pi', sessionId: 'pi-session' }
] as const;

function dispatchRow(slot: 'a' | 'b', runtime: string, costUsd?: number): TokenLedgerEntry {
  return {
    step: 'implementation-execute',
    slot,
    runtime,
    model: `${runtime}-model`,
    contextTokens: 1000,
    ...(costUsd === undefined ? {} : { costUsd }),
    dispatchedAt: '2026-08-19T10:00:00.000Z',
    verifiedAt: '2026-08-19T10:04:00.000Z'
  };
}

// One pi turn priced at `total`, which is what `parsePiTranscriptTimeline` sums into the session's
// cumulative cost. Written as the runtime writes it so the report reads a real transcript shape.
function piTranscript(total: number): string {
  return [
    JSON.stringify({ type: 'session', id: 'pi-session' }),
    JSON.stringify({
      type: 'message',
      message: {
        role: 'assistant',
        model: 'pi-model',
        usage: { totalTokens: 1000, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total } }
      }
    })
  ]
    .map((line) => `${line}\n`)
    .join('');
}

function transcriptFinder(piTotal: number | undefined): {
  findTranscript: (runtime: RuntimeKind, sessionId: string) => Promise<TranscriptSource | undefined>;
} {
  return {
    findTranscript: (runtime, sessionId): Promise<TranscriptSource | undefined> =>
      Promise.resolve(
        runtime === 'pi' && piTotal !== undefined
          ? { sourcePath: 'pi.jsonl', raw: piTranscript(piTotal), sessionId }
          : undefined
      )
  };
}

export async function runCostReconciliationSelfTests(): Promise<void> {
  runAttributionSelfTests();
  await runVerdictSelfTests();
}

// A slot's ledgered dollars are its own dispatches plus the children it spawned, because the
// children spend on the same account the pane does: packet children on the implementation lane,
// judgment children on the slot the row itself names.
function runAttributionSelfTests(): void {
  const entries: readonly TokenLedgerEntry[] = [
    dispatchRow('a', 'claude', 0.5),
    dispatchRow('b', 'pi', 1),
    dispatchRow('b', 'pi'),
    {
      step: 'implementation-execute',
      packet: 'P1',
      tier: 'implementer',
      model: 'pi-model',
      attempt: 1,
      outcome: 'accepted',
      costUsd: 0.25,
      taskBytes: 100,
      spawnedAt: '2026-08-19T10:00:00.000Z',
      settledAt: '2026-08-19T10:01:00.000Z'
    },
    {
      step: 'check-review',
      slot: 'a',
      tier: 'judge',
      model: 'pi-model',
      attempt: 1,
      outcome: 'accepted',
      costUsd: 0.1,
      taskBytes: 100,
      spawnedAt: '2026-08-19T10:02:00.000Z',
      settledAt: '2026-08-19T10:03:00.000Z'
    }
  ];
  assert(
    ledgeredCostForSlot(entries, 'a') === 0.6,
    'expected slot a to carry its dispatch dollars plus its own judgment child'
  );
  assert(
    ledgeredCostForSlot(entries, 'b') === 1.25,
    'expected slot b to carry its dispatch dollars plus the packet children it supervised'
  );
}

async function runVerdictSelfTests(): Promise<void> {
  const request = {
    targetKey: 'issue:sample',
    panes: PANES,
    entries: [dispatchRow('a', 'claude', 0.5), dispatchRow('b', 'pi', 1)] as readonly TokenLedgerEntry[]
  };
  // Within tolerance: one pane priced and reconciled, the other unpriced because its runtime's
  // transcript carries no cost at all — which is a different answer from a reconciled zero.
  const within = await reconcileTargetCost({
    ...request,
    effects: transcriptFinder(1 + COST_RECONCILIATION_TOLERANCE)
  });
  assert(
    within.verdict === 'reconciled' && within.tolerance === COST_RECONCILIATION_TOLERANCE,
    `expected a within-tolerance gap to reconcile and state its tolerance, got ${within.verdict}`
  );
  assert(
    within.rows[0].verdict === 'unpriced' && within.rows[0].observedUsd === undefined,
    'expected a runtime that prices nothing to read as unpriced rather than as a reconciled zero'
  );
  // A pass nobody ledgered: the pane spent four times what its rows account for.
  const beyond = await reconcileTargetCost({ ...request, effects: transcriptFinder(4) });
  const pi = beyond.rows[1];
  assert(
    beyond.verdict === 'unreconciled' && pi.verdict === 'unreconciled' && pi.gapUsd === 3,
    `expected an unledgered pass to surface as an unreconciled gap, got ${JSON.stringify(beyond)}`
  );
  const unpriced = await reconcileTargetCost({ ...request, effects: transcriptFinder(undefined) });
  assert(
    unpriced.verdict === 'unpriced',
    'expected a target no runtime prices to say so rather than claim it reconciled'
  );
}
