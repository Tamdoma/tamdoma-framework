#!/usr/bin/env bun

import type { ContextPacket, ContextPacketDiff, ContextPacketVerification } from './context-packet-model';
import { resolveExecutionPolicy } from './execution-policy';
import type { QaPacketPlan, QaPacketTarget } from './qa-packet';
import type { RunStatusMergeVerdicts } from './run-status-model';
import type { TaskRecoveryFinding } from '../task-recovery/recovery-model';

// The brief the single bounded delta verifier receives on a repair pass. A repair is normally
// verified by the repairer alone — `execution-policy.ts` gives `repair_execute` a child budget of
// one, and this module is the gate that keeps that budget unspent unless a representable risk signal
// fires. No trigger means no child, which is the default for every C-fix.
//
// It is scoped to the delta, not to the issue: the open findings the repair answered, the worktree
// diff, and the verification entries the ledger marks for reproduction. It is never a second QA
// pass, and it is budgeted at roughly half of one.

export const DELTA_VERIFIER_PACKET_PROTOCOL = 'bounded-delta-verifier-brief/v1' as const;

// The plan names the risk surface as "security or state-machine surface touched, architecture
// boundary changed, or reviewer disagreement recorded". Only the third is directly representable;
// the first two are encoded as the nearest facts this repository actually carries — the surfaces the
// repository's own grounding declares as contract-carrying, and the declared index scopes the change
// spans. Nothing here inspects code semantics, because nothing mechanical can.
//
// W15's capability clusters were the better input the chunk-18 finding predicted, and measurement
// says they are not. `declared-scope-crossed` already fires on all three live issues from their
// recorded anchors alone — 2 of the 4 configured scopes each, before a single changed file is
// considered — because every plan anchors a `docs/` file beside its `issues/.scripts/` ones. The
// same three issues span 2, 7 and 2 capability clusters, so a cluster count at the same `more than
// one` threshold fires just as universally. The unit is not what saturates the signal; the threshold
// is, and choosing one needs the cost evidence chunk 28 owns
// (`findings/w15-cluster-granularity-vs-saturated-risk-triggers.md`).
export const DELTA_VERIFIER_RISK_TRIGGERS = [
  'contract-surface-touched',
  'declared-scope-crossed',
  'reviewer-disagreement'
] as const;

export type DeltaVerifierRiskTrigger = (typeof DELTA_VERIFIER_RISK_TRIGGERS)[number];

export interface DeltaVerifierRiskSignals {
  changedPaths: readonly string[];
  // The configured live anchor surfaces plus the anchors the plan recorded: the repository's own
  // statement of which surfaces carry a contract.
  contractSurfaces: readonly string[];
  // The configured index scopes the pass's observed paths fall under. More than one means the repair
  // spans declared architectural boundaries rather than staying inside one.
  spannedScopes: readonly string[];
  mergeVerdicts?: RunStatusMergeVerdicts;
}

// Pure. Every trigger is a fact stated by config, by the plan, or by a recorded verdict — never a
// judgement about how dangerous the change looks.
export function deltaVerifierRiskTriggers(signals: DeltaVerifierRiskSignals): readonly DeltaVerifierRiskTrigger[] {
  const declared = new Set(signals.contractSurfaces);
  const verdicts = signals.mergeVerdicts;
  const fired: readonly (readonly [DeltaVerifierRiskTrigger, boolean])[] = [
    ['contract-surface-touched', signals.changedPaths.some((changedPath) => declared.has(changedPath))],
    ['declared-scope-crossed', signals.spannedScopes.length > 1],
    ['reviewer-disagreement', verdicts?.a !== undefined && verdicts.b !== undefined && verdicts.a !== verdicts.b]
  ];
  return fired.filter(([, triggered]) => triggered).map(([trigger]) => trigger);
}

// Half of the bounded QA reviewer's `~20 checkpoint / ~35 handback` operational budget, stated as
// data rather than prose so the child's brief carries it without the skill restating a number.
export interface DeltaVerifierAuthority {
  childRole: 'bounded-delta-verifier';
  maySpawnChildren: false;
  permittedEdits: readonly string[];
  prohibitions: readonly string[];
  modelCallCheckpoint: 10;
  modelCallHandback: 18;
}

// The verifier writes nothing at all. The repair pass owns every checklist in the active
// `## Review Addendum`, and a second writer on it is the two-writer reconciliation `check-issue`
// already has to do — so this child returns findings and edits no file.
const DELTA_VERIFIER_PERMITTED_EDITS: readonly string[] = [];

const DELTA_VERIFIER_PROHIBITIONS: readonly string[] = [
  'No file edit of any kind, including checklist bookkeeping; findings return to the parent.',
  'No lifecycle command of any kind, including `status-record`, `status-write`, `status-verdict`, and `transition`.',
  'No `task-recovery.ts` or `verification.ts` invocation; reproductions are reported to the parent, which records them.',
  'No commit, no branch operation, and no worktree finalize.',
  'No repair work; verifying the repair is the whole task.',
  'No child agents.'
];

export interface DeltaVerifierPacket {
  protocol: typeof DELTA_VERIFIER_PACKET_PROTOCOL;
  target: QaPacketTarget;
  plan: QaPacketPlan;
  diff: ContextPacketDiff;
  triggers: readonly DeltaVerifierRiskTrigger[];
  findings: readonly TaskRecoveryFinding[];
  verification?: ContextPacketVerification;
  authority: DeltaVerifierAuthority;
}

export type DeltaVerifierRefusal = 'no-risk-trigger' | 'no-worktree-diff' | 'zero-child-budget';

// The same vocabulary `decideChildSpawn` uses: either a child is warranted or the parent performs
// the verification itself. A refusal is the normal outcome.
export type DeltaVerifierDecision =
  { kind: 'spawn'; packet: DeltaVerifierPacket } | { kind: 'parent-performs'; reason: DeltaVerifierRefusal };

export interface DeltaVerifierRecoveryEvidence {
  findings: readonly TaskRecoveryFinding[];
}

export function buildDeltaVerifierPacket(request: {
  packet: ContextPacket;
  signals: DeltaVerifierRiskSignals;
  recovery?: DeltaVerifierRecoveryEvidence;
}): DeltaVerifierDecision {
  const policy = resolveExecutionPolicy(request.packet.action.semanticKey);
  if (policy.maxChildren === 0 || !policy.allowedChildRoles.includes('bounded-delta-verifier'))
    return { kind: 'parent-performs', reason: 'zero-child-budget' };
  if (request.packet.diff === undefined) return { kind: 'parent-performs', reason: 'no-worktree-diff' };
  const triggers = deltaVerifierRiskTriggers(request.signals);
  if (triggers.length === 0) return { kind: 'parent-performs', reason: 'no-risk-trigger' };
  const plan = request.packet.artifacts.find((artifact) => artifact.role === 'phase-plan');
  if (plan === undefined)
    throw new Error(
      `Expected an implementation plan artifact in the ${request.packet.action.stepKey} packet before building a ${DELTA_VERIFIER_PACKET_PROTOCOL} brief`
    );
  return {
    kind: 'spawn',
    packet: {
      protocol: DELTA_VERIFIER_PACKET_PROTOCOL,
      target: {
        key: request.packet.target.key,
        slug: request.packet.target.slug,
        ...(request.packet.target.worktreeRoot === undefined
          ? {}
          : { worktreeRoot: request.packet.target.worktreeRoot })
      },
      plan: { path: plan.path, hash: plan.hash },
      diff: request.packet.diff,
      triggers,
      findings: request.recovery === undefined ? [] : request.recovery.findings,
      ...(request.packet.verification === undefined ? {} : { verification: request.packet.verification }),
      authority: {
        childRole: 'bounded-delta-verifier',
        maySpawnChildren: policy.childMaySpawn,
        permittedEdits: DELTA_VERIFIER_PERMITTED_EDITS,
        prohibitions: DELTA_VERIFIER_PROHIBITIONS,
        modelCallCheckpoint: 10,
        modelCallHandback: 18
      }
    }
  };
}

// Same shape as the QA brief's render: labelled JSON lines, most stable first. A refusal renders as
// its own single line so the caller never has to distinguish an empty brief from a missing one.
export function renderDeltaVerifierDecision(decision: DeltaVerifierDecision): string {
  if (decision.kind === 'parent-performs')
    return `${DELTA_VERIFIER_PACKET_PROTOCOL} parent-performs ${JSON.stringify({ reason: decision.reason })}\n`;
  const { packet } = decision;
  const blocks: string[] = [
    `=== ${DELTA_VERIFIER_PACKET_PROTOCOL} ===`,
    `authority ${JSON.stringify(packet.authority)}`,
    `target ${JSON.stringify(packet.target)}`,
    `plan ${JSON.stringify(packet.plan)}`,
    `triggers ${JSON.stringify(packet.triggers)}`,
    `findings ${JSON.stringify(packet.findings)}`,
    `diff ${JSON.stringify(packet.diff)}`
  ];
  if (packet.verification !== undefined) blocks.push(`verification ${JSON.stringify(packet.verification)}`);
  blocks.push(`=== end ${DELTA_VERIFIER_PACKET_PROTOCOL} ===`);
  return `${blocks.join('\n')}\n`;
}
