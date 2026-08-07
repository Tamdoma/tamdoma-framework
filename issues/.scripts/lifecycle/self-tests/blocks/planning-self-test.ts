#!/usr/bin/env bun

import { createIssueState } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusRecord } from '../../run-status-transitions';
import { openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { FixtureRepoFactory } from '../../self-test-support';
import { advanceIssueToReady, assertVersionedStatus } from '../../run-status-self-test-support';
export function runPlanningBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();

  createIssueState(fixture.root, 'block-planning-recovery', fixture.created);

  advanceIssueToReady(fixture.root, 'block-planning-recovery');

  const planningOpen = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-planning-recovery' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'Planning contract must change',
        evidence: 'The implementation depends on a planning-level correction.',
        route: { kind: 'plan-amendment', route_target: 'planning' }
      })
    })
  );

  const planningOpened = runStatusBlockedLedger(planningOpen.status)?.events[0];

  if (planningOpened === undefined || planningOpened.event !== 'opened')
    throw new Error('expected planning recovery opening');

  const planningResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-planning-recovery' },
      params: JSON.stringify({
        block_id: planningOpened.block_id,
        slot: 'b',
        resolution_action: 'planning-plan-amended',
        resume_step: 'implementation.synthesize'
      })
    })
  );

  assertVersionedStatus(
    planningResolved.status,
    'implementation.synthesize',
    {},
    undefined,
    runStatusBlockedLedger(planningResolved.status)
  );

  const afterSynthesize = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-planning-recovery' },
      recordKey: 'implementation.synthesize',
      recordValue: 'complete',
      nextStep: 'fidelity.audit'
    })
  );

  const afterSynthesizeBlocked = runStatusBlockedLedger(afterSynthesize.status);

  assertVersionedStatus(
    afterSynthesize.status,
    'fidelity.audit',
    { 'implementation.synthesize': 'complete' },
    undefined,
    afterSynthesizeBlocked
  );

  const afterFaithfulRecovery = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-planning-recovery' },
      recordKey: 'fidelity.audit',
      recordValue: 'faithful',
      nextStep: 'implementation.execute'
    })
  );

  assertVersionedStatus(
    afterFaithfulRecovery.status,
    'implementation.execute',
    { 'implementation.synthesize': 'complete', 'fidelity.audit': 'faithful' },
    undefined,
    afterSynthesizeBlocked
  );
}
