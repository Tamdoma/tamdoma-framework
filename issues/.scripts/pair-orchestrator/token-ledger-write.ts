#!/usr/bin/env bun

import * as path from 'path';
import type { TokenLedgerRow } from '../lifecycle';
import { TOKEN_LEDGER_FILE_NAME, TOKEN_LEDGER_HEADER, renderTokenLedgerRow } from '../lifecycle';
import type { HostEffects } from './connector-contract';
import type { Slot } from './driver-model';
import type { TranscriptUsage } from './prompt-templates';

export interface TokenLedgerAppendRequest {
  execRoot: string;
  runStatusFilePath: string;
  step: string;
  slot: Slot;
  runtime: string;
  readUsage: () => Promise<TranscriptUsage | undefined>;
  dispatchedAt: string;
  verifiedAt: string;
  effects: Pick<HostEffects, 'appendText' | 'createTextExclusive' | 'warn'>;
}

export function tokenLedgerRowForDispatch(
  request: Pick<TokenLedgerAppendRequest, 'step' | 'slot' | 'runtime' | 'dispatchedAt' | 'verifiedAt'>,
  usage: TranscriptUsage
): TokenLedgerRow {
  return {
    step: request.step,
    slot: request.slot,
    runtime: request.runtime,
    model: usage.model,
    contextTokens: usage.tokens,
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

// The ledger is pure instrumentation: a failed read or write must never turn a verified dispatch
// into a failure, so every fault below degrades to a structured warning.
export async function appendDispatchTokenLedgerRow(request: TokenLedgerAppendRequest): Promise<void> {
  const filePath = path.join(request.execRoot, path.dirname(request.runStatusFilePath), TOKEN_LEDGER_FILE_NAME);
  try {
    const usage = await request.readUsage();
    if (usage === undefined) return;
    await request.effects.createTextExclusive(filePath, TOKEN_LEDGER_HEADER);
    await request.effects.appendText(filePath, renderTokenLedgerRow(tokenLedgerRowForDispatch(request, usage)));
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
}
