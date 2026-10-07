import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveRepoPathField } from '../../../repo-paths';
import { assertDistRoot } from '../../../../../dev-build-astro/scripts/lib/dist-dir.js';
import type { ApprovedImageSource, CoverageContext, KnownExternalAllowlistEntry, LocalProvenanceException } from './types';
import { ImageCoverageError } from './types';
import { normalizeProvenanceSrc } from './src-resolution';

interface TestVerifyHandoff {
  inputs: TestVerifyInputs;
  outputs: TestVerifyOutputs;
}

interface TestVerifyInputs {
  phase_handoff_path: string;
  previous_phase_handoff_path: string;
  known_external_allowlist: KnownExternalAllowlistEntry[];
  approved_image_sources: ApprovedImageSource[];
  local_provenance_exceptions: LocalProvenanceException[];
  dist_root: string;
  project_path: string;
  render_coverage_report_path: string;
  image_slots_path: string;
  component_library_path: string;
  composition_maps_path: string;
}

interface TestVerifyOutputs {
  log_path: string;
}

interface ProducerHandoff {
  inputs: ProducerInputs;
  outputs: ProducerOutputs;
}

interface ProducerInputs {
  output_path: string;
  project_path: string;
  dist_root: string;
  component_library_path: string;
  composition_maps_path: string;
  image_slots_path: string;
  render_coverage_report_path: string;
}

interface ProducerOutputs {
  log_path: string;
  dist_root: string;
  project_path: string;
}

const emptyProducerHandoff: ProducerHandoff = {
  inputs: {
    output_path: '',
    project_path: '',
    dist_root: '',
    component_library_path: '',
    composition_maps_path: '',
    image_slots_path: '',
    render_coverage_report_path: '',
  },
  outputs: {
    log_path: '',
    dist_root: '',
    project_path: '',
  },
};

export function readCoverageContext(testVerifyHandoffPath: string): CoverageContext {
  if (testVerifyHandoffPath.length === 0) {
    throw new ImageCoverageError('MISSING_INPUT', '--handoff requires a test-verify handoff path');
  }

  const handoffPath = resolveRepoPathField(testVerifyHandoffPath);
  const testVerifyHandoff = readTestVerifyHandoff(handoffPath);
  const producerHandoffPath = resolveRepoPathField(testVerifyHandoff.inputs.phase_handoff_path);
  const producerHandoff = readProducerHandoff(producerHandoffPath);
  const previousProducerHandoffPath = testVerifyHandoff.inputs.previous_phase_handoff_path.length === 0
    ? ''
    : resolveRepoPathField(testVerifyHandoff.inputs.previous_phase_handoff_path);
  const previousProducerHandoff = previousProducerHandoffPath.length === 0
    ? emptyProducerHandoff
    : readProducerHandoff(previousProducerHandoffPath);
  const projectPath = resolveProjectPath(testVerifyHandoff, producerHandoff, previousProducerHandoff);
  const distPath = resolveDistPath(testVerifyHandoff, producerHandoff, previousProducerHandoff, projectPath);

  return {
    test_verify_handoff_path: handoffPath,
    phase_handoff_path: producerHandoffPath,
    previous_phase_handoff_path: previousProducerHandoffPath,
    log_path: resolveRepoPathField(testVerifyHandoff.outputs.log_path),
    project_path: projectPath,
    dist_path: distPath,
    component_map_paths: componentMapCandidates(testVerifyHandoff, producerHandoff, previousProducerHandoff, projectPath),
    composition_maps_path: firstPresentPath([
      testVerifyHandoff.inputs.composition_maps_path,
      producerHandoff.inputs.composition_maps_path,
      previousProducerHandoff.inputs.composition_maps_path,
    ]),
    render_coverage_report_path: firstPresentPath([
      testVerifyHandoff.inputs.render_coverage_report_path,
      producerHandoff.inputs.render_coverage_report_path,
      projectPath.length > 0 ? join(projectPath, '.render-coverage-report.json') : '',
      previousProducerHandoff.inputs.render_coverage_report_path,
    ]),
    image_slots_path: firstPresentPath([
      testVerifyHandoff.inputs.image_slots_path,
      producerHandoff.inputs.image_slots_path,
      previousProducerHandoff.inputs.image_slots_path,
    ]),
    known_external_allowlist: testVerifyHandoff.inputs.known_external_allowlist,
    approved_image_sources: testVerifyHandoff.inputs.approved_image_sources,
    local_provenance_exceptions: testVerifyHandoff.inputs.local_provenance_exceptions,
  };
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

function readTestVerifyHandoff(path: string): TestVerifyHandoff {
  const value = readJson(path);
  if (!isRecord(value)) {
    throw new ImageCoverageError('INVALID_HANDOFF', `${path} must be a JSON object`);
  }
  const inputs = recordField(value, 'inputs');
  const outputs = recordField(value, 'outputs');
  const phaseHandoffPath = stringField(inputs, 'phase_handoff_path');
  const logPath = stringField(outputs, 'log_path');
  if (phaseHandoffPath.length === 0 || logPath.length === 0) {
    throw new ImageCoverageError('INVALID_HANDOFF', `${path} must include inputs.phase_handoff_path and outputs.log_path`);
  }
  return {
    inputs: {
      phase_handoff_path: phaseHandoffPath,
      previous_phase_handoff_path: stringField(inputs, 'previous_phase_handoff_path'),
      known_external_allowlist: allowlistField(inputs),
      approved_image_sources: provenanceSourceField(inputs, 'approved_image_sources'),
      local_provenance_exceptions: provenanceSourceField(inputs, 'local_provenance_exceptions'),
      dist_root: stringField(inputs, 'dist_root'),
      project_path: stringField(inputs, 'project_path'),
      render_coverage_report_path: stringField(inputs, 'render_coverage_report_path'),
      image_slots_path: stringField(inputs, 'image_slots_path'),
      component_library_path: stringField(inputs, 'component_library_path'),
      composition_maps_path: stringField(inputs, 'composition_maps_path'),
    },
    outputs: {
      log_path: logPath,
    },
  };
}

function readProducerHandoff(path: string): ProducerHandoff {
  const value = readJson(path);
  if (!isRecord(value)) {
    throw new ImageCoverageError('INVALID_HANDOFF', `${path} must be a JSON object`);
  }
  const inputs = optionalRecordField(value, 'inputs');
  const outputs = optionalRecordField(value, 'outputs');
  return {
    inputs: {
      output_path: stringField(inputs, 'output_path'),
      project_path: stringField(inputs, 'project_path'),
      dist_root: stringField(inputs, 'dist_root'),
      component_library_path: stringField(inputs, 'component_library_path'),
      composition_maps_path: stringField(inputs, 'composition_maps_path'),
      image_slots_path: stringField(inputs, 'image_slots_path'),
      render_coverage_report_path: stringField(inputs, 'render_coverage_report_path'),
    },
    outputs: {
      log_path: stringField(outputs, 'log_path'),
      dist_root: stringField(outputs, 'dist_root'),
      project_path: stringField(outputs, 'project_path'),
    },
  };
}

function resolveProjectPath(testVerifyHandoff: TestVerifyHandoff, producerHandoff: ProducerHandoff, previousProducerHandoff: ProducerHandoff): string {
  const candidates = [
    testVerifyHandoff.inputs.project_path,
    producerHandoff.inputs.project_path,
    producerHandoff.outputs.project_path,
    producerHandoff.inputs.output_path,
    previousProducerHandoff.inputs.project_path,
    previousProducerHandoff.outputs.project_path,
    previousProducerHandoff.inputs.output_path,
  ].filter((candidate) => candidate.length > 0);
  for (const candidate of candidates) {
    const absolute = resolveRepoPathField(candidate);
    if (existsSync(absolute)) return absolute;
  }
  return '';
}

function resolveDistPath(testVerifyHandoff: TestVerifyHandoff, producerHandoff: ProducerHandoff, previousProducerHandoff: ProducerHandoff, projectPath: string): string {
  const candidates = [
    testVerifyHandoff.inputs.dist_root,
    producerHandoff.inputs.dist_root,
    producerHandoff.outputs.dist_root,
    previousProducerHandoff.inputs.dist_root,
    previousProducerHandoff.outputs.dist_root,
  ].filter((candidate) => candidate.length > 0);

  for (const candidate of candidates) {
    const absolute = resolveRepoPathField(candidate);
    if (!existsSync(absolute)) continue;
    const result = assertDistRoot(projectPath, absolute) as { distRoot?: string; error?: { code: string; message: string } };
    if (result.error !== undefined) {
      throw new ImageCoverageError('MISSING_INPUT', `${result.error.code}: ${result.error.message}`);
    }
    return result.distRoot ?? absolute;
  }

  throw new ImageCoverageError('MISSING_INPUT', 'no dist_root resolved from test-verify or producer handoff');
}

function componentMapCandidates(testVerifyHandoff: TestVerifyHandoff, producerHandoff: ProducerHandoff, previousProducerHandoff: ProducerHandoff, projectPath: string): string[] {
  return [
    testVerifyHandoff.inputs.component_library_path,
    producerHandoff.inputs.component_library_path,
    projectPath,
    previousProducerHandoff.inputs.component_library_path,
    previousProducerHandoff.inputs.project_path,
    previousProducerHandoff.outputs.project_path,
    previousProducerHandoff.inputs.output_path,
  ].filter((candidate) => candidate.length > 0).map((candidate) => {
    const absolute = resolveRepoPathField(candidate);
    return absolute.endsWith('_component-map.json') ? absolute : join(absolute, '_component-map.json');
  });
}

function firstPresentPath(candidates: string[]): string {
  return candidates
    .filter((candidate) => candidate.length > 0)
    .map(resolveRepoPathField)
    .find(existsSync) ?? '';
}

function allowlistField(record: Record<string, unknown>): KnownExternalAllowlistEntry[] {
  const value = record.known_external_allowlist;
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new ImageCoverageError('INVALID_HANDOFF', 'inputs.known_external_allowlist must be an array');
  }
  return value.map((entry) => {
    if (!isRecord(entry)) {
      throw new ImageCoverageError('INVALID_HANDOFF', 'known_external_allowlist entries must be objects');
    }
    const type = stringField(entry, 'type');
    const entryValue = stringField(entry, 'value');
    if ((type !== 'host' && type !== 'prefix') || entryValue.length === 0) {
      throw new ImageCoverageError('INVALID_HANDOFF', 'known_external_allowlist entries must be { type: "host" | "prefix", value: string }');
    }
    return { type, value: entryValue };
  });
}

function provenanceSourceField(record: Record<string, unknown>, field: 'approved_image_sources' | 'local_provenance_exceptions'): ApprovedImageSource[] {
  const value = record[field];
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new ImageCoverageError('INVALID_HANDOFF', `inputs.${field} must be an array`);
  }
  return value.map((entry) => {
    if (!isRecord(entry)) {
      throw new ImageCoverageError('INVALID_HANDOFF', `${field} entries must be objects`);
    }
    const src = stringField(entry, 'src');
    if (src.length === 0) {
      throw new ImageCoverageError('INVALID_HANDOFF', `${field} entries must be { src: string }`);
    }
    return {
      src,
      normalized_src: normalizeProvenanceSrc(src),
    };
  });
}

function stringField(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

function recordField(record: Record<string, unknown>, key: string): Record<string, unknown> {
  const value = record[key];
  if (!isRecord(value)) {
    throw new ImageCoverageError('INVALID_HANDOFF', `${key} must be an object`);
  }
  return value;
}

function optionalRecordField(record: Record<string, unknown>, key: string): Record<string, unknown> {
  const value = record[key];
  return isRecord(value) ? value : {};
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
