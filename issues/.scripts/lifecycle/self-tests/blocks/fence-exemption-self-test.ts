#!/usr/bin/env bun

// The accepted prior-packet fence exemption cure (P6 D4b): a fence-class plan-amendment block —
// a required gate demanding repair of paths an execution packet's fence forbids — resolves with
// `prior-packet-fence-exempted` and resumes at its source step with no re-synthesis. The word is
// v9-only vocabulary: recording it lifts the status to v9, a reader frozen at v8 answers
// unsupported-future, and the word inside a v8 file is refused.

import * as fs from 'fs';
import * as path from 'path';
import { RUN_STATUS_PROTOCOL_V8, RUN_STATUS_PROTOCOL_V9 } from '../../lifecycle-model';
import type { OpenedRunStatusBlockEvent } from '../../lifecycle-model';
import { assert, createIssueState, writeIssuePhase } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { invalidatedRecordsForResolvedBlock, openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import { judgeRunStatus } from '../../run-status-store';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../../run-status-transitions';
import { pendingResolvedBlockRecovery } from '../../run-status-verdict';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { frozenV8ReaderVerdict } from '../run-status-fixtures';

export function runFenceExemptionBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  const openedEvent = openFenceClassBlock(fixture);
  runFenceExemptionResolutionSelfTest(fixture, openedEvent);
  runFenceExemptionInvalidationSelfTest();
  runFenceExemptionReaderMatrixSelfTest(fixture);
}

function openFenceClassBlock(fixture: FixtureRepo): OpenedRunStatusBlockEvent {
  createIssueState(fixture.root, 'fence-exemption', fixture.created);
  // The synthesis record is written at I-synth, where it is an ordinary successor; at I-ready the
  // step is recovery-only, exactly as in the real flow.
  writeIssuePhase(fixture.root, 'fence-exemption', 'P-synth');
  writeIssuePhase(fixture.root, 'fence-exemption', 'I-draft');
  writeIssuePhase(fixture.root, 'fence-exemption', 'I-synth');
  writeRunStatusRecord({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'fence-exemption' },
    recordKey: 'implementation.synthesize',
    recordValue: 'complete',
    nextStep: 'implementation.approve'
  });
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'fence-exemption' },
    nextStep: 'implementation.execute'
  });
  writeIssuePhase(fixture.root, 'fence-exemption', 'I-ready');
  const opened = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'fence-exemption' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'A required gate demands repairing prior-packet paths the packet fence forbids.',
        evidence: 'The maintainer gate is red on paths packet P1 edited; packet P3 authorizes no repair to them.',
        route: { kind: 'plan-amendment', route_target: 'implementation' }
      })
    })
  );
  const openedEvent = runStatusBlockedLedger(opened.status)?.events.at(-1);
  if (openedEvent === undefined || openedEvent.event !== 'opened') throw new Error('expected a fence-class opening');
  return openedEvent;
}

function runFenceExemptionResolutionSelfTest(fixture: FixtureRepo, openedEvent: OpenedRunStatusBlockEvent): void {
  // The exemption resumes where it opened: any recovery step is refused by the successor matrix.
  assertThrowsContaining(
    () =>
      resolveRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'fence-exemption' },
        params: JSON.stringify({
          block_id: openedEvent.block_id,
          slot: 'b',
          resolution_action: 'prior-packet-fence-exempted',
          resume_step: 'implementation.synthesize'
        })
      }),
    ['resume_step to match the recovery successor matrix']
  );

  const resolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'fence-exemption' },
      params: JSON.stringify({
        block_id: openedEvent.block_id,
        slot: 'b',
        resolution_action: 'prior-packet-fence-exempted',
        resume_step: 'implementation.execute'
      })
    })
  );
  assert(
    resolved.status.next_step === 'implementation.execute',
    'expected the fence exemption to resume at the opening source step'
  );
  assert(
    resolved.status.records['implementation.synthesize'] === 'complete',
    'expected the fence exemption to keep the consumed implementation.synthesize record'
  );
  assert(
    resolved.status.protocol === RUN_STATUS_PROTOCOL_V9,
    'expected the fence-exemption resolution action to lift the status to v9'
  );
  assert(
    pendingResolvedBlockRecovery(resolved.status) === undefined,
    'expected the fence exemption to open no recovery fence'
  );
}

function runFenceExemptionInvalidationSelfTest(): void {
  // The resumed source clears its own execution record, exactly as resume-source does.
  const invalidated = invalidatedRecordsForResolvedBlock(
    {
      protocol: RUN_STATUS_PROTOCOL_V9,
      next_step: 'implementation.execute',
      records: { 'implementation.execute': 'complete', 'implementation.synthesize': 'complete' }
    },
    'prior-packet-fence-exempted',
    'implementation.execute',
    'implementation.execute'
  );
  assert(
    invalidated.records['implementation.execute'] === undefined &&
      invalidated.records['implementation.synthesize'] === 'complete',
    'expected the fence exemption to clear the resumed execution record and keep the synthesize record'
  );
}

function runFenceExemptionReaderMatrixSelfTest(fixture: FixtureRepo): void {
  const raw = fs.readFileSync(path.join(fixture.root, 'issues/open/fence-exemption/run-status.yaml'), 'utf8');
  const judgeContext = { phase: 'I-ready', stateFilePath: 'issues/open/fence-exemption/state.yaml' } as const;
  assert(
    judgeRunStatus(raw, 'issues/open/fence-exemption/run-status.yaml', judgeContext).verdict === 'current',
    'expected a v9 fence-exemption record to read as current'
  );
  assert(
    frozenV8ReaderVerdict(raw, 'issues/open/fence-exemption/run-status.yaml') === 'unsupported-future',
    'expected a reader frozen at v8 to answer unsupported-future rather than malformed'
  );
  assert(
    judgeRunStatus(
      raw.replace(RUN_STATUS_PROTOCOL_V9, RUN_STATUS_PROTOCOL_V8),
      'issues/open/fence-exemption/run-status.yaml',
      judgeContext
    ).verdict === 'malformed',
    'expected the fence-exemption vocabulary to be refused inside a v8 file'
  );
}
