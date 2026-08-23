import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle';
import { ALIGNMENT_FILE_NAME } from '../lifecycle';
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
        planningAlignment: string;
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
  // The alignment artifact appears mid-debate, so a missing one is read as absent rather than as a
  // containment: only a readable-but-refused permission error contains the target.
  const planningAlignment = readOptionalArtifactSource(path.join(root, 'planning', ALIGNMENT_FILE_NAME), readText);
  if (typeof planningAlignment !== 'string') return { kind: 'unreadable', containment: planningAlignment };
  const implementationA = readArtifactSource(path.join(root, 'implementation', 'a.md'), readText);
  if (typeof implementationA !== 'string') return { kind: 'unreadable', containment: implementationA };
  const implementationB = readArtifactSource(path.join(root, 'implementation', 'b.md'), readText);
  if (typeof implementationB !== 'string') return { kind: 'unreadable', containment: implementationB };
  const implementationPlan = readArtifactSource(path.join(root, 'implementation', 'plan.md'), readText);
  if (typeof implementationPlan !== 'string') return { kind: 'unreadable', containment: implementationPlan };
  return {
    kind: 'complete',
    sources: {
      planningA,
      planningB,
      planningPlan,
      planningAlignment,
      implementationA,
      implementationB,
      implementationPlan
    }
  };
}

function readOptionalArtifactSource(
  filePath: string,
  readText: (filePath: string) => string
): string | Extract<TargetContainment, { kind: 'artifact-read' }> {
  const source = readArtifactSource(filePath, readText);
  return typeof source === 'string' || source.code !== 'ENOENT' ? source : '';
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
