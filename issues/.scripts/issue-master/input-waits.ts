import type { DiscoveredPair, ReducerDecision } from '../pair-orchestrator';

import { wakeActionKey } from './wake-observables';

const PI_INPUT_WAIT_INSTRUCTION = 'Reply with one line containing the numbered answers.';

export function isPiInputWait(detectionSurface: string): boolean {
  const lines = detectionSurface.replace(/\r\n?/g, '\n').split('\n');
  while (lines.at(-1)?.trim() === '') lines.pop();
  return lines.at(-1)?.trim() === PI_INPUT_WAIT_INSTRUCTION;
}

export function createPaneReadCache<T>(read: (paneId: string) => T): (paneId: string) => T {
  const cache = new Map<string, T>();
  return (paneId): T => {
    const cached = cache.get(paneId);
    if (cached !== undefined) return cached;
    const value = read(paneId);
    cache.set(paneId, value);
    return value;
  };
}

export function createDetectionSurfaceReader(
  runHerdr: (args: readonly string[]) => string
): (paneId: string) => string {
  return createPaneReadCache((paneId) => runHerdr(['pane', 'read', paneId, '--source', 'detection']));
}

export function observeInputWaitKeys(
  decision: ReducerDecision,
  pair: DiscoveredPair | null,
  readDetectionSurface: (paneId: string) => string
): readonly string[] {
  if (decision.kind !== 'dispatch' || pair === null) return [];
  return decision.actions
    .filter((action) => {
      const pane = pair.slots[action.slot];
      return (
        pane.status === 'blocked' ||
        (pane.runtime === 'pi' && pane.status === 'working' && isPiInputWait(readDetectionSurface(pane.paneId)))
      );
    })
    .map(wakeActionKey)
    .sort();
}
