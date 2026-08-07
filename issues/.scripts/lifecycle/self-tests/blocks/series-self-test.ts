#!/usr/bin/env bun

import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { execGit, openRunStatusBlock } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { FixtureRepoFactory } from '../../self-test-support';
import { assertVersionedStatus, createSeriesFixture } from '../../run-status-self-test-support';
import { advanceSeriesLeafToReady } from '../../run-status-transition-self-tests';
export function runSeriesBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const seriesFixture = createFixture();

  createSeriesFixture({
    root: seriesFixture.root,
    series: 'block-series',
    leaf: 'leafy',
    created: seriesFixture.created
  });

  execGit(seriesFixture.root, ['add', '.']);

  execGit(seriesFixture.root, ['commit', '-m', 'add block series fixture'], {
    ...process.env,
    GIT_AUTHOR_DATE: seriesFixture.created,
    GIT_COMMITTER_DATE: seriesFixture.created
  });

  advanceSeriesLeafToReady({
    root: seriesFixture.root,
    config: seriesFixture.config,
    series: 'block-series',
    leaf: 'leafy'
  });

  const seriesOpen = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: seriesFixture.root,
      locator: { target: 'series', series: 'block-series', leaf: 'leafy' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'Series-locator block',
        evidence: 'Series evidence.',
        route: { kind: 'consult-round', route_target: 'implementation' }
      })
    })
  );

  const seriesOpened = runStatusBlockedLedger(seriesOpen.status)?.events[0];

  if (seriesOpened === undefined || seriesOpened.event !== 'opened') throw new Error('expected series-locator opening');

  assertVersionedStatus(seriesOpen.status, 'block.resolve', {}, undefined, runStatusBlockedLedger(seriesOpen.status));

  const seriesResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: seriesFixture.root,
      locator: { target: 'series', series: 'block-series', leaf: 'leafy' },
      params: JSON.stringify({
        block_id: seriesOpened.block_id,
        slot: 'b',
        resolution_action: 'resume-source',
        resume_step: 'implementation.execute'
      })
    })
  );

  assertVersionedStatus(
    seriesResolved.status,
    'implementation.execute',
    {},
    undefined,
    runStatusBlockedLedger(seriesResolved.status)
  );
}
