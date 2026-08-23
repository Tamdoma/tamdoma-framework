#!/usr/bin/env bun

// What to do about a risk the classifier found. `model-risk-classifier.ts` answers which features
// fired; this module answers what each one buys, and the two are separate because the features are
// facts about the target while the response is policy about cost and quality.
//
// Roles and effort tiers only. Which model a role binds to, and which effort the escalation runs at,
// are configuration (`orchestrator.model_roles`, `orchestrator.model_escalation`) — nothing here
// names a vendor, a model, or an effort level.

import type { ConfiguredPromptKey } from './execution-policy';
import { resolveExecutionPolicy } from './execution-policy';
import type { ModelRoleRiskFeature } from './model-risk-classifier';
import { modelRoleRiskFeatures } from './model-risk-classifier';
import type { ModelRoleRiskSignals } from './model-risk-classifier';

// Why the previous pass failed, as the supervisor's ladder classified it. `budget-exhaustion` is the
// dominant observed child-failure mode and the one the response must not answer with more effort:
// slower turns re-hit the same wall. An unclassified failure reads as `wrong-output`, which is the
// conservative answer — it escalates rather than re-budgeting work that never ran out of budget.
export const MODEL_ROLE_FAILURE_CAUSES = ['budget-exhaustion', 'wrong-output'] as const;

export type ModelRoleFailureCause = (typeof MODEL_ROLE_FAILURE_CAUSES)[number];

export interface ModelRiskResponseSignals extends ModelRoleRiskSignals {
  priorFailureCause?: ModelRoleFailureCause;
  // Whether the pass that just failed already ran at the escalated effort. A second failure there has
  // nothing left to escalate inside the role, so the ladder leaves the role.
  priorEffortEscalated?: boolean;
  // The semantic step this response staffs, when the caller knows it. Promotion covers judgment
  // turns, never the whole pass: a step whose execution policy declares `promotionExempt` is a
  // mechanical turn, and the promote rung passes over it — the adjudication a fired feature asks for
  // lands on the pass's judgment turns instead. Absent means promotable, which can only staff up.
  key?: ConfiguredPromptKey;
}

// The four answers, in the order the ladder reaches them. `re-budget` and `escalate-effort` keep the
// configured role and differ only in what they change about the next attempt; `promote` is the
// existing answer and the terminal rung of the same-role ladder.
export const MODEL_RISK_RESPONSE_KINDS = ['none', 're-budget', 'escalate-effort', 'promote'] as const;

export type ModelRiskResponseKind = (typeof MODEL_RISK_RESPONSE_KINDS)[number];

export type ModelRiskResponse =
  | { kind: 'none' }
  | { kind: 're-budget'; features: readonly ModelRoleRiskFeature[] }
  | { kind: 'escalate-effort'; features: readonly ModelRoleRiskFeature[] }
  | { kind: 'promote'; to: 'judge'; features: readonly ModelRoleRiskFeature[] };

// A verdict conflict needs an adjudicator and recorded drift needs independent eyes: retrying the
// same model harder retries the same blind spots. Only `prior-pass-incomplete` on its own describes
// a pass that could have succeeded with more of the same, so only it reaches the cheaper ladder.
function adjudicationFeature(feature: ModelRoleRiskFeature): boolean {
  return feature === 'reviewer-disagreement' || feature === 'fidelity-drift-recorded';
}

function promotesThisTurn(signals: ModelRiskResponseSignals): boolean {
  return signals.key === undefined || resolveExecutionPolicy(signals.key).promotionExempt !== true;
}

export function classifyModelRiskResponse(signals: ModelRiskResponseSignals): ModelRiskResponse {
  const features = modelRoleRiskFeatures(signals);
  if (features.length === 0) return { kind: 'none' };
  if (promotesThisTurn(signals) && (features.some(adjudicationFeature) || signals.priorEffortEscalated === true))
    return { kind: 'promote', to: 'judge', features };
  // On an exempt turn an adjudication feature buys nothing by itself: nothing about this step failed,
  // and the adjudicator sits on the pass's judgment turns. Only a prior incomplete pass names this
  // step's own retry, so only it reaches the same-role ladder below.
  if (!features.includes('prior-pass-incomplete')) return { kind: 'none' };
  // The one branch the benchmark grounding makes a correctness rule rather than a preference: a pass
  // that ran out of turns gets more turns or a smaller packet, never a slower model at the same wall.
  // An exempt turn whose escalation is already spent holds here too — its ladder tops out at the
  // escalated effort rather than leaving the role.
  return signals.priorFailureCause === 'budget-exhaustion'
    ? { kind: 're-budget', features }
    : { kind: 'escalate-effort', features };
}
