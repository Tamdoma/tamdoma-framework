#!/usr/bin/env bun

import type { CommandRequest } from './command-boundaries';
import type { DiscoveredPair } from './pair-discovery';
import { paneStatusTitle, stampPaneRunStatus } from './pane-status-stamp';
import {
  openedBlockFixture,
  requestMatches,
  resolvedBlockFixture,
  statusFixture,
  statusFixtureV3,
  testPane
} from './self-test-fixtures';
import { assert } from './test-harness';

const NOW_ISO = '2026-08-23T06:30:09.268Z';

function pairFixture(): DiscoveredPair {
  return {
    tabId: 'tab',
    workspaceId: 'workspace',
    label: 'issue-slug',
    repoRoot: '/repo',
    protocol: 1,
    version: 'test',
    slots: { a: testPane('claude'), b: testPane('pi') }
  };
}

function assertTitles(): void {
  const plain = paneStatusTitle({ phase: 'I-ready', status: statusFixture('implementation.execute') }, NOW_ISO);
  assert(plain === 'I-ready implementation.execute @06:30Z', `expected plain title, got ${plain}`);
  const blocked = paneStatusTitle(
    {
      phase: 'I-ready',
      status: statusFixtureV3('implementation.execute', [
        openedBlockFixture(
          'block-open',
          { kind: 'plan-amendment', route_target: 'implementation' },
          'implementation.execute',
          'b'
        )
      ])
    },
    NOW_ISO
  );
  assert(
    blocked === 'I-ready implementation.execute BLOCKED plan-amendment@b @06:30Z',
    `expected blocked title, got ${blocked}`
  );
  const resolved = paneStatusTitle(
    {
      phase: 'I-ready',
      status: statusFixtureV3('implementation.synthesize', [
        openedBlockFixture(
          'block-done',
          { kind: 'plan-amendment', route_target: 'implementation' },
          'implementation.execute',
          'b'
        ),
        resolvedBlockFixture('block-done', 'implementation.synthesize', 'implementation-plan-amended', 'b')
      ])
    },
    NOW_ISO
  );
  assert(
    resolved === 'I-ready implementation.synthesize @06:30Z',
    `expected resolved ledger to drop the blocked suffix, got ${resolved}`
  );
}

async function assertStampRequests(): Promise<void> {
  const requests: CommandRequest[] = [];
  const warnings: string[] = [];
  const runtime = {
    effects: {
      execute: (request: CommandRequest) => {
        requests.push(request);
        return Promise.resolve({ exitStatus: requests.length === 1 ? 0 : 7, stdout: '', stderr: 'stamp refused' });
      },
      warn: (message: string) => {
        warnings.push(message);
      },
      now: () => NOW_ISO
    },
    options: { execRoot: '/repo' }
  };
  await stampPaneRunStatus(
    runtime,
    { phase: 'I-ready', status: statusFixture('implementation.execute'), pair: pairFixture() },
    'herdr-test'
  );
  assert(requests.length === 2, `expected one stamp per pane, got ${requests.length}`);
  const [first, second] = requests;
  assert(first.command === 'herdr-test' && first.args[2] === 'claude-pane', 'expected slot a stamped first');
  assert(second.args[2] === 'pi-pane', 'expected slot b stamped second');
  assert(
    requestMatches(first, 'herdr-test', [
      'pane',
      'report-metadata',
      '--source',
      'pair-orchestrator',
      'I-ready implementation.execute @06:30Z',
      '--seq',
      String(Date.parse(NOW_ISO)),
      '--ttl-ms'
    ]),
    `expected a display-only metadata stamp, got ${JSON.stringify(first.args)}`
  );
  assert(
    warnings.length === 1 && warnings[0].includes('pane-status-stamp-failed') && warnings[0].includes('stamp refused'),
    `expected the failed stamp to warn and continue, got ${JSON.stringify(warnings)}`
  );
}

async function assertThrowingExecuteWarns(): Promise<void> {
  const warnings: string[] = [];
  await stampPaneRunStatus(
    {
      effects: {
        execute: () => Promise.reject(new Error('unexpected fixture command')),
        warn: (message: string) => {
          warnings.push(message);
        },
        now: () => NOW_ISO
      },
      options: { execRoot: '/repo' }
    },
    { phase: 'I-ready', status: statusFixture('implementation.execute'), pair: pairFixture() },
    'herdr-test'
  );
  assert(
    warnings.length === 2 && warnings.every((entry) => entry.includes('unexpected fixture command')),
    `expected a throwing execute to warn per pane without stalling dispatch, got ${JSON.stringify(warnings)}`
  );
}

export async function runPaneStatusStampSelfTests(): Promise<void> {
  assertTitles();
  await assertStampRequests();
  await assertThrowingExecuteWarns();
}
