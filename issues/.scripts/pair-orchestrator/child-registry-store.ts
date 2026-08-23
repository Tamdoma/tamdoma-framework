#!/usr/bin/env bun

import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { renameAtomicSync } from '../atomic-rename';
import type { ChildRegistryIdentity, ChildRegistryRecord } from './child-registry';
import {
  CHILD_REGISTRY_DIRECTORY,
  childRegistryIdentity,
  parseChildRegistryRecord,
  renderChildRegistryRecord
} from './child-registry';
import type { DriverRunStatusToken } from './driver-model';

export const CHILD_REGISTRY_RECORD_EXTENSION = '.json';

export function childRegistryDirectory(controlRoot: string): string {
  return path.join(controlRoot, ...CHILD_REGISTRY_DIRECTORY.split('/'));
}

// `:` is legal in a target key and illegal in a Windows path component, so a target owns a
// percent-encoded directory the same way its recovery packets do.
export function childRegistryTargetDirectory(controlRoot: string, targetKey: string): string {
  if (targetKey.length === 0) throw new Error('Child registry target key must be a non-empty string');
  return path.join(childRegistryDirectory(controlRoot), encodeURIComponent(targetKey));
}

// The identity string carries a full content hash and an arbitrary-length target key, so it is
// hashed into the file name rather than encoded into it: an encoded identity would push the record
// past the Windows path limit for a deeply nested control root. The record restates the identity
// verbatim, and the codec refuses a record whose identity disagrees with its own fields.
export function childRegistryRecordPath(controlRoot: string, identity: ChildRegistryIdentity): string {
  const digest = createHash('sha256').update(childRegistryIdentity(identity), 'utf8').digest('hex');
  return path.join(
    childRegistryTargetDirectory(controlRoot, identity.targetKey),
    `${digest}${CHILD_REGISTRY_RECORD_EXTENSION}`
  );
}

export function readChildRegistryRecord(request: {
  controlRoot: string;
  identity: ChildRegistryIdentity;
}): ChildRegistryRecord | undefined {
  const filePath = childRegistryRecordPath(request.controlRoot, request.identity);
  if (!fs.existsSync(filePath)) return undefined;
  return parseChildRegistryRecord(fs.readFileSync(filePath, 'utf8'), path.basename(filePath));
}

// Every record a target holds for one semantic step, oldest start first. The budget and the
// per-action counts are both per step, so this is the read both of them take.
export function readChildRegistryStepRecords(request: {
  controlRoot: string;
  targetKey: string;
  semanticStep: DriverRunStatusToken;
}): readonly ChildRegistryRecord[] {
  const directory = childRegistryTargetDirectory(request.controlRoot, request.targetKey);
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((entry) => entry.endsWith(CHILD_REGISTRY_RECORD_EXTENSION))
    .map((entry) => parseChildRegistryRecord(fs.readFileSync(path.join(directory, entry), 'utf8'), entry))
    .filter((record) => record.semanticStep === request.semanticStep)
    .sort(
      (left, right) => left.startedAt.localeCompare(right.startedAt) || left.identity.localeCompare(right.identity)
    );
}

// The identity digests a target directory currently holds. The file name is the digest, so this is
// everything a retention report can state about the residue without reading the records themselves —
// and a sweep must never depend on parsing what it is about to remove.
export function childRegistryRecordDigests(directory: string): readonly string[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((entry) => entry.endsWith(CHILD_REGISTRY_RECORD_EXTENSION))
    .map((entry) => entry.slice(0, -CHILD_REGISTRY_RECORD_EXTENSION.length))
    .sort();
}

export interface ChildRegistryClearResult {
  outcome: 'cleared' | 'absent';
  targetKey: string;
  removed: readonly string[];
}

// Records are per-target operational state and are consumed on the same path as recovery packets:
// the merge that removes the issue folder clears the target's directory, and reap clears the targets
// that were abandoned instead. A reused slug yields a different worktree fingerprint and therefore
// different identities, so what this prevents is unbounded residue rather than a false reuse.
export function clearChildRegistryRecords(request: {
  controlRoot: string;
  targetKey: string;
}): ChildRegistryClearResult {
  const directory = childRegistryTargetDirectory(request.controlRoot, request.targetKey);
  if (!fs.existsSync(directory)) return { outcome: 'absent', targetKey: request.targetKey, removed: [] };
  const removed = childRegistryRecordDigests(directory);
  fs.rmSync(directory, { recursive: true, force: true });
  return { outcome: 'cleared', targetKey: request.targetKey, removed };
}

// One record per identity and one writer per identity — the host that owns that child — so the
// write needs no lock, only atomicity against a concurrent reader.
export function writeChildRegistryRecord(request: { controlRoot: string; record: ChildRegistryRecord }): string {
  const filePath = childRegistryRecordPath(request.controlRoot, request.record);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs.writeFileSync(temporaryPath, renderChildRegistryRecord(request.record), 'utf8');
  renameAtomicSync(temporaryPath, filePath);
  return filePath;
}
