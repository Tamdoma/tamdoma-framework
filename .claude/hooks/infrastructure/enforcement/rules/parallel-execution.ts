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

import { makeRuleResult, pushBlock, pushWarn } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import { clearParallelOverride } from '../../hook-state';
import { getCanonicalSubroutines } from '../../subroutine-registry';

// Not yet converted to TS
const { validateParallelExecution } = require('../../../validation/validate-parallel-execution');

const rule = {
  id: 'parallel-execution',
  appliesTo: {
    tools: ['Task', 'Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only validate tamdoma skills with a resolved path
    if (!isTamdomaSkill(invocation) || !invocation.skillPath) {
      return result;
    }

    const handoff = invocation.handoff as Record<string, unknown> | null;
    const subroutineEntries = getCanonicalSubroutines(handoff).entries;

    // For Task tool
    if (invocation.tool === 'Task') {
      const parallelCheck = validateParallelExecution({
        taskContent: invocation.taskPrompt,
        fullSkillPath: invocation.skillPath,
        skillName: invocation.skillName,
        workItems: (handoff?.work as Record<string, unknown>)?.items,
        handoffSubroutines: subroutineEntries,
        handoffInputs: handoff?.inputs || null
      });

      if (parallelCheck.warning) {
        pushWarn(result, 'parallel-recommended', parallelCheck.warning, {
          skill: invocation.skillName || '',
          path: invocation.skillPath
        });
      }

      if (!parallelCheck.allowed) {
        pushBlock(result, 'parallel-required', parallelCheck.message, {
          skill: invocation.skillName || '',
          path: invocation.skillPath
        });
      }

      // One-shot: clear parallel override after use
      if (parallelCheck.overrideUsed) {
        clearParallelOverride();
      }
    }

    // For Skill tool with work items in handoff
    if (invocation.tool === 'Skill' && (handoff?.work as Record<string, unknown>)?.items) {
      const parallelCheck = validateParallelExecution({
        taskContent: '',
        fullSkillPath: invocation.skillPath,
        skillName: invocation.skillName,
        workItems: (handoff!.work as Record<string, unknown>).items,
        handoffSubroutines: subroutineEntries,
        handoffInputs: handoff?.inputs || null
      });

      if (parallelCheck.warning) {
        pushWarn(result, 'parallel-recommended', parallelCheck.warning, {
          skill: invocation.skillName || '',
          path: invocation.skillPath
        });
      }

      if (!parallelCheck.allowed) {
        pushBlock(result, 'parallel-required', parallelCheck.message, {
          skill: invocation.skillName || '',
          path: invocation.skillPath
        });
      }

      if (parallelCheck.overrideUsed) {
        clearParallelOverride();
      }
    }

    return result;
  }
};

export default rule;
