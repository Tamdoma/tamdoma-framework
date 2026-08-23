#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { OpenedRunStatusBlockEvent } from '../../lifecycle-model';
import { RUN_STATUS_PROTOCOL_V7, RUN_STATUS_PROTOCOL_V8 } from '../../lifecycle-model';
import { pendingResolvedBlockRecovery } from '../../run-status-verdict';
import { assert, createIssueState } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusRecord } from '../../run-status-transitions';
import { invalidatedRecordsForResolvedBlock, openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import { readRunStatus } from '../../run-status-store';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { advanceIssueToReady, assertVersionedStatus } from '../../run-status-self-test-support';
export function runAmendmentBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  runQueuedBlockOrderSelfTest(fixture);
  runFailedQueueResolutionSelfTest(fixture);
  runActualAmendmentSelfTest(fixture);
  runLegacyAmendmentReplaySelfTest(fixture);
  runQueuedAmendmentResolutionSelfTest(fixture);
  runQueuedAmendmentRecoverySelfTest(fixture);
  runRepeatedAmendmentSelfTest(fixture);
  runMechanicalAmendmentSelfTest(fixture);
}

// The mechanical amendment: the plan edit needs no re-synthesis, so the resolution keeps the
// consumed `implementation.synthesize` record. The kept record is what reads the recovery as
// already consumed (no pending fence), the status still legally names the synthesis for the driver
// to derive through, and the mechanical word is what lifts the ledger to v8.
function runMechanicalAmendmentSelfTest(fixture: FixtureRepo): void {
  writeRunStatusRecord({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'block-queued-amendment' },
    recordKey: 'implementation.synthesize',
    recordValue: 'complete',
    nextStep: 'implementation.execute'
  });
  const mechanicalOpen = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'Mechanical plan defect',
        evidence: 'The plan names a renamed file path.',
        route: { kind: 'plan-amendment', route_target: 'implementation' }
      })
    })
  );
  const mechanicalOpened = runStatusBlockedLedger(mechanicalOpen.status)?.events.at(-1);
  if (mechanicalOpened === undefined || mechanicalOpened.event !== 'opened')
    throw new Error('expected mechanical opening');
  const mechanicalResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      params: JSON.stringify({
        block_id: mechanicalOpened.block_id,
        slot: 'b',
        resolution_action: 'implementation-plan-amended-mechanical',
        resume_step: 'implementation.synthesize'
      })
    })
  );
  assert(
    mechanicalResolved.status.next_step === 'implementation.synthesize',
    'expected a mechanical amendment to resolve to the implementation synthesis'
  );
  assert(
    mechanicalResolved.status.records['implementation.synthesize'] === 'complete',
    'expected a mechanical amendment to keep the consumed implementation.synthesize record'
  );
  assert(
    mechanicalResolved.status.records['implementation.execute'] === undefined,
    'expected a mechanical amendment to clear the opening source-step record'
  );
  assert(
    mechanicalResolved.status.protocol === RUN_STATUS_PROTOCOL_V8,
    'expected the mechanical resolution action to lift the status to v8'
  );
  assert(
    pendingResolvedBlockRecovery(mechanicalResolved.status) === undefined,
    'expected the kept synthesize record to read the mechanical recovery as consumed'
  );
  const mechanicalDischarged = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      recordKey: 'implementation.synthesize',
      recordValue: 'complete',
      nextStep: 'implementation.execute'
    })
  );
  assert(
    mechanicalDischarged.status.next_step === 'implementation.execute',
    'expected the derived mechanical completion to return the target to the opening source step'
  );
}

function runQueuedBlockOrderSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'block-queue', fixture.created);

  advanceIssueToReady(fixture.root, 'block-queue');

  openRunStatusBlock({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'block-queue' },
    params: JSON.stringify({
      source_step: 'implementation.execute',
      slot: 'b',
      blocking_clause: 'First queued block',
      evidence: 'First evidence.',
      route: { kind: 'consult-round', route_target: 'implementation' }
    })
  });

  const secondQueued = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queue' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'Second queued block',
        evidence: 'Second evidence.',
        route: { kind: 'operator-decision', necessity: 'The remaining choice changes operator scope.' }
      })
    })
  );

  const queuedOpenedEvents = runStatusBlockedLedger(secondQueued.status)?.events.filter(
    (event): event is OpenedRunStatusBlockEvent => event.event === 'opened'
  );

  if (queuedOpenedEvents === undefined) throw new Error('expected queued block openings');

  assert(queuedOpenedEvents.length === 2, 'expected two queued block openings');

  assertThrowsContaining(
    () =>
      resolveRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-queue' },
        params: JSON.stringify({
          block_id: queuedOpenedEvents[1].block_id,
          slot: 'b',
          resolution_action: 'resume-source',
          resume_step: 'implementation.execute'
        })
      }),
    ['resolve-block failed', queuedOpenedEvents[0].block_id]
  );

  const queueResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queue' },
      params: JSON.stringify({
        block_id: queuedOpenedEvents[0].block_id,
        slot: 'b',
        resolution_action: 'resume-source',
        resume_step: 'implementation.execute'
      })
    })
  );

  assertVersionedStatus(
    queueResolved.status,
    'block.resolve',
    {},
    undefined,
    runStatusBlockedLedger(queueResolved.status)
  );
}

function runFailedQueueResolutionSelfTest(fixture: FixtureRepo): void {
  const queueStatusPath = path.join(fixture.root, 'issues/open/block-queue/run-status.yaml');

  const queueBytesBefore = fs.readFileSync(queueStatusPath, 'utf8');

  assertThrowsContaining(
    () =>
      resolveRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-queue' },
        params: JSON.stringify({
          block_id: '99999999-9999-4999-8999-999999999999',
          slot: 'b',
          resolution_action: 'resume-source',
          resume_step: 'implementation.execute'
        })
      }),
    ['resolve-block failed', 'resolve-block.params.block_id']
  );

  assert(
    fs.readFileSync(queueStatusPath, 'utf8') === queueBytesBefore,
    'expected a failed resolve-block to leave the run-status file unchanged'
  );

  assert(
    fs.readdirSync(path.dirname(queueStatusPath)).every((entry) => !entry.includes('.tmp')),
    'expected no temp-file residue after a failed block command'
  );
}

function runActualAmendmentSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'block-actual-amendment', fixture.created);

  advanceIssueToReady(fixture.root, 'block-actual-amendment');

  const actualAmendmentOpen = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-actual-amendment' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'Consult recovery that ends up amending the plan',
        evidence: 'The consult surfaced an implementation-plan defect.',
        route: { kind: 'consult-round', route_target: 'implementation' }
      })
    })
  );

  const actualAmendmentOpened = runStatusBlockedLedger(actualAmendmentOpen.status)?.events[0];

  if (actualAmendmentOpened === undefined || actualAmendmentOpened.event !== 'opened')
    throw new Error('expected consult-round opening');

  assertThrowsContaining(
    () =>
      resolveRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-actual-amendment' },
        params: JSON.stringify({
          block_id: actualAmendmentOpened.block_id,
          slot: 'b',
          resolution_action: 'implementation-plan-amended',
          resume_step: 'implementation.execute'
        })
      }),
    ['resume_step to match the recovery successor matrix']
  );

  // The retired fidelity audit stays parseable in old ledgers but is refused as a new recording.
  assertThrowsContaining(
    () =>
      resolveRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-actual-amendment' },
        params: JSON.stringify({
          block_id: actualAmendmentOpened.block_id,
          slot: 'b',
          resolution_action: 'implementation-plan-amended',
          resume_step: 'fidelity.audit'
        })
      }),
    ['resume_step to match the recovery successor matrix']
  );

  // The retired fidelity audit used to be this action's resume step; both amendments now resume at
  // the implementation synthesis, which is also the record each one invalidates.
  const actualAmendmentResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-actual-amendment' },
      params: JSON.stringify({
        block_id: actualAmendmentOpened.block_id,
        slot: 'b',
        resolution_action: 'implementation-plan-amended',
        resume_step: 'implementation.synthesize'
      })
    })
  );

  assertVersionedStatus(
    actualAmendmentResolved.status,
    'implementation.synthesize',
    {},
    undefined,
    runStatusBlockedLedger(actualAmendmentResolved.status)
  );
}

// A ledger recorded before W3 retired `fidelity.audit` as the amended-implementation-plan resume
// step must keep parsing on replay even though `resolve-block` refuses to record it today.
function runLegacyAmendmentReplaySelfTest(fixture: FixtureRepo): void {
  const statusPath = path.join(fixture.root, 'issues/open/block-actual-amendment/run-status.yaml');
  const recordedBytes = fs.readFileSync(statusPath, 'utf8');
  const legacyBytes = recordedBytes.replace('resume_step: implementation.synthesize', 'resume_step: fidelity.audit');
  assert(legacyBytes !== recordedBytes, 'expected the amendment resolution resume step in the recorded ledger');
  fs.writeFileSync(statusPath, legacyBytes);
  try {
    const replayed = asPresentRunStatusRead(readRunStatus(fixture.root, 'block-actual-amendment'));
    const replayedResolved = runStatusBlockedLedger(replayed.status)?.events.find(
      (event) => event.event === 'resolved'
    );
    assert(
      replayedResolved?.event === 'resolved' && replayedResolved.resume_step === 'fidelity.audit',
      'expected the legacy fidelity.audit resume step to replay as recorded'
    );
  } finally {
    fs.writeFileSync(statusPath, recordedBytes);
  }
}

function runQueuedAmendmentResolutionSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'block-queued-amendment', fixture.created);

  advanceIssueToReady(fixture.root, 'block-queued-amendment');

  openRunStatusBlock({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'block-queued-amendment' },
    params: JSON.stringify({
      source_step: 'implementation.execute',
      slot: 'b',
      blocking_clause: 'Queued planning amendment',
      evidence: 'Planning decisions must change.',
      route: { kind: 'plan-amendment', route_target: 'planning' }
    })
  });

  const queuedSecond = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'Queued consult recovery',
        evidence: 'Second question for consult.',
        route: { kind: 'consult-round', route_target: 'implementation' }
      })
    })
  );

  const queuedAmendmentEvents = runStatusBlockedLedger(queuedSecond.status)?.events.filter(
    (event): event is OpenedRunStatusBlockEvent => event.event === 'opened'
  );

  if (queuedAmendmentEvents === undefined || queuedAmendmentEvents.length !== 2)
    throw new Error('expected two queued amendment openings');

  const queuedAmendmentResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      params: JSON.stringify({
        block_id: queuedAmendmentEvents[0].block_id,
        slot: 'b',
        resolution_action: 'planning-plan-amended',
        resume_step: 'implementation.synthesize'
      })
    })
  );

  assertVersionedStatus(
    queuedAmendmentResolved.status,
    'block.resolve',
    {},
    undefined,
    runStatusBlockedLedger(queuedAmendmentResolved.status)
  );

  const queuedFinalResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      params: JSON.stringify({
        block_id: queuedAmendmentEvents[1].block_id,
        slot: 'b',
        resolution_action: 'resume-source',
        resume_step: 'implementation.execute'
      })
    })
  );

  assert(
    queuedFinalResolved.status.next_step === 'implementation.synthesize',
    'expected a pending amendment recovery to override a later resume-source final token'
  );
}

function runQueuedAmendmentRecoverySelfTest(fixture: FixtureRepo): void {
  const queuedResynthesis = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      recordKey: 'implementation.synthesize',
      recordValue: 'complete',
      nextStep: 'implementation.execute'
    })
  );

  assertVersionedStatus(
    queuedResynthesis.status,
    'implementation.execute',
    { 'implementation.synthesize': 'complete' },
    undefined,
    runStatusBlockedLedger(queuedResynthesis.status)
  );

  assert(
    queuedResynthesis.status.next_step === 'implementation.execute',
    'expected the discharged amendment recovery to return to the opening source step'
  );
}

// A second plan amendment on the same target: the consumed first recovery leaves
// `implementation.synthesize: complete` in the records, and resolving the new amendment must clear
// that record itself so the fresh recovery fence is open rather than read as already consumed.
function runRepeatedAmendmentSelfTest(fixture: FixtureRepo): void {
  const repeatOpen = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'Second amendment on the same target',
        evidence: 'The amended plan is still not executable.',
        route: { kind: 'plan-amendment', route_target: 'implementation' }
      })
    })
  );

  const repeatOpened = runStatusBlockedLedger(repeatOpen.status)?.events.at(-1);
  if (repeatOpened === undefined || repeatOpened.event !== 'opened') throw new Error('expected repeat opening');

  const repeatResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      params: JSON.stringify({
        block_id: repeatOpened.block_id,
        slot: 'b',
        resolution_action: 'implementation-plan-amended',
        resume_step: 'implementation.synthesize'
      })
    })
  );

  assert(
    repeatResolved.status.next_step === 'implementation.synthesize',
    'expected a repeated amendment to resolve back to the implementation synthesis'
  );
  assert(
    repeatResolved.status.records['implementation.synthesize'] === undefined,
    'expected a repeated amendment to invalidate the consumed implementation.synthesize record itself'
  );
  const amendmentInvalidated = invalidatedRecordsForResolvedBlock(
    {
      protocol: RUN_STATUS_PROTOCOL_V7,
      next_step: 'implementation.synthesize',
      records: { 'implementation.synthesize': 'complete', 'implementation.execute': 'complete' }
    },
    'implementation-plan-amended',
    'implementation.synthesize',
    'implementation.execute'
  );
  assert(
    amendmentInvalidated.records['implementation.execute'] === undefined,
    'expected a repeated amendment to invalidate implementation.execute with the synthesis record'
  );
}
