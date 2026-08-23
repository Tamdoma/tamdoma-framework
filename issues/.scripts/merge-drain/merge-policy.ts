#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { type IssuePhase, type ManagedWorktree } from '../lifecycle.ts';
import type { IssueMergeHold } from '../lifecycle/lifecycle-model';
import type {
  BranchPostcondition,
  HoldPlanEvidence,
  HoldProposalBasisEvidence,
  MergeEligibilityDecision,
  MergeEligibilityRunStatus,
  MergeTarget,
  PostconditionClassification,
  PostconditionEvidence
} from './merge-drain-model';
import { PROPOSAL_BASIS_PATTERN, decideMergeEligibility } from './merge-drain-model';

export function parseProposalBasis(content: string): HoldProposalBasisEvidence {
  const markers = content.split(/\r?\n/).filter((line) => /^Proposal basis main:\s*/.test(line));
  if (markers.length !== 1) return { kind: 'invalid', markers };
  const match = markers[0].match(PROPOSAL_BASIS_PATTERN);
  return match === null ? { kind: 'invalid', markers } : { kind: 'valid', main: match[1] };
}

export function proposalBasisIsCurrent(basis: HoldProposalBasisEvidence, mainTip: string): boolean {
  return basis.kind === 'valid' && basis.main === mainTip;
}

export function parseHoldPlanEvidence(markdown: string | null): HoldPlanEvidence {
  const content = markdown ?? '';
  return {
    planHasBlockedStatus: /^Status:\s*Blocked\s*$/im.test(content),
    planHasBlockedBy: /^Blocked by:\s*SHARED-LOGIC\b.+$/im.test(content),
    planHasUnblocksWhen: /^Unblocks when:\s*.+$/im.test(content),
    planHasWrittenProposal: /SHARED-LOGIC[\s\S]*(?:base|ours)[\s\S]*(?:theirs)[\s\S]*(?:recommend|propos)/i.test(
      content
    ),
    proposalBasis: parseProposalBasis(content)
  };
}

export function branchIsComplete(branch: BranchPostcondition): boolean {
  return branch === 'absent' || branch === 'merged';
}

function isStandaloneSuccess(target: MergeTarget, evidence: PostconditionEvidence): boolean {
  return (
    target.kind === 'standalone' &&
    !evidence.issueRootPresent &&
    !evidence.recordedSeedPresent &&
    !evidence.worktreePresent &&
    branchIsComplete(evidence.branch)
  );
}

function isRetainedSeriesSuccess(target: MergeTarget, evidence: PostconditionEvidence): boolean {
  return (
    target.kind === 'series' &&
    !evidence.worktreePresent &&
    branchIsComplete(evidence.branch) &&
    evidence.seriesRootPresent &&
    evidence.leafArtifactPresent &&
    evidence.seriesRowCount === 1
  );
}

function isRetiredSeriesSuccess(target: MergeTarget, evidence: PostconditionEvidence): boolean {
  return (
    target.kind === 'series' &&
    !evidence.worktreePresent &&
    branchIsComplete(evidence.branch) &&
    !evidence.seriesRootPresent &&
    !evidence.recordedSeedPresent
  );
}

function isSharedLogicHold(evidence: PostconditionEvidence): boolean {
  return (
    evidence.mergeHeadPresent &&
    evidence.worktreePresent &&
    evidence.runStatus.kind === 'current' &&
    evidence.runStatus.nextStep === 'merge.shared-logic-hold' &&
    evidence.planHasBlockedStatus &&
    evidence.planHasBlockedBy &&
    evidence.planHasUnblocksWhen &&
    evidence.planHasWrittenProposal &&
    evidence.proposalBasis.kind === 'valid'
  );
}

export function classifyPostcondition(
  target: MergeTarget,
  evidence: PostconditionEvidence
): PostconditionClassification {
  if (isStandaloneSuccess(target, evidence)) return { outcome: 'success', shape: 'standalone', evidence };
  if (isRetainedSeriesSuccess(target, evidence)) return { outcome: 'success', shape: 'series-retained', evidence };
  if (isRetiredSeriesSuccess(target, evidence)) return { outcome: 'success', shape: 'series-retired', evidence };
  if (isSharedLogicHold(evidence)) return { outcome: 'hold', shape: 'shared-logic', evidence };
  return { outcome: 'unproven', shape: 'partial', evidence };
}

export interface FreshEligibility {
  phase: IssuePhase | null;
  mergeHold: IssueMergeHold;
  runStatus: MergeEligibilityRunStatus;
  worktree: ManagedWorktree | null;
}

export type FreshnessDecision =
  | { action: 'dispatch' }
  | { action: 'absorb'; classification: Extract<PostconditionClassification, { outcome: 'success' }> }
  | {
      action: 'fail';
      actual: FreshEligibility;
      eligibility: Exclude<MergeEligibilityDecision, { eligible: true }>;
      classification: PostconditionClassification;
    }
  | {
      action: 'lane-stop';
      actual: FreshEligibility;
      eligibility: Exclude<MergeEligibilityDecision, { eligible: true }>;
      classification: PostconditionClassification;
    };

export function decideFreshness(
  target: MergeTarget,
  actual: FreshEligibility,
  classification: PostconditionClassification
): FreshnessDecision {
  const eligibility = decideMergeEligibility(actual);
  if (
    eligibility.eligible &&
    eligibility.evidence.worktree.name === target.worktreeName &&
    eligibility.evidence.worktree.path === target.worktreePath &&
    eligibility.evidence.worktree.branch === target.branch
  ) {
    return { action: 'dispatch' };
  }
  const ineligible: Exclude<MergeEligibilityDecision, { eligible: true }> = eligibility.eligible
    ? { eligible: false, reason: 'worktree' as const, evidence: actual }
    : eligibility;
  if (actual.runStatus.kind === 'non-current')
    return { action: 'lane-stop', actual, eligibility: ineligible, classification };
  if (classification.outcome === 'success') return { action: 'absorb', classification };
  return {
    action: 'fail',
    actual,
    eligibility: ineligible,
    classification
  };
}

export type PostDispatchDecision =
  { action: 'merged' } | { action: 'held' } | { action: 'failed' } | { action: 'lane-stop'; reason: 'non-current' };

export function decidePostDispatch(classification: PostconditionClassification, mainTip: string): PostDispatchDecision {
  if (classification.evidence.runStatus.kind === 'non-current') return { action: 'lane-stop', reason: 'non-current' };
  if (classification.outcome === 'success') return { action: 'merged' };
  if (classification.outcome === 'hold' && proposalBasisIsCurrent(classification.evidence.proposalBasis, mainTip))
    return { action: 'held' };
  return { action: 'failed' };
}

export type JsonScalar = string | number | boolean | null;

export type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };

export type JsonObject = { [key: string]: JsonValue };

export function jsonObject(value: JsonValue, field: string): JsonObject {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value;
  throw new Error(`Expected ${field} to be an object`);
}

export function jsonArray(value: JsonValue, field: string): JsonValue[] {
  if (Array.isArray(value)) return value;
  throw new Error(`Expected ${field} to be an array`);
}

export function jsonString(value: JsonValue, field: string): string {
  if (typeof value === 'string') return value;
  throw new Error(`Expected ${field} to be a string`);
}

export function jsonNumber(value: JsonValue, field: string): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  throw new Error(`Expected ${field} to be a number`);
}

export function parseJson(raw: string, field: string): JsonValue {
  void field;
  return JSON.parse(raw) as JsonValue;
}

export interface MergeLockOwner {
  pid: number;
  startedAt: string;
  controlRoot: string;
  mergerId: string;
  releaseId: string;
  ownerToken: string;
}

export interface MergeLockHandle {
  lockPath: string;
  owner: MergeLockOwner;
}

export class MergeLockHeldError extends Error {
  constructor(
    public readonly lockPath: string,
    public readonly owner: MergeLockOwner
  ) {
    super(
      `Merge drain lock is held; run lock-release only after the owner exits ${JSON.stringify({ lockPath, owner })}`
    );
  }
}

export const LOCK_DIRECTORY_NAME = 'merge-drain.lock';

export const LOCK_OWNER_FILE_NAME = 'owner.json';

export function createMergeLockOwner(
  ...[pid, startedAt, controlRoot, mergerId, releaseId, ownerToken]: [number, string, string, string, string, string]
): MergeLockOwner {
  if (!Number.isInteger(pid) || pid <= 0)
    throw new Error(`Expected lock owner pid to be a positive integer, got ${pid}`);
  if (!Number.isFinite(Date.parse(startedAt)))
    throw new Error(`Expected lock owner startedAt to be an ISO timestamp, got ${startedAt}`);
  for (const [field, value] of Object.entries({ controlRoot, mergerId, releaseId, ownerToken })) {
    if (value.length === 0) throw new Error(`Expected lock owner ${field} to be non-empty`);
  }
  return { pid, startedAt, controlRoot, mergerId, releaseId, ownerToken };
}

export function parseMergeLockOwner(raw: string, filePath: string): MergeLockOwner {
  const record = jsonObject(parseJson(raw, filePath), filePath);
  const expectedKeys = ['controlRoot', 'mergerId', 'ownerToken', 'pid', 'releaseId', 'startedAt'];
  const actualKeys = Object.keys(record).sort();
  if (actualKeys.join('\n') !== expectedKeys.join('\n'))
    throw new Error(`Unexpected lock owner fields in ${filePath}: ${actualKeys.join(', ')}`);
  return createMergeLockOwner(
    jsonNumber(record.pid, `${filePath}.pid`),
    jsonString(record.startedAt, `${filePath}.startedAt`),
    jsonString(record.controlRoot, `${filePath}.controlRoot`),
    jsonString(record.mergerId, `${filePath}.mergerId`),
    jsonString(record.releaseId, `${filePath}.releaseId`),
    jsonString(record.ownerToken, `${filePath}.ownerToken`)
  );
}

export function mergeLockPath(gitCommonDir: string): string {
  return path.join(gitCommonDir, LOCK_DIRECTORY_NAME);
}

export function readMergeLockOwner(lockPath: string): MergeLockOwner {
  const ownerPath = path.join(lockPath, LOCK_OWNER_FILE_NAME);
  return parseMergeLockOwner(fs.readFileSync(ownerPath, 'utf8'), ownerPath);
}

export function acquireMergeLock(lockPath: string, owner: MergeLockOwner): MergeLockHandle {
  const pendingPath = `${lockPath}.acquire-${owner.ownerToken}`;
  fs.mkdirSync(pendingPath);
  fs.writeFileSync(path.join(pendingPath, LOCK_OWNER_FILE_NAME), `${JSON.stringify(owner, null, 2)}\n`, {
    encoding: 'utf8',
    flag: 'wx'
  });
  try {
    fs.renameSync(pendingPath, lockPath);
  } catch (error) {
    const lockError = error as NodeJS.ErrnoException;
    const contention =
      lockError.code === 'EEXIST' ||
      lockError.code === 'ENOTEMPTY' ||
      (lockError.code === 'EPERM' && fs.existsSync(lockPath));
    if (!contention) throw error;
    fs.unlinkSync(path.join(pendingPath, LOCK_OWNER_FILE_NAME));
    fs.rmdirSync(pendingPath);
    const existingOwner = readMergeLockOwner(lockPath);
    throw new MergeLockHeldError(lockPath, existingOwner);
  }
  return { lockPath, owner };
}

export function ownersMatch(left: MergeLockOwner, right: MergeLockOwner): boolean {
  return (
    left.ownerToken === right.ownerToken &&
    left.pid === right.pid &&
    left.startedAt === right.startedAt &&
    left.controlRoot === right.controlRoot &&
    left.mergerId === right.mergerId &&
    left.releaseId === right.releaseId
  );
}

export function releaseMergeLock(handle: MergeLockHandle): void {
  const current = readMergeLockOwner(handle.lockPath);
  if (!ownersMatch(current, handle.owner)) {
    throw new Error(
      `Refusing to release a replaced merge drain lock ${JSON.stringify({ expected: handle.owner, actual: current })}`
    );
  }
  fs.unlinkSync(path.join(handle.lockPath, LOCK_OWNER_FILE_NAME));
  fs.rmdirSync(handle.lockPath);
}

export type PidLivenessProbe = (pid: number) => boolean;

export function processIsLive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    const processError = error as NodeJS.ErrnoException;
    if (processError.code === 'ESRCH') return false;
    if (processError.code === 'EPERM') return true;
    throw error;
  }
}

export function manuallyReleaseMergeLock(
  lockPath: string,
  owner: MergeLockOwner,
  isPidLive: PidLivenessProbe
): MergeLockOwner {
  if (isPidLive(owner.pid))
    throw new Error(`Refusing to release live merge drain lock ${JSON.stringify({ lockPath, owner })}`);
  releaseMergeLock({ lockPath, owner });
  return owner;
}

export interface DrainTemplates {
  mergeExecute: string;
  sharedLogicHold: string;
}

export interface TemplateRenderValues {
  target: string;
  reason: string;
}

export interface TemplateSpec {
  key: 'merge.execute' | 'merge.shared-logic-hold';
  required: readonly (keyof TemplateRenderValues)[];
  allowed: readonly (keyof TemplateRenderValues)[];
  purpose: string;
}

export const DRAIN_TEMPLATE_SPECS: readonly TemplateSpec[] = [
  {
    key: 'merge.execute',
    required: ['target'],
    allowed: ['target'],
    purpose: 'closed single-target merge-issue invocation'
  },
  {
    key: 'merge.shared-logic-hold',
    required: ['target', 'reason'],
    allowed: ['target', 'reason'],
    purpose: 'target-held continuation notification'
  }
];

export const PLACEHOLDER_PATTERN = /\{([a-z][a-z0-9_.-]*)\}/g;

export function validateTemplate(template: string, spec: TemplateSpec): void {
  if (template.trim().length === 0) throw new Error(`Expected orchestrator.prompts.${spec.key} for ${spec.purpose}`);
  const placeholders = [...template.matchAll(PLACEHOLDER_PATTERN)].map((match) => match[1]);
  const malformedRemainder = template.replace(PLACEHOLDER_PATTERN, '');
  if (malformedRemainder.includes('{') || malformedRemainder.includes('}'))
    throw new Error(`Malformed placeholder in orchestrator.prompts.${spec.key}`);
  const unsupported = placeholders.find(
    (placeholder) => !spec.allowed.includes(placeholder as keyof TemplateRenderValues)
  );
  if (unsupported !== undefined)
    throw new Error(`Unsupported placeholder {${unsupported}} in orchestrator.prompts.${spec.key}`);
  for (const required of spec.required) {
    const count = placeholders.filter((placeholder) => placeholder === required).length;
    if (count !== 1)
      throw new Error(`Expected exactly one {${required}} in orchestrator.prompts.${spec.key}, got ${count}`);
  }
  if (spec.key === 'merge.execute' && template.trim() !== '/merge-issue {target}') {
    throw new Error('Expected orchestrator.prompts.merge.execute to equal /merge-issue {target}');
  }
}

export function validateDrainTemplateValues(templates: DrainTemplates): DrainTemplates {
  validateTemplate(templates.mergeExecute, DRAIN_TEMPLATE_SPECS[0]);
  validateTemplate(templates.sharedLogicHold, DRAIN_TEMPLATE_SPECS[1]);
  return { ...templates };
}
