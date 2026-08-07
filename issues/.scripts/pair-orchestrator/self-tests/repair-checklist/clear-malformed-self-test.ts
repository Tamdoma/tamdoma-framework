#!/usr/bin/env bun

import type { PaneLayoutObservation, PaneListEntry, SessionSnapshot } from '../../command-boundaries';
import type { HostEffects } from '../../connector-contract';
import { emptyComposerFixture } from '../../pair-binding-self-test';
import { createOperationalState } from '../../reconciliation-scheduler';
import { statusFixture, targetFixture, templateConfig } from '../../self-test-fixtures';
import { assertRefusalAsync, dispatchFixtureAttempt } from '../../test-harness';
import type { TranscriptSource } from '../../transcript-policy';
import type { RepairChecklistSelfTestContext } from './self-test-context';

export async function assertMalformedClearTranscripts(
  context: RepairChecklistSelfTestContext,
  implementationEffects: HostEffects
): Promise<void> {
  const { layout, pair, pairPath } = context;
  for (const runtime of ['claude', 'pi'] as const) {
    const malformedRaw =
      runtime === 'claude'
        ? '{malformed'
        : `${JSON.stringify({ type: 'session', id: `${runtime}-session` })}\n{malformed`;
    await assertRefusalAsync(
      async (): Promise<void> => {
        await dispatchFixtureAttempt({
          adopted: {
            pair: {
              ...pair,
              slots: { ...pair.slots, b: { ...pair.slots.b, runtime, sessionId: `${runtime}-session` } }
            },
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
            readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
            sendText: (): Promise<void> => Promise.resolve().then(() => undefined),
            sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
            notify: (): Promise<void> => Promise.resolve().then(() => undefined)
          },
          effects: {
            ...implementationEffects,
            findTranscript: (): Promise<TranscriptSource | undefined> =>
              Promise.resolve().then(() => ({ sourcePath: `${runtime}.jsonl`, raw: malformedRaw }))
          },
          operational: createOperationalState()
        });
      },
      'context-boundary',
      `${runtime}.jsonl`
    );
  }
}
