#!/usr/bin/env bun

import type { ConfiguredPromptKey, SemanticExecutionPolicy } from './execution-policy';
import type {
  IssuePhase,
  IssuePhaseDepth,
  RunStatusBlockRecoveryRouteKind,
  RunStatusBlockRouteTarget,
  RunStatusBlockSourceStep,
  RunStatusSlot,
  RunStatusToken
} from './lifecycle-model';
import type { RunStatusMergeVerdicts } from './run-status-model';
import type { VerificationEvidenceSummary } from '../verification/verification-freshness';
import type { VerificationQualitySelfCheck } from '../verification/verification-model';

export const CONTEXT_PACKET_PROTOCOL = 'issue-context/v1';

// The size at which a target's artifacts have outgrown a cheap bootstrap. Reported, never enforced:
// measured over all 30 step keys on the three live issues, 84 of 90 packets exceed it, and refusing
// them costs the pass 1.38x more than delivering them — the refusal's own remedy is to open the
// named paths live, and a live read is the whole file where the packet carries a slice or a section
// extract (`findings/w5-packet-ceiling-resolution.md`). So this number cannot gate delivery. It
// stays 65,536 because every figure chunks 13-15 and 28 recorded is denominated in it, and because
// the condition it marks — artifacts too wide to bootstrap cheaply — is the one worth watching.
// Its consumers are the measurement command and the self-tests, not a pass: a pass cannot shrink its
// own brief, so rendering it into the packet would report a fact with no available action.
export const CONTEXT_PACKET_ADVISORY_BYTES = 65_536;

// The hard stop, and the only size that is enforced. An over-budget packet is refused, never
// truncated, because a truncated packet silently withholds input the step's read rules declare legal
// and the consumer cannot tell the difference.
//
// Derived rather than fitted: `orchestrator.context_ceiling` declares 150,000 tokens per runtime,
// ~600,000 bytes at this series' 4-bytes-per-token convention, and a consult pass's instruction load
// is 57-66KB. At this stop the start cost is ~55% of the pane, leaving room for the live judgment
// reads and the 20-55KB artifact the pass writes — the point at which delivering the packet stops
// being obviously right. Every packet the three live issues can generate renders below it, the
// largest at 80%, so it guards the outlier instead of being the universal path the 65,536 gate had
// become.
export const CONTEXT_PACKET_MAX_BYTES = 262_144;

// The canonical `a.md` / `b.md` headings from `consult-issue/authoring-reference.md`
// `## Output Standard`. Section extraction keys on these exact strings; a slot file that renames a
// heading loses that section from every packet rather than leaking an unrecognized one.
export const CONTEXT_PACKET_SLOT_SECTIONS = [
  '# Position',
  '# Recommended Direction',
  '# Risks',
  '# Simpler Alternative',
  '# Checklist',
  '## Decision Table',
  '## Outside Frame',
  '## Rebuttal Addendum',
  '## Fidelity Audit',
  '## Addendum Log'
] as const;

export type ContextPacketSlotSection = (typeof CONTEXT_PACKET_SLOT_SECTIONS)[number];

// The step keys a packet can be generated for: the run-status tokens that name a dispatchable pass.
// `task-recovery.ts` already calls a run-status token the "semantic step", so one vocabulary names
// the step across the recovery packet, the child-spawn identity, and this packet.
//
// `block.resolve` is deliberately absent. One token stands for all four `block_recovery_*` semantic
// keys, and only the open block's route (`consult-round` / `plan-amendment` x `planning` /
// `implementation`) distinguishes them — so a block-recovery packet is a route-qualified request,
// not a token-qualified one. That routing lives in `context-packet-routing.ts`, which resolves the
// oldest unresolved opening to its semantic key and assembles the packet with the block report.
export const CONTEXT_PACKET_STEP_KEYS = [
  'unified.position.a',
  'unified.position.b',
  'unified.rebuttal.a',
  'unified.rebuttal.b',
  'unified.escalation.classify',
  'unified.align',
  'unified.synthesize',
  'planning.position.a',
  'planning.position.b',
  'planning.align',
  'planning.rebuttal.round1.a',
  'planning.rebuttal.round1.b',
  'planning.rebuttal.round2.classify',
  'planning.rebuttal.round2.a',
  'planning.rebuttal.round2.b',
  'planning.synthesize',
  'implementation.position.a',
  'implementation.position.b',
  'implementation.rebuttal.round1.classify',
  'implementation.rebuttal.round1.a',
  'implementation.rebuttal.round1.b',
  'implementation.rebuttal.round2.classify',
  'implementation.rebuttal.round2.a',
  'implementation.rebuttal.round2.b',
  'implementation.synthesize',
  'fidelity.audit',
  'fidelity.repair',
  'implementation.execute',
  'check.review',
  'repair.execute',
  'merge.execute',
  'merge.shared-logic-hold'
] as const satisfies readonly RunStatusToken[];

export type ContextPacketStepKey = (typeof CONTEXT_PACKET_STEP_KEYS)[number];

// What a packet's action can be keyed by: a dispatchable step, or the route-qualified block-recovery
// request that `block.resolve` stands for. Every member is a run-status token, so the recovery-packet
// path and the child-spawn identity keep one vocabulary either way.
export type ContextPacketActionKey = ContextPacketStepKey | 'block.resolve';

export type ContextPacketPhaseFolder = 'planning' | 'implementation';

export type ContextPacketOwner = RunStatusSlot | 'both' | 'review-sequence' | 'merger';

export interface ContextPacketTarget {
  kind: 'issue' | 'series-leaf';
  key: string;
  slug: string;
  series?: string;
  phase: IssuePhase;
  // Completed broad-review rounds that bounced to `C-fix`, from `state.yaml`. Absent means zero.
  // At 2 or more, `check-issue/SKILL.md` `## Bounce Cap` governs which findings may still bounce.
  reviewRounds?: number;
  controlRoot: string;
  worktreeRoot?: string;
  // The lifecycle-owned pair record's locator, absent until the pair is bound. The packet never
  // carries its content: slot provenance is validated against a read taken immediately before the
  // pass writes, which no manifest can stand in for.
  pairFilePath?: string;
}

export interface ContextPacketAction {
  stepKey: ContextPacketActionKey;
  semanticKey: ConfiguredPromptKey;
  slot: RunStatusSlot | null;
  owner: ContextPacketOwner;
  phaseFolder: ContextPacketPhaseFolder | null;
  expectedPostconditions: readonly string[];
}

export interface ContextPacketExecutionPolicy extends SemanticExecutionPolicy {
  version: string;
}

export type ContextPacketArtifactRole =
  | 'grounding-index'
  | 'phase-plan'
  | 'inherited-planning-plan'
  | 'own-slot'
  | 'peer-slot'
  // The alignment artifact a scoped round answers, and — from the peer's position — only the claim
  // bodies its contested rows cite. Together they are what makes "answer the contested rows against
  // their backing evidence" performable from the packet instead of from the peer's full prose.
  | 'alignment'
  | 'peer-claims'
  // The `## Decisions` section `decisions-merge` renders from the agreed alignment rows. The judge
  // reads it as settled input rather than re-deriving it: agreed content costs zero model output.
  | 'merged-decisions'
  // The `## Risk Claims` section `risk-claims` renders from the surviving alignment rows. The check
  // review reads it as the debate's own record of what could go wrong, and verifies or refutes it.
  | 'risk-claims';

export interface ContextPacketSection {
  heading: string;
  body: string;
}

export interface ContextPacketArtifact {
  role: ContextPacketArtifactRole;
  path: string;
  hash: string;
  sections: readonly ContextPacketSection[];
}

export interface ContextPacketRunStatus {
  nextStep: RunStatusToken;
  // Which lane the target is on, derived from its own records rather than from configuration, so a
  // pass never has to infer it from an artifact's shape or from what is missing. `split` is the
  // answer for a target that never ran unified and for one whose debate escalated (W8).
  phaseDepth: IssuePhaseDepth;
  activeBlockId?: string;
  openFindingIds: readonly string[];
  mergeVerdicts?: RunStatusMergeVerdicts;
}

export interface ContextPacketGroundingAnchor {
  path: string;
  locator: string;
  hash: string;
}

export interface ContextPacketGrounding {
  indexPath: string | null;
  // The index scopes whose sections are attached as the `grounding-index` artifact. Empty means the
  // generator could not narrow honestly — nothing observable named the issue's surfaces, or the
  // index is not sectioned by the configured scopes — and the consumer reads `indexPath` whole.
  indexScopes: readonly string[];
  requiredDocs: readonly string[];
  requiredLiveAnchors: readonly string[];
  alreadyConfirmedAnchors: readonly ContextPacketGroundingAnchor[];
  // The `grounding-manifest/v1` baseline both positions grounded against, and the anchors that have
  // moved or appeared since. `null` means no baseline exists yet, which claims nothing.
  manifestPath: string | null;
  reopenSinceManifest: readonly string[];
}

export interface ContextPacketDiff {
  baseCommit: string;
  headCommit?: string;
  fingerprint: string;
  // Canonical files itemized; the generated payload mirror collapses to one parity row, because a
  // mirror is not a second change to read and a payload sync doubles the inventory otherwise.
  changedFiles: readonly string[];
}

// Pointers into the verification ledger, never verification content: the satisfied requirement ids,
// the obligations still open, the merge gate, and where the evidence lives. The obligation set is
// computed against the revision the generator observed, not copied from the stored ledger, so a
// packet can only ever be more stale than the file — evidence recorded before an edit never reaches
// a consumer marked satisfied. It is attached exactly when the step's `verificationMode` is not
// `none` and a worktree diff was observable; without that diff there is no revision to judge
// freshness against, so no block is emitted rather than one whose freshness is unverified.
export interface ContextPacketVerification extends VerificationEvidenceSummary {
  ledgerPath: string;
  // The revision the stored evidence was recorded against, and the paths whose content differs
  // between it and the revision this packet observed. Together with the diff block's own fingerprint
  // they are the delta a recheck is scoped to: what changed since the evidence a merge-ready verdict
  // last stood on. Equal fingerprints mean nothing has changed since, and an empty list under
  // differing fingerprints means the change was confined to files the ledger never inventoried.
  recordedFingerprint: string;
  // The plan identity the stored evidence was recorded against. A recheck compares this with the
  // phase-plan artifact's whole-file hash before deciding whether the plan changed materially.
  recordedPlanHash: string;
  changedSinceRecorded: readonly string[];
  // Present only while the recorded advisory evidence set still measures this diff revision; the
  // ledger drops it on any other, so its presence is the whole of "generated once per revision".
  qualitySelfCheck?: VerificationQualitySelfCheck;
}

export interface ContextPacketRecovery {
  packetPath: string;
  status: string;
  nextExactAction?: string;
}

// The block report, carried inline because it is what the recovery pass exists to answer: the opened
// event's own clause, evidence, and validated route. It is the whole of the ledger the pass needs —
// the plan, the slot files, and the repo surfaces the evidence names stay by reference, exactly as
// the bounded-QA brief delivers them.
export interface ContextPacketBlockOpening {
  blockId: string;
  sourceStep: RunStatusBlockSourceStep;
  slot: RunStatusSlot;
  openedAt: string;
  blockingClause: string;
  evidence: string;
}

export interface ContextPacketBlockRecovery extends ContextPacketBlockOpening {
  route: {
    kind: RunStatusBlockRecoveryRouteKind;
    routeTarget: RunStatusBlockRouteTarget;
  };
  // Every other unresolved opening sharing this route, ledger order. One recovery pass answers the
  // whole same-route family instead of surfacing its members one amendment cycle at a time; each
  // sibling closes through its own `resolve-block`, oldest first. Omitted when the family is one.
  sameRouteSiblings?: readonly ContextPacketBlockOpening[];
}

export interface ContextPacket {
  protocol: typeof CONTEXT_PACKET_PROTOCOL;
  action: ContextPacketAction;
  executionPolicy: ContextPacketExecutionPolicy;
  target: ContextPacketTarget;
  grounding: ContextPacketGrounding;
  runStatus: ContextPacketRunStatus;
  artifacts: readonly ContextPacketArtifact[];
  diff?: ContextPacketDiff;
  recovery?: ContextPacketRecovery;
  blockRecovery?: ContextPacketBlockRecovery;
  verification?: ContextPacketVerification;
}

// Staleness is fail-closed and the consumer owns the check. Every artifact, every confirmed
// grounding anchor, and the worktree diff carry a content hash observed at generation time. A
// consumer that finds a live hash different from the one the packet states must regenerate the
// packet before acting on it — it may not reconcile the difference itself, and it may not treat the
// packet's copy as authoritative. The packet is a locator-and-evidence manifest, never a second
// source of truth: asserting a codebase contract still requires opening the live carrying surface.
export const CONTEXT_PACKET_STALENESS_CONTRACT = 'regenerate-first-on-hash-mismatch';

export interface ContextPacketArtifactSize {
  role: ContextPacketArtifactRole;
  path: string;
  bytes: number;
}

// One measurement of a rendered packet against both sizes, so the renderer, the refusal and the
// `doc-budget-lint --pass-load` instrument all read the same numbers instead of each rendering and
// counting again. `overAdvisory` is a report and `refused` is the enforced verdict; a packet is
// routinely the first without being the second.
export interface ContextPacketSizeReport {
  renderedBytes: number;
  advisoryBytes: number;
  maxBytes: number;
  overAdvisory: boolean;
  refused: boolean;
  artifacts: readonly ContextPacketArtifactSize[];
}

// The refusal names every artifact the step's read rules permitted, with the size each contributed.
// That is what makes a refusal actionable without reopening the read-restriction question: the
// consumer opens exactly these paths live and keeps using the packet's other blocks. It is never an
// invitation to read something the list does not name.
export class ContextPacketSizeError extends Error {
  readonly stepKey: ContextPacketActionKey;
  readonly renderedBytes: number;
  readonly maxBytes: number;
  readonly artifacts: readonly ContextPacketArtifactSize[];

  constructor(request: {
    stepKey: ContextPacketActionKey;
    renderedBytes: number;
    maxBytes: number;
    artifacts: readonly ContextPacketArtifactSize[];
  }) {
    super(`Context packet exceeds its ceiling ${JSON.stringify({ ...request, protocol: CONTEXT_PACKET_PROTOCOL })}`);
    this.name = 'ContextPacketSizeError';
    this.stepKey = request.stepKey;
    this.renderedBytes = request.renderedBytes;
    this.maxBytes = request.maxBytes;
    this.artifacts = request.artifacts;
  }
}
