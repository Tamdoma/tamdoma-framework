#!/usr/bin/env bun

import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCoverage } from './lib/coverage-core';
import { RenderCoverageHalt, type RenderCoverageReport } from './lib/types';

interface ExpectedFixture {
  status: 'pass' | 'fail' | 'halt';
  halt_code?: string;
  failed_routes?: string[];
  missing_counts?: Record<string, number>;
  checked_routes?: string[];
  skipped_files?: number;
  skipped_paragraphs?: number;
  unclassified?: number;
  matched_texts?: string[];
}

interface FixtureResult {
  name: string;
  status: 'pass' | 'fail';
  message: string;
}

const fixtureRootIndex = process.argv.indexOf('--fixtures-root');
const fixtureRoot = fixtureRootIndex === -1
  ? '.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures'
  : process.argv[fixtureRootIndex + 1];
const writerPath = fileURLToPath(new URL('../../../../dev-build-astro/kit/pattern-page-map-writer.cjs', import.meta.url));

function readExpected(path: string): ExpectedFixture {
  return JSON.parse(readFileSync(join(path, 'expected.json'), 'utf8')) as ExpectedFixture;
}

function fixtureDirectories(root: string): string[] {
  if (existsSync(join(root, 'expected.json'))) return [root];
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (!entry.isDirectory()) return [];
    if (existsSync(join(path, 'expected.json'))) return [path];
    return fixtureDirectories(path);
  }).sort();
}

// selftest-in-core: fixtures run on a temp copy. runFixtureBody creates and
// deletes .tmp inside the fixture dir; against a committed dir that write
// races parallel members snapshotting or copying the tree.
function runFixture(sourcePath: string): FixtureResult {
  const scratch = mkdtempSync(join(tmpdir(), 'render-coverage-'));
  const path = join(scratch, 'fixture');
  try {
    cpSync(sourcePath, path, { recursive: true });
    const expected = readExpected(path);
    try {
      return runFixtureBody(path, expected);
    } catch (error) {
      if (error instanceof RenderCoverageHalt) {
        const tmpDir = join(path, '.tmp');
        const logPath = join(tmpDir, 'coverage-report.json');
        const ok = expected.status === 'halt' && expected.halt_code === error.code && !existsSync(logPath);
        return { name: sourcePath, status: ok ? 'pass' : 'fail', message: ok ? '' : `halt ${error.code}: ${error.message}` };
      }
      throw error;
    }
  } catch (error) {
    return { name: sourcePath, status: 'fail', message: error instanceof Error ? error.message : String(error) };
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
}

function runFixtureBody(path: string, expected: ExpectedFixture): FixtureResult {
  const tmpDir = join(path, '.tmp');
  const tmpProject = join(tmpDir, 'project');
  const producerHandoffPath = join(tmpDir, 'producer-handoff.json');
  const testVerifyHandoffPath = join(tmpDir, 'test-verify-handoff.json');
  const logPath = join(tmpDir, 'coverage-report.json');
  rmSync(tmpDir, { force: true, recursive: true });
  cpSync(join(path, 'project'), tmpProject, { recursive: true });
  const compositionMapsPath = join(tmpProject, 'composition-maps');
  if (existsSync(join(path, 'composition-maps'))) {
    cpSync(join(path, 'composition-maps'), compositionMapsPath, { recursive: true });
  }
  if (existsSync(join(tmpProject, '.page-bindings.json'))) {
    const writer = Bun.spawnSync([process.execPath, writerPath, tmpProject]);
    if (writer.exitCode !== 0) {
      return { name: path, status: 'fail', message: 'page-map-writer exited ' + String(writer.exitCode) + ': ' + writer.stderr.toString().trim() };
    }
  }
  const buildRecord = {
    site: 'https://example.com',
    base: '/',
    format: 'file',
    trailing_slash: 'never',
    built_root: 'dist',
    build_id: 'fixture-build',
    built_at: '2026-01-01T00:00:00.000Z',
    routes: ['/'],
  };
  writeFileSync(join(tmpProject, '.build-published.json'), `${JSON.stringify(buildRecord, null, 2)}\n`);
  if (existsSync(join(tmpProject, 'dist'))) {
    writeFileSync(join(tmpProject, 'dist', '.build-origin.json'), `${JSON.stringify(buildRecord, null, 2)}\n`);
  }
  writeFileSync(producerHandoffPath, JSON.stringify({
    inputs: {
      project_path: tmpProject,
      dist_root: join(tmpProject, 'dist'),
      composition_maps_path: compositionMapsPath,
    },
    outputs: {},
  }, null, 2));
  writeFileSync(testVerifyHandoffPath, JSON.stringify({
    inputs: {
      phase_handoff_path: producerHandoffPath,
      dist_root: join(tmpProject, 'dist'),
      composition_maps_path: compositionMapsPath,
    },
    outputs: {
      log_path: logPath,
    },
  }, null, 2));

  const report = runCoverage(testVerifyHandoffPath);
  const problems = expectedMismatch(report, expected);
  if (!existsSync(`${logPath}.render-coverage.json`)) problems.push('report was not written to <log_path>.render-coverage.json');
  if (existsSync(logPath)) problems.push('runner wrote to log_path');
  return { name: path, status: problems.length === 0 ? 'pass' : 'fail', message: problems.join('; ') };
}

function expectedMismatch(report: RenderCoverageReport, expected: ExpectedFixture): string[] {
  const problems: string[] = [];
  if (report.status !== expected.status) problems.push(`expected status ${expected.status}, got ${report.status}`);
  const actualFailed = [...report.failed_routes].sort();
  const wantedFailed = [...(expected.failed_routes ?? [])].sort();
  if (JSON.stringify(actualFailed) !== JSON.stringify(wantedFailed)) {
    problems.push(`expected failed_routes ${JSON.stringify(wantedFailed)}, got ${JSON.stringify(actualFailed)}`);
  }
  const actualChecked = [...report.checked_routes].sort();
  const wantedChecked = [...(expected.checked_routes ?? [])].sort();
  if (JSON.stringify(actualChecked) !== JSON.stringify(wantedChecked)) {
    problems.push(`expected checked_routes ${JSON.stringify(wantedChecked)}, got ${JSON.stringify(actualChecked)}`);
  }
  for (const [route, count] of Object.entries(expected.missing_counts ?? {})) {
    const routeReport = report.reports.find((candidate) => candidate.route === route);
    if (routeReport === undefined) {
      problems.push(`no report for route ${route}`);
    } else if (routeReport.missing_count !== count) {
      problems.push(`expected missing_count ${count} for ${route}, got ${routeReport.missing_count}`);
    }
  }
  if (expected.skipped_files !== undefined && report.skipped_files.length !== expected.skipped_files) {
    problems.push(`expected ${expected.skipped_files} skipped_files, got ${report.skipped_files.length}`);
  }
  if (expected.skipped_paragraphs !== undefined && report.skipped.length !== expected.skipped_paragraphs) {
    problems.push(`expected ${expected.skipped_paragraphs} skipped paragraphs, got ${report.skipped.length}`);
  }
  if (expected.unclassified !== undefined && report.unclassified.length !== expected.unclassified) {
    problems.push(`expected ${expected.unclassified} unclassified fields, got ${report.unclassified.length}`);
  }
  for (const wanted of expected.matched_texts ?? []) {
    const found = report.reports.some((routeReport) =>
      routeReport.paragraphs.some((paragraph) => paragraph.status === 'MATCHED' && paragraph.text === wanted));
    if (!found) problems.push(`no MATCHED paragraph with text ${JSON.stringify(wanted)}`);
  }
  return problems;
}

const directories = fixtureDirectories(fixtureRoot);
if (directories.length === 0) {
  throw new Error(`render coverage fixtures: zero fixtures collected under ${fixtureRoot}`);
}
const results = directories.map(runFixture);
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}${result.message.length === 0 ? '' : ` - ${result.message}`}`);
if (failed.length > 0) throw new Error(`render coverage fixture failures: ${failed.map((result) => result.name).join(', ')}`);
