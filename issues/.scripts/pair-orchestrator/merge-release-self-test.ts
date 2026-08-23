#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS } from '../lifecycle';
import { type MergeQueueSummary } from '../merge-drain';
import { notifyOnce } from './adoption-evidence';
import type { ReleaseLaunch, ReleaseSpawnRequest } from './adoption-lock-policy';
import { memoryLockEffects } from './adoption-self-test';
import type { CommandRequest, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { DedicatedMergerOwnershipResult, HerdrConnector, HostEffects } from './connector-contract';
import { retainCommandFailure } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { renderNarration, summarizeCommandFailure } from './diagnostics-rendering';
import { emptySessionSnapshotRaw } from './discovery-isolation-self-test';
import type {
  CommandFailureClass,
  CommandFailureNarrationContext,
  DiagnosticsRun,
  NarratedNotificationRequest,
  NarrationKind
} from './driver-model';
import { MERGE_RELEASE_COMMAND, NARRATION_PREFIX } from './driver-model';
import { benchOnError } from './failure-recovery';
import { parseSnapshotEnvelope } from './pair-discovery';
import type { RepositoryReconciliationRequest } from './reconciliation-contract';
import { buildReleaseSpawnRequest, renderOperatorReleaseNotice } from './reconciliation-contract';
import { createOperationalState, reconcileRepositoryOnce } from './reconciliation-scheduler';
import {
  healthyMerger,
  runDedicatedMergerOwnershipSelfTests,
  runEmptyQueueMergerHealthSelfTest,
  runMergerHealthFailureSelfTest,
  runMergerHealthPropagationSelfTest,
  runOwnershipReleaseSuppressionSelfTests
} from './merger-health-self-test';
import { writeImplementationFootprint } from './implementation-footprint-store';
import { footprintFixture } from './implementation-footprint-wip-self-test';
import { snapshotFixture, templateConfig } from './self-test-fixtures';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, assertRejects, createTestConnector } from './test-harness';
import { mergeQueueSummaryFixture, mergeReleaseConnectorFixture } from './watch-supervisor-self-test';

const OPERATOR_SUMMARIES = [
  mergeQueueSummaryFixture('sig-a', 'issue:alpha', 'issue:beta'),
  mergeQueueSummaryFixture('sig-a', 'issue:alpha', 'issue:beta'),
  mergeQueueSummaryFixture('sig-b', 'issue:gamma'),
  mergeQueueSummaryFixture('sig-empty'),
  mergeQueueSummaryFixture('sig-a', 'issue:alpha', 'issue:beta')
];

async function runOperatorMergeReleaseSelfTest(root: string): Promise<void> {
  const snapshot = parseSnapshotEnvelope(emptySessionSnapshotRaw());
  const operatorNotifications: Array<{ title: string; body: string }> = [];
  let operatorSummaryIndex = 0;
  let operatorProvisionCalls = 0;
  const operationalLogs: string[] = [];
  const operatorEffects: HostEffects = {
    ...memoryLockEffects(root, 903, { directories: new Set(), files: new Map(), processStartedAt: new Map() }),
    execute: (request): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (request.command === 'bun' && request.args.includes('pair-targets'))
          return { exitStatus: 0, stdout: '[]', stderr: '' };
        throw new Error(`unexpected operator release command ${JSON.stringify(request)}`);
      }),
    spawnRelease: (): Promise<ReleaseLaunch> =>
      Promise.resolve().then(() => {
        throw new Error('operator release must not auto-launch');
      }),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> =>
      Promise.resolve().then(() => templateConfig()),
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve().then(() => OPERATOR_SUMMARIES[Math.min(operatorSummaryIndex++, OPERATOR_SUMMARIES.length - 1)]),
    reconcileDedicatedMergerOwnership: (): Promise<DedicatedMergerOwnershipResult> => {
      operatorProvisionCalls += 1;
      return Promise.reject(new Error('operator release must not provision the merger'));
    },
    log: (message): void => void operationalLogs.push(message),
    warn: (): void => undefined
  };
  const operatorConnector = mergeReleaseConnectorFixture(snapshot, (title: string, body: string): Promise<void> =>
    Promise.resolve().then(() => {
      operatorNotifications.push({ title, body });
    })
  );
  const operatorOperational = createOperationalState();
  const operatorRequest: RepositoryReconciliationRequest = {
    config: templateConfig(),
    options: {
      execRoot: root,
      workspaceId: 'workspace-1',
      once: true,
      pauseFilePath: path.join(root, 'pause.flag')
    },
    connector: operatorConnector,
    effects: operatorEffects,
    operational: operatorOperational,
    snapshot
  };
  writeImplementationFootprint({
    controlRoot: root,
    footprint: footprintFixture({
      targetKey: 'issue:stale',
      phase: 'I-ready',
      nextStep: 'implementation.execute',
      paths: ['docs/operations.md']
    })
  });
  await reconcileRepositoryOnce(operatorRequest);
  await reconcileRepositoryOnce(operatorRequest);
  await reconcileRepositoryOnce(operatorRequest);
  await reconcileRepositoryOnce(operatorRequest);
  await reconcileRepositoryOnce(operatorRequest);
  assert(
    operatorNotifications.map((entry) => `${entry.title}|${entry.body}`).join('\n') ===
      [
        `Operator release ready|Target issue:alpha; queue depth 2. Run ${MERGE_RELEASE_COMMAND}`,
        `Operator release ready|Target issue:gamma; queue depth 1. Run ${MERGE_RELEASE_COMMAND}`,
        `Operator release ready|Target issue:alpha; queue depth 2. Run ${MERGE_RELEASE_COMMAND}`
      ].join('\n'),
    `unexpected operator release notices ${operatorNotifications.map((entry) => `${entry.title}|${entry.body}`).join(' / ')}`
  );
  assert(operatorProvisionCalls === 0, 'expected operator-release to make zero merger provision calls');
  assert(
    operationalLogs.filter((message) => message.includes('issue:stale')).length === 1,
    'expected one reconciliation narration for the retired stale footprint and none on later cycles'
  );
}

async function runAutomaticMergeReleaseSelfTests(root: string): Promise<void> {
  const snapshot = parseSnapshotEnvelope(emptySessionSnapshotRaw());
  const autoSummaries = [
    mergeQueueSummaryFixture('sig-a', 'issue:alpha', 'issue:beta'),
    mergeQueueSummaryFixture('sig-a', 'issue:alpha', 'issue:beta'),
    mergeQueueSummaryFixture('sig-b', 'issue:gamma'),
    mergeQueueSummaryFixture('sig-b', 'issue:gamma')
  ];
  const autoRequests: ReleaseSpawnRequest[] = [];
  let autoSummaryIndex = 0;
  let autoProvisionCalls = 0;
  const autoConfig: IssuesOrchestrator = {
    ...templateConfig(),
    gates: { implementation_synth: 'auto', merge: 'auto-drain' }
  };
  const autoEffects: HostEffects = {
    ...memoryLockEffects(root, 904, { directories: new Set(), files: new Map(), processStartedAt: new Map() }),
    execute: (request): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (request.command === 'bun' && request.args.includes('pair-targets'))
          return { exitStatus: 0, stdout: '[]', stderr: '' };
        throw new Error(`unexpected auto release command ${JSON.stringify(request)}`);
      }),
    spawnRelease: (request): Promise<ReleaseLaunch> =>
      Promise.resolve().then(() => {
        autoRequests.push(request);
        return { pid: 7000 + autoRequests.length };
      }),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> => Promise.resolve().then(() => autoConfig),
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve().then(() => autoSummaries[Math.min(autoSummaryIndex++, autoSummaries.length - 1)]),
    reconcileDedicatedMergerOwnership: (): Promise<DedicatedMergerOwnershipResult> => {
      autoProvisionCalls += 1;
      return Promise.resolve(healthyMerger());
    },
    now: (): string => '2026-07-28T12:00:00.000Z',
    log: (): void => undefined,
    warn: (): void => undefined
  };
  const autoConnector = mergeReleaseConnectorFixture(snapshot, (): Promise<void> =>
    Promise.resolve().then(() => undefined)
  );
  const autoRequest = {
    config: autoConfig,
    options: {
      execRoot: root,
      workspaceId: 'workspace-1',
      once: true,
      pauseFilePath: path.join(root, 'pause.flag')
    },
    connector: autoConnector,
    effects: autoEffects,
    snapshot
  };
  const autoOperational = createOperationalState();
  await reconcileRepositoryOnce({ ...autoRequest, operational: autoOperational });
  await reconcileRepositoryOnce({ ...autoRequest, operational: autoOperational });
  await reconcileRepositoryOnce({ ...autoRequest, operational: autoOperational });
  assert(
    autoRequests.map((request) => `${request.command}|${request.args.join(' ')}|${request.cwd}`).join('\n') ===
      [`bun|issues/.scripts/merge-drain.ts release|${root}`, `bun|issues/.scripts/merge-drain.ts release|${root}`].join(
        '\n'
      ),
    `unexpected auto release requests ${autoRequests.map((request) => `${request.command}|${request.args.join(' ')}|${request.cwd}`).join(' / ')}`
  );
  const restartOperational = createOperationalState();
  await reconcileRepositoryOnce({ ...autoRequest, operational: restartOperational });
  assert(autoRequests.length === 3, `expected watcher restart relaunch count, got ${autoRequests.length}`);
  assert(autoProvisionCalls === 4, `expected watcher restart provision count, got ${autoProvisionCalls}`);
  await runEmptyQueueMergerHealthSelfTest(autoRequest);
  await runDedicatedMergerOwnershipSelfTests(path.join(root, 'merger-ownership'));
  await runOwnershipReleaseSuppressionSelfTests(autoRequest);
  await runMergerHealthFailureSelfTest(autoRequest);
  await runMergerHealthPropagationSelfTest(autoRequest);
  await runAutomaticReleaseLaunchFailureSelfTest(autoRequest);
}

async function runAutomaticReleaseLaunchFailureSelfTest(
  autoRequest: Omit<RepositoryReconciliationRequest, 'operational'>
): Promise<void> {
  let failed = 0;
  const failingEffects: HostEffects = {
    ...autoRequest.effects,
    spawnRelease: (): Promise<ReleaseLaunch> =>
      Promise.resolve().then(() => {
        failed += 1;
        throw new Error('launch denied');
      }),
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve().then(() => mergeQueueSummaryFixture('sig-fail', 'issue:omega'))
  };
  const failingOperational = createOperationalState();
  await assertRejects(async (): Promise<void> => {
    await reconcileRepositoryOnce({ ...autoRequest, effects: failingEffects, operational: failingOperational });
  }, 'Release launch failed');
  assert(
    failed === 1 && failingOperational.autoReleaseLaunchKey === null,
    'expected launch failure to clear auto-drain suppression state'
  );
}

function runReleaseLiteralSelfTests(): void {
  assert(
    renderOperatorReleaseNotice(mergeQueueSummaryFixture('sig-literal', 'issue:alpha', 'issue:beta')) ===
      `Target issue:alpha; queue depth 2. Run ${MERGE_RELEASE_COMMAND}`,
    'expected exact operator release literal'
  );
  assert(
    buildReleaseSpawnRequest('D:\\repo').args.join('|') === ['issues/.scripts/merge-drain.ts', 'release'].join('|'),
    'expected exact release spawn argv literal'
  );
}

export async function runMergeReleaseSelfTests(root: string): Promise<void> {
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n'
  );
  runExecFileSync('git', ['init', '-b', 'main', root], { stdio: 'ignore' });
  await runOperatorMergeReleaseSelfTest(root);
  await runAutomaticMergeReleaseSelfTests(root);
  runReleaseLiteralSelfTests();
}

export function runNarrationSelfTests(): void {
  const kinds: readonly NarrationKind[] = ['driver', 'dispatch', 'settle', 'retry', 'bench', 'resume', 'gate', 'state'];
  kinds.forEach((kind) => {
    const rendered = renderNarration({
      channel: 'log',
      kind,
      target: 'watch',
      reason: 'line one\nline\ttwo\u0000{"hostile":"value"}'
    });
    assert(
      rendered === `${NARRATION_PREFIX} ${kind} watch - line one line two {"hostile":"value"}`,
      `unexpected narration render for ${kind}: ${rendered}`
    );
    assert(!/[\r\n\t]/.test(rendered), `expected single-line narration for ${kind}`);
  });
  const request: CommandRequest = { command: 'herdr.exe', args: ['agent', 'prompt'], cwd: 'D:\\repo', timeoutMs: 10 };
  const context: CommandFailureNarrationContext = {
    channel: 'warn',
    kind: 'retry',
    target: 'pair:a',
    pair: 'pair',
    slot: 'a',
    action: 'action',
    subject: 'action',
    disposition: 'retry scheduled'
  };
  const cases: readonly [CommandFailureClass, number | null, string][] = [
    ['spawn', null, 'action could not start herdr; retry scheduled'],
    ['timeout', null, 'action timed out waiting for herdr; retry scheduled'],
    ['nonzero-exit', 9, 'action herdr exited with status 9; retry scheduled'],
    ['malformed-output', 0, 'action herdr returned malformed output; retry scheduled']
  ];
  cases.forEach(([failureClass, exitStatus, expected]) => {
    const error = new CommandExecutionError(
      request,
      failureClass,
      exitStatus,
      '{"stdout":"blob"}',
      '{"stderr":"blob"}',
      'failure {"record":"blob"}'
    );
    const summary = summarizeCommandFailure(error, context);
    assert(summary === expected, `unexpected ${failureClass} summary ${summary}`);
    assert(
      !/[{}]/.test(summary) && !summary.includes('stdout') && !summary.includes('stderr'),
      `expected blob-free ${failureClass} summary, got ${summary}`
    );
  });
}

async function runNotificationOrderSelfTest(): Promise<void> {
  const order: string[] = [];
  const operational = createOperationalState();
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
        order.push(`notify:${title}:${body}`);
      })
  });
  const request: NarratedNotificationRequest = {
    key: 'notification-key',
    title: 'Notification title',
    body: 'Notification body',
    pair: 'pair',
    event: { channel: 'log', kind: 'gate', target: 'pair', reason: 'operator action required' }
  };
  await notifyOnce(
    operational,
    connector,
    {
      log: (message): void => {
        order.push(`log:${message}`);
      },
      warn: (message): void => {
        order.push(`warn:${message}`);
      }
    },
    request
  );
  assert(
    order[0] === `log:${NARRATION_PREFIX} gate pair - operator action required`,
    `expected narration before notification delivery, got ${order.join('|')}`
  );
  assert(
    order[1] === 'notify:Notification title:Notification body',
    `expected notification after narration, got ${order.join('|')}`
  );
  await notifyOnce(operational, connector, { log: (): void => undefined, warn: (): void => undefined }, request);
  assert(order.length === 2, `expected notification dedup to suppress narration and delivery, got ${order.join('|')}`);
}

async function runRefusalNotificationSelfTest(): Promise<void> {
  const connector: HerdrConnector = createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => parseSnapshotEnvelope(JSON.stringify(snapshotFixture()))),
    notify: (): Promise<void> => Promise.resolve()
  });
  const harness = createRunIterationHarness();
  const diagnosticsRun: DiagnosticsRun = {
    runId: '20260730T000000000Z',
    filePath: 'D:\\repo\\issues\\run\\pair-orchestrator\\fixture.jsonl'
  };
  const refusalState = createOperationalState({ kind: 'available', run: diagnosticsRun, nextReferenceNumber: 1 });
  const refusalEvents: string[] = [];
  const commandFailure = new CommandExecutionError(
    { command: 'bun', args: ['lifecycle.ts', 'status-read', 'issue', 'sample'], cwd: 'D:\\repo', timeoutMs: 1 },
    'nonzero-exit',
    1,
    '{"raw":"stdout"}',
    '{"raw":"stderr"}',
    'Command failed'
  );
  const refusal = new OrchestratorRefusalError(
    'run-status-malformed',
    commandFailure.message,
    { target: 'sample' },
    commandFailure
  );
  const refusalConnector: HerdrConnector = createTestConnector({
    snapshot: () => connector.snapshot(),
    notify: (_title, body): Promise<void> =>
      Promise.resolve().then(() => {
        refusalEvents.push(`notify:${body}`);
      })
  });
  await benchOnError(
    'tab-1',
    'sample',
    refusal,
    'D:\\repo',
    refusalConnector,
    {
      ...harness.effects,
      appendText: (_filePath, content): Promise<void> =>
        Promise.resolve().then(() => {
          refusalEvents.push(`append:${content.trim()}`);
        }),
      log: (message): void => {
        refusalEvents.push(`log:${message}`);
      },
      warn: (message): void => {
        refusalEvents.push(`warn:${message}`);
      }
    },
    refusalState
  );
  assert(
    refusalEvents[0]?.startsWith('append:{"reference":"d1"'),
    `expected wrapped command failure persistence before narration, got ${refusalEvents.join('|')}`
  );
  assert(
    refusalEvents[1]?.endsWith('diag=d1'),
    `expected wrapped command failure narration to reference d1, got ${refusalEvents.join('|')}`
  );
  const refusalNotification = refusalEvents.find((entry) => entry.startsWith('notify:')) ?? '';
  assert(
    refusalNotification.includes('run-status-malformed bun exited with status 1; pair benched'),
    `expected typed wrapped-failure notification summary, got ${refusalNotification}`
  );
  assert(
    !refusalNotification.includes('{') &&
      !refusalNotification.includes('stdout') &&
      !refusalNotification.includes('stderr'),
    `expected blob-free wrapped-failure notification, got ${refusalNotification}`
  );
}

async function runMalformedSnapshotNotificationSelfTest(): Promise<void> {
  const malformedSnapshot = (() => {
    const request: CommandRequest = {
      command: 'herdr',
      args: ['api', 'snapshot'],
      cwd: 'D:\\repo',
      timeoutMs: 10_000
    };
    try {
      retainCommandFailure(() => parseSnapshotEnvelope('{}'), request, { exitStatus: 0, stdout: '{}', stderr: '' });
      throw new Error('expected malformed snapshot refusal');
    } catch (error) {
      if (error instanceof OrchestratorRefusalError) return error;
      throw error;
    }
  })();
  const malformedNotifications: string[] = [];
  const harness = createRunIterationHarness();
  await benchOnError(
    'tab-1',
    'sample',
    malformedSnapshot,
    'D:\\repo',
    createTestConnector({
      notify: (_title, body): Promise<void> =>
        Promise.resolve().then(() => {
          malformedNotifications.push(body);
        })
    }),
    harness.effects,
    createOperationalState()
  );
  const malformedNotification = malformedNotifications[0] ?? '';
  assert(
    malformedNotification.includes('snapshot-envelope herdr returned malformed output; pair benched') &&
      !malformedNotification.includes('exited with status 0'),
    `expected truthful malformed snapshot bench notification, got ${malformedNotification}`
  );
}

async function runBoundedNotificationSelfTest(): Promise<void> {
  const harness = createRunIterationHarness();
  const refusalConnector: HerdrConnector = createTestConnector({ notify: (): Promise<void> => Promise.resolve() });
  const boundedNotifications: string[] = [];
  await benchOnError(
    'tab-2',
    'sample-long',
    new OrchestratorRefusalError('grammar-missing', 'x'.repeat(BLOCK_NOTIFICATION_MAX_CODEPOINTS * 2)),
    'D:\\repo',
    {
      ...refusalConnector,
      notify: (_title, body): Promise<void> =>
        Promise.resolve().then(() => {
          boundedNotifications.push(body);
        })
    },
    harness.effects,
    createOperationalState()
  );
  assert(boundedNotifications.length === 1, 'expected one non-malformed bench notification');
  assert(
    Array.from(boundedNotifications[0]).length === BLOCK_NOTIFICATION_MAX_CODEPOINTS,
    'expected the complete non-malformed bench notification body to be capped at the bound'
  );
}

export async function runNotificationNarrationSelfTests(): Promise<void> {
  await runNotificationOrderSelfTest();
  await runRefusalNotificationSelfTest();
  await runMalformedSnapshotNotificationSelfTest();
  await runBoundedNotificationSelfTest();
}

export type DiagnosticsFailureFixture = {
  root: string;
  diagnosticsPath: string;
  run: DiagnosticsRun;
  error: CommandExecutionError;
  context: CommandFailureNarrationContext;
};
