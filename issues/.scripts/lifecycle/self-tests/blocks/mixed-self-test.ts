#!/usr/bin/env bun

import type { OpenedRunStatusBlockEvent } from '../../lifecycle-model';
import type { PresentRunStatusRead } from '../../run-status-model';
import { assert, createIssueState } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { readRunStatus } from '../../run-status-store';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { advanceIssueToReady } from '../../run-status-self-test-support';

function openQueuedAmendment(
  fixture: FixtureRepo,
  slug: string,
  clause: string,
  route: { kind: string; route_target: string }
): void {
  openRunStatusBlock({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    params: JSON.stringify({
      source_step: 'implementation.execute',
      slot: 'b',
      blocking_clause: clause,
      evidence: `${clause} evidence.`,
      route
    })
  });
}

function resolveQueuedAmendment(
  ...[fixture, slug, blockId, action, resumeStep]: [FixtureRepo, string, string, string, string]
): PresentRunStatusRead {
  return asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug },
      params: JSON.stringify({ block_id: blockId, slot: 'b', resolution_action: action, resume_step: resumeStep })
    })
  );
}

function queuedOpenIds(fixture: FixtureRepo, slug: string): string[] {
  const events = runStatusBlockedLedger(asPresentRunStatusRead(readRunStatus(fixture.root, slug)).status)?.events;
  if (events === undefined) throw new Error(`expected a blocked ledger for ${slug}`);
  return events
    .filter((event): event is OpenedRunStatusBlockEvent => event.event === 'opened')
    .map((event) => event.block_id);
}

export function runMixedBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();

  createIssueState(fixture.root, 'block-mixed-planning-first', fixture.created);

  advanceIssueToReady(fixture.root, 'block-mixed-planning-first');

  openQueuedAmendment(fixture, 'block-mixed-planning-first', 'Planning amendment first', {
    kind: 'plan-amendment',
    route_target: 'planning'
  });

  openQueuedAmendment(fixture, 'block-mixed-planning-first', 'Implementation amendment second', {
    kind: 'plan-amendment',
    route_target: 'implementation'
  });

  const planningFirstIds = queuedOpenIds(fixture, 'block-mixed-planning-first');

  resolveQueuedAmendment(
    fixture,
    'block-mixed-planning-first',
    planningFirstIds[0],
    'planning-plan-amended',
    'implementation.synthesize'
  );

  const planningFirstFinal = resolveQueuedAmendment(
    fixture,
    'block-mixed-planning-first',
    planningFirstIds[1],
    'implementation-plan-amended',
    'implementation.synthesize'
  );

  assert(
    planningFirstFinal.status.next_step === 'implementation.synthesize',
    'expected a queued planning amendment to require synthesis even when an implementation amendment resolves later'
  );

  createIssueState(fixture.root, 'block-mixed-implementation-first', fixture.created);

  advanceIssueToReady(fixture.root, 'block-mixed-implementation-first');

  openQueuedAmendment(fixture, 'block-mixed-implementation-first', 'Implementation amendment first', {
    kind: 'plan-amendment',
    route_target: 'implementation'
  });

  openQueuedAmendment(fixture, 'block-mixed-implementation-first', 'Planning amendment second', {
    kind: 'plan-amendment',
    route_target: 'planning'
  });

  const implementationFirstIds = queuedOpenIds(fixture, 'block-mixed-implementation-first');

  resolveQueuedAmendment(
    fixture,
    'block-mixed-implementation-first',
    implementationFirstIds[0],
    'implementation-plan-amended',
    'implementation.synthesize'
  );

  const implementationFirstFinal = resolveQueuedAmendment(
    fixture,
    'block-mixed-implementation-first',
    implementationFirstIds[1],
    'planning-plan-amended',
    'implementation.synthesize'
  );

  assert(
    implementationFirstFinal.status.next_step === 'implementation.synthesize',
    'expected a planning amendment resolving last to keep the synthesis-first path'
  );
}
