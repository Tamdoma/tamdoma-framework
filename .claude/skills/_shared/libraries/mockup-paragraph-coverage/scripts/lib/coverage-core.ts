import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readActiveSet } from '../../../../scripts/active-set';
import { writeJsonReport } from '../../../report-emitter';
import { resolveRepoPathField } from '../../../repo-paths';
import { extractMockupCorpus } from './mockup-extractor';
import { extractWriterFiles } from './writer-extractor';
import { matchSentence, sentenceReport } from './matcher';
import { assertNoUnmatchedWriters, detectMockupMode, pairMockups } from './pairing';
import { MIN_PROSE_CHARS } from './normalizer';
import { CoverageHalt, type CoverageReport, type DesignMockupHandoff, type MockupFileReport, type TestVerifyHandoff } from './types';

export function runCoverage(handoffPath: string, pages?: string[]): CoverageReport {
  if (handoffPath.length === 0) {
    throw new CoverageHalt('MISSING_INPUT', '--handoff requires a handoff path');
  }

  const handoff = readJson(resolveRepoPathField(handoffPath));
  const testVerifyHandoff = isTestVerifyHandoff(handoff) ? handoff : undefined;
  const producerHandoff = testVerifyHandoff === undefined
    ? readDesignMockupHandoff(handoff, resolveRepoPathField(handoffPath))
    : readPrepHandoff(resolveRepoPathField(testVerifyHandoff.inputs.phase_handoff_path));
  const statePath: string | undefined = testVerifyHandoff?.inputs.state_path;
  const mode = detectMockupMode(producerHandoff);
  const contentPath = resolveRepoPathField(producerHandoff.inputs.content_path);
  const deliverableDir = resolveRepoPathField(producerHandoff.outputs.deliverable_dir);
  const effectivePages = pages ?? producerHandoff.inputs.pages;
  const writers = extractWriterFiles(contentPath, effectivePages);
  assertNoUnmatchedWriters(deliverableDir, writers, mode, effectivePages);
  const activeSet = mode === 'variant-fan-out'
    ? readActiveSet({
      variantsDir: deliverableDir,
      assignmentsPath: testVerifyHandoff?.inputs.assignments_path,
      statePath: statePath === undefined ? undefined : resolveRepoPathField(statePath),
    }).artifacts
    : undefined;
  if (activeSet !== undefined && activeSet.length === 0) {
    throw new CoverageHalt('MISSING_INPUT', `no declared active set: no _variant-assignments.yaml resolved for ${deliverableDir}`);
  }
  const pairs = pairMockups(deliverableDir, writers, mode, effectivePages, activeSet);
  const reports: MockupFileReport[] = pairs.map((pair) => {
    const corpus = extractMockupCorpus(pair.mockup_file);
    const sentences = pair.writer_files.flatMap((writer) =>
      writer.sentences.map((sentence) => sentenceReport(sentence, matchSentence(sentence, corpus))),
    );
    const writerText = pair.writer_files.map((writer) => writer.normalized_text).join(' ');
    const invented = corpus.sentences.filter((sentence) =>
      sentence.length >= MIN_PROSE_CHARS && !writerText.includes(sentence),
    );
    return {
      mockup_file: pair.mockup_file,
      status: sentences.some((sentence) => sentence.status === 'MISSING') ? 'fail' : 'pass',
      sentences,
      invented,
    };
  });
  const failedFiles = reports.filter((report) => report.status === 'fail').map((report) => report.mockup_file);
  const allSentences = reports.flatMap((fileReport) => fileReport.sentences);
  const report: CoverageReport = {
    status: failedFiles.length === 0 ? 'pass' : 'fail',
    mode,
    checked_files: reports.map((fileReport) => fileReport.mockup_file),
    failed_files: failedFiles,
    matched_count: allSentences.filter((sentence) => sentence.status === 'MATCHED').length,
    missing_count: allSentences.filter((sentence) => sentence.status === 'MISSING').length,
    skipped: allSentences.filter((sentence) => sentence.status.startsWith('SKIPPED:')),
    reports,
  };
  writeJsonReport(report, join(deliverableDir, '_coverage-report.json'), producerHandoff.outputs.log_path ?? '');
  return report;
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

function readDesignMockupHandoff(value: unknown, path: string): DesignMockupHandoff {
  if (!isDesignMockupHandoff(value)) {
    throw new CoverageHalt('MISSING_INPUT', `${path} must be a design-create-mockup handoff with inputs.content_path, inputs.output_path, and outputs.deliverable_dir`);
  }
  return value;
}

function readPrepHandoff(path: string): DesignMockupHandoff {
  const value = readJson(path);
  if (
    !isDesignMockupHandoff(value)
    || ('phase' in value && value.phase === 'mockups-finalize')
    || ('scope' in value && value.scope === 'finalize')
  ) {
    throw new CoverageHalt('MISSING_INPUT', `${path} is not the mockups-prep handoff: phase_handoff_path must name the mockups-prep design-create-mockup handoff (inputs.content_path, inputs.output_path, outputs.deliverable_dir)`);
  }
  return value;
}

function isTestVerifyHandoff(value: unknown): value is TestVerifyHandoff {
  if (typeof value !== 'object' || value === null || !('inputs' in value) || !('outputs' in value)) return false;
  const candidate = value as { inputs: unknown; outputs: unknown };
  return hasStringField(candidate.inputs, 'phase_handoff_path') && hasStringField(candidate.outputs, 'log_path')
    && hasOptionalStringField(candidate.inputs, 'assignments_path')
    && hasOptionalStringField(candidate.inputs, 'state_path');
}

function isDesignMockupHandoff(value: unknown): value is DesignMockupHandoff {
  if (typeof value !== 'object' || value === null || !('inputs' in value) || !('outputs' in value)) return false;
  const candidate = value as { inputs: unknown; outputs: unknown; subroutines?: unknown };
  if (!hasStringField(candidate.inputs, 'content_path') || !hasStringField(candidate.inputs, 'output_path')) return false;
  if (!hasStringField(candidate.outputs, 'deliverable_dir')) return false;
  return hasOptionalStringArrayField(candidate, 'subroutines')
    && hasOptionalStringField(candidate.inputs, 'chosen_variant_path')
    && hasOptionalStringField(candidate.inputs, 'composition_maps_path')
    && hasOptionalStringArrayField(candidate.inputs, 'pages')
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
