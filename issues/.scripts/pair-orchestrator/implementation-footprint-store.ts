#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { FileLockRequest } from '../lifecycle';
import { normalizeRepoPath, withFileLock } from '../lifecycle';
import type { ImplementationFootprint } from './implementation-footprint';
import {
  IMPLEMENTATION_FOOTPRINT_DIRECTORY,
  parseImplementationFootprint,
  renderImplementationFootprint
} from './implementation-footprint';

export const IMPLEMENTATION_FOOTPRINT_FILE_NAME = 'footprint.json';

const FILE_STEM = IMPLEMENTATION_FOOTPRINT_FILE_NAME.replace(/\.json$/, '');

export function implementationFootprintDirectory(controlRoot: string): string {
  return path.join(controlRoot, ...IMPLEMENTATION_FOOTPRINT_DIRECTORY.split('/'));
}

// `:` is legal in a target key and illegal in a Windows path component, so a target owns a
// percent-encoded directory the same way its recovery packets and grounding manifests do.
export function implementationFootprintTargetDirectory(controlRoot: string, targetKey: string): string {
  if (targetKey.length === 0) throw new Error('Implementation footprint target key must be a non-empty string');
  return path.join(implementationFootprintDirectory(controlRoot), encodeURIComponent(targetKey));
}

export function implementationFootprintPath(controlRoot: string, targetKey: string): string {
  return path.join(implementationFootprintTargetDirectory(controlRoot, targetKey), IMPLEMENTATION_FOOTPRINT_FILE_NAME);
}

// What a target directory currently holds, without parsing it: a sweep must never depend on reading
// what it is about to remove.
export function implementationFootprintEntries(directory: string): readonly string[] {
  return fs.existsSync(path.join(directory, IMPLEMENTATION_FOOTPRINT_FILE_NAME)) ? [FILE_STEM] : [];
}

export function readImplementationFootprint(request: {
  controlRoot: string;
  targetKey: string;
}): ImplementationFootprint | undefined {
  const filePath = implementationFootprintPath(request.controlRoot, request.targetKey);
  if (!fs.existsSync(filePath)) return undefined;
  return parseImplementationFootprint(fs.readFileSync(filePath, 'utf8'), path.basename(filePath));
}

// Every footprint the control root currently holds, ordered by target key. This is the whole input
// the WIP guard needs about other issues, and it is a directory listing plus one small read per
// active target — no lifecycle command, no git.
export function listImplementationFootprints(controlRoot: string): readonly ImplementationFootprint[] {
  const directory = implementationFootprintDirectory(controlRoot);
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const filePath = path.join(directory, entry.name, IMPLEMENTATION_FOOTPRINT_FILE_NAME);
      return fs.existsSync(filePath)
        ? [parseImplementationFootprint(fs.readFileSync(filePath, 'utf8'), `${entry.name}/${entry.name}`)]
        : [];
    })
    .sort((left, right) => left.targetKey.localeCompare(right.targetKey));
}

export interface ImplementationFootprintClearResult {
  outcome: 'cleared' | 'absent';
  targetKey: string;
  removed: readonly string[];
}

// Per-target operational state, cleared where the recovery packets and grounding manifests are: the
// merge that removes the issue folder clears the target's directory, so a reused slug never inherits
// a predecessor's footprint and never queues behind its own ghost.
export function clearImplementationFootprint(request: {
  controlRoot: string;
  targetKey: string;
}): ImplementationFootprintClearResult {
  const directory = implementationFootprintTargetDirectory(request.controlRoot, request.targetKey);
  if (!fs.existsSync(directory)) return { outcome: 'absent', targetKey: request.targetKey, removed: [] };
  const removed = implementationFootprintEntries(directory);
  fs.rmSync(directory, { recursive: true, force: true });
  return { outcome: 'cleared', targetKey: request.targetKey, removed };
}

function footprintLockRequest(controlRoot: string, filePath: string): FileLockRequest {
  return {
    filePath,
    displayPath: normalizeRepoPath(path.relative(controlRoot, filePath)),
    purpose: 'implementation-footprint'
  };
}

export interface ImplementationFootprintWrite {
  outcome: 'recorded' | 'unchanged';
  footprint: ImplementationFootprint;
  filePath: string;
}

// Two writers share one record — the driver, which predicts from the plan, and the worktree-owning
// pass, which observes from the diff — so the write is serialized rather than merely atomic. It is
// idempotent by content apart from `recordedAt`: an unchanged derivation keeps the moment the
// footprint was first taken, which is what makes a per-iteration refresh free.
export function writeImplementationFootprint(request: {
  controlRoot: string;
  footprint: ImplementationFootprint;
}): ImplementationFootprintWrite {
  const filePath = implementationFootprintPath(request.controlRoot, request.footprint.targetKey);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return withFileLock(footprintLockRequest(request.controlRoot, filePath), () => {
    const existing = readImplementationFootprint({
      controlRoot: request.controlRoot,
      targetKey: request.footprint.targetKey
    });
    const observed = {
      ...request.footprint,
      ...(existing?.released === undefined ? {} : { released: existing.released })
    };
    if (
      existing !== undefined &&
      renderImplementationFootprint({ ...existing, recordedAt: observed.recordedAt }) ===
        renderImplementationFootprint(observed)
    )
      return { outcome: 'unchanged', footprint: existing, filePath };
    const temporaryPath = `${filePath}.write-${process.pid}`;
    fs.writeFileSync(temporaryPath, renderImplementationFootprint(observed), 'utf8');
    fs.renameSync(temporaryPath, filePath);
    return { outcome: 'recorded', footprint: observed, filePath };
  });
}

export type ImplementationFootprintReleaseResult =
  { outcome: 'released'; footprint: ImplementationFootprint } | { outcome: 'absent'; targetKey: string };

// The operator override. It is recorded on the footprint rather than deleting it, so the board still
// shows what the issue holds while nothing queues behind it, and every later refresh carries it
// forward.
export function releaseImplementationFootprint(request: {
  controlRoot: string;
  targetKey: string;
  now: string;
}): ImplementationFootprintReleaseResult {
  const existing = readImplementationFootprint({ controlRoot: request.controlRoot, targetKey: request.targetKey });
  if (existing === undefined) return { outcome: 'absent', targetKey: request.targetKey };
  const written = writeImplementationFootprint({
    controlRoot: request.controlRoot,
    footprint: { ...existing, released: 'operator-override', recordedAt: request.now }
  });
  return { outcome: 'released', footprint: written.footprint };
}
