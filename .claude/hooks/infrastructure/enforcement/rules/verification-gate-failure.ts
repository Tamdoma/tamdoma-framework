/**
 * VERIFICATION GATE FAILURE RULE
 * Priority: 14 (after user-phase-gate)
 *
 * Blocks new Agent/Skill spawns if a verification gate has failed.
 * Resolution: re-run the gate script; if it passes, call resolveVerificationGate().
 *
 * verification-gate (gate finding): prevents other skills from building on a
 * phase whose verification gate finding failed. Accepts a re-run of the failed
 * skill in the same phase, which is the recovery path.
 *
 * verification-gate (checker complaint): prevents spawns while a triaged
 * checker complaint stays unresolved for its phase. Accepts the complaint once
 * its disposition is accepted and current, or a re-run of the complained
 * skill in its phase, which a slot-rendered dispatch reaches only through the
 * handoff's declared skill (live-replay run 8 deadlock).
 *
 * effort-failure: prevents later spawns after a dispatch ran a pinned skill at
 * an effort other than its pin. Accepts unverified effort entries, which hold
 * only their own dispatch.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { listEffortFailures, listPendingVerificationGates, readHookState } from '../../hook-state';
import { checkerProblemId, readResidueFreshness, residueDisposition } from '../../residue-triage';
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
    const state = readHookState();
    const fresh = readResidueFreshness();
    const isGateRerun = (skill: string | undefined, phase: string): boolean => {
      if (skill === undefined) {
        return false;
      }
      // A slot-rendered rerun names the meta slot, not the failed worker, so
      // the invoked skill OR the skill its handoff declares may carry it.
      const declared = invocation.handoff?.skill;
      const sameSkill = (invocation.skillName !== null && invocation.skillName.toLowerCase() === skill.toLowerCase())
        || (typeof declared === 'string' && declared.toLowerCase() === skill.toLowerCase());
      return sameSkill
        && (!invocation.handoff?.phase || !phase || invocation.handoff.phase === phase);
    };
    const findings = Object.entries(listPendingVerificationGates());
    if (findings.length > 0) {
      // Accepted-current findings admit; every other finding still blocks.
      const remaining = findings.filter(([, finding]) => {
        const disposition = residueDisposition(state, checkerProblemId(finding.gateId, finding.finding_id, finding.phase), fresh);
        return !(disposition.status === 'accepted' && disposition.current);
      });
      // Allow same skill + same phase to re-run — this is the recovery path
      // Scoped to exact failed context to prevent unrelated invocations of the same skill from bypassing
      const unmatched = remaining.filter(([, finding]) => !isGateRerun(finding.skill, finding.phase));
      if (unmatched.length > 0) {
        pushBlock(result, 'verification-gate',
          unmatched.map(([, finding]) =>
            `Verification gate "${finding.gateId}" finding ${finding.finding_id} failed for ${finding.skill}. Re-run skill "${finding.skill}" to fix and clear the gate. Script: ${finding.script}`
          ).join('; '),
          {
            findings: unmatched.map(([, finding]) => ({
              skill: finding.skill,
              gateId: finding.gateId,
              finding_id: finding.finding_id,
              script: finding.script,
              phase: finding.phase
            }))
          });
        return result;
      }
    }

    const pendingIds = new Set(findings.map(([, finding]) => checkerProblemId(finding.gateId, finding.finding_id, finding.phase)));
    const unmatchedProblems = Object.values(state.triage_problems ?? {}).filter((problem) => {
      if (problem.kind !== 'checker' || problem.retired_at !== undefined || pendingIds.has(problem.problem_id)) return false;
      const disposition = residueDisposition(state, problem.problem_id, fresh);
      return !(disposition.status === 'accepted' && disposition.current) && !isGateRerun(problem.skill, problem.phase);
    });
    if (unmatchedProblems.length > 0) {
      pushBlock(result, 'verification-gate',
        unmatchedProblems.map((problem) => `Checker complaint ${problem.location} is unresolved for phase ${problem.phase}. Re-run its skill to resolve it.`).join('; '),
        { problems: unmatchedProblems.map((problem) => problem.problem_id) });
      return result;
    }

    // Only mismatch blocks later spawns; unverified holds only its own
    // dispatch. Legacy unverified entries are ignored in place.
    // Effort entries keep entry-based verdicts: a mismatch is an effort veto
    // (hard break), which the disposition would refuse identically.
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
