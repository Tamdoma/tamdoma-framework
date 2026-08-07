#!/usr/bin/env bun

import { createIssueState, writeIssuePhase } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { assertLegalRunStatusSuccessorForStatus } from '../../run-status-verdict';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../../run-status-transitions';
import { openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { RunStatusBlockedLedger } from '../../lifecycle-model';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { advanceIssueToReady, assertVersionedStatus } from '../../run-status-self-test-support';
export function runImplementationBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  const blocked = openAndResolveImplementationBlock(fixture);
  runImplementationDriftDirectionSelfTests(fixture, blocked);
  runImplementationRepairRecoverySelfTests(fixture, blocked);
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
        resume_step: 'fidelity.audit'
      })
    })
  );

  const implementationBlocked = runStatusBlockedLedger(implementationResolved.status);

  assertVersionedStatus(implementationResolved.status, 'fidelity.audit', {}, undefined, implementationBlocked);
  return implementationBlocked;
}

function runImplementationDriftDirectionSelfTests(
  fixture: FixtureRepo,
  implementationBlocked: RunStatusBlockedLedger | undefined
): void {
  const implementationDrift = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-implementation-recovery' },
      recordKey: 'fidelity.audit',
      recordValue: 'drift',
      nextStep: 'fidelity.operator-direction'
    })
  );

  assertVersionedStatus(
    implementationDrift.status,
    'fidelity.operator-direction',
    { 'fidelity.audit': 'drift' },
    undefined,
    implementationBlocked
  );

  assertThrowsContaining(
    () =>
      assertLegalRunStatusSuccessorForStatus(
        'I-ready',
        { ...implementationDrift.status, next_step: 'implementation.execute' },
        'next_step'
      ),
    ['Illegal run-status successor', 'implementation.execute']
  );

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
        nextStep: 'check.review'
      }),
    ['Illegal run-status successor', 'check.review']
  );

  const implementationRepairDirected = asPresentRunStatusRead(
    writeRunStatusNextStep({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-implementation-recovery' },
      nextStep: 'fidelity.repair'
    })
  );

  assertVersionedStatus(
    implementationRepairDirected.status,
    'fidelity.repair',
    { 'fidelity.audit': 'drift' },
    undefined,
    implementationBlocked
  );
}

function runImplementationRepairRecoverySelfTests(
  fixture: FixtureRepo,
  implementationBlocked: RunStatusBlockedLedger | undefined
): void {
  const implementationRepair = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-implementation-recovery' },
      recordKey: 'fidelity.repair',
      recordValue: 'complete',
      nextStep: 'implementation.synthesize'
    })
  );

  assertVersionedStatus(
    implementationRepair.status,
    'implementation.synthesize',
    { 'fidelity.repair': 'complete' },
    undefined,
    implementationBlocked
  );

  const implementationResynthesized = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-implementation-recovery' },
      recordKey: 'implementation.synthesize',
      recordValue: 'complete',
      nextStep: 'fidelity.audit'
    })
  );

  assertVersionedStatus(
    implementationResynthesized.status,
    'fidelity.audit',
    { 'implementation.synthesize': 'complete' },
    undefined,
    implementationBlocked
  );

  const implementationFaithful = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-implementation-recovery' },
      recordKey: 'fidelity.audit',
      recordValue: 'faithful',
      nextStep: 'repair.execute'
    })
  );

  assertVersionedStatus(
    implementationFaithful.status,
    'repair.execute',
    { 'implementation.synthesize': 'complete', 'fidelity.audit': 'faithful' },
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
