#!/usr/bin/env bun

import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { BoundaryParseError } from '../lifecycle/boundary-error';
import { collapsePayloadMirrors } from '../lifecycle/payload-mirror-inventory';
import type { TaskRecoveryEvidence } from './recovery-model';
import { readRecoveryGitText, runRecoveryGitOutput } from './recovery-effects';

// One definition of "which worktree state is this evidence about". Chunks 06, 13, and 17 consume
// this exact function through the `task-recovery.ts` facade rather than restating the hash, so a
// spawn identity, a context packet, and a verification-ledger entry all agree on the same revision.
export const DIFF_FINGERPRINT_ALGORITHM = 'sha256';

export const ABSENT_CONTENT_DIGEST = 'absent';

const NUL = String.fromCharCode(0);

export interface ChangedFileDigest {
  path: string;
  contentHash: string;
}

export interface BaseChangedFilesObservation {
  baseCommit: string;
  digests: readonly ChangedFileDigest[];
}

export function contentDigest(bytes: Buffer): string {
  return `${DIFF_FINGERPRINT_ALGORITHM}:${createHash(DIFF_FINGERPRINT_ALGORITHM).update(bytes).digest('hex')}`;
}

// A grounding anchor may name a directory surface (a deploy tree, a payload root). Its digest is
// the sorted entry listing: the anchor flags a reopen when the tree's membership changes, without
// the recursive read a content hash would need.
export function pathContentDigest(absolutePath: string): string {
  if (!fs.existsSync(absolutePath)) return ABSENT_CONTENT_DIGEST;
  return fs.statSync(absolutePath).isDirectory()
    ? contentDigest(Buffer.from(JSON.stringify(fs.readdirSync(absolutePath).sort()), 'utf8'))
    : contentDigest(fs.readFileSync(absolutePath));
}

// Ordered by path so the fingerprint is a property of the worktree state, not of the order git
// happened to report it in. A file git no longer reports is simply not in the list; a reported file
// that no longer exists on disk (a deletion) contributes the absent sentinel.
export function diffFingerprint(digests: readonly ChangedFileDigest[]): string {
  // JSON rather than a delimiter join: a repository path may legally contain any byte except NUL,
  // including whichever separator a hand-rolled canonical form would rely on.
  const canonical = JSON.stringify(
    [...digests]
      .sort((left, right) => left.path.localeCompare(right.path))
      .map((digest) => [digest.path, digest.contentHash])
  );
  return `${DIFF_FINGERPRINT_ALGORITHM}:${createHash(DIFF_FINGERPRINT_ALGORITHM).update(canonical, 'utf8').digest('hex')}`;
}

// Declared structurally rather than reusing the pair driver's `HostEffects`: chunk 06 makes the
// driver a consumer of this domain, so a dependency in the other direction would close a cycle.
export interface RecoveryEvidenceEffects {
  listChangedPaths(worktreePath: string): readonly string[];
  readFileBytes(filePath: string): Buffer | undefined;
  headCommit(worktreePath: string): string;
  now(): string;
}

export function observeChangedFiles(request: {
  worktreePath: string;
  effects: RecoveryEvidenceEffects;
}): readonly ChangedFileDigest[] {
  return [...new Set(request.effects.listChangedPaths(request.worktreePath))]
    .sort((left, right) => left.localeCompare(right))
    .map((repoPath) => {
      const bytes = request.effects.readFileBytes(path.join(request.worktreePath, repoPath));
      return { path: repoPath, contentHash: bytes === undefined ? ABSENT_CONTENT_DIGEST : contentDigest(bytes) };
    });
}

export function observeRecoveryEvidence(request: {
  worktreePath: string;
  planPath: string;
  effects: RecoveryEvidenceEffects;
}): TaskRecoveryEvidence {
  const digests = observeChangedFiles(request);
  const planBytes = request.effects.readFileBytes(path.join(request.worktreePath, request.planPath));
  if (planBytes === undefined)
    throw new BoundaryParseError('task-recovery', request.planPath, 'implementation plan is absent in the worktree');
  const digestByPath = new Map(digests.map((digest) => [digest.path, digest.contentHash]));
  const changedFiles = collapsePayloadMirrors({
    changedFiles: digests.map((digest) => digest.path),
    contentDigest: (repoPath) => {
      const observed = digestByPath.get(repoPath);
      if (observed !== undefined) return observed === ABSENT_CONTENT_DIGEST ? undefined : observed;
      const bytes = request.effects.readFileBytes(path.join(request.worktreePath, repoPath));
      return bytes === undefined ? undefined : contentDigest(bytes);
    }
  }).changedFiles;
  return {
    planHash: contentDigest(planBytes),
    diffFingerprint: diffFingerprint(digests),
    observedHead: request.effects.headCommit(request.worktreePath),
    changedFiles,
    updatedAt: request.effects.now()
  };
}

function gitText(worktreePath: string, args: readonly string[]): string {
  return readRecoveryGitText(worktreePath, args);
}

// `-z` output is NUL-terminated, so the trailing empty element is dropped rather than parsed.
function nulSeparated(raw: string): readonly string[] {
  return raw.split(NUL).filter((entry) => entry.length > 0);
}

function gitOutput(cwd: string, args: readonly string[]): string {
  const command = ['-C', cwd, ...args];
  const result = runRecoveryGitOutput(cwd, args);
  if (result.status !== 0) {
    throw new Error(
      `Git command failed: git ${command.join(' ')}; status ${String(result.status)}; stderr ${JSON.stringify(result.stderr)}`
    );
  }
  return result.stdout;
}

export function observeBaseChangedFiles(request: {
  controlRoot: string;
  worktreePath: string;
  headCommit: string;
}): BaseChangedFilesObservation {
  const baseCommit = gitOutput(request.controlRoot, ['merge-base', 'HEAD', request.headCommit]).trim();
  const changedPaths = [
    ...nulSeparated(gitOutput(request.worktreePath, ['diff', '--name-only', '-z', baseCommit, '--'])),
    ...nulSeparated(gitOutput(request.worktreePath, ['ls-files', '-z', '--others', '--exclude-standard']))
  ];
  return {
    baseCommit,
    digests: observeChangedFiles({
      worktreePath: request.worktreePath,
      effects: { ...nodeRecoveryEvidenceEffects, listChangedPaths: () => changedPaths }
    })
  };
}

export const nodeRecoveryEvidenceEffects: RecoveryEvidenceEffects = {
  // Tracked changes against HEAD plus untracked-but-not-ignored files: together the exact set an
  // interrupted implementer would otherwise have to rediscover from the worktree.
  listChangedPaths: (worktreePath) => [
    ...nulSeparated(gitText(worktreePath, ['diff', '--name-only', '-z', 'HEAD', '--'])),
    ...nulSeparated(gitText(worktreePath, ['ls-files', '-z', '--others', '--exclude-standard']))
  ],
  readFileBytes: (filePath) => (fs.existsSync(filePath) ? fs.readFileSync(filePath) : undefined),
  headCommit: (worktreePath) => {
    const head = gitText(worktreePath, ['rev-parse', 'HEAD']).trim();
    if (!/^[0-9a-f]{40}$/i.test(head))
      throw new BoundaryParseError('task-recovery', 'git rev-parse HEAD', `invalid HEAD ${JSON.stringify(head)}`);
    return head;
  },
  now: () => new Date().toISOString()
};
