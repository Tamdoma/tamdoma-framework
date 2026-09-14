/**
 * PENDING LOG READ RULE
 * Priority: 10 (Critical blocking)
 *
 * Blocks new Agent/Skill spawns if orchestrator hasn't read the log from a previous execution.
 * Warning at 3 calls, block at 5 calls without reading.
 */

import { makeRuleResult, pushBlock, pushWarn } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { getAllPendingLogReads, reconcilePendingLogReads, updateToolCallCount } from '../../hook-state';
import { normalizePath } from '../../paths';
import { parseAllSelectablePhases } from '../../phase-actor';

const PENDING_LOG_READ_MAX_TOOL_CALLS = 5;

// Sibling workers of a parallelizable phase are dispatched before any of their logs exist.
function dispatchesIntoParallelPhase(invocation: NormalizedInvocation): boolean {
  const handoff = invocation.handoff;
  if (handoff?.mode !== 'blueprint' || !handoff.blueprint || !handoff.phase) return false;
  const selectable = parseAllSelectablePhases(handoff.blueprint);
  return selectable.status === 'resolved'
    && selectable.phases.some((phase) => phase.name === handoff.phase && phase.parallelizable);
}

const rule: Rule = {
  id: 'pending-log-read',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const allPending = reconcilePendingLogReads();
    if (allPending.length === 0 || dispatchesIntoParallelPhase(invocation)) {
      return result;
    }

    // Increment counter on ALL entries — count this attempt before checking threshold
    const callsSince = updateToolCallCount();

    const freshPending = getAllPendingLogReads();
    const reportedKeys = new Set(allPending.map((entry) => normalizePath(entry.path)));
    const pending = freshPending.filter((entry) => reportedKeys.has(normalizePath(entry.path)));

    const maxToolCalls = PENDING_LOG_READ_MAX_TOOL_CALLS;
    // Block if ANY entry exceeds max threshold
    const blockingEntries = pending.filter(e => e.tool_calls_since >= maxToolCalls);
    const warnEntries = pending.filter(e => e.tool_calls_since >= 3 && e.tool_calls_since < maxToolCalls);

    if (blockingEntries.length > 0) {
      const paths = blockingEntries.map(e => e.path).join(', ');
      pushBlock(result, 'pending-log',
        `Read pending logs before invoking more skills: ${paths}`,
        { paths: blockingEntries.map(e => e.path), calls_since: callsSince });
    } else if (warnEntries.length > 0) {
      const paths = warnEntries.map(e => e.path).join(', ');
      pushWarn(result, 'pending-log',
        `Read logs soon (${paths}); spawns BLOCKED at ${maxToolCalls} calls (currently ${callsSince})`,
        { paths: warnEntries.map(e => e.path), calls_since: callsSince });
    }

    return result;
  }
};

export default rule;
