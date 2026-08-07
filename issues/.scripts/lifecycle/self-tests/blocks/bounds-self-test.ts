#!/usr/bin/env bun

import {
  RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS,
  RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS
} from '../../lifecycle-model';
import { assert, createIssueState } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { openRunStatusBlock } from '../../run-status-blocks';
import type { FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { advanceIssueToReady } from '../../run-status-self-test-support';
export function runBoundsBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  const overLimit = 'a'.repeat(RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS + 1);

  const atLimit = 'a'.repeat(RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS);

  createIssueState(fixture.root, 'block-text-bounds', fixture.created);

  advanceIssueToReady(fixture.root, 'block-text-bounds');

  const atLimitOpen = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-text-bounds' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: atLimit,
        evidence: 'Evidence',
        route: { kind: 'consult-round', route_target: 'implementation' }
      })
    })
  );

  const atLimitOpened = runStatusBlockedLedger(atLimitOpen.status)?.events[0];

  if (atLimitOpened === undefined || atLimitOpened.event !== 'opened') throw new Error('expected at-limit opening');

  assert(
    atLimitOpened.blocking_clause === atLimit,
    'expected at-limit blocking_clause to be accepted and stored verbatim'
  );

  assertThrowsContaining(
    () =>
      openRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-text-bounds' },
        params: JSON.stringify({
          source_step: 'implementation.execute',
          slot: 'b',
          blocking_clause: 'Clause',
          evidence: '   ',
          route: { kind: 'consult-round', route_target: 'implementation' }
        })
      }),
    ['open-block failed', 'open-block.params.evidence']
  );

  try {
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-text-bounds' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: overLimit,
        evidence: 'Evidence',
        route: { kind: 'consult-round', route_target: 'implementation' }
      })
    });
    throw new Error('expected over-limit blocking_clause rejection');
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('open-block failed')) throw error;
    assert(
      !error.message.includes(overLimit),
      'expected block command diagnostics to clip over-limit text to the notification bound'
    );
    assert(
      [...error.message].length <= RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS,
      'expected the complete rendered block command diagnostic to fit the notification bound'
    );
    assert(
      error.message.includes('open-block.params.blocking_clause'),
      'expected the clipped diagnostic to retain the offending field'
    );
  }
}
