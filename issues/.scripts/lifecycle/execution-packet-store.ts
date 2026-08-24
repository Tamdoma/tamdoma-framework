#!/usr/bin/env bun

// The read half of the packet contract: the W7 lane asks this what it is about to execute, so a
// broken plan is a refusal the session reports rather than prose it improvises around. The codec
// stays pure; every path, file read, and target resolution lives here.

import * as fs from 'fs';
import * as path from 'path';
import type {
  ExecutionPacketAcceptanceCoverage,
  ExecutionPacketGrade,
  ExecutionPacketId
} from './execution-packet-codec';
import {
  ExecutionPacketError,
  executionPacketEditPaths,
  executionPacketWarnings,
  parseExecutionPackets
} from './execution-packet-codec';
import type { ExecutionPacketContractGeneration } from './lifecycle-model';
import type { PacketParallelPlan } from './packet-parallel-policy';
import {
  PACKET_PARALLEL_CONCURRENCY_CAP,
  PACKET_PARALLEL_PLAN_PROTOCOL,
  planPacketParallelism
} from './packet-parallel-policy';
import type { RunStatusLocator } from './repository-discovery';
import { normalizeRepoPath } from './run-status-protocol';
import { resolveRunStatusTarget, runStatusTargetKey } from './run-status-store';
import { readExecutionPacketContractGeneration } from './issue-state-fields-store';

const PLAN_FILE_NAMES = ['plan.md', 'agreement.md'] as const;

export interface ExecutionPacketSummary {
  id: ExecutionPacketId;
  title: string;
  grade: ExecutionPacketGrade;
  // Which QA path this packet takes after its child settles. It is reported rather than carried in
  // the task text because it is the supervisor's routing fact, not an instruction to the child.
  acceptanceCoverage: ExecutionPacketAcceptanceCoverage;
  basis: readonly string[];
  // The exact text the lane sends to the child, and `taskBytes` its byte length. The lane copies
  // this verbatim rather than reassembling it, so the measurement cannot drift from the message.
  task: string;
  taskBytes: number;
  granularityRelaxed: boolean;
}

export interface ExecutionPacketReport {
  targetKey: string;
  planRepoPath: string | null;
  contractGeneration: ExecutionPacketContractGeneration;
  present: boolean;
  packets: readonly ExecutionPacketSummary[];
  warnings: readonly string[];
}

// The repo invariants every implementer child is bound by, carried in the task itself rather than
// assumed from a skill the child never reads. It is part of the measured task text because it is
// part of the transmitted task text.
export const IMPLEMENTER_CHILD_TASK_HEADER = [
  'You are an implementer child executing exactly one execution packet.',
  '',
  '- Edit, create, or delete only canonical paths that the packet Checklist explicitly instructs you to modify. Ground first and Acceptance paths are read/execute context, not edit authority; Constraints only narrow or forbid. `issues/config.yaml` and `docs/` are legal only when the Checklist explicitly requires modifying them; unnamed paths are forbidden.',
  '- Never edit generated `skills/init-issues/payload/`, `issues/worktrees/`, `node_modules/`, dependency manifests or lockfiles, or dependency directories. Add no dependency.',
  '- Do nothing outside this packet, and never revert a previous packet’s accepted work.',
  '- Exception: paths this packet lists as `Fence-exempt prior-packet paths` may be edited when a required gate or Acceptance command mandates repairing them; repair only — reverting or removing accepted work remains forbidden.',
  '- Do not stage or commit. Staging or committing is a scope failure.',
  '- On any ambiguity, stop and report it. Never guess.',
  '- Your diff is the only evidence that counts. Your summary is not read as proof of anything.'
].join('\n');

// The whole text the child receives, and therefore exactly what the ledger's `task_bytes` measures.
// The grade and basis lines travel with it: they are what tell the child how literally to take the
// packet's content, so a child that never sees them is executing a different task than the one the
// judge wrote.
export function executionPacketTaskText(request: {
  id: ExecutionPacketId;
  title: string;
  grade: ExecutionPacketGrade;
  basis: readonly string[];
  // The union of every earlier packet's edit-authorized paths (D4a): gate-mandated repair of these is
  // authorized without a plan amendment, so a later packet's fence never contradicts a required gate.
  fenceExemptPaths: readonly string[];
  body: string;
}): string {
  return [
    IMPLEMENTER_CHILD_TASK_HEADER,
    '',
    `### Packet ${request.id} — ${request.title}`,
    '',
    `grade: ${request.grade}`,
    `Basis: ${request.basis.join(', ')}`,
    ...(request.fenceExemptPaths.length === 0
      ? []
      : [
          `Fence-exempt prior-packet paths (gate-mandated repair only): ${request.fenceExemptPaths
            .map((repoPath) => `\`${repoPath}\``)
            .join(', ')}`
        ]),
    '',
    request.body
  ].join('\n');
}

function resolvePlanPath(artifactRoot: string): string | null {
  return (
    PLAN_FILE_NAMES.map((name) => path.join(artifactRoot, 'implementation', name)).find((candidate) =>
      fs.existsSync(candidate)
    ) ?? null
  );
}

export interface PacketParallelPlanReport extends PacketParallelPlan {
  targetKey: string;
  planRepoPath: string | null;
  // Why the plan carries no groups when it carries none: an absent plan, a legacy `## Execution
  // Checklist`, or a packet the codec refuses. Every one of them answers serial, which is what the
  // lane already does, rather than blocking a lane that is perfectly able to run.
  serialFallback?: string;
}

const EMPTY_PARALLEL_PLAN = {
  protocol: PACKET_PARALLEL_PLAN_PROTOCOL,
  concurrencyCap: PACKET_PARALLEL_CONCURRENCY_CAP,
  pathSets: [],
  groups: [],
  serial: []
} as const;

// The `packet-parallel-plan` verb's disk half. It never throws on a plan the codec refuses: the
// refusal text becomes the serial fallback reason, because a plan nobody can parse into packets is
// exactly a plan that runs one child at a time.
export function reportPacketParallelPlan(request: {
  execRoot: string;
  locator: RunStatusLocator;
}): PacketParallelPlanReport {
  const target = resolveRunStatusTarget(request);
  const contractGeneration = readExecutionPacketContractGeneration(target);
  const planPath = resolvePlanPath(path.dirname(target.filePath));
  const targetKey = runStatusTargetKey(target);
  if (planPath === null)
    return { targetKey, planRepoPath: null, ...EMPTY_PARALLEL_PLAN, serialFallback: 'no implementation plan' };
  const planRepoPath = normalizeRepoPath(path.relative(target.controlRoot, planPath));
  try {
    const parsed = parseExecutionPackets(fs.readFileSync(planPath, 'utf8'), planRepoPath, contractGeneration);
    return parsed.present
      ? { targetKey, planRepoPath, ...planPacketParallelism(parsed) }
      : { targetKey, planRepoPath, ...EMPTY_PARALLEL_PLAN, serialFallback: 'plan declares no execution packets' };
  } catch (error) {
    if (!(error instanceof ExecutionPacketError)) throw error;
    return { targetKey, planRepoPath, ...EMPTY_PARALLEL_PLAN, serialFallback: error.message };
  }
}

export function reportExecutionPackets(request: {
  execRoot: string;
  locator: RunStatusLocator;
}): ExecutionPacketReport {
  const target = resolveRunStatusTarget(request);
  const contractGeneration = readExecutionPacketContractGeneration(target);
  const planPath = resolvePlanPath(path.dirname(target.filePath));
  const targetKey = runStatusTargetKey(target);
  if (planPath === null)
    return { targetKey, planRepoPath: null, contractGeneration, present: false, packets: [], warnings: [] };
  const planRepoPath = normalizeRepoPath(path.relative(target.controlRoot, planPath));
  const parsed = parseExecutionPackets(fs.readFileSync(planPath, 'utf8'), planRepoPath, contractGeneration);
  return {
    targetKey,
    planRepoPath,
    contractGeneration,
    present: parsed.present,
    packets: parsed.packets.map((packet, index) => {
      const task = executionPacketTaskText({
        id: packet.id,
        title: packet.title,
        grade: packet.grade,
        basis: packet.basis,
        fenceExemptPaths: [...new Set(parsed.packets.slice(0, index).flatMap(executionPacketEditPaths))].sort(),
        body: packet.sections.map((section) => `#### ${section.name}\n\n${section.body}`).join('\n\n')
      });
      return {
        id: packet.id,
        title: packet.title,
        grade: packet.grade,
        acceptanceCoverage: packet.acceptanceCoverage,
        basis: packet.basis,
        task,
        taskBytes: Buffer.byteLength(task, 'utf8'),
        granularityRelaxed: packet.granularityRelaxed
      };
    }),
    warnings: executionPacketWarnings(parsed)
  };
}
