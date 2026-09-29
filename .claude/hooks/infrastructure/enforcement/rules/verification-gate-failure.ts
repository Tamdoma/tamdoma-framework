/**
 * VERIFICATION GATE FAILURE RULE
 * Priority: 14 (after user-phase-gate)
 *
 * Blocks new Agent/Skill spawns if a verification gate has failed.
 * Resolution: re-run the gate script; if it passes, call resolveVerificationGate().
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { getPendingVerificationGate, listEffortFailures } from '../../hook-state';
import type { EffortFailure } from '../../hook-state';
import { normalizeRepoRelative } from '../../paths';
import { getSkillEffortPin } from '../../skill-registry';

const rule: Rule = {
  id: 'verification-gate-failure',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre'
  },

  run(invocation: NormalizedInvocation, _ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    const pendingGate = getPendingVerificationGate();
    if (pendingGate) {
      // Allow same skill + same phase to re-run — this is the recovery path
      // Scoped to exact failed context to prevent unrelated invocations of the same skill from bypassing
      const isGateRerun = invocation.skillName !== null
        && invocation.skillName.toLowerCase() === pendingGate.skill.toLowerCase()
        && (() => {
          const invocationPhase: unknown = invocation.handoff?.phase;
          // Allow if phase matches, or if no phase info available (direct-mode retry)
          return !invocationPhase || !pendingGate.phase || invocationPhase === pendingGate.phase;
        })();
      if (!isGateRerun) {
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
    }

    // Only mismatch blocks later spawns; unverified holds only its own
    // dispatch. Legacy unverified entries are ignored in place.
    const failures = listEffortFailures();
    const entries = Object.entries(failures)
      .filter(([, failure]) => failure.status === 'mismatch')
      .filter(([, failure]) => getSkillEffortPin(failure.skill.toLowerCase()) !== null);
    if (entries.length === 0) {
      return result;
    }
    const unmatched = entries.filter(([, failure]) => !isEffortFailureRerun(invocation, failure));
    if (unmatched.length === 0) {
      return result;
    }

    const message = entries
      .map(([dispatchId, failure]) =>
        `Effort failure for ${failure.skill} (${dispatchId}): ${failure.status}. Re-run skill "${failure.skill}" phase "${failure.phase}" to clear.`)
      .join('\n');
    pushBlock(result, 'effort-failure', message, {
      failures: entries.map(([dispatchId, failure]) => ({ dispatch_id: dispatchId, ...failure }))
    });

    return result;
  }
};

// A Skill spawn re-runs an effort failure when it targets the same skill
// (case-insensitive), the same phase, and the same handoff path when the
// failure recorded one.
function isEffortFailureRerun(invocation: NormalizedInvocation, failure: EffortFailure): boolean {
  if (invocation.skillName === null
    || invocation.skillName.toLowerCase() !== failure.skill.toLowerCase()) {
    return false;
  }
  const phase = invocation.handoff?.phase;
  const invocationPhase = typeof phase === 'string' ? phase : 'direct-mode';
  if (invocationPhase !== failure.phase) {
    return false;
  }
  if (failure.handoff_path !== null
    && invocation.handoffPath !== null
    && normalizeRepoRelative(invocation.handoffPath) !== normalizeRepoRelative(failure.handoff_path)) {
    return false;
  }
  return true;
}

export default rule;
