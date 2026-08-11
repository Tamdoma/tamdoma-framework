#!/usr/bin/env bun

import type { PaneLayoutObservation, PaneListEntry, SessionSnapshot } from '../../command-boundaries';
import type { HostEffects } from '../../connector-contract';
import { emptyComposerFixture } from '../../pair-binding-self-test';
import { createOperationalState } from '../../reconciliation-scheduler';
import { completeRecords, statusFixture, targetFixture, templateConfig } from '../../self-test-fixtures';
import { assert, dispatchFixtureAttempt } from '../../test-harness';
import { assertClearAcknowledgement } from './clear-acknowledgement-self-test';
import { assertMalformedClearTranscripts } from './clear-malformed-self-test';
import { assertClearReconciliationFlows } from './clear-reconciliation-self-test';
import type { RepairChecklistSelfTestContext } from './self-test-context';
import { createClearEffects, createImplementationEffects } from './clear-effects-self-test';
export async function runClearRepairSelfTests(context: RepairChecklistSelfTestContext): Promise<HostEffects> {
  const implementationEffects = await assertDirectClearCommands(context);
  await assertClearAcknowledgement(context);
  await assertWorkingPiRenderHoldsDispatch(context);
  await assertClearReconciliationFlows();
  await assertMalformedClearTranscripts(context, implementationEffects);
  return implementationEffects;
}

// Regression: pi's registered agent_status is always idle, so only the pane render shows a live
// pi turn. A dispatch (and its preceding clear) against a rendering-working pi pane must cancel
// without sending anything — a delivered clear or prompt would destroy the active run.
async function assertWorkingPiRenderHoldsDispatch(context: RepairChecklistSelfTestContext): Promise<void> {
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
    config: templateConfig(),
    execRoot: 'D:\\repo',
    connector: {
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
      readPane: (): Promise<string> => Promise.resolve().then(() => ' ⠧ Working...\n\n─────\n PI │ 12.3% │ $4.258\n'),
      sendText: (_paneId: string, text: string): Promise<void> =>
        Promise.resolve().then(() => {
          sends.push(text);
        }),
      sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: createClearEffects(mergeEffects),
    operational: createOperationalState()
  });
  assert(
    held.kind === 'cancelled' && sends.length === 0,
    `expected a rendering-working pi pane to hold dispatch without sends, got ${held.kind} with ${sends.length} sends`
  );
}

async function assertDirectClearCommands(context: RepairChecklistSelfTestContext): Promise<HostEffects> {
  const { layout, mergeEffects, pair, pairPath } = context;
  const clearConnectorCalls: string[] = [];
  const clearEffects = createClearEffects(mergeEffects);
  const implementationEffects = createImplementationEffects(mergeEffects);
  await assertClaudeClear({ clearConnectorCalls, clearEffects, layout, pair, pairPath });
  await assertPiClear({ clearConnectorCalls, implementationEffects, layout, pair, pairPath });
  await assertCeilingOnlyPolicyKeepsContext({ implementationEffects, layout, pair, pairPath });
  return implementationEffects;
}

// The durable boundary before implementation execute is policy-driven, not hard-wired: under
// `ceiling-only` the same dispatch, with room under the ceiling, sends the action alone.
async function assertCeilingOnlyPolicyKeepsContext(
  request: Pick<DirectClearFixture, 'layout' | 'pair' | 'pairPath'> & { implementationEffects: HostEffects }
): Promise<void> {
  const { implementationEffects, layout, pair, pairPath } = request;
  const sends: string[] = [];
  const kept = await dispatchFixtureAttempt({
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
    config: {
      ...templateConfig(),
      context_policy: 'ceiling-only',
      context_ceiling: { claude: 500_000, pi: 500_000 }
    },
    execRoot: 'D:\\repo',
    connector: {
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (_paneId: string, text: string): Promise<void> =>
        Promise.resolve().then(() => {
          sends.push(text);
        }),
      sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: implementationEffects,
    operational: createOperationalState()
  });
  assert(
    kept.kind === 'decision' && sends.length === 1 && !sends.includes('/clear'),
    `expected ceiling-only to dispatch without a boundary reset, got ${sends.join('|')}`
  );
}

type DirectClearFixture = Pick<RepairChecklistSelfTestContext, 'layout' | 'pair' | 'pairPath'> & {
  clearConnectorCalls: string[];
};

async function assertClaudeClear(request: DirectClearFixture & { clearEffects: HostEffects }): Promise<void> {
  const { clearConnectorCalls, clearEffects, layout, pair, pairPath } = request;
  const claudeClearOperational = createOperationalState();

  const claudeClear = await dispatchFixtureAttempt({
    adopted: {
      pair,
      target: targetFixture('C-ready'),
      status: {
        slug: 'sample',
        phase: 'C-ready',
        runStatusFilePath: 'issues/open/sample/run-status.yaml',
        statusState: 'present',
        status: statusFixture('check.review', undefined, completeRecords()),
        terminalSentence: 'fixture'
      },
      pairPath,
      released: false,
      identitySource: 'snapshot'
    },
    action: { kind: 'standard', id: 'check-review-a', slot: 'a', semanticKey: 'check_review' },
    config: templateConfig(),
    execRoot: 'D:\\repo',
    connector: {
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (_paneId: string, text: string): Promise<void> =>
        Promise.resolve().then(() => {
          clearConnectorCalls.push(`text:${text}`);
        }),
      sendKeys: (_paneId: string, keys: string): Promise<void> =>
        Promise.resolve().then(() => {
          clearConnectorCalls.push(`keys:${keys}`);
        }),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: clearEffects,
    operational: claudeClearOperational
  });

  assert(
    claudeClear.kind === 'decision' &&
      clearConnectorCalls[0] === 'text:/clear' &&
      clearConnectorCalls[1] === 'keys:enter' &&
      clearConnectorCalls.length === 4,
    `expected Claude clear to complete before one observed action delivery, got ${clearConnectorCalls.join('|')}`
  );
}

async function assertPiClear(request: DirectClearFixture & { implementationEffects: HostEffects }): Promise<void> {
  const { clearConnectorCalls, implementationEffects, layout, pair, pairPath } = request;
  const piClearOperational = createOperationalState();

  const piClear = await dispatchFixtureAttempt({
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
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (_paneId: string, text: string): Promise<void> =>
        Promise.resolve().then(() => {
          clearConnectorCalls.push(`text:${text}`);
        }),
      sendKeys: (_paneId: string, keys: string): Promise<void> =>
        Promise.resolve().then(() => {
          clearConnectorCalls.push(`keys:${keys}`);
        }),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: implementationEffects,
    operational: piClearOperational
  });

  assert(
    piClear.kind === 'decision' &&
      clearConnectorCalls[4] === 'text:/clear' &&
      clearConnectorCalls[5] === 'keys:enter' &&
      Number(clearConnectorCalls.length) === 8,
    'expected Pi clear to complete before one observed action delivery'
  );
}
