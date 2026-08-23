#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { parseTokenLedgerDocument, tokenLedgerDispatchRows } from '../lifecycle';
import { transcriptEvidence } from './adoption-evidence';
import type { HostEffects } from './connector-contract';
import type { RuntimeKind } from './driver-model';
import type { TranscriptUsage } from './prompt-templates';
import { transcriptFixtures } from './self-test-fixtures';
import { assert } from './test-harness';
import type { TokenLedgerAppendRequest } from './token-ledger-write';
import { appendDispatchTokenLedgerRow } from './token-ledger-write';

type LedgerEffects = Pick<
  HostEffects,
  'appendText' | 'createTextExclusive' | 'fileExists' | 'readText' | 'warn' | 'writeTextAtomic'
>;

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
    fileExists: (filePath: string): Promise<boolean> => Promise.resolve(fs.existsSync(filePath)),
    readText: (filePath: string): Promise<string> => fs.promises.readFile(filePath, 'utf8'),
    writeTextAtomic: (filePath: string, content: string): Promise<void> =>
      fs.promises.writeFile(filePath, content, 'utf8'),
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
  const document = tokenLedgerDispatchRows(
    parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml').rows
  );
  assert(document.length === 2, 'expected each verified dispatch to append exactly one row');
  assert(
    document[0].step === 'planning-position-a' &&
      document[0].contextTokens === 205_000 &&
      document[0].inputTokens === 12_000 &&
      document[0].cacheReadTokens === 175_000 &&
      document[0].cacheCreationTokens === 18_000 &&
      document[0].model === 'claude-opus-4-1',
    'expected the row to carry the parsed component split'
  );
  assert(
    document[0].dispatchedAt === request.dispatchedAt && document[0].verifiedAt === request.verifiedAt,
    'expected the dispatch-to-verify wall clock on the row'
  );
  assert(document[0].outputTokens === undefined, 'expected an unreported component to stay absent, not zero');
  assert(warnings.length === 0, 'expected a successful append to warn about nothing');

  // pi reports a single aggregate count, so the split stays absent while the context total lands.
  await appendDispatchTokenLedgerRow({ ...request, runtime: 'pi', readUsage: usageReader('pi', transcripts.pi) });
  const withPi = tokenLedgerDispatchRows(
    parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml').rows
  );
  assert(
    withPi[2].contextTokens === 199_000 && withPi[2].inputTokens === undefined,
    'expected a component-less adapter to record only the context total'
  );

  // A pane whose transcript has not been flushed yet records nothing and warns about nothing.
  await appendDispatchTokenLedgerRow({ ...request, readUsage: usageReader('pi', undefined) });
  assert(
    parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml').rows.length === 3,
    'expected a bootstrap-pending pane to append no row'
  );

  await runRiskResponseLedgerSelfTests(request, ledgerPath, warnings);
  await runConcurrentDispatchWriteSelfTest(request, ledgerPath);
  await runSettledOutcomeLedgerSelfTests(request, ledgerPath, warnings);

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

async function runConcurrentDispatchWriteSelfTest(
  request: TokenLedgerAppendRequest,
  ledgerPath: string
): Promise<void> {
  const before = tokenLedgerDispatchRows(
    parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml').rows
  ).length;
  await Promise.all([
    appendDispatchTokenLedgerRow({ ...request, step: 'check-review-a', riskResponse: 'promote' }),
    appendDispatchTokenLedgerRow({ ...request, step: 'check-review-b', slot: 'b', costBaselineUsd: 0 })
  ]);
  const rows = tokenLedgerDispatchRows(
    parseTokenLedgerDocument(fs.readFileSync(ledgerPath, 'utf8'), 'token-ledger.yaml').rows
  );
  assert(
    rows.length === before + 2 &&
      rows
        .slice(-2)
        .map((row) => row.step)
        .sort()
        .join('|') === 'check-review-a|check-review-b',
    'expected parallel slot dispatches to retain both rows while sharing one ledger header'
  );
}

const V1_HEADER = 'protocol: token-ledger/v1\n';
const V3_HEADER = 'protocol: token-ledger/v3\n';
const V4_HEADER = 'protocol: token-ledger/v4\n';

// The blocked-pass price tag: a pass that settles without verifying appends a row marked with its
// stop reason, lifting the header to v4 while every earlier row keeps meaning verified by absence.
async function runSettledOutcomeLedgerSelfTests(
  request: TokenLedgerAppendRequest,
  ledgerPath: string,
  warnings: string[]
): Promise<void> {
  const before = fs.readFileSync(ledgerPath, 'utf8');
  await appendDispatchTokenLedgerRow({ ...request, step: 'implementation-execute', outcome: 'blocked' });
  const lifted = fs.readFileSync(ledgerPath, 'utf8');
  assert(lifted.startsWith(V4_HEADER), 'expected a blocked row to lift the file to v4');
  const rows = tokenLedgerDispatchRows(parseTokenLedgerDocument(lifted, 'token-ledger.yaml').rows);
  assert(
    rows[rows.length - 1].outcome === 'blocked' && rows.slice(0, -1).every((row) => row.outcome === undefined),
    `expected the stop reason on its own row only, got ${JSON.stringify(rows.map((row) => row.outcome))}`
  );
  assert(
    lifted.slice(V4_HEADER.length).startsWith(before.slice(V3_HEADER.length)),
    'expected the v4 lift to leave every earlier row byte-identical'
  );
  assert(warnings.length === 0, 'expected the blocked append to warn about nothing');
}

// The response telemetry: a row records which risk response fired, absence records that none did, and
// the ledger lifts its own header to the protocol that expresses the row without disturbing the rows
// already written under the older one.
async function runRiskResponseLedgerSelfTests(
  request: TokenLedgerAppendRequest,
  ledgerPath: string,
  warnings: string[]
): Promise<void> {
  const before = fs.readFileSync(ledgerPath, 'utf8');
  assert(before.startsWith(V1_HEADER), 'expected rows carrying no response to leave the file at v1');
  await appendDispatchTokenLedgerRow({ ...request, step: 'repair-execute', riskResponse: 'none' });
  assert(
    fs.readFileSync(ledgerPath, 'utf8').startsWith(V1_HEADER),
    'expected a none response to record nothing and leave the protocol alone'
  );
  await appendDispatchTokenLedgerRow({ ...request, step: 'repair-execute', riskResponse: 'escalate-effort' });
  const lifted = fs.readFileSync(ledgerPath, 'utf8');
  assert(lifted.startsWith(V3_HEADER), 'expected a response row to lift the file to v3');
  const rows = tokenLedgerDispatchRows(parseTokenLedgerDocument(lifted, 'token-ledger.yaml').rows);
  assert(
    rows.length === 5 && rows[3].riskResponse === undefined && rows[4].riskResponse === 'escalate-effort',
    `expected the fired response on its own row only, got ${JSON.stringify(rows.map((row) => row.riskResponse))}`
  );
  assert(
    lifted.slice(V3_HEADER.length).startsWith(before.slice(V1_HEADER.length)),
    'expected the header lift to leave every earlier row byte-identical'
  );
  assert(warnings.length === 0, 'expected the lifting append to warn about nothing');
}
