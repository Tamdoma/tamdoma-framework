#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseTokenLedgerDocument } from '../lifecycle';
import { transcriptEvidence } from './adoption-evidence';
import type { HostEffects } from './connector-contract';
import type { RuntimeKind } from './driver-model';
import type { TranscriptUsage } from './prompt-templates';
import { transcriptFixtures } from './self-test-fixtures';
import { assert } from './test-harness';
import type { TokenLedgerAppendRequest } from './token-ledger-write';
import { appendDispatchTokenLedgerRow } from './token-ledger-write';

type LedgerEffects = Pick<HostEffects, 'appendText' | 'createTextExclusive' | 'warn'>;

const RUN_STATUS_FILE_PATH = 'issues/open/sample/run-status.yaml';

function ledgerEffects(warnings: string[]): LedgerEffects {
  return {
    appendText: (filePath, content): Promise<void> => fs.promises.appendFile(filePath, content, 'utf8'),
    async createTextExclusive(filePath: string, content: string): Promise<boolean> {
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      if (fs.existsSync(filePath)) return false;
      await fs.promises.writeFile(filePath, content, 'utf8');
      return true;
    },
    warn: (message: string): void => {
      warnings.push(message);
    }
  };
}

function usageReader(runtime: RuntimeKind, raw: string | undefined): () => Promise<TranscriptUsage | undefined> {
  return (): Promise<TranscriptUsage | undefined> =>
    Promise.resolve().then(() => {
      const evidence = transcriptEvidence(
        runtime,
        raw === undefined ? undefined : { sourcePath: `${runtime}.jsonl`, raw },
        `${runtime}-session`,
        true
      );
      return evidence.kind === 'usage' ? evidence.usage : undefined;
    });
}

export async function runTokenLedgerWriteSelfTests(root: string): Promise<void> {
  const transcripts = transcriptFixtures();
  const warnings: string[] = [];
  const request: TokenLedgerAppendRequest = {
    execRoot: root,
    runStatusFilePath: RUN_STATUS_FILE_PATH,
    step: 'planning-position-a',
    slot: 'a',
    runtime: 'claude',
    readUsage: usageReader('claude', transcripts.claude),
    dispatchedAt: '2026-08-07T10:00:00.000Z',
    verifiedAt: '2026-08-07T10:04:00.000Z',
    effects: ledgerEffects(warnings)
  };
  await appendDispatchTokenLedgerRow(request);
  await appendDispatchTokenLedgerRow({ ...request, step: 'planning-position-b', slot: 'b' });
  const ledgerPath = path.join(root, 'issues', 'open', 'sample', 'token-ledger.yaml');
  const document = parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml');
  assert(document.rows.length === 2, 'expected each verified dispatch to append exactly one row');
  assert(
    document.rows[0].step === 'planning-position-a' &&
      document.rows[0].contextTokens === 205_000 &&
      document.rows[0].inputTokens === 12_000 &&
      document.rows[0].cacheReadTokens === 175_000 &&
      document.rows[0].cacheCreationTokens === 18_000 &&
      document.rows[0].model === 'claude-opus-4-1',
    'expected the row to carry the parsed component split'
  );
  assert(
    document.rows[0].dispatchedAt === request.dispatchedAt && document.rows[0].verifiedAt === request.verifiedAt,
    'expected the dispatch-to-verify wall clock on the row'
  );
  assert(document.rows[0].outputTokens === undefined, 'expected an unreported component to stay absent, not zero');
  assert(warnings.length === 0, 'expected a successful append to warn about nothing');

  // pi reports a single aggregate count, so the split stays absent while the context total lands.
  await appendDispatchTokenLedgerRow({ ...request, runtime: 'pi', readUsage: usageReader('pi', transcripts.pi) });
  const withPi = parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml');
  assert(
    withPi.rows[2].contextTokens === 199_000 && withPi.rows[2].inputTokens === undefined,
    'expected a component-less adapter to record only the context total'
  );

  // A pane whose transcript has not been flushed yet records nothing and warns about nothing.
  await appendDispatchTokenLedgerRow({ ...request, readUsage: usageReader('pi', undefined) });
  assert(
    parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml').rows.length === 3,
    'expected a bootstrap-pending pane to append no row'
  );

  const failures: string[] = [];
  await appendDispatchTokenLedgerRow({
    ...request,
    effects: {
      ...ledgerEffects(failures),
      createTextExclusive: (): Promise<boolean> => Promise.reject(new Error('simulated ledger write failure'))
    }
  });
  assert(
    failures.length === 1 &&
      failures[0].includes('pair-orchestrator-token-ledger-write-failed') &&
      failures[0].includes('simulated ledger write failure'),
    `expected a structured non-fatal warning, got ${JSON.stringify(failures)}`
  );
}
