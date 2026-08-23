#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import {
  artifactTargetKey,
  readArtifactRegistry,
  retireArtifact,
  type ArtifactRecord,
  type ArtifactTarget
} from '../lifecycle';
import { clearGroundingManifests } from '../lifecycle';
import { clearVerificationLedger } from '../verification';
import { clearChildRegistryRecords, clearImplementationFootprint } from '../pair-orchestrator';
import { clearTaskRecoveryPackets } from '../task-recovery';
import { clearDrillResults, clearDrillShadowTarget } from './drill-store';
import { artifactLive, indexHerdrSnapshot } from '../reap/reap-evidence';
import { parseReapHerdrSnapshot } from '../reap/reap-effects';
import {
  deleteCleanupBranch,
  inspectCleanupBranch,
  readCleanupHerdrSnapshot,
  readCleanupWorktreeList,
  removeCleanupWorktree,
  runCleanupHerdrCommand
} from './drill-effects';

function targetForSlug(slug: string): Extract<ArtifactTarget, { target: 'issue' }> {
  return { target: 'issue', slug };
}

function failure(label: string, error: unknown): Error {
  const cause = error instanceof Error ? error : new Error(String(error));
  return new Error(`Shadow cleanup ${label} failed: ${cause.message}`, { cause });
}

function attempt(errors: Error[], label: string, action: () => void): boolean {
  try {
    action();
    return true;
  } catch (error) {
    errors.push(failure(label, error));
    return false;
  }
}

function registeredWorktree(controlRoot: string, worktreePath: string): boolean {
  const listing = readCleanupWorktreeList(controlRoot);
  return listing
    .split(/\r?\n/)
    .filter((line) => line.startsWith('worktree '))
    .map((line) => path.resolve(line.slice('worktree '.length).trim()))
    .includes(path.resolve(worktreePath));
}

function removeRegisteredWorktree(controlRoot: string, worktreePath: string): void {
  if (!registeredWorktree(controlRoot, worktreePath)) return;
  removeCleanupWorktree(controlRoot, worktreePath);
}

function deleteBranchIfPresent(controlRoot: string, branch: string): void {
  const branchStatus = inspectCleanupBranch(controlRoot, branch);
  if (branchStatus.status === 0) {
    deleteCleanupBranch(controlRoot, branch);
    return;
  }
  if (branchStatus.status !== 1) throw new Error(`Unable to inspect branch ${branch}`);
}

function herdrCommand(args: readonly string[], controlRoot: string): void {
  const result = runCleanupHerdrCommand(controlRoot, args);
  if (result.status !== 0)
    throw new Error(
      `Herdr cleanup command failed ${JSON.stringify({ args, status: result.status, signal: result.signal, stdout: result.stdout ?? '', stderr: result.stderr ?? '' })}`
    );
}

function herdrSnapshot(controlRoot: string): ReturnType<typeof indexHerdrSnapshot> {
  const workspaceId = process.env.HERDR_WORKSPACE_ID;
  if (workspaceId === undefined || workspaceId.trim().length === 0)
    throw new Error('Shadow cleanup requires HERDR_WORKSPACE_ID to verify enrollment artifact absence');
  const result = readCleanupHerdrSnapshot(controlRoot);
  if (result.status !== 0)
    throw new Error(
      `Herdr cleanup snapshot failed ${JSON.stringify({ status: result.status, signal: result.signal, stdout: result.stdout ?? '', stderr: result.stderr ?? '' })}`
    );
  return indexHerdrSnapshot(parseReapHerdrSnapshot(result.stdout), workspaceId);
}

export interface ShadowCleanupOperations {
  removeRegisteredWorktree(controlRoot: string, worktreePath: string): void;
  removeDirectory(worktreePath: string): void;
  deleteBranch(controlRoot: string, branch: string): void;
  closeTab(controlRoot: string, tabId: string): void;
  readHerdr(controlRoot: string): ReturnType<typeof indexHerdrSnapshot>;
}

const DEFAULT_SHADOW_CLEANUP_OPERATIONS: ShadowCleanupOperations = {
  removeRegisteredWorktree,
  removeDirectory: (worktreePath) => {
    if (fs.existsSync(worktreePath)) fs.rmSync(worktreePath, { recursive: true, force: true });
  },
  deleteBranch: deleteBranchIfPresent,
  closeTab: (controlRoot, tabId) => herdrCommand(['tab', 'close', tabId], controlRoot),
  readHerdr: herdrSnapshot
};

interface EnrollmentCleanupRequest {
  controlRoot: string;
  target: ArtifactTarget;
  artifacts: readonly ArtifactRecord[];
  errors: Error[];
  operations: ShadowCleanupOperations;
}

function enrollmentArtifacts(request: EnrollmentCleanupRequest): boolean {
  const { controlRoot, target, artifacts, errors, operations } = request;
  const herdrArtifacts = artifacts.filter((artifact) => artifact.kind !== 'worktree');
  if (herdrArtifacts.length === 0) return true;
  const before = errors.length;
  for (const artifact of herdrArtifacts.filter((candidate) => candidate.kind === 'tab'))
    attempt(errors, `tab ${artifact.tabId}`, () => operations.closeTab(controlRoot, artifact.tabId));
  let observed: ReturnType<typeof indexHerdrSnapshot> | undefined;
  if (
    attempt(errors, 'enrollment postcondition read', () => {
      observed = operations.readHerdr(controlRoot);
    })
  ) {
    const worktrees = new Set<string>();
    if (observed !== undefined)
      for (const artifact of herdrArtifacts)
        if (artifactLive(artifact, worktrees, observed))
          errors.push(
            failure(
              `enrollment artifact ${artifact.kind}`,
              new Error(`recorded artifact remains live for ${JSON.stringify({ target, artifact })}`)
            )
          );
  }
  return errors.length === before;
}

interface ShadowCleanupRequest {
  controlRoot: string;
  slug: string;
  worktreePath: string;
  branch: string;
  injectedOperations?: Partial<ShadowCleanupOperations>;
}

interface CleanupRegistryRead {
  readable: boolean;
  artifacts: readonly ArtifactRecord[];
}

function readCleanupRegistry(controlRoot: string, target: ArtifactTarget, errors: Error[]): CleanupRegistryRead {
  let initial: ReturnType<typeof readArtifactRegistry> | undefined;
  attempt(errors, 'artifact registry read', () => {
    initial = readArtifactRegistry(controlRoot, target);
  });
  let current: ReturnType<typeof readArtifactRegistry> | undefined;
  if (
    !attempt(errors, 'enrollment artifact registry read', () => {
      current = readArtifactRegistry(controlRoot, target);
    })
  )
    return { readable: false, artifacts: initial?.artifacts ?? [] };
  return { readable: true, artifacts: current?.artifacts ?? initial?.artifacts ?? [] };
}

function clearShadowStores(controlRoot: string, target: ArtifactTarget, errors: Error[]): void {
  const targetKey = artifactTargetKey(target);
  attempt(errors, 'verification ledger', () => clearVerificationLedger({ controlRoot, targetKey }));
  attempt(errors, 'drill results', () => clearDrillResults({ controlRoot, targetKey }));
  attempt(errors, 'task-recovery store', () => clearTaskRecoveryPackets({ controlRoot, targetKey }));
  attempt(errors, 'child registry', () => clearChildRegistryRecords({ controlRoot, targetKey }));
  attempt(errors, 'implementation footprint', () => clearImplementationFootprint({ controlRoot, targetKey }));
  attempt(errors, 'grounding manifests', () => clearGroundingManifests({ controlRoot, targetKey }));
}

function retireCleanupArtifacts(controlRoot: string, target: ArtifactTarget, errors: Error[]): void {
  let finalRegistry: ReturnType<typeof readArtifactRegistry> | undefined;
  if (
    !attempt(errors, 'final artifact registry read', () => {
      finalRegistry = readArtifactRegistry(controlRoot, target);
    })
  )
    return;
  for (const artifact of finalRegistry?.artifacts ?? [])
    attempt(errors, `artifact retirement ${artifact.kind}`, () =>
      retireArtifact({ execRoot: controlRoot, target, artifact })
    );
}

export function cleanupFailedShadow(request: ShadowCleanupRequest): readonly Error[] {
  const { controlRoot, slug, worktreePath, branch, injectedOperations = {} } = request;
  const errors: Error[] = [];
  const target = targetForSlug(slug);
  const operations: ShadowCleanupOperations = { ...DEFAULT_SHADOW_CLEANUP_OPERATIONS, ...injectedOperations };
  const registry = readCleanupRegistry(controlRoot, target, errors);
  if (!registry.readable) return errors;
  const worktreeRemoved = attempt(errors, 'registered worktree removal', () => {
    operations.removeRegisteredWorktree(controlRoot, worktreePath);
  });
  const directoryRemoved = attempt(errors, 'worktree directory removal', () => {
    operations.removeDirectory(worktreePath);
  });
  const branchRemoved = attempt(errors, 'branch deletion', () => {
    operations.deleteBranch(controlRoot, branch);
  });
  const enrollmentClean = enrollmentArtifacts({
    controlRoot,
    target,
    artifacts: registry.artifacts,
    errors,
    operations
  });
  const gitClean = worktreeRemoved && directoryRemoved && branchRemoved;
  if (!gitClean || !enrollmentClean) return errors;
  clearShadowStores(controlRoot, target, errors);
  if (errors.length !== 0) return errors;
  attempt(errors, 'issue state, plan, pair, and seed', () => clearDrillShadowTarget(controlRoot, target));
  if (errors.length !== 0) return errors;
  retireCleanupArtifacts(controlRoot, target, errors);
  return errors;
}
