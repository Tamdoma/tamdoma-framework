#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../lifecycle';
import type { DeliveredPendingStart } from './adoption-lock-policy';
import type { AgentStatus, CommandRequest, SessionSnapshot } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import { submittedPromptFixture } from './delivery-self-test-fixtures';
import { BENCH_RETRY_COOLDOWN_MS, NO_PROGRESS_DISPATCH_CAP, STALE_SUPPRESSION_CAP } from './driver-model';
import type { CommandResult } from './diagnostics-rendering';
import { benchOnError, errorBenchHolds } from './failure-recovery';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { WatchHostOptions } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { pairSnapshotFixture } from './endpoint-self-test-fixtures';
import { runPairIteration } from './pair-iteration';
import { NO_PROGRESS_CAP_EXIT_CLASS } from './pair-iteration-dispatch';
import { STALE_SUPPRESSION_CAP_EXIT_CLASS } from './pair-iteration-gates';
import { benchPostconditionSurfaceKey } from './postcondition-policy';
import { retryableTransportError } from './prompt-surface-self-test';
import { createOperationalState } from './reconciliation-scheduler';
import { parseArtifactState, standardAction } from './reducer-model';
import { completeArtifactSources, completeRecords, statusFixture, templateConfig } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';
import { createDispatchingIterationConnector } from './wip-queue-self-test';

// The dispatch-hygiene contract, reproduced from the run that paid for it: a step that settles
// without progress is re-sent only when its own postcondition surface moves, identical re-sends are
// capped, and a transport failure re-probes instead of parking a ready lane for good.

const EXECUTE_RECORDS = {
  'implementation.position.a': 'complete',
  'implementation.position.b': 'complete',
  'implementation.synthesize': 'complete'
} as const;

const OPTIONS: WatchHostOptions = {
  execRoot: 'D:\\repo',
  workspaceId: 'workspace-1',
  paneId: 'pane-driver',
  launchOwner: { kind: 'operator-shell-owned' },
  once: true,
  pauseFilePath: 'pause.flag'
};

interface HeadState {
  head: string;
}

// The driver's own release valve for a benched pass: a control-root head carrying a code path
// re-verifies the bench once, which is the only way an identical re-dispatch still happens at all.
function headAdvancingEffects(
  state: DeliveryFixtureState,
  config: IssuesOrchestrator,
  head: HeadState,
  clock: { nowMs: number }
): HostEffects {
  const base = deliveryFixtureEffects(state, config);
  return {
    ...base,
    now: (): string => new Date(clock.nowMs).toISOString(),
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (request.command === 'git' && request.args.includes('worktree'))
          return { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' };
        if (request.command === 'git' && request.args.includes('--name-only'))
          return { exitStatus: 0, stdout: 'README.md\n', stderr: '' };
        if (request.command === 'git') return { exitStatus: 0, stdout: `${head.head}\n`, stderr: '' };
        return base.execute(request);
      })
  };
}

function dispatchingState(): DeliveryFixtureState {
  return {
    phase: 'I-ready',
    status: statusFixture('implementation.execute', undefined, EXECUTE_RECORDS),
    artifacts: completeArtifactSources()
  };
}

function staleSuppressionState(): DeliveryFixtureState {
  return {
    phase: 'I-ready',
    status: statusFixture('implementation.execute', undefined, completeRecords()),
    artifacts: completeArtifactSources()
  };
}

interface StaleIterationScenario {
  state: DeliveryFixtureState;
  operational: ReturnType<typeof createOperationalState>;
  submits: string[];
  outcomes: string[];
  run: () => Promise<string>;
}

function staleIterationScenario(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  runId: string
): StaleIterationScenario {
  const state = staleSuppressionState();
  const submits: string[] = [];
  const outcomes: string[] = [];
  const effects: HostEffects = {
    ...deliveryFixtureEffects(state, config),
    appendText: (_filePath: string, content: string): Promise<void> =>
      Promise.resolve().then(() => void outcomes.push(content))
  };
  const operational = createOperationalState({
    kind: 'available',
    run: { runId, filePath: `${runId}.jsonl` },
    nextReferenceNumber: 1
  });
  const adopted = adoptedPairFixture(pair, state.phase, state.status);
  const connector = createDispatchingIterationConnector(pair, submits);
  const run = (): Promise<string> => runPairIteration(adopted, config, OPTIONS, connector, effects, operational);
  return { state, operational, submits, outcomes, run };
}

// Scenario 1: the 14-identical-dispatch storm. The step settles without progress, its artifacts never
// move, and every control-root advance re-verifies the bench. The cap stops the re-sends at
// `NO_PROGRESS_DISPATCH_CAP` and opens a named block instead of paying another model turn.
export async function runNoProgressDispatchCapSelfTest(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const state = dispatchingState();
  const head: HeadState = { head: '1'.repeat(40) };
  const clock = { nowMs: Date.parse('2026-08-18T02:21:00.000Z') };
  const submits: string[] = [];
  const notifications: string[] = [];
  const outcomes: string[] = [];
  const effects: HostEffects = {
    ...headAdvancingEffects(state, config, head, clock),
    appendText: (_filePath: string, content: string): Promise<void> =>
      Promise.resolve().then(() => void outcomes.push(content))
  };
  const operational = createOperationalState({
    kind: 'available',
    run: { runId: 'no-progress-cap', filePath: 'no-progress-cap.jsonl' },
    nextReferenceNumber: 1
  });
  const adopted = adoptedPairFixture(pair, state.phase, state.status);
  const connector = createDispatchingIterationConnector(pair, submits, notifications);
  const run = (): Promise<string> => runPairIteration(adopted, config, OPTIONS, connector, effects, operational);

  await run();
  const afterFirst = submits.length;
  assert(afterFirst > 0, 'expected the first dispatch to reach a pane');
  for (let advance = 1; advance <= NO_PROGRESS_DISPATCH_CAP; advance += 1) {
    head.head = `${advance + 1}`.repeat(40);
    await run();
    assert(
      submits.length > afterFirst * advance,
      `expected re-dispatch ${advance} within the cap to reach a pane, got ${submits.length} submits`
    );
  }
  const atCap = submits.length;
  head.head = '9'.repeat(40);
  const blocked = await run();
  assert(
    blocked === 'stop' && submits.length === atCap,
    `expected the pass past the cap to open a block rather than dispatch, got ${blocked}/${submits.length}`
  );
  assert(
    notifications.some((title) => title.includes('No-progress dispatch cap reached')),
    `expected an operator-visible cap block, got ${notifications.join('|')}`
  );
  assert(
    outcomes.some((entry) => entry.includes(NO_PROGRESS_CAP_EXIT_CLASS)),
    'expected the cap to record its own exit class'
  );
  const bench = operational.benched.get(pair.tabId);
  assert(
    bench?.resume.kind === 'postcondition-surface' && bench.retryable === false,
    `expected the cap bench to hold on the unmet surface, got ${JSON.stringify(bench)}`
  );
  await runStaleSuppressionCapSelfTest(pair);
}

async function runStaleSuppressionCapSelfTest(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const threshold = staleIterationScenario(pair, config, 'stale-suppression-cap');
  assert((await threshold.run()) === 'idle', 'expected the first stale suppression to stay idle');
  assert(threshold.operational.benched.get(pair.tabId) === undefined, 'expected no bench after one stale suppression');
  assert((await threshold.run()) === 'idle', 'expected the second stale suppression to stay idle');
  assert(threshold.operational.benched.get(pair.tabId) === undefined, 'expected no bench before the stale cap');
  assert((await threshold.run()) === 'stop', 'expected the third stale suppression to bench the pair');

  const capped = threshold.operational.benched.get(pair.tabId);
  assert(
    capped?.kind === 'state' &&
      capped.retryable === false &&
      capped.recordReason.includes('implementation.execute') &&
      capped.recordReason.includes(`count ${STALE_SUPPRESSION_CAP}`),
    `expected one named non-retryable stale cap bench, got ${JSON.stringify(capped)}`
  );
  assert(
    threshold.outcomes.filter((entry) => entry.includes(STALE_SUPPRESSION_CAP_EXIT_CLASS)).length === 1,
    'expected exactly one stale cap outcome'
  );
  assert(threshold.submits.length === 0, 'expected stale suppressions to produce no dispatch');

  const cappedKey = capped?.key;
  assert((await threshold.run()) === 'idle', 'expected the first unchanged iteration to resume from the bench');
  assert((await threshold.run()) === 'idle', 'expected later unchanged iterations to remain on the bench');
  assert(threshold.submits.length === 0, 'expected unchanged post-cap iterations to produce no dispatch');
  assert(
    threshold.operational.benched.get(pair.tabId)?.key === cappedKey,
    'expected unchanged post-cap iterations to keep the original bench'
  );
  assert(
    threshold.outcomes.filter((entry) => entry.includes(STALE_SUPPRESSION_CAP_EXIT_CLASS)).length === 1,
    'expected unchanged post-cap iterations not to create a second bench'
  );

  const reset = staleIterationScenario(pair, config, 'stale-suppression-reset');
  assert((await reset.run()) === 'idle', 'expected the identity-reset fixture to start idle');
  assert((await reset.run()) === 'idle', 'expected identical stale suppressions to remain below the cap');
  reset.state.status = statusFixture('repair.execute', undefined, completeRecords());
  assert((await reset.run()) === 'idle', 'expected a changed stale step to reset the suppression run');
  assert(reset.operational.benched.get(pair.tabId) === undefined, 'expected the reset suppression not to bench');
}

export function runPostconditionRunStatusSurfaceSelfTest(): void {
  const action = standardAction('check-review-a', 'a', 'check_review');
  const artifacts = parseArtifactState(
    completeArtifactSources(),
    statusFixture('check.review', undefined, completeRecords())
  );
  const before = {
    phase: 'C-ready' as const,
    status: statusFixture('check.review', undefined, completeRecords()),
    artifacts
  };
  const after = {
    ...before,
    status: statusFixture('check.review', { a: 'merge-ready' }, completeRecords())
  };
  assert(
    benchPostconditionSurfaceKey([action], before) !== benchPostconditionSurfaceKey([action], after),
    'expected the check slot verdict to change its own no-progress postcondition surface'
  );
}

// Scenario 3, the inverse direction: a settled-pane read that fails while the pane streams is
// transient. The bench re-probes on its own cooldown at the next sweep and dispatches once the read
// succeeds — no state change was needed and no ready lane parked.
export async function runTransportReprobeRecoverySelfTest(pair: DiscoveredPair): Promise<void> {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const state = dispatchingState();
  const clock = { nowMs: Date.parse('2026-08-18T08:51:00.000Z') };
  const submits: string[] = [];
  const transport = { failures: 0 };
  const connector: HerdrConnector = createTestConnector({
    ...createDispatchingIterationConnector(pair, submits),
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => pairSnapshotFixture(pair)),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        if (transport.failures < 2) {
          transport.failures += 1;
          throw retryableTransportError(pane.paneId, transport.failures);
        }
        submits.push(pane.paneId);
        return submittedPromptFixture(pane, text);
      })
  });
  const effects: HostEffects = {
    ...deliveryFixtureEffects(state, config),
    now: (): string => new Date(clock.nowMs).toISOString()
  };
  const operational = createOperationalState({
    kind: 'available',
    run: { runId: 'transport-reprobe', filePath: 'transport-reprobe.jsonl' },
    nextReferenceNumber: 1
  });
  const adopted = adoptedPairFixture(pair, state.phase, state.status);
  const run = (): Promise<string> => runPairIteration(adopted, config, OPTIONS, connector, effects, operational);

  await run();
  const firstBench = operational.benched.get(pair.tabId);
  assert(
    firstBench?.reprobe === true && firstBench.retryable,
    `expected a re-probing transport bench, got ${JSON.stringify(firstBench)}`
  );
  clock.nowMs += BENCH_RETRY_COOLDOWN_MS;
  await run();
  assert(submits.length === 0, 'expected the second read failure to re-bench without reaching a pane');
  assert(
    operational.benched.get(pair.tabId)?.retryTerminal === undefined,
    'expected the second transport failure to stay re-probable rather than terminalize the lane'
  );
  clock.nowMs += BENCH_RETRY_COOLDOWN_MS;
  await run();
  assert(
    submits.length > 0,
    `expected the cooled re-probe to dispatch once the read succeeded, got ${submits.length} submits`
  );
}

// Scenario 4, the reference half: a merged issue's folder is gone, so `lifecycle.ts resolve` refuses
// for good. The reference is reaped rather than re-resolved on every control-root advance, next to
// the stale footprint the same merge leaves behind.
export async function runMergedReferenceReapSelfTest(): Promise<void> {
  const config: IssuesOrchestrator = templateConfig();
  const heads = { head: '1'.repeat(40) };
  const reference = { materialized: false };
  const effects: HostEffects = {
    ...deliveryFixtureEffects(dispatchingState(), config),
    now: (): string => '2026-08-18T05:00:00.000Z',
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve(
        reference.materialized &&
          ['issues/open/merge-note-payload-growth.md', 'issues/open/merge-note-payload-growth/state.yaml'].some(
            (candidate) => filePath.replace(/\\/g, '/').endsWith(candidate)
          )
      ),
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() =>
        request.args.includes('worktree')
          ? { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' }
          : { exitStatus: 0, stdout: `${heads.head}\n`, stderr: '' }
      )
  };
  const operational = createOperationalState();
  const connector = createTestConnector({ notify: (): Promise<void> => Promise.resolve() });
  const commandFailure = new CommandExecutionError(
    {
      command: 'bun',
      args: ['issues/.scripts/lifecycle.ts', 'resolve', 'merge-note-payload-growth'],
      cwd: 'D:\\repo',
      timeoutMs: 1
    },
    'nonzero-exit',
    1,
    '',
    'Expected merge-note-payload-growth at issues/open/merge-note-payload-growth/state.yaml or as a leaf',
    'resolve failed'
  );
  const refusal = new OrchestratorRefusalError(
    'no-binding',
    'No lifecycle target matches tab label "merge-note-payload-growth"',
    {},
    commandFailure
  );
  await benchOnError('tab-merged', 'merge-note-payload-growth', refusal, 'D:\\repo', connector, effects, operational);
  heads.head = '2'.repeat(40);
  assert(
    !(await errorBenchHolds('tab-merged', 'D:\\repo', effects, operational)),
    'expected the first dead reference to be re-resolved once, in case its issue is still being seeded'
  );
  await benchOnError('tab-merged', 'merge-note-payload-growth', refusal, 'D:\\repo', connector, effects, operational);
  assert(
    operational.benched.get('tab-merged')?.reaped === true,
    'expected the repeated no-binding refusal to reap the reference'
  );
  heads.head = '3'.repeat(40);
  assert(
    await errorBenchHolds('tab-merged', 'D:\\repo', effects, operational),
    'expected a reaped reference to stay reaped across control-root advances'
  );
  reference.materialized = true;
  assert(
    !(await errorBenchHolds('tab-merged', 'D:\\repo', effects, operational)) &&
      operational.benched.get('tab-merged') === undefined,
    'expected the exact seed or lifecycle root materializing to revive a pre-seed tab without restarting the host'
  );
}

// Scenario 4, the series-root half: a series root consult container can never become a pair lane,
// and its series state.yaml is always on disk — so the refusal reaps terminally on first sight with
// no reference paths, instead of the release/re-refuse churn a no-binding bench would pay forever.
export async function runSeriesRootReferenceReapSelfTest(): Promise<void> {
  const config: IssuesOrchestrator = templateConfig();
  const heads = { head: '1'.repeat(40) };
  const effects: HostEffects = {
    ...deliveryFixtureEffects(dispatchingState(), config),
    now: (): string => '2026-08-18T05:00:00.000Z',
    fileExists: (): Promise<boolean> => Promise.resolve(true),
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() =>
        request.args.includes('worktree')
          ? { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' }
          : { exitStatus: 0, stdout: `${heads.head}\n`, stderr: '' }
      )
  };
  const operational = createOperationalState();
  const connector = createTestConnector({ notify: (): Promise<void> => Promise.resolve() });
  const commandFailure = new CommandExecutionError(
    {
      command: 'bun',
      args: ['issues/.scripts/lifecycle.ts', 'resolve', 'im-watchdog-supervision'],
      cwd: 'D:\\repo',
      timeoutMs: 1
    },
    'nonzero-exit',
    1,
    '',
    'Series root im-watchdog-supervision is a consult container, not a pair target',
    'resolve failed'
  );
  const refusal = new OrchestratorRefusalError(
    'series-root-tab',
    'Tab label "im-watchdog-supervision" names a series root consult container',
    {},
    commandFailure
  );
  await benchOnError('tab-series', 'im-watchdog-supervision', refusal, 'D:\\repo', connector, effects, operational);
  assert(
    operational.benched.get('tab-series')?.reaped === true,
    'expected a series-root refusal to reap terminally on first sight'
  );
  heads.head = '2'.repeat(40);
  assert(
    await errorBenchHolds('tab-series', 'D:\\repo', effects, operational),
    'expected a reaped series-root reference to hold across head advances even with its series state on disk'
  );
  assert(
    await errorBenchHolds('tab-series', 'D:\\repo', effects, operational, 'im-watchdog-supervision'),
    'expected a reaped series-root reference to keep holding while the tab label is unchanged'
  );
  assert(
    !(await errorBenchHolds('tab-series', 'D:\\repo', effects, operational, '01p-watchdog-fixture-etimedout')) &&
      operational.benched.get('tab-series') === undefined,
    'expected retargeting a reaped series-root tab to a new label to release the bench'
  );
}
