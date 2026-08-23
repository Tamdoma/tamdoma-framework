#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type {
  ContextPacket,
  ContextPacketActionKey,
  ContextPacketArtifact,
  ContextPacketBlockRecovery,
  ContextPacketGrounding,
  ContextPacketGroundingAnchor,
  ContextPacketOwner,
  ContextPacketPhaseFolder,
  ContextPacketRunStatus,
  ContextPacketStepKey,
  ContextPacketTarget
} from './context-packet-model';
import { CONTEXT_PACKET_PROTOCOL } from './context-packet-model';
import type { IssuePhase, RunStatusSlot } from './lifecycle-model';
import { artifactTargetKey } from './artifact-registry-model';
import {
  alignmentCensusArtifacts,
  contestedRowArtifacts,
  groundingAnchors,
  groundingIndexArtifact,
  mergedDecisionArtifacts,
  phasePlanMarkdown,
  riskClaimArtifacts,
  readArtifact,
  readPlanArtifact
} from './context-packet-artifacts';
import type { CheckReviewShape, ResolvedContextPacketReadRule } from './context-packet-policy';
import { checkReviewMode, checkReviewSeat, peerSlot, resolveReadRule } from './context-packet-policy';
import { CONTEXT_PACKET_STEPS, resolveContextPacketReadRule, resolveContextPacketStep } from './context-packet-steps';
import type { ConfiguredPromptKey } from './execution-policy';
import { EXECUTION_POLICY_VERSION, resolveExecutionPolicy } from './execution-policy';
import { parseVerificationLedger } from '../verification/verification-codec';
import {
  changedPathsSince,
  reviseVerificationLedger,
  verificationEvidenceSummary
} from '../verification/verification-freshness';
import { verificationLedgerRepoPath } from '../verification/verification-model';
import { readConfig } from './config-state-codec';
import { groundingManifestPath, groundingManifestReopens, readGroundingManifest } from './grounding-manifest';
import { listManagedWorktrees } from './lifecycle-repository';
import { collapsePayloadMirrors } from './payload-mirror-inventory';
import type { DeltaVerifierDecision, ReQaRepairDiff } from './delta-verifier-packet';
import { buildDeltaVerifierPacket } from './delta-verifier-packet';
import type { PacketSnapshot } from './packet-worktree';
import { diffPacketWorktreeFromSnapshot } from './packet-worktree';
import type { QaPacket } from './qa-packet';
import { buildQaPacket } from './qa-packet';
import type { RunStatusLocator, RunStatusTarget } from './repository-discovery';
import { artifactRootRepoPath } from './repository-discovery';
import { normalizeRepoPath } from './run-status-protocol';
import { runStatusBlockedLedger } from './run-status-boundaries';
import { readRunStatusTarget, resolveRunStatusTarget } from './run-status-store';
import { recordedIssuePhaseDepth } from './run-status-transitions';
import { parseTaskRecoveryPacket } from '../task-recovery/recovery-codec';
import {
  ABSENT_CONTENT_DIGEST,
  diffFingerprint,
  nodeRecoveryEvidenceEffects,
  observeBaseChangedFiles,
  pathContentDigest
} from '../task-recovery/recovery-fingerprint';
import type { ChangedFileDigest } from '../task-recovery/recovery-fingerprint';
import type { TaskRecoveryPacket } from '../task-recovery/recovery-model';
import {
  TASK_RECOVERY_DIRECTORY,
  taskRecoveryPacketFileName,
  taskRecoveryTargetSegment
} from '../task-recovery/recovery-model';

// The task-recovery domain is reached through its leaf modules rather than through the
// `task-recovery.ts` facade: that facade imports `lifecycle.ts`, and the lifecycle CLI is what
// generates this packet, so the facade route would close a runtime cycle. The three modules used
// here import only `lifecycle/boundary-error` and `lifecycle/lifecycle-model`.

export interface ContextPacketRequest {
  execRoot: string;
  locator: RunStatusLocator;
  stepKey: ContextPacketStepKey;
  // The reviewing slot, for the one step whose spec names no slot of its own. `check.review` is
  // dispatched twice against one token, and the two seats read different lens contracts, so the
  // caller states which seat it is generating for. Omitted, the packet keeps the seat-independent
  // shape every pre-chunk-10 consumer already received.
  slot?: RunStatusSlot;
}

// Inspector 2 is the implementation lane's slot, and the lifecycle's own statement of that slot is
// the step that owns the lane. Read off the table rather than written down a second time.
const IMPLEMENTATION_LANE_SLOT: RunStatusSlot = implementationLaneSlot();

function implementationLaneSlot(): RunStatusSlot {
  const slot = CONTEXT_PACKET_STEPS['implementation.execute'].slot;
  if (slot === null) throw new Error('Expected implementation.execute to name the implementation lane slot');
  return slot;
}

// The QA reviewer is spawned by exactly one semantic key (`execution-policy.ts`:
// `implementation_execute` is the only policy allowing a `bounded-qa` child), so the brief is built
// from that step's packet rather than from a step the caller names.
const QA_STEP_KEY: ContextPacketStepKey = 'implementation.execute';

export function buildQaPacketForTarget(request: { execRoot: string; locator: RunStatusLocator }): QaPacket {
  const packet = buildContextPacket({ ...request, stepKey: QA_STEP_KEY });
  const recovery =
    packet.recovery === undefined
      ? undefined
      : parseTaskRecoveryPacket(
          fs.readFileSync(path.join(packet.target.controlRoot, packet.recovery.packetPath), 'utf8'),
          packet.recovery.packetPath
        );
  return buildQaPacket({ packet, ...(recovery === undefined ? {} : { recovery }) });
}

// Two steps allow a `bounded-delta-verifier`, and the caller picks between them by stating a QA
// round or not: a round belongs to the implementation pass's re-QA lane, and its absence is the
// repair pass's risk-gated one. The brief is built from that step's packet for the same reason the
// QA brief is built from `implementation.execute`.
const DELTA_VERIFIER_REPAIR_STEP_KEY: ContextPacketStepKey = 'repair.execute';

const DELTA_VERIFIER_RE_QA_STEP_KEY: ContextPacketStepKey = 'implementation.execute';

// Every risk signal is read off the packet the pass already receives: the changed files, the
// contract surfaces its grounding declares, the declared index scopes those paths span, and the
// recorded merge verdicts. Nothing is observed a second time, so the decision cannot disagree with
// the brief it would be attached to.
export function buildDeltaVerifierPacketForTarget(request: {
  execRoot: string;
  locator: RunStatusLocator;
  reQaRound?: number;
  reQaBaseline?: PacketSnapshot;
}): DeltaVerifierDecision {
  const stepKey = request.reQaRound === undefined ? DELTA_VERIFIER_REPAIR_STEP_KEY : DELTA_VERIFIER_RE_QA_STEP_KEY;
  const packet = buildContextPacket({ execRoot: request.execRoot, locator: request.locator, stepKey });
  const recovery =
    packet.recovery === undefined
      ? undefined
      : parseTaskRecoveryPacket(
          fs.readFileSync(path.join(packet.target.controlRoot, packet.recovery.packetPath), 'utf8'),
          packet.recovery.packetPath
        );
  const reQaRepairDiff: ReQaRepairDiff | undefined =
    request.reQaRound === undefined ? undefined : repairDiffFromBaseline(packet, request.reQaBaseline);
  return buildDeltaVerifierPacket({
    packet,
    signals: {
      changedPaths: packet.diff?.changedFiles ?? [],
      contractSurfaces: [
        ...packet.grounding.requiredLiveAnchors,
        ...packet.grounding.alreadyConfirmedAnchors.map((anchor) => anchor.path)
      ],
      spannedScopes: packet.grounding.indexScopes,
      ...(packet.runStatus.mergeVerdicts === undefined ? {} : { mergeVerdicts: packet.runStatus.mergeVerdicts })
    },
    ...(recovery === undefined ? {} : { recovery }),
    ...(request.reQaRound === undefined ? {} : { reQaRound: request.reQaRound }),
    ...(reQaRepairDiff === undefined ? {} : { reQaRepairDiff })
  });
}

function repairDiffFromBaseline(packet: ContextPacket, baseline: PacketSnapshot | undefined): ReQaRepairDiff {
  if (baseline === undefined) return { kind: 'unavailable', reason: 'repair-baseline-unstated' };
  if (packet.target.worktreeRoot === undefined) return { kind: 'unavailable', reason: 'repair-baseline-head-moved' };
  const observed = diffPacketWorktreeFromSnapshot(
    path.join(packet.target.controlRoot, packet.target.worktreeRoot),
    baseline
  );
  return observed.kind === 'head-moved'
    ? { kind: 'unavailable', reason: 'repair-baseline-head-moved' }
    : { kind: 'available', diff: observed.diff };
}

function phaseArtifacts(
  controlRoot: string,
  artifactRoot: string,
  rule: ResolvedContextPacketReadRule,
  slot: 'a' | 'b' | null
): readonly ContextPacketArtifact[] {
  if (rule.phasePlan === null) return [];
  const candidates: readonly (ContextPacketArtifact | null)[] = [
    readPlanArtifact(controlRoot, `${artifactRoot}/${rule.phasePlan}/plan.md`, 'phase-plan', rule.phasePlanSections),
    rule.inheritedPlanningPlan
      ? readArtifact(controlRoot, `${artifactRoot}/planning/plan.md`, 'inherited-planning-plan', 'whole-file')
      : null,
    slot === null || rule.ownSlotSections.length === 0
      ? null
      : readArtifact(controlRoot, `${artifactRoot}/${rule.phasePlan}/${slot}.md`, 'own-slot', rule.ownSlotSections),
    slot === null || rule.peerSlotSections.length === 0
      ? null
      : readArtifact(
          controlRoot,
          `${artifactRoot}/${rule.phasePlan}/${peerSlot(slot)}.md`,
          'peer-slot',
          rule.peerSlotSections
        )
  ];
  return [
    ...candidates.filter((artifact): artifact is ContextPacketArtifact => artifact !== null),
    ...derivedArtifacts(controlRoot, artifactRoot, rule, slot)
  ];
}

// The four blocks a packet derives rather than reads: the scoped alignment rows a round owes, the
// judge's script-merged decisions, the check phase's surviving risk claims, and the fork census a
// binary classification answers over. Each is fail-closed on its own terms and each is off by
// default.
function derivedArtifacts(
  controlRoot: string,
  artifactRoot: string,
  rule: ResolvedContextPacketReadRule,
  slot: 'a' | 'b' | null
): readonly ContextPacketArtifact[] {
  const phaseFolder = rule.phasePlan;
  return [
    ...(rule.contestedRows && slot !== null && phaseFolder !== null
      ? contestedRowArtifacts(controlRoot, artifactRoot, phaseFolder, slot)
      : []),
    ...(rule.mergedDecisions ? mergedDecisionArtifacts(controlRoot, artifactRoot) : []),
    ...(rule.riskClaims ? riskClaimArtifacts(controlRoot, artifactRoot) : []),
    ...(rule.alignmentCensus ? alignmentCensusArtifacts(controlRoot, artifactRoot) : [])
  ];
}

function groundingOf(request: {
  controlRoot: string;
  targetKey: string;
  phaseFolder: ContextPacketPhaseFolder | null;
  anchors: readonly ContextPacketGroundingAnchor[];
  indexScopes: readonly string[];
}): ContextPacketGrounding {
  const grounding = readConfig(request.controlRoot).grounding;
  const manifest =
    request.phaseFolder === null
      ? undefined
      : readGroundingManifest({
          controlRoot: request.controlRoot,
          targetKey: request.targetKey,
          phaseFolder: request.phaseFolder
        });
  return {
    indexPath: grounding === 'none' ? null : (grounding.index ?? null),
    indexScopes: request.indexScopes,
    requiredDocs: grounding === 'none' ? [] : (grounding.docs ?? []),
    requiredLiveAnchors: grounding === 'none' ? [] : (grounding.surfaces ?? []),
    alreadyConfirmedAnchors: request.anchors,
    manifestPath:
      manifest === undefined || request.phaseFolder === null
        ? null
        : normalizeRepoPath(
            path.relative(
              request.controlRoot,
              groundingManifestPath({
                controlRoot: request.controlRoot,
                targetKey: request.targetKey,
                phaseFolder: request.phaseFolder
              })
            )
          ),
    reopenSinceManifest: groundingManifestReopens(manifest, request.anchors)
  };
}

function runStatusOf(target: RunStatusTarget, recovery: TaskRecoveryPacket | undefined): ContextPacketRunStatus {
  const read = readRunStatusTarget(target, false);
  if (!('statusState' in read) || read.status === null) {
    throw new Error(
      `Expected a current run status for ${target.repoPath} before generating a ${CONTEXT_PACKET_PROTOCOL} packet; observed ${JSON.stringify(read)}`
    );
  }
  const events = runStatusBlockedLedger(read.status)?.events ?? [];
  const openBlockIds = events.reduce<readonly string[]>(
    (open, event) =>
      event.event === 'opened' ? [...open, event.block_id] : open.filter((id) => id !== event.block_id),
    []
  );
  const activeBlockId = openBlockIds[openBlockIds.length - 1];
  return {
    nextStep: read.status.next_step,
    phaseDepth: recordedIssuePhaseDepth(read.status.records),
    ...(activeBlockId === undefined ? {} : { activeBlockId }),
    openFindingIds: recovery === undefined ? [] : recovery.findings.map((finding) => finding.id),
    ...(read.status.merge_verdicts === undefined ? {} : { mergeVerdicts: read.status.merge_verdicts })
  };
}

function targetKeyOf(target: RunStatusTarget): string {
  return artifactTargetKey(target.resolved);
}

function recoveryPacketPath(target: RunStatusTarget, stepKey: ContextPacketActionKey): string {
  return normalizeRepoPath(
    path.join(
      TASK_RECOVERY_DIRECTORY,
      taskRecoveryTargetSegment(targetKeyOf(target)),
      taskRecoveryPacketFileName(stepKey)
    )
  );
}

function readRecoveryPacket(target: RunStatusTarget, repoPath: string): TaskRecoveryPacket | undefined {
  const absolutePath = path.join(target.controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) return undefined;
  return parseTaskRecoveryPacket(fs.readFileSync(absolutePath, 'utf8'), repoPath);
}

interface ObservedDiff {
  digests: readonly ChangedFileDigest[];
  observedHead: string;
  field: Pick<ContextPacket, 'diff'>;
}

// One worktree observation serves the diff block and the verification revision: they must name the
// same changed-file inventory or a packet could report a result fresh against one revision and
// attach a diff from another.
function observeDiff(
  rule: ResolvedContextPacketReadRule,
  controlRoot: string,
  worktreeRoot: string | undefined
): ObservedDiff | null {
  if (!rule.worktreeDiff || worktreeRoot === undefined) return null;
  const worktreePath = path.join(controlRoot, worktreeRoot);
  const headCommit = nodeRecoveryEvidenceEffects.headCommit(worktreePath);
  const { baseCommit, digests } = observeBaseChangedFiles({ controlRoot, worktreePath, headCommit });
  return {
    digests,
    observedHead: headCommit,
    field: {
      diff: {
        baseCommit,
        ...(headCommit === baseCommit ? {} : { headCommit }),
        fingerprint: diffFingerprint(digests),
        // The fingerprint and every derived judgement stay on the full inventory; only the list a
        // consumer reads collapses the generated mirror.
        changedFiles: collapsePayloadMirrors({
          changedFiles: digests.map((digest) => digest.path),
          contentDigest: (repoPath) => worktreeContentDigest(worktreePath, repoPath)
        }).changedFiles
      }
    }
  };
}

// A mirror's parity is judged inside the worktree the diff came from, because that is where the two
// files the sync compares actually stand for this pass.
function worktreeContentDigest(worktreePath: string, repoPath: string): string | undefined {
  const digest = pathContentDigest(path.join(worktreePath, repoPath));
  return digest === ABSENT_CONTENT_DIGEST ? undefined : digest;
}

// The changed paths this issue's own grounding declares as contract-carrying: the configured live
// anchor surfaces plus the anchors the plan recorded. They are the repository's own statement of
// which surfaces carry a contract, and the only representable one — so they are what turns a
// still-passing focused result into a reproduction obligation.
function riskyChangedPaths(request: {
  controlRoot: string;
  anchors: readonly ContextPacketGroundingAnchor[];
  changedFiles: readonly string[];
}): readonly string[] {
  const grounding = readConfig(request.controlRoot).grounding;
  const declared = new Set([
    ...(grounding === 'none' ? [] : (grounding.surfaces ?? [])),
    ...request.anchors.map((anchor) => anchor.path)
  ]);
  return request.changedFiles.filter((changedPath) => declared.has(changedPath));
}

// The packet never reuses the stored freshness marks. It restates the ledger against the revision it
// just observed, which can only mark more entries stale — `reviseVerificationLedger` never returns an
// entry to fresh. The two facts no worktree observation can supply are left unstated: a changed plan
// requirement and a regenerated payload are caller-stated triggers, so the packet neither invents
// them nor claims their absence.
function verificationField(request: {
  controlRoot: string;
  targetKey: string;
  semanticKey: ConfiguredPromptKey;
  diff: ObservedDiff | null;
  planHash: string;
  anchors: readonly ContextPacketGroundingAnchor[];
}): Pick<ContextPacket, 'verification'> {
  if (resolveExecutionPolicy(request.semanticKey).verificationMode === 'none' || request.diff === null) return {};
  const repoPath = verificationLedgerRepoPath(request.targetKey);
  const absolutePath = path.join(request.controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) return {};
  const stored = parseVerificationLedger(fs.readFileSync(absolutePath, 'utf8'), repoPath);
  const { ledger } = reviseVerificationLedger({
    ledger: stored,
    revision: {
      observedHead: request.diff.observedHead,
      diffFingerprint: diffFingerprint(request.diff.digests),
      planHash: request.planHash,
      changedFiles: request.diff.digests,
      planRequirementsChanged: false
    }
  });
  return {
    verification: {
      ledgerPath: repoPath,
      recordedFingerprint: stored.diffFingerprint,
      recordedPlanHash: stored.planHash,
      changedSinceRecorded: changedPathsSince(stored.changedFiles, request.diff.digests),
      ...verificationEvidenceSummary({
        ledger,
        riskyPaths: riskyChangedPaths({
          controlRoot: request.controlRoot,
          anchors: request.anchors,
          changedFiles: request.diff.digests.map((digest) => digest.path)
        })
      }),
      ...(ledger.qualitySelfCheck === undefined ? {} : { qualitySelfCheck: ledger.qualitySelfCheck })
    }
  };
}

// The pair record's locator, which the batched bootstrap carries so a pass discovers nothing before
// its own fresh provenance read.
function pairFileField(target: RunStatusTarget, artifactRoot: string): Pick<ContextPacketTarget, 'pairFilePath'> {
  const pairFilePath = `${artifactRootRepoPath(target.controlRoot, artifactRoot)}/pair.yaml`;
  return fs.existsSync(path.join(target.controlRoot, pairFilePath)) ? { pairFilePath } : {};
}

function packetTargetOf(request: {
  target: RunStatusTarget;
  artifactRoot: string;
  worktreeRoot: string | undefined;
}): ContextPacketTarget {
  const { target } = request;
  return {
    kind: target.resolved.target === 'issue' ? 'issue' : 'series-leaf',
    key: targetKeyOf(target),
    slug: target.slug,
    ...(target.resolved.target === 'series' ? { series: target.resolved.series } : {}),
    phase: target.phase,
    ...(target.resolved.review_rounds === undefined ? {} : { reviewRounds: target.resolved.review_rounds }),
    controlRoot: target.controlRoot,
    ...(request.worktreeRoot === undefined ? {} : { worktreeRoot: request.worktreeRoot }),
    ...pairFileField(target, request.artifactRoot)
  };
}

// The one step whose packet shape depends on facts outside its own rule: which seat is reviewing,
// and whether the cycle is a first check or a recheck. Both are observable — the caller states the
// slot, the control root states the phase — so neither is asked of the pass. Every other step
// resolves with no shape at all and keeps the rule its key states.
function checkReviewShape(
  stepKey: ContextPacketStepKey,
  slot: RunStatusSlot | undefined,
  phase: IssuePhase,
  planMarkdown: string
): CheckReviewShape | undefined {
  if (stepKey !== 'check.review' || slot === undefined) return undefined;
  const heading = slot === 'a' ? '### Review - A' : '### Review - B';
  return {
    seat: checkReviewSeat(slot, IMPLEMENTATION_LANE_SLOT),
    mode: checkReviewMode(
      phase,
      planMarkdown.split(/\r?\n/).some((line) => line.trimEnd() === heading)
    )
  };
}

// The delta a recheck is scoped to, taken from the verification block rather than recomputed: the
// two must name one list or the packet would scope the diff against a revision the evidence summary
// does not stand for. No verification block means no recorded revision to delta against — which
// `check-issue/SKILL.md` `## Delta-Scoped Recheck` already names as a broad-re-review trigger — so
// the full list is delivered and the pass fires that trigger on the evidence it can see.
function scopedDiffField(
  rule: ResolvedContextPacketReadRule,
  diff: Pick<ContextPacket, 'diff'>,
  verification: Pick<ContextPacket, 'verification'>
): Pick<ContextPacket, 'diff'> {
  if (rule.diffScope === 'full' || diff.diff === undefined || verification.verification === undefined) return diff;
  const delta = verification.verification.changedSinceRecorded;
  return { diff: { ...diff.diff, changedFiles: diff.diff.changedFiles.filter((file) => delta.includes(file)) } };
}

// The paths the configured index is sliced against. The observed inventory is used rather than the
// collapsed one — a parity row names no file, and a mirror's canonical sibling is already in the
// list — except where the diff itself is delta-scoped, in which case the slice follows it so a
// recheck's index is the delta's scopes rather than the whole change's.
function indexTouchedPaths(
  rule: ResolvedContextPacketReadRule,
  anchors: readonly ContextPacketGroundingAnchor[],
  observed: ObservedDiff | null,
  diff: Pick<ContextPacket, 'diff'>
): readonly string[] {
  const changed =
    rule.diffScope === 'changed-since-recorded'
      ? (diff.diff?.changedFiles ?? [])
      : (observed?.digests.map((digest) => digest.path) ?? []);
  return rule.diffScope === 'changed-since-recorded' ? changed : [...anchors.map((anchor) => anchor.path), ...changed];
}

// The resolved form a packet is assembled from: the action identity, the already-resolved read rule,
// and the route-owned extras. `buildContextPacket` resolves it from the step table; the block-recovery
// route in `context-packet-routing.ts` resolves it from the open block's ledger entry.
export interface AssembledContextPacketStep {
  actionKey: ContextPacketActionKey;
  semanticKey: ConfiguredPromptKey;
  slot: RunStatusSlot | null;
  owner: ContextPacketOwner;
  expectedPostconditions: readonly string[];
  rule: ResolvedContextPacketReadRule;
  blockRecovery?: ContextPacketBlockRecovery;
}

export function assembleContextPacket(target: RunStatusTarget, step: AssembledContextPacketStep): ContextPacket {
  const { rule } = step;
  const artifactRoot = normalizeRepoPath(path.dirname(target.repoPath));
  const unscopedPlan = phasePlanMarkdown(target.controlRoot, artifactRoot, rule.phasePlan);
  const phase = phaseArtifacts(target.controlRoot, artifactRoot, rule, step.slot);
  const worktreeRoot = listManagedWorktrees(target.controlRoot, readConfig(target.controlRoot)).find(
    (candidate) => candidate.name === target.slug
  )?.path;
  const recoveryPath = recoveryPacketPath(target, step.actionKey);
  const recovery = readRecoveryPacket(target, recoveryPath);
  const planArtifact = phase.find((artifact) => artifact.role === 'phase-plan');
  const anchors = groundingAnchors(target.controlRoot, unscopedPlan);
  const observed = observeDiff(rule, target.controlRoot, worktreeRoot);
  const verification = verificationField({
    controlRoot: target.controlRoot,
    targetKey: targetKeyOf(target),
    semanticKey: step.semanticKey,
    diff: observed,
    planHash: planArtifact?.hash ?? ABSENT_CONTENT_DIGEST,
    anchors
  });
  const diff = scopedDiffField(rule, observed === null ? {} : observed.field, verification);
  const index = groundingIndexArtifact(target.controlRoot, indexTouchedPaths(rule, anchors, observed, diff));
  return {
    protocol: CONTEXT_PACKET_PROTOCOL,
    action: {
      stepKey: step.actionKey,
      semanticKey: step.semanticKey,
      slot: step.slot,
      owner: step.owner,
      phaseFolder: rule.phasePlan,
      expectedPostconditions: step.expectedPostconditions
    },
    executionPolicy: { version: EXECUTION_POLICY_VERSION, ...resolveExecutionPolicy(step.semanticKey) },
    target: packetTargetOf({ target, artifactRoot, worktreeRoot }),
    grounding: groundingOf({
      controlRoot: target.controlRoot,
      targetKey: targetKeyOf(target),
      phaseFolder: rule.phasePlan,
      anchors,
      indexScopes: index === null ? [] : index.sections.map((section) => section.heading.replace(/^## /, ''))
    }),
    runStatus: runStatusOf(target, recovery),
    // The index slice leads: it is the block that changes least often, so a pass that regenerates
    // its packet mid-work extends the cached prefix instead of breaking it.
    artifacts: index === null ? phase : [index, ...phase],
    ...diff,
    ...(recovery === undefined
      ? {}
      : {
          recovery: {
            packetPath: recoveryPath,
            status: recovery.status,
            nextExactAction: recovery.nextExactAction
          }
        }),
    ...(step.blockRecovery === undefined ? {} : { blockRecovery: step.blockRecovery }),
    ...verification
  };
}

export function buildContextPacket(request: ContextPacketRequest): ContextPacket {
  const target = resolveRunStatusTarget({ execRoot: request.execRoot, locator: request.locator });
  const step = resolveContextPacketStep(request.stepKey);
  const artifactRoot = normalizeRepoPath(path.dirname(target.repoPath));
  const unscopedPlan = phasePlanMarkdown(
    target.controlRoot,
    artifactRoot,
    resolveContextPacketReadRule(request.stepKey).phasePlan
  );
  const rule = resolveReadRule(
    resolveContextPacketReadRule(request.stepKey),
    checkReviewShape(request.stepKey, request.slot, target.phase, unscopedPlan)
  );
  return assembleContextPacket(target, {
    actionKey: request.stepKey,
    semanticKey: step.semanticKey,
    slot: step.slot,
    owner: step.owner,
    expectedPostconditions: step.expectedPostconditions,
    rule
  });
}
