#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { readConfig } from './config-state-codec';
import { writeFileAtomic, withFileLock } from './merge-status-reconciliation';
import { normalizeRepoPath } from './run-status-protocol';
import { resolveControlRoot } from './repository-discovery';
import { parseArtifactRegistryDocument, renderArtifactRegistryDocument } from './artifact-registry-codec';
import {
  ARTIFACT_REGISTRY_PROTOCOL,
  artifactIdentity,
  artifactRegistryFileName,
  artifactTargetKey,
  sameArtifactRecord,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type ArtifactTarget,
  type MergedCommitTerminalProof,
  type WorktreeArtifactRecord
} from './artifact-registry-model';
function normalizeAbsolutePath(value: string): string {
  return value.replace(/\\/g, '/');
}

export interface ArtifactMutationRequest {
  execRoot: string;
  target: ArtifactTarget;
  artifact: ArtifactRecord;
}

export interface ArtifactMutationResult {
  outcome: 'recorded' | 'retired' | 'unchanged' | 'absent';
  targetKey: string;
  artifact: ArtifactRecord;
  filePath: string;
}

export interface MergedWorktreeRetirementRequest {
  execRoot: string;
  target: ArtifactTarget;
  artifact: WorktreeArtifactRecord;
  proof: MergedCommitTerminalProof;
}

export function artifactRegistryDirectory(controlRoot: string): string {
  return path.join(controlRoot, 'issues', 'run', 'lifecycle');
}

export function artifactRegistryPath(controlRoot: string, target: ArtifactTarget): string {
  return path.join(artifactRegistryDirectory(controlRoot), artifactRegistryFileName(target));
}

function controlRootFor(execRoot: string): string {
  return resolveControlRoot(execRoot, readConfig(execRoot));
}

function registryEntry(filePath: string): { fileName: string; filePath: string } | undefined {
  const directory = path.dirname(filePath);
  if (!fs.existsSync(directory)) return undefined;
  const expected = path.basename(filePath);
  const matches = fs.readdirSync(directory).filter((name) => name.toLowerCase() === expected.toLowerCase());
  if (matches.length === 0) return undefined;
  if (matches.length !== 1)
    throw new Error(
      `Artifact registry filename aliases conflict ${JSON.stringify({ expected, matches: matches.sort() })}`
    );
  return { fileName: matches[0], filePath: path.join(directory, matches[0]) };
}

function readRegistryEntry(filePath: string): ArtifactRegistryDocument | undefined {
  const entry = registryEntry(filePath);
  return entry === undefined
    ? undefined
    : parseArtifactRegistryDocument(fs.readFileSync(entry.filePath, 'utf8'), entry.fileName);
}

export function readArtifactRegistry(execRoot: string, target: ArtifactTarget): ArtifactRegistryDocument | undefined {
  const filePath = artifactRegistryPath(controlRootFor(execRoot), target);
  return readRegistryEntry(filePath);
}

export function readAllArtifactRegistries(execRoot: string): ArtifactRegistryDocument[] {
  const directory = artifactRegistryDirectory(controlRootFor(execRoot));
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => parseArtifactRegistryDocument(fs.readFileSync(path.join(directory, name), 'utf8'), name));
}

function documentFor(
  target: ArtifactTarget,
  artifacts: ArtifactRecord[],
  terminalProof?: MergedCommitTerminalProof
): ArtifactRegistryDocument {
  return {
    protocol: ARTIFACT_REGISTRY_PROTOCOL,
    target,
    targetKey: artifactTargetKey(target),
    artifacts,
    ...(terminalProof === undefined ? {} : { terminalProof })
  };
}

export function recordArtifact(request: ArtifactMutationRequest): ArtifactMutationResult {
  const controlRoot = controlRootFor(request.execRoot);
  const filePath = artifactRegistryPath(controlRoot, request.target);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return withFileLock(
    { filePath, displayPath: normalizeRepoPath(path.relative(controlRoot, filePath)), purpose: 'artifact-registry' },
    () => {
      const current = readRegistryEntry(filePath) ?? documentFor(request.target, []);
      const existing = current.artifacts.find(
        (artifact) => artifactIdentity(artifact) === artifactIdentity(request.artifact)
      );
      if (existing !== undefined) {
        if (!sameArtifactRecord(existing, request.artifact)) {
          throw new Error(
            `Artifact identity conflict ${JSON.stringify({ target: current.targetKey, filePath: normalizeAbsolutePath(filePath), existing, requested: request.artifact })}`
          );
        }
        return {
          outcome: 'unchanged',
          targetKey: current.targetKey,
          artifact: request.artifact,
          filePath: normalizeAbsolutePath(filePath)
        };
      }
      writeFileAtomic(
        filePath,
        renderArtifactRegistryDocument(
          documentFor(request.target, [...current.artifacts, request.artifact], current.terminalProof)
        )
      );
      return {
        outcome: 'recorded',
        targetKey: current.targetKey,
        artifact: request.artifact,
        filePath: normalizeAbsolutePath(filePath)
      };
    }
  );
}

type ArtifactRetirement =
  | { kind: 'ordinary'; request: ArtifactMutationRequest }
  | { kind: 'merged-worktree'; request: MergedWorktreeRetirementRequest };

function retirementTerminalProof(
  retirement: ArtifactRetirement,
  current: ArtifactRegistryDocument,
  filePath: string
): MergedCommitTerminalProof | undefined {
  if (retirement.kind === 'ordinary') return current.terminalProof;
  const requested = retirement.request.proof;
  if (
    current.terminalProof !== undefined &&
    (current.terminalProof.kind !== requested.kind || current.terminalProof.commit !== requested.commit)
  )
    throw new Error(
      `Artifact terminal proof conflict ${JSON.stringify({ target: current.targetKey, filePath: normalizeAbsolutePath(filePath), existing: current.terminalProof, requested })}`
    );
  return requested;
}

function retireRegistryArtifact(retirement: ArtifactRetirement): ArtifactMutationResult {
  const request = retirement.request;
  const controlRoot = controlRootFor(request.execRoot);
  const filePath = artifactRegistryPath(controlRoot, request.target);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return withFileLock(
    { filePath, displayPath: normalizeRepoPath(path.relative(controlRoot, filePath)), purpose: 'artifact-registry' },
    () => {
      const current = readRegistryEntry(filePath);
      if (current === undefined)
        return {
          outcome: 'absent',
          targetKey: artifactTargetKey(request.target),
          artifact: request.artifact,
          filePath: normalizeAbsolutePath(filePath)
        };
      const existing = current.artifacts.find(
        (artifact) => artifactIdentity(artifact) === artifactIdentity(request.artifact)
      );
      if (existing === undefined)
        return {
          outcome: 'absent',
          targetKey: current.targetKey,
          artifact: request.artifact,
          filePath: normalizeAbsolutePath(filePath)
        };
      if (!sameArtifactRecord(existing, request.artifact))
        throw new Error(
          `Artifact retirement conflict ${JSON.stringify({ target: current.targetKey, filePath: normalizeAbsolutePath(filePath), existing, requested: request.artifact })}`
        );
      const terminalProof = retirementTerminalProof(retirement, current, filePath);
      const artifacts = current.artifacts.filter(
        (artifact) => artifactIdentity(artifact) !== artifactIdentity(request.artifact)
      );
      if (artifacts.length === 0) fs.unlinkSync(filePath);
      else
        writeFileAtomic(
          filePath,
          renderArtifactRegistryDocument(documentFor(request.target, artifacts, terminalProof))
        );
      return {
        outcome: 'retired',
        targetKey: current.targetKey,
        artifact: request.artifact,
        filePath: normalizeAbsolutePath(filePath)
      };
    }
  );
}

export function retireArtifact(request: ArtifactMutationRequest): ArtifactMutationResult {
  return retireRegistryArtifact({ kind: 'ordinary', request });
}

export function retireMergedWorktreeArtifact(request: MergedWorktreeRetirementRequest): ArtifactMutationResult {
  return retireRegistryArtifact({ kind: 'merged-worktree', request });
}
