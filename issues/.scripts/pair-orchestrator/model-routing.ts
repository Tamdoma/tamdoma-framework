#!/usr/bin/env bun

// The driver half of routing: turn a semantic action into the concrete model its pane should be on,
// and into the runtime's own switch commands when the pane is not on it yet. Every vendor-specific
// value comes out of `orchestrator.model_roles` and `orchestrator.grammar`; this module only
// substitutes them into the syntax the runtime declared.

import { refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState, PaneNarrationContext } from './connector-contract';
import { emitOperationalNarration } from './narration';
import type {
  IssuesOrchestratorModelRoleBinding,
  IssuesOrchestrator,
  ModelEffort,
  ModelRiskResponse,
  ModelRiskResponseKind,
  ModelRole,
  ModelRoleFailureCause,
  ResolvedModelRole
} from '../lifecycle';
import {
  MODEL_ROLES,
  MODEL_ROLE_DEFAULT_EFFORT,
  classifyModelRiskResponse,
  maxModelEffort,
  resolveModelRole,
  routesModelRole,
  routesResolvedModelRole
} from '../lifecycle';
import type { ConfiguredPromptKey } from './diagnostics-boundaries';
import type { RuntimeKind, Slot } from './driver-model';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import type { PairPane } from './pair-discovery';

export type ModelRoutingConfig = Pick<
  IssuesOrchestrator,
  'grammar' | 'steps' | 'model_roles' | 'model_escalation' | 'model_routing'
>;

export type ModelDispatch =
  | { kind: 'shadow'; resolved: ResolvedModelRole; riskResponse: ModelRiskResponseKind }
  | {
      kind: 'routed';
      resolved: ResolvedModelRole;
      // Which risk response this dispatch fired, carried through to the ledger row so the ladder's
      // acceptance-rate effect is auditable and the next dispatch can read what was already spent.
      riskResponse: ModelRiskResponseKind;
      // The seat the role's work runs on: the host for an implementer step, the spawned subagent for
      // a judge or consultant step (operator ruling 2026-08-21: role model bindings belong on the
      // child spawn, never on the dispatching host).
      model: string;
      // The effort actually dispatched: the step override if there was one, otherwise the binding's
      // own effort, otherwise the in-code per-role default the resolution already carries.
      effort: ModelEffort;
      // What the pane itself is switched to. Always the implementer binding: a judge or consultant
      // step pins its host to the implementer seat and passes `model`/`effort` down at child spawn.
      hostModel: string;
      hostEffort: ModelEffort;
      switchCommands: readonly string[];
    };

export interface ModelDispatchRequest {
  key: ConfiguredPromptKey;
  slot: Slot;
  runtime: RuntimeKind;
  config: ModelRoutingConfig;
  riskResponse: ModelRiskResponse;
  // The staffing posture the reducer resolved for this action, where its step has one. It raises the
  // slot's policy minimum and never lowers it.
  postureRole?: ModelRole;
}

// One pane state covers both switches: re-issuing the model command without the effort command would
// leave a pane on the right model at the previous step's effort.
export function modelStateKey(model: string, effort: string): string {
  return `${model}|${effort}`;
}

function parsePaneModelState(state: string | undefined): { model: string; effort: string } | undefined {
  if (state === undefined) return undefined;
  const split = state.lastIndexOf('|');
  return { model: state.slice(0, split), effort: state.slice(split + 1) };
}

// A runtime whose role bindings all name one model has nothing a model command could change, and the
// command is not free to restate: the claude CLI persists `/model` as the operator's own saved
// default, so an idle restatement mid-session rewrites operator state. Such a runtime is switched by
// effort alone; a runtime with genuinely different bindings still issues the model command.
function singleModelRuntime(request: Pick<ModelDispatchRequest, 'config' | 'runtime'>, model: string): boolean {
  const mapping = request.config.model_roles?.[request.runtime];
  return mapping !== undefined && MODEL_ROLES.every((role) => mapping[role].model === model);
}

function roleBinding(
  request: Pick<ModelDispatchRequest, 'config' | 'runtime' | 'slot'>,
  modelRole: ModelRole
): IssuesOrchestratorModelRoleBinding {
  const mapping = request.config.model_roles?.[request.runtime];
  if (mapping === undefined) {
    refuse('model-role-missing', `Missing orchestrator.model_roles.${request.runtime}`, { slot: request.slot });
  }
  return mapping[modelRole];
}

// The model command is re-stated on every switch for a multi-model runtime: driver memory records
// the switch that was submitted, not the one the pane accepted, and a swallowed or corrupted switch
// left a pane on a stale seat for the rest of the run (observed: a sol host recorded as luna). An
// unconditional re-statement is idempotent on the pane and converges a silent miss at the next
// dispatch. A single-model runtime still sends no model command at all — the claude CLI persists
// `/model` as the operator's own saved default. The effort command is re-stated under the same rule.
// An undefined effort is not a default to substitute: no operator declaration exists, so no effort
// command is transmitted and the pane keeps its launch effort.
function switchCommands(
  request: Pick<ModelDispatchRequest, 'config' | 'runtime' | 'slot'>,
  model: string,
  effort: string | undefined
): readonly string[] {
  const grammar = request.config.grammar?.[request.runtime];
  if (grammar?.model_command === undefined) {
    refuse('grammar-missing', `Missing orchestrator.grammar.${request.runtime}.model_command`, { slot: request.slot });
  }
  return [
    ...(singleModelRuntime(request, model) ? [] : [grammar.model_command.replaceAll('{model}', model)]),
    ...(grammar.effort_command === undefined || effort === undefined
      ? []
      : [grammar.effort_command.replaceAll('{effort}', effort)])
  ];
}

// The one tier a same-role escalation may buy above the dispatch's own effort, named per runtime in
// configuration. The stronger of the two wins, so a configuration naming a weaker tier than the
// dispatch already runs at cannot demote it under the escalation's name.
function escalatedEffort(request: ModelDispatchRequest, configured: ModelEffort): ModelEffort {
  const escalation = request.config.model_escalation?.[request.runtime];
  if (escalation === undefined) {
    refuse('model-escalation-missing', `Missing orchestrator.model_escalation.${request.runtime}`, {
      slot: request.slot
    });
  }
  return maxModelEffort(configured, escalation.effort);
}

// Resolved once per semantic action, immediately before the action's prompt is submitted and never
// during it: the switch and the prompt are separate submissions in that order, so a turn always runs
// end to end on one model and the ledger row can be attributed to it.
export function decideModelDispatch(request: ModelDispatchRequest): ModelDispatch {
  const response = request.riskResponse;
  const resolved = resolveModelRole({
    key: request.key,
    slot: request.slot,
    ...(request.config.steps === undefined ? {} : { steps: request.config.steps }),
    ...(request.postureRole === undefined ? {} : { postureRole: request.postureRole }),
    ...(response.kind === 'promote' ? { promotedTo: response.to } : {})
  });
  const tier = request.config.model_routing ?? 'shadow';
  if (!routesResolvedModelRole(tier, resolved)) return { kind: 'shadow', resolved, riskResponse: response.kind };
  return routedDispatch(request, resolved, response);
}

function routedDispatch(
  request: ModelDispatchRequest,
  resolved: ResolvedModelRole,
  response: ModelRiskResponse
): ModelDispatch {
  const binding = roleBinding(request, resolved.modelRole);
  // A step override is the operator's statement about this one step, so it outranks the binding;
  // otherwise the binding's own effort wins, because effort is a property of the model it names.
  // A dispatch with neither carries no operator effort declaration at all: the role default below
  // exists for records, and only an escalation may turn it into a transmitted command.
  const declared = resolved.effortSource === 'step-override' ? resolved.effort : binding.effort;
  const configured = declared ?? resolved.effort;
  // Only the wrong-output branch buys effort. A re-budget deliberately dispatches at the base effort:
  // the pass ran out of turns, and a slower model re-hits the same wall.
  const effort = response.kind === 'escalate-effort' ? escalatedEffort(request, configured) : configured;
  // The pane switch is pinned to the implementer binding: a judge or consultant step runs its
  // judgment in a spawned subagent, so the role's model/effort travel in `model`/`effort` for the
  // child spawn while the host — which only orchestrates the spawn — stays on the implementer seat.
  // An implementer step keeps host and seat identical, including a bought effort escalation; a
  // pinned host transmits only the implementer binding's own declared effort, because the
  // escalation was bought for the role's seat, not for the plumbing under it.
  if (resolved.modelRole === 'implementer') {
    return {
      kind: 'routed',
      resolved,
      riskResponse: response.kind,
      model: binding.model,
      effort,
      hostModel: binding.model,
      hostEffort: effort,
      switchCommands: switchCommands(request, binding.model, transmittedEffort(declared, response.kind, effort))
    };
  }
  const hostBinding = roleBinding(request, 'implementer');
  return {
    kind: 'routed',
    resolved,
    riskResponse: response.kind,
    model: binding.model,
    effort,
    hostModel: hostBinding.model,
    hostEffort: hostBinding.effort ?? MODEL_ROLE_DEFAULT_EFFORT.implementer,
    switchCommands: switchCommands(request, hostBinding.model, hostBinding.effort)
  };
}

// Only an operator declaration or a bought escalation transmits an effort; the in-code role default
// stays a record-keeping value and never becomes a command.
function transmittedEffort(
  declared: ModelEffort | undefined,
  response: ModelRiskResponseKind,
  effort: ModelEffort
): ModelEffort | undefined {
  return declared !== undefined || response === 'escalate-effort' ? effort : undefined;
}

export interface PaneModelSwitchRequest {
  key: ConfiguredPromptKey;
  actionId: string;
  slot: Slot;
  postureRole?: ModelRole;
  promotedTo?: 'judge';
  // What the target's own ledger already recorded about the pass that failed: how it failed, and
  // whether it had already spent the role's one effort escalation. Absent means nothing recorded
  // either, which is the same answer as a first failure.
  priorFailureCause?: ModelRoleFailureCause;
  priorEffortEscalated?: boolean;
  pane: PairPane;
  paneKey: string;
  label: string;
  status: VersionedParsedRunStatus;
  config: ModelRoutingConfig;
  connector: HerdrConnector;
  effects: Pick<HostEffects, 'log' | 'warn'>;
  operational: OperationalState;
  narration: PaneNarrationContext;
  signal?: AbortSignal;
}

export type PaneModelSwitch = { kind: 'ready'; model: ModelDispatch } | { kind: 'blocked' };

function responseFor(request: PaneModelSwitchRequest): ModelRiskResponse {
  const response = classifyModelRiskResponse({
    key: request.key,
    records: request.status.records,
    ...(request.status.merge_verdicts === undefined ? {} : { mergeVerdicts: request.status.merge_verdicts }),
    ...(request.priorFailureCause === undefined ? {} : { priorFailureCause: request.priorFailureCause }),
    ...(request.priorEffortEscalated === undefined ? {} : { priorEffortEscalated: request.priorEffortEscalated })
  });
  // The W6 thermostat forces `judge` through the same single input the classifier answers on, so
  // there is one promotion path rather than a second one of its own.
  return request.promotedTo === undefined
    ? response
    : { kind: 'promote', to: request.promotedTo, features: response.kind === 'none' ? [] : response.features };
}

// Resolved once, at the durable boundary the dispatch already stands on: after the context decision
// and before the action prompt. The risk classifier reads the target's own run-status record set, so
// a target whose previous pass came back incomplete or whose reviewers disagreed is promoted without
// anybody configuring it.
//
// The switch is its own submission, ahead of the action prompt and never inside it: a runtime that
// changed model mid-turn would split one semantic action across two models and make both the cache
// prefix and the telemetry attribution meaningless. The switch never trusts the pane memory to skip
// itself: memory records what was submitted, not what the pane accepted, and a swallowed switch is
// healed by the next dispatch's re-statement rather than suppressed by its own record.
export async function switchPaneModel(request: PaneModelSwitchRequest): Promise<PaneModelSwitch> {
  const model = decideModelDispatch({
    key: request.key,
    slot: request.slot,
    runtime: request.pane.runtime,
    config: request.config,
    ...(request.postureRole === undefined ? {} : { postureRole: request.postureRole }),
    riskResponse: responseFor(request)
  });
  if (model.kind === 'shadow' || model.switchCommands.length === 0) return { kind: 'ready', model };
  emitOperationalNarration(request.operational, request.effects, request.label, {
    channel: 'log',
    kind: 'dispatch',
    target: request.narration.target,
    reason: `switching ${request.actionId} to ${model.resolved.modelRole} (host ${model.hostModel}, seat ${model.model}, effort ${model.effort})`
  });
  for (const command of model.switchCommands) {
    await request.connector.submitPrompt(request.pane, command, {
      ...(request.signal === undefined ? {} : { signal: request.signal }),
      narration: request.narration,
      expectation: 'clear'
    });
    const settled = await request.connector.waitForSettled(request.pane.paneId, request.signal, request.narration);
    if (settled === 'blocked') return { kind: 'blocked' };
  }
  request.operational.paneModels.set(request.paneKey, modelStateKey(model.hostModel, model.hostEffort));
  return { kind: 'ready', model };
}

export type PaneParkRequest = Pick<
  PaneModelSwitchRequest,
  | 'actionId'
  | 'slot'
  | 'pane'
  | 'paneKey'
  | 'label'
  | 'config'
  | 'connector'
  | 'effects'
  | 'operational'
  | 'narration'
  | 'signal'
>;

// After a settled successful routed dispatch, the pane is left on whatever binding that dispatch
// resolved. Everything a pane does between routed steps — align fills, bench responses, deferral
// re-prompts, operator hand-prompts — is plumbing, and leaving the pane on a decision seat bills
// all of it at that seat's rates. Parking re-states the implementer binding at the settle boundary,
// so between-step chatter inherits the cheap seat; the next routed dispatch re-reads pane state and
// switches as it always did.
// A binding without an effort declaration parks the model only; the pane keeps whatever effort it
// holds, so the memory records that retained effort rather than a substituted default.
function parkedEffort(
  binding: IssuesOrchestratorModelRoleBinding,
  prior: { model: string; effort: string } | undefined
): string {
  return binding.effort ?? prior?.effort ?? MODEL_ROLE_DEFAULT_EFFORT.implementer;
}

export async function parkPaneModel(request: PaneParkRequest): Promise<void> {
  const tier = request.config.model_routing ?? 'shadow';
  // A tier that does not route the implementer role never put a routed model on this pane under the
  // implementer's name, and parking onto an unrouted binding would be a switch the tier never
  // authorized.
  if (!routesModelRole(tier, 'implementer')) return;
  const context = { config: request.config, runtime: request.pane.runtime, slot: request.slot };
  const binding = roleBinding(context, 'implementer');
  const priorState = request.operational.paneModels.get(request.paneKey);
  const prior = parsePaneModelState(priorState);
  const effort = parkedEffort(binding, prior);
  const parked = modelStateKey(binding.model, effort);
  if (priorState === parked) return;
  const commands = switchCommands(context, binding.model, binding.effort);
  if (commands.length === 0) {
    request.operational.paneModels.set(request.paneKey, parked);
    return;
  }
  emitOperationalNarration(request.operational, request.effects, request.label, {
    channel: 'log',
    kind: 'dispatch',
    target: request.narration.target,
    reason: `parking pane after ${request.actionId} at implementer (${binding.model}, effort ${effort})`
  });
  for (const command of commands) {
    await request.connector.submitPrompt(request.pane, command, {
      ...(request.signal === undefined ? {} : { signal: request.signal }),
      narration: request.narration,
      expectation: 'clear'
    });
    const settled = await request.connector.waitForSettled(request.pane.paneId, request.signal, request.narration);
    if (settled === 'blocked') {
      // The pane may hold either state now. Keeping the pre-park memory would suppress the next
      // dispatch's re-switch exactly when the pane's real model is unknown, so the memory is dropped
      // and the next dispatch re-states the model unconditionally.
      emitOperationalNarration(request.operational, request.effects, request.label, {
        channel: 'warn',
        kind: 'dispatch',
        target: request.narration.target,
        reason: `parking pane after ${request.actionId} blocked mid-switch; pane model memory dropped`
      });
      request.operational.paneModels.delete(request.paneKey);
      return;
    }
  }
  request.operational.paneModels.set(request.paneKey, parked);
}
