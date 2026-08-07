#!/usr/bin/env bun

import type { IssuesOrchestrator } from '../../../lifecycle';
import type { PaneLayoutObservation, PaneListEntry, RefusalClass, SessionSnapshot } from '../../command-boundaries';
import type { HostEffects } from '../../connector-contract';
import { baseArtifactByPath, piTranscriptFixture } from '../../historical-bootstrap-fixtures';
import { emptyComposerFixture } from '../../pair-binding-self-test';
import type { AdoptedPair } from '../../postcondition-policy';
import { pendingDeliveryKey } from '../../reconciliation-contract';
import { createOperationalState } from '../../reconciliation-scheduler';
import { parseArtifactState, type DriveAction } from '../../reducer-model';
import { baseArtifactSources, statusFixture, targetFixture, templateConfig } from '../../self-test-fixtures';
import { assert, dispatchFixtureAttempt } from '../../test-harness';
import type { PostconditionCapture, TranscriptSource } from '../../transcript-policy';
import type { RepairChecklistSelfTestContext } from './self-test-context';

function pendingAction(): DriveAction {
  return { kind: 'standard', id: 'implementation-execute', slot: 'b', semanticKey: 'implementation_execute' };
}

function pendingCapture(): PostconditionCapture {
  return {
    phase: 'I-ready',
    status: statusFixture('implementation.execute'),
    artifacts: parseArtifactState(baseArtifactSources(), statusFixture('implementation.execute'))
  };
}

function pendingPair(context: RepairChecklistSelfTestContext): AdoptedPair {
  return {
    pair: context.pair,
    target: targetFixture('I-ready'),
    status: {
      slug: 'sample',
      phase: 'I-ready',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      statusState: 'present',
      status: statusFixture('implementation.execute'),
      terminalSentence: 'fixture'
    },
    pairPath: context.pairPath,
    released: false,
    identitySource: 'snapshot'
  };
}
async function runPendingSameSessionSelfTest(
  context: RepairChecklistSelfTestContext,
  implementationEffects: HostEffects
): Promise<void> {
  const { layout, pair } = context;
  const reconciliationIntegrationConfig: IssuesOrchestrator = {
    ...templateConfig(),
    context_ceiling: { claude: 1_000_000, pi: 1_000_000 }
  };
  const pendingActionFixture = pendingAction();
  const pendingBefore = pendingCapture();

  const pendingOperational = createOperationalState();

  const pendingSameSessionConnectorCalls: string[] = [];

  const pendingSameSessionPair = pendingPair(context);

  const pendingSameKey = pendingDeliveryKey({
    adopted: pendingSameSessionPair,
    action: pendingActionFixture,
    sessionId: pair.slots.b.sessionId,
    before: pendingBefore
  });

  pendingOperational.pendingDeliveries.set(pendingSameKey, {
    key: pendingSameKey,
    action: pendingActionFixture,
    sessionId: pair.slots.b.sessionId,
    beforeTurnSequence: 99,
    before: pendingBefore
  });

  const pendingSameResult = await dispatchFixtureAttempt({
    adopted: pendingSameSessionPair,
    action: pendingActionFixture,
    config: reconciliationIntegrationConfig,
    execRoot: 'D:\\repo',
    connector: {
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (): Promise<void> =>
        Promise.resolve().then(() => {
          pendingSameSessionConnectorCalls.push('send-text');
        }),
      sendKeys: (): Promise<void> =>
        Promise.resolve().then(() => {
          pendingSameSessionConnectorCalls.push('send-keys');
        }),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: {
      ...implementationEffects,
      readText: (filePath: string): Promise<string> => Promise.resolve().then(() => baseArtifactByPath(filePath)),
      findTranscript: (): Promise<TranscriptSource | undefined> =>
        Promise.resolve().then(() => ({
          sourcePath: 'pi.jsonl',
          raw: piTranscriptFixture('pi-session')
        }))
    },
    operational: pendingOperational
  });

  assert(
    // 4 calls: the slot-b-before-implement clear (send-text + send-keys) then the one verified dispatch.
    pendingSameResult.kind === 'decision' && pendingSameSessionConnectorCalls.length === 4,
    'expected the observed-delivery path to replace a legacy pending record with one verified dispatch'
  );
}

async function runPendingContradictionSelfTest(
  context: RepairChecklistSelfTestContext,
  covered: Set<RefusalClass>,
  implementationEffects: HostEffects
): Promise<void> {
  const { layout, pair } = context;
  const pendingActionFixture = pendingAction();
  const pendingBefore = pendingCapture();
  const pendingSameSessionPair = pendingPair(context);
  const pendingContradictionOperational = createOperationalState();

  const pendingContradictionPair: AdoptedPair = {
    ...pendingSameSessionPair,
    pair: { ...pair, slots: { ...pair.slots, b: { ...pair.slots.b, sessionId: 'pi-session-new' } } }
  };

  const staleKey = pendingDeliveryKey({
    adopted: pendingSameSessionPair,
    action: pendingActionFixture,
    sessionId: 'pi-session',
    before: pendingBefore
  });

  pendingContradictionOperational.pendingDeliveries.set(staleKey, {
    key: staleKey,
    action: pendingActionFixture,
    sessionId: 'pi-session',
    beforeTurnSequence: 0,
    before: pendingBefore
  });

  let contradictionSends = 0;

  await dispatchFixtureAttempt({
    adopted: pendingContradictionPair,
    action: pendingActionFixture,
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
      sendText: (): Promise<void> =>
        Promise.resolve().then(() => {
          contradictionSends += 1;
        }),
      sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: {
      ...implementationEffects,
      findTranscript: (): Promise<TranscriptSource | undefined> =>
        Promise.resolve().then(() => ({
          sourcePath: 'pi-new.jsonl',
          raw: `${JSON.stringify({ type: 'session', id: 'pi-session-new' })}\n${JSON.stringify({ type: 'message', message: { role: 'assistant', model: 'gpt-5.6-sol', usage: { totalTokens: 10 } } })}`
        }))
    },
    operational: pendingContradictionOperational
  });

  assert(
    // 2 sends: the slot-b-before-implement clear, then the one dispatched prompt.
    contradictionSends === 2 && pendingContradictionOperational.pendingDeliveries.has(staleKey),
    'expected the observed-delivery path to dispatch once without mutating a legacy pending record'
  );

  covered.add('malformed-boundary');
}

export async function runPendingRepairSelfTests(
  context: RepairChecklistSelfTestContext,
  covered: Set<RefusalClass>,
  implementationEffects: HostEffects
): Promise<void> {
  await runPendingSameSessionSelfTest(context, implementationEffects);
  await runPendingContradictionSelfTest(context, covered, implementationEffects);
}
