#!/usr/bin/env bun

import {
  RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS,
  RUN_STATUS_PROTOCOL
} from '../lifecycle';
import type { PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import { BoundaryParseError, CommandExecutionError } from './command-boundaries';
import type { HerdrConnector } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS } from './driver-model';
import { benchOnError } from './failure-recovery';
import { isNonCurrentStatusRead, targetKey, truncateCodePoints } from './lifecycle-boundary-codec';
import type { TargetRef } from './lifecycle-boundary-model';
import { parseSnapshotEnvelope } from './pair-discovery';
import { createOperationalState } from './reconciliation-scheduler';
import { snapshotFixture, targetFixture } from './self-test-fixtures';
import { readTargetStatus } from './session-lock';
import type { MalformedBenchNotificationAssertion } from './snapshot-self-test';
import { createRunIterationHarness, malformedStatusBoundary, refusalForMalformedStatus } from './snapshot-self-test';
import { assert, assertRejects, createTestConnector } from './test-harness';

async function assertStatusReadParsing(): Promise<void> {
  const target = targetFixture('C-ready');
  const current = await readTargetStatus('D:\\repo', target, {
    execute: (request): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        assert(request.command === 'bun', 'expected lifecycle boundary test to invoke bun');
        assert(
          request.args.slice(1).join('|') === ['status-read', 'series', 'series', 'sample'].join('|'),
          'expected lifecycle boundary test to invoke status-read for the target'
        );
        return {
          exitStatus: 0,
          stdout: JSON.stringify({
            slug: 'sample',
            phase: 'C-ready',
            runStatusFilePath: 'issues/open/sample/run-status.yaml',
            statusState: 'present',
            status: {
              protocol: RUN_STATUS_PROTOCOL,
              next_step: 'check.review',
              records: { 'implementation.execute': 'complete' }
            },
            terminalSentence: 'Next step: Run check-issue to review the implementation.'
          }),
          stderr: ''
        };
      })
  });
  assert(
    current.kind === 'present' &&
      !isNonCurrentStatusRead(current.value) &&
      current.value.statusState === 'present' &&
      current.value.status.records['implementation.execute'] === 'complete',
    'expected zero-exit current status-read boundary parsing'
  );

  const legacyRead = await readTargetStatus('D:\\repo', target, {
    execute: (request): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        throw new CommandExecutionError(
          request,
          'nonzero-exit',
          1,
          JSON.stringify({
            slug: 'sample',
            phase: 'C-ready',
            runStatusFilePath: 'issues/open/sample/run-status.yaml',
            verdict: 'legacy',
            drivable: false,
            remedy: { action: 'status-migrate', command: 'status-migrate series series sample' },
            diagnostic: { format: 'completion-records/v1', runStatusFilePath: 'issues/open/sample/run-status.yaml' },
            status: { protocol: 'completion-records/v1', next_step: 'check.review', records: {} }
          }),
          '',
          'Command failed'
        );
      })
  });
  assert(
    legacyRead.kind === 'present' &&
      isNonCurrentStatusRead(legacyRead.value) &&
      legacyRead.value.verdict === 'legacy' &&
      JSON.stringify(legacyRead.value.remedy) ===
        JSON.stringify({ action: 'status-migrate', command: 'status-migrate series series sample' }),
    'expected nonzero lifecycle JSON verdict to be consumed unchanged'
  );
}

async function assertMalformedStatusNotifications(): Promise<void> {
  const longTarget: TargetRef = {
    target: 'series',
    series: `series-${'s'.repeat(BLOCK_NOTIFICATION_MAX_CODEPOINTS)}`,
    leaf: `sample-${'l'.repeat(BLOCK_NOTIFICATION_MAX_CODEPOINTS)}`,
    phase: 'C-ready',
    stateFilePath: 'issues/open/series/state.yaml'
  };
  const longBlockId = `block-${'b'.repeat(BLOCK_NOTIFICATION_MAX_CODEPOINTS)}`;
  const blockIdField = 'issues/open/sample/run-status.yaml.records.blocked.events[0].block_id';
  const malformedWithBlock = await malformedStatusBoundary(longTarget, {
    field: blockIdField,
    message: 'Expected unique block_id',
    observed: longBlockId
  });
  const distinctMalformedWithBlock = await malformedStatusBoundary(longTarget, {
    field: blockIdField,
    message: 'Expected RFC4122 block_id',
    observed: longBlockId
  });
  await assertMalformedBenchNotification({
    statusRead: malformedWithBlock,
    expectedKey: `${targetKey(longTarget)}|error|run-status-malformed|${blockIdField}|${truncateCodePoints(`${blockIdField}: Expected unique block_id`, BLOCK_NOTIFICATION_MAX_CODEPOINTS)}|${longBlockId}`,
    distinctStatusRead: distinctMalformedWithBlock,
    distinctExpectedKey: `${targetKey(longTarget)}|error|run-status-malformed|${blockIdField}|${truncateCodePoints(`${blockIdField}: Expected RFC4122 block_id`, BLOCK_NOTIFICATION_MAX_CODEPOINTS)}|${longBlockId}`,
    visibleIdentity: {
      target: longTarget,
      blockId: longBlockId,
      diagnostic: `${blockIdField}: Expected unique block_id`
    },
    distinctDiagnostic: `${blockIdField}: Expected RFC4122 block_id`
  });
  const blockedField = 'issues/open/sample/run-status.yaml.records.blocked';
  const malformedWithoutBlock = await malformedStatusBoundary(longTarget, {
    field: blockedField,
    message: 'Expected blocked ledger'
  });
  const distinctMalformedWithoutBlock = await malformedStatusBoundary(longTarget, {
    field: blockedField,
    message: 'Expected blocked events'
  });
  await assertMalformedBenchNotification({
    statusRead: malformedWithoutBlock,
    expectedKey: `${targetKey(longTarget)}|error|run-status-malformed|${blockedField}|${blockedField}: Expected blocked ledger|malformed-block`,
    distinctStatusRead: distinctMalformedWithoutBlock,
    distinctExpectedKey: `${targetKey(longTarget)}|error|run-status-malformed|${blockedField}|${blockedField}: Expected blocked events|malformed-block`,
    visibleIdentity: {
      target: longTarget,
      blockId: 'malformed-block',
      diagnostic: `${blockedField}: Expected blocked ledger`
    },
    distinctDiagnostic: `${blockedField}: Expected blocked events`
  });
  const truncated = truncateCodePoints(
    'a'.repeat(BLOCK_NOTIFICATION_MAX_CODEPOINTS + 100),
    BLOCK_NOTIFICATION_MAX_CODEPOINTS
  );
  assert(
    Array.from(truncated).length === BLOCK_NOTIFICATION_MAX_CODEPOINTS,
    'expected driver truncation to render exactly the notification bound'
  );
  assert(
    truncateCodePoints('short', BLOCK_NOTIFICATION_MAX_CODEPOINTS) === 'short',
    'expected under-limit driver text to pass through unchanged'
  );
}

async function assertMalformedStatusRead(): Promise<void> {
  const target = targetFixture('C-ready');
  const malformedJson = await readTargetStatus('D:\\repo', target, {
    execute: (): Promise<CommandResult> => Promise.resolve().then(() => ({ exitStatus: 0, stdout: '{', stderr: '' }))
  });
  assert(
    malformedJson.kind === 'malformed' && malformedJson.error instanceof BoundaryParseError,
    'expected invalid JSON to remain a boundary error'
  );
  await assertRejects(async (): Promise<void> => {
    await readTargetStatus('D:\\repo', target, {
      execute: (request): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          throw new CommandExecutionError(
            request,
            'nonzero-exit',
            2,
            JSON.stringify({ verdict: 'legacy' }),
            '',
            'Command failed'
          );
        })
    });
  }, 'Command failed');
}

export async function assertStatusReadBoundarySelfTests(): Promise<void> {
  await assertStatusReadParsing();
  await assertMalformedStatusNotifications();
  await assertMalformedStatusRead();
}

export async function assertMalformedBenchNotification(assertion: MalformedBenchNotificationAssertion): Promise<void> {
  const { statusRead, expectedKey, distinctStatusRead, distinctExpectedKey, visibleIdentity, distinctDiagnostic } =
    assertion;
  const notifications: { title: string; body: string }[] = [];
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected layout');
      }),
    readPane: (): Promise<string> => Promise.resolve().then(() => ''),
    sendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    notify: (title, body): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push({ title, body });
      })
  });
  const operational = createOperationalState();
  const refusal = refusalForMalformedStatus(statusRead, visibleIdentity.target);
  const harness = createRunIterationHarness();
  await benchOnError('tab-1', 'sample', refusal, 'D:\\repo', connector, harness.effects, operational);
  assert(
    operational.gateKeys.get('Pair benched: sample') === expectedKey,
    `expected benchOnError notifyOnce key ${expectedKey}`
  );
  assert(notifications.length === 1, 'expected one malformed bench notification');
  assert(notifications[0].title === 'Pair benched: sample', 'expected malformed bench notification title');
  assert(
    notifications[0].body.includes(
      `target=${truncateCodePoints(targetKey(visibleIdentity.target), MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS)}`
    ),
    'expected malformed bench notification to show the bounded lifecycle target'
  );
  assert(
    notifications[0].body.includes(
      `block_id=${truncateCodePoints(visibleIdentity.blockId, MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS)}`
    ),
    'expected malformed bench notification to show the bounded block identity'
  );
  assert(
    notifications[0].body.includes(
      `diagnostic=${truncateCodePoints(visibleIdentity.diagnostic, MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS)}`
    ),
    'expected malformed bench notification to show the bounded schema diagnostic'
  );
  assert(
    Array.from(notifications[0].body).length <= BLOCK_NOTIFICATION_MAX_CODEPOINTS,
    'expected malformed bench notification body within the bound'
  );
  await benchOnError('tab-1', 'sample', refusal, 'D:\\repo', connector, harness.effects, operational);
  assert(notifications.length === 1, 'expected malformed bench notification deduplication');
  const distinctRefusal = refusalForMalformedStatus(distinctStatusRead, visibleIdentity.target);
  await benchOnError('tab-1', 'sample', distinctRefusal, 'D:\\repo', connector, harness.effects, operational);
  assert(
    operational.gateKeys.get('Pair benched: sample') === distinctExpectedKey,
    `expected distinct benchOnError notifyOnce key ${distinctExpectedKey}`
  );
  assert(Number(notifications.length) === 2, 'expected a distinct malformed diagnostic notification');
  assert(
    notifications[1].body.includes(
      `diagnostic=${truncateCodePoints(distinctDiagnostic, MALFORMED_NOTIFICATION_VALUE_MAX_CODEPOINTS)}`
    ),
    'expected distinct malformed diagnostic to remain visible'
  );
}
