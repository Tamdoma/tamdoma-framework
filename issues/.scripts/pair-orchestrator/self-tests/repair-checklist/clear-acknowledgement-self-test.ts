#!/usr/bin/env bun

import type { CommandRequest, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from '../../command-boundaries';
import { CommandExecutionError } from '../../command-boundaries';
import type { HerdrConnector, OperationalState } from '../../connector-contract';
import type { ClearSlotSessionRequest } from '../../delivery-context';
import { classifyClearAcknowledgement, clearSlotSession } from '../../delivery-context';
import type { CommandResult } from '../../diagnostics-rendering';
import { createHerdrConnector } from '../../herdr-connector';
import { benchResumePolicy } from '../../iteration-context';
import { emptyComposerFixture } from '../../pair-binding-self-test';
import type { BenchRecord } from '../../postcondition-policy';
import { createOperationalState } from '../../reconciliation-scheduler';
import { snapshotFixture, statusFixture, targetFixture, templateConfig } from '../../self-test-fixtures';
import { assert, assertRejects, dispatchFixtureAttempt } from '../../test-harness';
import { connectorTestEffects, connectorTestPane } from '../../wake-host-self-test';
import { createImplementationEffects } from './clear-effects-self-test';
import type { RepairChecklistSelfTestContext } from './self-test-context';

const CLEAR_COMMAND = '/clear';

function composerFixture(body: string): string {
  return `────────────────────\n❯ ${body}\n────────────────────\n`;
}

export async function assertClearAcknowledgement(context: RepairChecklistSelfTestContext): Promise<void> {
  assertAcknowledgementClassification();
  await assertPiClearWaitsForAcknowledgement(context);
  await assertUnacknowledgedPiClearTimesOut(context);
  await assertForeignComposerAbandonsClear(context);
  await assertUnacknowledgedClearHoldsTheNextAction(context);
  assertUnacknowledgedClearBenchIsRetryable();
  await assertStagedClearIsNotForeignInput();
}

// The composer is the only reset-context acknowledgement pi exposes; every branch of that
// reading is a decision the driver acts on, so each is pinned here.
function assertAcknowledgementClassification(): void {
  const accepted = classifyClearAcknowledgement(emptyComposerFixture(), CLEAR_COMMAND);
  assert(accepted.kind === 'accepted', `expected an empty composer to accept the clear, got ${accepted.kind}`);
  const pending = classifyClearAcknowledgement(composerFixture(CLEAR_COMMAND), CLEAR_COMMAND);
  assert(pending.kind === 'pending', `expected the staged clear itself to stay pending, got ${pending.kind}`);
  const unrendered = classifyClearAcknowledgement('settled output only', CLEAR_COMMAND);
  assert(unrendered.kind === 'pending', `expected an unrecognized surface to stay pending, got ${unrendered.kind}`);
  const working = classifyClearAcknowledgement(` ⠧ Working...\n${emptyComposerFixture()}`, CLEAR_COMMAND);
  assert(working.kind === 'pending', `expected a working pi render to stay pending, got ${working.kind}`);
  const foreign = classifyClearAcknowledgement(composerFixture('operator text'), CLEAR_COMMAND);
  assert(
    foreign.kind === 'foreign' && foreign.body === 'operator text',
    'expected unrelated composer text to classify as foreign input'
  );
}

function clearRequest(
  context: RepairChecklistSelfTestContext,
  renders: readonly string[],
  operational: OperationalState
): ClearSlotSessionRequest {
  const reads: string[] = [];
  return {
    clearCommand: CLEAR_COMMAND,
    connector: {
      readPane: (): Promise<string> =>
        Promise.resolve().then(() => {
          const rendered = renders[Math.min(reads.length, renders.length - 1)];
          reads.push(rendered);
          return rendered;
        }),
      submitPrompt: (submittedPane, text) =>
        Promise.resolve().then(() => ({
          kind: 'delivered-pending-start' as const,
          submission: {
            pane: submittedPane,
            text,
            promptHead: text,
            transcriptBaseline: undefined,
            channel: 'raw-pane' as const
          }
        })),
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot observation during an in-place pi clear');
        }),
      observeStart: (): Promise<never> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected observeStart during clear observation');
        }),
      observeEnd: (): Promise<never> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected observeEnd during clear observation');
        })
    },
    operational,
    pair: context.pair,
    slot: 'b',
    sleep: (): Promise<void> => Promise.resolve()
  };
}

// Regression: pi /clear keeps its session id, so submission proves nothing. The clear resolves
// only once the composer is observed empty, and it still never consults the Herdr snapshot — a
// stale registry entry must not replace the live transcript-owned session id.
async function assertPiClearWaitsForAcknowledgement(context: RepairChecklistSelfTestContext): Promise<void> {
  const operational = createOperationalState();
  const pane = context.pair.slots.b;
  const cleared = await clearSlotSession(
    clearRequest(
      context,
      [composerFixture(CLEAR_COMMAND), composerFixture(CLEAR_COMMAND), emptyComposerFixture()],
      operational
    )
  );
  assert(
    cleared.kind === 'cleared' && cleared.pair.slots.b.sessionId === pane.sessionId && cleared.pair === context.pair,
    `expected an acknowledged in-place pi clear to keep the pair and session id, got ${cleared.kind}`
  );
  assert(
    operational.stagedClears.get(pane.paneId) === undefined,
    'expected an acknowledged clear to release its staged-clear claim'
  );
}

// Regression: a clear whose text never leaves the composer must not report success, and the
// driver keeps its staged-clear claim so a later attempt can reclaim its own text.
async function assertUnacknowledgedPiClearTimesOut(context: RepairChecklistSelfTestContext): Promise<void> {
  const operational = createOperationalState();
  const unacknowledged = await clearSlotSession(clearRequest(context, [composerFixture(CLEAR_COMMAND)], operational));
  assert(
    unacknowledged.kind === 'unacknowledged',
    `expected a composer that never empties to leave the clear unacknowledged, got ${unacknowledged.kind}`
  );
  assert(
    operational.stagedClears.get(context.pair.slots.b.paneId) === CLEAR_COMMAND,
    'expected an unacknowledged clear to retain its staged-clear claim for the next attempt'
  );
}

// Regression: foreign composer text is not the driver's clear, so the claim is released and the
// clear reports unacknowledged immediately rather than waiting out the whole window.
async function assertForeignComposerAbandonsClear(context: RepairChecklistSelfTestContext): Promise<void> {
  const operational = createOperationalState();
  const unacknowledged = await clearSlotSession(clearRequest(context, [composerFixture('operator text')], operational));
  assert(
    unacknowledged.kind === 'unacknowledged',
    `expected foreign composer text to leave the clear unacknowledged, got ${unacknowledged.kind}`
  );
  assert(
    operational.stagedClears.get(context.pair.slots.b.paneId) === undefined,
    'expected foreign composer text to release the driver staged-clear claim'
  );
}

// Regression (session-65): the next action must not be sent while the composer may still hold
// the clear. The attempt yields `clear-unacknowledged` after the clear submission and sends
// nothing further.
async function assertUnacknowledgedClearHoldsTheNextAction(context: RepairChecklistSelfTestContext): Promise<void> {
  const { layout, mergeEffects, pair, pairPath } = context;
  const sends: string[] = [];
  const held = await dispatchFixtureAttempt({
    adopted: {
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
      pairPath,
      released: false,
      identitySource: 'snapshot'
    },
    action: { kind: 'standard', id: 'implementation-execute', slot: 'b', semanticKey: 'implementation_execute' },
    config: { ...templateConfig(), context_ceiling: { claude: 200_000, pi: 1 } },
    execRoot: 'D:\\repo',
    connector: {
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
      readPane: (): Promise<string> => Promise.resolve().then(() => composerFixture(CLEAR_COMMAND)),
      sendText: (_paneId: string, text: string): Promise<void> =>
        Promise.resolve().then(() => {
          sends.push(text);
        }),
      sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: createImplementationEffects(mergeEffects),
    operational: createOperationalState()
  });
  assert(
    held.kind === 'clear-unacknowledged' && sends.length === 1 && sends[0] === CLEAR_COMMAND,
    `expected an unacknowledged clear to hold the action, got ${held.kind} after sends ${sends.join('|')}`
  );
}

// Regression: the blocked clear is the only thing that could produce the state change a
// state-only bench waits for, so its bench must classify as a cooldown retry.
function assertUnacknowledgedClearBenchIsRetryable(): void {
  const record = (retryable: boolean): BenchRecord => ({
    key: 'state-key',
    recordReason: 'clear unacknowledged',
    resume: { kind: 'adopted-state', value: 'state-key' },
    kind: 'state',
    headAtBench: 'head',
    retryable,
    benchedAt: 0,
    retries: 0
  });
  assert(
    benchResumePolicy(record(true)) === 'cooldown-retry',
    'expected the retryable clear-unacknowledged bench to resume through the cooldown retry'
  );
  assert(
    benchResumePolicy(record(false)) === 'state-change-only',
    'expected a non-retryable state bench to remain state-change-only'
  );
}

// Regression (session-65): a composer holding the driver's own unacknowledged clear is not
// foreign operator input. Re-submitting that same clear reclaims the staged text; submitting a
// different prompt over it is still refused, so the decided reset is never skipped.
async function assertStagedClearIsNotForeignInput(): Promise<void> {
  const pane = connectorTestPane('b');
  const reclaimCalls: string[] = [];
  const reclaiming = stagedClearConnector(pane.paneId, reclaimCalls);
  await reclaiming.submitPrompt(pane, CLEAR_COMMAND, { expectation: 'clear' });
  assert(
    reclaimCalls.includes(`pane send-keys ${pane.paneId}`),
    'expected the driver to reclaim its own staged clear before re-submitting it'
  );
  const refusedCalls: string[] = [];
  const refusing = stagedClearConnector(pane.paneId, refusedCalls);
  await assertRejects(async (): Promise<void> => {
    await refusing.submitPrompt(pane, 'implement the plan');
  }, 'Raw pane delivery refused on a non-empty or non-input surface');
  assert(
    !refusedCalls.includes(`pane send-keys ${pane.paneId}`),
    'expected a different prompt over the staged clear to refuse before touching the composer'
  );
}

// A pane whose composer holds the driver's own unacknowledged clear until the driver reclaims it
// with ctrl+u, over an operational state that still carries the staged-clear claim.
function stagedClearConnector(paneId: string, calls: string[]): HerdrConnector {
  const operational = createOperationalState();
  operational.stagedClears.set(paneId, CLEAR_COMMAND);
  return createHerdrConnector(
    'D:\\repo',
    connectorTestEffects((request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        const call = request.args.slice(0, 3).join(' ');
        if (request.args[1] === 'snapshot')
          return { exitStatus: 0, stdout: JSON.stringify(snapshotFixture()), stderr: '' };
        if (request.args[1] === 'read') {
          return {
            exitStatus: 0,
            stdout: calls.includes(`pane send-keys ${paneId}`)
              ? emptyComposerFixture()
              : composerFixture(CLEAR_COMMAND),
            stderr: ''
          };
        }
        calls.push(call);
        if (request.args[1] === 'send-keys' || request.args[1] === 'prompt')
          return { exitStatus: 0, stdout: '', stderr: '' };
        throw new CommandExecutionError(request, 'nonzero-exit', 1, '', '', 'Command failed');
      })
    ),
    operational,
    1
  );
}
