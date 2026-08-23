#!/usr/bin/env bun
import { createHash } from 'crypto';
import * as path from 'path';

import { artifactTargetKey, type ArtifactTarget } from './lifecycle';

export const MERGE_REPLAY_PROTOCOL = 'merge-replay/v1' as const;
export const MERGE_REPLAY_NOTES_REF = 'refs/notes/merge-replay' as const;
export const MERGE_REPLAY_STAGE_PROTOCOL = 'merge-replay-stage/v1' as const;

export interface MergeReplayPatch {
  encoding: 'base64';
  sha256: string;
  data: string;
}

export interface MergeReplayProvenance {
  protocol: typeof MERGE_REPLAY_PROTOCOL;
  recordId: string;
  target: ArtifactTarget;
  rootPath: string;
  source: { branch: string; commit: string };
  base: string;
  head: string;
  patch: MergeReplayPatch;
  recordedAt: string;
}

export interface MergeReplayStage {
  protocol: typeof MERGE_REPLAY_STAGE_PROTOCOL;
  target: ArtifactTarget;
  targetKey: string;
  rootPath: string;
  branch: string;
  sourceCommit: string;
  baseCommit: string;
  phase: 'prepared' | 'landed';
  patch: MergeReplayPatch;
  headCommit?: string;
  recordedAt: string;
}

export interface MergeReplayNote {
  protocol: typeof MERGE_REPLAY_PROTOCOL;
  records: readonly MergeReplayProvenance[];
}

type JsonValue = string | number | boolean | null | JsonValue[] | { readonly [key: string]: JsonValue };
type JsonObject = { readonly [key: string]: JsonValue };

function jsonValue(value: unknown, field: string): JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value;
  if (Array.isArray(value)) return value.map((entry, index) => jsonValue(entry, `${field}[${index}]`));
  if (typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, jsonValue(entry, `${field}.${key}`)]));
  throw new Error(`Expected ${field} JSON value`);
}

function object(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`Expected ${field} object`);
  return value;
}

function exactKeys(record: JsonObject, keys: readonly string[], field: string): void {
  const actual = Object.keys(record).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index]))
    throw new Error(`Unexpected keys in ${field}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

export function text(value: JsonValue | undefined, field: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`Expected ${field} non-empty string`);
  return value;
}

export function normalizedRepoPath(value: JsonValue | undefined, field: string): string {
  const candidate = text(value, field).replace(/\\/g, '/');
  if (candidate.startsWith('/') || path.posix.normalize(candidate) !== candidate || candidate.split('/').includes('..'))
    throw new Error(`Expected ${field} normalized repository path`);
  return candidate;
}

export function commit(value: JsonValue | undefined, field: string): string {
  const candidate = text(value, field).toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(candidate)) throw new Error(`Expected ${field} full commit`);
  return candidate;
}

function digest(value: JsonValue | undefined, field: string): string {
  const candidate = text(value, field).toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(candidate)) throw new Error(`Expected ${field} sha256 digest`);
  return candidate;
}

export function date(value: JsonValue | undefined, field: string): string {
  const candidate = text(value, field);
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(candidate) ||
    Number.isNaN(Date.parse(candidate))
  )
    throw new Error(`Expected ${field} ISO date`);
  return candidate;
}

function target(value: JsonValue | undefined, field: string): ArtifactTarget {
  const record = object(value ?? null, field);
  if (record.target === 'issue') {
    exactKeys(record, ['target', 'slug'], field);
    return { target: 'issue', slug: text(record.slug, `${field}.slug`) };
  }
  if (record.target === 'series') {
    exactKeys(record, ['target', 'series', 'leaf'], field);
    return {
      target: 'series',
      series: text(record.series, `${field}.series`),
      leaf: text(record.leaf, `${field}.leaf`)
    };
  }
  throw new Error(`Expected ${field}.target issue or series`);
}

function parsePatch(value: JsonValue | undefined, field: string): MergeReplayPatch {
  const record = object(value ?? null, field);
  exactKeys(record, ['encoding', 'sha256', 'data'], field);
  if (record.encoding !== 'base64') throw new Error(`Expected ${field}.encoding base64`);
  if (typeof record.data !== 'string') throw new Error(`Expected ${field}.data string`);
  const data = record.data;
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data))
    throw new Error(`Expected ${field}.data canonical base64`);
  const bytes = Buffer.from(data, 'base64');
  if (bytes.toString('base64') !== data) throw new Error(`Expected ${field}.data canonical base64`);
  const sha256 = digest(record.sha256, `${field}.sha256`);
  if (createHash('sha256').update(bytes).digest('hex') !== sha256)
    throw new Error(`Merge replay patch digest does not match ${field}.data`);
  return { encoding: 'base64', sha256, data };
}

function parseSource(value: JsonValue | undefined, field: string): { branch: string; commit: string } {
  const record = object(value ?? null, field);
  exactKeys(record, ['branch', 'commit'], field);
  return { branch: text(record.branch, `${field}.branch`), commit: commit(record.commit, `${field}.commit`) };
}

function parseRecord(value: JsonValue, field: string): MergeReplayProvenance {
  const record = object(value, field);
  exactKeys(
    record,
    ['protocol', 'recordId', 'target', 'rootPath', 'source', 'base', 'head', 'patch', 'recordedAt'],
    field
  );
  const parsedTarget = target(record.target, `${field}.target`);
  const targetKey = artifactTargetKey(parsedTarget);
  if (record.protocol !== MERGE_REPLAY_PROTOCOL) throw new Error(`Expected ${field}.protocol ${MERGE_REPLAY_PROTOCOL}`);
  const parsed: MergeReplayProvenance = {
    protocol: MERGE_REPLAY_PROTOCOL,
    recordId: text(record.recordId, `${field}.recordId`),
    target: parsedTarget,
    rootPath: normalizedRepoPath(record.rootPath, `${field}.rootPath`),
    source: parseSource(record.source, `${field}.source`),
    base: commit(record.base, `${field}.base`),
    head: commit(record.head, `${field}.head`),
    patch: parsePatch(record.patch, `${field}.patch`),
    recordedAt: date(record.recordedAt, `${field}.recordedAt`)
  };
  const expectedId = `${targetKey}|${parsed.head}|${parsed.patch.sha256}`;
  if (parsed.recordId !== expectedId) throw new Error(`Expected ${field}.recordId ${expectedId}`);
  return parsed;
}

function stagePhase(record: JsonObject, filePath: string): 'prepared' | 'landed' {
  const phase = text(record.phase, `${filePath}.phase`);
  if (phase !== 'prepared' && phase !== 'landed') throw new Error(`Expected ${filePath}.phase prepared or landed`);
  return phase;
}

function stageCompletion(
  record: JsonObject,
  filePath: string,
  phase: 'prepared' | 'landed'
): {
  headCommit?: string;
  patch: MergeReplayPatch;
} {
  const headCommit = record.headCommit === undefined ? undefined : commit(record.headCommit, `${filePath}.headCommit`);
  const patch = parsePatch(record.patch, `${filePath}.patch`);
  if (phase === 'landed' && headCommit === undefined)
    throw new Error(`Landed merge replay stage ${filePath} must carry headCommit`);
  return {
    ...(headCommit === undefined ? {} : { headCommit }),
    patch
  };
}

export function parseMergeReplayStage(value: unknown, filePath: string): MergeReplayStage {
  const record = object(jsonValue(value, filePath), filePath);
  const requiredKeys = [
    'protocol',
    'target',
    'targetKey',
    'rootPath',
    'branch',
    'sourceCommit',
    'baseCommit',
    'phase',
    'patch',
    'recordedAt'
  ];
  if (Object.keys(record).some((key) => ![...requiredKeys, 'headCommit', 'patch'].includes(key)))
    throw new Error(`Unexpected keys in ${filePath}`);
  if (record.protocol !== MERGE_REPLAY_STAGE_PROTOCOL)
    throw new Error(`Expected ${filePath}.protocol ${MERGE_REPLAY_STAGE_PROTOCOL}`);
  const parsedTarget = target(record.target, `${filePath}.target`);
  const targetKey = text(record.targetKey, `${filePath}.targetKey`);
  if (artifactTargetKey(parsedTarget) !== targetKey) throw new Error(`Expected ${filePath}.targetKey to match target`);
  const phase = stagePhase(record, filePath);
  exactKeys(record, phase === 'prepared' ? requiredKeys : [...requiredKeys, 'headCommit'], filePath);
  const completion = stageCompletion(record, filePath, phase);
  return {
    protocol: MERGE_REPLAY_STAGE_PROTOCOL,
    target: parsedTarget,
    targetKey,
    rootPath: normalizedRepoPath(record.rootPath, `${filePath}.rootPath`),
    branch: text(record.branch, `${filePath}.branch`),
    sourceCommit: commit(record.sourceCommit, `${filePath}.sourceCommit`),
    baseCommit: commit(record.baseCommit, `${filePath}.baseCommit`),
    phase,
    ...completion,
    recordedAt: date(record.recordedAt, `${filePath}.recordedAt`)
  };
}

export function parseMergeReplayNote(raw: string, filePath: string, noteTarget: string): MergeReplayNote {
  const parsed: unknown = JSON.parse(raw);
  const record = object(jsonValue(parsed, filePath), filePath);
  exactKeys(record, ['protocol', 'records'], filePath);
  if (record.protocol !== MERGE_REPLAY_PROTOCOL)
    throw new Error(`Expected ${filePath}.protocol ${MERGE_REPLAY_PROTOCOL}`);
  if (!Array.isArray(record.records) || record.records.length === 0)
    throw new Error(`Expected ${filePath}.records to be non-empty`);
  const records = record.records.map((entry, index) => parseRecord(entry, `${filePath}.records[${index}]`));
  if (records.some((entry) => entry.head !== noteTarget))
    throw new Error(`Merge replay note ${filePath} has a record for another head`);
  const ids = records.map((entry) => entry.recordId);
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate merge replay record identity in ${filePath}`);
  return { protocol: MERGE_REPLAY_PROTOCOL, records };
}
