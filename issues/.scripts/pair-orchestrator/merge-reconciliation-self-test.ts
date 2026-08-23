#!/usr/bin/env bun

import * as path from 'path';
import { dMergeCapture } from './discovery-isolation-self-test';
import { BENCH_RETRY_COOLDOWN_MS } from './driver-model';
import { runPairIteration } from './pair-iteration';
import { benchResumeFingerprintFromCapture, benchStateKey } from './postcondition-policy';
import { createDMergeIterationHarness } from './prompt-surface-self-test';
import { assert } from './test-harness';
import {
  changedWatchSourcePaths,
  readWatchSourceSnapshot,
  reloadableSourceChange,
  sameWatchSourceSnapshot,
  watchSourcePaths
} from './wake-actions';

function requiredPath(paths: readonly string[], suffix: string): string {
  const filePath = paths.find((candidate) => candidate.endsWith(suffix));
  if (filePath === undefined) throw new Error(`Missing watch source path ${suffix}`);
  return filePath;
}

function runMergeHarness(harness: ReturnType<typeof createDMergeIterationHarness>) {
  return runPairIteration(
    harness.adopted,
    harness.config,
    { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    harness.connector,
    harness.effects,
    harness.operational
  );
}

async function runRecordedMergeReconciliationSelfTest(): Promise<void> {
  const recordedHarness = createDMergeIterationHarness([{ outcome: 'recorded', raw: { outcome: 'recorded' } }]);
  recordedHarness.operational.benched.set(recordedHarness.adopted.pair.tabId, {
    key: benchStateKey(dMergeCapture(recordedHarness.adopted.pair, recordedHarness.adopted.target, false)),
    recordReason: 'merge reconciliation pending',
    resume: benchResumeFingerprintFromCapture(
      dMergeCapture(recordedHarness.adopted.pair, recordedHarness.adopted.target, false)
    ),
    kind: 'state',
    headAtBench: 'a'.repeat(40),
    retryable: false,
    benchedAt: 0,
    retries: 0
  });
  const recordedOutcome = await runMergeHarness(recordedHarness);
  assert(
    recordedOutcome === 'stop' && recordedHarness.reconcileCalls() === 1,
    'expected recorded reconciliation before terminal bench reuse'
  );
  assert(
    recordedHarness.notifications.length === 1 && recordedHarness.notifications[0].includes('Merge landed'),
    'expected contained reconciliation to notify once'
  );
  const recordedBench = recordedHarness.operational.benched.get(recordedHarness.adopted.pair.tabId);
  assert(
    recordedBench !== undefined && recordedBench.key.includes('detected') && recordedBench.retryable === false,
    'expected landed record to participate in the bench key and remain non-retryable'
  );
  const forbiddenCalls = ['merge-issue', 'merge-drain', 'merge-branch', 'push', 'broadcast', 'cleanup'];
  assert(
    forbiddenCalls.every((call) => !recordedHarness.commands.some((command) => command.includes(call))),
    `expected reconciliation to avoid forbidden finalization calls, got ${recordedHarness.commands.join('|')}`
  );

  const repeatedOutcome = await runMergeHarness(recordedHarness);
  assert(
    repeatedOutcome === 'stop' && recordedHarness.reconcileCalls() === 2 && recordedHarness.notifications.length === 1,
    'expected already-recorded retry to avoid duplicate notification'
  );

  const alreadyHarness = createDMergeIterationHarness(
    [{ outcome: 'already-recorded', raw: { outcome: 'already-recorded' } }],
    true
  );
  assert(
    (await runPairIteration(
      alreadyHarness.adopted,
      alreadyHarness.config,
      { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      alreadyHarness.connector,
      alreadyHarness.effects,
      alreadyHarness.operational
    )) === 'stop',
    'expected already-recorded reconciliation to bench finalization'
  );
  assert(
    alreadyHarness.notifications.length === 0 &&
      alreadyHarness.logs.some((message) => message.includes('merge landed — finalization pending; run merge-issue')),
    'expected already-recorded reconciliation to retain landed bench without notifying'
  );
}

async function runUnrelatedSpentRetryableBenchSelfTest(): Promise<void> {
  const harness = createDMergeIterationHarness([{ outcome: 'recorded', raw: { outcome: 'recorded' } }]);
  const capture = dMergeCapture(harness.adopted.pair, harness.adopted.target, false);
  harness.operational.benched.set(harness.adopted.pair.tabId, {
    key: benchStateKey(capture),
    recordReason: 'unrelated retryable bench',
    resume: benchResumeFingerprintFromCapture(capture),
    kind: 'state',
    headAtBench: 'a'.repeat(40),
    retryable: true,
    benchedAt: 0,
    retries: 1
  });
  assert(
    (await runMergeHarness(harness)) === 'stop' && harness.reconcileCalls() === 1,
    'expected an unrelated spent retryable bench not to suppress D-merge reconciliation'
  );
  const finalizationBench = harness.operational.benched.get(harness.adopted.pair.tabId);
  assert(
    finalizationBench?.retryable === false &&
      finalizationBench.retries === 0 &&
      harness.logs.some((message) => message.includes('merge landed — finalization pending; run merge-issue')),
    'expected merge reconciliation to replace an unrelated retry bench with the non-retryable finalization bench'
  );
}

async function runDeferredMergeReconciliationSelfTests(): Promise<void> {
  const notContainedHarness = createDMergeIterationHarness([
    { outcome: 'not-contained', raw: { outcome: 'not-contained' } }
  ]);
  assert(
    (await runPairIteration(
      notContainedHarness.adopted,
      notContainedHarness.config,
      { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      notContainedHarness.connector,
      notContainedHarness.effects,
      notContainedHarness.operational
    )) === 'idle',
    'expected not-contained D-merge target to defer to the repository release lane'
  );
  assert(
    notContainedHarness.reconcileCalls() === 1 && notContainedHarness.notifications.length === 0,
    'expected not-contained reconciliation to avoid notification'
  );

  const unverifiableHarness = createDMergeIterationHarness([
    { outcome: 'unverifiable', raw: { outcome: 'unverifiable' } }
  ]);
  assert(
    (await runPairIteration(
      unverifiableHarness.adopted,
      unverifiableHarness.config,
      { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      unverifiableHarness.connector,
      unverifiableHarness.effects,
      unverifiableHarness.operational
    )) === 'idle',
    'expected unverifiable D-merge target to defer to the repository release lane'
  );
  assert(
    unverifiableHarness.reconcileCalls() === 1 && unverifiableHarness.notifications.length === 0,
    'expected unverifiable reconciliation to skip notification'
  );
}

async function assertMergeCommandErrorRetryFlow(
  harness: ReturnType<typeof createDMergeIterationHarness>
): Promise<void> {
  const tabId = harness.adopted.pair.tabId;
  const initialBench = harness.operational.benched.get(tabId);
  assert(
    initialBench?.retryable === true && initialBench.retries === 0,
    `expected merge command error to construct an unspent retryable bench, got ${JSON.stringify(initialBench)}`
  );
  assert(
    (await runMergeHarness(harness)) === 'idle' && harness.reconcileCalls() === 1,
    'expected merge reconciliation command retry to hold before cooldown'
  );
  const retryTime = Date.parse(harness.effects.now()) + BENCH_RETRY_COOLDOWN_MS;
  harness.effects.now = (): string => new Date(retryTime).toISOString();
  assert(
    (await runMergeHarness(harness)) === 'stop' && harness.reconcileCalls() === 2,
    'expected one merge reconciliation command retry after cooldown'
  );
  assert(
    harness.operational.benched.get(tabId)?.key === initialBench.key &&
      harness.operational.benched.get(tabId)?.retries === 1,
    'expected failed merge reconciliation retry to preserve the spent budget'
  );
  assert(
    (await runMergeHarness(harness)) === 'idle' && harness.reconcileCalls() === 2,
    'expected no further merge reconciliation command retry for the same stable bench key'
  );
}

async function runContainmentCommandErrorSelfTest(): Promise<void> {
  const commandErrorRaw = {
    outcome: 'command-error',
    stage: 'containment',
    containment: {
      command: ['git', '-C', 'D:\\repo', 'merge-base', '--' + 'is-ancestor', 'bad', 'HEAD'],
      candidate: 'bad',
      descendant: 'HEAD',
      target: 'series:series:sample',
      controlRoot: 'D:\\repo',
      status: 128,
      signal: null,
      stdout: '',
      stderr: 'fatal: bad object'
    }
  };
  const commandErrorHarness = createDMergeIterationHarness([{ outcome: 'command-error', raw: commandErrorRaw }]);
  assert(
    (await runPairIteration(
      commandErrorHarness.adopted,
      commandErrorHarness.config,
      { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      commandErrorHarness.connector,
      commandErrorHarness.effects,
      commandErrorHarness.operational
    )) === 'stop',
    'expected command-error reconciliation to bench instead of escaping'
  );
  assert(
    commandErrorHarness.logs.some(
      (message) =>
        message.includes('merge reconciliation command error') &&
        message.includes('fatal: bad object') &&
        message.includes('128')
    ),
    'expected command-error bench to carry lifecycle context'
  );
  await assertMergeCommandErrorRetryFlow(commandErrorHarness);
}

async function runCandidateCommandErrorSelfTest(): Promise<void> {
  const candidateErrorRaw = {
    outcome: 'command-error',
    stage: 'candidate-capture',
    target: 'series:series:sample',
    branch: 'worktree-sample',
    controlRoot: 'D:\\repo',
    command: ['git', '-C', 'D:\\repo', 'rev-parse', '--verify', '--quiet', 'refs/heads/worktree-sample'],
    status: 1,
    signal: null,
    stdout: '',
    stderr: 'warning: ignoring broken ref refs/heads/worktree-sample',
    blockedReason: 'managed branch ref could not be resolved to a full commit',
    remedy: 'restore worktree-sample to the intended managed ref and rerun review'
  };
  const candidateErrorHarness = createDMergeIterationHarness([{ outcome: 'command-error', raw: candidateErrorRaw }]);
  assert(
    (await runPairIteration(
      candidateErrorHarness.adopted,
      candidateErrorHarness.config,
      { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      candidateErrorHarness.connector,
      candidateErrorHarness.effects,
      candidateErrorHarness.operational
    )) === 'stop',
    'expected candidate-capture command error to bench instead of escaping'
  );
  assert(
    candidateErrorHarness.logs.some((message) =>
      [
        'merge reconciliation command error',
        'candidate-capture',
        'series:series:sample',
        'worktree-sample',
        'D:\\\\repo',
        'rev-parse',
        '"status":1',
        '"signal":null',
        'ignoring broken ref',
        'managed branch ref could not be resolved to a full commit',
        'rerun review'
      ].every((fragment) => message.includes(fragment))
    ),
    'expected candidate-capture bench to preserve the complete lifecycle diagnostic'
  );
}

export async function runMergeReconciliationIterationSelfTests(): Promise<void> {
  await runRecordedMergeReconciliationSelfTest();
  await runUnrelatedSpentRetryableBenchSelfTest();
  await runDeferredMergeReconciliationSelfTests();
  await runContainmentCommandErrorSelfTest();
  await runCandidateCommandErrorSelfTest();
}

export async function runWatchSourceSnapshotSelfTests(): Promise<void> {
  const expectedPaths = watchSourcePaths();
  const expectedSnapshot = {
    files: expectedPaths.map((filePath) => ({ filePath, sourceText: `source:${filePath}` }))
  };
  let reads = 0;
  const snapshot = await readWatchSourceSnapshot({
    readWatchSources: () =>
      Promise.resolve().then(() => {
        reads += 1;
        return expectedSnapshot;
      })
  });
  assert(reads === 1, `expected one runtime source snapshot read, got ${reads}`);
  assert(
    expectedPaths.some((filePath) => filePath.endsWith(path.join('pair-orchestrator', 'wake-actions.ts'))),
    'expected internal pair runtime dependencies to participate in reload detection'
  );
  assert(
    sameWatchSourceSnapshot(snapshot, { files: snapshot.files.map((file) => ({ ...file })) }),
    'expected identical watch source snapshots to compare equal'
  );
  const changedInternalPath = requiredPath(expectedPaths, path.join('pair-orchestrator', 'wake-actions.ts'));
  assert(
    !sameWatchSourceSnapshot(snapshot, {
      files: snapshot.files.map((file) =>
        file.filePath === changedInternalPath ? { ...file, sourceText: `${file.sourceText}:changed` } : file
      )
    }),
    'expected internal runtime dependency changes to force reload'
  );
  const advanced = {
    files: snapshot.files.map((file) =>
      file.filePath === changedInternalPath ? { ...file, sourceText: `${file.sourceText}:changed` } : file
    )
  };
  assert(
    changedWatchSourcePaths(snapshot, advanced).join(',') === changedInternalPath,
    'expected the changed source path to be named exactly'
  );
  assert(
    reloadableSourceChange({ launch: snapshot, current: advanced, uncommittedPaths: [] }),
    'expected a committed source change to reload'
  );
  assert(
    !reloadableSourceChange({ launch: snapshot, current: advanced, uncommittedPaths: [changedInternalPath] }),
    'expected an uncommitted-only source change to hold the running code instead of killing the pass'
  );
  const alsoCommitted = {
    files: advanced.files.map((file, index) => (index === 0 ? { ...file, sourceText: 'committed:change' } : file))
  };
  assert(
    reloadableSourceChange({ launch: snapshot, current: alsoCommitted, uncommittedPaths: [changedInternalPath] }),
    'expected a committed change beside an uncommitted edit to still reload'
  );
  assert(
    !reloadableSourceChange({ launch: snapshot, current: snapshot, uncommittedPaths: [] }),
    'expected an unchanged snapshot never to reload'
  );
}
