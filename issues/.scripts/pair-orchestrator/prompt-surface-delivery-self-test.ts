#!/usr/bin/env bun

import type { CommandRequest } from './command-boundaries';
import { CommandExecutionError } from './command-boundaries';
import { connectorStatusFixtures } from './connector-boundary-self-test-fixtures';
import type { HerdrConnector } from './connector-contract';
import { executeMalformedPostClear, type MalformedPostClearFixture } from './delivery-self-test-fixtures';
import { FailedDeliveryError } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { createHerdrConnector } from './herdr-connector';
import { createOperationalState } from './reconciliation-scheduler';
import { cloneFixture, fixtureSnapshotRecord } from './self-test-fixtures';
import { assert, assertRejects } from './test-harness';
import { connectorTestEffects, connectorTestPane } from './wake-host-self-test';

export async function runPromptSurfaceSelfTest(root: string): Promise<void> {
  const paneB = connectorTestPane('b');
  const { idleFixture } = connectorStatusFixtures();
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const stagedComposer = '────────────────────\n❯ > quoted\r\nline   \n────────────────────\n';
  const calls: CommandRequest[] = [];
  const state = { reads: [emptyComposer, stagedComposer, stagedComposer, emptyComposer], failNextPrompt: true };
  const execute = (request: CommandRequest): Promise<CommandResult> =>
    Promise.resolve().then(() => {
      calls.push(request);
      if (request.args[1] === 'snapshot') return { exitStatus: 0, stdout: JSON.stringify(idleFixture), stderr: '' };
      if (request.args[1] === 'read')
        return { exitStatus: 0, stdout: state.reads.shift() ?? emptyComposer, stderr: '' };
      if (request.args[1] === 'prompt' && state.failNextPrompt) {
        state.failNextPrompt = false;
        throw new CommandExecutionError(
          request,
          'nonzero-exit',
          1,
          '',
          '{"error":{"code":"agent_prompt_stalled"}}',
          'Command failed'
        );
      }
      return {
        exitStatus: 0,
        stdout: JSON.stringify({ result: { agent: { agent_status: 'working' } } }),
        stderr: ''
      };
    });
  const connector = createHerdrConnector(root, connectorTestEffects(execute), createOperationalState(), 1);
  await assertRejects(async (): Promise<void> => {
    await connector.submitPrompt(paneB, '> quoted\r\nline  ');
  }, 'failed-delivery');
  const recovered = await connector.submitPrompt(paneB, '> quoted\r\nline  ');
  assert(recovered.submission.channel === 'agent-prompt', 'expected recovered staging to use agent prompt');
  assert(
    calls.map((request) => request.args.slice(0, 2).join(' ')).join('|') ===
      'api snapshot|pane read|agent prompt|api snapshot|pane read|api snapshot|pane read|pane send-keys|api snapshot|pane read|agent prompt',
    'expected failed prompt claim followed by clear, re-read, and one prompt ordering'
  );
  assert(
    JSON.stringify(calls[7].args) === JSON.stringify(['pane', 'send-keys', 'pane-b', 'ctrl+u']),
    'expected exact composer clear argv'
  );
  assert(
    JSON.stringify(calls[10].args) ===
      JSON.stringify([
        'agent',
        'prompt',
        'pane-b',
        '> quoted\r\nline  ',
        '--wait',
        '--until',
        'working',
        '--timeout',
        '10000'
      ]),
    'expected exact recovered prompt argv'
  );

  await runPromptSurfaceRefusalSelfTest(connector, paneB, calls, state);
}

export async function runPromptSurfaceClearFailureSelfTest(root: string): Promise<void> {
  const pane = connectorTestPane('b');
  const { idleFixture } = connectorStatusFixtures();
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const stagedComposer = '────────────────────\n❯ text\n────────────────────\n';
  const calls: CommandRequest[] = [];
  const reads = [emptyComposer, stagedComposer, stagedComposer, stagedComposer];
  let firstPrompt = true;
  const connector = createHerdrConnector(
    root,
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        calls.push(request);
        if (request.args[1] === 'snapshot') return { exitStatus: 0, stdout: JSON.stringify(idleFixture), stderr: '' };
        if (request.args[1] === 'read') return { exitStatus: 0, stdout: reads.shift() ?? stagedComposer, stderr: '' };
        if (request.args[1] === 'prompt' && firstPrompt) {
          firstPrompt = false;
          throw new CommandExecutionError(
            request,
            'nonzero-exit',
            1,
            '',
            '{"error":{"code":"agent_prompt_stalled"}}',
            'Command failed'
          );
        }
        if (request.args[1] === 'send-keys' && request.args[3] === 'ctrl+u')
          throw new CommandExecutionError(request, 'nonzero-exit', 1, 'clear stdout', 'clear stderr', 'Command failed');
        throw new Error(`Unexpected recovery clear fixture command ${request.args.join(' ')}`);
      })
    ),
    createOperationalState(),
    1
  );
  await assertRejects(() => connector.submitPrompt(pane, 'text').then(() => undefined), 'failed-delivery');
  let failure: FailedDeliveryError | undefined;
  try {
    await connector.submitPrompt(pane, 'text');
  } catch (error) {
    if (error instanceof FailedDeliveryError) failure = error;
    else throw error;
  }
  assert(failure !== undefined, 'expected failed exact-own clear to retain a delivery boundary');
  assert(
    failure.delivery.paneId === pane.paneId &&
      failure.delivery.action === 'submit-prompt' &&
      failure.delivery.staged.kind === 'prompt-own-staging' &&
      failure.delivery.command.args.join('|') === 'pane|send-keys|pane-b|ctrl+u' &&
      failure.delivery.command.status === 1 &&
      failure.delivery.command.stdout === 'clear stdout' &&
      failure.delivery.command.stderr === 'clear stderr',
    'expected complete failed-clear pane, action, staged, and command evidence'
  );
  assert(
    calls.filter((request) => request.args[1] === 'prompt').length === 1,
    'expected no prompt submission after the recovery clear failed'
  );
}

export async function runMalformedPostClearSurfaceSelfTest(
  root: string,
  malformed: 'pane-list' | 'snapshot'
): Promise<void> {
  const pane = connectorTestPane('b');
  const { idleFixture } = connectorStatusFixtures();
  const invisibleFixture = cloneFixture();
  fixtureSnapshotRecord(invisibleFixture).agents = [];
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const fixture: MalformedPostClearFixture = {
    calls: [],
    emptyComposer,
    malformed,
    malformedOutput: `malformed-${malformed}`,
    reads: [
      emptyComposer,
      '────────────────────\n❯ text\n────────────────────\n',
      '────────────────────\n❯ text\n────────────────────\n',
      emptyComposer
    ],
    snapshots: { beforeClear: JSON.stringify(idleFixture), afterClear: JSON.stringify(invisibleFixture) },
    clearCompleted: false,
    firstPrompt: true
  };
  const connector = createHerdrConnector(
    root,
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      executeMalformedPostClear(fixture, request)
    ),
    createOperationalState(),
    1
  );
  await assertRejects(() => connector.submitPrompt(pane, 'text').then(() => undefined), 'failed-delivery');
  let failure: FailedDeliveryError | undefined;
  try {
    await connector.submitPrompt(pane, 'text');
  } catch (error) {
    if (error instanceof FailedDeliveryError) failure = error;
    else throw error;
  }
  const expectedArgs = malformed === 'snapshot' ? 'api|snapshot' : 'pane|list';
  assert(
    failure?.delivery.staged.kind === 'surface-read-failure' &&
      failure.delivery.command.args.join('|') === expectedArgs &&
      failure.delivery.command.status === 0 &&
      failure.delivery.command.stdout === fixture.malformedOutput &&
      failure.delivery.command.stderr === '',
    `expected malformed ${malformed} output to retain complete post-clear read evidence`
  );
  assert(
    fixture.calls.filter((request) => request.args[1] === 'prompt').length === 1,
    `expected no prompt submission after malformed post-clear ${malformed} output`
  );
}

async function runPromptSurfaceRefusalSelfTest(
  connector: HerdrConnector,
  pane: ReturnType<typeof connectorTestPane>,
  calls: CommandRequest[],
  state: { reads: string[]; failNextPrompt: boolean }
): Promise<void> {
  const refusalBodies = [
    '────────────────────\n❯ > quoted\nforeign tail\n────────────────────\n',
    'shell output without a composer',
    '────────────────────\n❯ text\n----------\nrest\n────────────────────\n'
  ];
  for (const body of refusalBodies) {
    calls.length = 0;
    state.reads = [body];
    await assertRejects(async (): Promise<void> => {
      await connector.submitPrompt(pane, 'text\n----------\nrest');
    }, 'Raw pane delivery refused');
    assert(
      calls.every(
        (request) =>
          !(
            (request.args[0] === 'agent' && request.args[1] === 'prompt') ||
            (request.args[0] === 'pane' && request.args[1] === 'send-keys')
          )
      ),
      'expected ambiguous or foreign surface not to clear or submit'
    );
  }

  for (const leading of ['> leading', '❯ leading']) {
    calls.length = 0;
    const rendered = `────────────────────\n❯ ${leading}\n────────────────────\n`;
    state.reads = [
      '────────────────────\n❯\n────────────────────\n',
      rendered,
      rendered,
      '────────────────────\n❯\n────────────────────\n'
    ];
    state.failNextPrompt = true;
    await assertRejects(async (): Promise<void> => {
      await connector.submitPrompt(pane, ` ${leading}\r\n`);
    }, 'failed-delivery');
    await connector.submitPrompt(pane, ` ${leading}\r\n`);
    assert(
      calls.filter((request) => request.args[0] === 'agent' && request.args[1] === 'prompt').length === 2,
      `expected leading marker payload ${leading} to fail once and recover once`
    );
  }
}
