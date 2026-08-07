#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { OpenedRunStatusBlockEvent } from '../../lifecycle-model';
import { assert, createIssueState } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusRecord } from '../../run-status-transitions';
import { openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { advanceIssueToReady, assertVersionedStatus } from '../../run-status-self-test-support';
export function runAmendmentBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  runQueuedBlockOrderSelfTest(fixture);
  runFailedQueueResolutionSelfTest(fixture);
  runActualAmendmentSelfTest(fixture);
  runQueuedAmendmentResolutionSelfTest(fixture);
  runQueuedAmendmentRecoverySelfTest(fixture);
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

  const actualAmendmentResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-actual-amendment' },
      params: JSON.stringify({
        block_id: actualAmendmentOpened.block_id,
        slot: 'b',
        resolution_action: 'implementation-plan-amended',
        resume_step: 'fidelity.audit'
      })
    })
  );

  assertVersionedStatus(
    actualAmendmentResolved.status,
    'fidelity.audit',
    {},
    undefined,
    runStatusBlockedLedger(actualAmendmentResolved.status)
  );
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
      nextStep: 'fidelity.audit'
    })
  );

  assertVersionedStatus(
    queuedResynthesis.status,
    'fidelity.audit',
    { 'implementation.synthesize': 'complete' },
    undefined,
    runStatusBlockedLedger(queuedResynthesis.status)
  );

  const queuedFaithful = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-queued-amendment' },
      recordKey: 'fidelity.audit',
      recordValue: 'faithful',
      nextStep: 'implementation.execute'
    })
  );

  assert(
    queuedFaithful.status.next_step === 'implementation.execute',
    'expected the discharged amendment recovery to return to the opening source step'
  );
}
