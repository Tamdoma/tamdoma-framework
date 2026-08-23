#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { getFileInfo } from 'prettier';
import { decodeDependencyCruiserModuleCount } from './assert-dependency-cruiser-analysis.ts';
import { decodeJscpdSourceCount } from './assert-jscpd-analysis.ts';
import { readConfig } from './lifecycle.ts';
import {
  QUALITY_COMMAND_BUDGET,
  QUALITY_PRETTIER_ARGS,
  QUALITY_STEPS,
  type QualityContext,
  type QualityReport,
  type QualityStep
} from './quality/quality-contract.ts';
import { type JsonValue, jsonObject, objectValue } from './quality/json-values.ts';
import { resolvedKnipFiles } from './quality/knip-files.ts';
import { countFixtureWorld, fixtureContext } from './quality/quality-count-fixtures.ts';
import { assertNoSelfTestRecursion, runRecursionAuditFixtureSelfTest } from './quality/quality-recursion-audit.ts';
import {
  assertDiscoveryFixture,
  buildEntries,
  runDiscoveryFixtureSelfTest,
  selfTestPlan,
  sizeResolution,
  sourceFiles,
  walkFiles
} from './quality/quality-discovery.ts';
import { runQualitySizeAuditSelfTest } from './quality/quality-size-audit.ts';
import {
  createReportSink,
  runGate,
  runSuiteParitySelfTest,
  settleEntries,
  type QualityRunners
} from './quality/quality-schedule.ts';
import {
  createCommand,
  createCommandBudget,
  qualityCommandFailureOutcome,
  runCommandBoundarySelfTest,
  runHangRetrySelfTest,
  runSubprocessGuardSelfTest,
  type CommandRequest
} from './quality/quality-command.ts';
import {
  laneSelfTestEntries,
  runLaneScopeSelfTest,
  runLaneScopedFormat,
  runLaneScopedLint
} from './quality/quality-lane-scope.ts';
import { runGateMemoSelfTest, withGateMemo } from './quality/gate-memo.ts';
import { resolveInitializedRepoRoot, runMaintainerGateCli } from './quality/maintainer-gate.ts';
import { effectiveTsconfigContent, runDiffScopeSelfTest } from './quality/diff-scope.ts';
import { runDiffGateCli, runDiffGateSelfTest } from './quality/diff-gate.ts';
import { memoizedSelfTestRunner, runSelfTestMemoSelfTest } from './quality/self-test-memo.ts';

export function resolveQualityScopes(config: ReturnType<typeof readConfig>, scriptsDir: string): string[] {
  return [scriptsDir, ...(config.quality?.analyzed_scopes ?? [])].map((scope) =>
    path.posix.normalize(scope.replace(/\\/g, '/'))
  );
}

function assertPositive(context: QualityContext, step: QualityStep, source: string, count: number): number {
  if (!Number.isInteger(count) || count <= 0) {
    throw new Error(`quality step ${step} analyzed zero inputs: ${source}=${count}; scope=${context.scopes.join(',')}`);
  }
  context.report(step, `quality: step=${step} scope=${context.scopes.join(',')} ${source}=${count}`);
  return count;
}

async function resolvedFormatFiles(context: QualityContext): Promise<string[]> {
  const files = context.absoluteScopes.flatMap(walkFiles);
  const fileInfo = await Promise.all(
    files.map((file) => getFileInfo(file, { ignorePath: path.join(context.repoRoot, '.prettierignore') }))
  );
  return files.filter((_, index) => !fileInfo[index].ignored && fileInfo[index].inferredParser !== null);
}

function lintResultCount(content: string): number {
  const reports = JSON.parse(content) as JsonValue;
  return Array.isArray(reports) ? reports.length : 0;
}

function dependencyCruiserCount(report: string): number {
  return decodeDependencyCruiserModuleCount(fs.readFileSync(report, 'utf8'), report);
}

function jscpdCount(report: string): number {
  return decodeJscpdSourceCount(fs.readFileSync(report, 'utf8'), report);
}

function relativeFromRun(context: QualityContext, target: string): string {
  return path.relative(context.runDir, target).replace(/\\/g, '/');
}

// Each writing step owns a directory allocated before any step starts, so overlapping analyzers
// never share an output path and never create one under each other.
function stepDir(context: QualityContext, step: QualityStep): string {
  return path.join(context.runDir, step === 'duplication' ? 'jscpd' : step);
}

function writeEffectiveConfigs(context: QualityContext): void {
  fs.mkdirSync(context.runDir, { recursive: true });
  fs.writeFileSync(
    context.effectiveTsconfig,
    effectiveTsconfigContent({
      raw: fs.readFileSync(path.join(context.scriptsDir, 'quality', 'tsconfig.json'), 'utf8'),
      repoRoot: context.repoRoot,
      scriptsDir: context.scriptsDir,
      selection: { kind: 'include', absoluteScopes: context.absoluteScopes }
    })
  );
  const knip = jsonObject(fs.readFileSync(path.join(context.scriptsDir, 'quality', 'knip.json'), 'utf8'), 'knip');
  const patterns = context.absoluteScopes.map((scope) => {
    const relative = path.relative(context.scriptsDir, scope).replace(/\\/g, '/');
    return `${relative === '' ? '.' : relative}/**/*.ts`;
  });
  fs.writeFileSync(
    context.effectiveKnip,
    `${JSON.stringify(
      {
        ...knip,
        entry: patterns,
        project: patterns,
        ignoreDependencies: [
          ...(Array.isArray(knip.ignoreDependencies) ? knip.ignoreDependencies : []),
          'dependency-cruiser',
          'eslint',
          'jscpd'
        ]
      },
      null,
      2
    )}\n`
  );
}

// Resolution is pure so a self-test child can build the same run description the gate uses without
// rewriting the effective configs its concurrent siblings are reading.
function resolveContext(report: QualityReport, runCommand: QualityContext['runCommand']): QualityContext {
  const repoRoot = path.resolve(import.meta.dir, '..', '..');
  const config = readConfig(repoRoot);
  const scopes = resolveQualityScopes(config, config.scripts_dir);
  const runDir = path.join(repoRoot, 'issues', 'run', 'quality');
  return {
    repoRoot,
    scriptsDir: path.join(repoRoot, ...config.scripts_dir.split('/')),
    runDir,
    scopes,
    absoluteScopes: scopes.map((scope) => path.join(repoRoot, ...scope.split('/'))),
    effectiveTsconfig: path.join(runDir, 'tsconfig.json'),
    effectiveKnip: path.join(runDir, 'knip.json'),
    runCommand,
    report
  };
}

function createRunContext(report: QualityReport): QualityContext {
  const resolved = resolveContext(report, createCommand(createCommandBudget(QUALITY_COMMAND_BUDGET)));
  // Decorated here rather than in resolveContext so the parity and count self-tests, which build
  // probe contexts through resolveContext-shaped fixtures, keep seeing an undecorated runner.
  const context: QualityContext = {
    ...resolved,
    runCommand: memoizedSelfTestRunner({ repoRoot: resolved.repoRoot, runner: resolved.runCommand, report })
  };
  writeEffectiveConfigs(context);
  for (const step of ['architecture', 'build', 'duplication'] as const) {
    fs.mkdirSync(stepDir(context, step), { recursive: true });
  }
  return context;
}

async function runFormat(context: QualityContext): Promise<void> {
  const targets = await resolvedFormatFiles(context);
  assertPositive(context, 'format', 'targets', targets.length);
  await runLaneScopedFormat(context, targets, {
    step: 'format',
    operation: path.join(context.scriptsDir, 'node_modules', '.bin', 'prettier'),
    args: [...QUALITY_PRETTIER_ARGS, '--check', ...context.absoluteScopes],
    cwd: context.repoRoot
  });
}

async function runTypecheck(context: QualityContext): Promise<void> {
  assertPositive(context, 'typecheck', 'sourceFiles', sourceFiles(context).length);
  await context.runCommand({
    step: 'typecheck',
    operation: path.join(context.scriptsDir, 'node_modules', '.bin', 'tsc'),
    args: ['-p', context.effectiveTsconfig],
    cwd: context.repoRoot
  });
}

async function runLint(context: QualityContext): Promise<void> {
  const stdout = await runLaneScopedLint(context, {
    step: 'lint',
    operation: path.join(context.scriptsDir, 'node_modules', '.bin', 'eslint'),
    args: [
      '--config',
      path.join(context.scriptsDir, 'quality', 'eslint.config.mjs'),
      '--format',
      'json',
      ...context.absoluteScopes
    ],
    cwd: context.repoRoot,
    env: { ...process.env, ISSUES_QUALITY_TSCONFIG: context.effectiveTsconfig }
  });
  assertPositive(context, 'lint', 'resultFiles', lintResultCount(stdout));
}

async function runArchitecture(context: QualityContext): Promise<void> {
  const report = path.join(stepDir(context, 'architecture'), 'dependency-cruiser-report.json');
  await context.runCommand({
    step: 'architecture',
    operation: path.join(context.scriptsDir, 'node_modules', '.bin', 'dependency-cruiser'),
    args: [
      '--config',
      path.join(context.scriptsDir, 'quality', 'dependency-cruiser.config.cjs'),
      '--output-type',
      'json',
      '--output-to',
      relativeFromRun(context, report),
      ...context.absoluteScopes
    ],
    cwd: context.runDir,
    env: { ...process.env, ISSUES_QUALITY_TSCONFIG: context.effectiveTsconfig }
  });
  assertPositive(context, 'architecture', 'totalCruised', dependencyCruiserCount(report));
}

// Coverage tier decides membership; measured effective size decides nothing about which command an
// entry runs in, so both tiers report the downgrades their entries carry rather than moving them.
function selfTestRequests(context: QualityContext, step: 'test-self-unit' | 'test-self-full'): CommandRequest[] {
  const plan = selfTestPlan(context);
  const discovered = step === 'test-self-unit' ? plan.unit : plan.full;
  assertPositive(context, step, 'entrypoints', discovered.length);
  const entries = laneSelfTestEntries(context, step, discovered);
  for (const entry of entries) {
    const resolution = sizeResolution(plan, context, entry);
    if (resolution.requested === resolution.effective) continue;
    context.report(
      step,
      `quality: step=${step} downgraded=${resolution.entry} violations=${resolution.evidence.length} first=${resolution.evidence[0]}`
    );
  }
  return entries.map((entry) => ({
    step,
    operation: process.execPath,
    args: ['--no-install', entry, '--self-test'],
    cwd: context.repoRoot,
    entry: path.relative(context.repoRoot, entry).replace(/\\/g, '/')
  }));
}

async function runSelfTestTier(context: QualityContext, step: 'test-self-unit' | 'test-self-full'): Promise<void> {
  assertDiscoveryFixture(context);
  await settleEntries(context, step, selfTestRequests(context, step));
}

async function runBuild(context: QualityContext): Promise<void> {
  const entries = buildEntries(context);
  assertPositive(context, 'build', 'entrypoints', entries.length);
  const output = stepDir(context, 'build');
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });
  await settleEntries(
    context,
    'build',
    entries.map((entry) => ({
      step: 'build' as const,
      operation: process.execPath,
      args: ['build', entry, '--target', 'bun', '--outfile', path.join(output, `${path.basename(entry, '.ts')}.js`)],
      cwd: context.repoRoot,
      entry: path.relative(context.repoRoot, entry).replace(/\\/g, '/')
    }))
  );
  assertPositive(context, 'build', 'outputs', walkFiles(output).length);
}

async function runDeadCode(context: QualityContext): Promise<void> {
  assertPositive(
    context,
    'dead-code',
    'resolvedProjectAndEntryFiles',
    resolvedKnipFiles(context.effectiveKnip, context.scriptsDir).length
  );
  await context.runCommand({
    step: 'dead-code',
    operation: path.join(context.scriptsDir, 'node_modules', '.bin', 'knip'),
    args: ['--config', context.effectiveKnip],
    cwd: context.scriptsDir
  });
}

async function runDuplication(context: QualityContext): Promise<void> {
  const reportRoot = stepDir(context, 'duplication');
  fs.rmSync(reportRoot, { recursive: true, force: true });
  await context.runCommand({
    step: 'duplication',
    operation: path.join(context.scriptsDir, 'node_modules', '.bin', 'jscpd'),
    args: [
      '--config',
      path.join(context.scriptsDir, 'quality', 'jscpd.json'),
      '--output',
      reportRoot,
      ...context.absoluteScopes
    ],
    cwd: context.repoRoot
  });
  assertPositive(context, 'duplication', 'sources', jscpdCount(path.join(reportRoot, 'jscpd-report.json')));
}

const RUNNERS: QualityRunners = {
  format: runFormat,
  typecheck: runTypecheck,
  lint: runLint,
  architecture: runArchitecture,
  'test-self-unit': (context) => runSelfTestTier(context, 'test-self-unit'),
  'test-self-full': (context) => runSelfTestTier(context, 'test-self-full'),
  build: runBuild,
  'dead-code': runDeadCode,
  duplication: runDuplication
};

function assertCountFixture(
  context: QualityContext,
  step: QualityStep,
  source: string,
  counts: [number, number]
): void {
  assertPositive(context, step, source, counts[0]);
  try {
    assertPositive(context, step, source, counts[1]);
    throw new Error(`quality self-test: ${step} zero fixture passed`);
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !error.message.includes(`quality step ${step}`) ||
      !error.message.includes(`${source}=0`)
    ) {
      throw error;
    }
  }
}

function runEffectiveConfigSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-self-test-'));
  try {
    const scriptsDir = path.join(root, 'issues', '.scripts');
    const runDir = path.join(root, 'issues', 'run', 'quality');
    fs.mkdirSync(path.join(scriptsDir, 'quality'), { recursive: true });
    fs.writeFileSync(
      path.join(scriptsDir, 'quality', 'tsconfig.json'),
      '{"compilerOptions":{"paths":{"js-yaml":["./issues/.scripts/node_modules/js-yaml"],"fixture":["./src/fixture"]}},"include":[]}\n'
    );
    fs.writeFileSync(path.join(scriptsDir, 'quality', 'knip.json'), '{"entry":[],"project":[]}\n');
    const context = fixtureContext(root, [scriptsDir, path.join(root, 'src')]);
    writeEffectiveConfigs(context);
    const files = walkFiles(runDir).map((file) => path.basename(file));
    if (files.join('|') !== 'knip.json|tsconfig.json') throw new Error('quality self-test: effective config outputs');
    const effectiveTsconfig = jsonObject(fs.readFileSync(context.effectiveTsconfig, 'utf8'), 'effective tsconfig');
    const effectiveKnip = jsonObject(fs.readFileSync(context.effectiveKnip, 'utf8'), 'effective knip');
    if (
      JSON.stringify(effectiveTsconfig.include) !==
        JSON.stringify(context.absoluteScopes.map((scope) => `${scope.replace(/\\/g, '/')}/**/*.ts`)) ||
      JSON.stringify(objectValue(effectiveTsconfig.compilerOptions, 'effective compilerOptions').paths) !==
        JSON.stringify({
          'js-yaml': [path.resolve(root, './issues/.scripts/node_modules/js-yaml')],
          fixture: [path.resolve(root, './src/fixture')]
        }) ||
      JSON.stringify(effectiveKnip.entry) !== JSON.stringify(['./**/*.ts', '../../src/**/*.ts']) ||
      JSON.stringify(effectiveKnip.project) !== JSON.stringify(['./**/*.ts', '../../src/**/*.ts'])
    ) {
      throw new Error('quality self-test: effective config file-set matrix');
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

async function countFixtures(
  world: ReturnType<typeof countFixtureWorld>
): Promise<readonly [QualityStep, string, [number, number]][]> {
  const { positive, empty, absent, ignoredOnly } = world;
  return [
    ['format', 'targets', [(await resolvedFormatFiles(positive)).length, (await resolvedFormatFiles(empty)).length]],
    ['typecheck', 'sourceFiles', [sourceFiles(positive).length, sourceFiles(absent).length]],
    ['lint', 'resultFiles', [lintResultCount('[{}]'), lintResultCount('[]')]],
    [
      'architecture',
      'totalCruised',
      [dependencyCruiserCount(world.dependencyPositive), dependencyCruiserCount(world.dependencyZero)]
    ],
    ['test-self-unit', 'entrypoints', [selfTestPlan(positive).unit.length, selfTestPlan(absent).unit.length]],
    ['test-self-full', 'entrypoints', [selfTestPlan(positive).full.length, selfTestPlan(absent).full.length]],
    ['build', 'entrypoints', [buildEntries(positive).length, buildEntries(absent).length]],
    ['build', 'outputs', [walkFiles(world.buildOutput).length, walkFiles(world.emptyOutput).length]],
    [
      'dead-code',
      'resolvedProjectAndEntryFiles',
      [
        resolvedKnipFiles(positive.effectiveKnip, positive.scriptsDir).length,
        resolvedKnipFiles(ignoredOnly.effectiveKnip, ignoredOnly.scriptsDir).length
      ]
    ],
    ['duplication', 'sources', [jscpdCount(world.duplicationPositive), jscpdCount(world.duplicationZero)]]
  ];
}

async function runCountSourceSelfTests(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-count-self-test-'));
  try {
    const world = countFixtureWorld(root);
    for (const [step, source, counts] of await countFixtures(world)) {
      assertCountFixture(world.positive, step, source, counts);
    }
    for (const step of QUALITY_STEPS) {
      if (RUNNERS[step] === undefined) throw new Error(`quality self-test: missing runner ${step}`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

// The audit runs against the live analyzed scopes rather than a fixture, because the property it
// protects is about this repository's own sources, and it is encoded here so it is re-asked on every
// gate rather than once by hand. The gate runners are excluded: they run the gate, they are not self-tests.
function runRecursionAuditSelfTest(): void {
  const repoRoot = resolveInitializedRepoRoot(path.resolve(import.meta.dir, '..', '..'));
  const config = readConfig(repoRoot);
  const scriptsDir = path.join(repoRoot, ...config.scripts_dir.split('/'));
  const files = sourceFiles({
    absoluteScopes: resolveQualityScopes(config, config.scripts_dir).map((scope) =>
      path.join(repoRoot, ...scope.split('/'))
    )
  }).filter(
    (file) =>
      path.resolve(file) !== path.resolve(scriptsDir, 'quality.ts') &&
      path.resolve(file) !== path.resolve(scriptsDir, 'quality', 'maintainer-gate.ts') &&
      path.resolve(file) !== path.resolve(scriptsDir, 'quality', 'quality-recursion-audit.ts')
  );
  assertNoSelfTestRecursion({
    repoRoot,
    files,
    gateExemptFiles: [path.resolve(repoRoot, 'skills/init-issues/scripts/payload-sync/quality-consumer-self-test.ts')]
  });
}

async function runSelfTestChecks(): Promise<void> {
  const expected = ['issues/.scripts', 'herdr', 'skills/consult-issue/scripts', 'skills/init-issues/scripts'];
  const config: ReturnType<typeof readConfig> = {
    issues_root: 'issues',
    scripts_dir: 'issues/.scripts',
    worktree_root: 'issues/worktrees',
    branch_prefix: 'worktree-',
    grounding: 'none',
    quality: { analyzed_scopes: expected.slice(1) }
  };
  if (
    resolveQualityScopes(config, config.scripts_dir).join('|') !== expected.join('|') ||
    resolveQualityScopes({ ...config, quality: undefined }, config.scripts_dir).join('|') !== 'issues/.scripts'
  ) {
    throw new Error('quality self-test: configured scope mismatch');
  }
  await runCountSourceSelfTests();
  runEffectiveConfigSelfTest();
  runRecursionAuditSelfTest();
  runRecursionAuditFixtureSelfTest();
  runDiscoveryFixtureSelfTest();
  runQualitySizeAuditSelfTest();
  runDiffScopeSelfTest();
  runDiffGateSelfTest();
  runHangRetrySelfTest();
  await runGateMemoSelfTest();
  await runSelfTestMemoSelfTest();
  await runLaneScopeSelfTest();
  await runSuiteParitySelfTest(RUNNERS);
  await runSubprocessGuardSelfTest();
  await runCommandBoundarySelfTest();
  console.log('quality: self-test ok');
}

async function runGateCli(): Promise<void> {
  const sink = createReportSink();
  const context = createRunContext(sink.report);
  try {
    await withGateMemo({
      repoRoot: context.repoRoot,
      check: 'gate',
      scopes: context.scopes,
      run: () => runGate(context, RUNNERS)
    });
  } finally {
    sink.flush();
  }
}

function cliCommand(step: string | undefined): (() => Promise<void>) | undefined {
  if (step === '--self-test') return runSelfTestChecks;
  if (step === 'gate') return runGateCli;
  if (step === 'maintainer-gate') return runMaintainerGateCli;
  if (step === 'maintainer-diff') return () => Promise.resolve(runDiffGateCli());
  return undefined;
}

async function runCli(): Promise<void> {
  const [step, extra] = process.argv.slice(2);
  const command = cliCommand(step);
  if (command !== undefined && extra === undefined) return await command();
  if (!QUALITY_STEPS.includes(step as QualityStep) || extra !== undefined) {
    throw new Error(
      `Usage: quality.ts <gate|maintainer-gate|maintainer-diff|${QUALITY_STEPS.join('|')}> | --self-test`
    );
  }
  const sink = createReportSink();
  const context = createRunContext(sink.report);
  try {
    await RUNNERS[step as QualityStep](context);
  } finally {
    sink.flush();
  }
}

if (import.meta.main) {
  try {
    await runCli();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const outcome = qualityCommandFailureOutcome(error);
    if (outcome === undefined) throw error;
    console.error(error.message);
    if (outcome.signal === null) process.exitCode = outcome.status ?? 1;
    else process.kill(process.pid, outcome.signal);
  }
}
