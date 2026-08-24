#!/usr/bin/env bun

import * as path from 'path';
import type { SemanticPromptKey } from './diagnostics-boundaries';
import type { HostEffects } from './connector-contract';
import type { ImplementationFootprint } from './implementation-footprint';
import { derivePlanFootprint, implementationFootprint, planFootprintCandidates } from './implementation-footprint';
import {
  listImplementationFootprints,
  readImplementationFootprint,
  writeImplementationFootprint
} from './implementation-footprint-store';
import { targetKey } from './lifecycle-boundary-codec';
import type { FreshCapture } from './postcondition-policy';
import type { ArtifactState, ReducerDecision } from './reducer-model';
import type { WipDecision } from './wip-policy';
import { decideWipQueue, wipGuardedKey } from './wip-policy';
import type { PairIterationRuntime } from './pair-iteration-runtime';

// The driver's half of the WIP guard: keep this target's footprint current, then ask the pure policy
// whether the dispatch it is about to make would collide with another issue's active footprint.
//
// It reads the plan and never the worktree. The observed footprint is written by the pass that owns
// the worktree, through `pair-orchestrator.ts footprint refresh`, which reads the same base-relative
// inventory the verification revision and the context packets already define — so no second diff
// reader exists and an observed footprint is never overwritten by a prediction.

const PLAN_RELATIVE_PATH = path.join('implementation', 'plan.md');

function planRepoPath(capture: FreshCapture): string {
  return path.join(path.dirname(capture.statusRead.runStatusFilePath), PLAN_RELATIVE_PATH);
}

// Cheap fields the driver refreshes on every state change so the guard reads a footprint whose
// release condition is current without any consumer having to look the owner's phase up again.
function currentFields(
  capture: FreshCapture,
  decision: ReducerDecision
): Pick<ImplementationFootprint, 'phase' | 'nextStep' | 'parked'> {
  return { phase: capture.phase, nextStep: capture.status.next_step, parked: decision.kind === 'park' };
}

function unchanged(existing: ImplementationFootprint, fields: ReturnType<typeof currentFields>): boolean {
  return existing.phase === fields.phase && existing.nextStep === fields.nextStep && existing.parked === fields.parked;
}

async function resolvePlanSurfaces(
  runtime: PairIterationRuntime,
  capture: FreshCapture
): Promise<ReturnType<typeof derivePlanFootprint>> {
  const absolutePlanPath = path.join(runtime.options.execRoot, planRepoPath(capture));
  const markdown = (await runtime.effects.fileExists(absolutePlanPath))
    ? await runtime.effects.readText(absolutePlanPath)
    : '';
  const candidates = planFootprintCandidates(markdown);
  const present = await resolveExistingPaths(runtime.effects, runtime.options.execRoot, [
    ...candidates.paths,
    ...candidates.separations
  ]);
  return derivePlanFootprint({ candidates, pathExists: (repoPath) => present.has(repoPath) });
}

async function resolveExistingPaths(
  effects: Pick<HostEffects, 'fileExists'>,
  execRoot: string,
  candidates: readonly string[]
): Promise<ReadonlySet<string>> {
  const checked = await Promise.all(
    candidates.map(async (repoPath): Promise<readonly string[]> =>
      (await effects.fileExists(path.join(execRoot, repoPath))) ? [repoPath] : []
    )
  );
  return new Set(checked.flat());
}

// The footprint is predicted once a synthesis has produced `implementation/plan.md` to predict
// from — the split lane's implementation synthesis or the unified lane's combined synthesis; the
// plan fingerprint the prediction reads is lane-agnostic. Before that the issue holds nothing,
// which is what keeps every planning pass parallel.
export function footprintDerivable(artifacts: ArtifactState): boolean {
  return artifacts.implementation.synthesized || artifacts.unified.synthesized;
}

export async function maintainImplementationFootprint(
  runtime: PairIterationRuntime,
  capture: FreshCapture,
  decision: ReducerDecision
): Promise<ImplementationFootprint | undefined> {
  const controlRoot = runtime.options.execRoot;
  const target = targetKey(capture.target);
  const existing = readImplementationFootprint({ controlRoot, targetKey: target });
  if (existing === undefined && !footprintDerivable(capture.artifacts)) return undefined;
  const planFingerprint = capture.artifacts.fingerprints.implementationPlan;
  const fields = currentFields(capture, decision);
  // An observed footprint outranks a prediction: only its cheap lifecycle fields are refreshed here.
  if (existing !== undefined && (existing.origin === 'worktree-diff' || existing.planFingerprint === planFingerprint)) {
    if (unchanged(existing, fields)) return existing;
    return writeImplementationFootprint({
      controlRoot,
      footprint: { ...existing, ...fields, recordedAt: runtime.effects.now() }
    }).footprint;
  }
  const surfaces = await resolvePlanSurfaces(runtime, capture);
  return writeImplementationFootprint({
    controlRoot,
    footprint: implementationFootprint({
      targetKey: target,
      origin: 'plan',
      planFingerprint,
      ...fields,
      paths: surfaces.paths,
      separations: surfaces.separations,
      recordedAt: runtime.effects.now()
    })
  }).footprint;
}

// The semantic key a dispatch decision is about to spend, where the whole decision spends exactly
// one guarded key. A parallel stage dispatches two slots of the same key, which is one pass of one
// issue and never a cross-issue overlap, so the family is what matters rather than the slot.
export function guardedDispatchKey(decision: ReducerDecision): SemanticPromptKey | undefined {
  if (decision.kind !== 'dispatch') return undefined;
  return decision.actions
    .flatMap((action) => (action.kind === 'standard' ? [action.semanticKey] : []))
    .find(wipGuardedKey);
}

export interface WipGuardEvaluation {
  decision: WipDecision;
  semanticKey?: SemanticPromptKey;
}

const PROCEED: WipGuardEvaluation = { decision: { kind: 'proceed' } };

export async function evaluateWipGuard(request: {
  runtime: PairIterationRuntime;
  capture: FreshCapture;
  decision: ReducerDecision;
}): Promise<WipGuardEvaluation> {
  const self = await maintainImplementationFootprint(request.runtime, request.capture, request.decision);
  const semanticKey = guardedDispatchKey(request.decision);
  if (self === undefined || semanticKey === undefined) return PROCEED;
  const others = listImplementationFootprints(request.runtime.options.execRoot);
  return { decision: decideWipQueue({ semanticKey, self, others }), semanticKey };
}
