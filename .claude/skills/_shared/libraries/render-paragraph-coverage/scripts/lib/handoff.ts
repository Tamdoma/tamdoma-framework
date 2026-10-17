import { existsSync, readFileSync } from 'node:fs';
import { resolveRepoPathField } from '../../../repo-paths';
import { assertDistRoot } from '../../../../../dev-build-astro/scripts/lib/dist-dir.js';
import { RenderCoverageHalt, type CoverageContext } from './types';

interface TestVerifyHandoff {
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
}

interface ProducerHandoff {
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
}

export function readCoverageContext(testVerifyHandoffPath: string): CoverageContext {
  if (testVerifyHandoffPath.length === 0) {
    throw new RenderCoverageHalt('MISSING_INPUT', '--handoff requires a test-verify handoff path');
  }
  const handoffPath = resolveRepoPathField(testVerifyHandoffPath);
  const testVerifyHandoff = readHandoff(handoffPath);
  const phaseHandoffPath = stringField(testVerifyHandoff.inputs, 'phase_handoff_path');
  const logPath = stringField(testVerifyHandoff.outputs, 'log_path');
  if (phaseHandoffPath.length === 0 || logPath.length === 0) {
    throw new RenderCoverageHalt('MISSING_INPUT', `${handoffPath} must include inputs.phase_handoff_path and outputs.log_path`);
  }
  const producerHandoffPath = resolveRepoPathField(phaseHandoffPath);
  const producerHandoff = readHandoff(producerHandoffPath);
  const projectPath = firstExistingPath([
    stringField(testVerifyHandoff.inputs, 'project_path'),
    stringField(producerHandoff.inputs, 'project_path'),
    stringField(producerHandoff.outputs, 'project_path'),
    stringField(producerHandoff.inputs, 'output_path'),
  ]);
  if (projectPath.length === 0) {
    throw new RenderCoverageHalt('MISSING_INPUT', 'no project_path resolved from test-verify or producer handoff');
  }
  const distPath = resolveDistPath(testVerifyHandoff, projectPath);
  const compositionMapsPath = firstExistingPath([
    stringField(testVerifyHandoff.inputs, 'composition_maps_path'),
    stringField(producerHandoff.inputs, 'composition_maps_path'),
    stringField(producerHandoff.outputs, 'composition_maps_path'),
  ]);
  if (compositionMapsPath.length === 0) {
    throw new RenderCoverageHalt('MISSING_INPUT', 'no composition_maps_path resolved from test-verify or producer handoff');
  }
  return {
    test_verify_handoff_path: handoffPath,
    phase_handoff_path: producerHandoffPath,
    log_path: resolveRepoPathField(logPath),
    project_path: projectPath,
    dist_path: distPath,
    composition_maps_path: compositionMapsPath,
  };
}

function resolveDistPath(testVerifyHandoff: TestVerifyHandoff, projectPath: string): string {
  const received = stringField(testVerifyHandoff.inputs, 'dist_root');
  if (received.length === 0) {
    throw new RenderCoverageHalt('MISSING_DIST', 'DIST_ROOT_MISSING: no inputs.dist_root supplied');
  }
  const result = assertDistRoot(projectPath, resolveRepoPathField(received)) as { distRoot: string; error?: { code: string; message: string } };
  if (result.error !== undefined) {
    throw new RenderCoverageHalt('MISSING_DIST', `${result.error.code}: ${result.error.message}`);
  }
  return result.distRoot;
}

function readHandoff(path: string): TestVerifyHandoff {
  const value = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  if (typeof value !== 'object' || value === null) {
    throw new RenderCoverageHalt('MISSING_INPUT', `${path} must be a JSON object`);
  }
  const record = value as Record<string, unknown>;
  return {
    inputs: isRecord(record.inputs) ? record.inputs : {},
    outputs: isRecord(record.outputs) ? record.outputs : {},
  };
}

function firstExistingPath(candidates: string[]): string {
  return candidates
    .filter((candidate) => candidate.length > 0)
    .map(resolveRepoPathField)
    .find(existsSync) ?? '';
}

function stringField(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
