#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runAdoptionSelfTests } from './adoption-self-test';
import {
  runBootstrapBoundarySelfTests,
  runBootstrapRefreshSelfTests,
  runBootstrapRefusalIsolationSelfTest,
  runBootstrapReleasedConversionSelfTest,
  runHistoricalBootstrapConversionSelfTest
} from './bootstrap-self-test';
import { runBootstrapDeliverySelfTests } from './bootstrap-delivery-self-test';
import { runBlockCapReleaseIterationSelfTest, runBlockCapReleaseRequestSelfTests } from './block-cap-release-self-test';
import type { RefusalClass } from './command-boundaries';
import { REFUSAL_CLASSES } from './command-boundaries';
import {
  runIterationConcurrencySelfTest,
  runIterationTransportIsolationSelfTest,
  runParallelStageDispatchSelfTest,
  runSharedSnapshotReaderSelfTest
} from './concurrency-self-test';
import {
  runConnectorFallbackSelfTest,
  runContextWindowSelfTests,
  runFilesystemBoundarySelfTests
} from './connector-boundary-self-test';
import { runConnectorBinaryPathSelfTest, runConnectorOverlapSelfTest } from './connector-overlap-self-test';
import { runChildRegistrySelfTests } from './child-registry-self-test';
import { runContextSelfTests } from './context-policy-self-test';
import { runDeclaredPairBindingSelfTests } from './declared-pair-binding-self-test';
import { runDeclaredPairBindingWiringSelfTests } from './declared-pair-binding-wiring-self-test';
import { runPaneRecoverySelfTests } from './pane-recovery-self-test';
import { runCommittedDeliveryRepairSelfTests, runWorkingObservedDeliverySelfTests } from './delivery-repair-self-test';
import { renderNarration } from './diagnostics-rendering';
import { runDeclaredRawTransportSelfTest } from './diagnostics-self-test-fixtures';
import { runDiagnosticsSelfTests } from './diagnostics-self-tests';
import {
  runAutomaticHoldRepairSelfTest,
  runLayoutIsolationRepairSelfTests,
  runPaneListIsolationRepairSelfTests
} from './discovery-isolation-self-test';
import { runDispatchDeliverySelfTests } from './dispatch-delivery-self-test';
import { NARRATION_PREFIX } from './driver-model';
import { runExecutionPolicySelfTests } from './execution-policy-self-test';
import { runSettlePolicySelfTests } from './settle-policy-self-test';
import { runModelRoutingSelfTests } from './model-routing-self-test';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import { runMergePairSessionSelfTest, runPairFileQueueSelfTest } from './historical-bootstrap-fixtures';
import {
  runIterationUnexpectedErrorSelfTest,
  runWakeSchedulerIndependenceSelfTest
} from './invariant-fatality-self-test';
import { runLifecycleBoundarySelfTests } from './lifecycle-boundary-self-test';
import {
  runMergeReconciliationIterationSelfTests,
  runWatchSourceSnapshotSelfTests
} from './merge-reconciliation-self-test';
import {
  runMergeReleaseSelfTests,
  runNarrationSelfTests,
  runNotificationNarrationSelfTests
} from './merge-release-self-test';
import { runPairBindSelfTests } from './pair-bind-self-test';
import { runPaneStatusStampSelfTests } from './pane-status-stamp-self-test';
import { runPaneAndDeclaredPairSelfTests } from './pair-binding-self-test';
import { runPostconditionAndOperationalSelfTests } from './postcondition-self-test';
import {
  runCommittedDeliveryProcessLoopRepairSelfTest,
  runMixedAdoptionRepairSelfTest,
  runNonRunnableDiscoveryRepairSelfTests
} from './process-loop-repair-self-test';
import { runPromptSurfaceSelfTests } from './prompt-surface-self-test';
import { runTemplateSelfTests } from './prompt-template-self-test';
import { runArtifactAndReducerSelfTests } from './reducer-self-tests';
import { runRepairChecklistSelfTests } from './repair-checklist-self-tests';
import { runLockSelfTests } from './session-lock-self-test';
import { runPairHostKindSelfTests } from './pair-host-kind-self-test';
import { runActionTelemetrySelfTests } from './action-telemetry-self-test';
import { runSnapshotSelfTests } from './snapshot-self-test';
import { assert, assertThrows } from './test-harness';
import { runCostReconciliationSelfTests } from './cost-reconciliation-self-test';
import { runTokenLedgerWriteSelfTests } from './token-ledger-write-self-test';
import { runArtifactBudgetWarningSelfTests } from './artifact-budget-warning-self-test';
import { runImplementationFootprintSelfTests } from './implementation-footprint-self-test';
import { runWipQueueIterationSelfTest } from './wip-queue-self-test';
import { runDependencyHoldSelfTest } from './dependency-hold-self-test';
import {
  runMergedReferenceReapSelfTest,
  runNoProgressDispatchCapSelfTest,
  runPostconditionRunStatusSurfaceSelfTest,
  runSeriesRootReferenceReapSelfTest,
  runTransportReprobeRecoverySelfTest
} from './dispatch-hygiene-self-test';
import { runParkIterationSelfTest } from './park-iteration-self-test';
import { runStageJoinBenchResumeSelfTest } from './stage-join-bench-self-test';
import {
  runConnectorEndAndDetachmentSelfTests,
  runTranscriptObservationSelfTests
} from './transcript-observation-self-test';
import { runWakeHostSelfTests } from './wake-host-self-test';
import {
  runWatchHostDetachmentSelfTest,
  runWatchHostIdentityRetirementSelfTest,
  runWatchHostPauseSelfTest,
  runWatchHostRemovalRetirementSelfTest,
  runWatchHostSchedulerSelfTest
} from './watch-host-scheduler-self-test';
import { runWatchHostSelfTests, runWatchWorkerSelfTest } from './watch-host-self-test';
import { runReleaseLaunchSelfTests, runWatchSupervisorSelfTests } from './watch-supervisor-self-test';

import {
  parseChildRegistryIdentity,
  parseLaunchOwnershipMode,
  parsePaneArg,
  parseWatchArgs,
  parseWatchWorkerArgs
} from './cli';
import { renderHelp } from './cli-help';
import { runSupervisionTriggerSourceSelfTests } from './supervision-trigger-source-self-test';
import { runPendingQuestionSelfTests } from './pending-question-self-test';

export function runSourceScanSelfTests(ownSource: string): void {
  const productionSource = ownSource;
  const escapedPrefix = NARRATION_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const backtick = String.fromCharCode(96);
  const rawFailureFieldPattern = new RegExp(
    ['reason:', '[^\\n]*', '(?:error|waitError)', '\\.', '(?:message|stdout|stderr)'].join('')
  );
  assert(
    (productionSource.match(new RegExp(escapedPrefix, 'g')) ?? []).length === 1,
    'expected the narration prefix literal to stay private to the emitter boundary'
  );
  assert(
    !new RegExp(`effects\\.(log|warn)\\(\\${backtick}${escapedPrefix}`).test(productionSource),
    'expected no direct prefixed log or warn call sites'
  );
  assert(
    !new RegExp(`reason:\\s*${backtick}[^${backtick}]*\\$\\{error\\.message`).test(productionSource),
    'expected narration reasons not to interpolate error.message'
  );
  assert(
    !rawFailureFieldPattern.test(productionSource),
    'expected narration reasons not to read raw command failure fields'
  );
  const adoptPairSource = fs.readFileSync(
    path.join(path.dirname(PAIR_ORCHESTRATOR_ENTRY_PATH), 'pair-orchestrator', 'pair-adoption.ts'),
    'utf8'
  );
  assert(
    adoptPairSource.includes('refuseUnprovenSlotIdentity('),
    'expected the live adoptPair path to gate slot identity through the shared helper'
  );
  assert(
    !/slotMarkers\[slot\] !== slot/.test(adoptPairSource),
    'expected the live adoptPair path to carry no independent marker comparison'
  );
}

export function readProductionSource(directory: string): string {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry): readonly string[] => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return entry.name === 'self-tests' ? [] : [readProductionSource(entryPath)];
      return entry.name.endsWith('.ts') &&
        !entry.name.includes('self-test') &&
        entry.name !== 'test-harness.ts' &&
        entry.name !== 'self-test-fixtures.ts'
        ? [fs.readFileSync(entryPath, 'utf8')]
        : [];
    })
    .join('\n');
}

function assertArchitecture(moduleDirectory: string): string {
  const ownSource = readProductionSource(moduleDirectory);
  const forbiddenLifecycleVerbs = [
    ['status', 'write'].join('-'),
    ['trans', 'ition'].join(''),
    ['ad', 'vance'].join('')
  ];
  assert(
    forbiddenLifecycleVerbs.every((verb) => !ownSource.includes(`'${verb}'`) && !ownSource.includes(`"${verb}"`)),
    'orchestrator source must not invoke a lifecycle write verb'
  );
  const wakeActionsSource = fs.readFileSync(path.join(moduleDirectory, 'wake-actions.ts'), 'utf8');
  assert(
    !wakeActionsSource.includes('runParkUnparkAction'),
    'automated wake lane must not reach the operator-command lane'
  );
  assert(
    wakeActionsSource.includes('async function reconcileEligibleRoot(') &&
      wakeActionsSource.includes('await reconcileEligibleRoot(entry, request, snapshot, connector, runtimes)') &&
      wakeActionsSource.includes('await reconcileMergeRelease(reconciliationRequest)'),
    'expected the wake lane to reconcile release state per control root'
  );
  const watchLaneSource = fs.readFileSync(path.join(moduleDirectory, 'watch-host-runtime.ts'), 'utf8');
  assert(
    watchLaneSource.includes('await reconcileMergeRelease('),
    'expected the watch lane to reconcile release state on each active iteration'
  );
  return ownSource;
}

async function runBehaviorSelfTests(root: string, covered: Set<RefusalClass>, ownSource: string): Promise<void> {
  runNarrationSelfTests();
  await runNotificationNarrationSelfTests();
  runSourceScanSelfTests(ownSource);
  await runSupervisionTriggerSourceSelfTests();
  runPendingQuestionSelfTests();
  const pair = runSnapshotSelfTests(covered);
  await runLifecycleBoundarySelfTests(covered);
  runArtifactAndReducerSelfTests(pair, covered);
  runExecutionPolicySelfTests();
  await runModelRoutingSelfTests(covered);
  runChildRegistrySelfTests(root);
  runTemplateSelfTests();
  runContextSelfTests(covered);
  runAdoptionSelfTests(pair, covered);
  await runPaneAndDeclaredPairSelfTests(pair, covered);
  await runDeclaredPairBindingSelfTests();
  await runDeclaredPairBindingWiringSelfTests();
  await runPaneRecoverySelfTests();
  await runPairFileQueueSelfTest();
  await runMergePairSessionSelfTest();
  await runPairBindSelfTests(covered);
  const historicalBootstrap = await runHistoricalBootstrapConversionSelfTest();
  await runBootstrapRefreshSelfTests(historicalBootstrap);
  await runBootstrapBoundarySelfTests();
  await runBootstrapReleasedConversionSelfTest();
  await runBootstrapDeliverySelfTests();
  await runBootstrapRefusalIsolationSelfTest(historicalBootstrap.pairFile);
  await runRepairChecklistSelfTests(pair, covered);
  await runCommittedDeliveryRepairSelfTests(pair);
  await runCommittedDeliveryProcessLoopRepairSelfTest();
  await runPostconditionAndOperationalSelfTests(pair, covered);
  await runPromptSurfaceSelfTests();
  await runTranscriptObservationSelfTests(root);
  await runConnectorEndAndDetachmentSelfTests(root);
  await runDispatchDeliverySelfTests(pair);
  await runParallelStageDispatchSelfTest(pair);
  await runTokenLedgerWriteSelfTests(path.join(root, 'token-ledger'));
  await runCostReconciliationSelfTests();
  runArtifactBudgetWarningSelfTests();
  runImplementationFootprintSelfTests(path.join(root, 'implementation-footprint'));
  runSettlePolicySelfTests();
  await runWipQueueIterationSelfTest(path.join(root, 'wip-queue'), pair);
  await runDependencyHoldSelfTest(path.join(root, 'dependency-hold'), pair);
  await runNoProgressDispatchCapSelfTest(pair);
  runPostconditionRunStatusSurfaceSelfTest();
  await runTransportReprobeRecoverySelfTest(pair);
  await runMergedReferenceReapSelfTest();
  await runSeriesRootReferenceReapSelfTest();
  await runParkIterationSelfTest(pair);
  await runStageJoinBenchResumeSelfTest(pair);
  await runBlockCapReleaseIterationSelfTest(pair);
  await runBlockCapReleaseRequestSelfTests(path.join(root, 'block-cap-release'));
  await runActionTelemetrySelfTests(path.join(root, 'action-telemetry'));
  await runPaneStatusStampSelfTests();
}

async function runHostSelfTests(root: string): Promise<void> {
  await runLockSelfTests(path.join(root, 'locks'));
  await runPairHostKindSelfTests(path.join(root, 'pair-host-kind'));
  await runWakeHostSelfTests(path.join(root, 'wake'));
  await runConnectorOverlapSelfTest(root);
  await runConnectorBinaryPathSelfTest(root);
  await runConnectorFallbackSelfTest(root);
  await runWorkingObservedDeliverySelfTests(root);
  await runMixedAdoptionRepairSelfTest();
  await runNonRunnableDiscoveryRepairSelfTests();
  await runLayoutIsolationRepairSelfTests();
  await runPaneListIsolationRepairSelfTests();
  await runAutomaticHoldRepairSelfTest();
  await runIterationConcurrencySelfTest();
  await runIterationTransportIsolationSelfTest();
  await runDeclaredRawTransportSelfTest();
  await runIterationUnexpectedErrorSelfTest(root);
  await runWakeSchedulerIndependenceSelfTest();
  await runSharedSnapshotReaderSelfTest(path.join(root, 'shared-snapshot'));
  await runMergeReconciliationIterationSelfTests();
  await runWatchSourceSnapshotSelfTests();
  await runWatchHostSelfTests(path.join(root, 'watch'));
  await runWatchHostSchedulerSelfTest(path.join(root, 'watch-scheduler'));
  await runWatchHostRemovalRetirementSelfTest(path.join(root, 'watch-removal'));
  await runWatchHostIdentityRetirementSelfTest(path.join(root, 'watch-identity'));
  await runWatchHostPauseSelfTest(path.join(root, 'watch-pause'));
  await runWatchHostDetachmentSelfTest(path.join(root, 'watch-quit'), 'quit');
  await runWatchHostDetachmentSelfTest(path.join(root, 'watch-config-disabled'), 'config-disabled');
  await runWatchHostDetachmentSelfTest(path.join(root, 'watch-reload'), 'reload');
  await runWatchWorkerSelfTest(path.join(root, 'watch-worker'));
  runWatchSupervisorSelfTests(path.join(root, 'watch-supervisor'));
  await runReleaseLaunchSelfTests();
  await runMergeReleaseSelfTests(path.join(root, 'merge-release'));
  await runDiagnosticsSelfTests(path.join(root, 'diagnostics'));
  await runFilesystemBoundarySelfTests(root);
  runContextWindowSelfTests(root);
}

function assertCoverageAndCli(covered: Set<RefusalClass>): void {
  const intentionallyCoveredByDecision = ['stage-join', 'stale-action', 'context-boundary', 'c-fix-cap'] as const;
  intentionallyCoveredByDecision.forEach((reason) => covered.add(reason));
  covered.add('focused-pane');
  assert(
    [...REFUSAL_CLASSES].every((reason) => covered.has(reason)),
    `Missing refusal self-test coverage: ${REFUSAL_CLASSES.filter((reason) => !covered.has(reason)).join(', ')}`
  );
  assertCoreHelp();
  assertPendingQuestionHelp();
  assertWatchCliParsing();
  assertOwnershipAndIdentityCliParsing();
}

function assertCoreHelp(): void {
  assert(
    renderHelp().includes('planning_position') &&
      renderHelp().includes('c_fix_loop_cap') &&
      renderHelp().includes('pair-identity-changed') &&
      renderHelp().includes('consult-round') &&
      renderHelp().includes('plan-amendment') &&
      renderHelp().includes('operator-decision') &&
      renderHelp().includes('child-registry record') &&
      renderHelp().includes('block-cap release') &&
      !renderHelp().includes(['drain', 'focused'].join('-')),
    'expected help from code tables without retired focused-drain usage'
  );
}

function assertPendingQuestionHelp(): void {
  assert(
    renderHelp().includes('contain no control characters') && renderHelp().includes('YYYY-MM-DDTHH:mm:ss.sssZ'),
    'expected pending-question help to state identifier and timestamp constraints'
  );
}

function assertWatchCliParsing(): void {
  assert(
    parseWatchArgs(['--once', '--pause-file', 'pause.flag'], 'workspace-1', 'pane-driver', {
      kind: 'operator-shell-owned'
    }).once,
    'expected watch --once parsing'
  );
  const worker = parseWatchWorkerArgs(
    [
      '--once',
      '--pause-file',
      'pause.flag',
      '--diagnostics-run-id',
      'run-1',
      '--diagnostics-path',
      'diag.jsonl',
      '--diagnostics-available',
      'yes',
      '--first-worker',
      'no',
      '--pinned-owner-binding',
      '{"kind":"session-owned","sessionId":"session-pinned"}'
    ],
    'workspace-1',
    'pane-driver'
  );
  assert(worker.diagnostics.available, 'expected private worker diagnostics flag parsing');
  assert(
    worker.launchOwner.kind === 'session-owned',
    'expected private worker parsing to retain the pinned owner binding'
  );
}

function assertOwnershipAndIdentityCliParsing(): void {
  assert(
    parseLaunchOwnershipMode([]).mode === 'operator-shell-owned' &&
      parseLaunchOwnershipMode(['--operator-shell-owner']).mode === 'operator-shell-owned' &&
      parseLaunchOwnershipMode(['--session-owner']).mode === 'session-owned',
    'expected bare, explicit operator, and explicit session ownership parsing'
  );
  assertThrows(() => parseLaunchOwnershipMode(['--session-owner', '--operator-shell-owner']), 'at most one');
  assert(parsePaneArg(['--pane', 'pane-a']) === 'pane-a', 'expected focused-pane CLI parsing');
  const childIdentity = parseChildRegistryIdentity([
    'series',
    'optimization',
    'leaf',
    'implementation.execute',
    '--fingerprint',
    'sha256:abc',
    '--role',
    'bounded-qa'
  ]);
  assert(
    childIdentity.targetKey === 'series:optimization:leaf' &&
      childIdentity.semanticStep === 'implementation.execute' &&
      childIdentity.childRole === 'bounded-qa',
    'expected the child registry CLI to name an identity the wrapper can write under'
  );
  assertThrows(
    () => parseWatchArgs(['--once'], 'workspace-1', 'pane-driver', { kind: 'operator-shell-owned' }),
    '--pause-file'
  );
  assertThrows(() => parsePaneArg(['--pane']), '--pane');
  assertThrows(
    () =>
      parseChildRegistryIdentity([
        'issue',
        'sample',
        'implementation.execute',
        '--fingerprint',
        'sha256:abc',
        '--role',
        'implementer'
      ]),
    '--role'
  );
}

export async function runSelfTest(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pair-orchestrator-'));
  const covered = new Set<RefusalClass>();
  try {
    const moduleDirectory = path.join(path.dirname(PAIR_ORCHESTRATOR_ENTRY_PATH), 'pair-orchestrator');
    const ownSource = assertArchitecture(moduleDirectory);
    await runBehaviorSelfTests(root, covered, ownSource);
    await runHostSelfTests(root);
    assertCoverageAndCli(covered);
    console.log(renderNarration({ channel: 'log', kind: 'driver', target: 'watch', reason: 'self-test ok' }));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
