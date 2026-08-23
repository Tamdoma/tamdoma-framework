#!/usr/bin/env bun

// The settle-boundary park: a successful routed dispatch hands its pane back at the implementer
// binding, so between-step chatter and prompts submitted outside the driver never bill at the last
// routed decision seat.

import type { DeliveredPendingStart } from './adoption-lock-policy';
import { paneNarrationContext } from './connector-contract';
import type { PaneParkRequest } from './model-routing';
import { modelStateKey, parkPaneModel } from './model-routing';
import { ROUTED_CONFIG } from './model-routing-promotion-self-test';
import type { PairPane } from './pair-discovery';
import { createOperationalState } from './reconciliation-scheduler';
import { testPane } from './self-test-fixtures';
import { assert, createTestConnector } from './test-harness';

function parkRequest(
  operational: ReturnType<typeof createOperationalState>,
  config: typeof ROUTED_CONFIG,
  onSubmit: (text: string) => void,
  waitForSettled: () => Promise<'idle' | 'blocked'>
): PaneParkRequest {
  return {
    actionId: 'fidelity-audit-a',
    slot: 'a',
    pane: testPane('claude'),
    paneKey: 'park-pane',
    label: 'pair',
    config,
    connector: createTestConnector({
      submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
        onSubmit(text);
        return Promise.resolve({
          kind: 'delivered-pending-start',
          submission: {
            pane,
            text,
            promptHead: text,
            transcriptBaseline: { sourcePath: 'fixture', recordCount: 0 },
            channel: 'agent-prompt'
          }
        });
      },
      waitForSettled
    }),
    effects: { log: (): void => undefined, warn: (): void => undefined },
    operational,
    narration: paneNarrationContext('pair', 'a', 'fidelity-audit-a')
  };
}

export async function runPaneParkingSelfTests(): Promise<void> {
  const parked = createOperationalState();
  parked.paneModels.set('park-pane', modelStateKey('one-judge', 'high'));
  const submitted: string[] = [];
  await parkPaneModel(
    parkRequest(
      parked,
      ROUTED_CONFIG,
      (text) => submitted.push(text),
      () => Promise.resolve('idle')
    )
  );
  assert(
    submitted.join('|') === '/model one-implementer|/effort max' &&
      parked.paneModels.get('park-pane') === modelStateKey('one-implementer', 'max'),
    `expected the all tier to park a judge-state pane at the implementer binding, got ${submitted.join('|')}`
  );
  const unrouted = createOperationalState();
  unrouted.paneModels.set('park-pane', modelStateKey('one-judge', 'high'));
  const unroutedSubmissions: string[] = [];
  await parkPaneModel(
    parkRequest(
      unrouted,
      { ...ROUTED_CONFIG, model_routing: 'shadow' },
      (text) => unroutedSubmissions.push(text),
      () => Promise.resolve('idle')
    )
  );
  assert(
    unroutedSubmissions.length === 0 && unrouted.paneModels.get('park-pane') === modelStateKey('one-judge', 'high'),
    'expected a tier that does not route the implementer role to leave the pane unparked'
  );
  const alreadyParked = createOperationalState();
  alreadyParked.paneModels.set('park-pane', modelStateKey('one-implementer', 'max'));
  const noopSubmissions: string[] = [];
  await parkPaneModel(
    parkRequest(
      alreadyParked,
      ROUTED_CONFIG,
      (text) => noopSubmissions.push(text),
      () => Promise.resolve('idle')
    )
  );
  assert(noopSubmissions.length === 0, 'expected a pane already at the implementer state to emit no switch');
  const blocked = createOperationalState();
  blocked.paneModels.set('park-pane', modelStateKey('one-judge', 'high'));
  await parkPaneModel(
    parkRequest(
      blocked,
      ROUTED_CONFIG,
      (): void => undefined,
      () => Promise.resolve('blocked')
    )
  );
  assert(
    !blocked.paneModels.has('park-pane'),
    'expected a blocked park to drop the pane model memory rather than keep a stale state'
  );
}
