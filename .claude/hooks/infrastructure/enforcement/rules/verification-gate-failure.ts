/**
 * VERIFICATION GATE FAILURE RULE
 * Priority: 14 (after user-phase-gate)
 *
 * Blocks new Agent/Skill spawns if a verification gate has failed.
 * Resolution: re-run the gate script; if it passes, call resolveVerificationGate().
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { getPendingVerificationGate } from '../../hook-state';

const rule: Rule = {
  id: 'verification-gate-failure',
  appliesTo: {
    tools: ['Agent', 'Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const pendingGate = getPendingVerificationGate();
    if (!pendingGate) {
      return result;
    }

    // Allow same skill + same phase to re-run — this is the recovery path
    // Scoped to exact failed context to prevent unrelated invocations of the same skill from bypassing
    if (invocation.skillName && invocation.skillName.toLowerCase() === pendingGate.skill.toLowerCase()) {
      const invocationPhase: unknown = invocation.handoff?.phase;
      // Allow if phase matches, or if no phase info available (direct-mode retry)
      if (!invocationPhase || !pendingGate.phase || invocationPhase === pendingGate.phase) {
        return result;
      }
    }

    pushBlock(result, 'verification-gate',
      `Verification gate "${pendingGate.gateId}" failed for ${pendingGate.skill}. Re-run skill "${pendingGate.skill}" to fix and clear the gate. Script: ${pendingGate.script}`,
      {
        skill: pendingGate.skill,
        gateId: pendingGate.gateId,
        script: pendingGate.script,
        phase: pendingGate.phase
      });

    return result;
  }
};

export default rule;
