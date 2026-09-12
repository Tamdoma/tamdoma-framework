import { readFileSync } from 'node:fs';
import { writeJsonReport } from '../../../report-emitter';
import { resolveRepoPathField } from '../../../repo-paths';
import { extractMockupCorpus } from './mockup-extractor';
import { extractWriterFiles } from './writer-extractor';
import { matchParagraph, paragraphReport } from './matcher';
import { assertNoUnmatchedWriters, detectMockupMode, pairMockups } from './pairing';
import { CoverageHalt, type CoverageReport, type DesignMockupHandoff, type MockupFileReport, type TestVerifyHandoff } from './types';

export function runCoverage(testVerifyHandoffPath: string): CoverageReport {
  if (testVerifyHandoffPath.length === 0) {
    throw new CoverageHalt('MISSING_INPUT', '--handoff requires a test-verify handoff path');
  }

  const testVerifyHandoff = readTestVerifyHandoff(resolveRepoPathField(testVerifyHandoffPath));
  const producerHandoff = readDesignMockupHandoff(resolveRepoPathField(testVerifyHandoff.inputs.phase_handoff_path));
  const mode = detectMockupMode(producerHandoff);
  const contentPath = resolveRepoPathField(producerHandoff.inputs.content_path);
  const deliverableDir = resolveRepoPathField(producerHandoff.outputs.deliverable_dir);
  const writers = extractWriterFiles(contentPath);
  assertNoUnmatchedWriters(deliverableDir, writers, mode);
  const pairs = pairMockups(deliverableDir, writers, mode);
  const reports: MockupFileReport[] = pairs.map((pair) => {
    const corpus = extractMockupCorpus(pair.mockup_file);
    const paragraphs = pair.writer_files.flatMap((writer) =>
      writer.paragraphs.map((paragraph) => paragraphReport(paragraph, matchParagraph(paragraph, corpus))),
    );
    return {
      mockup_file: pair.mockup_file,
      status: paragraphs.some((paragraph) => paragraph.status === 'MISSING') ? 'fail' : 'pass',
      paragraphs,
    };
  });
  const failedFiles = reports.filter((report) => report.status === 'fail').map((report) => report.mockup_file);
  const report: CoverageReport = {
    status: failedFiles.length === 0 ? 'pass' : 'fail',
    mode,
    checked_files: reports.map((fileReport) => fileReport.mockup_file),
    failed_files: failedFiles,
    skipped: reports.flatMap((fileReport) => fileReport.paragraphs.filter((paragraph) => paragraph.status.startsWith('SKIPPED:'))),
    reports,
  };
  const logPath = resolveRepoPathField(testVerifyHandoff.outputs.log_path);
  writeJsonReport(report, `${logPath}.mockup-coverage.json`, logPath);
  return report;
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

function readTestVerifyHandoff(path: string): TestVerifyHandoff {
  const value = readJson(path);
  if (!isTestVerifyHandoff(value)) {
    throw new CoverageHalt('MISSING_INPUT', `${path} must be a test-verify handoff with inputs.phase_handoff_path and outputs.log_path`);
  }
  return value;
}

function readDesignMockupHandoff(path: string): DesignMockupHandoff {
  const value = readJson(path);
  if (!isDesignMockupHandoff(value)) {
    throw new CoverageHalt('MISSING_INPUT', `${path} must be a design-create-mockup handoff with inputs.content_path, inputs.output_path, and outputs.deliverable_dir`);
  }
  return value;
}

function isTestVerifyHandoff(value: unknown): value is TestVerifyHandoff {
  if (typeof value !== 'object' || value === null || !('inputs' in value) || !('outputs' in value)) return false;
  const candidate = value as { inputs: unknown; outputs: unknown };
  return hasStringField(candidate.inputs, 'phase_handoff_path') && hasStringField(candidate.outputs, 'log_path');
}

function isDesignMockupHandoff(value: unknown): value is DesignMockupHandoff {
  if (typeof value !== 'object' || value === null || !('inputs' in value) || !('outputs' in value)) return false;
  const candidate = value as { inputs: unknown; outputs: unknown; subroutines?: unknown };
  if (!hasStringField(candidate.inputs, 'content_path') || !hasStringField(candidate.inputs, 'output_path')) return false;
  if (!hasStringField(candidate.outputs, 'deliverable_dir')) return false;
  return hasOptionalStringArrayField(candidate, 'subroutines')
    && hasOptionalStringField(candidate.inputs, 'chosen_variant_path')
    && hasOptionalStringField(candidate.inputs, 'composition_maps_path')
    && hasOptionalStringField(candidate.outputs, 'log_path');
}

function hasStringField(value: unknown, key: string): boolean {
  return typeof value === 'object' && value !== null && key in value && typeof (value as Record<string, unknown>)[key] === 'string';
}

function hasOptionalStringField(value: unknown, key: string): boolean {
  return typeof value === 'object' && value !== null && (!(key in value) || typeof (value as Record<string, unknown>)[key] === 'string');
}

function hasOptionalStringArrayField(value: unknown, key: string): boolean {
  if (typeof value !== 'object' || value === null || !(key in value)) return true;
  const candidate = (value as Record<string, unknown>)[key];
  return Array.isArray(candidate) && candidate.every((item) => typeof item === 'string');
}
