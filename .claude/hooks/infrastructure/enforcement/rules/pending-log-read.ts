/**
 * PENDING LOG READ RULE
 * Priority: 10 (Critical blocking)
 *
 * Blocks new Agent/Skill spawns if orchestrator hasn't read the log from a previous execution.
 * Warning at 3 calls, block at 5 calls without reading.
 */

import { makeRuleResult, pushBlock, pushWarn } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { getAllPendingLogReads, updateToolCallCount } from '../../hook-state';

const PENDING_LOG_READ_MAX_TOOL_CALLS = 5;

const rule: Rule = {
  id: 'pending-log-read',
  appliesTo: {
    tools: ['Agent', 'Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const allPending = getAllPendingLogReads();
    if (allPending.length === 0) {
      return result;
    }

    // Increment counter on ALL entries — count this attempt before checking threshold
    const callsSince = updateToolCallCount();

    const maxToolCalls = PENDING_LOG_READ_MAX_TOOL_CALLS;
    // Block if ANY entry exceeds max threshold
    const blockingEntries = allPending.filter(e => e.tool_calls_since >= maxToolCalls);
    const warnEntries = allPending.filter(e => e.tool_calls_since >= 3 && e.tool_calls_since < maxToolCalls);

    if (blockingEntries.length > 0) {
      const paths = blockingEntries.map(e => e.path).join(', ');
      pushBlock(result, 'pending-log',
        `Read pending logs before invoking more ${invocation.tool === 'Skill' ? 'skills' : 'Tasks'}: ${paths}`,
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
