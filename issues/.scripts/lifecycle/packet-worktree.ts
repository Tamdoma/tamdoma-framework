#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { PacketGitError, runPacketGit, tryPacketGit } from './packet-worktree-effects';
import { resolveWithinWriteRoot } from './write-root-guard';

export { PacketGitError, runPacketGit, tryPacketGit };
export type { PacketGitOutcome } from './packet-worktree-effects';

export const PACKET_SNAPSHOT_PROTOCOL = 'packet-snapshot/v1';
export const PACKET_RESTORE_RESULT_PROTOCOL = 'packet-restore-result/v1';

const SNAPSHOT_FIELDS = ['head', 'indexTree', 'worktreeTree'] as const;
const GIT_OBJECT_ID = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;

export type PacketSnapshotField = (typeof SNAPSHOT_FIELDS)[number];

export interface PacketSnapshot {
  protocol: typeof PACKET_SNAPSHOT_PROTOCOL;
  head: string;
  indexTree: string;
  worktreeTree: string;
}

export interface PacketSnapshotDiff {
  baselineTree: string;
  currentTree: string;
  changedFiles: readonly string[];
}

export type PacketSnapshotDiffResult = { kind: 'observed'; diff: PacketSnapshotDiff } | { kind: 'head-moved' };

export interface PacketRestoreInput {
  baseline: PacketSnapshot;
  attempt: PacketSnapshot;
}

export type PacketRestoreResult =
  | { protocol: typeof PACKET_RESTORE_RESULT_PROTOCOL; outcome: 'restored' }
  | {
      protocol: typeof PACKET_RESTORE_RESULT_PROTOCOL;
      outcome: 'mismatch';
      stage: 'precondition' | 'verification';
      field: PacketSnapshotField;
      expected: string;
      actual: string;
    };

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown, label: string): JsonRecord {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) return value as JsonRecord;
  throw new Error(`Expected ${label} to be an object`);
}

function assertFields(record: JsonRecord, fields: readonly string[], label: string): void {
  const unexpected = Object.keys(record).find((field) => !fields.includes(field));
  if (unexpected !== undefined)
    throw new Error(`Expected ${label} to carry only ${fields.join(', ')}, got ${unexpected}`);
  const missing = fields.find((field) => record[field] === undefined);
  if (missing !== undefined) throw new Error(`Expected ${label}.${missing} to be present`);
}

function parseSnapshot(value: unknown, label: string): PacketSnapshot {
  const record = asRecord(value, label);
  assertFields(record, ['protocol', ...SNAPSHOT_FIELDS], label);
  if (record.protocol !== PACKET_SNAPSHOT_PROTOCOL)
    throw new Error(`Expected ${label}.protocol to be ${PACKET_SNAPSHOT_PROTOCOL}, got ${String(record.protocol)}`);
  const values = SNAPSHOT_FIELDS.map((field) => {
    const value = record[field];
    if (typeof value !== 'string' || !GIT_OBJECT_ID.test(value))
      throw new Error(`Expected ${label}.${field} to be a Git object id`);
    return value;
  });
  return { protocol: PACKET_SNAPSHOT_PROTOCOL, head: values[0], indexTree: values[1], worktreeTree: values[2] };
}

export function parsePacketSnapshot(raw: string, label: string): PacketSnapshot {
  const parsed: unknown = JSON.parse(raw);
  return parseSnapshot(parsed, label);
}

export function parsePacketRestoreInput(raw: string, label: string): PacketRestoreInput {
  const parsed: unknown = JSON.parse(raw);
  const record = asRecord(parsed, label);
  assertFields(record, ['baseline', 'attempt'], label);
  return {
    baseline: parseSnapshot(record.baseline, `${label}.baseline`),
    attempt: parseSnapshot(record.attempt, `${label}.attempt`)
  };
}

function gitObjectId(worktreeRoot: string, args: readonly string[], env = process.env): string {
  return runPacketGit(worktreeRoot, args, { env }).toString('utf8').trim();
}

export function snapshotPacketWorktree(worktreeRoot: string): PacketSnapshot {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'packet-snapshot-'));
  const indexPath = path.join(temporaryRoot, 'snapshot.index');
  try {
    const alternateIndexEnvironment = { ...process.env, GIT_INDEX_FILE: indexPath };
    const head = gitObjectId(worktreeRoot, ['rev-parse', 'HEAD']);
    const indexTree = gitObjectId(worktreeRoot, ['write-tree']);
    runPacketGit(worktreeRoot, ['read-tree', 'HEAD'], { env: alternateIndexEnvironment });
    runPacketGit(worktreeRoot, ['add', '-A'], { env: alternateIndexEnvironment });
    const worktreeTree = gitObjectId(worktreeRoot, ['write-tree'], alternateIndexEnvironment);
    return { protocol: PACKET_SNAPSHOT_PROTOCOL, head, indexTree, worktreeTree };
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

export function diffPacketWorktreeFromSnapshot(
  worktreeRoot: string,
  baseline: PacketSnapshot
): PacketSnapshotDiffResult {
  const current = snapshotPacketWorktree(worktreeRoot);
  if (current.head !== baseline.head) return { kind: 'head-moved' };
  const changedFiles = runPacketGit(worktreeRoot, [
    'diff',
    '--no-renames',
    '--name-only',
    '-z',
    baseline.worktreeTree,
    current.worktreeTree
  ])
    .toString('utf8')
    .split('\0')
    .filter((entry) => entry.length > 0);
  return {
    kind: 'observed',
    diff: { baselineTree: baseline.worktreeTree, currentTree: current.worktreeTree, changedFiles }
  };
}

function firstMismatch(
  expected: PacketSnapshot,
  actual: PacketSnapshot,
  stage: 'precondition' | 'verification'
): PacketRestoreResult | undefined {
  const field = SNAPSHOT_FIELDS.find((candidate) => expected[candidate] !== actual[candidate]);
  return field === undefined
    ? undefined
    : {
        protocol: PACKET_RESTORE_RESULT_PROTOCOL,
        outcome: 'mismatch',
        stage,
        field,
        expected: expected[field],
        actual: actual[field]
      };
}

function removeReversePatchAdditions(worktreeRoot: string, attemptTree: string, baselineTree: string): void {
  const additions = runPacketGit(worktreeRoot, [
    'diff',
    '--no-renames',
    '--name-only',
    '--diff-filter=A',
    '-z',
    attemptTree,
    baselineTree
  ]);
  for (const relativePath of additions.toString('utf8').split('\0').filter(Boolean))
    removeWorktreePath(worktreeRoot, relativePath);
}

function removeWorktreePath(worktreeRoot: string, relativePath: string): void {
  const components = relativePath.split('/');
  let parent = worktreeRoot;
  for (const component of components.slice(0, -1)) {
    const candidate = path.join(parent, component);
    const stats = fs.lstatSync(candidate, { throwIfNoEntry: false });
    if (stats === undefined) return;
    if (stats.isSymbolicLink() || !stats.isDirectory()) return;
    parent = candidate;
  }
  fs.rmSync(
    resolveWithinWriteRoot(worktreeRoot, path.join(parent, components[components.length - 1]), 'packet-restore'),
    { recursive: true, force: true }
  );
}

export function restoreAndVerifyPacketWorktree(
  worktreeRoot: string,
  baseline: PacketSnapshot,
  attempt: PacketSnapshot
): PacketRestoreResult {
  const preconditionMismatch = firstMismatch(attempt, snapshotPacketWorktree(worktreeRoot), 'precondition');
  if (preconditionMismatch !== undefined) return preconditionMismatch;
  const reversePatch = runPacketGit(worktreeRoot, [
    'diff',
    '--no-renames',
    '--binary',
    attempt.worktreeTree,
    baseline.worktreeTree
  ]);
  removeReversePatchAdditions(worktreeRoot, attempt.worktreeTree, baseline.worktreeTree);
  if (reversePatch.length !== 0)
    runPacketGit(worktreeRoot, ['apply', '--binary', '--whitespace=nowarn'], { input: reversePatch });
  runPacketGit(worktreeRoot, ['reset', '--soft', baseline.head]);
  runPacketGit(worktreeRoot, ['read-tree', baseline.indexTree]);
  return (
    firstMismatch(baseline, snapshotPacketWorktree(worktreeRoot), 'verification') ?? {
      protocol: PACKET_RESTORE_RESULT_PROTOCOL,
      outcome: 'restored'
    }
  );
}
