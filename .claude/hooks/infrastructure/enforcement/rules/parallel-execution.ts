/**
 * PARALLEL EXECUTION RULE
 * Priority: 30 (Execution)
 *
 * Enforces parallel execution policy for skills with many work items.
 * - Recommend threshold (>3 items): Warning
 * - Mandatory threshold (>=10 items): Block unless parallel enabled
 *
 * Honors PARALLEL OVERRIDE: ALLOW_SEQUENTIAL from UserPromptSubmit (one-shot).
 *
 * Prevents a parallelizable skill from running its work items (10+ by
 * default) in one sequential agent, or a batched or internal-parallel skill
 * from skipping its declared parallel lane, as validate-parallel-execution
 * decides. Accepts a one-shot override, which admits that spawn once.
 */

import { makeRuleResult, pushBlock, pushNotice, pushWarn } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import type { NormalizedInvocation, EnforcementContext, RuleResult, HandoffOptions } from '../../../types';
import type { HandoffObject } from '../../../types/contracts';
import { clearParallelOverride } from '../../hook-state';
import { resolveHandoffRouteEntries } from '../../handoff-route';

import { validateParallelExecution } from '../../../validation/validate-parallel-execution';

function workItemsFromHandoff(handoff: HandoffObject | null): string[] | undefined {
  const work = handoff?.work;
  if (!work || typeof work !== 'object') return undefined;
  const items = work.items;
  return Array.isArray(items) ? items.filter((item): item is string => typeof item === 'string' && item.trim() !== '') : undefined;
}

function parseHandoffOptions(options: unknown): HandoffOptions | null {
  if (typeof options !== 'object' || options === null) return null;
  const override = 'parallel_override' in options ? options.parallel_override : undefined;
  if (typeof override !== 'object' || override === null) return { parallel_override: undefined };
  const parallel_override =
    'reason' in override && typeof override.reason === 'string'
    && 'authorized_by' in override && typeof override.authorized_by === 'string'
    && 'applies_to_round' in override && typeof override.applies_to_round === 'string'
      ? { reason: override.reason, authorized_by: override.authorized_by, applies_to_round: override.applies_to_round }
      : undefined;
  return { parallel_override };
}

function runParallelCheck(
  invocation: NormalizedInvocation,
  handoff: HandoffObject | null,
  subroutineEntries: string[],
  result: RuleResult
): void {
  const parallelCheck = validateParallelExecution({
    taskContent: '',
    fullSkillPath: invocation.skillPath,
    skillName: invocation.skillName,
    workItems: workItemsFromHandoff(handoff),
    handoffSubroutines: subroutineEntries,
    handoffInputs: handoff?.inputs || null,
    handoffOptions: parseHandoffOptions(handoff?.options),
    blueprint: typeof handoff?.blueprint === 'string' ? handoff.blueprint : null,
    phase: typeof handoff?.phase === 'string' ? handoff.phase : null
  });

  if (parallelCheck.warning) {
    pushWarn(result, 'parallel-recommended', parallelCheck.warning, {
      skill: invocation.skillName || '',
      path: invocation.skillPath || ''
    });
  }

  for (const notice of parallelCheck.notices || []) {
    pushNotice(result, notice.code, notice.message, notice.meta || {});
  }

  if (!parallelCheck.allowed) {
    pushBlock(result, parallelCheck.code ?? 'parallel-required', parallelCheck.message, {
      skill: invocation.skillName || '',
      path: invocation.skillPath || ''
    });
  }

  if (parallelCheck.overrideUsed) {
    clearParallelOverride();
  }
}

const rule = {
  id: 'parallel-execution',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only validate tamdoma skills with a resolved path
    if (!isTamdomaSkill(invocation) || !invocation.skillPath) {
      return result;
    }

    const handoff: HandoffObject | null = invocation.handoff;
    const subroutineEntries = resolveHandoffRouteEntries(handoff, invocation.skillName || '').entries;

    runParallelCheck(invocation, handoff, subroutineEntries, result);

    return result;
  }
};

export default rule;
