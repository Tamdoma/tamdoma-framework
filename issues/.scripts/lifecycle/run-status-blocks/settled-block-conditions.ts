#!/usr/bin/env bun

import type {
  OpenedRunStatusBlockEvent,
  RunStatusBlockEvent,
  RunStatusBlockResolutionAction
} from '../lifecycle-model';

// Clearing a block settles the CONDITION, not the occurrence. The reported failure is a step that
// re-derives the same fact on every dispatch and mints a fresh id for it, so the operator clears
// forever and the lane never advances: a resolution the raising step cannot observe is not a
// resolution. Identity is the tuple the raising step controls, because an id and a timestamp are new
// every dispatch and nothing else about an opened event is stable across them.
export type RunStatusBlockCondition = Pick<
  OpenedRunStatusBlockEvent,
  'source_step' | 'slot' | 'route' | 'blocking_clause'
>;

// `resume-source` alone settles, and the exclusions are the point rather than an oversight.
// `house-rule-debt` is the machine closing its own block inside the same write, and recorded debt is
// meant to recur. The amendment and cleared actions resolve by changing the world the block stood on,
// which leaves the step free to find the condition genuinely true again.
const RUN_STATUS_BLOCK_SETTLING_RESOLUTION_ACTION: RunStatusBlockResolutionAction = 'resume-source';

export function runStatusBlockConditionKey(condition: RunStatusBlockCondition): string {
  return JSON.stringify([condition.source_step, condition.slot, condition.route.kind, condition.blocking_clause]);
}

export function settledRunStatusBlockConditions(events: readonly RunStatusBlockEvent[]): ReadonlySet<string> {
  const openedById = new Map(
    events.flatMap((event) => (event.event === 'opened' ? [[event.block_id, event] as const] : []))
  );
  return new Set(
    events.flatMap((event) => {
      if (event.event !== 'resolved') return [];
      if (event.resolution_action !== RUN_STATUS_BLOCK_SETTLING_RESOLUTION_ACTION) return [];
      const opened = openedById.get(event.block_id);
      return opened === undefined ? [] : [runStatusBlockConditionKey(opened)];
    })
  );
}
