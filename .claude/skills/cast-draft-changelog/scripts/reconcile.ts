#!/usr/bin/env bun

import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { ChangelogHalt, haltCodes } from './lib/halt-codes';
import { normalizeRepoPath, readHandoff, resolveWorkspacePath, resolveWorkspaceRoot, toRepoPath, uniqueSorted, type ChangeClaim, type HandoffEnvelope, type ProofResult } from './lib/types';

export function reconcileProof(handoff: HandoffEnvelope): ProofResult {
  const workspaceRoot = resolveWorkspaceRoot(handoff.inputs.workspace_root);
  const observed = observeChangedFiles(workspaceRoot);
  if (handoff.inputs.proof_source.type === 'git-workspace') {
    if (observed.length === 0) throw new ChangelogHalt(haltCodes.noChangedFiles, workspaceRoot);
    return { workspaceRoot, changedFiles: observed };
  }
  const files = handoff.inputs.proof_source.files.map(normalizeRepoPath);
  for (const file of files) {
    if (!existsSync(resolveWorkspacePath(workspaceRoot, file))) throw new ChangelogHalt(haltCodes.claimedFileMissing, file);
    if (isGitWorkspace(workspaceRoot) && !observed.includes(file)) throw new ChangelogHalt(haltCodes.claimedFileUnchanged, file);
  }
  return { workspaceRoot, changedFiles: uniqueSorted(files) };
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
