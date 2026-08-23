#!/usr/bin/env bun

import type { OpenedRunStatusBlockEvent } from '../../lifecycle-model';
import { RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS } from '../../lifecycle-model';
import { assert, createIssueState, writeIssuePhase } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { judgeRunStatus, readRunStatus } from '../../run-status-store';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../../run-status-transitions';
import { openRunStatusBlock, writeRunStatusMergeVerdict } from '../../run-status-blocks';
import { resolveRunStatusBlock } from '../../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining } from '../../self-test-support';
import { advanceIssueToReady, assertVersionedStatus } from '../../run-status-self-test-support';
import { runConcurrentRunStatusCliCommands } from '../../run-status-concurrency-self-test';
export function runQueueBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  runReviewBlockSelfTest(fixture);
  runQueuedBlockSelfTest(fixture);
  runDuplicateOpeningVerdictSelfTest();
  runResolutionWithoutOpeningVerdictSelfTest();
  runDuplicateResolutionVerdictSelfTest();
  runBlockInputValidationSelfTests(fixture);
  runConcurrentBlockOpenSelfTest(createFixture);
}

function runReviewBlockSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'block-open', fixture.created);
  advanceIssueToReady(fixture.root, 'block-open');
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'block-open' },
    nextStep: 'implementation.execute'
  });
  writeRunStatusRecord({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'block-open' },
    recordKey: 'implementation.execute',
    recordValue: 'complete',
    nextStep: 'check.review'
  });
  writeIssuePhase(fixture.root, 'block-open', 'C-ready');

  createIssueState(fixture.root, 'block-review-slot', fixture.created);

  advanceIssueToReady(fixture.root, 'block-review-slot');

  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'block-review-slot' },
    nextStep: 'check.review'
  });
  writeIssuePhase(fixture.root, 'block-review-slot', 'C-ready');
  writeRunStatusMergeVerdict({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'block-review-slot' },
    slot: 'a',
    verdict: 'not-yet-merge-ready'
  });
  const reviewOpen = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-review-slot' },
      params: JSON.stringify({
        source_step: 'check.review',
        slot: 'a',
        blocking_clause: 'Review needs consult support',
        evidence: 'The checker needs a routed consult recovery.',
        route: { kind: 'consult-round', route_target: 'implementation' }
      })
    })
  );

  const reviewOpened = runStatusBlockedLedger(reviewOpen.status)?.events[0];

  if (reviewOpened === undefined || reviewOpened.event !== 'opened') throw new Error('expected review opening');

  const reviewResolved = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'block-review-slot' },
      params: JSON.stringify({
        block_id: reviewOpened.block_id,
        slot: 'a',
        resolution_action: 'resume-source',
        resume_step: 'check.review'
      })
    })
  );

  assertVersionedStatus(
    reviewResolved.status,
    'check.review',
    {},
    { a: 'not-yet-merge-ready' },
    runStatusBlockedLedger(reviewResolved.status)
  );
}

function runQueuedBlockSelfTest(fixture: FixtureRepo): void {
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

function runDuplicateOpeningVerdictSelfTest(): void {
  const duplicateIdVerdict = judgeRunStatus(
    [
      'protocol: completion-records/v3',
      'next_step: block.resolve',
      'records:',
      '  blocked:',
      '    events:',
      '      - event: opened',
      '        block_id: 11111111-1111-4111-8111-111111111111',
      '        source_step: implementation.execute',
      '        slot: b',
      '        recorded_at: 2026-05-31T08:17:17.000Z',
      '        blocking_clause: first',
      '        evidence: evidence',
      '        route:',
      '          kind: consult-round',
      '          route_target: implementation',
      '      - event: opened',
      '        block_id: 11111111-1111-4111-8111-111111111111',
      '        source_step: implementation.execute',
      '        slot: b',
      '        recorded_at: 2026-05-31T08:18:17.000Z',
      '        blocking_clause: second',
      '        evidence: evidence',
      '        route:',
      '          kind: consult-round',
      '          route_target: implementation',
      ''
    ].join('\n'),
    'issues/open/duplicate/run-status.yaml',
    { phase: 'I-ready', stateFilePath: 'issues/open/duplicate/state.yaml' }
  );

  assert(duplicateIdVerdict.verdict === 'malformed', 'expected duplicate block ids to be malformed');
}

function runResolutionWithoutOpeningVerdictSelfTest(): void {
  const resolveWithoutOpenVerdict = judgeRunStatus(
    [
      'protocol: completion-records/v3',
      'next_step: block.resolve',
      'records:',
      '  blocked:',
      '    events:',
      '      - event: resolved',
      '        block_id: 11111111-1111-4111-8111-111111111111',
      '        slot: b',
      '        recorded_at: 2026-05-31T08:17:17.000Z',
      '        resolution_action: resume-source',
      '        resume_step: implementation.execute',
      ''
    ].join('\n'),
    'issues/open/resolve-without-open/run-status.yaml',
    { phase: 'I-ready', stateFilePath: 'issues/open/resolve-without-open/state.yaml' }
  );

  assert(resolveWithoutOpenVerdict.verdict === 'malformed', 'expected resolve-without-open to be malformed');
}

function runDuplicateResolutionVerdictSelfTest(): void {
  const duplicateResolutionVerdict = judgeRunStatus(
    [
      'protocol: completion-records/v3',
      'next_step: implementation.execute',
      'records:',
      '  blocked:',
      '    events:',
      '      - event: opened',
      '        block_id: 11111111-1111-4111-8111-111111111111',
      '        source_step: implementation.execute',
      '        slot: b',
      '        recorded_at: 2026-05-31T08:17:17.000Z',
      '        blocking_clause: first',
      '        evidence: evidence',
      '        route:',
      '          kind: consult-round',
      '          route_target: implementation',
      '      - event: resolved',
      '        block_id: 11111111-1111-4111-8111-111111111111',
      '        slot: b',
      '        recorded_at: 2026-05-31T08:18:17.000Z',
      '        resolution_action: resume-source',
      '        resume_step: implementation.execute',
      '      - event: resolved',
      '        block_id: 11111111-1111-4111-8111-111111111111',
      '        slot: b',
      '        recorded_at: 2026-05-31T08:19:17.000Z',
      '        resolution_action: resume-source',
      '        resume_step: implementation.execute',
      ''
    ].join('\n'),
    'issues/open/duplicate-resolution/run-status.yaml',
    { phase: 'I-ready', stateFilePath: 'issues/open/duplicate-resolution/state.yaml' }
  );

  assert(duplicateResolutionVerdict.verdict === 'malformed', 'expected duplicate resolutions to be malformed');
}

function runBlockInputValidationSelfTests(fixture: FixtureRepo): void {
  const overLimit = 'a'.repeat(RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS + 1);

  assertThrowsContaining(
    () =>
      openRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-open' },
        params: JSON.stringify({
          source_step: 'implementation.execute',
          slot: 'a',
          blocking_clause: 'owned by slot b',
          evidence: 'Evidence',
          route: { kind: 'consult-round', route_target: 'implementation' }
        })
      }),
    ['open-block failed', 'open-block.params.source_step']
  );

  assertThrowsContaining(
    () =>
      openRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-open' },
        params: JSON.stringify({
          source_step: 'implementation.execute',
          slot: 'b',
          blocking_clause: overLimit,
          evidence: 'Evidence',
          route: { kind: 'consult-round', route_target: 'implementation' }
        })
      }),
    ['open-block failed', 'open-block.params.blocking_clause']
  );

  assertThrowsContaining(
    () =>
      openRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'block-open' },
        params: JSON.stringify({
          source_step: 'implementation.execute',
          slot: 'b',
          blocking_clause: 'Evidence',
          evidence: 'Evidence',
          route: { kind: 'consult-round', necessity: 'nope' }
        })
      }),
    ['open-block failed', 'open-block.params.route.necessity']
  );
}

function runConcurrentBlockOpenSelfTest(createFixture: FixtureRepoFactory): void {
  const concurrentFixture = createFixture();

  createIssueState(concurrentFixture.root, 'locked-block-open', concurrentFixture.created);

  advanceIssueToReady(concurrentFixture.root, 'locked-block-open');

  runConcurrentRunStatusCliCommands(
    concurrentFixture.root,
    {
      args: [
        'open-block',
        'locked-block-open',
        JSON.stringify({
          source_step: 'implementation.execute',
          slot: 'b',
          blocking_clause: 'first',
          evidence: 'first evidence',
          route: { kind: 'consult-round', route_target: 'implementation' }
        })
      ],
      stage: 'after-read',
      expectExitCode: 0
    },
    {
      args: [
        'open-block',
        'locked-block-open',
        JSON.stringify({
          source_step: 'implementation.execute',
          slot: 'b',
          blocking_clause: 'second',
          evidence: 'second evidence',
          route: { kind: 'consult-round', route_target: 'implementation' }
        })
      ],
      stage: 'after-read',
      expectExitCode: 0
    }
  );

  const concurrentStatus = asPresentRunStatusRead(readRunStatus(concurrentFixture.root, 'locked-block-open'));

  assert(
    runStatusBlockedLedger(concurrentStatus.status)?.events.filter((event) => event.event === 'opened').length === 2,
    'expected open-block lock contention to preserve both events'
  );
}
