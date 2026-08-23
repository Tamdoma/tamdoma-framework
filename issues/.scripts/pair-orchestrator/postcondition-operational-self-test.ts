#!/usr/bin/env bun

import type { BlockCounterState, CFixCounter } from './adoption-lock-policy';
import { reduceBlockCounter, reduceCFixCounter, releaseBlockCounter, shouldNotifyGate } from './adoption-lock-policy';
import {
  type CommandRequest,
  CommandExecutionError,
  OrchestratorRefusalError,
  type RefusalClass
} from './command-boundaries';
import { TRANSPORT_READ_RETRY_LIMIT, decideTransportRetry } from './connector-contract';
import { BENCH_RETRY_COOLDOWN_MS } from './driver-model';
import { benchOnError, errorBenchHolds } from './failure-recovery';
import type { BenchRecord } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, createTestConnector } from './test-harness';

export function runOperationalCounterSelfTests(covered: Set<RefusalClass>): void {
  assert(
    shouldNotifyGate(undefined, 'key') && !shouldNotifyGate('key', 'key') && shouldNotifyGate('key', 'other'),
    'expected gate dedupe tuple behavior'
  );
  const counter: CFixCounter = { count: 0, cap: 2, phase: 'C-fix' };
  const first = reduceCFixCounter(counter, 'C-fix', 'repair-completed');
  assert(first.kind === 'continue' && first.state.count === 1, 'expected first C-fix count');
  const second = reduceCFixCounter(first.state, 'C-fix', 'repair-completed');
  assert(second.kind === 'stop' && second.state.count === 2, 'expected stop at C-fix cap');
  assert(reduceCFixCounter(second.state, 'C-ready', 'observe').state.count === 0, 'expected C-fix reset outside phase');
  const blockCounterStart: BlockCounterState = { seenIds: new Set(), count: 0, cap: 2 };
  const blockCounterFirst = reduceBlockCounter(blockCounterStart, ['block-1']);
  assert(
    blockCounterFirst.kind === 'continue' && blockCounterFirst.state.count === 1,
    'expected first unresolved block to increment once'
  );
  assert(
    reduceBlockCounter(blockCounterFirst.state, ['block-1']).state.count === 1,
    'expected polling the same unresolved block not to increment'
  );
  const blockCounterSecond = reduceBlockCounter(blockCounterFirst.state, ['block-1', 'block-2']);
  assert(
    blockCounterSecond.kind === 'stop' && blockCounterSecond.state.count === 2,
    'expected every newly observed unresolved block to stop at the configured limit while an older block remains active'
  );
  const blockCounterAtCap = reduceBlockCounter(blockCounterSecond.state, []);
  assert(
    blockCounterAtCap.kind === 'stop' && blockCounterAtCap.state.count === 2,
    'expected resolved blocks to retain the seen count and the cap to stay latched'
  );
  assert(
    reduceBlockCounter(blockCounterSecond.state, ['block-1']).kind === 'stop',
    'expected polling a seen block at cap to remain stopped until driver restart'
  );
  const blockCounterReleased = releaseBlockCounter(blockCounterSecond.state, 'standing');
  assert(
    blockCounterReleased.count === 0 && blockCounterReleased.seenIds === blockCounterSecond.state.seenIds,
    'expected release to reset the count while preserving seen block ids'
  );
  assert(
    reduceBlockCounter(blockCounterReleased, ['block-1', 'block-2']).state.count === 0,
    'expected unresolved ids observed before release not to recount'
  );
  const blockCounterAfterRelease = reduceBlockCounter(blockCounterReleased, ['block-1', 'block-2', 'block-3']);
  assert(
    blockCounterAfterRelease.kind === 'continue' && blockCounterAfterRelease.state.count === 1,
    'expected one new block id to count from zero after release'
  );
  covered.add('c-fix-cap');
}

export function runTransportRetrySelfTests(): void {
  const request: CommandRequest = { command: 'herdr', args: ['agent', 'wait'], cwd: '.', timeoutMs: 1 };
  const error = new CommandExecutionError(request, 'nonzero-exit', 1, '', 'transport failure', 'failed');
  const attempts = Array.from({ length: TRANSPORT_READ_RETRY_LIMIT }, (_, attempt) =>
    decideTransportRetry(attempt, error)
  );
  assert(
    attempts.every((decision) => decision.kind === 'retry'),
    'expected a read-only transport failure to retry through the bounded limit'
  );
  const delays = attempts.map((decision, attempt) => {
    assert(decision.kind === 'retry' && decision.nextAttempt === attempt + 1, 'expected each retry to be numbered');
    return decision.kind === 'retry' ? decision.delayMs : 0;
  });
  assert(
    delays.every((delayMs, index) => delayMs > (delays[index - 1] ?? 0)),
    `expected the wait between retries to widen with the attempt, observed ${JSON.stringify(delays)}`
  );
  assert(
    decideTransportRetry(TRANSPORT_READ_RETRY_LIMIT, error).kind === 'raise',
    'expected the bounded retry budget to raise once spent'
  );
  const paneRead: CommandRequest = { command: 'herdr', args: ['pane', 'read'], cwd: '.', timeoutMs: 1 };
  const streamingPane = new CommandExecutionError(paneRead, 'timeout', null, '', 'timed out', 'failed');
  assert(
    decideTransportRetry(0, streamingPane).kind === 'retry' &&
      decideTransportRetry(TRANSPORT_READ_RETRY_LIMIT - 1, streamingPane).kind === 'retry',
    'expected a pane read that timed out against a streaming pane to retry rather than bench the lane'
  );
  const promptRequest: CommandRequest = { command: 'herdr', args: ['agent', 'prompt'], cwd: '.', timeoutMs: 1 };
  const promptError = new CommandExecutionError(promptRequest, 'nonzero-exit', 1, '', 'agent_prompt_stalled', 'failed');
  assert(
    decideTransportRetry(0, promptError).kind === 'raise',
    'expected prompt submission failures not to bypass delivery observation through transport retry'
  );
  const lifecycleRequest: CommandRequest = {
    command: 'bun',
    args: ['lifecycle.ts', 'phase', 'issue', 'sample'],
    cwd: '.',
    timeoutMs: 1
  };
  const lifecycleError = new CommandExecutionError(lifecycleRequest, 'nonzero-exit', 1, '', 'missing issue', 'failed');
  assert(
    decideTransportRetry(0, lifecycleError).kind === 'raise',
    'expected lifecycle failures to propagate without dispatch retry'
  );
}

function errorBenchFixture(headAtBench: string, retryable: boolean): BenchRecord {
  return {
    key: 'error|no-binding|resolve failed',
    recordReason: 'resolve failed',
    resume: { kind: 'pair-context', value: 'error|no-binding' },
    kind: 'error',
    headAtBench,
    retryable,
    benchedAt: 0,
    retries: 0
  };
}

export async function runErrorBenchConstructionSelfTests(): Promise<void> {
  const harness = createRunIterationHarness();
  const connector = createTestConnector({ notify: (): Promise<void> => Promise.resolve() });
  const operational = createOperationalState();
  const request: CommandRequest = {
    command: 'herdr',
    args: ['api', 'snapshot'],
    cwd: 'D:\\repo',
    timeoutMs: 1
  };
  const commandError = new CommandExecutionError(request, 'nonzero-exit', 1, '', 'pane read failed', 'failed');
  await benchOnError('wX:t1', 'sample', commandError, 'D:\\repo', connector, harness.effects, operational);
  const initial = operational.benched.get('wX:t1');
  assert(
    initial?.retryable === true && initial.retries === 0,
    `expected direct command errors to construct an unspent retryable bench, got ${JSON.stringify(initial)}`
  );
  operational.benched.set('wX:t1', { ...initial, retries: 1 });
  await benchOnError('wX:t1', 'sample', commandError, 'D:\\repo', connector, harness.effects, operational);
  assert(operational.benched.get('wX:t1')?.retries === 1, 'expected same-key command failure to preserve retries');

  const changedError = new CommandExecutionError(request, 'nonzero-exit', 1, '', 'different failure', 'failed');
  await benchOnError('wX:t1', 'sample', changedError, 'D:\\repo', connector, harness.effects, operational);
  assert(operational.benched.get('wX:t1')?.retries === 0, 'expected a changed error key to receive a fresh budget');

  const refusal = new OrchestratorRefusalError('snapshot-envelope', commandError.message, {}, commandError);
  await benchOnError('wX:t2', 'sample', refusal, 'D:\\repo', connector, harness.effects, operational);
  assert(
    operational.benched.get('wX:t2')?.retryable === false,
    'expected a refusal with command evidence to remain non-retryable'
  );

  const evidenceBlip = new OrchestratorRefusalError(
    'pair-evidence-absent',
    'Expected exactly one registry-visible claude pane for declared slot a, got 0'
  );
  await benchOnError('wX:t3', 'sample', evidenceBlip, 'D:\\repo', connector, harness.effects, operational);
  const evidenceBench = operational.benched.get('wX:t3');
  assert(
    evidenceBench?.retryable === true && evidenceBench.retries === 0,
    `expected a pair-evidence-absent refusal to construct an unspent retryable bench, got ${JSON.stringify(evidenceBench)}`
  );
}

export async function runErrorBenchHoldSelfTests(): Promise<void> {
  const headA = 'a'.repeat(40);
  const headB = 'b'.repeat(40);
  let currentHead = headA;
  const effects = {
    execute: (request: CommandRequest): Promise<{ exitStatus: number; stdout: string; stderr: string }> =>
      Promise.resolve({
        exitStatus: 0,
        stdout: request.args[0] === 'worktree' ? 'worktree D:/control-root\n' : `${currentHead}\n`,
        stderr: ''
      }),
    fileExists: (): Promise<boolean> => Promise.resolve(false),
    now: (): string => new Date(0).toISOString(),
    writeTextAtomic: (): Promise<void> => Promise.resolve()
  };
  const errorBench = errorBenchFixture(headA, false);
  const operational = createOperationalState();
  operational.benched.set('wX:t1', errorBench);
  assert(
    await errorBenchHolds('wX:t1', 'D:/control-root', effects, operational),
    'expected an error bench to hold while the control-root head is unchanged'
  );
  assert(operational.benched.has('wX:t1'), 'expected a holding error bench to keep its record');
  assert(
    !(await errorBenchHolds('wX:t2', 'D:/control-root', effects, operational)),
    'expected a tab without a bench record not to hold'
  );
  operational.benched.set('wX:t3', { ...errorBench, kind: 'state', retryable: true });
  assert(
    !(await errorBenchHolds('wX:t3', 'D:/control-root', effects, operational)),
    'expected state benches to stay outside the error-bench hold'
  );
  currentHead = headB;
  assert(
    !(await errorBenchHolds('wX:t1', 'D:/control-root', effects, operational)),
    'expected a control-root head advance to release the error bench'
  );
  assert(
    !operational.benched.has('wX:t1'),
    'expected the released error bench record to be deleted for a fresh attempt'
  );
}

export async function runRetryableErrorBenchHoldSelfTests(): Promise<void> {
  const head = 'a'.repeat(40);
  let nowMs = BENCH_RETRY_COOLDOWN_MS - 1;
  const effects = {
    execute: (request: CommandRequest): Promise<{ exitStatus: number; stdout: string; stderr: string }> =>
      Promise.resolve({
        exitStatus: 0,
        stdout: request.args[0] === 'worktree' ? 'worktree D:/control-root\n' : `${head}\n`,
        stderr: ''
      }),
    fileExists: (): Promise<boolean> => Promise.resolve(false),
    now: (): string => new Date(nowMs).toISOString(),
    writeTextAtomic: (): Promise<void> => Promise.resolve()
  };
  const operational = createOperationalState();
  operational.benched.set('wX:t4', errorBenchFixture(head, true));
  assert(
    await errorBenchHolds('wX:t4', 'D:/control-root', effects, operational),
    'expected an unspent retryable error bench to hold before cooldown'
  );
  nowMs = BENCH_RETRY_COOLDOWN_MS;
  assert(
    !(await errorBenchHolds('wX:t4', 'D:/control-root', effects, operational)) &&
      operational.benched.get('wX:t4')?.retries === 1,
    'expected the outer gate to spend the retry before one post-cooldown release'
  );
  assert(
    await errorBenchHolds('wX:t4', 'D:/control-root', effects, operational),
    'expected a spent retryable error bench to hold'
  );
}
