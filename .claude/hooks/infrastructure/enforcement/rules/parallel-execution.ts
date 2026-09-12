/**
 * PARALLEL EXECUTION RULE
 * Priority: 30 (Execution)
 *
 * Enforces parallel execution policy for skills with many work items.
 * - Recommend threshold (>3 items): Warning
 * - Mandatory threshold (>=10 items): Block unless parallel enabled
 *
 * Honors PARALLEL OVERRIDE: ALLOW_SEQUENTIAL from UserPromptSubmit (one-shot).
 */

import { makeRuleResult, pushBlock, pushNotice, pushWarn } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import type { HandoffObject } from '../../../types/contracts';
import { clearParallelOverride } from '../../hook-state';
import { resolveHandoffRouteEntries } from '../../handoff-route';

// Untyped require: this rule passes nullable skillName/skillPath and unknown-typed
// handoff options that validateParallelExecution's declared signature rejects.
const { validateParallelExecution } = require('../../../validation/validate-parallel-execution');

function workItemsFromHandoff(handoff: HandoffObject | null): string[] | undefined {
  const work = handoff?.work;
  if (!work || typeof work !== 'object') return undefined;
  const items = work.items;
  return Array.isArray(items) ? items.filter((item): item is string => typeof item === 'string' && item.trim() !== '') : undefined;
}

function runParallelCheck(
  invocation: NormalizedInvocation,
  handoff: HandoffObject | null,
  subroutineEntries: string[],
  result: RuleResult
): void {
  const parallelCheck = validateParallelExecution({
    taskContent: invocation.tool === 'Agent' ? String(invocation.taskPrompt || '') : '',
    fullSkillPath: invocation.skillPath,
    skillName: invocation.skillName,
    workItems: workItemsFromHandoff(handoff),
    handoffSubroutines: subroutineEntries,
    handoffInputs: handoff?.inputs || null,
    handoffOptions: handoff?.options || null,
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
    tools: ['Agent', 'Skill'],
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
