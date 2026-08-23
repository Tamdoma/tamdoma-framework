#!/usr/bin/env bun

import { CommandExecutionError, type CommandRequest } from './command-boundaries';
import { connectorStatusFixtures } from './connector-boundary-self-test-fixtures';
import type { CommandResult } from './diagnostics-rendering';
import { createHerdrConnector } from './herdr-connector';
import { createOperationalState } from './reconciliation-scheduler';
import { assert, assertRejects } from './test-harness';
import { connectorTestEffects, connectorTestPane } from './wake-host-self-test';

// A transport failure that leaves the driver's own prompt staged must be completable from the
// claim alone: the composer still holding exactly that text is submitted, a composer holding
// anything else is refused, and the claim is spent by the submission that used it.
export async function runStagedDeliveryCompletionSelfTest(root: string): Promise<void> {
  const { idleFixture } = connectorStatusFixtures();
  const emptyComposer = '────────────────────\n❯\n────────────────────';
  const stagedComposer = '────────────────────\n❯ text\n────────────────────';
  const foreignComposer = '────────────────────\n❯ operator typed this\n────────────────────';
  const calls: CommandRequest[] = [];
  const reads = [emptyComposer, stagedComposer, foreignComposer, stagedComposer];
  const effects = connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
    Promise.resolve().then(() => {
      calls.push(request);
      if (request.args[1] === 'snapshot') return { exitStatus: 0, stdout: JSON.stringify(idleFixture), stderr: '' };
      if (request.args[1] === 'read') return { exitStatus: 0, stdout: reads.shift() ?? stagedComposer, stderr: '' };
      if (request.args[1] === 'send-keys') return { exitStatus: 0, stdout: '', stderr: '' };
      throw new CommandExecutionError(request, 'nonzero-exit', 1, '', '{"code":"agent_prompt_stalled"}', 'failed');
    })
  );
  const connector = createHerdrConnector(root, effects, createOperationalState(), 1);
  const pane = connectorTestPane('b');
  await assertRejects(
    () =>
      connector
        .submitPrompt(pane, 'text', { narration: { pair: 'pair', slot: 'b', target: 'pair:b', action: 'action-a' } })
        .then(() => undefined),
    'failed-delivery'
  );
  const sendKeyCalls = (): readonly string[] =>
    calls.filter((request) => request.args[1] === 'send-keys').map((request) => request.args.join(' '));
  const mismatch = await connector.completeStagedDelivery(pane);
  assert(
    mismatch.kind === 'surface-mismatch' && mismatch.reason === 'staged-text-differs' && sendKeyCalls().length === 0,
    `expected a changed composer to refuse staged completion, got ${JSON.stringify(mismatch)}`
  );
  const submitted = await connector.completeStagedDelivery(pane);
  assert(
    submitted.kind === 'submitted' && submitted.action === 'action-a',
    `expected the staged claim to complete its own delivery, got ${JSON.stringify(submitted)}`
  );
  assert(
    sendKeyCalls().join('|') === `pane send-keys ${pane.paneId} enter`,
    `expected exactly one submitting Enter, got ${sendKeyCalls().join('|')}`
  );
  const spent = await connector.completeStagedDelivery(pane);
  assert(
    spent.kind === 'no-claim' && sendKeyCalls().length === 1,
    `expected a completed claim to be spent, got ${JSON.stringify(spent)}`
  );
}
