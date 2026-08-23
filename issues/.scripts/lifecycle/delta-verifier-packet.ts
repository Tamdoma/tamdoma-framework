#!/usr/bin/env bun

import type { ContextPacket, ContextPacketDiff, ContextPacketVerification } from './context-packet-model';
import type { ConfiguredPromptKey, SemanticExecutionPolicy } from './execution-policy';
import { resolveExecutionPolicy } from './execution-policy';
import type { QaPacketPlan, QaPacketTarget } from './qa-packet';
import type { PacketSnapshotDiff } from './packet-worktree';
import type { RunStatusMergeVerdicts } from './run-status-model';
import type { TaskRecoveryFinding } from '../task-recovery/recovery-model';

// The brief the single bounded delta verifier receives, on either of the two lanes that may staff
// one. Both hand it the same thing — the open findings, the worktree diff, and the requirements the
// ledger still lists as obligations — and neither is a second full QA pass.
//
// `repair-risk-gated` is the repair pass. A repair is normally verified by the repairer alone:
// `execution-policy.ts` gives `repair_execute` a child budget of one, and this module keeps that
// budget unspent unless a representable risk signal fires. No trigger means no child, which is the
// default for every C-fix.
//
// `implementation-re-qa` is the QA rounds after the first. Round 1 is a full-scope `bounded-qa`;
// each round after a repair defaults to a delta verifier that reads the repair diff and the open
// findings and nothing else, because re-reading unchanged code to check a small repair finds no
// defects the deterministic suites and the acceptance gate do not already backstop. This lane is
// default-on rather than risk-gated, and it escalates back to a full-scope round fail-closed.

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

// The two lanes that may staff a delta verifier, each derived from the semantic key of the packet
// the brief is built from. Nothing else selects a lane: a caller cannot ask for the default-on path
// from a repair packet or for the risk gate from an execute packet.
export type DeltaVerifierLane = 'repair-risk-gated' | 'implementation-re-qa';

function deltaVerifierLane(semanticKey: ConfiguredPromptKey): DeltaVerifierLane {
  return semanticKey === 'implementation_execute' ? 'implementation-re-qa' : 'repair-risk-gated';
}

// The bounded QA reviewer's own `~20 checkpoint / ~35 handback` operational budget, stated as data
// rather than prose so the child's brief carries it without the skill restating a number. It is a
// backstop, not an expected spend: a delta round that needs a fraction of it is the ordinary case,
// and the earlier half-sized 10/18 pair sat near the median instead, so it handed back healthy
// children mid-review. Neither number is a kill — the checkpoint narrows scope and the ceiling
// hands the review to the parent.
export interface DeltaVerifierAuthority {
  childRole: 'bounded-delta-verifier';
  maySpawnChildren: false;
  permittedEdits: readonly string[];
  prohibitions: readonly string[];
  modelCallCheckpoint: 20;
  modelCallHandback: 35;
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
  'No child agents.',
  'No context reread of the plan or the quality standards — but any file an open finding names as its surface is in scope for verifying that finding, even where it lies outside the diff.',
  'No unverified open finding: open findings are mandatory to verify, and a perceived rule conflict is never resolved by leaving one in `unchecked_items` — return the conflict itself as a finding or question.',
  'No remedy-free finding: every returned finding carries `smallestRemedy` as an executable recipe — the exact file and line or anchor, the change as concrete steps or pseudocode, and one acceptance check the repair can run.'
];

export interface DeltaVerifierPacket {
  protocol: typeof DELTA_VERIFIER_PACKET_PROTOCOL;
  lane: DeltaVerifierLane;
  target: QaPacketTarget;
  plan: QaPacketPlan;
  diff: ContextPacketDiff | PacketSnapshotDiff;
  triggers: readonly DeltaVerifierRiskTrigger[];
  findings: readonly TaskRecoveryFinding[];
  verification?: ContextPacketVerification;
  authority: DeltaVerifierAuthority;
}

export type DeltaVerifierRefusal = 'no-risk-trigger' | 'no-worktree-diff' | 'zero-child-budget';

// Why a re-QA round runs at full scope instead of delta-scoped. `round-1` is the ordinary first
// round; the rest are escalations, and every one of them is a fail-closed answer — an unstated
// round, an unobservable diff, and an unstatable finding scope all resolve to full scope rather
// than to a delta the caller cannot bound.
export type DeltaVerifierFullScopeReason =
  | 'round-1'
  | 'round-unstated'
  | 'no-worktree-diff'
  | 'repair-baseline-unstated'
  | 'repair-baseline-head-moved'
  | 'no-repair-diff'
  | 'findings-scope-unclear'
  | 'finding-survived-two-repairs'
  | 'diff-outside-findings-scope';

// The same vocabulary `decideChildSpawn` uses, plus the third answer the re-QA lane needs: either a
// delta child is warranted, or the parent performs the verification itself, or the round is a
// full-scope `bounded-qa` after all. On the repair lane `parent-performs` is the normal outcome; on
// the re-QA lane `spawn` is.
export type DeltaVerifierDecision =
  | { kind: 'spawn'; packet: DeltaVerifierPacket }
  | { kind: 'parent-performs'; reason: DeltaVerifierRefusal }
  | { kind: 'full-scope-qa'; reason: DeltaVerifierFullScopeReason };

export interface DeltaVerifierRecoveryEvidence {
  findings: readonly TaskRecoveryFinding[];
}

export type ReQaRepairDiff =
  | { kind: 'available'; diff: PacketSnapshotDiff }
  | { kind: 'unavailable'; reason: 'repair-baseline-unstated' | 'repair-baseline-head-moved' };

// Which changed paths no open finding accounts for. A finding names its surface as free prose, so
// containment is the only mechanical test available and it answers fail-closed: a path no surface
// mentions is outside the findings' scope, and the round escalates.
export function deltaPathsOutsideFindingsScope(request: {
  changedPaths: readonly string[];
  findings: readonly TaskRecoveryFinding[];
}): readonly string[] {
  return request.changedPaths.filter(
    (changedPath) => !request.findings.some((finding) => findingNamesPath(finding.surface, changedPath))
  );
}

function findingNamesPath(surface: string, changedPath: string): boolean {
  const normalizedSurface = surface.replaceAll('\\', '/');
  const escapedPath = changedPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z0-9._/-])${escapedPath}($|[^A-Za-z0-9._/-])`).test(normalizedSurface);
}

// The re-QA lane's whole decision. Round 1 is full scope by contract; rounds 2+ are delta-scoped
// unless a trigger escalates them. A finding still open at round 3 has been through two repairs on
// this packet, which is the seed's second escalation trigger — stated in rounds because no durable
// state carries per-finding repair history, and it escalates a first-seen round-2 finding along
// with a survivor rather than under-escalating either.
function decideReQaRound(request: {
  round?: number;
  worktreeDiff: ContextPacketDiff | undefined;
  repairDiff: ReQaRepairDiff | undefined;
  findings: readonly TaskRecoveryFinding[];
}): DeltaVerifierFullScopeReason | undefined {
  if (request.round === undefined) return 'round-unstated';
  if (request.round <= 1) return 'round-1';
  if (request.round >= 3) return 'finding-survived-two-repairs';
  if (request.worktreeDiff === undefined) return 'no-worktree-diff';
  if (request.repairDiff === undefined) return 'repair-baseline-unstated';
  if (request.repairDiff.kind === 'unavailable') return request.repairDiff.reason;
  if (request.repairDiff.diff.changedFiles.length === 0) return 'no-repair-diff';
  if (request.findings.length === 0) return 'findings-scope-unclear';
  return deltaPathsOutsideFindingsScope({
    changedPaths: request.repairDiff.diff.changedFiles,
    findings: request.findings
  }).length === 0
    ? undefined
    : 'diff-outside-findings-scope';
}

// Every answer that needs no brief, on either lane, plus the diff a brief would be built against.
// Both lanes refuse a step whose policy funds no verifier and a pass with no observable diff; only
// the repair lane refuses an untriggered pass, and only the re-QA lane sends a round back to full
// scope.
type DeltaVerifierGate =
  | { kind: 'blocked'; decision: DeltaVerifierDecision }
  | { kind: 'proceed'; diff: ContextPacketDiff | PacketSnapshotDiff };

function deltaVerifierGate(request: {
  policy: SemanticExecutionPolicy;
  lane: DeltaVerifierLane;
  diff: ContextPacketDiff | undefined;
  repairDiff: ReQaRepairDiff | undefined;
  findings: readonly TaskRecoveryFinding[];
  triggers: readonly DeltaVerifierRiskTrigger[];
  round?: number;
}): DeltaVerifierGate {
  const blocked = (decision: DeltaVerifierDecision): DeltaVerifierGate => ({ kind: 'blocked', decision });
  if (request.policy.maxChildren === 0 || !request.policy.allowedChildRoles.includes('bounded-delta-verifier'))
    return blocked({ kind: 'parent-performs', reason: 'zero-child-budget' });
  if (request.lane === 'implementation-re-qa') return reQaGate(request);
  if (request.diff === undefined) return blocked({ kind: 'parent-performs', reason: 'no-worktree-diff' });
  return request.triggers.length === 0
    ? blocked({ kind: 'parent-performs', reason: 'no-risk-trigger' })
    : { kind: 'proceed', diff: request.diff };
}

function reQaGate(request: {
  diff: ContextPacketDiff | undefined;
  repairDiff: ReQaRepairDiff | undefined;
  findings: readonly TaskRecoveryFinding[];
  round?: number;
}): DeltaVerifierGate {
  const fullScope = decideReQaRound({
    ...(request.round === undefined ? {} : { round: request.round }),
    worktreeDiff: request.diff,
    repairDiff: request.repairDiff,
    findings: request.findings
  });
  if (fullScope !== undefined) return { kind: 'blocked', decision: { kind: 'full-scope-qa', reason: fullScope } };
  if (request.repairDiff?.kind !== 'available')
    throw new Error('Expected an available repair diff after a delta-scoped re-QA decision');
  return { kind: 'proceed', diff: request.repairDiff.diff };
}

export function buildDeltaVerifierPacket(request: {
  packet: ContextPacket;
  signals: DeltaVerifierRiskSignals;
  recovery?: DeltaVerifierRecoveryEvidence;
  // The QA round about to run. The parent owns the count, so the re-QA lane requires it and treats
  // its absence as a full-scope round.
  reQaRound?: number;
  reQaRepairDiff?: ReQaRepairDiff;
}): DeltaVerifierDecision {
  const policy = resolveExecutionPolicy(request.packet.action.semanticKey);
  const lane = deltaVerifierLane(request.packet.action.semanticKey);
  const findings = request.recovery === undefined ? [] : request.recovery.findings;
  // The re-QA lane is default-on: it staffs a delta child on the round alone, so a risk trigger has
  // nothing to add and the brief carries none.
  const triggers = lane === 'repair-risk-gated' ? deltaVerifierRiskTriggers(request.signals) : [];
  const gate = deltaVerifierGate({
    policy,
    lane,
    diff: request.packet.diff,
    repairDiff: request.reQaRepairDiff,
    findings,
    triggers,
    ...(request.reQaRound === undefined ? {} : { round: request.reQaRound })
  });
  if (gate.kind === 'blocked') return gate.decision;
  const plan = request.packet.artifacts.find((artifact) => artifact.role === 'phase-plan');
  if (plan === undefined)
    throw new Error(
      `Expected an implementation plan artifact in the ${request.packet.action.stepKey} packet before building a ${DELTA_VERIFIER_PACKET_PROTOCOL} brief`
    );
  return {
    kind: 'spawn',
    packet: {
      protocol: DELTA_VERIFIER_PACKET_PROTOCOL,
      lane,
      target: {
        key: request.packet.target.key,
        slug: request.packet.target.slug,
        ...(request.packet.target.worktreeRoot === undefined
          ? {}
          : { worktreeRoot: request.packet.target.worktreeRoot })
      },
      plan: { path: plan.path, hash: plan.hash },
      diff: gate.diff,
      triggers,
      findings,
      ...(request.packet.verification === undefined ? {} : { verification: request.packet.verification }),
      authority: {
        childRole: 'bounded-delta-verifier',
        maySpawnChildren: policy.childMaySpawn,
        permittedEdits: DELTA_VERIFIER_PERMITTED_EDITS,
        prohibitions: DELTA_VERIFIER_PROHIBITIONS,
        modelCallCheckpoint: 20,
        modelCallHandback: 35
      }
    }
  };
}

// Same shape as the QA brief's render: labelled JSON lines, most stable first. A non-spawn answer
// renders as its own single line so the caller never has to distinguish an empty brief from a
// missing one, and so `full-scope-qa` is never mistaken for a refusal to review.
export function renderDeltaVerifierDecision(decision: DeltaVerifierDecision): string {
  if (decision.kind !== 'spawn')
    return `${DELTA_VERIFIER_PACKET_PROTOCOL} ${decision.kind} ${JSON.stringify({ reason: decision.reason })}\n`;
  const { packet } = decision;
  const blocks: string[] = [
    `=== ${DELTA_VERIFIER_PACKET_PROTOCOL} ===`,
    `lane ${JSON.stringify(packet.lane)}`,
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
