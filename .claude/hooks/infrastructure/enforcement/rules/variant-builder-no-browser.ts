/**
 * VARIANT BUILDER NO-BROWSER RULE
 *
 * design-variant-batch workers are Read/Write only. Blocks Bash and
 * claude-in-chrome browser tools for:
 *   1. Agents bound to a design-variant-batch dispatch.
 *   2. Unbound agents while a claimed-but-unbound design-variant-batch slot
 *      dispatch exists in the same session (post-claim / pre-bind window).
 *
 * Identity comes from ctx.agentId (hook stdin envelope), never invocation.raw.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import {
  readHookState,
  resolveDispatchByAgent,
  resolveDispatchByWindowKey,
  resolveDispatchIdentity
} from '../../hook-state';
import { normalizeRepoRelative } from '../../paths';
import type { SlotDispatch } from '../../hook-state-core';
import type { EnforcementContext, NormalizedInvocation, Rule, RuleResult } from '../../../types';

const VARIANT_WORKER = 'design-variant-batch';
const RULE_CODE = 'variant-builder-no-browser';
const BROWSER_MCP_PREFIX = 'mcp__claude-in-chrome__';

function isCoveredTool(tool: string): boolean {
  return tool === 'Bash' || tool.startsWith(BROWSER_MCP_PREFIX);
}

function pendingVariantDispatch(sessionId: string): SlotDispatch | null {
  const dispatches = readHookState(true).slot_dispatches || {};
  for (const dispatch of Object.values(dispatches)) {
    if (dispatch.session_id !== sessionId || dispatch.worker !== VARIANT_WORKER) {
      continue;
    }
    const bound = resolveDispatchByWindowKey(normalizeRepoRelative(dispatch.handoff_path));
    if (!bound?.agent_id) {
      return dispatch;
    }
  }
  return null;
}

const rule: Rule = {
  id: RULE_CODE,
  appliesTo: {
    // Engine matches tool names exactly; the browser-MCP family is a prefix,
    // so this rule subscribes to all tools and filters inside run().
    tools: ['*'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    if (!isCoveredTool(invocation.tool) || !ctx.agentId || !ctx.sessionId) {
      return result;
    }

    const bound = resolveDispatchByAgent(ctx.sessionId, ctx.agentId);
    if (bound) {
      const worker = resolveDispatchIdentity(ctx.sessionId, bound.skill);
      if (worker === VARIANT_WORKER) {
        pushBlock(
          result,
          RULE_CODE,
          `${VARIANT_WORKER} workers are Read/Write only; ${invocation.tool} is disallowed. Bound dispatch: ${bound.handoff_path}`,
          { tool: invocation.tool, agentId: ctx.agentId, handoff_path: bound.handoff_path, worker }
        );
      }
      return result;
    }

    const pending = pendingVariantDispatch(ctx.sessionId);
    if (pending) {
      pushBlock(
        result,
        RULE_CODE,
        `${VARIANT_WORKER} workers are Read/Write only; ${invocation.tool} is disallowed. Pending dispatch: ${pending.slot} -> ${pending.handoff_path}`,
        { tool: invocation.tool, agentId: ctx.agentId, slot: pending.slot, handoff_path: pending.handoff_path }
      );
    }
    return result;
  }
};

export default rule;
