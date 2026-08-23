#!/usr/bin/env bun

import * as path from 'path';
import { artifactTargetKey, parseArtifactTargetKey, type ArtifactTarget } from '../lifecycle';
import { DRILL_MUTATIONS, type DrillMutation } from './drill-model';

export const DRILL_MANIFEST_PROTOCOL = 'drill-manifest/v1' as const;
export const DRILL_MANIFEST_FILE_NAME = 'manifest.json' as const;

export const DRILL_REVIEW_STATES = ['awaiting-review', 'complete'] as const;
export type DrillReviewState = (typeof DRILL_REVIEW_STATES)[number];

export interface DrillMutationSite {
  path: string;
  startLine: number;
  endLine: number;
  fingerprint: string;
}

export interface DrillManifestSource {
  targetKey: string;
  rootPath: string;
  branch: string;
  commit: string;
  base: string;
  head: string;
  patchSha256: string;
}

export interface DrillManifest {
  protocol: typeof DRILL_MANIFEST_PROTOCOL;
  target: ArtifactTarget;
  targetKey: string;
  source: DrillManifestSource;
  mutation: DrillMutation;
  control: boolean;
  worktreePath: string;
  worktreeBranch: string;
  mutationSite: DrillMutationSite;
  packetDigest: string;
  verificationPath: string;
  reviewState: DrillReviewState;
  createdAt: string;
}

type JsonValue = string | number | boolean | null | JsonValue[] | { readonly [key: string]: JsonValue };
type JsonObject = { readonly [key: string]: JsonValue };

function object(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`Expected ${field} object`);
  return value;
}

function jsonValue(value: unknown, field: string): JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value;
  if (Array.isArray(value)) return value.map((entry, index) => jsonValue(entry, `${field}[${index}]`));
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, jsonValue(entry, `${field}.${key}`)]));
  }
  throw new Error(`Expected ${field} JSON value`);
}

function exactKeys(record: JsonObject, keys: readonly string[], field: string): void {
  const actual = Object.keys(record).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    throw new Error(`Unexpected keys in ${field}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function string(value: JsonValue | undefined, field: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`Expected ${field} non-empty string`);
  return value;
}

function pathValue(value: JsonValue | undefined, field: string): string {
  const candidate = string(value, field).replace(/\\/g, '/');
  if (candidate.startsWith('/') || path.posix.normalize(candidate) !== candidate || candidate.split('/').includes('..'))
    throw new Error(`Expected ${field} normalized repo path`);
  return candidate;
}

function commit(value: JsonValue | undefined, field: string): string {
  const candidate = string(value, field).toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(candidate)) throw new Error(`Expected ${field} full commit`);
  return candidate;
}

function digest(value: JsonValue | undefined, field: string): string {
  const candidate = string(value, field).toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(candidate)) throw new Error(`Expected ${field} sha256 digest`);
  return candidate;
}

function integer(value: JsonValue | undefined, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1)
    throw new Error(`Expected ${field} positive integer`);
  return value;
}

function boolean(value: JsonValue | undefined, field: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`Expected ${field} boolean`);
  return value;
}

function date(value: JsonValue | undefined, field: string): string {
  const candidate = string(value, field);
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(candidate) ||
    Number.isNaN(Date.parse(candidate))
  )
    throw new Error(`Expected ${field} ISO date`);
  return candidate;
}

function mutation(value: JsonValue | undefined, field: string): DrillMutation {
  const candidate = string(value, field);
  if (!DRILL_MUTATIONS.includes(candidate as DrillMutation)) throw new Error(`Expected ${field} closed mutation`);
  return candidate as DrillMutation;
}

function target(value: JsonValue | undefined, field: string): ArtifactTarget {
  const record = object(value ?? null, field);
  if (typeof record.target === 'string' && record.target === 'issue') {
    exactKeys(record, ['target', 'slug'], field);
    return { target: 'issue', slug: string(record.slug, `${field}.slug`) };
  }
  if (typeof record.target === 'string' && record.target === 'series') {
    exactKeys(record, ['target', 'series', 'leaf'], field);
    return {
      target: 'series',
      series: string(record.series, `${field}.series`),
      leaf: string(record.leaf, `${field}.leaf`)
    };
  }
  throw new Error(`Expected ${field}.target issue or series`);
}

function parseSource(value: JsonValue | undefined, field: string): DrillManifestSource {
  const record = object(value ?? null, field);
  exactKeys(record, ['targetKey', 'rootPath', 'branch', 'commit', 'base', 'head', 'patchSha256'], field);
  const targetKey = string(record.targetKey, `${field}.targetKey`);
  const parsedTargetKey = parseArtifactTargetKey(targetKey);
  if (parsedTargetKey === undefined || artifactTargetKey(parsedTargetKey) !== targetKey)
    throw new Error(`Expected ${field}.targetKey canonical artifact target`);
  return {
    targetKey,
    rootPath: pathValue(record.rootPath, `${field}.rootPath`),
    branch: string(record.branch, `${field}.branch`),
    commit: commit(record.commit, `${field}.commit`),
    base: commit(record.base, `${field}.base`),
    head: commit(record.head, `${field}.head`),
    patchSha256: digest(record.patchSha256, `${field}.patchSha256`)
  };
}

function parseSite(value: JsonValue | undefined, field: string): DrillMutationSite {
  const record = object(value ?? null, field);
  exactKeys(record, ['path', 'startLine', 'endLine', 'fingerprint'], field);
  const startLine = integer(record.startLine, `${field}.startLine`);
  const endLine = integer(record.endLine, `${field}.endLine`);
  if (endLine < startLine) throw new Error(`Expected ${field}.endLine after startLine`);
  return {
    path: pathValue(record.path, `${field}.path`),
    startLine,
    endLine,
    fingerprint: digest(record.fingerprint, `${field}.fingerprint`)
  };
}

export function parseDrillManifest(raw: string, filePath: string): DrillManifest {
  const parsed: unknown = JSON.parse(raw);
  const record = object(jsonValue(parsed, filePath), filePath);
  exactKeys(
    record,
    [
      'protocol',
      'target',
      'targetKey',
      'source',
      'mutation',
      'control',
      'worktreePath',
      'worktreeBranch',
      'mutationSite',
      'packetDigest',
      'verificationPath',
      'reviewState',
      'createdAt'
    ],
    filePath
  );
  const parsedTarget = target(record.target, `${filePath}.target`);
  const targetKey = string(record.targetKey, `${filePath}.targetKey`);
  if (artifactTargetKey(parsedTarget) !== targetKey) throw new Error(`Expected ${filePath}.targetKey to match target`);
  const source = parseSource(record.source, `${filePath}.source`);
  const reviewState = string(record.reviewState, `${filePath}.reviewState`);
  if (!DRILL_REVIEW_STATES.includes(reviewState as DrillReviewState))
    throw new Error(`Expected ${filePath}.reviewState closed`);
  const protocol = string(record.protocol, `${filePath}.protocol`);
  if (protocol !== DRILL_MANIFEST_PROTOCOL) throw new Error(`Expected ${filePath}.protocol ${DRILL_MANIFEST_PROTOCOL}`);
  return {
    protocol,
    target: parsedTarget,
    targetKey,
    source,
    mutation: mutation(record.mutation, `${filePath}.mutation`),
    control: boolean(record.control, `${filePath}.control`),
    worktreePath: pathValue(record.worktreePath, `${filePath}.worktreePath`),
    worktreeBranch: string(record.worktreeBranch, `${filePath}.worktreeBranch`),
    mutationSite: parseSite(record.mutationSite, `${filePath}.mutationSite`),
    packetDigest: digest(record.packetDigest, `${filePath}.packetDigest`),
    verificationPath: pathValue(record.verificationPath, `${filePath}.verificationPath`),
    reviewState: reviewState as DrillReviewState,
    createdAt: date(record.createdAt, `${filePath}.createdAt`)
  };
}

export function renderDrillManifest(manifest: DrillManifest): string {
  if (manifest.protocol !== DRILL_MANIFEST_PROTOCOL) throw new Error('Cannot render unknown drill manifest protocol');
  const target =
    manifest.target.target === 'issue'
      ? { target: 'issue' as const, slug: manifest.target.slug }
      : { target: 'series' as const, series: manifest.target.series, leaf: manifest.target.leaf };
  const rendered = `${JSON.stringify(
    {
      protocol: manifest.protocol,
      target,
      targetKey: manifest.targetKey,
      source: {
        targetKey: manifest.source.targetKey,
        rootPath: manifest.source.rootPath,
        branch: manifest.source.branch,
        commit: manifest.source.commit,
        base: manifest.source.base,
        head: manifest.source.head,
        patchSha256: manifest.source.patchSha256
      },
      mutation: manifest.mutation,
      control: manifest.control,
      worktreePath: manifest.worktreePath,
      worktreeBranch: manifest.worktreeBranch,
      mutationSite: {
        path: manifest.mutationSite.path,
        startLine: manifest.mutationSite.startLine,
        endLine: manifest.mutationSite.endLine,
        fingerprint: manifest.mutationSite.fingerprint
      },
      packetDigest: manifest.packetDigest,
      verificationPath: manifest.verificationPath,
      reviewState: manifest.reviewState,
      createdAt: manifest.createdAt
    },
    null,
    2
  )}\n`;
  parseDrillManifest(rendered, 'rendered drill manifest');
  return rendered;
}
