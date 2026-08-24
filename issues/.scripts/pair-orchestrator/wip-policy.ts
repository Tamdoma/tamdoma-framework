#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import type { SemanticPromptKey } from './diagnostics-boundaries';
import type { DriverRunStatusToken } from './driver-model';
import { PRE_SCOPE_AUTHORIZATION_SCOPE } from './authorization-scope';
import type { ImplementationFootprint } from './implementation-footprint';
import { REGISTRY_DOC_PATHS, capabilityCluster } from './implementation-footprint';

// Parallel planning is the point of a board; parallel implementation on one module cluster is the
// waste. This decides, before a dispatch, whether the three action families that actually edit and
// review code may run while another issue holds the same surfaces. Everything else — every position,
// rebuttal, classification, synthesis, and audit — is untouched, so planning stays parallel by
// construction rather than by a rule that could be got wrong.
//
// Pure: it reads two footprint records and answers. The existing shared-logic hold stays exactly
// where it is, as the merge-time fallback for an overlap this guard did not predict.

export const WIP_GUARDED_KEYS: readonly SemanticPromptKey[] = [
  'implementation_execute',
  'repair_execute',
  'check_review'
];

const WIP_ACTION_FAMILIES: Readonly<Partial<Record<SemanticPromptKey, string>>> = {
  implementation_execute: 'implementation',
  repair_execute: 'repair',
  check_review: 'review'
};

// The guarded semantic key a footprint's own recorded next step would spend, so the policy can ask
// whether an owner it is about to wait behind is itself waiting. Any other step means the owner can
// progress without this guard's permission.
const WIP_GUARDED_STEPS: Readonly<Partial<Record<DriverRunStatusToken, SemanticPromptKey>>> = {
  'implementation.execute': 'implementation_execute',
  'repair.execute': 'repair_execute',
  'check.review': 'check_review'
};

export function wipGuardedKey(semanticKey: SemanticPromptKey): boolean {
  return WIP_GUARDED_KEYS.includes(semanticKey);
}

// A footprint owns its clusters from the moment its issue may dispatch execution until its
// implementation is finalized with stable review evidence — which is exactly `D-merge`, the phase
// both slots' merge-ready verdicts produce. Everything before `I-ready` is planning and holds
// nothing.
export const WIP_OWNING_PHASES: readonly IssuePhase[] = ['I-ready', 'C-ready', 'C-fix'];

// A parked issue is not working, so it holds nothing while it waits for the operator.
export const WIP_RELEASING_STEPS: readonly DriverRunStatusToken[] = ['park.hold', 'park.release', 'merge.park'];

// The recorded steps above are the parks the run status names. A block-driven park names none of
// them — it sits at `block.resolve` while its reducer answers `park` — so the footprint carries the
// reducer's own verdict too. Without it a park with overlapping surfaces stalls every waiter for the
// length of the park, which is by definition unbounded: an operator, not a step, releases it.
export function footprintOwnsClusters(footprint: ImplementationFootprint): boolean {
  if (footprintOverrideActive(footprint)) return false;
  if (footprint.parked) return false;
  if (WIP_RELEASING_STEPS.includes(footprint.nextStep)) return false;
  return WIP_OWNING_PHASES.includes(footprint.phase);
}

// A `phase`-scoped override lasts as long as the phase it was granted against; once the footprint
// moves on, the override has expired and the issue holds its clusters again. An override with no
// recorded scope predates the vocabulary and is standing, which is what it already meant.
export function footprintOverrideActive(footprint: ImplementationFootprint): boolean {
  if (footprint.released === undefined) return false;
  const scope = footprint.releaseScope ?? PRE_SCOPE_AUTHORIZATION_SCOPE;
  return scope !== 'phase' || footprint.releasePhase === footprint.phase;
}

export interface WipQueueReason {
  owner: string;
  // Named for the narration and for the board: the exact surfaces where the two footprints meet, and
  // the capability clusters those surfaces derive. Both are always non-empty — a queue edge exists
  // only where concrete files contest.
  clusters: readonly string[];
  paths: readonly string[];
}

type WipWait = { kind: 'ordinary' } | { kind: 'cycle'; members: readonly string[] };

export type WipDecision = { kind: 'proceed' } | ({ kind: 'queue'; wait: WipWait } & WipQueueReason);

// The shared surfaces that are worth serializing the board over: every file both footprints name,
// minus the append-only registries, which two issues can both append to and resolve at merge.
function contested(self: readonly string[], owner: readonly string[]): readonly string[] {
  const held = new Set(owner);
  const exempt = new Set(REGISTRY_DOC_PATHS);
  return self.filter((entry) => held.has(entry) && !exempt.has(entry));
}

function firstByTargetKey<T extends { owner: ImplementationFootprint }>(candidates: readonly T[]): T | undefined {
  return [...candidates].sort((left, right) => left.owner.targetKey.localeCompare(right.owner.targetKey))[0];
}

interface WipQueueCandidate extends WipQueueReason {
  ownerFootprint: ImplementationFootprint;
}

// The single owner a guarded pass would wait behind — the lowest target key among those whose
// footprint contests a concrete file with this one — so the queue is deterministic and the narration
// names one issue rather than a set.
//
// Concrete shared files are the only queue signal, whatever the footprints' origins. A plan-origin
// footprint names the module it will touch without proving which files, and queueing on that
// prediction serialized issues that never met: two plan-origin issues now run in parallel until a
// diff refresh proves a shared file, and the SHARED-LOGIC merge hold remains the backstop for the
// overlap that appears later.
function queueCandidate(
  self: ImplementationFootprint,
  others: readonly ImplementationFootprint[]
): WipQueueCandidate | undefined {
  const owners = others.filter((other) => other.targetKey !== self.targetKey && footprintOwnsClusters(other));
  const onPaths = firstByTargetKey(
    owners
      .map((owner) => ({ owner, paths: contested(self.paths, owner.paths) }))
      .filter((candidate) => candidate.paths.length > 0)
  );
  return onPaths === undefined
    ? undefined
    : {
        ownerFootprint: onPaths.owner,
        owner: onPaths.owner.targetKey,
        clusters: [...new Set(onPaths.paths.map(capabilityCluster))].sort(),
        paths: onPaths.paths
      };
}

// A queue is only worth joining when its owner can eventually release. An owner whose own recorded
// next step is guarded and queues back into this issue — directly or through further owners — never
// will: every member of that cycle owns clusters through `D-merge`, and the steps that reach
// `D-merge` are exactly the ones being queued. The cycle is broken deterministically: the lowest
// target key in it proceeds and every other member keeps waiting behind its owner. The shared-logic
// merge hold stays as the merge-time backstop for the overlap the proceeding member then creates.
function deadlocked(
  self: ImplementationFootprint,
  blocked: WipQueueCandidate,
  others: readonly ImplementationFootprint[]
): readonly string[] | undefined {
  const byTarget = new Map(others.map((footprint) => [footprint.targetKey, footprint]));
  byTarget.set(self.targetKey, self);
  const board = [...byTarget.values()];
  const chain = [self.targetKey];
  let current = blocked.ownerFootprint;
  while (!chain.includes(current.targetKey)) {
    chain.push(current.targetKey);
    if (WIP_GUARDED_STEPS[current.nextStep] === undefined) return undefined;
    const next = queueCandidate(current, board);
    if (next === undefined) return undefined;
    current = next.ownerFootprint;
  }
  return current.targetKey === self.targetKey ? chain : undefined;
}

export function decideWipQueue(request: {
  semanticKey: SemanticPromptKey;
  self: ImplementationFootprint;
  others: readonly ImplementationFootprint[];
}): WipDecision {
  if (!wipGuardedKey(request.semanticKey)) return { kind: 'proceed' };
  const blocked = queueCandidate(request.self, request.others);
  if (blocked === undefined) return { kind: 'proceed' };
  const cycle = deadlocked(request.self, blocked, request.others);
  if (cycle !== undefined && [...cycle].sort((left, right) => left.localeCompare(right))[0] === request.self.targetKey)
    return { kind: 'proceed' };
  return {
    kind: 'queue',
    owner: blocked.owner,
    clusters: blocked.clusters,
    paths: blocked.paths,
    wait: cycle === undefined ? { kind: 'ordinary' } : { kind: 'cycle', members: cycle }
  };
}

// `footprint release` clears the NAMED target's own claim, so fired at a queued lane it reports
// `released` and moves nothing — indistinguishable, in its own output, from a release that freed the
// board. This answers what the outcome cannot: which lanes were waiting behind this target, and,
// because a lane freed onto another owner is not free, what each of them waits behind now. An empty
// result is the operator's signal that the release named the wrong target.
export type WipReleaseEffect = { targetKey: string } & (
  { outcome: 'unblocked' } | { outcome: 'requeued'; owner: string }
);

// Asked through the live policy rather than a second rule: a footprint's own recorded next step
// names the guarded key it would spend, which is the same derivation the cycle check already makes.
function wipDecisionFor(
  self: ImplementationFootprint,
  board: readonly ImplementationFootprint[]
): WipDecision | undefined {
  const semanticKey = WIP_GUARDED_STEPS[self.nextStep];
  return semanticKey === undefined ? undefined : decideWipQueue({ semanticKey, self, others: board });
}

function queuedBehind(decision: WipDecision | undefined, owner: string): boolean {
  return decision?.kind === 'queue' && decision.owner === owner;
}

export function wipReleaseEffects(request: {
  previous: ImplementationFootprint;
  board: readonly ImplementationFootprint[];
}): readonly WipReleaseEffect[] {
  const before = request.board.map((entry) =>
    entry.targetKey === request.previous.targetKey ? request.previous : entry
  );
  return request.board.flatMap((self): readonly WipReleaseEffect[] => {
    if (self.targetKey === request.previous.targetKey) return [];
    if (!queuedBehind(wipDecisionFor(self, before), request.previous.targetKey)) return [];
    const now = wipDecisionFor(self, request.board);
    return [
      now?.kind === 'queue'
        ? { targetKey: self.targetKey, outcome: 'requeued', owner: now.owner }
        : { targetKey: self.targetKey, outcome: 'unblocked' }
    ];
  });
}

// How many contested files a queue record names before it elides. A wide footprint would otherwise
// push the record past the length anyone reads; the trailing count keeps the elision honest.
const NARRATED_CONTESTED_PATH_LIMIT = 5;

// Footprint paths are sorted at construction and `contested` filters without reordering, so an
// unchanged queue edge renders the same sentence on every pass. That stability is what the record
// depends on: suppression repeats are counted by their reason, and a rendering that reordered would
// restart the count each pass and report one long hold as a run of first observations.
function renderContestedPaths(paths: readonly string[]): string {
  const shown = paths.slice(0, NARRATED_CONTESTED_PATH_LIMIT);
  const elided = paths.length - shown.length;
  return elided === 0 ? shown.join(', ') : `${shown.join(', ')} +${elided} more`;
}

// Existing narration vocabulary, with the action family named so a queued review does not report
// itself as a queued implementation. No new operator-facing concept and nothing to release by hand:
// the owner's own progress is what clears it.
//
// The contested files are named, not just the clusters they derive. A cluster is a directory-level
// name like `issue-master`, which cannot be searched for: a journal archive holding thousands of
// queue records answered "which lanes contest session-registry-model.ts" with nothing, because the
// only searchable term was never written down. `paths` is already carried for exactly this.
export function renderWipQueueNarration(
  semanticKey: SemanticPromptKey,
  reason: Extract<WipDecision, { kind: 'queue' }>
): string {
  const family = WIP_ACTION_FAMILIES[semanticKey] ?? 'implementation';
  const contestedPaths = renderContestedPaths(reason.paths);
  if (reason.wait.kind === 'cycle')
    return `${family} cycle-pending: shared ${reason.clusters.join(', ')} footprint is active in ${reason.owner} on ${contestedPaths}; cycle members: ${reason.wait.members.join(', ')}`;
  return `${family} queued: shared ${reason.clusters.join(', ')} footprint is active in ${reason.owner} on ${contestedPaths}`;
}
