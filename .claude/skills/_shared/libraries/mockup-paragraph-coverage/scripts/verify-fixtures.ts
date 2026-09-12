#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { runCoverage } from './lib/coverage-core';
import { extractMockupCorpus } from './lib/mockup-extractor';
import { normalizeText } from './lib/normalizer';
import { CoverageHalt, type CoverageReport, type ParagraphReport, type ParagraphStatus } from './lib/types';

interface ExpectedParagraph {
  text: string;
  status: ParagraphStatus;
  reason?: string;
}

interface ExpectedCorpusOccurrence {
  file: string;
  text: string;
  count: number;
}

interface ExpectedFixture {
  status: 'pass' | 'fail' | 'halt';
  mode: 'variant-fan-out' | 'per-page-mockup';
  failed_files?: string[];
  halt_code?: string;
  skipped_statuses?: string[];
  expected_paragraphs?: ExpectedParagraph[];
  expected_corpus_occurrences?: ExpectedCorpusOccurrence[];
}

interface FixtureResult {
  name: string;
  status: 'pass' | 'fail';
}

const fixtureRoot = '.claude/skills/_shared/libraries/mockup-paragraph-coverage/kit/fixtures';

function readExpected(path: string): ExpectedFixture {
  return JSON.parse(readFileSync(join(path, 'expected.json'), 'utf8')) as ExpectedFixture;
}

function fixtureDirectories(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (!entry.isDirectory()) return [];
    if (existsSync(join(path, 'expected.json'))) return [path];
    return fixtureDirectories(path);
  });
}

function runFixture(path: string): FixtureResult {
  const expected = readExpected(path);
  const producerHandoffPath = join(path, '.tmp', 'producer-handoff.json');
  const testVerifyHandoffPath = join(path, '.tmp', 'test-verify-handoff.json');
  const producerLogPath = join(path, '.tmp', 'producer.log');
  const logPath = join(path, '.tmp', 'coverage-report.json');
  rmSync(join(path, '.tmp'), { force: true, recursive: true });
  mkdirSync(dirname(producerHandoffPath), { recursive: true });
  writeFileSync(producerHandoffPath, JSON.stringify({
    subroutines: expected.mode === 'per-page-mockup' ? ['prep/page-planner'] : ['prep/variant-planner'],
    inputs: {
      content_path: join(path, 'content'),
      output_path: join(path, 'mockups'),
    },
    outputs: {
      deliverable_dir: join(path, 'mockups'),
      log_path: producerLogPath,
    },
  }, null, 2));
  writeFileSync(testVerifyHandoffPath, JSON.stringify({
    inputs: {
      phase_handoff_path: producerHandoffPath,
    },
    outputs: {
      log_path: logPath,
    },
  }, null, 2));

  try {
    const report = runCoverage(testVerifyHandoffPath);
    const actualFailedFiles = report.failed_files.map((file) => file.replace(/\\/g, '/').split('/').pop()).sort();
    const expectedFailedFiles = (expected.failed_files ?? []).sort();
    const actualSkipped = Array.from(new Set(report.skipped.map((paragraph) => paragraph.status))).sort();
    const expectedSkipped = (expected.skipped_statuses ?? []).sort();
    const ok = expected.status === report.status
      && expected.mode === report.mode
      && JSON.stringify(actualFailedFiles) === JSON.stringify(expectedFailedFiles)
      && JSON.stringify(actualSkipped) === JSON.stringify(expectedSkipped)
      && expectedParagraphsMatch(report, expected.expected_paragraphs)
      && expectedCorpusOccurrencesMatch(path, expected.expected_corpus_occurrences)
      && existsSync(`${logPath}.mockup-coverage.json`)
      && !existsSync(producerLogPath)
      && !existsSync(logPath);
    rmSync(join(path, '.tmp'), { force: true, recursive: true });
    return { name: path, status: ok ? 'pass' : 'fail' };
  } catch (error) {
    if (error instanceof CoverageHalt) {
      const ok = expected.status === 'halt' && expected.halt_code === error.code && !existsSync(producerLogPath) && !existsSync(logPath);
      rmSync(join(path, '.tmp'), { force: true, recursive: true });
      return { name: path, status: ok ? 'pass' : 'fail' };
    }
    throw error;
  }
}

function expectedParagraphsMatch(report: CoverageReport, expected: ExpectedParagraph[] | undefined): boolean {
  if (expected === undefined) return true;
  const actual = report.reports.flatMap((fileReport) => fileReport.paragraphs).map(paragraphExpectation).sort();
  const wanted = expected.map((paragraph) => JSON.stringify(paragraph)).sort();
  return JSON.stringify(actual) === JSON.stringify(wanted);
}

function paragraphExpectation(paragraph: ParagraphReport): string {
  return JSON.stringify({
    text: paragraph.text,
    status: paragraph.status,
    reason: paragraph.reason,
  });
}

function expectedCorpusOccurrencesMatch(path: string, expected: ExpectedCorpusOccurrence[] | undefined): boolean {
  if (expected === undefined) return true;
  return expected.every((occurrence) => {
    const corpus = extractMockupCorpus(join(path, 'mockups', occurrence.file));
    return occurrenceCount(corpus.normalized_text, normalizeText(occurrence.text)) === occurrence.count;
  });
}

function occurrenceCount(haystack: string, needle: string): number {
  let count = 0;
  let offset = 0;
  while (offset < haystack.length) {
    const index = haystack.indexOf(needle, offset);
    if (index === -1) return count;
    count += 1;
    offset = index + needle.length;
  }
  return count;
}

const results = fixtureDirectories(fixtureRoot).map(runFixture);
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}`);
if (failed.length > 0) throw new Error(`mockup coverage fixture failures: ${failed.map((result) => result.name).join(', ')}`);
