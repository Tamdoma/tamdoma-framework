#!/usr/bin/env bun

import * as path from 'path';
import { worktreeTargetIndex } from '../create-worktree';
import type { parseWorktrees } from '../create-worktree';
import type { ArtifactRecord, ArtifactRegistryDocument, IssuesConfig } from '../lifecycle';
import type { ReapCandidate } from './reap-model';
import { renderRecoveryCommand } from './reap-report';

export interface UnrecordedWorktreeRequest {
  controlRoot: string;
  config: IssuesConfig;
  documents: ArtifactRegistryDocument[];
  entries: ReturnType<typeof parseWorktrees>;
}

export function unrecordedWorktrees(request: UnrecordedWorktreeRequest): ReapCandidate[] {
  const managedRoot = path.resolve(request.controlRoot, request.config.worktree_root);
  const recorded = new Set(
    request.documents.flatMap((document) =>
      document.artifacts
        .filter((artifact) => artifact.kind === 'worktree')
        .map((artifact) => path.resolve(artifact.path))
    )
  );
  const candidates = request.entries.filter((entry) => {
    const observedPath = path.resolve(entry.path);
    return observedPath.startsWith(`${managedRoot}${path.sep}`) && !recorded.has(observedPath);
  });
  const targetsByName = worktreeTargetIndex(
    request.controlRoot,
    candidates.map((entry) => path.basename(path.resolve(entry.path)))
  );
  return candidates.flatMap((entry): ReapCandidate[] => {
    const observedPath = path.resolve(entry.path);
    const name = path.basename(observedPath);
    const artifact: ArtifactRecord = {
      kind: 'worktree',
      path: observedPath.replace(/\\/g, '/'),
      branch: entry.branch.replace('refs/heads/', '')
    };
    const targets = targetsByName.get(name) ?? [];
    if (targets.length !== 1)
      return [
        {
          classification: 'UNKNOWN-UNREADABLE',
          artifact,
          reason: `fresh Git proof found an unrecorded managed worktree but target resolution returned ${targets.length} candidates`
        }
      ];
    const target = targets[0];
    return [
      {
        classification: 'LIVE-UNRECORDED',
        target,
        artifact,
        reason: 'fresh Git proof found an unrecorded managed worktree',
        recoveryCommand: renderRecoveryCommand(target, artifact)
      }
    ];
  });
}
