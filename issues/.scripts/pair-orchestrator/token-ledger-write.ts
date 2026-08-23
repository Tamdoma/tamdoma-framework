#!/usr/bin/env bun

import * as path from 'path';
import type {
  ModelRiskResponseKind,
  ModelRoleFailureCause,
  TokenLedgerDispatchOutcome,
  TokenLedgerRow
} from '../lifecycle';
import {
  TOKEN_LEDGER_FILE_NAME,
  TOKEN_LEDGER_PROTOCOLS,
  isTokenLedgerBudgetReason,
  isTokenLedgerPacketChildRow,
  readTokenLedgerDocument,
  renderTokenLedgerRow,
  tokenLedgerDispatchRows,
  tokenLedgerHeader,
  tokenLedgerProtocolFor
} from '../lifecycle';
import type { HostEffects } from './connector-contract';
import type { Slot } from './driver-model';
import type { TranscriptUsage } from './prompt-templates';

const tokenLedgerWrites = new Map<string, Promise<void>>();

export interface TokenLedgerAppendRequest {
  execRoot: string;
  runStatusFilePath: string;
  step: string;
  slot: Slot;
  runtime: string;
  // Which risk response the driver fired for this dispatch. `none` is left off the row: absence
  // already records that no risk fired, and writing it would lift every ordinary ledger to v3.
  riskResponse?: ModelRiskResponseKind;
  // Why the pass settled without verifying. Absent on a verified pass: absence is what every row
  // written before the marker existed already means, so a verified row must not spell it out.
  outcome?: TokenLedgerDispatchOutcome;
  // The pane's cumulative session dollars read before this action's prompt. The row records the
  // difference against the settled reading; absent on either side means the runtime priced nothing
  // and the row carries no dollar figure rather than a fabricated zero.
  costBaselineUsd?: number;
  readUsage: () => Promise<TranscriptUsage | undefined>;
  dispatchedAt: string;
  verifiedAt: string;
  effects: Pick<
    HostEffects,
    'appendText' | 'createTextExclusive' | 'fileExists' | 'readText' | 'warn' | 'writeTextAtomic'
  >;
}

// Never negative: a rotated session restarts the cumulative total below the baseline, and recording
// that difference would price the pass as a refund.
function dispatchCostUsd(baseline: number | undefined, settled: number | undefined): number | undefined {
  if (baseline === undefined || settled === undefined || settled < baseline) return undefined;
  return settled - baseline;
}

export function tokenLedgerRowForDispatch(
  request: Pick<
    TokenLedgerAppendRequest,
    'step' | 'slot' | 'runtime' | 'riskResponse' | 'outcome' | 'costBaselineUsd' | 'dispatchedAt' | 'verifiedAt'
  >,
  usage: TranscriptUsage
): TokenLedgerRow {
  return {
    step: request.step,
    slot: request.slot,
    runtime: request.runtime,
    model: usage.model,
    contextTokens: usage.tokens,
    ...(request.riskResponse === undefined || request.riskResponse === 'none'
      ? {}
      : { riskResponse: request.riskResponse }),
    ...(request.outcome === undefined ? {} : { outcome: request.outcome }),
    ...((): { costUsd?: number } => {
      const costUsd = dispatchCostUsd(request.costBaselineUsd, usage.cumulativeCostUsd);
      return costUsd === undefined ? {} : { costUsd };
    })(),
    ...(usage.breakdown === undefined
      ? {}
      : {
          inputTokens: usage.breakdown.inputTokens,
          cacheReadTokens: usage.breakdown.cacheReadTokens,
          cacheCreationTokens: usage.breakdown.cacheCreationTokens,
          ...(usage.breakdown.outputTokens === undefined ? {} : { outputTokens: usage.breakdown.outputTokens })
        }),
    dispatchedAt: request.dispatchedAt,
    verifiedAt: request.verifiedAt
  };
}

export interface TokenLedgerHistory {
  priorFailureCause?: ModelRoleFailureCause;
  priorEffortEscalated?: boolean;
}

// The append stays blind — two slots append to one file concurrently and a read-modify-write of the
// whole document would race them. A row that lifts the protocol is the one case an append cannot
// express, because the version lives in the header: that single line is rewritten first, leaving
// every existing row's bytes untouched.
async function liftTokenLedgerHeader(
  filePath: string,
  row: TokenLedgerRow,
  effects: Pick<HostEffects, 'readText' | 'writeTextAtomic'>
): Promise<void> {
  const needed = tokenLedgerProtocolFor([row]);
  const existing = await effects.readText(filePath);
  const carried = TOKEN_LEDGER_PROTOCOLS.find((candidate) => existing.startsWith(tokenLedgerHeader(candidate)));
  if (carried === undefined) throw new Error(`Expected ${filePath} to start with a token-ledger header`);
  // Only ever upward: a file that already records a stronger protocol keeps it, so appending an
  // ordinary row after a v3 one cannot demote the header and orphan the rows above it.
  if (TOKEN_LEDGER_PROTOCOLS.indexOf(carried) >= TOKEN_LEDGER_PROTOCOLS.indexOf(needed)) return;
  await effects.writeTextAtomic(
    filePath,
    `${tokenLedgerHeader(needed)}${existing.slice(tokenLedgerHeader(carried).length)}`
  );
}

export function tokenLedgerPathForRunStatus(execRoot: string, runStatusFilePath: string): string {
  return path.join(execRoot, path.dirname(runStatusFilePath), TOKEN_LEDGER_FILE_NAME);
}

// What the target's ledger already says about the pass that failed. The driver's own dispatch rows
// carry the response it fired, and the packet lane's child rows carry the supervisor's failure
// classification, so the ladder's next rung is read out of the file rather than remembered in
// process — a restarted driver resumes the same ladder.
export async function readTokenLedgerHistory(request: {
  execRoot: string;
  runStatusFilePath: string;
  effects: Pick<HostEffects, 'fileExists' | 'readText' | 'warn'>;
}): Promise<TokenLedgerHistory> {
  const filePath = tokenLedgerPathForRunStatus(request.execRoot, request.runStatusFilePath);
  try {
    if (!(await request.effects.fileExists(filePath))) return {};
    const read = readTokenLedgerDocument(await request.effects.readText(filePath), filePath);
    if (read.verdict === 'unsupported-future') return {};
    const entries = read.document.rows;
    const dispatches = tokenLedgerDispatchRows(entries);
    // Packet children only: the ladder this history feeds is the packet lane's, and a judgment
    // child's failure classification says nothing about the next packet dispatch.
    const children = entries.filter(isTokenLedgerPacketChildRow);
    const lastChild = children[children.length - 1];
    const lastDispatch = dispatches[dispatches.length - 1];
    return {
      ...(lastChild === undefined
        ? {}
        : { priorFailureCause: isTokenLedgerBudgetReason(lastChild.reason) ? 'budget-exhaustion' : 'wrong-output' }),
      priorEffortEscalated: lastDispatch?.riskResponse === 'escalate-effort'
    };
  } catch (error) {
    request.effects.warn(
      JSON.stringify({
        event: 'pair-orchestrator-token-ledger-read-failed',
        filePath,
        message: error instanceof Error ? error.message : String(error)
      })
    );
    return {};
  }
}

// The ledger is pure instrumentation: a failed read or write must never turn a verified dispatch
// into a failure, so every fault below degrades to a structured warning.
export async function appendDispatchTokenLedgerRow(request: TokenLedgerAppendRequest): Promise<void> {
  const filePath = tokenLedgerPathForRunStatus(request.execRoot, request.runStatusFilePath);
  const predecessor = tokenLedgerWrites.get(filePath) ?? Promise.resolve();
  const write = predecessor.then(async () => {
    try {
      const usage = await request.readUsage();
      if (usage === undefined) return;
      const row = tokenLedgerRowForDispatch(request, usage);
      await request.effects.createTextExclusive(filePath, tokenLedgerHeader(tokenLedgerProtocolFor([row])));
      await liftTokenLedgerHeader(filePath, row, request.effects);
      await request.effects.appendText(filePath, renderTokenLedgerRow(row));
    } catch (error) {
      request.effects.warn(
        JSON.stringify({
          event: 'pair-orchestrator-token-ledger-write-failed',
          filePath,
          step: request.step,
          slot: request.slot,
          runtime: request.runtime,
          message: error instanceof Error ? error.message : String(error)
        })
      );
    }
  });
  const settled = write.then(
    () => undefined,
    () => undefined
  );
  tokenLedgerWrites.set(filePath, settled);
  await write;
  if (tokenLedgerWrites.get(filePath) === settled) tokenLedgerWrites.delete(filePath);
}
