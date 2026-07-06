#!/usr/bin/env bun

import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { ChangelogHalt, haltCodes } from './lib/halt-codes';
import { normalizeRepoPath, readHandoff, resolveWorkspacePath, resolveWorkspaceRoot, toRepoPath, uniqueSorted, type ChangeClaim, type HandoffEnvelope, type ProofResult } from './lib/types';

export function reconcileProof(handoff: HandoffEnvelope): ProofResult {
  const workspaceRoot = resolveWorkspaceRoot(handoff.inputs.workspace_root);
  const proofSource = handoff.inputs.proof_source;
  switch (proofSource.type) {
    case 'git-workspace': {
      const observed = observeChangedFiles(workspaceRoot);
      if (observed.length === 0) throw new ChangelogHalt(haltCodes.noChangedFiles, workspaceRoot);
      return { workspaceRoot, changedFiles: observed, evidenceTier: 'working-tree' };
    }
    case 'provided-file-list': {
      const observed = observeChangedFiles(workspaceRoot);
      const files = proofSource.files.map(normalizeRepoPath);
      for (const file of files) {
        if (!existsSync(resolveWorkspacePath(workspaceRoot, file))) throw new ChangelogHalt(haltCodes.claimedFileMissing, file);
        if (isGitWorkspace(workspaceRoot) && !observed.includes(file)) throw new ChangelogHalt(haltCodes.claimedFileUnchanged, file);
      }
      return { workspaceRoot, changedFiles: uniqueSorted(files), evidenceTier: 'working-tree' };
    }
    case 'committed-range': {
      if (!isGitWorkspace(workspaceRoot)) throw new ChangelogHalt(haltCodes.notGitWorkspace, workspaceRoot);
      return { workspaceRoot, changedFiles: observeCommittedRangeFiles(workspaceRoot, proofSource.pre_ref, proofSource.post_ref), evidenceTier: 'git-verified-range' };
    }
    case 'attested-file-list': {
      if (!isGitWorkspace(workspaceRoot)) throw new ChangelogHalt(haltCodes.notGitWorkspace, workspaceRoot);
      const lookbackFiles = observeLookbackFiles(workspaceRoot, proofSource.lookback_commits);
      for (const file of proofSource.files) {
        if (!existsSync(resolveWorkspacePath(workspaceRoot, file))) throw new ChangelogHalt(haltCodes.claimedFileMissing, file);
        if (!lookbackFiles.has(file)) throw new ChangelogHalt(haltCodes.attestedFileNotInLookback, file);
      }
      return { workspaceRoot, changedFiles: uniqueSorted(proofSource.files), evidenceTier: 'attested-list' };
    }
    case 'trusted-claim-set': {
      for (const file of proofSource.files) {
        if (!existsSync(resolveWorkspacePath(workspaceRoot, file))) throw new ChangelogHalt(haltCodes.claimedFileMissing, file);
      }
      return { workspaceRoot, changedFiles: uniqueSorted(proofSource.files), evidenceTier: 'trusted-claim-set' };
    }
  }
  return proofSource satisfies never;
}

export function assertClaimsSourced(claims: ChangeClaim[], proof: ProofResult): void {
  for (const claim of claims) {
    const unsourced = claim.sourceFiles.filter((file) => !proof.changedFiles.includes(file));
    if (claim.sourceFiles.length === 0 || unsourced.length > 0) {
      throw new ChangelogHalt(haltCodes.unsourcedClaim, `${claim.id}:${unsourced.join(',')}`);
    }
  }
}

export function observeChangedFiles(workspaceRoot: string): string[] {
  if (!isGitWorkspace(workspaceRoot)) return [];
  const porcelain = execFileSync('git', ['-C', workspaceRoot, 'status', '--porcelain', '--untracked-files=all'], { encoding: 'utf8' });
  const statusPaths = porcelain.split(/\r?\n/).filter(Boolean).flatMap(parsePorcelainPath);
  const diffPaths = execFileSync('git', ['-C', workspaceRoot, 'diff', '--name-only'], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  return uniqueSorted([...statusPaths, ...diffPaths].map((file) => toRepoPath(workspaceRoot, file)));
}

function observeCommittedRangeFiles(workspaceRoot: string, preRef: string, postRef: string): string[] {
  for (const ref of [preRef, postRef]) {
    if (!isValidCommitRef(workspaceRoot, ref)) throw new ChangelogHalt(haltCodes.gitRefInvalid, ref);
  }
  const output = execFileSync('git', ['-C', workspaceRoot, 'diff', preRef, postRef, '--name-only'], { encoding: 'utf8' });
  const files = output.split(/\r?\n/).filter(Boolean).map(normalizeRepoPath);
  if (files.length === 0) throw new ChangelogHalt(haltCodes.committedRangeEmpty, `${preRef}..${postRef}`);
  return uniqueSorted(files);
}

function observeLookbackFiles(workspaceRoot: string, lookbackCommits: number): Set<string> {
  const output = execFileSync('git', ['-C', workspaceRoot, 'log', '-n', String(lookbackCommits), '--name-only', '--pretty=format:'], { encoding: 'utf8' });
  return new Set(output.split(/\r?\n/).filter(Boolean).map(normalizeRepoPath));
}

function isValidCommitRef(workspaceRoot: string, ref: string): boolean {
  try {
    execFileSync('git', ['-C', workspaceRoot, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function isGitWorkspace(workspaceRoot: string): boolean {
  try {
    return execFileSync('git', ['-C', workspaceRoot, 'rev-parse', '--is-inside-work-tree'], { encoding: 'utf8' }).trim() === 'true';
  } catch {
    return false;
  }
}

function parsePorcelainPath(line: string): string[] {
  const raw = line.slice(3);
  const renameParts = raw.split(' -> ');
  return [normalizeRepoPath(renameParts[renameParts.length - 1])];
}

if (import.meta.main) {
  console.log(JSON.stringify(reconcileProof(readHandoff(Bun.argv[2] || '')), null, 2));
}
