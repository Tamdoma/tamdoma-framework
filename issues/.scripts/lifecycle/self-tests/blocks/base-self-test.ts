#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { RUN_STATUS_PROTOCOL_V2, RUN_STATUS_PROTOCOL_V7 } from '../../lifecycle-model';
import { assert, createIssueState, writeIssuePhase } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { readRunStatus } from '../../run-status-store';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../../run-status-transitions';
import {
  invalidatedRecordsForResolvedBlock,
  openRunStatusBlock,
  writeRunStatusMergeVerdict
} from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import {
  advanceIssueToReady,
  assertVersionedStatus,
  frozenScalarV2ReaderVerdict
} from '../../run-status-self-test-support';
export function runBaseBlockSelfTests(createFixture: FixtureRepoFactory): void {
  assertResolvedBlockExecutionInvalidation();

  const fixture = createFixture();

  createIssueState(fixture.root, 'block-open', fixture.created);

  advanceIssueToReady(fixture.root, 'block-open');

  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'block-open' },
    nextStep: 'implementation.execute'
  });

  const beforeOpen = asPresentRunStatusRead(readRunStatus(fixture.root, 'block-open'));

  assert(
    beforeOpen.status.protocol === RUN_STATUS_PROTOCOL_V2,
    'expected a main-vintage scalar v2 status before the first block'
  );

  const opened = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-open' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'Need implementation clarification',
        evidence: 'The implementation plan is inconsistent.',
        route: { kind: 'consult-round', route_target: 'implementation' }
      })
    })
  );

  const openedBlocked = runStatusBlockedLedger(opened.status);

  if (openedBlocked === undefined) throw new Error('expected blocked ledger after open-block');

  assertVersionedStatus(opened.status, 'block.resolve', {}, undefined, openedBlocked);

  const openedRaw = fs.readFileSync(path.join(fixture.root, opened.runStatusFilePath), 'utf8');

  assert(
    frozenScalarV2ReaderVerdict(openedRaw, opened.runStatusFilePath) === 'unsupported-future',
    'expected a frozen scalar-v2 reader to reject v3 before ledger interpretation'
  );

  assert(
    openedBlocked.events.length === 1 && openedBlocked.events[0].event === 'opened',
    'expected open-block to append one opening event'
  );

  assert(
    openedBlocked.events[0].source_step === 'implementation.execute' && openedBlocked.events[0].slot === 'b',
    'expected open-block ownership provenance'
  );

  resolveAndPreserveBaseBlock(fixture, openedBlocked.events[0].block_id);
}

function assertResolvedBlockExecutionInvalidation(): void {
  const invalidated = invalidatedRecordsForResolvedBlock(
    {
      protocol: RUN_STATUS_PROTOCOL_V2,
      next_step: 'implementation.execute',
      records: { 'implementation.execute': 'complete' }
    },
    'resume-source',
    'implementation.execute',
    'implementation.execute'
  );
  assert(
    invalidated.records['implementation.execute'] === undefined,
    'expected resume-source to invalidate a complete implementation.execute record'
  );

  const preservedReviewRecord = invalidatedRecordsForResolvedBlock(
    {
      protocol: RUN_STATUS_PROTOCOL_V7,
      next_step: 'check.review',
      records: { 'implementation.execute': 'complete' }
    },
    'resume-source',
    'check.review',
    'check.review'
  );
  assert(
    preservedReviewRecord.records['implementation.execute'] === 'complete',
    'expected resume-source to preserve execution records for check.review'
  );

  const preservedOtherExecutionRecord = invalidatedRecordsForResolvedBlock(
    {
      protocol: RUN_STATUS_PROTOCOL_V7,
      next_step: 'implementation.execute',
      records: { 'implementation.execute': 'complete', 'repair.execute': 'complete' }
    },
    'resume-source',
    'implementation.execute',
    'implementation.execute'
  );
  assert(
    preservedOtherExecutionRecord.records['repair.execute'] === 'complete',
    'expected resume-source to preserve the other execution record'
  );
}

function resolveAndPreserveBaseBlock(fixture: FixtureRepo, blockId: string): void {
  const resolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-open' },
      params: JSON.stringify({
        block_id: blockId,
        slot: 'b',
        resolution_action: 'resume-source',
        resume_step: 'implementation.execute'
      })
    })
  );

  const resolvedBlocked = runStatusBlockedLedger(resolved.status);

  if (resolvedBlocked === undefined) throw new Error('expected blocked ledger after resolve-block');

  assertVersionedStatus(resolved.status, 'implementation.execute', {}, undefined, resolvedBlocked);

  assert(
    resolvedBlocked.events.length === 2 && resolvedBlocked.events[1].event === 'resolved',
    'expected resolve-block to append one resolution event'
  );

  const preservedAfterRecord = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-open' },
      recordKey: 'implementation.execute',
      recordValue: 'complete',
      nextStep: 'check.review'
    })
  );

  assertVersionedStatus(
    preservedAfterRecord.status,
    'check.review',
    { 'implementation.execute': 'complete' },
    undefined,
    resolvedBlocked
  );

  writeIssuePhase(fixture.root, 'block-open', 'C-ready');

  const preservedAfterVerdict = asPresentRunStatusRead(
    writeRunStatusMergeVerdict({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-open' },
      slot: 'a',
      verdict: 'not-yet-merge-ready'
    })
  );

  assertVersionedStatus(
    preservedAfterVerdict.status,
    'check.review',
    { 'implementation.execute': 'complete' },
    { a: 'not-yet-merge-ready' },
    resolvedBlocked
  );
}
