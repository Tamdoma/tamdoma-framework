#!/usr/bin/env bun

import { createHash } from 'crypto';
import { renameAtomicSync } from './atomic-rename';
import * as fs from 'fs';
import * as path from 'path';
import { artifactTargetKey, readConfig, type ArtifactTarget, type IssuesConfig } from './lifecycle';
import {
  inspectMergeReplayAncestry,
  inspectMergeReplayObject,
  listMergeReplayNotes,
  readMergeReplayDiff,
  readMergeReplayNote,
  readMergeReplayText,
  showMergeReplayNote,
  writeMergeReplayNote
} from './merge-replay-effects';

import {
  MERGE_REPLAY_NOTES_REF,
  MERGE_REPLAY_PROTOCOL,
  MERGE_REPLAY_STAGE_PROTOCOL,
  commit,
  date,
  normalizedRepoPath,
  parseMergeReplayNote,
  parseMergeReplayStage,
  text,
  type MergeReplayNote,
  type MergeReplayPatch,
  type MergeReplayProvenance,
  type MergeReplayStage
} from './merge-replay-provenance-codec';
export {
  MERGE_REPLAY_NOTES_REF,
  MERGE_REPLAY_PROTOCOL,
  MERGE_REPLAY_STAGE_PROTOCOL
} from './merge-replay-provenance-codec';
export type {
  MergeReplayNote,
  MergeReplayPatch,
  MergeReplayProvenance,
  MergeReplayStage
} from './merge-replay-provenance-codec';

export const MERGE_REPLAY_RUN_DIRECTORY_SEGMENTS = ['run', 'merge-replay'] as const;
export const MERGE_REPLAY_STAGE_FILE_NAME = 'stage.json';

function noteTargetObjects(execRoot: string): readonly string[] {
  const result = listMergeReplayNotes(execRoot, MERGE_REPLAY_NOTES_REF);
  if (result.status !== 0) throw new Error(`Unable to list merge replay notes: ${result.stderr || result.stdout}`);
  return result.stdout
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => {
      const fields = line.split(/\s+/);
      if (fields.length !== 2 || !/^[0-9a-f]{40}$/.test(fields[1]))
        throw new Error(`Malformed merge replay note listing row ${JSON.stringify(line)}`);
      return fields[1];
    });
}

function noteRecords(execRoot: string, head: string): readonly MergeReplayProvenance[] {
  const args = ['-C', execRoot, 'notes', `--ref=${MERGE_REPLAY_NOTES_REF}`, 'show', head];
  const result = showMergeReplayNote(execRoot, MERGE_REPLAY_NOTES_REF, head);
  if (result.status === 0) return parseMergeReplayNote(result.stdout, `merge replay note ${head}`, head).records;
  if (result.status === 1 && result.stderr === `error: no note found for object ${head}.\n`) return [];
  throw new Error(
    `Unable to show merge replay note ${JSON.stringify({
      operation: 'git',
      args,
      cwd: execRoot,
      status: result.status,
      stdout: result.stdout,
      stderr: result.stderr
    })}`
  );
}

function reachable(execRoot: string, commitId: string, field: string): void {
  const result = inspectMergeReplayObject(execRoot, commitId);
  if (result.status !== 0)
    throw new Error(`Merge replay ${field} commit is not reachable ${commitId}: ${result.stderr || result.stdout}`);
}

function validateReachability(execRoot: string, record: MergeReplayProvenance): void {
  reachable(execRoot, record.base, 'base');
  reachable(execRoot, record.head, 'head');
  reachable(execRoot, record.source.commit, 'source');
  const result = inspectMergeReplayAncestry(execRoot, record.base, record.head);
  if (result.status !== 0)
    throw new Error(
      `Merge replay base is not an ancestor of head ${JSON.stringify({ base: record.base, head: record.head })}`
    );
  const sourceResult = inspectMergeReplayAncestry(execRoot, record.source.commit, record.head);
  if (sourceResult.status !== 0)
    throw new Error(
      `Merge replay source is not an ancestor of head ${JSON.stringify({ source: record.source.commit, head: record.head })}`
    );
}

export function compareMergeReplayProvenance(left: MergeReplayProvenance, right: MergeReplayProvenance): number {
  return Date.parse(left.recordedAt) - Date.parse(right.recordedAt) || left.recordId.localeCompare(right.recordId);
}

export function readMergeReplayProvenance(execRoot: string): readonly MergeReplayProvenance[] {
  const records = noteTargetObjects(execRoot).flatMap((noteTarget) => {
    const raw = readMergeReplayNote(execRoot, MERGE_REPLAY_NOTES_REF, noteTarget);
    return [...parseMergeReplayNote(raw, `merge replay note ${noteTarget}`, noteTarget).records];
  });
  const identities = new Set<string>();
  records.forEach((record) => {
    validateReachability(execRoot, record);
    if (identities.has(record.recordId)) throw new Error(`Duplicate merge replay record identity ${record.recordId}`);
    identities.add(record.recordId);
  });
  return records.sort(compareMergeReplayProvenance);
}

export function mergeReplayPatchBytes(record: MergeReplayProvenance): Buffer {
  return Buffer.from(record.patch.data, 'base64');
}

export function mergeReplayPatchText(record: MergeReplayProvenance): string {
  return mergeReplayPatchBytes(record).toString('utf8');
}

function patchForBytes(bytes: Buffer): MergeReplayPatch {
  return {
    encoding: 'base64',
    sha256: createHash('sha256').update(bytes).digest('hex'),
    data: bytes.toString('base64')
  };
}

function patchForText(patch: string): MergeReplayPatch {
  return patchForBytes(Buffer.from(patch, 'utf8'));
}

function patchForCommitRange(execRoot: string, baseCommit: string, headCommit: string): MergeReplayPatch {
  const bytes = readMergeReplayDiff(execRoot, baseCommit, headCommit);
  return patchForBytes(Buffer.from(bytes));
}

export function mergeReplayDirectory(execRoot: string, config: IssuesConfig = readConfig(execRoot)): string {
  return path.join(execRoot, config.issues_root, ...MERGE_REPLAY_RUN_DIRECTORY_SEGMENTS);
}

export function mergeReplayTargetDirectory(execRoot: string, targetKey: string): string {
  return path.join(mergeReplayDirectory(execRoot), encodeURIComponent(targetKey));
}

export function mergeReplayStagePath(execRoot: string, targetKey: string): string {
  return path.join(mergeReplayTargetDirectory(execRoot, targetKey), MERGE_REPLAY_STAGE_FILE_NAME);
}

export function mergeReplayEntries(directory: string): readonly string[] {
  return fs.existsSync(path.join(directory, MERGE_REPLAY_STAGE_FILE_NAME)) ? ['stage'] : [];
}

function writeStage(execRoot: string, stage: MergeReplayStage): void {
  const filePath = mergeReplayStagePath(execRoot, stage.targetKey);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(stage, null, 2)}\n`, 'utf8');
  renameAtomicSync(temporaryPath, filePath);
}

function readStage(execRoot: string, filePath: string): MergeReplayStage {
  const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return parseMergeReplayStage(parsed, filePath);
}

type StageRequest = {
  execRoot: string;
  // The run store's root, since the per-repo lanes amendment: the stage file lives beside the leaf
  // folder in the akrogon checkout while the notes stay in the checkout the merge lands in. For the
  // fork both are the same checkout, which is the default every carried caller keeps.
  leafRoot?: string;
  target: ArtifactTarget;
  rootPath: string;
  branch: string;
  sourceCommit: string;
  baseCommit: string;
  patch: string | Buffer;
  recordedAt?: string;
};

function createPreparedStage(request: StageRequest, targetKey: string): MergeReplayStage {
  const stage: MergeReplayStage = {
    protocol: MERGE_REPLAY_STAGE_PROTOCOL,
    target: request.target,
    targetKey,
    rootPath: normalizedRepoPath(request.rootPath, 'rootPath'),
    branch: text(request.branch, 'branch'),
    sourceCommit: commit(request.sourceCommit, 'sourceCommit'),
    baseCommit: commit(request.baseCommit, 'baseCommit'),
    phase: 'prepared',
    patch: typeof request.patch === 'string' ? patchForText(request.patch) : patchForBytes(request.patch),
    recordedAt: date(request.recordedAt ?? new Date().toISOString(), 'recordedAt')
  };
  reachable(request.execRoot, stage.sourceCommit, 'source');
  reachable(request.execRoot, stage.baseCommit, 'base');
  return stage;
}

function stageConflicts(existing: MergeReplayStage, stage: MergeReplayStage): boolean {
  return (
    existing.targetKey !== stage.targetKey ||
    existing.rootPath !== stage.rootPath ||
    existing.branch !== stage.branch ||
    existing.sourceCommit !== stage.sourceCommit ||
    existing.baseCommit !== stage.baseCommit ||
    existing.patch.sha256 !== stage.patch.sha256
  );
}

export function stageMergeReplayProvenance(request: StageRequest): MergeReplayStage {
  const targetKey = artifactTargetKey(request.target);
  const stage = createPreparedStage(request, targetKey);
  const leafRoot = request.leafRoot ?? request.execRoot;
  const filePath = mergeReplayStagePath(leafRoot, targetKey);
  if (fs.existsSync(filePath)) {
    const existing = readStage(request.execRoot, filePath);
    if (existing.phase === 'landed')
      throw new Error(`Merge replay stage ${targetKey} is landed and must be finalized before replacement`);
    if (stageConflicts(existing, stage)) throw new Error(`Merge replay stage conflict ${targetKey}`);
    return existing;
  }
  writeStage(leafRoot, stage);
  return stage;
}

function recordFromStage(stage: MergeReplayStage, recordedAt: string): MergeReplayProvenance {
  if (stage.phase !== 'landed' || stage.headCommit === undefined)
    throw new Error(`Merge replay stage ${stage.targetKey} is not landed`);
  return {
    protocol: MERGE_REPLAY_PROTOCOL,
    recordId: `${stage.targetKey}|${stage.headCommit}|${stage.patch.sha256}`,
    target: stage.target,
    rootPath: stage.rootPath,
    source: { branch: stage.branch, commit: stage.sourceCommit },
    base: stage.baseCommit,
    head: stage.headCommit,
    patch: stage.patch,
    recordedAt
  };
}

function writeNote(execRoot: string, record: MergeReplayProvenance): void {
  const existing = noteRecords(execRoot, record.head).filter(
    (candidate) => candidate.head === record.head && candidate.recordId !== record.recordId
  );
  const mergedNote: MergeReplayNote = {
    protocol: MERGE_REPLAY_PROTOCOL,
    records: [...existing, record].sort((left, right) => left.recordId.localeCompare(right.recordId))
  };
  // The note body grows with every merge and exceeds the Windows argv limit as a -m argument; feed it through stdin.
  writeMergeReplayNote(execRoot, MERGE_REPLAY_NOTES_REF, record.head, JSON.stringify(mergedNote));
}

function commitIsAncestor(execRoot: string, ancestor: string, descendant: string): boolean {
  const result = inspectMergeReplayAncestry(execRoot, ancestor, descendant);
  if (result.status === 0) return true;
  if (result.status === 1) return false;
  throw new Error(
    `Unable to inspect merge replay ancestry ${JSON.stringify({ ancestor, descendant, stderr: result.stderr, stdout: result.stdout })}`
  );
}

function preparedLandedStage(
  execRoot: string,
  stage: MergeReplayStage,
  request: { headCommit?: string; patch?: string | Buffer; targetKey: string }
): MergeReplayStage {
  if (request.patch !== undefined) {
    const supplied = typeof request.patch === 'string' ? patchForText(request.patch) : patchForBytes(request.patch);
    if (stage.patch.sha256 !== supplied.sha256)
      throw new Error(`Staged merge replay patch conflict ${request.targetKey}`);
  }
  const headCommit = commit(request.headCommit, 'headCommit');
  return {
    ...stage,
    phase: 'landed',
    patch: patchForCommitRange(execRoot, stage.baseCommit, headCommit),
    headCommit
  };
}

function existingLandedStage(
  execRoot: string,
  stage: MergeReplayStage,
  request: { headCommit?: string; targetKey: string }
): MergeReplayStage {
  if (request.headCommit !== undefined && stage.headCommit !== request.headCommit.toLowerCase())
    throw new Error(
      `Staged merge replay head conflict ${JSON.stringify({ stored: stage.headCommit, requested: request.headCommit })}`
    );
  const headCommit = stage.headCommit;
  if (headCommit === undefined) throw new Error(`Landed merge replay stage ${request.targetKey} has no headCommit`);
  return { ...stage, patch: patchForCommitRange(execRoot, stage.baseCommit, headCommit) };
}

function landedStage(
  execRoot: string,
  stage: MergeReplayStage,
  request: { headCommit?: string; patch?: string | Buffer; targetKey: string }
): MergeReplayStage {
  return stage.phase === 'prepared'
    ? preparedLandedStage(execRoot, stage, request)
    : existingLandedStage(execRoot, stage, request);
}

function earliestLandedHead(execRoot: string, stage: MergeReplayStage): string | undefined {
  const currentHead = execGitText(execRoot, ['rev-parse', 'HEAD']);
  if (!commitIsAncestor(execRoot, stage.baseCommit, currentHead)) return undefined;
  const firstParentDescendants = execGitText(execRoot, [
    'rev-list',
    '--first-parent',
    '--reverse',
    `${stage.baseCommit}..${currentHead}`
  ]);
  const candidates = firstParentDescendants.length === 0 ? [] : firstParentDescendants.split(/\r?\n/);
  const landed = candidates.find((candidate) => commitIsAncestor(execRoot, stage.sourceCommit, candidate));
  if (landed === undefined) return undefined;
  if (!commitIsAncestor(execRoot, stage.baseCommit, landed))
    throw new Error(
      `Merge replay landed head is not descended from staged base ${JSON.stringify({ base: stage.baseCommit, landed })}`
    );
  if (!commitIsAncestor(execRoot, stage.sourceCommit, landed))
    throw new Error(
      `Merge replay landed head does not contain staged source ${JSON.stringify({ source: stage.sourceCommit, landed })}`
    );
  return landed;
}

export function isMergeReplayLanded(execRoot: string, targetKey: string, leafRoot: string = execRoot): boolean {
  const filePath = mergeReplayStagePath(leafRoot, targetKey);
  if (!fs.existsSync(filePath)) return false;
  const stage = readStage(execRoot, filePath);
  if (stage.phase === 'landed') {
    const headCommit = stage.headCommit;
    const currentHead = execGitText(execRoot, ['rev-parse', 'HEAD']);
    return (
      headCommit !== undefined &&
      commitIsAncestor(execRoot, headCommit, currentHead) &&
      commitIsAncestor(execRoot, stage.baseCommit, headCommit) &&
      commitIsAncestor(execRoot, stage.sourceCommit, headCommit)
    );
  }
  return earliestLandedHead(execRoot, stage) !== undefined;
}

export function finalizeStagedMergeReplay(request: {
  execRoot: string;
  leafRoot?: string;
  targetKey: string;
  headCommit?: string;
  patch?: string;
  recordedAt?: string;
  writeNote?: (execRoot: string, record: MergeReplayProvenance) => void;
}): MergeReplayProvenance {
  const leafRoot = request.leafRoot ?? request.execRoot;
  const filePath = mergeReplayStagePath(leafRoot, request.targetKey);
  if (!fs.existsSync(filePath)) throw new Error(`Expected staged merge replay ${filePath}`);
  const stage = readStage(request.execRoot, filePath);
  const landed = landedStage(request.execRoot, stage, request);
  writeStage(leafRoot, landed);
  const record = recordFromStage(landed, date(request.recordedAt ?? landed.recordedAt, 'recordedAt'));
  validateReachability(request.execRoot, record);
  (request.writeNote ?? writeNote)(request.execRoot, record);
  clearMergeReplay({ controlRoot: leafRoot, targetKey: request.targetKey });
  return record;
}

export function finalizePendingMergeReplay(
  execRoot: string,
  leafRoot: string = execRoot
): readonly MergeReplayProvenance[] {
  const directory = mergeReplayDirectory(leafRoot);
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((left, right) => left.name.localeCompare(right.name))
    .filter((entry) => mergeReplayEntries(path.join(directory, entry.name)).includes('stage'))
    .map((entry) => readStage(execRoot, path.join(directory, entry.name, MERGE_REPLAY_STAGE_FILE_NAME)))
    .flatMap((stage): readonly MergeReplayProvenance[] => {
      const headCommit = stage.phase === 'landed' ? stage.headCommit : earliestLandedHead(execRoot, stage);
      return headCommit === undefined
        ? []
        : [finalizeStagedMergeReplay({ execRoot, leafRoot, targetKey: stage.targetKey, headCommit })];
    });
}

function execGitText(execRoot: string, args: readonly string[]): string {
  return readMergeReplayText(execRoot, args).trim();
}

export function discardStagedMergeReplay(execRoot: string, targetKey: string, leafRoot: string = execRoot): void {
  clearMergeReplay({ controlRoot: leafRoot, targetKey });
}

export interface MergeReplayClearResult {
  outcome: 'cleared' | 'absent';
  targetKey: string;
  removed: readonly string[];
}

export function clearMergeReplay(request: { controlRoot: string; targetKey: string }): MergeReplayClearResult {
  const directory = mergeReplayTargetDirectory(request.controlRoot, request.targetKey);
  if (!fs.existsSync(directory)) return { outcome: 'absent', targetKey: request.targetKey, removed: [] };
  const removed = mergeReplayEntries(directory);
  fs.rmSync(directory, { recursive: true, force: true });
  return { outcome: 'cleared', targetKey: request.targetKey, removed };
}

export function recordMergeReplayProvenance(request: {
  execRoot: string;
  target: ArtifactTarget;
  rootPath: string;
  branch: string;
  sourceCommit: string;
  baseCommit: string;
  headCommit: string;
  patch: string;
  recordedAt?: string;
}): MergeReplayProvenance {
  const targetKey = artifactTargetKey(request.target);
  const patch = patchForCommitRange(request.execRoot, request.baseCommit, request.headCommit);
  const record: MergeReplayProvenance = {
    protocol: MERGE_REPLAY_PROTOCOL,
    recordId: `${targetKey}|${request.headCommit.toLowerCase()}|${patch.sha256}`,
    target: request.target,
    rootPath: normalizedRepoPath(request.rootPath, 'rootPath'),
    source: { branch: text(request.branch, 'branch'), commit: commit(request.sourceCommit, 'sourceCommit') },
    base: commit(request.baseCommit, 'baseCommit'),
    head: commit(request.headCommit, 'headCommit'),
    patch,
    recordedAt: date(request.recordedAt ?? new Date().toISOString(), 'recordedAt')
  };
  validateReachability(request.execRoot, record);
  writeNote(request.execRoot, record);
  return record;
}
