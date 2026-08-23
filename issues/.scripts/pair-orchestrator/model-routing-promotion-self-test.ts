#!/usr/bin/env bun

// The routed fixture both routing suites dispatch through, and the promotion rule that made routing
// correctness a defect: a tier that routes a dispatch's configured role must keep routing it once the
// risk classifier promotes that dispatch.

import type { ModelRiskResponse } from '../lifecycle';
import type { ConfiguredPromptKey } from './diagnostics-boundaries';
import type { ModelDispatch, ModelRoutingConfig } from './model-routing';
import { decideModelDispatch } from './model-routing';
import { assert } from './test-harness';

// Two runtimes with deliberately different switch syntax: the driver substitutes each runtime's own
// grammar and holds no syntax of its own. Runtime one binds a distinct model per role; runtime two
// binds one model to every role, which is the shape the shipped `claude` slot actually has.
export const ROUTED_CONFIG: ModelRoutingConfig = {
  grammar: {
    claude: {
      invocation: '/{skill}',
      clear_command: '/clear',
      model_command: '/model {model}',
      effort_command: '/effort {effort}'
    },
    pi: {
      invocation: '/{skill}',
      clear_command: '/clear',
      model_command: 'set model {model}',
      effort_command: 'set effort {effort}'
    }
  },
  model_roles: {
    claude: {
      judge: { model: 'one-judge', effort: 'high' },
      consultant: { model: 'one-consultant', effort: 'medium' },
      implementer: { model: 'one-implementer', effort: 'max' }
    },
    pi: {
      judge: { model: 'two-judge' },
      consultant: { model: 'two-consultant' },
      implementer: { model: 'two-implementer', effort: 'xhigh' }
    }
  },
  model_escalation: { claude: { effort: 'max' }, pi: { effort: 'max' } },
  model_routing: 'all'
};

// The riskiest dispatches are the promoted ones, so they are the ones a tier must not drop.
// `check_review` slot b has the implementer role as its minimum — routed at the implementer tier —
// and a promotion to judge keeps it routed, onto the judge binding. The mirror case proves promotion
// does not widen a tier either: a base role the tier never routed stays unrouted.
export function runPromotedTierSelfTests(): void {
  const promotedAtTier = (key: ConfiguredPromptKey): ModelDispatch =>
    decideModelDispatch({
      key,
      slot: 'b',
      runtime: 'claude',
      config: { ...ROUTED_CONFIG, model_routing: 'implementer' },
      riskResponse: { kind: 'promote', to: 'judge', features: ['prior-pass-incomplete'] }
    });
  const routedBase = promotedAtTier('check_review');
  assert(
    routedBase.kind === 'routed' &&
      routedBase.model === 'one-judge' &&
      routedBase.effort === 'high' &&
      routedBase.resolved.source === 'risk-promotion',
    'expected a promotion of a tier-routed base role to route to the judge binding, not fall back to shadow'
  );
  assert(
    promotedAtTier('fidelity_repair').kind === 'shadow',
    'expected a promotion of a base role the tier never routed to stay unrouted'
  );
  runResponseEffortSelfTests();
}

// What each response actually dispatches. Only the wrong-output branch buys effort; the re-budget
// branch dispatches at the binding's own effort, because a slower model re-hits the same turn wall.
function runResponseEffortSelfTests(): void {
  const dispatch = (riskResponse: ModelRiskResponse): ModelDispatch =>
    decideModelDispatch({
      key: 'fidelity_audit',
      slot: 'a',
      runtime: 'pi',
      config: { ...ROUTED_CONFIG, model_escalation: { pi: { effort: 'max' } } },
      riskResponse
    });
  const features = ['prior-pass-incomplete'] as const;
  const base = dispatch({ kind: 'none' });
  const escalated = dispatch({ kind: 'escalate-effort', features });
  const reBudget = dispatch({ kind: 're-budget', features });
  assert(
    base.kind === 'routed' && base.effort === 'xhigh' && base.riskResponse === 'none',
    'expected an unrisky dispatch to run at the binding effort and record that no response fired'
  );
  assert(
    escalated.kind === 'routed' &&
      escalated.model === 'two-implementer' &&
      escalated.effort === 'max' &&
      escalated.riskResponse === 'escalate-effort',
    'expected the wrong-output branch to keep the role and buy the configured escalation effort'
  );
  assert(
    reBudget.kind === 'routed' && reBudget.effort === 'xhigh' && reBudget.riskResponse === 're-budget',
    'expected the budget-exhaustion branch to dispatch at the base effort and never escalate it'
  );
  // A weaker escalation tier than the dispatch already runs at is not an escalation, and must not
  // read as one by quietly demoting the dispatch.
  const weaker = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'pi',
    config: { ...ROUTED_CONFIG, model_escalation: { pi: { effort: 'low' } } },
    riskResponse: { kind: 'escalate-effort', features }
  });
  assert(
    weaker.kind === 'routed' && weaker.effort === 'xhigh',
    'expected a weaker configured escalation to leave the dispatch at its own effort'
  );
}
