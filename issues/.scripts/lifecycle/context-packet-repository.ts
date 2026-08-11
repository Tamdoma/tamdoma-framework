#!/usr/bin/env bun

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { extractSlotSections } from './context-packet-codec';
import type {
  ContextPacket,
  ContextPacketArtifact,
  ContextPacketArtifactRole,
  ContextPacketGrounding,
  ContextPacketGroundingAnchor,
  ContextPacketPhaseFolder,
  ContextPacketRunStatus,
  ContextPacketSlotSection,
  ContextPacketStepKey,
  ContextPacketTarget
} from './context-packet-model';
import { CONTEXT_PACKET_PROTOCOL, CONTEXT_PACKET_STEP_KEYS } from './context-packet-model';
import { artifactTargetKey } from './artifact-registry-model';
import type { ContextPacketReadRule } from './context-packet-policy';
import { peerSlot, resolveContextPacketReadRule, resolveContextPacketStep } from './context-packet-policy';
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
import { parseGroundingAnchorRows, sliceGroundingIndex } from './grounding-scan';
import { listManagedWorktrees } from './lifecycle-repository';
import type { DeltaVerifierDecision } from './delta-verifier-packet';
import { buildDeltaVerifierPacket } from './delta-verifier-packet';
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
  contentDigest,
  diffFingerprint,
  nodeRecoveryEvidenceEffects,
  observeChangedFiles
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
}

export function asContextPacketStepKey(value: string, field: string): ContextPacketStepKey {
  const match = CONTEXT_PACKET_STEP_KEYS.find((candidate) => candidate === value);
  if (match === undefined) {
    throw new Error(
      `Expected ${field} to be one of ${CONTEXT_PACKET_STEP_KEYS.join(', ')}; observed ${JSON.stringify(value)}`
    );
  }
  return match;
}

// The step key a bootstrap call omits: the run status' own successor, when that successor names a
// dispatchable pass. A successor that does not — a park hold, an open block, a merge hold — is a
// routing question the packet has no vocabulary for, so it is refused by name rather than guessed.
export function nextContextPacketStepKey(request: {
  execRoot: string;
  locator: RunStatusLocator;
}): ContextPacketStepKey {
  const target = resolveRunStatusTarget(request);
  const read = readRunStatusTarget(target, false);
  const status = 'statusState' in read ? read.status : null;
  if (status === null)
    throw new Error(
      `Expected a current run status for ${target.repoPath} before deriving a ${CONTEXT_PACKET_PROTOCOL} step key; observed ${JSON.stringify(read)}`
    );
  const match = CONTEXT_PACKET_STEP_KEYS.find((candidate) => candidate === status.next_step);
  if (match === undefined)
    throw new Error(
      `Run status successor ${JSON.stringify(status.next_step)} for ${target.repoPath} names no dispatchable pass; resolve the route with status-read before requesting a packet`
    );
  return match;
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

// The repair pass is the only step whose policy allows a `bounded-delta-verifier`, so the brief is
// built from that step's packet for the same reason the QA brief is built from `implementation.execute`.
const DELTA_VERIFIER_STEP_KEY: ContextPacketStepKey = 'repair.execute';

// Every risk signal is read off the packet the repair pass already receives: the changed files, the
// contract surfaces its grounding declares, the declared index scopes those paths span, and the
// recorded merge verdicts. Nothing is observed a second time, so the decision cannot disagree with
// the brief it would be attached to.
export function buildDeltaVerifierPacketForTarget(request: {
  execRoot: string;
  locator: RunStatusLocator;
}): DeltaVerifierDecision {
  const packet = buildContextPacket({ ...request, stepKey: DELTA_VERIFIER_STEP_KEY });
  const recovery =
    packet.recovery === undefined
      ? undefined
      : parseTaskRecoveryPacket(
          fs.readFileSync(path.join(packet.target.controlRoot, packet.recovery.packetPath), 'utf8'),
          packet.recovery.packetPath
        );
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
    ...(recovery === undefined ? {} : { recovery })
  });
}

function fileDigest(absolutePath: string): string {
  return fs.existsSync(absolutePath) ? contentDigest(fs.readFileSync(absolutePath)) : ABSENT_CONTENT_DIGEST;
}

function readArtifact(
  controlRoot: string,
  repoPath: string,
  role: ContextPacketArtifactRole,
  permitted: readonly ContextPacketSlotSection[] | 'whole-file'
): ContextPacketArtifact | null {
  const absolutePath = path.join(controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) return null;
  const bytes = fs.readFileSync(absolutePath);
  const markdown = bytes.toString('utf8');
  return {
    role,
    path: repoPath,
    hash: contentDigest(bytes),
    // A shared brief has no section allowlist: the whole file is the pass's legal input, and the
    // artifact fence already names it, so it needs no synthetic heading of its own.
    sections:
      permitted === 'whole-file'
        ? [{ heading: '', body: markdown.replace(/\s+$/, '') }]
        : extractSlotSections(markdown, permitted)
  };
}

function phaseArtifacts(
  controlRoot: string,
  artifactRoot: string,
  rule: ContextPacketReadRule,
  slot: 'a' | 'b' | null
): readonly ContextPacketArtifact[] {
  if (rule.phasePlan === null) return [];
  const candidates: readonly (ContextPacketArtifact | null)[] = [
    readArtifact(controlRoot, `${artifactRoot}/${rule.phasePlan}/plan.md`, 'phase-plan', 'whole-file'),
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
  return candidates.filter((artifact): artifact is ContextPacketArtifact => artifact !== null);
}

function planMarkdown(planArtifact: ContextPacketArtifact | undefined): string {
  return planArtifact === undefined ? '' : planArtifact.sections.map((section) => section.body).join('\n');
}

// A pass after planning may cite an inherited anchor without reopening it, so the packet restates
// each anchor with the hash the generator observed — a changed hash is the instruction to reopen the
// live surface.
function groundingAnchors(controlRoot: string, markdown: string): readonly ContextPacketGroundingAnchor[] {
  return parseGroundingAnchorRows(markdown).map((row) => ({
    ...row,
    hash: fileDigest(path.join(controlRoot, row.path))
  }));
}

// The configured index reduced to the scopes the issue's observed paths fall under: the anchors the
// plan already recorded, plus the changed files when the step's read rules include the diff. With no
// observed path the slice is empty and the pass reads `grounding.indexPath` whole, which is what it
// did before this existed.
function groundingIndexArtifact(controlRoot: string, touchedPaths: readonly string[]): ContextPacketArtifact | null {
  const grounding = readConfig(controlRoot).grounding;
  if (grounding === 'none' || grounding.index === undefined) return null;
  const absolutePath = path.join(controlRoot, grounding.index);
  if (!fs.existsSync(absolutePath)) return null;
  const bytes = fs.readFileSync(absolutePath);
  const slice = sliceGroundingIndex({
    markdown: bytes.toString('utf8'),
    indexedScopes: grounding.indexed_scopes ?? [],
    touchedPaths
  });
  return slice.sections.length === 0
    ? null
    : { role: 'grounding-index', path: grounding.index, hash: contentDigest(bytes), sections: slice.sections };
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

function recoveryPacketPath(target: RunStatusTarget, stepKey: ContextPacketStepKey): string {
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

function gitOutput(cwd: string, args: readonly string[]): string | undefined {
  const result = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : undefined;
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
  rule: ContextPacketReadRule,
  controlRoot: string,
  worktreeRoot: string | undefined
): ObservedDiff | null {
  if (!rule.worktreeDiff || worktreeRoot === undefined) return null;
  const worktreePath = path.join(controlRoot, worktreeRoot);
  const digests = observeChangedFiles({ worktreePath, effects: nodeRecoveryEvidenceEffects });
  const headCommit = nodeRecoveryEvidenceEffects.headCommit(worktreePath);
  const baseCommit = gitOutput(controlRoot, ['merge-base', 'HEAD', headCommit]) ?? headCommit;
  return {
    digests,
    observedHead: headCommit,
    field: {
      diff: {
        baseCommit,
        ...(headCommit === baseCommit ? {} : { headCommit }),
        fingerprint: diffFingerprint(digests),
        changedFiles: digests.map((digest) => digest.path)
      }
    }
  };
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
      changedSinceRecorded: changedPathsSince(stored.changedFiles, request.diff.digests),
      ...verificationEvidenceSummary({
        ledger,
        riskyPaths: riskyChangedPaths({
          controlRoot: request.controlRoot,
          anchors: request.anchors,
          changedFiles: request.diff.field.diff?.changedFiles ?? []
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
    controlRoot: target.controlRoot,
    ...(request.worktreeRoot === undefined ? {} : { worktreeRoot: request.worktreeRoot }),
    ...pairFileField(target, request.artifactRoot)
  };
}

export function buildContextPacket(request: ContextPacketRequest): ContextPacket {
  const target = resolveRunStatusTarget({ execRoot: request.execRoot, locator: request.locator });
  const step = resolveContextPacketStep(request.stepKey);
  const rule = resolveContextPacketReadRule(request.stepKey);
  const artifactRoot = normalizeRepoPath(path.dirname(target.repoPath));
  const phase = phaseArtifacts(target.controlRoot, artifactRoot, rule, step.slot);
  const worktreeRoot = listManagedWorktrees(target.controlRoot, readConfig(target.controlRoot)).find(
    (candidate) => candidate.name === target.slug
  )?.path;
  const recoveryPath = recoveryPacketPath(target, request.stepKey);
  const recovery = readRecoveryPacket(target, recoveryPath);
  const planArtifact = phase.find((artifact) => artifact.role === 'phase-plan');
  const anchors = groundingAnchors(target.controlRoot, planMarkdown(planArtifact));
  const observed = observeDiff(rule, target.controlRoot, worktreeRoot);
  const diff = observed === null ? {} : observed.field;
  const index = groundingIndexArtifact(target.controlRoot, [
    ...anchors.map((anchor) => anchor.path),
    ...(diff.diff?.changedFiles ?? [])
  ]);
  return {
    protocol: CONTEXT_PACKET_PROTOCOL,
    action: {
      stepKey: request.stepKey,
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
    ...verificationField({
      controlRoot: target.controlRoot,
      targetKey: targetKeyOf(target),
      semanticKey: step.semanticKey,
      diff: observed,
      planHash: planArtifact?.hash ?? ABSENT_CONTENT_DIGEST,
      anchors
    })
  };
}
