#!/usr/bin/env bun

// The driver half of W6: turn a semantic action into the concrete model its pane should be on, and
// into the runtime's own switch commands when the pane is not on it yet. Every vendor-specific value
// comes out of `orchestrator.model_classes` and `orchestrator.grammar`; this module only substitutes
// them into the syntax the runtime declared.

import { refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState, PaneNarrationContext } from './connector-contract';
import { emitOperationalNarration } from './narration';
import type { IssuesOrchestrator, ModelClass, ModelClassPromotion, ResolvedModelClass } from '../lifecycle';
import { classifyModelClassRisk, resolveModelClass, routesModelClass } from '../lifecycle';
import type { ConfiguredPromptKey } from './diagnostics-boundaries';
import type { RuntimeKind, Slot } from './driver-model';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import type { PairPane } from './pair-discovery';

export type ModelRoutingConfig = Pick<IssuesOrchestrator, 'grammar' | 'steps' | 'model_classes' | 'model_routing'>;

export type ModelDispatch =
  | { kind: 'shadow'; resolved: ResolvedModelClass }
  | { kind: 'routed'; resolved: ResolvedModelClass; model: string; switchCommands: readonly string[] };

export interface ModelDispatchRequest {
  key: ConfiguredPromptKey;
  slot: Slot;
  runtime: RuntimeKind;
  config: ModelRoutingConfig;
  promotion: ModelClassPromotion;
  // What the driver last put this pane on, as `modelStateKey` renders it. Absent means the driver has
  // no memory of this pane — a fresh run, or a pane it has never routed — and the switch is issued.
  paneModelState?: string;
}

// One pane state covers both switches: re-issuing the model command without the effort command would
// leave a pane on the right model at the previous step's effort.
export function modelStateKey(model: string, effort: string): string {
  return `${model}|${effort}`;
}

function concreteModel(request: ModelDispatchRequest, modelClass: ModelClass): string {
  const mapping = request.config.model_classes?.[request.runtime];
  if (mapping === undefined) {
    refuse('model-class-missing', `Missing orchestrator.model_classes.${request.runtime}`, { slot: request.slot });
  }
  return mapping[modelClass];
}

function switchCommands(request: ModelDispatchRequest, model: string, effort: string): readonly string[] {
  const grammar = request.config.grammar?.[request.runtime];
  if (grammar?.model_command === undefined) {
    refuse('grammar-missing', `Missing orchestrator.grammar.${request.runtime}.model_command`, { slot: request.slot });
  }
  return [
    grammar.model_command.replaceAll('{model}', model),
    ...(grammar.effort_command === undefined ? [] : [grammar.effort_command.replaceAll('{effort}', effort)])
  ];
}

// Resolved once per semantic action, immediately before the action's prompt is submitted and never
// during it: the switch and the prompt are separate submissions in that order, so a turn always runs
// end to end on one model and the ledger row can be attributed to it.
export function decideModelDispatch(request: ModelDispatchRequest): ModelDispatch {
  const resolved = resolveModelClass({
    key: request.key,
    slot: request.slot,
    ...(request.config.steps === undefined ? {} : { steps: request.config.steps }),
    ...(request.promotion.kind === 'promote' ? { promotedTo: request.promotion.to } : {})
  });
  const tier = request.config.model_routing ?? 'shadow';
  if (!routesModelClass(tier, resolved.modelClass)) return { kind: 'shadow', resolved };
  const model = concreteModel(request, resolved.modelClass);
  const state = modelStateKey(model, resolved.effort);
  return {
    kind: 'routed',
    resolved,
    model,
    switchCommands: request.paneModelState === state ? [] : switchCommands(request, model, resolved.effort)
  };
}

export interface PaneModelSwitchRequest {
  key: ConfiguredPromptKey;
  actionId: string;
  slot: Slot;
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

// Resolved once, at the durable boundary the dispatch already stands on: after the context decision
// and before the action prompt. The risk classifier reads the target's own run-status record set, so
// a target whose previous pass came back incomplete or whose reviewers disagreed is promoted without
// anybody configuring it.
//
// The switch is its own submission, ahead of the action prompt and never inside it: a runtime that
// changed model mid-turn would split one semantic action across two models and make both the cache
// prefix and the telemetry attribution meaningless. Acceptance is proved by the next dispatch, which
// re-reads this pane's recorded state and re-issues the switch if it did not take.
export async function switchPaneModel(request: PaneModelSwitchRequest): Promise<PaneModelSwitch> {
  const paneModelState = request.operational.paneModels.get(request.paneKey);
  const model = decideModelDispatch({
    key: request.key,
    slot: request.slot,
    runtime: request.pane.runtime,
    config: request.config,
    promotion: classifyModelClassRisk({
      records: request.status.records,
      ...(request.status.merge_verdicts === undefined ? {} : { mergeVerdicts: request.status.merge_verdicts })
    }),
    ...(paneModelState === undefined ? {} : { paneModelState })
  });
  if (model.kind === 'shadow' || model.switchCommands.length === 0) return { kind: 'ready', model };
  emitOperationalNarration(request.operational, request.effects, request.label, {
    channel: 'log',
    kind: 'dispatch',
    target: request.narration.target,
    reason: `switching ${request.actionId} to ${model.resolved.modelClass} (${model.model}, effort ${model.resolved.effort})`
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
  request.operational.paneModels.set(request.paneKey, modelStateKey(model.model, model.resolved.effort));
  return { kind: 'ready', model };
}
