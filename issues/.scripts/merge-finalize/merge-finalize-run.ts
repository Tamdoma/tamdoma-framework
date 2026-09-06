import * as fs from 'fs';
import * as path from 'path';
import { renameAtomicSync } from '../atomic-rename';
import {
  artifactTargetKey,
  normalizeRepoPath,
  readConfig,
  readArtifactRegistry,
  resolveIssueArtifactOwnership,
  withFileLock
} from '../lifecycle';
import type { ArtifactTarget, IssueArtifactOwnership, WorktreeArtifactRecord } from '../lifecycle';
import {
  MERGE_FINALIZE_STAGES,
  MergeFinalizeStageError,
  type MergeFinalizeContext,
  type MergeFinalizeArchive,
  type MergeFinalizeRequest,
  type MergeFinalizeResult,
  type MergeFinalizeStage,
  type MergeFinalizeStageResult,
  type MergeFinalizeStageRunner
} from './merge-finalize-model';
import { readMergeFinalizeGit } from './merge-finalize-effects';
import {
  cleanControlRootArtifacts,
  clearTargetGroundingManifests,
  clearTargetVerificationLedger,
  deleteRecordedBranch,
  preflightParkedDependents,
  pruneRecordedWorktree,
  removeWorktreeIssueArtifacts,
  retireWorktreeArtifact,
  rollUpTargetTokenLedger
} from './merge-finalize-stages';

// Keyed by stage so the type system proves every declared stage has exactly one runner, while the
// declared array — not this record — decides the order the chain executes in.
const STAGE_RUNNERS: Readonly<Record<MergeFinalizeStage, MergeFinalizeStageRunner>> = {
  'worktree-issue-artifacts': removeWorktreeIssueArtifacts,
  'prune-worktree': pruneRecordedWorktree,
  'token-rollup': rollUpTargetTokenLedger,
  'grounding-manifest-clear': clearTargetGroundingManifests,
  'verification-ledger-clear': clearTargetVerificationLedger,
  'control-root-cleanup': cleanControlRootArtifacts,
  'dependent-preflight': preflightParkedDependents,
  'branch-delete': deleteRecordedBranch,
  'retire-artifact': retireFinalizeArtifacts
};

const MERGE_FINALIZE_RECEIPT_PROTOCOL = 'merge-finalize-receipt/v1';

interface MergeFinalizeReceipt {
  readonly protocol: typeof MERGE_FINALIZE_RECEIPT_PROTOCOL;
  readonly targetKey: string;
  readonly worktreeName: string;
  readonly ownership: IssueArtifactOwnership;
  readonly worktree: WorktreeArtifactRecord | null;
  readonly archive?: MergeFinalizeArchive;
  readonly completedStages: readonly MergeFinalizeStage[];
}

type JsonRecord = Record<string, unknown>;

function jsonRecord(value: unknown, field: string): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error(`Expected ${field} to be an object`);
  return value as JsonRecord;
}

function exactKeys(record: JsonRecord, expected: readonly string[], field: string): void {
  const extras = Object.keys(record).filter((key) => !expected.includes(key));
  const missing = expected.filter((key) => !(key in record));
  if (extras.length > 0 || missing.length > 0)
    throw new Error(`Expected exact ${field} keys ${JSON.stringify({ expected, extras, missing })}`);
}

function stringField(record: JsonRecord, key: string, field: string): string {
  const value = record[key];
  if (typeof value !== 'string') throw new Error(`Expected ${field}.${key} to be a string`);
  return value;
}

function stringArrayField(record: JsonRecord, key: string, field: string): readonly string[] {
  const value = record[key];
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string'))
    throw new Error(`Expected ${field}.${key} to be a string array`);
  return value as string[];
}

function parseOwnership(value: unknown, field: string): IssueArtifactOwnership {
  const record = jsonRecord(value, field);
  const kind = stringField(record, 'kind', field);
  if (kind === 'standalone') {
    exactKeys(record, ['kind', 'slug', 'artifactRoot', 'sharedArtifactPaths'], field);
    const sharedArtifactPaths = stringArrayField(record, 'sharedArtifactPaths', field);
    if (sharedArtifactPaths.length !== 0) throw new Error(`Expected ${field}.sharedArtifactPaths to be empty`);
    return {
      kind,
      slug: stringField(record, 'slug', field),
      artifactRoot: stringField(record, 'artifactRoot', field),
      sharedArtifactPaths: []
    };
  }
  if (kind !== 'series-leaf') throw new Error(`Expected ${field}.kind to be standalone or series-leaf`);
  exactKeys(record, ['kind', 'slug', 'series', 'seriesRoot', 'artifactRoot', 'sharedArtifactPaths'], field);
  const sharedArtifactPaths = stringArrayField(record, 'sharedArtifactPaths', field);
  if (sharedArtifactPaths.length !== 2 || sharedArtifactPaths[0] === undefined || sharedArtifactPaths[1] === undefined)
    throw new Error(`Expected ${field}.sharedArtifactPaths to contain two paths`);
  return {
    kind,
    slug: stringField(record, 'slug', field),
    series: stringField(record, 'series', field),
    seriesRoot: stringField(record, 'seriesRoot', field),
    artifactRoot: stringField(record, 'artifactRoot', field),
    sharedArtifactPaths: [sharedArtifactPaths[0], sharedArtifactPaths[1]]
  };
}

function parseWorktree(value: unknown, field: string): WorktreeArtifactRecord | null {
  if (value === null) return null;
  const record = jsonRecord(value, field);
  exactKeys(record, ['kind', 'path', 'branch'], field);
  if (stringField(record, 'kind', field) !== 'worktree') throw new Error(`Expected ${field}.kind to be worktree`);
  return { kind: 'worktree', path: stringField(record, 'path', field), branch: stringField(record, 'branch', field) };
}

function parseArchive(value: unknown, field: string): MergeFinalizeArchive {
  const record = jsonRecord(value, field);
  exactKeys(record, ['closedAt', 'destination', 'mergedHead', 'targetBranch'], field);
  return {
    closedAt: stringField(record, 'closedAt', field),
    destination: stringField(record, 'destination', field),
    mergedHead: stringField(record, 'mergedHead', field),
    targetBranch: stringField(record, 'targetBranch', field)
  };
}

function parseCompletedStages(value: unknown, field: string): readonly MergeFinalizeStage[] {
  if (!Array.isArray(value)) throw new Error(`Expected ${field} to be an array`);
  const stages: MergeFinalizeStage[] = value.map((entry) => {
    if (typeof entry !== 'string' || !MERGE_FINALIZE_STAGES.includes(entry as MergeFinalizeStage))
      throw new Error(`Expected ${field} entries to be merge finalize stages`);
    return entry as MergeFinalizeStage;
  });
  const expected = MERGE_FINALIZE_STAGES.slice(0, stages.length);
  if (stages.some((stage, index) => expected[index] !== stage))
    throw new Error(`Expected ${field} to contain completed stages in finalize order`);
  return stages;
}

function parseReceipt(raw: string, filePath: string): MergeFinalizeReceipt {
  const record = jsonRecord(JSON.parse(raw), filePath);
  const keys = ['protocol', 'targetKey', 'worktreeName', 'ownership', 'worktree'];
  const receiptKeys = 'archive' in record ? [...keys, 'archive'] : keys;
  exactKeys(record, 'completedStages' in record ? [...receiptKeys, 'completedStages'] : receiptKeys, filePath);
  if (stringField(record, 'protocol', filePath) !== MERGE_FINALIZE_RECEIPT_PROTOCOL)
    throw new Error(`Expected ${filePath}.protocol to be ${MERGE_FINALIZE_RECEIPT_PROTOCOL}`);
  return {
    protocol: MERGE_FINALIZE_RECEIPT_PROTOCOL,
    targetKey: stringField(record, 'targetKey', filePath),
    worktreeName: stringField(record, 'worktreeName', filePath),
    ownership: parseOwnership(record.ownership, `${filePath}.ownership`),
    worktree: parseWorktree(record.worktree, `${filePath}.worktree`),
    ...('archive' in record ? { archive: parseArchive(record.archive, `${filePath}.archive`) } : {}),
    completedStages:
      'completedStages' in record ? parseCompletedStages(record.completedStages, `${filePath}.completedStages`) : []
  };
}

// The run store is leaf-root: a consumer item's receipt lives in the akrogon checkout beside its
// leaf folder, never in the repo checkout the merge lands in.
export function mergeFinalizeReceiptDirectory(leafRoot: string): string {
  return path.join(leafRoot, readConfig(leafRoot).issues_root, 'run', 'merge-finalize');
}

export function mergeFinalizeReceiptTargetDirectory(leafRoot: string, targetKey: string): string {
  return path.join(mergeFinalizeReceiptDirectory(leafRoot), encodeURIComponent(targetKey));
}

function receiptPath(leafRoot: string, targetKey: string): string {
  return path.join(mergeFinalizeReceiptTargetDirectory(leafRoot, targetKey), 'receipt.json');
}

export function mergeFinalizeReceiptEntries(directory: string): readonly string[] {
  return fs.existsSync(path.join(directory, 'receipt.json')) ? ['receipt'] : [];
}

function ownedTarget(ownership: IssueArtifactOwnership): ArtifactTarget {
  return ownership.kind === 'standalone'
    ? { target: 'issue', slug: ownership.slug }
    : { target: 'series', series: ownership.series, leaf: ownership.slug };
}

function contextFromReceipt(
  request: MergeFinalizeRequest,
  filePath: string,
  receipt: MergeFinalizeReceipt
): MergeFinalizeContext {
  const targetKey = artifactTargetKey(request.target);
  if (receipt.targetKey !== targetKey || receipt.worktreeName !== request.worktreeName)
    throw new Error(
      `Merge finalize receipt does not match the invocation ${JSON.stringify({ filePath: normalizeRepoPath(filePath), expected: { targetKey, worktreeName: request.worktreeName }, observed: { targetKey: receipt.targetKey, worktreeName: receipt.worktreeName } })}`
    );
  return {
    repoRoot: request.repoRoot,
    leafRoot: request.leafRoot,
    receiptPath: filePath,
    completedStages: receipt.completedStages,
    target: request.target,
    targetKey,
    worktreeName: request.worktreeName,
    ownership: receipt.ownership,
    archive: receipt.archive,
    worktree: receipt.worktree ?? undefined
  };
}

function gitValue(repoRoot: string, args: readonly string[]): string {
  const result = readMergeFinalizeGit(repoRoot, args);
  if (result.status !== 0)
    throw new Error(
      `git archive identity read failed ${JSON.stringify({ args, status: result.status, stdout: result.stdout, stderr: result.stderr })}`
    );
  const value = result.stdout.trim();
  if (value.length === 0)
    throw new Error(`git archive identity read returned empty output ${JSON.stringify({ args })}`);
  return value;
}

// The archive destination is a leaf-root path; the merged head and target branch are the repo
// checkout's, since that is where the merge commit landed.
function archiveIdentity(
  roots: { readonly repoRoot: string; readonly leafRoot: string },
  ownership: IssueArtifactOwnership,
  closedAt: string = new Date().toISOString().replace(/[-:.]/gu, '')
): MergeFinalizeArchive {
  const issuesRoot = readConfig(roots.leafRoot).issues_root;
  const identity = ownership.kind === 'standalone' ? ownership.slug : ownership.series;
  return {
    closedAt,
    destination: normalizeRepoPath(path.join(issuesRoot, 'closed', identity, closedAt)),
    mergedHead: gitValue(roots.repoRoot, ['rev-parse', 'HEAD']),
    targetBranch: gitValue(roots.repoRoot, ['branch', '--show-current'])
  };
}

function writeReceipt(filePath: string, receipt: MergeFinalizeReceipt): void {
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
  renameAtomicSync(temporaryPath, filePath);
}

function createReceipt(request: MergeFinalizeRequest, filePath: string): MergeFinalizeContext {
  const { repoRoot, leafRoot, target, worktreeName } = request;
  const ownership = resolveIssueArtifactOwnership(leafRoot, worktreeName);
  const targetKey = artifactTargetKey(target);
  if (artifactTargetKey(ownedTarget(ownership)) !== targetKey)
    throw new Error(
      `Managed worktree does not own the finalize target ${JSON.stringify({ worktreeName, targetKey, owns: artifactTargetKey(ownedTarget(ownership)) })}`
    );
  const worktree = readArtifactRegistry(leafRoot, target)?.artifacts.find(
    (artifact) => artifact.kind === 'worktree'
  );
  const receipt: MergeFinalizeReceipt = {
    protocol: MERGE_FINALIZE_RECEIPT_PROTOCOL,
    targetKey,
    worktreeName,
    ownership,
    worktree: worktree ?? null,
    archive: archiveIdentity({ repoRoot, leafRoot }, ownership),
    completedStages: []
  };
  writeReceipt(filePath, receipt);
  return contextFromReceipt(request, filePath, receipt);
}

export function prepareMergeFinalize(request: MergeFinalizeRequest): MergeFinalizeContext {
  const filePath = receiptPath(request.leafRoot, artifactTargetKey(request.target));
  const directory = path.dirname(filePath);
  fs.mkdirSync(directory, { recursive: true });
  try {
    return withFileLock(
      {
        filePath,
        displayPath: normalizeRepoPath(path.relative(request.leafRoot, filePath)),
        purpose: 'merge-finalize'
      },
      () =>
        fs.existsSync(filePath)
          ? contextFromReceipt(request, filePath, parseReceipt(fs.readFileSync(filePath, 'utf8'), filePath))
          : createReceipt(request, filePath)
    );
  } finally {
    if (fs.existsSync(directory) && fs.readdirSync(directory).length === 0) fs.rmdirSync(directory);
  }
}

function removeFinalizeReceipt(context: MergeFinalizeContext): void {
  withFileLock(
    {
      filePath: context.receiptPath,
      displayPath: normalizeRepoPath(path.relative(context.leafRoot, context.receiptPath)),
      purpose: 'merge-finalize'
    },
    () => {
      if (!fs.existsSync(context.receiptPath)) return;
      const receipt = parseReceipt(fs.readFileSync(context.receiptPath, 'utf8'), context.receiptPath);
      contextFromReceipt(
        {
          repoRoot: context.repoRoot,
          leafRoot: context.leafRoot,
          target: context.target,
          worktreeName: context.worktreeName
        },
        context.receiptPath,
        receipt
      );
      fs.unlinkSync(context.receiptPath);
    }
  );
  fs.rmdirSync(path.dirname(context.receiptPath));
}

export function clearMergeFinalizeReceipt(request: { leafRoot: string; targetKey: string }): {
  outcome: 'cleared' | 'absent';
  targetKey: string;
  removed: readonly string[];
} {
  const directory = mergeFinalizeReceiptTargetDirectory(request.leafRoot, request.targetKey);
  if (!fs.existsSync(directory)) return { outcome: 'absent', targetKey: request.targetKey, removed: [] };
  const removed = mergeFinalizeReceiptEntries(directory);
  fs.rmSync(directory, { recursive: true, force: true });
  return { outcome: 'cleared', targetKey: request.targetKey, removed };
}

function retireFinalizeArtifacts(context: MergeFinalizeContext): ReturnType<MergeFinalizeStageRunner> {
  const outcome = retireWorktreeArtifact(context);
  removeFinalizeReceipt(context);
  return outcome;
}

function recordCompletedStage(context: MergeFinalizeContext, stage: MergeFinalizeStage): void {
  withFileLock(
    {
      filePath: context.receiptPath,
      displayPath: normalizeRepoPath(path.relative(context.leafRoot, context.receiptPath)),
      purpose: 'merge-finalize'
    },
    () => {
      const receipt = parseReceipt(fs.readFileSync(context.receiptPath, 'utf8'), context.receiptPath);
      contextFromReceipt(
        {
          repoRoot: context.repoRoot,
          leafRoot: context.leafRoot,
          target: context.target,
          worktreeName: context.worktreeName
        },
        context.receiptPath,
        receipt
      );
      if (receipt.completedStages.includes(stage)) return;
      writeReceipt(context.receiptPath, {
        ...receipt,
        completedStages: [...receipt.completedStages, stage]
      });
    }
  );
}

function notRunStages(from: number, stoppedAt: MergeFinalizeStage): MergeFinalizeStageResult[] {
  return MERGE_FINALIZE_STAGES.slice(from).map((stage) => ({
    stage,
    status: 'not-run',
    detail: `not run: the chain stopped at ${stoppedAt}`,
    removed: []
  }));
}

function report(
  context: MergeFinalizeContext,
  outcome: 'finalized' | 'stopped',
  stages: readonly MergeFinalizeStageResult[]
): MergeFinalizeResult {
  return {
    outcome,
    targetKey: context.targetKey,
    worktree: context.worktreeName,
    branch: context.worktree === undefined ? null : context.worktree.branch,
    stages
  };
}

export function runMergeFinalize(request: MergeFinalizeRequest): MergeFinalizeResult {
  const context = prepareMergeFinalize(request);
  const stages: MergeFinalizeStageResult[] = [];
  const completedStages = new Set(context.completedStages);
  for (const [index, stage] of MERGE_FINALIZE_STAGES.entries()) {
    const outcome = completedStages.has(stage)
      ? { status: 'absent' as const, detail: 'already completed by the merge finalize receipt', removed: [] }
      : runStage(context, stage, stages);
    stages.push({ stage, ...outcome });
    if (outcome.status === 'blocked') return report(context, 'stopped', [...stages, ...notRunStages(index + 1, stage)]);
    if (!completedStages.has(stage) && stage !== 'retire-artifact') {
      recordCompletedStage(context, stage);
      completedStages.add(stage);
    }
  }
  return report(context, 'finalized', stages);
}

// The one catch in the chain, and it converts rather than swallows: the raised error becomes the
// cause of a typed error carrying the ordered report, so no caller can read a failure as progress.
function runStage(
  context: MergeFinalizeContext,
  stage: MergeFinalizeStage,
  completed: readonly MergeFinalizeStageResult[]
): ReturnType<MergeFinalizeStageRunner> {
  try {
    return STAGE_RUNNERS[stage](context);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const index = MERGE_FINALIZE_STAGES.indexOf(stage);
    throw new MergeFinalizeStageError({
      stage,
      cause: error,
      result: report(context, 'stopped', [
        ...completed,
        { stage, status: 'failed', detail: error.message, removed: [] },
        ...notRunStages(index + 1, stage)
      ])
    });
  }
}
