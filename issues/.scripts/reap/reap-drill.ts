import * as fs from 'fs';
import * as path from 'path';
import { artifactTargetKey, type ArtifactTarget } from '../lifecycle';
import { isDrillTargetIfPresent } from '../lifecycle/drill-marker';
import type { IssuesConfig } from '../lifecycle';
import { parseDrillManifest, DRILL_MANIFEST_FILE_NAME } from '../drill/drill-manifest-codec';
import {
  archiveDrillResults,
  clearDrillResults,
  drillTargetDirectory,
  readDrillResults,
  clearDrillShadowTarget
} from '../drill/drill-store';
import { clearVerificationLedger } from '../verification';
import type { ReapCandidate } from './reap-model';

export function isDrillReviewComplete(controlRoot: string, target: ArtifactTarget): boolean {
  const targetKey = artifactTargetKey(target);
  const manifestPath = path.join(drillTargetDirectory(controlRoot, targetKey), DRILL_MANIFEST_FILE_NAME);
  if (!fs.existsSync(manifestPath)) return false;
  const manifest = parseDrillManifest(fs.readFileSync(manifestPath, 'utf8'), manifestPath);
  if (manifest.reviewState !== 'complete') return false;
  const seats = new Set(readDrillResults({ controlRoot, targetKey }).events.map((event) => event.seat));
  return seats.has('inspector-1') && seats.has('inspector-2');
}

export function clearReapedDrillTargets(
  controlRoot: string,
  candidates: readonly ReapCandidate[],
  execute: boolean,
  config: IssuesConfig
): void {
  if (!execute) return;
  const targets = new Map(
    candidates.flatMap((candidate) =>
      candidate.artifact.kind === 'worktree' &&
      candidate.target !== undefined &&
      isDrillTargetIfPresent(controlRoot, candidate.target, config) &&
      isDrillReviewComplete(controlRoot, candidate.target)
        ? [[artifactTargetKey(candidate.target), candidate.target] as const]
        : []
    )
  );
  for (const target of targets.values()) {
    const targetCandidates = candidates.filter(
      (candidate) => candidate.target !== undefined && artifactTargetKey(candidate.target) === artifactTargetKey(target)
    );
    const artifactCandidates = targetCandidates.filter((candidate) => candidate.artifact.kind !== 'run-store');
    if (
      artifactCandidates.every((candidate) =>
        ['RECORDED-AND-PROVEN', 'RETIRED-RECONCILED'].includes(candidate.classification)
      )
    ) {
      const targetKey = artifactTargetKey(target);
      archiveDrillResults({ controlRoot, targetKey });
      clearDrillShadowTarget(controlRoot, target);
      clearDrillResults({ controlRoot, targetKey });
      clearVerificationLedger({ controlRoot, targetKey: artifactTargetKey(target) });
    }
  }
}
