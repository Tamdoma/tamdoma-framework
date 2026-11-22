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
 * Effort failures hold only their own dispatch: the deferred progression and
 * the transcript re-read resolve them, so no spawn block exists for them.
 */

import { makeRuleResult, pushBlock } from '../../hook-logger';
import type { NormalizedInvocation, EnforcementContext, Rule, RuleResult } from '../../../types';
import { listPendingVerificationGates, readHookState } from '../../hook-state';
import { checkerProblemId, phaseIsHistory, readResidueFreshness, residueDisposition } from '../../residue-triage';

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
      // Accepted-current findings admit; every other finding still blocks —
      // except residue of a walk phase outside the current slot, which is
      // history and blocks nothing.
      const remaining = findings.filter(([, finding]) => {
        if (phaseIsHistory(finding.phase, fresh)) return false;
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
      if (phaseIsHistory(problem.phase, fresh)) return false;
      const disposition = residueDisposition(state, problem.problem_id, fresh);
      return !(disposition.status === 'accepted' && disposition.current) && !isGateRerun(problem.skill, problem.phase);
    });
    if (unmatchedProblems.length > 0) {
      pushBlock(result, 'verification-gate',
        unmatchedProblems.map((problem) => `Checker complaint ${problem.location} is unresolved for phase ${problem.phase}. Re-run its skill to resolve it.`).join('; '),
        { problems: unmatchedProblems.map((problem) => problem.problem_id) });
      return result;
    }

    return result;
  }
};

export default rule;
