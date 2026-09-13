import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveRepoPathField } from '../../../repo-paths';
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
  const distPath = resolveDistPath(testVerifyHandoff, producerHandoff, projectPath);
  return {
    test_verify_handoff_path: handoffPath,
    phase_handoff_path: producerHandoffPath,
    log_path: resolveRepoPathField(logPath),
    project_path: projectPath,
    dist_path: distPath,
    composition_maps_path: firstExistingPath([
      stringField(testVerifyHandoff.inputs, 'composition_maps_path'),
      stringField(producerHandoff.inputs, 'composition_maps_path'),
    ]),
  };
}

function resolveDistPath(testVerifyHandoff: TestVerifyHandoff, producerHandoff: ProducerHandoff, projectPath: string): string {
  const explicit = firstExistingPath([
    stringField(testVerifyHandoff.inputs, 'dist_path'),
    stringField(producerHandoff.inputs, 'dist_path'),
    stringField(producerHandoff.outputs, 'dist_path'),
    stringField(producerHandoff.outputs, 'deliverable_dir'),
  ]);
  if (explicit.length > 0) return explicit;
  const projectDist = join(projectPath, 'dist');
  if (existsSync(projectDist)) return projectDist;
  throw new RenderCoverageHalt('MISSING_DIST', `no built output found at ${projectDist}; render coverage verifies an existing build`);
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
