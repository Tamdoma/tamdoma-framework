import { artifactTargetKey, clearGroundingManifests, isDrillTargetIfPresent, retireArtifact } from '../lifecycle';
import { runSpawnSync } from '../child-process';
import * as path from 'path';
import { archiveDrillResults, clearDrillResults } from '../drill/drill-store';
import { clearChildRegistryRecords, clearImplementationFootprint } from '../pair-orchestrator';
import { clearTaskRecoveryPackets } from '../task-recovery';
import { clearVerificationLedger } from '../verification';
import { clearMergeReplay } from '../merge-replay-provenance';
import { clearMergeFinalizeReceipt } from '../merge-finalize';
import { requireCommand } from './reap-effects';
import type { HerdrIdentitySnapshot, ReapExecutionEffects, RunStore } from './reap-model';

const RUN_STORE_CLEARS: Readonly<Record<RunStore, (request: { controlRoot: string; targetKey: string }) => unknown>> = {
  'recovery-packets': clearTaskRecoveryPackets,
  'child-registry': clearChildRegistryRecords,
  'grounding-manifest': clearGroundingManifests,
  'implementation-footprint': clearImplementationFootprint,
  verification: clearVerificationLedger,
  drill: (request) => {
    archiveDrillResults(request);
    clearDrillResults(request);
  },
  'merge-replay': clearMergeReplay,
  'merge-finalize': clearMergeFinalizeReceipt
};

export function reapExecutionEffects(
  controlRoot: string,
  readHerdr: () => HerdrIdentitySnapshot
): ReapExecutionEffects {
  return {
    removeWorktree: (candidate) => {
      if (candidate.artifact.kind !== 'worktree') throw new Error('Expected worktree reap candidate');
      const listing = requireCommand('git', ['-C', controlRoot, 'worktree', 'list', '--porcelain'], controlRoot).stdout;
      const registered = listing
        .split(/\r?\n/)
        .filter((line) => line.startsWith('worktree '))
        .map((line) => path.resolve(line.slice('worktree '.length).trim()))
        .includes(path.resolve(candidate.artifact.path));
      if (!registered) return;
      requireCommand(
        'git',
        [
          '-C',
          controlRoot,
          'worktree',
          'remove',
          ...(isDrillTargetIfPresent(controlRoot, candidate.target) ? ['--force'] : []),
          candidate.artifact.path
        ],
        controlRoot
      );
    },
    deleteBranch: (candidate) => {
      if (candidate.artifact.kind !== 'worktree') throw new Error('Expected worktree branch reap candidate');
      const result = runSpawnSync('git', ['-C', controlRoot, 'branch', '-D', candidate.artifact.branch], {
        encoding: 'utf8'
      });
      if (result.status === 0) return;
      const stillPresent = runSpawnSync(
        'git',
        ['-C', controlRoot, 'show-ref', '--verify', '--quiet', `refs/heads/${candidate.artifact.branch}`],
        {
          encoding: 'utf8'
        }
      );
      if (stillPresent.status === 0)
        throw new Error(
          `Unable to delete drill branch ${candidate.artifact.branch} ${JSON.stringify({ status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr })}`
        );
      if (stillPresent.status !== 1)
        throw new Error(
          `Unable to verify drill branch ${candidate.artifact.branch} deletion ${JSON.stringify({ status: stillPresent.status, stdout: result.stdout, stderr: result.stderr })}`
        );
    },
    closeTab: (candidate) => {
      if (candidate.artifact.kind !== 'tab') throw new Error('Expected tab reap candidate');
      requireCommand('herdr', ['tab', 'close', candidate.artifact.tabId], controlRoot);
    },
    readHerdr,
    retire: (candidate) =>
      retireArtifact({ execRoot: controlRoot, target: candidate.target, artifact: candidate.artifact }),
    clearRunStore: (candidate) =>
      RUN_STORE_CLEARS[candidate.artifact.store]({ controlRoot, targetKey: artifactTargetKey(candidate.target) })
  };
}
