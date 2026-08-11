#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ArtifactBudgetMeasurement, ArtifactBudgetOverflowSummary } from './artifact-budget';
import { countArtifactBudgetOverflows, measurePhasePlan, measureSlotFile } from './artifact-budget';
import { artifactTargetKey } from './artifact-registry-model';
import type { ContextPacketPhaseFolder } from './context-packet-model';
import type { RunStatusLocator } from './repository-discovery';
import { normalizeRepoPath } from './run-status-protocol';
import { resolveRunStatusTarget } from './run-status-store';

// The surfaces a pass packet actually carries, measured where the packet reads them: the phase
// `plan.md` whole, and each slot file's canonical sections. `<phase>/history.md` is deliberately not
// measured — it is the evicted cycle, outside every step's read rules, so it costs a pass nothing.

const PHASE_FOLDERS: readonly ContextPacketPhaseFolder[] = ['planning', 'implementation'];

const SLOT_FILES: readonly string[] = ['a.md', 'b.md'];

export interface ArtifactBudgetReport {
  targetKey: string;
  measurements: readonly ArtifactBudgetMeasurement[];
  overflows: ArtifactBudgetOverflowSummary;
}

function readIfPresent(controlRoot: string, repoPath: string): string | null {
  const absolutePath = path.join(controlRoot, repoPath);
  return fs.existsSync(absolutePath) ? fs.readFileSync(absolutePath, 'utf8') : null;
}

function measurePhaseFolder(
  controlRoot: string,
  artifactRoot: string,
  phaseFolder: ContextPacketPhaseFolder
): readonly ArtifactBudgetMeasurement[] {
  const planPath = `${artifactRoot}/${phaseFolder}/plan.md`;
  const plan = readIfPresent(controlRoot, planPath);
  return [
    ...(plan === null ? [] : [measurePhasePlan(planPath, plan)]),
    ...SLOT_FILES.flatMap((slotFile) => {
      const slotPath = `${artifactRoot}/${phaseFolder}/${slotFile}`;
      const markdown = readIfPresent(controlRoot, slotPath);
      return markdown === null ? [] : measureSlotFile(slotPath, markdown);
    })
  ];
}

export function checkArtifactBudgets(request: { execRoot: string; locator: RunStatusLocator }): ArtifactBudgetReport {
  const target = resolveRunStatusTarget(request);
  const artifactRoot = normalizeRepoPath(path.dirname(target.repoPath));
  const measurements = PHASE_FOLDERS.flatMap((phaseFolder) =>
    measurePhaseFolder(target.controlRoot, artifactRoot, phaseFolder)
  );
  return {
    targetKey: artifactTargetKey(target.resolved),
    measurements,
    overflows: countArtifactBudgetOverflows(measurements)
  };
}
