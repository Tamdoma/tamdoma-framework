#!/usr/bin/env bun

// One suite per rung of the risk ladder, plus the two rules that make the ladder a correctness
// statement rather than a preference: turn-budget exhaustion never buys effort, and a feature that
// needs an adjudicator never lands on the same model twice.

import * as fs from 'fs';
import * as path from 'path';
import type { ConfiguredPromptKey } from '../execution-policy';
import { EXECUTION_POLICIES } from '../execution-policy';
import { MODEL_EFFORTS, MODEL_ROLES } from '../lifecycle-model';
import { MODEL_ROLE_RISK_FEATURES } from '../model-risk-classifier';
import type { ModelRiskResponseSignals } from '../model-risk-response';
import { MODEL_RISK_RESPONSE_KINDS, classifyModelRiskResponse } from '../model-risk-response';
import { assert } from '../repository-discovery';

const INCOMPLETE: ModelRiskResponseSignals = { records: { 'implementation.execute': 'incomplete' } };

export function runModelRiskResponseSelfTests(): void {
  runFeatureRoutingSelfTests();
  runBudgetBranchSelfTests();
  runOffRoleSelfTests();
  runTurnScopeSelfTests();
  runVendorNeutralitySelfTest();
}

// Every encoded feature maps to exactly one response, and the mapping is the seed's: only a prior
// incomplete pass reaches the cheap same-role ladder.
function runFeatureRoutingSelfTests(): void {
  assert(classifyModelRiskResponse({ records: {} }).kind === 'none', 'expected no fired feature to buy no response');
  assert(
    classifyModelRiskResponse(INCOMPLETE).kind === 'escalate-effort',
    'expected a prior incomplete pass with no recorded cause to escalate effort inside the role'
  );
  assert(
    classifyModelRiskResponse({ records: { 'fidelity.audit': 'drift' } }).kind === 'promote',
    'expected recorded fidelity drift to keep its promotion to judge'
  );
  assert(
    classifyModelRiskResponse({
      records: {},
      mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' }
    }).kind === 'promote',
    'expected a reviewer disagreement to keep its promotion to judge'
  );
  // An adjudication feature alongside an incomplete pass still needs the adjudicator: the cheaper
  // rung answers the incompleteness and nothing answers the conflict.
  const both = classifyModelRiskResponse({
    records: { 'implementation.execute': 'incomplete' },
    mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' }
  });
  assert(
    both.kind === 'promote' && both.features.length === 2,
    'expected an adjudication feature to outrank the same-role ladder and still report every feature'
  );
  assert(
    MODEL_ROLE_RISK_FEATURES.every((feature) => typeof feature === 'string') && MODEL_RISK_RESPONSE_KINDS.length === 4,
    'expected the response vocabulary to stay closed at four answers'
  );
}

// The correctness rule: a pass that ran out of turns gets more turns or a smaller packet. A slower
// model re-hits the same wall, so this branch may never come back as an effort escalation.
function runBudgetBranchSelfTests(): void {
  const budget = classifyModelRiskResponse({ ...INCOMPLETE, priorFailureCause: 'budget-exhaustion' });
  assert(budget.kind === 're-budget', `expected budget exhaustion to re-budget, got ${budget.kind}`);
  assert(
    classifyModelRiskResponse({ ...INCOMPLETE, priorFailureCause: 'wrong-output' }).kind === 'escalate-effort',
    'expected a wrong-output failure to escalate effort within the role'
  );
  // Even after the role has spent its escalation, an exhausted budget must not be answered with more
  // effort — it leaves the role instead, which is the one answer that is not "the same wall again".
  assert(
    classifyModelRiskResponse({
      ...INCOMPLETE,
      priorFailureCause: 'budget-exhaustion',
      priorEffortEscalated: true
    }).kind === 'promote',
    'expected an exhausted budget at the escalated effort to leave the role rather than escalate again'
  );
}

// The terminal rung: a second failure at the escalated effort has nothing left to buy inside the
// role, so it escalates off the role to the judge binding.
function runOffRoleSelfTests(): void {
  const offRole = classifyModelRiskResponse({ ...INCOMPLETE, priorEffortEscalated: true });
  assert(
    offRole.kind === 'promote' && offRole.to === 'judge',
    'expected a failure at the escalated effort to escalate off the role'
  );
  assert(
    classifyModelRiskResponse({ records: {}, priorEffortEscalated: true }).kind === 'none',
    'expected a spent escalation with no fired feature to buy nothing'
  );
}

// Promotion covers judgment turns, never the whole pass: a step the execution policy declares
// mechanical keeps its configured staffing, and its same-role ladder tops out at the escalated
// effort instead of leaving the role.
function runTurnScopeSelfTests(): void {
  const DISAGREEMENT: ModelRiskResponseSignals = {
    records: {},
    mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' }
  };
  assert(
    classifyModelRiskResponse({ ...DISAGREEMENT, key: 'implementation_execute' }).kind === 'none',
    'expected an adjudication feature to buy nothing on a mechanical turn'
  );
  assert(
    classifyModelRiskResponse({ ...DISAGREEMENT, key: 'check_review' }).kind === 'promote',
    'expected a judgment turn to keep its promotion'
  );
  assert(
    classifyModelRiskResponse({ ...INCOMPLETE, key: 'implementation_execute', priorEffortEscalated: true }).kind ===
      'escalate-effort',
    'expected a mechanical turn to hold at the escalated effort rather than leave the role'
  );
  assert(
    classifyModelRiskResponse({
      ...INCOMPLETE,
      key: 'implementation_execute',
      priorFailureCause: 'budget-exhaustion',
      priorEffortEscalated: true
    }).kind === 're-budget',
    'expected an exhausted budget on a mechanical turn to re-budget rather than promote'
  );
  const combined = classifyModelRiskResponse({
    records: { 'implementation.execute': 'incomplete' },
    mergeVerdicts: { a: 'merge-ready', b: 'not-yet-merge-ready' },
    key: 'implementation_execute'
  });
  assert(
    combined.kind === 'escalate-effort' && combined.features.length === 2,
    'expected the retry feature to keep the same-role ladder on a mechanical turn and still report every feature'
  );
  // The exemption is declared only where a promotion could change staffing: a judge-minimum step has
  // nothing to exempt, so a flag there would be a dead claim in the table.
  assert(
    (Object.keys(EXECUTION_POLICIES) as ConfiguredPromptKey[]).every(
      (key) => EXECUTION_POLICIES[key].promotionExempt !== true || EXECUTION_POLICIES[key].modelRole !== 'judge'
    ),
    'expected promotion exemption only on steps below the judge minimum'
  );
}

// The ladder is roles and effort tiers. A model name here would make the policy un-rebindable, which
// is the whole reason the binding tables exist.
function runVendorNeutralitySelfTest(): void {
  const source = fs.readFileSync(path.join(import.meta.dir, '..', 'model-risk-response.ts'), 'utf8');
  assert(
    !/gpt-|claude-|openai|anthropic|opus|sonnet|luna|sol\b/iu.test(source.replaceAll('resolveModelRole', '')),
    'expected the risk-response policy to name no vendor and no model'
  );
  assert(
    MODEL_EFFORTS.every((effort) => !source.includes(`'${effort}'`)) &&
      MODEL_ROLES.every((role) => role === 'judge' || !source.includes(`'${role}'`)),
    'expected the policy to name no effort tier, and no role beyond the one it promotes to'
  );
}
