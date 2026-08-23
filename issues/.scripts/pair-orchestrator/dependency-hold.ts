#!/usr/bin/env bun

// The dependency-aware half of dispatch ordering. An issue whose contract consumes another open
// issue's unmerged artifacts is held before it reaches a pane, and the hold names the dependency —
// the overnight failure this exists for was five lanes collapsing to two behind an unexplained park,
// with the planning spend already committed.
//
// It costs lane membership, not a dispatch slot: the held pass answers `idle` on the same iteration
// it was asked, so the driver moves to the next lane instead of serializing behind this one. The
// check is a per-iteration predicate over the target's own `state.yaml` and the open-issue
// directory, so the release is automatic — a merged dependency leaves `issues/open/` and the next
// iteration dispatches.
//
// It guards exactly the keys `wip-policy.ts` guards. That policy remains the authority for
// between-lane file conflicts; this one answers a different question — whether the inputs this
// issue's contract was written against exist on main yet.

import * as fs from 'fs';
import * as path from 'path';
import { parseIssueState } from '../lifecycle';
import type { SemanticPromptKey } from './diagnostics-boundaries';
import type { TargetRef } from './lifecycle-boundary-model';
import type { FreshCapture } from './postcondition-policy';
import type { ReducerDecision } from './reducer-model';
import { guardedDispatchKey } from './pair-iteration-footprint';
import { wipGuardedKey } from './wip-policy';

// Its own class on the suppressed-outcome record and the board row, so a dependency hold is never
// read as a park, a WIP queue, or an idle pass.
export const DEPENDENCY_HELD_EXIT_CLASS = 'dependency-held';

export type DependencyDecision =
  { kind: 'proceed' } | { kind: 'held'; declared: readonly string[]; open: readonly string[] };

export interface DependencyHoldEvaluation {
  decision: DependencyDecision;
  semanticKey?: SemanticPromptKey;
}

const PROCEED: DependencyHoldEvaluation = { decision: { kind: 'proceed' } };

export function decideDependencyHold(request: {
  semanticKey: SemanticPromptKey;
  declared: readonly string[];
  openSlugs: ReadonlySet<string>;
}): DependencyDecision {
  if (!wipGuardedKey(request.semanticKey)) return { kind: 'proceed' };
  const open = request.declared.filter((slug) => request.openSlugs.has(slug));
  return open.length === 0 ? { kind: 'proceed' } : { kind: 'held', declared: request.declared, open };
}

// Naming the slug is the whole requirement: the operator's next action is to look at that issue, and
// a hold that does not say which one is the unexplained park this replaces.
export function renderDependencyHoldNarration(decision: Extract<DependencyDecision, { kind: 'held' }>): string {
  return `dependency-held: waiting on ${decision.open.join(', ')} to merge before implementation dispatches`;
}

function issueArtifactRoot(capture: FreshCapture): string {
  return path.dirname(capture.statusRead.runStatusFilePath);
}

// Declared dependencies are an issue-level key. A series leaf keeps no `state.yaml` of its own, so
// it declares nothing and is never held here.
function readDeclaredDependencies(execRoot: string, capture: FreshCapture, target: TargetRef): readonly string[] {
  if (target.target !== 'issue') return [];
  const statePath = path.join(execRoot, issueArtifactRoot(capture), 'state.yaml');
  if (!fs.existsSync(statePath)) return [];
  return parseIssueState(fs.readFileSync(statePath, 'utf8'), statePath).depends_on ?? [];
}

// An issue is open exactly while its folder sits under the active issues root; merging moves it out.
// One `existsSync` per declared slug, which is why this adds nothing measurable to the dispatch path.
function openSlugs(execRoot: string, capture: FreshCapture, declared: readonly string[]): ReadonlySet<string> {
  const openRoot = path.dirname(issueArtifactRoot(capture));
  return new Set(declared.filter((slug) => fs.existsSync(path.join(execRoot, openRoot, slug, 'state.yaml'))));
}

export function evaluateDependencyHold(request: {
  execRoot: string;
  capture: FreshCapture;
  decision: ReducerDecision;
}): DependencyHoldEvaluation {
  const semanticKey = guardedDispatchKey(request.decision);
  if (semanticKey === undefined) return PROCEED;
  const declared = readDeclaredDependencies(request.execRoot, request.capture, request.capture.target);
  if (declared.length === 0) return PROCEED;
  return {
    decision: decideDependencyHold({
      semanticKey,
      declared,
      openSlugs: openSlugs(request.execRoot, request.capture, declared)
    }),
    semanticKey
  };
}
