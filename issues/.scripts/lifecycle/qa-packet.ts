#!/usr/bin/env bun

import type { ContextPacket, ContextPacketDiff, ContextPacketVerification } from './context-packet-model';
import { resolveExecutionPolicy } from './execution-policy';
import type { TaskRecoveryFinding } from '../task-recovery/recovery-model';

// The brief the single bounded QA reviewer receives. It is the `implementation.execute` context
// packet reduced to what a reviewer of a finished diff may act on, plus the authority block the
// execution policy already decides — so `implement-issue` hands one generated document instead of
// assembling the same field list by hand and instructing the child to re-read the plan from disk.
//
// It is a brief, not a verdict: the child still opens the live surfaces its findings assert about,
// exactly as the context packet's staleness contract requires of every consumer.

export const QA_PACKET_PROTOCOL = 'bounded-qa-brief/v1' as const;

// Restated here rather than in `implement-issue/SKILL.md` so the child's permissions have one owner.
// The prose form is derived from `execution-policy.ts`: `implementation_execute` allows exactly one
// `bounded-qa` child, and `childMaySpawn` is false for every semantic key.
const QA_PERMITTED_EDITS: readonly string[] = [
  'Check off verified items in the active `implementation/plan.md` checklist and its sub-checklists.',
  'Check off verified items in the active `## Review Addendum` checklist and its sub-checklists.'
];

const QA_PROHIBITIONS: readonly string[] = [
  'No lifecycle command of any kind, including `status-record`, `status-write`, `status-verdict`, and `transition`.',
  'No `task-recovery.ts` invocation; findings return to the parent, which folds them into its own packet.',
  'No commit, no branch operation, and no worktree finalize.',
  'No write whose target path resolves outside the worktree root, absolute main-checkout paths included.',
  'No implementation work beyond the checklist bookkeeping above.',
  'No child agents.',
  'No remedy-free finding: every returned finding carries `smallestRemedy` as an executable recipe — the exact file and line or anchor, the change as concrete steps or pseudocode, and one acceptance check the repair can run.'
];

export interface QaPacketTarget {
  key: string;
  slug: string;
  worktreeRoot?: string;
}

export interface QaPacketPlan {
  path: string;
  hash: string;
}

export interface QaPacketChecklist {
  completedIds: readonly string[];
  openIds: readonly string[];
  verificationEntryIds: readonly string[];
}

export interface QaPacketAuthority {
  childRole: 'bounded-qa';
  maySpawnChildren: false;
  permittedEdits: readonly string[];
  prohibitions: readonly string[];
}

export interface QaPacket {
  protocol: typeof QA_PACKET_PROTOCOL;
  target: QaPacketTarget;
  plan: QaPacketPlan;
  diff?: ContextPacketDiff;
  checklist: QaPacketChecklist;
  findings: readonly TaskRecoveryFinding[];
  // The parent's recorded deterministic evidence, so the child reproduces what the block marks and
  // verifies coverage of the rest instead of re-executing the whole suite behind the implementer.
  verification?: ContextPacketVerification;
  authority: QaPacketAuthority;
}

const EMPTY_CHECKLIST: QaPacketChecklist = { completedIds: [], openIds: [], verificationEntryIds: [] };

export interface QaPacketRecoveryEvidence {
  completedChecklistIds: readonly string[];
  openChecklistIds: readonly string[];
  verificationEntryIds: readonly string[];
  findings: readonly TaskRecoveryFinding[];
}

// The plan the reviewer measures against is the packet's own `phase-plan` artifact, so its hash is
// the one the packet already vouched for. A packet without that artifact means the implementation
// plan is missing from disk, which is a refusal rather than a QA pass over nothing.
export function buildQaPacket(request: { packet: ContextPacket; recovery?: QaPacketRecoveryEvidence }): QaPacket {
  const plan = request.packet.artifacts.find((artifact) => artifact.role === 'phase-plan');
  if (plan === undefined)
    throw new Error(
      `Expected an implementation plan artifact in the ${request.packet.action.stepKey} packet before building a ${QA_PACKET_PROTOCOL} brief`
    );
  const policy = resolveExecutionPolicy(request.packet.action.semanticKey);
  return {
    protocol: QA_PACKET_PROTOCOL,
    target: {
      key: request.packet.target.key,
      slug: request.packet.target.slug,
      ...(request.packet.target.worktreeRoot === undefined ? {} : { worktreeRoot: request.packet.target.worktreeRoot })
    },
    plan: { path: plan.path, hash: plan.hash },
    ...(request.packet.diff === undefined ? {} : { diff: request.packet.diff }),
    checklist:
      request.recovery === undefined
        ? EMPTY_CHECKLIST
        : {
            completedIds: request.recovery.completedChecklistIds,
            openIds: request.recovery.openChecklistIds,
            verificationEntryIds: request.recovery.verificationEntryIds
          },
    findings: request.recovery === undefined ? [] : request.recovery.findings,
    ...(request.packet.verification === undefined ? {} : { verification: request.packet.verification }),
    authority: {
      childRole: 'bounded-qa',
      maySpawnChildren: policy.childMaySpawn,
      permittedEdits: QA_PERMITTED_EDITS,
      prohibitions: QA_PROHIBITIONS
    }
  };
}

// Same shape as the context packet's render: labelled JSON lines, most stable first, so a reviewer
// spawned twice on one diff receives byte-identical text.
export function renderQaPacket(packet: QaPacket): string {
  const blocks: string[] = [
    `=== ${QA_PACKET_PROTOCOL} ===`,
    `authority ${JSON.stringify(packet.authority)}`,
    `target ${JSON.stringify(packet.target)}`,
    `plan ${JSON.stringify(packet.plan)}`,
    `checklist ${JSON.stringify(packet.checklist)}`,
    `findings ${JSON.stringify(packet.findings)}`
  ];
  if (packet.diff !== undefined) blocks.push(`diff ${JSON.stringify(packet.diff)}`);
  if (packet.verification !== undefined) blocks.push(`verification ${JSON.stringify(packet.verification)}`);
  blocks.push(`=== end ${QA_PACKET_PROTOCOL} ===`);
  return `${blocks.join('\n')}\n`;
}
