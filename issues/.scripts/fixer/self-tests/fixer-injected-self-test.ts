import { applyFixerAction, observeFixerCycle } from '../host';
import type { FixerPaneObservation } from '../cycle';
import { parseFixerState, renderFixerState } from '../state-codec';
import type { FixerState } from '../state-model';
import { assert, config, observations, state } from './fixer-self-test-fixture';

export async function observedStallFixture(): Promise<void> {
  const dependencies = {
    currentHead: (): string => 'head-1',
    handoffCommits: (): readonly [] => [],
    intake: () => ({ fingerprint: null, handoffClear: true, nextPath: null }) as const,
    notificationSurface: () => ({ kind: 'empty-input' }) as const,
    nowMs: (): number => 0,
    observations: (): readonly FixerPaneObservation[] => observations(),
    stall: () => ({ fingerprint: 'board-1' })
  };
  const first = await observeFixerCycle({ config, state, dependencies });
  const persisted = parseFixerState(renderFixerState(first.result.state), 'fixture-state.json');
  assert(persisted.unchangedStall?.firstSeenAtMs === 0, 'stall first-seen time survives persistence');
  const second = await observeFixerCycle({
    config,
    state: persisted,
    dependencies: { ...dependencies, nowMs: (): number => 60_001 }
  });
  assert(
    second.result.actions.some((action) => action.kind === 'notify' && action.text.includes('stall detected')),
    'unchanged FIXER fingerprint notifies while observations continue'
  );
}

export async function injectedRestartFixture(): Promise<void> {
  const restartState: FixerState = {
    ...state,
    handoffRequest: { baselineHead: 'aaa', requestedAtMs: 1 },
    restartStage: { kind: 'handoff-requested', baselineHead: 'aaa', requestedAtMs: 1 }
  };
  const paneObservations = observations().map((entry) => ({ ...entry, totalInputTokens: 0 }));
  const dependencies = {
    currentHead: (): string => 'bbb',
    handoffCommits: (): readonly [] => [],
    intake: () => ({ fingerprint: null, handoffClear: true, nextPath: null }) as const,
    notificationSurface: () => ({ kind: 'empty-input' }) as const,
    nowMs: (): number => 2,
    observations: (): readonly FixerPaneObservation[] => paneObservations,
    stall: (): null => null
  };
  const waiting = await observeFixerCycle({ config, state: restartState, dependencies });
  assert(!waiting.result.actions.some((action) => action.kind === 'clear'), 'no clear is sent before the commit');
  const ready = await observeFixerCycle({
    config,
    state: restartState,
    dependencies: {
      ...dependencies,
      handoffCommits: () => [{ commit: 'bbb', paths: [config.handoffPath] }]
    }
  });
  const clearAction = ready.result.actions.find((action) => action.kind === 'clear');
  if (clearAction === undefined) throw new Error('fixer self-test failed: clear action is absent after commit');
  const deliveries: string[] = [];
  const acknowledged = await applyFixerAction({
    config,
    observed: ready,
    state: ready.result.state,
    action: clearAction,
    effects: {
      clear: () => ({ kind: 'cleared' }),
      compact: () => undefined,
      deliver: (_paneId, text): void => {
        deliveries.push(text);
      }
    }
  });
  const restarting = await observeFixerCycle({ config, state: acknowledged, dependencies });
  const restartAction = restarting.result.actions.find((action) => action.kind === 'restart');
  if (restartAction === undefined) throw new Error('fixer self-test failed: restart action is absent after ack');
  await applyFixerAction({
    config,
    observed: restarting,
    state: restarting.result.state,
    action: restartAction,
    effects: {
      clear: () => ({ kind: 'cleared' }),
      compact: () => undefined,
      deliver: (_paneId, text): void => {
        deliveries.push(text);
      }
    }
  });
  assert(
    deliveries.length === 1 && deliveries[0]?.includes(config.handoffPath),
    'restart follows clear acknowledgement'
  );
}

export async function injectedCompactionFixture(): Promise<void> {
  const observed = await observeFixerCycle({
    config,
    state,
    dependencies: {
      currentHead: (): string => 'head-1',
      handoffCommits: (): readonly [] => [],
      intake: () => ({ fingerprint: null, handoffClear: true, nextPath: null }) as const,
      notificationSurface: () => ({ kind: 'empty-input' }) as const,
      nowMs: (): number => 1,
      observations,
      stall: (): null => null
    }
  });
  const action = observed.result.actions.find((candidate) => candidate.kind === 'compact');
  if (action === undefined) throw new Error('fixer self-test failed: compact action is absent');
  const calls = { clear: 0, compact: 0 };
  await applyFixerAction({
    config,
    observed,
    state: observed.result.state,
    action,
    effects: {
      clear: () => {
        calls.clear += 1;
        return { kind: 'cleared' };
      },
      compact: () => {
        calls.compact += 1;
      },
      deliver: () => undefined
    }
  });
  assert(calls.compact === 1 && calls.clear === 0, 'compact uses its own effect and never clears');
}
