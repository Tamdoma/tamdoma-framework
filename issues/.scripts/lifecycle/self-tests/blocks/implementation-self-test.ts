#!/usr/bin/env bun

import { createIssueState, writeIssuePhase } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../../run-status-transitions';
import { openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { RunStatusBlockedLedger } from '../../lifecycle-model';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { advanceIssueToReady, assertVersionedStatus } from '../../run-status-self-test-support';

// The amendment recovery after the fidelity audit's retirement (W3): the resolved block resumes at
// the implementation synthesis, that synthesis is the only legal step until it records, and recording
// it returns the target to the step the block was opened from.
export function runImplementationBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  const blocked = openAndResolveImplementationBlock(fixture);
  runImplementationRecoveryFenceSelfTests(fixture);
  runImplementationRecoveryDischargeSelfTests(fixture, blocked);
}

function openAndResolveImplementationBlock(fixture: FixtureRepo): RunStatusBlockedLedger | undefined {
  createIssueState(fixture.root, 'block-implementation-recovery', fixture.created);

  advanceIssueToReady(fixture.root, 'block-implementation-recovery');

  writeIssuePhase(fixture.root, 'block-implementation-recovery', 'C-ready');

  writeIssuePhase(fixture.root, 'block-implementation-recovery', 'C-fix');

  const implementationOpen = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-implementation-recovery' },
      params: JSON.stringify({
        source_step: 'repair.execute',
        slot: 'b',
        blocking_clause: 'Implementation plan needs amendment',
        evidence: 'A repair path exposed a missing implementation step.',
        route: { kind: 'plan-amendment', route_target: 'implementation' }
      })
    })
  );

  const implementationOpened = runStatusBlockedLedger(implementationOpen.status)?.events[0];

  if (implementationOpened === undefined || implementationOpened.event !== 'opened')
    throw new Error('expected implementation recovery opening');

  const implementationResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-implementation-recovery' },
      params: JSON.stringify({
        block_id: implementationOpened.block_id,
        slot: 'b',
        resolution_action: 'implementation-plan-amended',
        resume_step: 'implementation.synthesize'
      })
    })
  );

  const implementationBlocked = runStatusBlockedLedger(implementationResolved.status);

  assertVersionedStatus(
    implementationResolved.status,
    'implementation.synthesize',
    {},
    undefined,
    implementationBlocked
  );
  return implementationBlocked;
}

// An open recovery fences every other successor, including the source step it will return to and the
// retired audit token: the amendment is not discharged until the synthesis records.
function runImplementationRecoveryFenceSelfTests(fixture: FixtureRepo): void {
  assertThrowsContaining(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-implementation-recovery' },
        nextStep: 'repair.execute'
      }),
    ['Illegal run-status successor', 'repair.execute']
  );

  assertThrowsContaining(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-implementation-recovery' },
        nextStep: 'fidelity.audit'
      }),
    ['Illegal run-status successor', 'fidelity.audit']
  );

  assertThrowsContaining(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-implementation-recovery' },
        nextStep: 'check.review'
      }),
    ['Illegal run-status successor', 'check.review']
  );
}

function runImplementationRecoveryDischargeSelfTests(
  fixture: FixtureRepo,
  implementationBlocked: RunStatusBlockedLedger | undefined
): void {
  const resynthesized = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-implementation-recovery' },
      recordKey: 'implementation.synthesize',
      recordValue: 'complete',
      nextStep: 'repair.execute'
    })
  );

  assertVersionedStatus(
    resynthesized.status,
    'repair.execute',
    { 'implementation.synthesize': 'complete' },
    undefined,
    implementationBlocked
  );

  assertThrowsContaining(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-implementation-recovery' },
        nextStep: 'fidelity.audit'
      }),
    ['Illegal run-status successor', 'fidelity.audit']
  );
}
