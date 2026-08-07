#!/usr/bin/env bun

import type { HostEffects, OperationalState } from './connector-contract';
import { flushFailureNarrationTail } from './connector-contract';
import { emitNarration } from './diagnostics-rendering';
import type { NarrationEvent } from './driver-model';

export function emitOperationalNarration(
  state: OperationalState,
  effects: Pick<HostEffects, 'log' | 'warn'>,
  pair: string,
  event: NarrationEvent
): void {
  flushFailureNarrationTail(state, effects, pair);
  emitNarration(effects, event);
}
