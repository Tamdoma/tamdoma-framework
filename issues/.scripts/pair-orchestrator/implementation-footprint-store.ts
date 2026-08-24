#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { renameAtomicSync } from '../atomic-rename';
import type { FileLockRequest, IssuesConfig } from '../lifecycle';
import { issueDir, normalizeRepoPath, parseArtifactTargetKey, seriesDir, withFileLock } from '../lifecycle';
import {
  AUTHORIZATION_LEDGER_PROTOCOL,
  PRE_SCOPE_AUTHORIZATION_SCOPE,
  appendAuthorizationEventSync,
  type AuthorizationEvent,
  type AuthorizationScope
} from './authorization-scope';
import { nodeRecoveryEvidenceEffects, observeBaseChangedFiles } from '../task-recovery';
import type { ImplementationFootprint } from './implementation-footprint';
import {
  IMPLEMENTATION_FOOTPRINT_DIRECTORY,
  deriveDiffFootprint,
  implementationFootprint,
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

// The merge drain clears successful targets, while repository reconciliation retires footprints
// whose lifecycle state is already gone. Both routes keep reused target names from inheriting ghosts.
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

export class ImplementationFootprintReconciliationError extends Error {
  override readonly cause: Error;

  constructor(message: string, cause: Error) {
    super(message, { cause });
    this.name = 'ImplementationFootprintReconciliationError';
    this.cause = cause;
  }
}

function footprintStatePath(controlRoot: string, config: IssuesConfig, targetKey: string): string {
  const target = parseArtifactTargetKey(targetKey);
  if (target === undefined)
    throw new Error(`Malformed implementation footprint target key ${JSON.stringify(targetKey)}`);
  return path.join(
    controlRoot,
    target.target === 'issue' ? issueDir(config, target.slug) : seriesDir(config, target.series),
    'state.yaml'
  );
}

function decodedFootprintTarget(directory: string, segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new ImplementationFootprintReconciliationError(
      `Cannot decode implementation footprint directory ${JSON.stringify({ directory, segment })}`,
      error
    );
  }
}

function reconcileFootprintEntry(request: {
  controlRoot: string;
  config: IssuesConfig;
  directory: string;
  segment: string;
}): readonly ImplementationFootprintClearResult[] {
  const targetKey = decodedFootprintTarget(request.directory, request.segment);
  let statePath: string;
  try {
    statePath = footprintStatePath(request.controlRoot, request.config, targetKey);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new ImplementationFootprintReconciliationError(
      `Cannot reconcile implementation footprint directory ${JSON.stringify({ directory: request.directory, segment: request.segment })}`,
      error
    );
  }
  try {
    fs.statSync(statePath);
    return [];
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      const cleared = clearImplementationFootprint({ controlRoot: request.controlRoot, targetKey });
      return cleared.outcome === 'cleared' ? [cleared] : [];
    }
    throw new ImplementationFootprintReconciliationError(
      `Cannot stat implementation footprint lifecycle state ${JSON.stringify({ targetKey, statePath })}`,
      error
    );
  }
}

export function reconcileImplementationFootprints(request: {
  controlRoot: string;
  config: IssuesConfig;
}): readonly ImplementationFootprintClearResult[] {
  const directory = implementationFootprintDirectory(request.controlRoot);
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => reconcileFootprintEntry({ ...request, directory, segment: entry.name }));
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

function persistImplementationFootprint(filePath: string, footprint: ImplementationFootprint): void {
  const temporaryPath = `${filePath}.write-${process.pid}`;
  fs.writeFileSync(temporaryPath, renderImplementationFootprint(footprint), 'utf8');
  renameAtomicSync(temporaryPath, filePath);
}

function footprintAuthorizationEnd(
  existing: ImplementationFootprint | undefined,
  next: ImplementationFootprint
): AuthorizationEvent | undefined {
  if (existing?.released === undefined) return undefined;
  const scope = existing.releaseScope ?? PRE_SCOPE_AUTHORIZATION_SCOPE;
  if (scope === 'once')
    return {
      protocol: AUTHORIZATION_LEDGER_PROTOCOL,
      event: 'consumed',
      primitive: 'footprint-override',
      targetKey: existing.targetKey,
      scope,
      phase: next.phase,
      recordedAt: next.recordedAt,
      note: 'footprint refresh restated the authorized write set'
    };
  if (scope === 'phase' && existing.releasePhase !== next.phase)
    return {
      protocol: AUTHORIZATION_LEDGER_PROTOCOL,
      event: 'expired',
      primitive: 'footprint-override',
      targetKey: existing.targetKey,
      scope,
      phase: next.phase,
      recordedAt: next.recordedAt,
      note: `phase moved to ${next.phase}`
    };
  return undefined;
}

function withoutFootprintAuthorization(footprint: ImplementationFootprint): ImplementationFootprint {
  return implementationFootprint({
    targetKey: footprint.targetKey,
    origin: footprint.origin,
    planFingerprint: footprint.planFingerprint,
    phase: footprint.phase,
    nextStep: footprint.nextStep,
    parked: footprint.parked,
    paths: footprint.paths,
    separations: footprint.separations,
    recordedAt: footprint.recordedAt
  });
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
    const next = withoutFootprintAuthorization(request.footprint);
    const authorizationEnd = footprintAuthorizationEnd(existing, next);
    // A `once` override is spent by the refresh that restates the owner's write set: the override
    // permitted the work that produced this refresh, so it does not survive into the next one.
    // Wider scopes carry forward, and a `phase` override carries the phase it was taken against.
    const carried =
      existing?.released === undefined || authorizationEnd !== undefined
        ? {}
        : {
            released: existing.released,
            ...(existing.releaseScope === undefined ? {} : { releaseScope: existing.releaseScope }),
            ...(existing.releasePhase === undefined ? {} : { releasePhase: existing.releasePhase })
          };
    const observed = { ...next, ...carried };
    if (
      existing !== undefined &&
      renderImplementationFootprint({ ...existing, recordedAt: observed.recordedAt }) ===
        renderImplementationFootprint(observed)
    )
      return { outcome: 'unchanged', footprint: existing, filePath };
    persistImplementationFootprint(filePath, observed);
    if (authorizationEnd !== undefined) appendAuthorizationEventSync(request.controlRoot, authorizationEnd);
    return { outcome: 'recorded', footprint: observed, filePath };
  });
}

// `previous` is carried out of the lock because only the pre-release record can answer which lanes
// this release actually freed: rebuilding it from the released one cannot tell a footprint that
// owned its clusters from one that was already released.
export type ImplementationFootprintReleaseResult =
  | { outcome: 'released'; footprint: ImplementationFootprint; previous: ImplementationFootprint }
  | { outcome: 'absent'; targetKey: string };

// The operator override is recorded on the footprint rather than deleting it, so the board still
// shows what the issue holds while nothing queues behind it. Refresh spends `once`, carries active
// wider scopes, and records either consumption or expiry in the authorization ledger.
export function releaseImplementationFootprint(request: {
  controlRoot: string;
  targetKey: string;
  scope: AuthorizationScope;
  now: string;
}): ImplementationFootprintReleaseResult {
  const filePath = implementationFootprintPath(request.controlRoot, request.targetKey);
  if (!fs.existsSync(filePath)) return { outcome: 'absent', targetKey: request.targetKey };
  return withFileLock(footprintLockRequest(request.controlRoot, filePath), () => {
    const existing = readImplementationFootprint({ controlRoot: request.controlRoot, targetKey: request.targetKey });
    if (existing === undefined) return { outcome: 'absent', targetKey: request.targetKey };
    const footprint = implementationFootprint({
      ...withoutFootprintAuthorization(existing),
      released: 'operator-override',
      releaseScope: request.scope,
      ...(request.scope === 'phase' ? { releasePhase: existing.phase } : {}),
      recordedAt: request.now
    });
    persistImplementationFootprint(filePath, footprint);
    return { outcome: 'released', footprint, previous: existing };
  });
}

export type ImplementationFootprintRevokeResult =
  { outcome: 'revoked'; footprint: ImplementationFootprint } | { outcome: 'inactive' | 'absent'; targetKey: string };

export function revokeImplementationFootprint(request: {
  controlRoot: string;
  targetKey: string;
  now: string;
}): ImplementationFootprintRevokeResult {
  const filePath = implementationFootprintPath(request.controlRoot, request.targetKey);
  if (!fs.existsSync(filePath)) return { outcome: 'absent', targetKey: request.targetKey };
  return withFileLock(footprintLockRequest(request.controlRoot, filePath), () => {
    const existing = readImplementationFootprint({ controlRoot: request.controlRoot, targetKey: request.targetKey });
    if (existing === undefined) return { outcome: 'absent', targetKey: request.targetKey };
    if (existing.released === undefined) return { outcome: 'inactive', targetKey: request.targetKey };
    const next = implementationFootprint({
      targetKey: existing.targetKey,
      origin: existing.origin,
      planFingerprint: existing.planFingerprint,
      phase: existing.phase,
      nextStep: existing.nextStep,
      parked: existing.parked,
      paths: existing.paths,
      separations: existing.separations,
      recordedAt: request.now
    });
    persistImplementationFootprint(filePath, next);
    appendAuthorizationEventSync(request.controlRoot, {
      protocol: AUTHORIZATION_LEDGER_PROTOCOL,
      event: 'revoked',
      primitive: 'footprint-override',
      targetKey: existing.targetKey,
      scope: existing.releaseScope ?? PRE_SCOPE_AUTHORIZATION_SCOPE,
      phase: existing.phase,
      recordedAt: request.now,
      note: 'footprint override revoked by operator'
    });
    return { outcome: 'revoked', footprint: next };
  });
}

// The write set an observed footprint records: everything this lane will land, taken against its
// merge base rather than its own HEAD.
//
// A HEAD-relative diff names only what is still uncommitted, so a lane that committed its work
// dropped those files out of its footprint and stopped contesting them while still owning every one
// of them at merge. Two live lanes reached committed, conflicting edits of
// `issue-master/session-registry-model.ts` that way with neither queued behind the other. The base
// is what the verification revision and the context packets already measure against, so this reads
// their inventory rather than introducing a second one.
export function observeFootprintPaths(request: { controlRoot: string; worktreePath: string }): readonly string[] {
  const { controlRoot, worktreePath } = request;
  return deriveDiffFootprint(
    observeBaseChangedFiles({
      controlRoot,
      worktreePath,
      headCommit: nodeRecoveryEvidenceEffects.headCommit(worktreePath)
    }).digests.map((digest) => digest.path)
  );
}
