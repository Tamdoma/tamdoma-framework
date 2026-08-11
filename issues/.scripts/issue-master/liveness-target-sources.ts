import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle';
import { OrchestratorRefusalError, parsePairFile, type PairFile } from '../pair-orchestrator';
import type { TargetContainment } from './liveness-model';

export function artifactSources(
  controlRoot: string,
  target: ActivePairTarget,
  readText: (filePath: string) => string
):
  | {
      kind: 'complete';
      sources: {
        implementationA: string;
        implementationB: string;
        implementationPlan: string;
        planningA: string;
        planningB: string;
        planningPlan: string;
      };
    }
  | { kind: 'unreadable'; containment: Extract<TargetContainment, { kind: 'artifact-read' }> } {
  const root = path.join(controlRoot, target.artifactRoot);
  const planningA = readArtifactSource(path.join(root, 'planning', 'a.md'), readText);
  if (typeof planningA !== 'string') return { kind: 'unreadable', containment: planningA };
  const planningB = readArtifactSource(path.join(root, 'planning', 'b.md'), readText);
  if (typeof planningB !== 'string') return { kind: 'unreadable', containment: planningB };
  const planningPlan = readArtifactSource(path.join(root, 'planning', 'plan.md'), readText);
  if (typeof planningPlan !== 'string') return { kind: 'unreadable', containment: planningPlan };
  const implementationA = readArtifactSource(path.join(root, 'implementation', 'a.md'), readText);
  if (typeof implementationA !== 'string') return { kind: 'unreadable', containment: implementationA };
  const implementationB = readArtifactSource(path.join(root, 'implementation', 'b.md'), readText);
  if (typeof implementationB !== 'string') return { kind: 'unreadable', containment: implementationB };
  const implementationPlan = readArtifactSource(path.join(root, 'implementation', 'plan.md'), readText);
  if (typeof implementationPlan !== 'string') return { kind: 'unreadable', containment: implementationPlan };
  return {
    kind: 'complete',
    sources: { planningA, planningB, planningPlan, implementationA, implementationB, implementationPlan }
  };
}

function readArtifactSource(
  filePath: string,
  readText: (filePath: string) => string
): string | Extract<TargetContainment, { kind: 'artifact-read' }> {
  try {
    return readText(filePath);
  } catch (error) {
    if (error instanceof Error && 'code' in error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT' || code === 'EACCES' || code === 'EPERM') {
        return { kind: 'artifact-read', path: filePath, code, message: error.message };
      }
    }
    throw error;
  }
}

export function parseObservedPairFile(
  raw: string,
  filePath: string,
  parse: typeof parsePairFile = parsePairFile
): { kind: 'parsed'; pairFile: PairFile } | { kind: 'contained'; containment: TargetContainment } {
  try {
    return { kind: 'parsed', pairFile: parse(raw, filePath) };
  } catch (error) {
    if (error instanceof OrchestratorRefusalError && error.reason === 'pair-record-incompatible') {
      return { kind: 'contained', containment: { kind: 'pair-file-parse', path: filePath, message: error.message } };
    }
    throw error;
  }
}

export function containmentReason(containment: TargetContainment): string {
  if (containment.kind === 'run-status') return `degraded:status-${containment.verdict}`;
  return containment.kind === 'artifact-read' ? 'degraded:artifact-unreadable' : 'degraded:pair-file-unparseable';
}
