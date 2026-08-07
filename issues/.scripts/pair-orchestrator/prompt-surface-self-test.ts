#!/usr/bin/env bun

import type { DeliveredPendingStart } from './adoption-lock-policy';
import type {
  AgentStatus,
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  SessionSnapshot
} from './command-boundaries';
import { CommandExecutionError, asArray, asObject, required } from './command-boundaries';
import { connectorStatusFixtures } from './connector-boundary-self-test';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { classifyPromptSurface, stripFaintGhostText } from './connector-contract';
import type { DMergeIterationHarness } from './delivery-repair-self-test';
import { executeMalformedPostClear, type MalformedPostClearFixture } from './delivery-self-test-fixtures';
import { FailedDeliveryError } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { dMergeCapture, dMergeStatus } from './discovery-isolation-self-test';
import type { RuntimeKind } from './driver-model';
import { createHerdrConnector } from './herdr-connector';
import { discoverPairs, parseSnapshotEnvelope } from './pair-discovery';
import type { StartedDelivery } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import {
  cloneFixture,
  completeArtifactSources,
  fixtureSnapshotRecord,
  snapshotFixture,
  targetFixture,
  templateConfig,
  transcriptFixtures
} from './self-test-fixtures';
import type { MergeReconcileRead } from './session-lock';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, assertRejects, createTestConnector } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { connectorTestEffects, connectorTestPane } from './wake-host-self-test';

interface DMergeFixtureState {
  landed: boolean;
  reconcileIndex: number;
}

function createDMergeConnector(notifications: string[]): HerdrConnector {
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => {
        throw new Error('D-merge reconciliation must not read layout');
      }),
    readPane: (): Promise<string> => Promise.resolve().then(() => ''),
    sendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new Error('D-merge reconciliation must not send pane text');
      }),
    sendKeys: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new Error('D-merge reconciliation must not send pane keys');
      }),
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        notifications.push(`${title}|${body}`);
      })
  });
}

export function createDMergeIterationHarness(
  reconciliations: readonly MergeReconcileRead[],
  initialLanded = false
): DMergeIterationHarness {
  const pair = discoverPairs(parseSnapshotEnvelope(JSON.stringify(snapshotFixture())), 'D:\\repo', 'workspace-1')[0];
  const target = targetFixture('D-merge');
  const commands: string[] = [];
  const notifications: string[] = [];
  const logs: string[] = [];
  const state: DMergeFixtureState = { landed: initialLanded, reconcileIndex: 0 };
  const execute = (request: CommandRequest): Promise<CommandResult> =>
    Promise.resolve().then(() => {
      commands.push([request.command, ...request.args].join(' '));
      if (request.command === 'git') {
        return request.args.includes('worktree')
          ? { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' }
          : { exitStatus: 0, stdout: `${'ab'.repeat(20)}\n`, stderr: '' };
      }
      if (request.args.includes('phase')) {
        return { exitStatus: 0, stdout: JSON.stringify(target), stderr: '' };
      }
      if (request.args.includes('status-read')) {
        const status = dMergeStatus(state.landed);
        const wireStatus = Object.fromEntries(Object.entries(status).filter(([key]) => key !== 'kind'));
        return {
          exitStatus: 0,
          stdout: JSON.stringify({
            slug: 'sample',
            phase: 'D-merge',
            runStatusFilePath: 'issues/open/series/01-sample/01p-sample/run-status.yaml',
            statusState: 'present',
            status: wireStatus,
            terminalSentence: state.landed
              ? 'Next step: Merge landed — finalization pending; run merge-issue.'
              : 'Next step: Run merge-issue to merge and clean up the issue.'
          }),
          stderr: ''
        };
      }
      if (request.args.includes('reconcile-merge')) {
        const reconciliation = reconciliations[Math.min(state.reconcileIndex, reconciliations.length - 1)];
        state.reconcileIndex += 1;
        if (reconciliation.outcome === 'recorded') state.landed = true;
        return { exitStatus: 0, stdout: JSON.stringify(reconciliation.raw), stderr: '' };
      }
      throw new Error(`unexpected D-merge fixture command ${JSON.stringify(request)}`);
    });
  const connector = createDMergeConnector(notifications);
  const effects: HostEffects = {
    ...createRunIterationHarness().effects,
    execute,
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => (filePath.endsWith('.md') ? completeArtifactSources().implementationPlan : '')),
    fileExists: (filePath: string): Promise<boolean> => Promise.resolve().then(() => filePath.endsWith('.md')),
    log: (message: string): void => {
      logs.push(message);
    }
  };
  return {
    config: templateConfig(),
    effects,
    operational: createOperationalState(),
    adopted: {
      pair,
      target,
      status: dMergeCapture(pair, target, initialLanded).statusRead,
      pairPath: 'D:\\repo\\issues\\open\\series\\pair.yaml',
      released: false,
      identitySource: 'snapshot'
    },
    commands,
    notifications,
    logs,
    reconcileCalls: (): number => state.reconcileIndex,
    connector
  };
}

export function retryableTransportError(paneId: string, attempt: number): CommandExecutionError {
  return new CommandExecutionError(
    { command: 'herdr', args: ['agent', 'prompt', paneId, `attempt-${attempt}`], cwd: 'D:\\repo', timeoutMs: 1 },
    'nonzero-exit',
    1,
    '',
    `transport failed for ${paneId}`,
    'Command failed'
  );
}

export function transcriptStartedDeliveryFixture(pending: DeliveredPendingStart): StartedDelivery {
  return {
    kind: 'started',
    submission: pending.submission,
    startEvidence: {
      kind: 'transcript-turn',
      turn: { sourcePath: `${pending.submission.pane.runtime}.jsonl`, userLine: 1 }
    }
  };
}

export function promptSurfaceSnapshot(status: AgentStatus): SessionSnapshot {
  const fixture = cloneFixture();
  asObject(asArray(required(fixtureSnapshotRecord(fixture), 'agents', 'snapshot'), 'agents')[1], 'agent').agent_status =
    status;
  return parseSnapshotEnvelope(JSON.stringify(fixture));
}

export function transcriptStartFixture(
  runtime: RuntimeKind,
  prompt: string
): { baseline: TranscriptSource; appended: TranscriptSource } {
  if (runtime === 'claude') {
    const baseline = transcriptFixtures().claude;
    const appended = `${baseline}\n${JSON.stringify({
      type: 'user',
      sessionId: 'claude-session',
      message: { role: 'user', content: prompt }
    })}`;
    return {
      baseline: { sourcePath: 'claude.jsonl', raw: baseline },
      appended: { sourcePath: 'claude.jsonl', raw: appended }
    };
  }
  const baseline = transcriptFixtures().pi;
  const appended = `${baseline}\n${JSON.stringify({
    type: 'message',
    message: { role: 'user', content: [{ type: 'text', text: prompt }] }
  })}`;
  return {
    baseline: { sourcePath: 'pi.jsonl', raw: baseline },
    appended: { sourcePath: 'pi.jsonl', raw: appended }
  };
}

async function runPromptSurfaceSelfTest(root: string): Promise<void> {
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

async function runPromptSurfaceClearFailureSelfTest(root: string): Promise<void> {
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

async function runMalformedPostClearSurfaceSelfTest(root: string, malformed: 'pane-list' | 'snapshot'): Promise<void> {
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

export async function runPromptSurfaceSelfTests(): Promise<void> {
  await runPromptSurfaceSelfTest('D:\repo');
  await runPromptSurfaceClearFailureSelfTest('D:\repo');
  await runMalformedPostClearSurfaceSelfTest('D:\repo', 'snapshot');
  await runMalformedPostClearSurfaceSelfTest('D:\repo', 'pane-list');
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const occupiedComposer = '────────────────────\n❯ occupied prompt\n────────────────────\n';
  const idleSnapshot = promptSurfaceSnapshot('idle');
  const workingSnapshot = promptSurfaceSnapshot('working');
  const empty = classifyPromptSurface(idleSnapshot, 'pane-b', emptyComposer);
  assert(empty.kind === 'empty-input', `expected empty input classification, got ${empty.kind}`);
  const occupied = classifyPromptSurface(idleSnapshot, 'pane-b', occupiedComposer);
  assert(
    occupied.kind === 'occupied-input' && occupied.body === 'occupied prompt',
    'expected occupied input classification'
  );
  const unsettled = classifyPromptSurface(workingSnapshot, 'pane-b', emptyComposer);
  assert(
    unsettled.kind === 'non-input' && unsettled.reason === 'unsettled-pane',
    'expected working panes to fail closed as non-input'
  );
  const unknown = classifyPromptSurface(idleSnapshot, 'pane-b', 'settled output only');
  assert(
    unknown.kind === 'non-input' && unknown.reason === 'unrecognized-surface',
    'expected unrecognized settled text to fail closed as non-input'
  );

  // Captured from a live Claude Code pane: the history autosuggest renders as SGR-faint
  // ghost text after the prompt marker while the surrounding chrome uses truecolor SGR.
  const ESCAPE = '\u001b';
  const divider = `${ESCAPE}[0m${ESCAPE}[38;2;136;136;136m${'─'.repeat(20)}${ESCAPE}[0m`;
  const ghostComposer = [
    divider,
    `❯ ${ESCAPE}[2m/merge-issue issues/open/watchdog-status-quarantine${ESCAPE}[0m`,
    divider,
    ''
  ].join('\n');
  const ghost = classifyPromptSurface(idleSnapshot, 'pane-b', stripFaintGhostText(ghostComposer));
  assert(ghost.kind === 'empty-input', 'expected faint autosuggest ghost text to classify as empty input');
  const styledStaged = classifyPromptSurface(
    idleSnapshot,
    'pane-b',
    stripFaintGhostText(ghostComposer.replace(`${ESCAPE}[2m/merge-issue`, `${ESCAPE}[38;2;177;185;249m/merge-issue`))
  );
  assert(
    styledStaged.kind === 'occupied-input' &&
      styledStaged.body === '/merge-issue issues/open/watchdog-status-quarantine',
    'expected non-faint styled composer text to remain staged evidence'
  );
  assert(
    stripFaintGhostText(`${ESCAPE}[38;2;2;2;2mkeep${ESCAPE}[0m ${ESCAPE}[2mdrop${ESCAPE}[22mkept`) === 'keep kept',
    'expected faint stripping to honor extended color argument parsing and 22-reset'
  );
  assert(
    stripFaintGhostText('plain text without escapes') === 'plain text without escapes',
    'expected plain-text reads to pass through the ghost strip unchanged'
  );

  const root = 'D:\\repo';
  const refusedCalls: string[] = [];
  const refusingConnector = createHerdrConnector(
    root,
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        refusedCalls.push(request.args.slice(0, 2).join(' '));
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
        if (request.args[1] === 'snapshot')
          return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
        if (request.args[1] === 'read') return { exitStatus: 0, stdout: occupiedComposer, stderr: '' };
        throw new Error(`Unexpected fail-closed fallback command ${request.args.join(' ')}`);
      })
    ),
    createOperationalState(),
    1
  );
  await assertRejects(async (): Promise<void> => {
    await refusingConnector.submitPrompt(connectorTestPane('b'), 'text');
  }, 'Raw pane delivery refused on a non-empty or non-input surface');
  assert(
    !refusedCalls.includes('pane send-text') && !refusedCalls.includes('pane send-keys'),
    'expected fail-closed raw fallback refusal before any typing'
  );

  // A faint autosuggest ghost in the composer must not hold delivery: the surface read
  // requests ANSI so stripFaintGhostText can drop it, letting the raw fallback proceed.
  const ghostCalls: string[] = [];
  const ghostReadFormats: string[] = [];
  const ghostConnector = createHerdrConnector(
    root,
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        ghostCalls.push(request.args.slice(0, 2).join(' '));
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
        if (request.args[1] === 'snapshot')
          return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
        if (request.args[1] === 'read') {
          const source = request.args[request.args.indexOf('--source') + 1] ?? 'missing';
          const format = request.args[request.args.indexOf('--format') + 1] ?? 'missing';
          ghostReadFormats.push(`${source}/${format}`);
          return { exitStatus: 0, stdout: ghostComposer, stderr: '' };
        }
        if (request.args[1] === 'send-text' || request.args[1] === 'send-keys')
          return { exitStatus: 0, stdout: '', stderr: '' };
        throw new Error(`Unexpected ghost-surface command ${request.args.join(' ')}`);
      })
    ),
    createOperationalState(),
    1
  );
  const ghostDelivery = await ghostConnector.submitPrompt(connectorTestPane('b'), 'text');
  assert(
    ghostDelivery.kind === 'delivered-pending-start' && ghostDelivery.submission.channel === 'raw-pane',
    'expected raw fallback delivery over a ghost-only composer'
  );
  assert(
    ghostReadFormats.length > 0 && ghostReadFormats.every((read) => read === 'visible/ansi'),
    'expected every prompt-surface pane read to request the visible viewport in ANSI format for ghost stripping'
  );
  assert(
    ghostCalls.includes('pane send-text') && ghostCalls.includes('pane send-keys'),
    'expected ghost text to classify as empty input instead of holding delivery'
  );
}
