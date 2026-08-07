#!/usr/bin/env bun

import type { CommandRequest } from './command-boundaries';
import type { HerdrConnector } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { createHerdrConnector } from './herdr-connector';
import type { PairPane } from './pair-discovery';
import type { ObservedEnd } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { snapshotFixture } from './self-test-fixtures';
import { assert } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { connectorTestEffects, connectorTestPane } from './wake-host-self-test';

export async function runConnectorOverlapSelfTest(root: string): Promise<void> {
  const paneA = connectorTestPane('a');
  const paneB = connectorTestPane('b');
  let inFlight = 0;
  let maximum = 0;
  const execute = async (request: CommandRequest): Promise<CommandResult> => {
    if (request.args[1] === 'snapshot') return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
    if (request.args[1] === 'read') return { exitStatus: 0, stdout: '──────────\n❯\n──────────', stderr: '' };
    assert(
      request.command === 'herdr-fixture' && request.args[0] === 'agent' && request.args[1] === 'prompt',
      'expected prompt connector command'
    );
    inFlight += 1;
    maximum = Math.max(maximum, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 20));
    inFlight -= 1;
    return {
      exitStatus: 0,
      stdout: JSON.stringify({ id: 'fixture', result: { type: 'agent_info', agent: { agent_status: 'working' } } }),
      stderr: ''
    };
  };
  const connector = createHerdrConnector(
    root,
    connectorTestEffects(execute),
    createOperationalState(),
    1,
    'herdr-fixture'
  );
  await Promise.all([connector.submitPrompt(paneA, 'first'), connector.submitPrompt(paneB, 'second')]);
  assert(maximum === 2, `expected connector overlap, maximum in flight was ${maximum}`);
}

export async function runConnectorBinaryPathSelfTest(root: string): Promise<void> {
  const commands: string[] = [];
  const connector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      appendText: (): Promise<void> => Promise.resolve().then(() => undefined),
      execute: (request): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          commands.push(request.command);
          return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1,
    'C:\\Tools\\herdr-preview.exe'
  );
  await connector.snapshot();
  assert(
    commands.join('|') === 'C:\\Tools\\herdr-preview.exe',
    `expected connector to use injected Herdr binary path, got ${commands.join('|')}`
  );
}

export function connectorTestEffectDefaults(): Omit<ReturnType<typeof connectorTestEffects>, 'execute'> {
  return {
    appendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    log: (): void => undefined,
    warn: (): void => undefined,
    now: (): string => '2026-07-31T12:00:00.000Z',
    sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
    findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
  };
}

export async function observeDeliveredPrompt(
  connector: HerdrConnector,
  pane: PairPane,
  text: string
): Promise<ObservedEnd> {
  const pending = await connector.submitPrompt(pane, text);
  const started = await connector.observeStart(pending);
  assert(started.kind === 'started', `expected start observation to begin, got ${started.kind}`);
  const ended = await connector.observeEnd(started.started);
  assert(ended.kind === 'ended', `expected end observation to settle, got ${ended.kind}`);
  return ended.ended;
}
