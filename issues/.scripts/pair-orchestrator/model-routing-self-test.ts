#!/usr/bin/env bun

import { createOperationalState } from './reconciliation-scheduler';
import { paneNarrationContext } from './connector-contract';
import type { DeliveredPendingStart } from './adoption-lock-policy';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import { ROUTED_CONFIG, runPromotedTierSelfTests } from './model-routing-promotion-self-test';
import { decideModelDispatch, modelStateKey, switchPaneModel } from './model-routing';
import { runPaneParkingSelfTests } from './model-routing-parking-self-test';
import type { PairPane } from './pair-discovery';
import { attachImplementerRemit } from './prompt-templates';
import type { DriveAction, ReducerDecision } from './reducer-model';
import { parseArtifactState } from './reducer-model';
import { IMPLEMENTATION_LANE_SLOT, INSPECTOR_1_SLOT, actionPostureRole } from './reducer-stage-policy';
import { reduceDispatch } from './reducer-policy';
import { completeArtifactSources, completeRecords, statusFixture, testPane } from './self-test-fixtures';
import type { RefusalClass } from './command-boundaries';
import { assert, assertRefusal, createTestConnector } from './test-harness';

const EMPTY_STATUS: VersionedParsedRunStatus = {
  kind: 'versioned-v2',
  protocol: 'completion-records/v2',
  next_step: 'planning.position.a',
  records: {}
};

export async function runModelRoutingSelfTests(covered: Set<RefusalClass>): Promise<void> {
  runShadowDefaultSelfTests();
  runPromotedTierSelfTests();
  runImplementerDispatchFixtureSelfTest();
  runSwitchCommandSelfTests();
  runHostPinSelfTests();
  runGranularSwitchSelfTests();
  runBindingEffortSelfTests();
  runCheckStaffingFixtureSelfTests();
  runAdapterRefusalSelfTests(covered);
  await runPaneMemorySelfTests();
  await runPaneParkingSelfTests();
  await runEffortRefusalSelfTest();
  runImplementerRemitSelfTests();
}

async function runEffortRefusalSelfTest(): Promise<void> {
  const pane = testPane('claude');
  const operational = createOperationalState();
  let settles = 0;
  const result = await switchPaneModel({
    key: 'fidelity_audit',
    actionId: 'fidelity-audit-a',
    slot: 'a',
    pane,
    paneKey: 'refused-effort-pane',
    label: 'pair',
    status: EMPTY_STATUS,
    config: ROUTED_CONFIG,
    connector: createTestConnector({
      submitPrompt: (_pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
        Promise.resolve({
          kind: 'delivered-pending-start',
          submission: {
            pane: _pane,
            text,
            promptHead: text,
            transcriptBaseline: { sourcePath: 'fixture', recordCount: 0 },
            channel: 'agent-prompt'
          }
        }),
      waitForSettled: (): Promise<'idle' | 'blocked'> => Promise.resolve(settles++ === 0 ? 'idle' : 'blocked')
    }),
    effects: { log: (): void => undefined, warn: (): void => undefined },
    operational,
    narration: paneNarrationContext('pair', 'a', 'fidelity-audit-a')
  });
  assert(
    result.kind === 'blocked' && !operational.paneModels.has('refused-effort-pane'),
    'expected a runtime refusal on the effort command to block dispatch without caching the requested effort'
  );
}

function runImplementerDispatchFixtureSelfTest(): void {
  const key = 'fidelity_audit' as const;
  const action: DriveAction = {
    kind: 'standard',
    id: 'fidelity-audit',
    slot: 'a',
    semanticKey: key
  };
  const shadow = decideModelDispatch({
    key,
    slot: action.slot,
    runtime: 'claude',
    config: { ...ROUTED_CONFIG, model_routing: 'shadow' },
    riskResponse: { kind: 'none' }
  });
  const routed = decideModelDispatch({
    key,
    slot: action.slot,
    runtime: 'claude',
    config: { ...ROUTED_CONFIG, model_routing: 'implementer' },
    riskResponse: { kind: 'none' }
  });
  const shadowPrompt = attachImplementerRemit('fixture prompt', action, undefined);
  if (routed.kind !== 'routed') throw new Error('Expected the implementer fixture to route');
  const routedPrompt = attachImplementerRemit('fixture prompt', action, routed.resolved.modelRole);
  assert(
    shadow.kind === 'shadow' &&
      shadow.resolved.modelRole === 'implementer' &&
      shadowPrompt === 'fixture prompt' &&
      routed.switchCommands.join('|') === '/model one-implementer|/effort max' &&
      routedPrompt.includes('model-role {"role":"implementer","remit":"Compare the two named plans'),
    'expected one fixture to walk from an unchanged shadow dispatch to configured model, effort, and remit'
  );
}

// Config validation rejects an enabled tier without bindings, so a dispatch can only reach these
// refusals through a runtime the pair binds but the configuration never described. It refuses rather
// than falling back to the pane's current model, which would route silently and wrongly.
function runAdapterRefusalSelfTests(covered: Set<RefusalClass>): void {
  assertRefusal(
    () =>
      decideModelDispatch({
        key: 'fidelity_audit',
        slot: 'a',
        runtime: 'claude',
        config: { ...ROUTED_CONFIG, model_roles: {} },
        riskResponse: { kind: 'none' }
      }),
    'model-role-missing'
  );
  covered.add('model-role-missing');
  assertRefusal(
    () =>
      decideModelDispatch({
        key: 'fidelity_audit',
        slot: 'a',
        runtime: 'claude',
        config: { ...ROUTED_CONFIG, grammar: {} },
        riskResponse: { kind: 'none' }
      }),
    'grammar-missing'
  );
  covered.add('grammar-missing');
  // The escalation block is required for any runtime whose bindings exist, so this refusal is only
  // reachable through a configuration the parser never saw. It refuses rather than silently
  // dispatching the escalation at the base effort, which would read as an applied escalation.
  assertRefusal(
    () =>
      decideModelDispatch({
        key: 'fidelity_audit',
        slot: 'a',
        runtime: 'claude',
        config: { ...ROUTED_CONFIG, model_escalation: {} },
        riskResponse: { kind: 'escalate-effort', features: ['prior-pass-incomplete'] }
      }),
    'model-escalation-missing'
  );
  covered.add('model-escalation-missing');
}

function runShadowDefaultSelfTests(): void {
  const shadow = decideModelDispatch({
    key: 'check_review',
    slot: 'a',
    runtime: 'claude',
    config: { ...ROUTED_CONFIG, model_routing: 'shadow' },
    riskResponse: { kind: 'none' }
  });
  assert(
    shadow.kind === 'shadow' && shadow.resolved.modelRole === 'judge',
    'expected the default shadow tier to resolve a role and route nothing'
  );
  // The implementer-role step the first tier flip is about: unrouted under shadow, and the shadow
  // recommendation is still the thing the record carries.
  const shadowImplementer = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'claude',
    config: { ...ROUTED_CONFIG, model_routing: 'shadow' },
    riskResponse: { kind: 'none' }
  });
  assert(
    shadowImplementer.kind === 'shadow' && shadowImplementer.resolved.modelRole === 'implementer',
    'expected an implementer step under shadow to record its role and emit no switch'
  );
  // A tier below the resolved role leaves the action unrouted too, which is what staging the
  // rollout implementer-first actually means.
  assert(
    decideModelDispatch({
      key: 'check_review',
      slot: 'a',
      runtime: 'claude',
      config: { ...ROUTED_CONFIG, model_routing: 'implementer' },
      riskResponse: { kind: 'none' }
    }).kind === 'shadow',
    'expected the implementer tier to leave a judge step unrouted'
  );
  const implementer = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'claude',
    config: { ...ROUTED_CONFIG, model_routing: 'implementer' },
    riskResponse: { kind: 'none' }
  });
  assert(
    implementer.kind === 'routed' &&
      implementer.model === 'one-implementer' &&
      implementer.effort === 'max' &&
      implementer.switchCommands.join('|') === '/model one-implementer|/effort max',
    'expected the implementer tier to route an implementer step to its binding at the binding effort'
  );
}

function runSwitchCommandSelfTests(): void {
  const claudeSwitch = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'claude',
    config: ROUTED_CONFIG,
    riskResponse: { kind: 'none' }
  });
  assert(
    claudeSwitch.kind === 'routed' && claudeSwitch.switchCommands.join('|') === '/model one-implementer|/effort max',
    'expected the runtime that declares both switches to receive both, in its own syntax'
  );
  const piBoth = decideModelDispatch({
    key: 'implementation_execute',
    slot: 'b',
    runtime: 'pi',
    config: ROUTED_CONFIG,
    riskResponse: { kind: 'none' }
  });
  assert(
    piBoth.kind === 'routed' && piBoth.switchCommands.join('|') === 'set model two-implementer|set effort xhigh',
    'expected a runtime to receive its model and effort switches in its own syntax'
  );
}

function runHostPinSelfTests(): void {
  // A consultant step pins its host to the implementer binding: the consultant seat (its model, and
  // the in-code default filling its undeclared effort) rides in `model`/`effort` for the child
  // spawn, while the pane switch commands re-state the implementer binding.
  const piSwitch = decideModelDispatch({
    key: 'implementation_rebuttal_round1',
    slot: 'b',
    runtime: 'pi',
    config: ROUTED_CONFIG,
    riskResponse: { kind: 'none' }
  });
  assert(
    piSwitch.kind === 'routed' &&
      piSwitch.model === 'two-consultant' &&
      piSwitch.effort === 'medium' &&
      piSwitch.hostModel === 'two-implementer' &&
      piSwitch.hostEffort === 'xhigh' &&
      piSwitch.switchCommands.join('|') === 'set model two-implementer|set effort xhigh',
    'expected a consultant dispatch to pin its host to the implementer binding and carry the consultant seat for the child spawn'
  );
  // A promoted action resolves to the stronger role's binding without any configuration change; the
  // promotion lands on the child seat while the host stays pinned to the implementer binding.
  const promoted = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'claude',
    config: ROUTED_CONFIG,
    riskResponse: { kind: 'promote', to: 'judge', features: ['reviewer-disagreement'] }
  });
  assert(
    promoted.kind === 'routed' && promoted.model === 'one-judge' && promoted.effort === 'high',
    'expected a risk promotion to route the action to the judge binding'
  );
  assert(
    promoted.kind === 'routed' &&
      promoted.hostModel === 'one-implementer' &&
      promoted.switchCommands.join('|') === '/model one-implementer|/effort max',
    'expected a promoted dispatch to keep its host on the implementer binding'
  );
}

function runGranularSwitchSelfTests(): void {
  const sameModelConfig: typeof ROUTED_CONFIG = {
    ...ROUTED_CONFIG,
    model_roles: {
      claude: {
        judge: { model: 'shared-model' },
        consultant: { model: 'shared-model' },
        implementer: { model: 'shared-model' }
      },
      pi: {
        judge: { model: 'shared-model' },
        consultant: { model: 'shared-model' },
        implementer: { model: 'shared-model' }
      }
    }
  };
  const sameModelRoutes = (['claude', 'pi'] as const).map((runtime, index) =>
    decideModelDispatch({
      key: 'fidelity_audit',
      slot: index === 0 ? 'a' : 'b',
      runtime,
      config: sameModelConfig,
      riskResponse: { kind: 'none' }
    })
  );
  assert(
    sameModelRoutes.every((dispatch) => dispatch.kind === 'routed' && dispatch.model === 'shared-model'),
    'expected both independent slots to route when they bind the same model'
  );
  // A runtime whose three bindings name one model has nothing a model command could change, and the
  // claude CLI persists `/model` as the operator's saved default. With no declared efforts either,
  // there is nothing left to transmit: this is the live claude shape, and it receives no commands.
  assert(
    sameModelRoutes.every((dispatch) => dispatch.kind === 'routed' && dispatch.switchCommands.length === 0),
    'expected a single-model runtime with undeclared efforts to receive no switch commands at all'
  );
  // A multi-model runtime re-states model and effort on every dispatch: memory records the switch
  // that was submitted, not the one the pane accepted, so no record may suppress the command.
  const restated = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'a',
    runtime: 'claude',
    config: ROUTED_CONFIG,
    riskResponse: { kind: 'none' }
  });
  assert(
    restated.kind === 'routed' && restated.switchCommands.join('|') === '/model one-implementer|/effort max',
    'expected a multi-model dispatch to re-state model and effort unconditionally'
  );
}

// The W5 walk-through: what each posture actually dispatches, named in models the fixture config
// binds. Every model below is read out of `ROUTED_CONFIG`, which is what proves the staffing decision
// carries no model of its own — rebinding the config rebinds the seats and nothing else moves.
function checkDispatchPlan(input: {
  posture: 'implementer' | 'judge' | undefined;
}): Readonly<Record<'a' | 'b', string>> {
  // The check is serialized (O2/D9), so the plan is read off both rungs: a fresh cycle dispatches
  // inspector 1 alone, and recording its verdict dispatches inspector 2.
  const first = reduceCheckDispatch(input.posture, undefined);
  const second = reduceCheckDispatch(input.posture, { a: 'not-yet-merge-ready' });
  const dispatched = [
    ...(first.kind === 'dispatch' ? first.actions : []),
    ...(second.kind === 'dispatch' ? second.actions : [])
  ];
  assert(
    dispatched.length === 2 && dispatched[0].slot === 'a' && dispatched[1].slot === 'b',
    `expected both inspectors to dispatch at posture ${String(input.posture)}, got ${dispatched.length}`
  );
  return Object.fromEntries(
    dispatched.map((action) => {
      const model = decideModelDispatch({
        key: 'check_review',
        slot: action.slot,
        runtime: action.slot === 'a' ? 'claude' : 'pi',
        config: ROUTED_CONFIG,
        riskResponse: { kind: 'none' },
        ...(actionPostureRole(action) === undefined ? {} : { postureRole: actionPostureRole(action) })
      });
      assert(model.kind === 'routed', `expected ${action.id} to route under the all tier`);
      return [action.slot, `${model.resolved.modelRole}|${model.model}|${model.effort}`];
    })
  ) as Readonly<Record<'a' | 'b', string>>;
}

function reduceCheckDispatch(
  posture: 'implementer' | 'judge' | undefined,
  verdicts: { a: 'not-yet-merge-ready' } | undefined
): ReducerDecision {
  return reduceDispatch({
    phase: 'C-ready',
    status: statusFixture('check.review', verdicts, completeRecords()),
    artifacts: parseArtifactState(
      completeArtifactSources(),
      statusFixture('check.review', undefined, completeRecords())
    ),
    implementationSynthGate: 'auto',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 1,
    ...(posture === undefined ? {} : { inspector2: posture })
  });
}

function runCheckStaffingFixtureSelfTests(): void {
  const cheap = checkDispatchPlan({ posture: 'implementer' });
  assert(
    cheap.a === 'judge|one-judge|high' && cheap.b === 'implementer|two-implementer|xhigh',
    `expected the implementer posture to staff inspector 2 from the fixture's implementer binding at its configured effort, got ${cheap.b}`
  );
  const strong = checkDispatchPlan({ posture: 'judge' });
  assert(
    strong.a === 'judge|one-judge|high' && strong.b === 'judge|two-judge|high',
    `expected the judge posture to staff inspector 2 from the fixture's judge binding, got ${strong.b}`
  );
  const legacy = checkDispatchPlan({ posture: undefined });
  assert(
    legacy.a === strong.a && legacy.b === strong.b,
    `expected a legacy state with no posture to staff exactly as the judge posture does, got ${legacy.b}`
  );
  // The demotion is a slot assignment, never a vendor or family check: inspector 1 is defined as the
  // slot opposite the implementation lane, and that is what both postures resolve it to.
  assert(
    INSPECTOR_1_SLOT !== IMPLEMENTATION_LANE_SLOT,
    'expected inspector 1 on the slot opposite the implementation lane and inspector 2 on the lane itself'
  );
  console.log(JSON.stringify({ checkStaffing: { implementer: cheap, judge: strong, legacy } }));
}

// Effort is a property of the bound model. The binding therefore outranks the in-code default table,
// and a step override outranks the binding — nothing downgrades a stated effort silently.
function runBindingEffortSelfTests(): void {
  const bound = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'b',
    runtime: 'pi',
    config: ROUTED_CONFIG,
    riskResponse: { kind: 'none' }
  });
  assert(
    bound.kind === 'routed' && bound.effort === 'xhigh' && bound.resolved.effort === 'medium',
    'expected the binding effort to beat the in-code implementer default'
  );
  // Inspector 1's slot: the seat W5 never demotes, so it is the judge-role dispatch whose binding
  // omits an effort.
  const unbound = decideModelDispatch({
    key: 'check_review',
    slot: 'a',
    runtime: 'pi',
    config: ROUTED_CONFIG,
    riskResponse: { kind: 'none' }
  });
  assert(
    unbound.kind === 'routed' && unbound.effort === 'high',
    'expected a binding that omits effort to fall back to the in-code role default'
  );
  const overridden = decideModelDispatch({
    key: 'fidelity_audit',
    slot: 'b',
    runtime: 'pi',
    config: { ...ROUTED_CONFIG, steps: { fidelity_audit: { b: { effort: 'medium' } } } },
    riskResponse: { kind: 'none' }
  });
  assert(
    overridden.kind === 'routed' && overridden.effort === 'medium',
    'expected a step override to beat the binding effort'
  );
  // One model on every role is the shipped claude shape: a role change that resolves to the same
  // model and the same effort as the pane already holds emits nothing at all.
  const oneModel: typeof ROUTED_CONFIG = {
    ...ROUTED_CONFIG,
    model_roles: {
      ...ROUTED_CONFIG.model_roles,
      claude: {
        judge: { model: 'one-model' },
        consultant: { model: 'one-model' },
        implementer: { model: 'one-model' }
      }
    }
  };
  const noop = decideModelDispatch({
    key: 'check_review',
    slot: 'a',
    runtime: 'claude',
    config: oneModel,
    riskResponse: { kind: 'none' }
  });
  assert(
    noop.kind === 'routed' && noop.switchCommands.length === 0,
    'expected a no-op switch on a one-model runtime to emit no command'
  );
}

// The switch is a separate submission that precedes the action prompt, re-stated on every dispatch
// rather than suppressed by pane memory. Nothing switches once the action prompt is in flight.
async function runPaneMemorySelfTests(): Promise<void> {
  const submitted: string[] = [];
  const pane = testPane('claude');
  const operational = createOperationalState();
  const connector = createTestConnector({
    submitPrompt: (_pane: PairPane, text: string): Promise<DeliveredPendingStart> => {
      submitted.push(text);
      return Promise.resolve({
        kind: 'delivered-pending-start',
        submission: {
          pane: _pane,
          text,
          promptHead: text,
          transcriptBaseline: { sourcePath: 'fixture', recordCount: 0 },
          channel: 'agent-prompt'
        }
      });
    },
    waitForSettled: (): Promise<'idle'> => Promise.resolve('idle')
  });
  const request = {
    key: 'fidelity_audit' as const,
    actionId: 'fidelity-audit-a',
    slot: 'a' as const,
    pane,
    paneKey: 'pane-key',
    label: 'pair',
    status: EMPTY_STATUS,
    config: ROUTED_CONFIG,
    connector,
    effects: { log: (): void => undefined, warn: (): void => undefined },
    operational,
    narration: paneNarrationContext('pair', 'a', 'fidelity-audit-a')
  };
  const first = await switchPaneModel(request);
  assert(first.kind === 'ready', 'expected the first switch to complete');
  assert(
    submitted.join('|') === '/model one-implementer|/effort max',
    `expected both switch commands submitted ahead of the action prompt, got ${submitted.join('|')}`
  );
  assert(
    operational.paneModels.get('pane-key') === modelStateKey('one-implementer', 'max'),
    'expected the pane state to record what the driver switched it to'
  );
  const second = await switchPaneModel(request);
  assert(second.kind === 'ready' && second.model.kind === 'routed', 'expected the repeated dispatch to stay routed');
  assert(
    submitted.slice(2).join('|') === '/model one-implementer|/effort max',
    `expected the repeated dispatch to re-state the switch (memory records intent, not acceptance), got ${submitted.slice(2).join('|')}`
  );
  // The next dispatch resolves the judge role: the judge seat rides in the dispatch for the child
  // spawn while the pane itself is re-stated onto the implementer binding it is pinned to.
  const nextStep = await switchPaneModel({ ...request, key: 'check_review', actionId: 'check-review-a' });
  assert(
    nextStep.kind === 'ready' && nextStep.model.kind === 'routed' && nextStep.model.model === 'one-judge',
    'expected the following role to carry the judge seat for the child spawn'
  );
  assert(
    submitted.slice(4).join('|') === '/model one-implementer|/effort max',
    `expected the judge dispatch to re-state the pinned implementer host, got ${submitted.slice(4).join('|')}`
  );
  assert(
    operational.paneModels.get('pane-key') === modelStateKey('one-implementer', 'max'),
    'expected the pane memory to record the pinned host seat, not the child seat'
  );
}

function runImplementerRemitSelfTests(): void {
  const action: DriveAction = {
    kind: 'standard',
    id: 'fidelity-audit',
    slot: 'a',
    semanticKey: 'fidelity_audit'
  };
  assert(
    attachImplementerRemit('prompt', action, undefined) === 'prompt',
    'expected an unrouted dispatch to carry no model-role block'
  );
  assert(
    attachImplementerRemit('prompt', action, 'judge') === 'prompt',
    'expected a non-implementer role to carry no model-role block'
  );
  const implementer = attachImplementerRemit('prompt', action, 'implementer');
  assert(
    implementer.startsWith('prompt\nmodel-role {"role":"implementer","remit":"') && implementer.endsWith('"}'),
    `unexpected implementer remit block ${implementer}`
  );
  assert(
    implementer.split('\n').length === 2 && !implementer.includes('/model '),
    'expected the remit to be one line and to carry no switch command of its own'
  );
}
