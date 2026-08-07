#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { AgentStatus, CommandRequest } from './command-boundaries';
import { CommandExecutionError, asArray, asObject, required } from './command-boundaries';
import { decideTransportRetry } from './connector-contract';
import { connectorTestEffectDefaults, observeDeliveredPrompt } from './connector-overlap-self-test';
import { FailedDeliveryError, RawDeliveryAttemptError } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import type { JsonObject, RuntimeKind } from './driver-model';
import { createHerdrConnector } from './herdr-connector';
import { createNodeHostEffects } from './node-effects';
import { findTranscriptSource, resolveContextWindowSource } from './node-runtime';
import { createOperationalState } from './reconciliation-scheduler';
import { cloneFixture, fixtureSnapshotRecord, snapshotFixture } from './self-test-fixtures';
import { assert, assertRefusal, assertRejects, assertThrows } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { connectorTestEffects, connectorTestPane } from './wake-host-self-test';

export function connectorStatusFixtures() {
  const workingFixture = snapshotFixture();
  asObject(
    asArray(required(fixtureSnapshotRecord(workingFixture), 'agents', 'snapshot'), 'agents')[1],
    'agent'
  ).agent_status = 'working';
  const idleFixture = cloneFixture();
  asObject(
    asArray(required(fixtureSnapshotRecord(idleFixture), 'agents', 'snapshot'), 'agents')[1],
    'agent'
  ).agent_status = 'idle';
  return { idleFixture, workingFixture };
}

async function runRawConnectorFallbackSelfTest(root: string): Promise<void> {
  const paneB = connectorTestPane('b');
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const { idleFixture, workingFixture } = connectorStatusFixtures();
  const calls: string[] = [];
  let snapshotIndex = 0;
  const snapshots = [idleFixture, idleFixture, idleFixture, workingFixture, idleFixture];
  const execute = (request: CommandRequest): Promise<CommandResult> =>
    Promise.resolve().then(() => {
      calls.push(request.args.slice(0, 2).join(' '));
      if (request.args[1] === 'prompt') {
        throw new CommandExecutionError(
          request,
          'nonzero-exit',
          1,
          '',
          '{"error":{"code":"agent_not_ready","message":"agent is no longer the pane foreground process"}}',
          'Command failed'
        );
      }
      if (request.args[1] === 'snapshot') {
        const next = snapshots[Math.min(snapshotIndex++, snapshots.length - 1)];
        return { exitStatus: 0, stdout: JSON.stringify(next), stderr: '' };
      }
      if (request.args[1] === 'read') {
        return { exitStatus: 0, stdout: emptyComposer, stderr: '' };
      }
      return {
        exitStatus: 0,
        stdout: JSON.stringify({ id: 'fixture', result: { type: 'agent_info', agent: { agent_status: 'done' } } }),
        stderr: ''
      };
    });
  const connector = createHerdrConnector(root, connectorTestEffects(execute), createOperationalState(), 1);
  const fallbackEnded = await observeDeliveredPrompt(connector, paneB, 'text');
  assert(
    fallbackEnded.settledStatus === 'done' &&
      fallbackEnded.started.submission.channel === 'raw-pane' &&
      fallbackEnded.started.startEvidence.kind === 'pane-working' &&
      fallbackEnded.endEvidence.kind === 'working-settled',
    'expected raw-delivery fallback to produce a started-and-settled observation'
  );
  assert(
    calls.join('|') ===
      'api snapshot|pane read|agent prompt|api snapshot|pane read|api snapshot|pane read|pane send-text|pane send-keys|api snapshot|agent wait|api snapshot',
    `unexpected fallback command sequence ${calls.join('|')}`
  );
}

async function runConfirmationConnectorFallbackSelfTest(root: string): Promise<void> {
  const paneB = connectorTestPane('b');
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const { idleFixture, workingFixture } = connectorStatusFixtures();
  const confirmationCalls: string[] = [];
  let confirmationSnapshotIndex = 0;
  let confirmationReadCount = 0;
  const confirmationSnapshots = [idleFixture, idleFixture, idleFixture, workingFixture, idleFixture];
  const confirmation = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          confirmationCalls.push(request.args.slice(0, 2).join(' '));
          if (request.args[1] === 'prompt') {
            throw new CommandExecutionError(
              request,
              'nonzero-exit',
              1,
              '',
              '{"error":{"code":"agent_not_ready"}}',
              'Command failed'
            );
          }
          if (request.args[1] === 'snapshot') {
            const next = confirmationSnapshots[Math.min(confirmationSnapshotIndex++, confirmationSnapshots.length - 1)];
            return { exitStatus: 0, stdout: JSON.stringify(next), stderr: '' };
          }
          if (request.args[1] === 'read') {
            confirmationReadCount += 1;
            return { exitStatus: 0, stdout: emptyComposer, stderr: '' };
          }
          return {
            exitStatus: 0,
            stdout: JSON.stringify({
              id: 'fixture',
              result: {
                type: 'agent_info',
                agent: { agent_status: request.args.includes('working') ? 'working' : 'done' }
              }
            }),
            stderr: ''
          };
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1
  );
  const confirmedEnded = await observeDeliveredPrompt(confirmation, paneB, 'text');
  assert(confirmedEnded.settledStatus === 'done', 'expected confirmed raw delivery to settle');
  assert(
    confirmationCalls.filter((call) => call === 'pane send-text').length === 1,
    'expected raw text delivery exactly once'
  );
  assert(
    confirmationCalls.filter((call) => call === 'pane send-keys').length === 1,
    'expected exactly one fallback Enter'
  );
  assert(confirmationReadCount === 3, `expected primary failure and fallback pane reads, got ${confirmationReadCount}`);
}

function rawBoundaryFailureFixture(
  root: string,
  failedVerb: 'send-text' | 'send-keys'
): {
  calls: CommandRequest[];
  connector: ReturnType<typeof createHerdrConnector>;
  pane: ReturnType<typeof connectorTestPane>;
} {
  const pane = connectorTestPane('b');
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const stagedComposer = '────────────────────\n❯ text\n────────────────────\n';
  const { idleFixture } = connectorStatusFixtures();
  const calls: CommandRequest[] = [];
  let promptAttempts = 0;
  let readCount = 0;
  const connector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          calls.push(request);
          if (request.args[1] === 'prompt') {
            promptAttempts += 1;
            if (failedVerb === 'send-keys' && promptAttempts === 2)
              return {
                exitStatus: 0,
                stdout: JSON.stringify({ result: { agent: { agent_status: 'working' } } }),
                stderr: ''
              };
            throw new CommandExecutionError(
              request,
              'nonzero-exit',
              1,
              '',
              '{"error":{"code":"agent_not_ready"}}',
              'Command failed'
            );
          }
          if (request.args[1] === 'snapshot') return { exitStatus: 0, stdout: JSON.stringify(idleFixture), stderr: '' };
          if (request.args[1] === 'read') {
            readCount += 1;
            return { exitStatus: 0, stdout: readCount === 4 ? stagedComposer : emptyComposer, stderr: '' };
          }
          if (request.args[1] === failedVerb && (failedVerb === 'send-text' || request.args[3] === 'enter'))
            throw new CommandExecutionError(request, 'nonzero-exit', 1, 'raw stdout', 'raw stderr', 'Command failed');
          return { exitStatus: 0, stdout: '', stderr: '' };
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1
  );
  return { calls, connector, pane };
}

async function runRawBoundaryFailureCase(root: string, failedVerb: 'send-text' | 'send-keys'): Promise<void> {
  const { calls, connector, pane } = rawBoundaryFailureFixture(root, failedVerb);
  let rawFailure: RawDeliveryAttemptError | undefined;
  try {
    await connector.submitPrompt(pane, 'text');
  } catch (error) {
    if (error instanceof RawDeliveryAttemptError) rawFailure = error;
    else throw error;
  }
  assert(rawFailure !== undefined, `expected ${failedVerb} failure at the raw delivery boundary`);
  assert(
    JSON.stringify(rawFailure.delivery) ===
      JSON.stringify({
        kind: 'failed-delivery',
        paneId: 'pane-b',
        action: 'submit-prompt',
        staged:
          failedVerb === 'send-text'
            ? { kind: 'unconfirmed-raw-staging', body: 'text' }
            : { kind: 'raw-own-staging', body: 'text' },
        command: {
          operation: 'herdr',
          args:
            failedVerb === 'send-text'
              ? ['pane', 'send-text', 'pane-b', 'text']
              : ['pane', 'send-keys', 'pane-b', 'enter'],
          cwd: root,
          status: 1,
          stdout: 'raw stdout',
          stderr: 'raw stderr'
        }
      }),
    `expected complete ${failedVerb} failure evidence`
  );
  assert(
    calls.filter((request) => request.args[1] === 'send-text').length === 1 &&
      calls.filter((request) => request.args[1] === 'send-keys').length === (failedVerb === 'send-text' ? 0 : 1),
    `expected exactly-once ${failedVerb} failure commands`
  );
  assert(
    decideTransportRetry(0, rawFailure).kind === 'raise',
    'expected dispatch retry classification not to re-enter a committed raw delivery'
  );
  const recoveryStart = calls.length;
  if (failedVerb === 'send-keys') {
    const recovered = await connector.submitPrompt(pane, 'text');
    assert(recovered.submission.channel === 'agent-prompt', 'expected failed Enter claim to recover once');
    assert(
      calls
        .slice(recoveryStart)
        .map((request) => request.args.slice(0, 2).join(' '))
        .join('|') === 'api snapshot|pane read|pane send-keys|api snapshot|pane read|agent prompt',
      'expected failed Enter claim to clear, re-read empty, and submit once'
    );
    return;
  }
  await assertRejects(async (): Promise<void> => {
    await connector.submitPrompt(pane, 'text');
  }, 'Raw pane delivery refused');
  assert(
    calls
      .slice(recoveryStart)
      .map((request) => request.args.slice(0, 2).join(' '))
      .join('|') === 'api snapshot|pane read',
    'expected failed send-text not to create a recovery claim'
  );
}

async function runPostSendConnectorFailureSelfTest(root: string): Promise<void> {
  await runRawBoundaryFailureCase(root, 'send-text');
  await runRawBoundaryFailureCase(root, 'send-keys');
}

async function runLongTurnConnectorSelfTest(root: string): Promise<void> {
  const paneB = connectorTestPane('b');
  const { idleFixture, workingFixture } = connectorStatusFixtures();
  const timeoutError = (request: CommandRequest): CommandExecutionError =>
    new CommandExecutionError(
      request,
      'timeout',
      1,
      '',
      '{"error":{"code":"timeout","message":"timed out waiting for agent status"},"id":"cli:agent:wait"}',
      'Command failed'
    );
  const longTurnCalls: string[] = [];
  let snapshotCount = 0;
  const longTurnExecute = (request: CommandRequest): Promise<CommandResult> =>
    Promise.resolve().then(() => {
      longTurnCalls.push(request.args.slice(0, 2).join(' '));
      const settledCalls = longTurnCalls.filter((call) => call !== 'api snapshot').length;
      if (request.args[1] === 'prompt') {
        return {
          exitStatus: 0,
          stdout: JSON.stringify({ result: { agent: { agent_status: 'working' } } }),
          stderr: ''
        };
      }
      if (request.args[1] === 'snapshot') {
        return {
          exitStatus: 0,
          stdout: JSON.stringify(
            snapshotCount++ === 0 ? idleFixture : settledCalls < 4 ? workingFixture : snapshotFixture()
          ),
          stderr: ''
        };
      }
      if (request.args[1] === 'read')
        return { exitStatus: 0, stdout: '────────────────────\n❯\n────────────────────', stderr: '' };
      if (settledCalls < 3) throw timeoutError(request);
      return {
        exitStatus: 0,
        stdout: JSON.stringify({ id: 'fixture', result: { type: 'agent_info', agent: { agent_status: 'done' } } }),
        stderr: ''
      };
    });
  const longTurn = createHerdrConnector(root, connectorTestEffects(longTurnExecute), createOperationalState(), 1);
  const longTurnEnded = await observeDeliveredPrompt(longTurn, paneB, 'text');
  assert(longTurnEnded.settledStatus === 'done', 'expected long-turn prompt to keep waiting while the pane works');
  assert(
    longTurnCalls.join('|') ===
      'api snapshot|pane read|agent prompt|api snapshot|agent wait|api snapshot|agent wait|api snapshot',
    `unexpected long-turn command sequence ${longTurnCalls.join('|')}`
  );
}

async function runStalledConnectorSelfTest(root: string): Promise<void> {
  const paneA = connectorTestPane('a');
  const stalledCalls: string[] = [];
  const stalled = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          stalledCalls.push(request.args.slice(0, 2).join(' '));
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          if (request.args[1] === 'read')
            return { exitStatus: 0, stdout: '────────────────────\n❯\n────────────────────', stderr: '' };
          throw new CommandExecutionError(
            request,
            'nonzero-exit',
            1,
            '',
            '{"error":{"code":"agent_prompt_stalled","message":"agent prompt produced no observed state change within 5000 ms; status is idle and state_change_seq remained 1799"},"id":"cli:agent:prompt"}',
            'Command failed'
          );
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState()
  );
  let stalledError: FailedDeliveryError | undefined;
  try {
    await stalled.submitPrompt(paneA, '/clear');
  } catch (error) {
    if (error instanceof FailedDeliveryError) stalledError = error;
    else throw error;
  }
  assert(stalledError !== undefined, 'expected stalled prompt submission to raise a transport error');
  assert(
    JSON.stringify(stalledError.delivery) ===
      JSON.stringify({
        kind: 'failed-delivery',
        paneId: 'pane-a',
        action: 'submit-prompt',
        staged: { kind: 'empty-input' },
        command: {
          operation: 'herdr',
          args: ['agent', 'prompt', 'pane-a', '/clear', '--wait', '--until', 'working', '--timeout', '10000'],
          cwd: root,
          status: 1,
          stdout: '',
          stderr:
            '{"error":{"code":"agent_prompt_stalled","message":"agent prompt produced no observed state change within 5000 ms; status is idle and state_change_seq remained 1799"},"id":"cli:agent:prompt"}'
        }
      }),
    'expected complete structured stalled delivery evidence'
  );
  assert(
    decideTransportRetry(0, stalledError).kind === 'raise',
    'expected stalled prompt submission not to receive an implicit transport redelivery'
  );
  assert(
    stalledCalls.join('|') === 'api snapshot|pane read|agent prompt|api snapshot|pane read',
    `unexpected stalled-prompt command sequence ${stalledCalls.join('|')}`
  );
}

// Regression: pi never reports a working status, so agent_prompt_stalled after submission is the
// expected shape of a successful pi delivery, not a transport failure to bench.
async function runPiStalledDeliveredSelfTest(root: string): Promise<void> {
  const paneB = connectorTestPane('b');
  const piStalledCalls: string[] = [];
  const piStalled = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          piStalledCalls.push(request.args.slice(0, 2).join(' '));
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          if (request.args[1] === 'read')
            return { exitStatus: 0, stdout: '────────────────────\n❯\n────────────────────', stderr: '' };
          throw new CommandExecutionError(
            request,
            'nonzero-exit',
            1,
            '',
            '{"error":{"code":"agent_prompt_stalled","message":"agent prompt produced no observed state change within 5000 ms; status is idle and state_change_seq remained 54"},"id":"cli:agent:prompt"}',
            'Command failed'
          );
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState()
  );
  const delivered = await piStalled.submitPrompt(paneB, 'text');
  assert(
    delivered.kind === 'delivered-pending-start' && delivered.submission.channel === 'agent-prompt',
    'expected a stalled pi prompt to resolve as a committed agent-prompt delivery'
  );
  assert(
    piStalledCalls.join('|') === 'api snapshot|pane read|agent prompt|api snapshot|pane read',
    `unexpected pi stalled-prompt command sequence ${piStalledCalls.join('|')}`
  );
}

// Regression: a stalled wait can follow a committed submission (pane mid-compaction starts the
// turn after the wait deadline), so a pane observed working after the wait failure resolves as a
// delivery for the pending-start observation to verify, not a transport failure to bench.
async function runStalledWorkingPaneDeliveredSelfTest(root: string): Promise<void> {
  const paneA = connectorTestPane('a');
  const workingPaneA = snapshotFixture();
  asObject(
    asArray(required(fixtureSnapshotRecord(workingPaneA), 'agents', 'snapshot'), 'agents')[0],
    'agent'
  ).agent_status = 'working';
  const stalledWorkingCalls: string[] = [];
  let stalledWorkingSnapshots = 0;
  const stalledWorking = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          stalledWorkingCalls.push(request.args.slice(0, 2).join(' '));
          if (request.args[1] === 'snapshot')
            return {
              exitStatus: 0,
              stdout: JSON.stringify(stalledWorkingSnapshots++ === 0 ? snapshotFixture() : workingPaneA),
              stderr: ''
            };
          if (request.args[1] === 'read')
            return { exitStatus: 0, stdout: '────────────────────\n❯\n────────────────────', stderr: '' };
          throw new CommandExecutionError(
            request,
            'nonzero-exit',
            1,
            '',
            '{"error":{"code":"agent_prompt_stalled","message":"agent prompt produced no observed state change within 10000 ms"},"id":"cli:agent:prompt"}',
            'Command failed'
          );
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState()
  );
  const delivered = await stalledWorking.submitPrompt(paneA, 'text');
  assert(
    delivered.kind === 'delivered-pending-start' && delivered.submission.channel === 'agent-prompt',
    'expected a stalled prompt over a working pane to resolve as a committed agent-prompt delivery'
  );
  assert(
    stalledWorkingCalls.join('|') === 'api snapshot|pane read|agent prompt|api snapshot|pane read',
    `unexpected stalled working-pane command sequence ${stalledWorkingCalls.join('|')}`
  );
}

// Regression: a clear never produces a working turn, so a clear submission must use the bare
// agent prompt (no --wait --until working) and resolve on submission success.
async function runClearExpectationSelfTest(root: string): Promise<void> {
  const paneA = connectorTestPane('a');
  const clearArgs: string[][] = [];
  const clearConnector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          if (request.args[1] === 'read')
            return { exitStatus: 0, stdout: '────────────────────\n❯\n────────────────────', stderr: '' };
          if (request.args[1] === 'prompt') {
            clearArgs.push([...request.args]);
            return { exitStatus: 0, stdout: '', stderr: '' };
          }
          throw new CommandExecutionError(request, 'nonzero-exit', 1, '', '', 'Command failed');
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState()
  );
  const cleared = await clearConnector.submitPrompt(paneA, '/clear', undefined, undefined, 'clear');
  assert(
    cleared.kind === 'delivered-pending-start' &&
      clearArgs.length === 1 &&
      clearArgs[0].join(' ') === 'agent prompt pane-a /clear',
    `expected a bare no-wait agent prompt for the clear submission, got ${JSON.stringify(clearArgs)}`
  );
}

async function runRejectingConnectorSelfTest(root: string): Promise<void> {
  const paneB = connectorTestPane('b');
  const rejecting = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
          if (request.args[1] === 'read')
            return { exitStatus: 0, stdout: '────────────────────\n❯\n────────────────────', stderr: '' };
          throw new CommandExecutionError(request, 'nonzero-exit', 1, '', 'permission denied', 'Command failed');
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState()
  );
  await assertRejects(async () => {
    await rejecting.submitPrompt(paneB, 'text');
  }, 'permission denied');
}

export async function runConnectorFallbackSelfTest(root: string): Promise<void> {
  await runRawConnectorFallbackSelfTest(root);
  await runConfirmationConnectorFallbackSelfTest(root);
  await runPostSendConnectorFailureSelfTest(root);
  await runLongTurnConnectorSelfTest(root);
  await runStalledConnectorSelfTest(root);
  await runPiStalledDeliveredSelfTest(root);
  await runStalledWorkingPaneDeliveredSelfTest(root);
  await runClearExpectationSelfTest(root);
  await runRejectingConnectorSelfTest(root);
}

export function runContextWindowSelfTests(root: string): void {
  const home = path.join(root, 'context-home');
  fs.mkdirSync(path.join(home, '.pi', 'agent'), { recursive: true });
  fs.writeFileSync(
    path.join(home, '.pi', 'agent', 'models-store.json'),
    JSON.stringify({
      'openai-codex': { models: [{ id: 'gpt-5.6-sol', contextWindow: 272000 }] }
    }),
    'utf8'
  );
  assert(
    resolveContextWindowSource(home, 'pi', 'gpt-5.6-sol', 'pi-session') === 272000,
    'expected the pi window to come from models-store.json'
  );
  assertRefusal(() => resolveContextWindowSource(home, 'pi', 'missing-model', 'pi-session'), 'context-boundary');
  fs.mkdirSync(path.join(home, '.claude', 'context-window'), { recursive: true });
  fs.writeFileSync(
    path.join(home, '.claude', 'context-window', 'claude-session.json'),
    JSON.stringify({
      model: 'claude-fable-5',
      context_window_size: 1000000,
      used_percentage: 31,
      updated: 'fixture'
    }),
    'utf8'
  );
  assert(
    resolveContextWindowSource(home, 'claude', 'claude-fable-5', 'claude-session') === 1000000,
    'expected the claude window to come from the statusline sidecar'
  );
  assertRefusal(
    () => resolveContextWindowSource(home, 'claude', 'claude-fable-5', 'unreported-session'),
    'context-boundary'
  );
}

export async function runFilesystemBoundarySelfTests(root: string): Promise<void> {
  assertThrows(() => findTranscriptSource(root, 'claude', 'missing'), 'missing transcript root');
  fs.mkdirSync(path.join(root, '.claude', 'projects'), { recursive: true });
  assert(findTranscriptSource(root, 'claude', 'missing') === undefined, 'expected a missing session transcript source');
  const pairPath = path.join(root, 'atomic', 'pair.yaml');
  const effects = createNodeHostEffects(path.join(root, 'socket'), root, 'workspace-1');
  await effects.writeTextAtomic(pairPath, 'a: fixture\n');
  assert(fs.readFileSync(pairPath, 'utf8') === 'a: fixture\n', 'expected atomic pair.yaml content');
  assert(fs.readdirSync(path.dirname(pairPath)).join('|') === 'pair.yaml', 'expected no pair.yaml temporary sibling');
}

export interface SnapshotPairFixture {
  record: JsonObject;
  tabId: string;
  label: string;
  left: { paneId: string; runtime: RuntimeKind };
  right: { paneId: string; runtime: RuntimeKind; status: AgentStatus };
}
