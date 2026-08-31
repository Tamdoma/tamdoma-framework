#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget, IssuesOrchestrator } from '../lifecycle';
import { RUN_STATUS_PROTOCOL } from '../lifecycle';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import { CommandExecutionError, asArray, required, type CommandRequest } from './command-boundaries';
import { type SnapshotPairFixture } from './connector-boundary-self-test';
import { connectorStatusFixtures } from './connector-boundary-self-test-fixtures';
import type { HerdrConnector, HostEffects } from './connector-contract';
import {
  bareAgentPromptArguments,
  classifyAgentPromptError,
  normalizePendingPayload,
  settledAgentPromptArguments,
  workingAgentPromptArguments,
  workingAgentPromptResultFailure
} from './delivery-contract';
import { FailedDeliveryError } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { createHerdrConnector } from './herdr-connector';
import { baseArtifactByPath, piTranscriptFixture } from './historical-bootstrap-fixtures';
import { emptyComposerFixture } from './pair-binding-self-test';
import type { DiscoveredPair } from './pair-discovery';
import type { AdoptedPair } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import type { DriveAction } from './reducer-model';
import { statusFixture, targetFixture, templateConfig } from './self-test-fixtures';
import type { RunIterationHarness } from './snapshot-self-test';
import { assert, assertRejects, createTestConnector, dispatchFixtureAttempt } from './test-harness';
import { runStagedDeliveryCompletionSelfTest } from './staged-delivery-completion-self-test';
import { connectorTestEffects, connectorTestPane } from './wake-host-self-test';

export function appendSnapshotPair(fixture: SnapshotPairFixture): void {
  const { record, tabId, label, left, right } = fixture;
  asArray(required(record, 'agents', 'snapshot'), 'agents').push(
    {
      agent: left.runtime,
      agent_session: { value: `${left.runtime}-session` },
      agent_status: 'idle',
      cwd: 'D:\\repo\\',
      pane_id: left.paneId,
      tab_id: tabId,
      workspace_id: 'workspace-1',
      revision: 100,
      state_change_seq: 200
    },
    {
      agent: right.runtime,
      agent_session: { value: `${right.runtime}-session` },
      agent_status: right.status,
      cwd: 'D:\\repo\\',
      pane_id: right.paneId,
      tab_id: tabId,
      workspace_id: 'workspace-1',
      revision: 101,
      state_change_seq: 201
    }
  );
  asArray(required(record, 'tabs', 'snapshot'), 'tabs').push({ tab_id: tabId, workspace_id: 'workspace-1', label });
  asArray(required(record, 'layouts', 'snapshot'), 'layouts').push({
    tab_id: tabId,
    workspace_id: 'workspace-1',
    panes: [
      { pane_id: left.paneId, rect: { x: 18, y: 1, width: 65, height: 38 } },
      { pane_id: right.paneId, rect: { x: 83, y: 1, width: 64, height: 38 } }
    ]
  });
}

export interface DMergeIterationHarness extends RunIterationHarness {
  adopted: AdoptedPair;
  commands: string[];
  notifications: string[];
  logs: string[];
  reconcileCalls: () => number;
  connector: HerdrConnector;
}

interface DeliveryRepairContext {
  action: DriveAction;
  adopted: AdoptedPair;
  config: IssuesOrchestrator;
  connector: HerdrConnector;
  effects: HostEffects;
}

interface CommittedRepairState {
  failPostSendStatus: boolean;
  sends: number;
  settledTurn: boolean;
  statusReads: number;
  unrelatedRevision: boolean;
}

function committedRepairEffects(state: CommittedRepairState): HostEffects {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[1, 'start']])
  };
  const base = memoryLockEffects('D:\\repo', 1, store);
  return {
    ...base,
    execute: (request) =>
      Promise.resolve().then(() => {
        if (request.args.includes('phase'))
          return { exitStatus: 0, stdout: JSON.stringify(targetFixture('I-ready')), stderr: '' };
        if (request.args.includes('status-read')) {
          state.statusReads += 1;
          // Read 3 is the post-send refresh: read 1 is the attempt's before-capture and read 2 is
          // the slot-b-before-implement clear's refresh.
          if (state.failPostSendStatus && state.statusReads === 3) {
            throw new CommandExecutionError(
              request,
              'nonzero-exit',
              1,
              '',
              'status unavailable after committed send',
              'Command failed'
            );
          }
          return {
            exitStatus: 0,
            stdout: JSON.stringify({
              slug: 'sample',
              phase: 'I-ready',
              runStatusFilePath: 'issues/open/sample/run-status.yaml',
              statusState: 'present',
              status: { protocol: RUN_STATUS_PROTOCOL, next_step: 'implementation.execute', records: {} },
              terminalSentence: 'fixture'
            }),
            stderr: ''
          };
        }
        throw new Error(`unexpected committed-delivery fixture command ${JSON.stringify(request)}`);
      }),
    readText: (filePath) =>
      Promise.resolve(
        state.unrelatedRevision && filePath.endsWith(path.join('planning', 'a.md'))
          ? `${baseArtifactByPath(filePath)}\nUnrelated planning note.\n`
          : baseArtifactByPath(filePath)
      ),
    fileExists: () => Promise.resolve(true),
    findTranscript: () =>
      Promise.resolve({
        sourcePath: 'pi.jsonl',
        raw: state.settledTurn
          ? `${piTranscriptFixture('pi-session')}\n${JSON.stringify({ type: 'message', message: { role: 'assistant', model: 'gpt-5.6-sol', usage: { totalTokens: 199_100 } } })}`
          : piTranscriptFixture('pi-session')
      })
  };
}

function committedRepairConnector(state: CommittedRepairState): HerdrConnector {
  return createTestConnector({
    snapshot: () => Promise.reject(new Error('unexpected snapshot')),
    listPanes: () => Promise.resolve([]),
    layout: () => Promise.reject(new Error('unexpected layout')),
    readPane: () => Promise.resolve(emptyComposerFixture()),
    sendText: (_paneId: string, text: string) =>
      Promise.resolve().then(() => {
        if (text === '/clear' || text === '/new') return;
        state.sends += 1;
      }),
    sendKeys: () => Promise.resolve(),
    notify: () => Promise.resolve()
  });
}

export async function runCommittedDeliveryRepairSelfTests(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const action: DriveAction = {
    kind: 'standard',
    id: 'implementation-execute',
    slot: 'b',
    semanticKey: 'implementation_execute'
  };
  const adopted: AdoptedPair = {
    pair,
    target: targetFixture('I-ready'),
    status: {
      slug: 'sample',
      phase: 'I-ready',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      statusState: 'present',
      status: statusFixture('implementation.execute'),
      terminalSentence: 'fixture'
    },
    pairPath: 'D:\\repo\\issues\\open\\sample\\pair.yaml',
    released: false,
    identitySource: 'snapshot'
  };
  const state: CommittedRepairState = {
    failPostSendStatus: true,
    sends: 0,
    settledTurn: false,
    statusReads: 0,
    unrelatedRevision: false
  };
  const effects = committedRepairEffects(state);
  const connector = committedRepairConnector(state);
  const operational = createOperationalState();
  await assertRejects(async (): Promise<void> => {
    await dispatchFixtureAttempt({ adopted, action, config, execRoot: 'D:\\repo', connector, effects, operational });
  }, 'JSON boundary error at lifecycle status-read');
  assert(
    // 1 descriptor: pi /clear keeps the session id, so the slot-b-before-implement clear and the
    // committed prompt stamp the same endpoint; it survives the status-read failure.
    state.sends === 1 && operational.inFlight.size === 1,
    'expected the observed delivery descriptor to remain available after a post-delivery status-read failure'
  );
  state.failPostSendStatus = false;
  state.settledTurn = true;
  const settled = await dispatchFixtureAttempt({
    adopted,
    action,
    config,
    execRoot: 'D:\\repo',
    connector,
    effects,
    operational
  });
  assert(
    settled.kind === 'decision' && Number(state.sends) === 2,
    'expected a later observed attempt without lifecycle or artifact progress to settle without success'
  );
  state.unrelatedRevision = true;
  await dispatchFixtureAttempt({ adopted, action, config, execRoot: 'D:\\repo', connector, effects, operational });
  assert(
    Number(state.sends) === 3,
    'expected unrelated artifact changes on later polls to remain subject to observed delivery verification'
  );

  const context = { action, adopted, config, connector, effects };
  await runEnterFailureDeliveryRepairSelfTest(context);
  await runClearFailureDeliveryRepairSelfTest(context);
}

async function runEnterFailureDeliveryRepairSelfTest(context: DeliveryRepairContext): Promise<void> {
  const { action, adopted, config, connector, effects } = context;
  const enterFailureOperational = createOperationalState();
  let enterFailureSends = 0;
  const enterFailureConnector: HerdrConnector = createTestConnector({
    ...connector,
    sendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        enterFailureSends += 1;
      }),
    sendKeys: (): Promise<void> =>
      Promise.resolve().then(() => {
        throw new CommandExecutionError(
          { command: 'herdr', args: ['pane', 'send-keys'], cwd: 'D:\\repo', timeoutMs: 1 },
          'nonzero-exit',
          1,
          '',
          'enter failed',
          'Command failed'
        );
      })
  });
  await assertRejects(async (): Promise<void> => {
    await dispatchFixtureAttempt({
      adopted,
      action,
      config,
      execRoot: 'D:\\repo',
      connector: enterFailureConnector,
      effects,
      operational: enterFailureOperational
    });
  }, 'enter failed');
  await dispatchFixtureAttempt({
    adopted,
    action,
    config,
    execRoot: 'D:\\repo',
    connector,
    effects,
    operational: enterFailureOperational
  });
  assert(enterFailureSends === 1, 'expected a failed Enter to surface after one text delivery attempt');
}

async function runClearFailureDeliveryRepairSelfTest(context: DeliveryRepairContext): Promise<void> {
  const { action, adopted, connector, effects } = context;
  const clearOperational = createOperationalState();
  let clearSends = 0;
  const clearConnector: HerdrConnector = createTestConnector({
    ...connector,
    sendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        clearSends += 1;
        throw new CommandExecutionError(
          { command: 'herdr', args: ['pane', 'send-text'], cwd: 'D:\\repo', timeoutMs: 1 },
          'timeout',
          1,
          '',
          'clear send timed out after side effect',
          'Command failed'
        );
      }),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
  await assertRejects(async (): Promise<void> => {
    await dispatchFixtureAttempt({
      adopted,
      action,
      config: { ...templateConfig(), context_ceiling: { claude: 200_000, pi: 1 } },
      execRoot: 'D:\\repo',
      connector: clearConnector,
      effects,
      operational: clearOperational
    });
  }, 'clear send timed out after side effect');
  assert(clearSends === 1, 'expected a clear delivery failure to surface after one text attempt');
}

async function runPromptResultValidationSelfTest(root: string): Promise<void> {
  const { idleFixture } = connectorStatusFixtures();
  const emptyComposer = '────────────────────\n❯\n────────────────────';
  const cases = [
    {
      name: 'idle',
      raw: JSON.stringify({ result: { agent: { agent_status: 'idle' } } }),
      postRead: '────────────────────\n❯ text\n────────────────────',
      stagedKind: 'prompt-own-staging'
    },
    {
      name: 'done',
      raw: JSON.stringify({ result: { agent: { agent_status: 'done' } } }),
      postRead: '────────────────────\n❯ foreign\n────────────────────',
      stagedKind: 'occupied-input'
    },
    {
      name: 'blocked',
      raw: JSON.stringify({ result: { agent: { agent_status: 'blocked' } } }),
      postRead: 'shell output without a composer',
      stagedKind: 'non-input'
    },
    {
      name: 'unknown',
      raw: JSON.stringify({ result: { agent: { agent_status: 'unknown' } } }),
      postRead: emptyComposer,
      stagedKind: 'empty-input'
    },
    {
      name: 'zero-exit-agent-not-ready',
      raw: JSON.stringify({ error: { code: 'agent_not_ready' } }),
      postRead: emptyComposer,
      stagedKind: 'empty-input'
    },
    { name: 'malformed', raw: '{}', postRead: null, stagedKind: 'surface-read-failure' }
  ] as const;
  for (const fixture of cases) await assertPromptResultFailure(root, idleFixture, fixture);
}

function runDeliveryContractSelfTest(): void {
  assert(
    bareAgentPromptArguments('pane-a', 'text').join('|') === 'agent|prompt|pane-a|text',
    'expected bare agent prompt argv'
  );
  assert(
    workingAgentPromptArguments('pane-a', 'text', 10_000).join('|') ===
      'agent|prompt|pane-a|text|--wait|--until|working|--timeout|10000',
    'expected working-observed agent prompt argv'
  );
  assert(
    settledAgentPromptArguments('pane-a', 'text', 12_345).join('|') ===
      'agent|prompt|pane-a|text|--wait|--until|idle|--until|done|--until|blocked|--timeout|12345',
    'expected settled agent prompt argv parity with merge-drain'
  );
  const cases = [
    [{ stdout: '{ "code" : "agent_not_ready" }', stderr: '' }, 'agent_not_ready'],
    [{ stdout: '', stderr: '{\n  "code"  :  "agent_prompt_stalled"\n}' }, 'agent_prompt_stalled'],
    [{ stdout: '{"code":"other"}', stderr: '' }, null],
    [{ stdout: '{"message":"agent_prompt_stalled"}', stderr: '' }, null]
  ] as const;
  for (const [output, expected] of cases)
    assert(classifyAgentPromptError(output) === expected, `expected exact code classification ${expected}`);
  assert(
    workingAgentPromptResultFailure(
      JSON.stringify({ result: { agent: { agent_status: 'working' } } }),
      'working fixture'
    ) === null,
    'expected working agent result to pass the shared validation decision'
  );
  assert(
    workingAgentPromptResultFailure(JSON.stringify({ result: { agent: { agent_status: 'idle' } } }), 'idle fixture') ===
      'agent prompt returned idle instead of working',
    'expected non-working agent result to retain the shared failure reason'
  );
  assert(
    workingAgentPromptResultFailure('{}', 'malformed fixture') !== null,
    'expected malformed agent result to retain a shared parse failure reason'
  );
  assert(normalizePendingPayload(' text\r\nline \r\n') === 'text\nline', 'expected pending payload normalization');
}

async function assertPromptResultFailure(
  root: string,
  idleFixture: ReturnType<typeof connectorStatusFixtures>['idleFixture'],
  fixture: {
    readonly name: string;
    readonly raw: string;
    readonly postRead: string | null;
    readonly stagedKind: string;
  }
): Promise<void> {
  const pane = connectorTestPane('b');
  const emptyComposer = '────────────────────\n❯\n────────────────────';
  const calls: CommandRequest[] = [];
  let readCount = 0;
  const connector = createHerdrConnector(
    root,
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        calls.push(request);
        if (request.args[1] === 'snapshot') return { exitStatus: 0, stdout: JSON.stringify(idleFixture), stderr: '' };
        if (request.args[1] === 'read') {
          readCount += 1;
          if (readCount === 1) return { exitStatus: 0, stdout: emptyComposer, stderr: '' };
          if (fixture.postRead !== null) return { exitStatus: 0, stdout: fixture.postRead, stderr: '' };
          throw new CommandExecutionError(request, 'nonzero-exit', 1, '', 'read failed', 'Command failed');
        }
        return { exitStatus: 0, stdout: fixture.raw, stderr: '' };
      })
    ),
    createOperationalState(),
    1
  );
  let failure: FailedDeliveryError | undefined;
  try {
    await connector.submitPrompt(pane, 'text');
  } catch (error) {
    if (error instanceof FailedDeliveryError) failure = error;
    else throw error;
  }
  assert(failure !== undefined, `expected ${fixture.name} prompt result to fail delivery`);
  assert(failure.delivery.staged.kind === fixture.stagedKind, `expected ${fixture.name} post-failure evidence`);
  assert(
    calls.map((request) => request.args.slice(0, 2).join(' ')).join('|') ===
      'api snapshot|pane read|agent prompt|api snapshot|pane read',
    `expected one ${fixture.name} prompt and one immediate post-failure read`
  );
  assert(
    failure.delivery.command.args.slice(-5).join('|') === '--wait|--until|working|--timeout|10000' &&
      failure.delivery.command.stdout === fixture.raw,
    `expected ${fixture.name} prompt failure to retain exact output`
  );
}

// The delivery landed and only the working observation was missed, so a pane seen working straight
// afterwards committed the turn late. The submission stands, and the prompt is never sent twice.
// The post-failure read returns a non-composer surface deliberately: an empty composer would let the
// pi shortcut carry the recovery, and this asserts the working observation carries it alone.
async function assertLateWorkingObservationDelivers(root: string): Promise<void> {
  const { idleFixture, workingFixture } = connectorStatusFixtures();
  const calls: CommandRequest[] = [];
  let snapshots = 0;
  let reads = 0;
  const connector = createHerdrConnector(
    root,
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        calls.push(request);
        if (request.args[1] === 'snapshot') {
          snapshots += 1;
          return {
            exitStatus: 0,
            stdout: JSON.stringify(snapshots === 1 ? idleFixture : workingFixture),
            stderr: ''
          };
        }
        if (request.args[1] === 'read') {
          reads += 1;
          return {
            exitStatus: 0,
            stdout: reads === 1 ? '────────────────────\n❯\n────────────────────' : 'shell sessions overlay',
            stderr: ''
          };
        }
        return {
          exitStatus: 0,
          stdout: JSON.stringify({ result: { agent: { agent_status: 'idle' }, type: 'agent_prompted' } }),
          stderr: ''
        };
      })
    ),
    createOperationalState(),
    1
  );
  await connector.submitPrompt(connectorTestPane('b'), 'text');
  assert(
    calls.map((request) => request.args.slice(0, 2).join(' ')).join('|') ===
      'api snapshot|pane read|agent prompt|api snapshot|pane read',
    'expected a zero-exit idle prompt result to stand on a late working observation without redelivery'
  );
}

async function runPromptClaimRefusalSelfTest(root: string): Promise<void> {
  const { idleFixture } = connectorStatusFixtures();
  const emptyComposer = '────────────────────\n❯\n────────────────────';
  const stagedComposer = '────────────────────\n❯ text\n────────────────────';
  for (const mode of ['action', 'session', 'payload', 'restart'] as const) {
    const calls: CommandRequest[] = [];
    const reads = [emptyComposer, stagedComposer, stagedComposer];
    const effects = connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        calls.push(request);
        if (request.args[1] === 'snapshot') return { exitStatus: 0, stdout: JSON.stringify(idleFixture), stderr: '' };
        if (request.args[1] === 'read') return { exitStatus: 0, stdout: reads.shift() ?? stagedComposer, stderr: '' };
        throw new CommandExecutionError(request, 'nonzero-exit', 1, '', '{"code":"agent_prompt_stalled"}', 'failed');
      })
    );
    const connector = createHerdrConnector(root, effects, createOperationalState(), 1);
    const narration = { pair: 'pair', slot: 'b', target: 'pair:b', action: 'action-a' } as const;
    await assertRejects(
      () => connector.submitPrompt(connectorTestPane('b'), 'text', { narration }).then(() => undefined),
      'failed-delivery'
    );
    const callCount = calls.length;
    const nextConnector =
      mode === 'restart' ? createHerdrConnector(root, effects, createOperationalState(), 1) : connector;
    const nextPane =
      mode === 'session' ? { ...connectorTestPane('b'), sessionId: 'replacement-session' } : connectorTestPane('b');
    await assertRejects(
      () =>
        nextConnector
          .submitPrompt(nextPane, mode === 'payload' ? 'other text' : 'text', {
            narration: { ...narration, action: mode === 'action' ? 'action-b' : 'action-a' }
          })
          .then(() => undefined),
      'Raw pane delivery refused'
    );
    assert(
      calls
        .slice(callCount)
        .map((request) => request.args.slice(0, 2).join(' '))
        .join('|') === 'api snapshot|pane read',
      `expected ${mode} claim mismatch to refuse without clear or submit`
    );
  }
}

export async function runWorkingObservedDeliverySelfTests(root: string): Promise<void> {
  runDeliveryContractSelfTest();
  await runPromptResultValidationSelfTest(root);
  await assertLateWorkingObservationDelivers(root);
  await runPromptClaimRefusalSelfTest(root);
  await runStagedDeliveryCompletionSelfTest(root);
}

export function sampleSeriesPairTarget(): ActivePairTarget {
  return {
    target: 'series',
    series: 'series',
    leaf: 'sample',
    phase: 'I-ready',
    stateFilePath: 'issues/open/series/state.yaml',
    controlRoot: 'D:\\repo',
    pairRoot: 'issues/open/series/01-sample/01p-sample',
    pairFilePath: 'issues/open/series/01-sample/01p-sample/pair.yaml',
    artifactRoot: 'issues/open/series/01-sample/01p-sample',
    sharedArtifactPaths: ['issues/open/series/state.yaml', 'issues/open/series/SERIES.md']
  };
}
