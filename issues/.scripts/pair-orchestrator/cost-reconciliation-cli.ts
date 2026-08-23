#!/usr/bin/env bun

// The cost-reconcile verb's own boundary: it is the only driver verb that reads a target's ledger
// beside its pair record, so its wiring lives here rather than widening the CLI module's imports.

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { parseArtifactTargetKey, readTargetLedgerArtifacts } from '../lifecycle';
import { parseTaskRecoveryTarget } from '../task-recovery';
import { reconcileTargetCost } from './cost-reconciliation';
import { findTranscriptSource } from './node-runtime';
import { parsePairFile } from './pair-file-codec';
import { pairRecordSessionId } from './postcondition-policy';
import type { TranscriptSource } from './transcript-policy';

// Attribution completeness as a verb rather than an audit: the ledger's own dollars per pane against
// the pane's own transcript total, with the tolerance stated in the output. A pass nobody ledgered
// shows up here as an unreconciled gap.
export const COST_RECONCILE_USAGE = 'Usage: pair-orchestrator.ts cost-reconcile <issue <slug>|series <series> <leaf>>';

export async function runCostReconcileCli(argv: readonly string[], execRoot: string): Promise<number> {
  const { targetKey, rest } = parseTaskRecoveryTarget(argv);
  if (rest.length !== 0) throw new Error(COST_RECONCILE_USAGE);
  const locator = parseArtifactTargetKey(targetKey);
  if (locator === undefined) throw new Error(COST_RECONCILE_USAGE);
  const artifacts = readTargetLedgerArtifacts({ execRoot, locator });
  const pairFile = parsePairFile(
    fs.readFileSync(path.join(execRoot, artifacts.artifactRoot, 'pair.yaml'), 'utf8'),
    `${artifacts.artifactRoot}/pair.yaml`
  );
  const panes = (['a', 'b'] as const).flatMap((slot) => {
    const record = pairFile[slot];
    const sessionId = record === undefined ? undefined : pairRecordSessionId(record);
    return record === undefined || sessionId === undefined ? [] : [{ slot, runtime: record.runtime, sessionId }];
  });
  const report = await reconcileTargetCost({
    targetKey: artifacts.targetKey,
    entries: artifacts.entries,
    panes,
    effects: {
      findTranscript: (runtime, sessionId): Promise<TranscriptSource | undefined> =>
        Promise.resolve().then(() => findTranscriptSource(os.homedir(), runtime, sessionId))
    }
  });
  console.log(JSON.stringify({ ...report, ledgerRepoPath: artifacts.ledgerRepoPath }));
  return report.verdict === 'unreconciled' ? 1 : 0;
}
