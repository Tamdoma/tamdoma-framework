#!/usr/bin/env bun

// The two directions of the step-token/semantic-key correspondence, kept beside neither the action
// table nor its consumers: they are a lookup over `ACTION_CLASSIFICATION`, and every caller wants one
// direction only.

import type { ConfiguredPromptKey } from './diagnostics-boundaries';
import type { DriverRunStatusToken } from './driver-model';
import { DRIVER_RUN_STATUS_TOKENS } from './driver-model';
import { ACTION_CLASSIFICATION } from './reducer-model';

// The single run-status token a dispatched semantic key runs under, where it has one. Slot-split
// keys (both consult positions, both rebuttal rounds) are dispatched under two tokens and so name no
// single step; every per-step operational record keyed by this returns none for them rather than
// picking one arbitrarily.
export function semanticStepToken(semanticKey: ConfiguredPromptKey): DriverRunStatusToken | undefined {
  const tokens = DRIVER_RUN_STATUS_TOKENS.filter((token) => {
    const entry = ACTION_CLASSIFICATION[token];
    return entry.kind === 'driveable' && entry.semanticKey === semanticKey;
  });
  return tokens.length === 1 ? tokens[0] : undefined;
}

// The inverse, for a caller holding a step token rather than an action — a wrapper naming the step
// its child belongs to. `implementation.approve` is the code-owned authorization: it carries no
// configured prompt, and therefore no execution policy to answer a spawn with.
export function stepSemanticKey(token: DriverRunStatusToken): ConfiguredPromptKey | undefined {
  const entry = ACTION_CLASSIFICATION[token];
  if (entry.kind !== 'driveable' || entry.semanticKey === 'implementation_approve') return undefined;
  return entry.semanticKey;
}
