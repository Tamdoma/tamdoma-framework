import {
  ARTIFACT_REGISTRY_PROTOCOL,
  artifactTargetKey,
  readConfig,
  type ArtifactRegistryDocument,
  type ArtifactTarget
} from '../lifecycle';
import { recordedCandidates } from '../reap';
import { indexHerdrSnapshot } from './reap-evidence';
import { parseReapHerdrSnapshot } from './reap-effects';
import { twoWorkspaceRawSnapshot } from './reap-self-test-fixtures';

export function runSeedWindowRetentionSelfTest(): void {
  const target: ArtifactTarget = { target: 'issue', slug: 'seed-window' };
  const document: ArtifactRegistryDocument = {
    protocol: ARTIFACT_REGISTRY_PROTOCOL,
    target,
    targetKey: artifactTargetKey(target),
    artifacts: [
      { kind: 'worktree', path: 'seed-window-worktree', branch: 'worktree-seed-window' },
      { kind: 'tab', workspaceId: 'workspace-a', tabId: 'tab-own' }
    ]
  };
  const observed = indexHerdrSnapshot(parseReapHerdrSnapshot(twoWorkspaceRawSnapshot()), 'workspace-a');
  const candidate = recordedCandidates({
    controlRoot: process.cwd(),
    workspaceId: 'workspace-a',
    config: readConfig(process.cwd()),
    documents: [document],
    worktrees: new Set(['seed-window-worktree']),
    herdr: { ...observed, workingTabIds: new Set(['tab-own']) },
    mergedBranches: new Set(),
    mergedSeriesLeaves: new Set(),
    containedTerminalProofs: new Set()
  }).find((entry) => entry.artifact.kind === 'tab');
  if (candidate?.classification !== 'RECORDED-UNPROVEN')
    throw new Error(`Expected recorded seed-window tab to remain retained: ${JSON.stringify(candidate)}`);
}
