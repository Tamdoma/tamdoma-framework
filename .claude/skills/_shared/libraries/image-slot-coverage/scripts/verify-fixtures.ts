#!/usr/bin/env bun

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { TEST_SPEC_ROOT_ENV } from '../../repo-paths';
import { runCoverage } from './lib/coverage-core';
import { readCoverageContext } from './lib/handoff';
import { ImageCoverageError, type ApprovedAuthority, type CoverageContext, type CoverageStatus, type EvidenceSource, type ImageCoverageReport, type SlotClassification } from './lib/types';

interface FixtureProjectSpec {
  component_map?: Record<string, { requiresImage?: boolean }>;
  data_files?: Record<string, unknown>;
  render_report?: unknown;
  dist_files?: Record<string, string>;
  assets?: string[];
  image_manifest?: unknown;
  build_id?: string;
}

interface FixtureSpec extends FixtureProjectSpec {
  no_project?: boolean;
  allowlist?: Array<{ type: 'host' | 'prefix'; value: string }>;
  approved_image_sources?: Array<{ src: string }>;
  local_provenance_exceptions?: Array<{ src: string }>;
  previous_project?: FixtureProjectSpec;
  phase_handoff_dist_only?: boolean;
}

interface ExpectedFixture {
  verdict?: CoverageStatus;
  fail_code?: 'IMAGE_COVERAGE_NO_DIST';
  error_code?: string;
  error_includes?: string[];
  runTwice?: boolean;
  approved_authority?: ApprovedAuthority;
  citation_includes?: string[];
  classification_counts?: Partial<Record<SlotClassification, number>>;
  source_includes?: EvidenceSource[];
}

interface FixtureResult {
  name: string;
  status: 'pass' | 'fail';
  message: string;
}

const fixtureRootIndex = process.argv.indexOf('--fixtures-root');
const fixtureRoot = fixtureRootIndex === -1
  ? '.claude/skills/_shared/libraries/image-slot-coverage/kit/fixtures'
  : process.argv[fixtureRootIndex + 1];

function fixtureDirectories(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (!entry.isDirectory()) return [];
    if (existsSync(join(path, 'fixture.json'))) return [path];
    return fixtureDirectories(path);
  }).sort();
}

function readFixture(path: string): FixtureSpec {
  return JSON.parse(readFileSync(join(path, 'fixture.json'), 'utf8')) as FixtureSpec;
}

function readExpected(path: string): ExpectedFixture {
  return JSON.parse(readFileSync(join(path, 'expected.json'), 'utf8')) as ExpectedFixture;
}

async function runFixture(path: string): Promise<FixtureResult> {
  try {
    return await runFixtureBody(path);
  } catch (error) {
    return { name: path, status: 'fail', message: error instanceof Error ? error.message : String(error) };
  }
}

async function runFixtureBody(path: string): Promise<FixtureResult> {
  const fixture = readFixture(path);
  const expected = readExpected(path);
  const tempPath = mkdtempSync(join(tmpdir(), 'image-slot-coverage-'));
  const projectPath = join(tempPath, 'project');
  const distPath = join(projectPath, 'dist');
  const previousProjectPath = join(tempPath, 'previous-project');
  const previousDistPath = join(previousProjectPath, 'dist');
  const producerHandoffPath = join(tempPath, 'producer-handoff.json');
  const previousProducerHandoffPath = join(tempPath, 'previous-producer-handoff.json');
  const testVerifyHandoffPath = join(tempPath, 'test-verify-handoff.json');
  const logPath = join(tempPath, 'image-coverage-report.json');
  mkdirSync(tempPath, { recursive: true });

  try {
  if (fixture.no_project !== true) materializeProject(projectPath, distPath, fixture);
  if (fixture.previous_project !== undefined) materializeProject(previousProjectPath, previousDistPath, fixture.previous_project);

  writeJson(producerHandoffPath, fixture.no_project === true
    ? { inputs: {}, outputs: {} }
    : fixture.phase_handoff_dist_only === true
      ? {
          inputs: {},
          outputs: {
            dist_root: distPath,
          },
        }
    : {
        inputs: {
          output_path: projectPath,
          dist_root: distPath,
          component_library_path: projectPath,
          image_slots_path: fixture.image_manifest === undefined ? undefined : join(projectPath, '06-images'),
        },
        outputs: {},
      });
  if (fixture.previous_project !== undefined) {
    writeJson(previousProducerHandoffPath, {
      inputs: {
        output_path: previousProjectPath,
        project_path: previousProjectPath,
        component_library_path: previousProjectPath,
        image_slots_path: fixture.previous_project.image_manifest === undefined ? undefined : join(previousProjectPath, '06-images'),
      },
      outputs: {
        project_path: previousProjectPath,
      },
    });
  }
  writeJson(testVerifyHandoffPath, {
    inputs: {
      phase_handoff_path: producerHandoffPath,
      dist_root: fixture.no_project === true ? undefined : distPath,
      previous_phase_handoff_path: fixture.previous_project === undefined ? undefined : previousProducerHandoffPath,
      known_external_allowlist: fixture.allowlist ?? [],
      approved_image_sources: fixture.approved_image_sources ?? [],
      local_provenance_exceptions: fixture.local_provenance_exceptions ?? [],
    },
    outputs: {
      log_path: logPath,
    },
  });

  const reportPath = `${logPath}.image-coverage.json`;
  let report: ImageCoverageReport | undefined;
  let thrown: ImageCoverageError | undefined;
  try {
    report = await runCoverage(testVerifyHandoffPath);
  } catch (error) {
    if (error instanceof ImageCoverageError) thrown = error;
    else throw error;
  }
  if (expected.runTwice === true && report !== undefined) {
    const firstReport = readFileSync(reportPath, 'utf8');
    const secondReport = await runCoverage(testVerifyHandoffPath);
    const secondReportFile = readFileSync(reportPath, 'utf8');
    if (JSON.stringify(report) !== JSON.stringify(secondReport) || firstReport !== secondReportFile) {
      return { name: path, status: 'fail', message: 'runTwice report output drifted' };
    }
  }

  const mismatch = expectedMismatch(report, thrown, expected);
  const message = [
    mismatch,
    report !== undefined && !existsSync(reportPath) ? `report was not written to ${reportPath}` : '',
    existsSync(logPath) ? `runner wrote to log path ${logPath}` : '',
  ].filter((part) => part.length > 0).join('; ');
  rmSync(tempPath, { force: true, recursive: true });
  return { name: path, status: message.length === 0 ? 'pass' : 'fail', message };
  } finally {
    rmSync(tempPath, { force: true, recursive: true });
  }
}

async function runCanonicalHandoffFixture(): Promise<FixtureResult> {
  const name = 'canonical /.spec handoff';
  try {
    return await runCanonicalHandoffFixtureBody(name);
  } catch (error) {
    return { name, status: 'fail', message: error instanceof Error ? error.message : String(error) };
  }
}

async function runCanonicalHandoffFixtureBody(name: string): Promise<FixtureResult> {
  const fixturePath = join(fixtureRoot, 'all-resolved-pass');
  const fixture = readFixture(fixturePath);
  const expected = readExpected(fixturePath);
  const sandboxRoot = mkdtempSync(join(tmpdir(), 'image-slot-canonical-'));
  const fixtureRootPath = join(sandboxRoot, 'canonical-image-slot');
  const projectPath = join(fixtureRootPath, 'project');
  const distPath = join(projectPath, 'dist');
  const producerHandoffPath = join(fixtureRootPath, 'producer-handoff.json');
  const testVerifyHandoffPath = join(fixtureRootPath, 'test-verify-handoff.json');
  const logPath = join(fixtureRootPath, 'image-coverage-report.json');
  const canonicalRoot = '/.spec/canonical-image-slot';
  const previousSpecRoot = process.env[TEST_SPEC_ROOT_ENV];

  try {
    process.env[TEST_SPEC_ROOT_ENV] = sandboxRoot;
    materializeProject(projectPath, distPath, fixture);
    writeJson(producerHandoffPath, {
      inputs: {
        output_path: `${canonicalRoot}/project`,
        project_path: `${canonicalRoot}/project`,
        dist_root: `${canonicalRoot}/project/dist`,
        component_library_path: `${canonicalRoot}/project`,
      },
      outputs: {},
    });
    writeJson(testVerifyHandoffPath, {
      inputs: {
        phase_handoff_path: `${canonicalRoot}/producer-handoff.json`,
        project_path: `${canonicalRoot}/project`,
        dist_root: `${canonicalRoot}/project/dist`,
      },
      outputs: {
        log_path: `${canonicalRoot}/image-coverage-report.json`,
      },
    });

    const canonicalHandoffPath = `${canonicalRoot}/test-verify-handoff.json`;
    assertCanonicalContext(readCoverageContext(canonicalHandoffPath), {
      test_verify_handoff_path: testVerifyHandoffPath,
      phase_handoff_path: producerHandoffPath,
      project_path: projectPath,
      dist_path: distPath,
      log_path: logPath,
      component_map_path: join(projectPath, '_component-map.json'),
    });
    const report = await runCoverage(canonicalHandoffPath);
    const reportPath = `${logPath}.image-coverage.json`;
    const mismatch = expectedMismatch(report, undefined, expected);
    const message = [
      mismatch,
      existsSync(reportPath) ? '' : 'canonical report was not written under the sandbox root',
      existsSync(logPath) ? 'runner wrote to the canonical log path' : '',
    ].filter((part) => part.length > 0).join('; ');
    if (message.length > 0) {
      return { name, status: 'fail', message };
    }
    return { name, status: 'pass', message: '' };
  } finally {
    if (previousSpecRoot === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
    else process.env[TEST_SPEC_ROOT_ENV] = previousSpecRoot;
    rmSync(sandboxRoot, { force: true, recursive: true });
  }
}

function assertCanonicalContext(context: CoverageContext, expected: Record<string, string>): void {
  const actual: Record<string, string> = {
    test_verify_handoff_path: context.test_verify_handoff_path,
    phase_handoff_path: context.phase_handoff_path,
    project_path: context.project_path,
    dist_path: context.dist_path,
    log_path: context.log_path,
    component_map_path: context.component_map_paths[0] ?? '',
  };
  for (const [field, expectedPath] of Object.entries(expected)) {
    if (actual[field] !== expectedPath) {
      throw new Error(`canonical ${field}: expected ${expectedPath}, received ${actual[field]}`);
    }
  }
}

function materializeProject(projectPath: string, distPath: string, fixture: FixtureProjectSpec): void {
  const buildRecord = {
    site: 'https://example.com',
    base: '/',
    format: 'file',
    trailing_slash: 'never',
    built_root: 'dist',
    build_id: fixture.build_id ?? 'fixture-build',
    built_at: '2026-01-01T00:00:00.000Z',
    routes: ['/'],
  };
  writeJson(join(projectPath, '.build-published.json'), buildRecord);
  writeJson(join(distPath, '.build-origin.json'), buildRecord);
  if (fixture.component_map !== undefined) {
    writeJson(join(projectPath, '_component-map.json'), {
      $schema: 'component-map-v1',
      components: fixture.component_map,
    });
  }
  for (const [file, value] of Object.entries(fixture.data_files ?? {})) {
    writeJson(join(projectPath, file), value);
  }
  if (fixture.render_report !== undefined) {
    writeJson(join(projectPath, '.render-coverage-report.json'), fixture.render_report);
  }
  for (const [file, value] of Object.entries(fixture.dist_files ?? {})) {
    writeText(join(distPath, file), value);
  }
  for (const asset of fixture.assets ?? []) {
    writeText(join(distPath, asset), 'fixture');
  }
  if (fixture.image_manifest !== undefined) {
    writeJson(join(projectPath, '06-images', 'image-manifest.json'), fixture.image_manifest);
  }
}

function expectedMismatch(report: ImageCoverageReport | undefined, thrown: ImageCoverageError | undefined, expected: ExpectedFixture): string {
  const problems: string[] = [];
  if (expected.error_code !== undefined) {
    if (thrown === undefined) problems.push(`expected thrown ${expected.error_code}, got no error`);
    else if (thrown.code !== expected.error_code) problems.push(`expected thrown ${expected.error_code}, got ${thrown.code}`);
  } else if (thrown !== undefined) {
    problems.push(`unexpected thrown ${thrown.code}: ${thrown.message}`);
  }
  for (const needle of expected.error_includes ?? []) {
    if (thrown === undefined || !thrown.message.includes(needle)) problems.push(`missing error message containing ${needle}`);
  }
  if (expected.verdict === undefined) return problems.join('; ');
  if (report === undefined) {
    problems.push('expected a report, got no report');
    return problems.join('; ');
  }
  if (report.verdict !== expected.verdict) problems.push(`expected verdict ${expected.verdict}, got ${report.verdict}`);
  if (report.fail_code !== expected.fail_code) problems.push(`expected fail_code ${expected.fail_code ?? '(none)'}, got ${report.fail_code ?? '(none)'}`);
  if (expected.approved_authority !== undefined && report.approved_authority !== expected.approved_authority) {
    problems.push(`expected approved_authority ${expected.approved_authority}, got ${report.approved_authority}`);
  }
  for (const needle of expected.citation_includes ?? []) {
    if (!report.citations.some((citation) => citation.includes(needle))) problems.push(`missing citation containing ${needle}`);
  }
  const counts = classificationCounts(report);
  for (const [classification, expectedCount] of Object.entries(expected.classification_counts ?? {})) {
    const actualCount = counts[classification as SlotClassification] ?? 0;
    if (actualCount !== expectedCount) problems.push(`expected ${classification} count ${expectedCount}, got ${actualCount}`);
  }
  const sources = new Set(report.pages.flatMap((page) => page.classifications.map((classification) => classification.source)));
  for (const source of expected.source_includes ?? []) {
    if (!sources.has(source)) problems.push(`missing source ${source}`);
  }
  return problems.join('; ');
}

function classificationCounts(report: ImageCoverageReport): Partial<Record<SlotClassification, number>> {
  const counts: Partial<Record<SlotClassification, number>> = {};
  for (const classification of report.pages.flatMap((page) => page.classifications)) {
    counts[classification.classification] = (counts[classification.classification] ?? 0) + 1;
  }
  return counts;
}

function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function writeText(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value, 'utf8');
}

const results: FixtureResult[] = [];
for (const path of fixtureDirectories(fixtureRoot)) results.push(await runFixture(path));
results.push(await runCanonicalHandoffFixture());
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}${result.message.length === 0 ? '' : ` - ${result.message}`}`);
if (failed.length > 0) throw new Error(`image slot coverage fixture failures: ${failed.map((result) => result.name).join(', ')}`);
