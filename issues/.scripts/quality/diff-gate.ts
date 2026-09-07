import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { readConfig } from '../lifecycle/config-state-codec';
import {
  formatQualityGateHangLine,
  QualityGateHangError,
  runWithHangRetry,
  spawnSyncCommand,
  type SyncCommandSpawner
} from './quality-command.ts';
import { complexityOutputLines, findingLine, parseLintResults, scopeLintOutput } from './complexity-scope.ts';
import { TANGLED } from './complexity-scope-checks.ts';
import { QUALITY_MAINTAINER_SELF_TEST_PATHS } from './quality-contract.ts';
import { selfTestPlan, sourceFiles } from './quality-discovery.ts';
import { readGateThresholds, writeEffectiveThresholds } from './gate-thresholds.ts';
import { staticClosure } from './quality-size-audit.ts';
import {
  MAINTAINER_CHAIN,
  maintainerAnalyzedScopes,
  resolveInitializedRepoRoot,
  runMaintainerChain
} from './maintainer-gate.ts';
import {
  directDependents,
  effectiveTsconfigContent,
  parseTsconfigProjectFiles,
  parseCruiseModules,
  partitionChangedFiles,
  selectByClosure,
  type DiffPartition
} from './diff-scope.ts';

// The mid-cycle diff gate: lint and typecheck over the changed files against main plus
// their direct dependents from the dependency cruise, and the self-test entrypoints whose static
// import closure owns a changed file. It answers intermediate verdicts — repair acceptance,
// rechecks, block clears — while the full maintainer gate stays where the merge boundary needs it:
// the first C-ready promotion and the D-merge preflight.

const GIT_TIMEOUT_MS = 120_000;
const DIFF_COMMAND_TIMEOUT_MS = 600_000;

// One entrypoint's own self-test costs an order of magnitude more than every other step here, so it
// gets its own ceiling rather than the default being raised for all of them. `runWithHangRetry`
// spends the whole ceiling TWICE before it raises, so a blanket raise doubles what every real hang
// costs. Measured green end to end at 1,295s on a quiet tree (issues/run/fixer/
// w7-selftest-20260824T0214Z.log); config-preflight alone is ~995s of it and moved 15% between two
// runs, so the ceiling is sized for that variance, not for the median.
const SELF_TEST_CEILING_MS: Record<string, number> = { 'sync-payload.ts': 2_400_000 };

function gitLines(request: { repoRoot: string; args: string[]; spawner: SyncCommandSpawner }): string[] {
  const stdout = runWithHangRetry(
    {
      label: `git ${request.args[0]}`,
      operation: 'git',
      args: ['-C', request.repoRoot, ...request.args],
      cwd: request.repoRoot,
      timeoutMs: GIT_TIMEOUT_MS,
      capture: true
    },
    request.spawner
  );
  return stdout.split(/\r?\n/).filter((line) => line.length > 0);
}

// The same delta the lane scope measures: working tree against the merge base with main, plus
// untracked files. On the main checkout the merge base is HEAD, so this reads the uncommitted work.
export function measureChangedFiles(repoRoot: string, spawner: SyncCommandSpawner = spawnSyncCommand): string[] {
  const base = gitLines({ repoRoot, args: ['merge-base', 'main', 'HEAD'], spawner }).join('');
  return [
    ...new Set([
      ...gitLines({ repoRoot, args: ['diff', '--name-only', base], spawner }),
      ...gitLines({ repoRoot, args: ['ls-files', '--others', '--exclude-standard'], spawner })
    ])
  ].sort();
}

export interface DiffGateContext {
  repoRoot: string;
  scriptsDir: string;
  scopes: readonly string[];
  runDir: string;
  spawner: SyncCommandSpawner;
  // The unattributable route's full-gate fallback, injected so a fixture can prove the route is
  // taken without spending the chain.
  runFallback: (context: DiffGateContext) => Promise<void>;
}

// Formatting never blocks: the maintainer chain's chunk aggregate (`quality:chunk:maintainer`) runs
// `format:check:maintainer` ahead of `docs`, so the diff gate's routes take the docs step alone and
// keep every other stage. The chain itself stays as the maintainer gate runs it.
const DOCS_SCRIPT = 'docs';
const FORMAT_BEARING_SCRIPT = 'quality:chunk:maintainer';
export const DIFF_GATE_FALLBACK_CHAIN: readonly string[] = MAINTAINER_CHAIN.map((script) =>
  script === FORMAT_BEARING_SCRIPT ? DOCS_SCRIPT : script
);

// Certified under its own name: a green fallback omits the chain's format stage, so it must never
// be adopted where the whole maintainer chain is expected.
function runFallbackChain(context: DiffGateContext): Promise<void> {
  return runMaintainerChain({
    repoRoot: context.repoRoot,
    scriptsDir: context.scriptsDir,
    scopes: context.scopes,
    check: 'maintainer-diff',
    chain: DIFF_GATE_FALLBACK_CHAIN
  });
}

function binPath(context: DiffGateContext, tool: string): string {
  return path.join(context.scriptsDir, 'node_modules', '.bin', tool);
}

function absoluteRepoPath(context: DiffGateContext, repoPath: string): string {
  return path.join(context.repoRoot, ...repoPath.split('/'));
}

// The cruise runs rule-free: the diff gate wants the dependency graph, and the architecture verdict
// on that graph belongs to the full gate's own step. The effective tsconfig keeps import resolution
// identical to the full gate's cruise.
function cruiseDependents(context: DiffGateContext, changed: readonly string[]): readonly string[] {
  const tsconfigPath = path.join(context.runDir, 'tsconfig-full.json');
  fs.writeFileSync(
    tsconfigPath,
    effectiveTsconfigContent({
      raw: fs.readFileSync(path.join(context.scriptsDir, 'quality', 'tsconfig.json'), 'utf8'),
      repoRoot: context.repoRoot,
      scriptsDir: context.scriptsDir,
      selection: {
        kind: 'full',
        files: sourceFiles({
          absoluteScopes: context.scopes.map((scope) => absoluteRepoPath(context, scope))
        })
      }
    })
  );
  const cruiseConfigPath = path.join(context.runDir, 'depcruise.json');
  fs.writeFileSync(
    cruiseConfigPath,
    `${JSON.stringify({
      options: {
        doNotFollow: { path: 'node_modules' },
        exclude: ['issues/worktrees', 'issues/run/quality', 'node_modules'],
        tsConfig: { fileName: tsconfigPath },
        tsPreCompilationDeps: true
      }
    })}\n`
  );
  const reportPath = path.join(context.runDir, 'dependency-cruiser-report.json');
  runWithHangRetry(
    {
      label: 'diff-gate cruise',
      operation: binPath(context, 'dependency-cruiser'),
      args: ['--config', cruiseConfigPath, '--output-type', 'json', '--output-to', reportPath, ...context.scopes],
      cwd: context.repoRoot,
      timeoutMs: DIFF_COMMAND_TIMEOUT_MS
    },
    context.spawner
  );
  return directDependents(parseCruiseModules(fs.readFileSync(reportPath, 'utf8'), reportPath), new Set(changed));
}

// Batches sized well under the Windows cmd 8191-character ceiling, leaving room for the operation
// path and the per-invocation config arguments.
const COMMAND_LINE_BATCH_BUDGET = 6000;

function batchByArgLength(targets: readonly string[]): readonly (readonly string[])[] {
  return targets.reduce<string[][]>((batches, target) => {
    const current = batches.at(-1);
    const currentLength = current === undefined ? 0 : current.reduce((sum, arg) => sum + arg.length + 3, 0);
    if (current === undefined || currentLength + target.length + 3 > COMMAND_LINE_BATCH_BUDGET) {
      return [...batches, [target]];
    }
    current.push(target);
    return batches;
  }, []);
}

// One eslint batch, captured as JSON: a non-zero status is eslint's verdict on the batch, judged
// below rather than raised here; a hang or a non-JSON failure is raised as the command failure.
export function lintBatch(context: DiffGateContext, batch: readonly string[], env: NodeJS.ProcessEnv): string {
  const request = {
    label: 'diff-gate lint',
    operation: binPath(context, 'eslint'),
    args: ['--config', path.join(context.scriptsDir, 'quality', 'eslint.config.mjs'), '--format', 'json', ...batch],
    cwd: context.repoRoot,
    env,
    timeoutMs: DIFF_COMMAND_TIMEOUT_MS,
    capture: true
  };
  for (const attempt of [1, 2] as const) {
    const outcome = context.spawner(request);
    if (outcome.hung) {
      if (attempt === 2) {
        const hang = new QualityGateHangError(request);
        console.log(formatQualityGateHangLine(hang));
        throw hang;
      }
      console.error(`gate: ${request.label} hung at ${request.timeoutMs}ms; killed, retrying once`);
      continue;
    }
    if (outcome.status !== 0 && parseLintResults(outcome.stdout) === undefined) {
      throw new Error(`Gate command failed: ${JSON.stringify({ label: request.label, status: outcome.status })}`);
    }
    return outcome.stdout;
  }
  throw new Error(`Gate command retry loop exited without an outcome: ${request.label}`);
}

// The source route judges lint through the shared complexity scope: touched-function findings red,
// untouched ones print as information, and the carried rules red on their own surviving errors.
function runScopedLint(context: DiffGateContext, targets: readonly string[]): void {
  const fullTsconfig = path.join(context.runDir, 'tsconfig-full.json');
  writeEffectiveThresholds(fullTsconfig, readGateThresholds(context.repoRoot));
  const lintEnv = { ...process.env, ISSUES_QUALITY_TSCONFIG: fullTsconfig };
  // The eslint bin resolves through a cmd shim on Windows, whose 8191-character command line dies
  // silently (observed exit 5, no output) once a widely-imported source drags in enough dependents.
  // Batching by cumulative argument length keeps every invocation under that ceiling.
  const results = batchByArgLength(targets).flatMap(
    (batch) => parseLintResults(lintBatch(context, batch, lintEnv)) ?? []
  );
  const scoped = scopeLintOutput({
    repoRoot: context.repoRoot,
    stdout: JSON.stringify(results),
    spawner: context.spawner
  });
  if (scoped === undefined) throw new Error('diff gate: lint output was not eslint JSON');
  for (const line of complexityOutputLines(context.repoRoot, scoped, context.runDir)) console.log(`diff gate: ${line}`);
  if (scoped.touched.length > 0) {
    throw new Error(
      `Gate command failed: ${JSON.stringify({
        label: 'diff-gate lint',
        complexityRed: scoped.touched.map((finding) => findingLine(context.repoRoot, finding))
      })}`
    );
  }
  const failing = scoped.carried.filter((result) => result.errorCount > 0);
  if (failing.length === 0) return;
  for (const result of failing) {
    for (const message of result.messages) {
      console.log(
        `diff gate: lint ${path.relative(context.repoRoot, result.filePath)}:${message.line} ${message.ruleId ?? ''} ${message.message}`
      );
    }
  }
  throw new Error(
    `Gate command failed: ${JSON.stringify({
      label: 'diff-gate lint',
      files: failing.map((result) => path.relative(context.repoRoot, result.filePath).replace(/\\/g, '/'))
    })}`
  );
}

function runSourceChecks(context: DiffGateContext, partition: DiffPartition): void {
  const dependents = cruiseDependents(context, partition.sources);
  const targets = [...partition.sources, ...dependents].map((repoPath) => absoluteRepoPath(context, repoPath));
  console.log(
    `diff gate: sources=${partition.sources.length} dependents=${dependents.length} ${JSON.stringify(dependents)}`
  );
  const run = (label: string, operation: string, args: string[], env?: NodeJS.ProcessEnv): void => {
    runWithHangRetry(
      { label, operation, args, cwd: context.repoRoot, env, timeoutMs: DIFF_COMMAND_TIMEOUT_MS },
      context.spawner
    );
  };
  runScopedLint(context, targets);
  const scopedTsconfig = path.join(context.runDir, 'tsconfig.json');
  fs.writeFileSync(
    scopedTsconfig,
    effectiveTsconfigContent({
      raw: fs.readFileSync(path.join(context.scriptsDir, 'quality', 'tsconfig.json'), 'utf8'),
      repoRoot: context.repoRoot,
      scriptsDir: context.scriptsDir,
      selection: { kind: 'files', files: targets }
    })
  );
  run('diff-gate typecheck', binPath(context, 'tsc'), ['-p', scopedTsconfig]);
}

function ownedSelfTests(context: DiffGateContext, changedSources: readonly string[]): readonly string[] {
  const plan = selfTestPlan({
    repoRoot: context.repoRoot,
    scriptsDir: context.scriptsDir,
    absoluteScopes: context.scopes.map((scope) => absoluteRepoPath(context, scope))
  });
  const entries = [
    ...new Set([
      ...plan.unit,
      ...plan.full,
      ...QUALITY_MAINTAINER_SELF_TEST_PATHS.map((repoPath) => absoluteRepoPath(context, repoPath)).filter(fs.existsSync)
    ])
  ];
  return selectByClosure({
    entries,
    changed: new Set(changedSources.map((repoPath) => path.resolve(absoluteRepoPath(context, repoPath)))),
    closure: staticClosure
  });
}

function runOwnedSelfTests(context: DiffGateContext, partition: DiffPartition): void {
  const selected = ownedSelfTests(context, partition.sources);
  console.log(
    `diff gate: self-tests=${selected.length} ${JSON.stringify(selected.map((entry) => path.relative(context.repoRoot, entry).replace(/\\/g, '/')))}`
  );
  for (const entry of selected) {
    runWithHangRetry(
      {
        label: `diff-gate self-test ${path.basename(entry)}`,
        operation: process.execPath,
        args: ['--no-install', entry, '--self-test'],
        cwd: context.repoRoot,
        timeoutMs: SELF_TEST_CEILING_MS[path.basename(entry)] ?? DIFF_COMMAND_TIMEOUT_MS
      },
      context.spawner
    );
  }
}

export async function runDiffGateCli(): Promise<void> {
  const repoRoot = resolveInitializedRepoRoot(path.resolve(import.meta.dir, '..'));
  const config = readConfig(repoRoot);
  const context: DiffGateContext = {
    repoRoot,
    scriptsDir: path.join(repoRoot, ...config.scripts_dir.split('/')),
    scopes: maintainerAnalyzedScopes(config),
    runDir: path.join(repoRoot, 'issues', 'run', 'quality', 'diff'),
    spawner: spawnSyncCommand,
    runFallback: runFallbackChain
  };
  fs.mkdirSync(context.runDir, { recursive: true });
  await runDiffGate(context, measureChangedFiles(repoRoot));
}

async function runDiffGate(context: DiffGateContext, changed: readonly string[]): Promise<void> {
  const partition = partitionChangedFiles({
    changed,
    scopes: context.scopes,
    isSourceFile: (repoPath) => fs.existsSync(absoluteRepoPath(context, repoPath))
  });
  if (partition.unattributable.length > 0) {
    console.log(
      `diff gate: cannot attribute ${JSON.stringify(partition.unattributable)}; falling back to the full maintainer gate`
    );
    await context.runFallback(context);
    return;
  }
  if (partition.sources.length === 0 && partition.docs.length === 0) {
    console.log(`diff gate: no gate-relevant changes (ignored=${JSON.stringify(partition.ignored)})`);
    return;
  }
  if (partition.sources.length > 0) {
    runSourceChecks(context, partition);
    runOwnedSelfTests(context, partition);
  }
  if (partition.docs.length > 0) {
    console.log(`diff gate: docs chunk for ${JSON.stringify(partition.docs)}`);
    runWithHangRetry(
      {
        label: 'diff-gate docs chunk',
        operation: process.execPath,
        args: ['run', DOCS_SCRIPT],
        cwd: context.scriptsDir,
        timeoutMs: DIFF_COMMAND_TIMEOUT_MS
      },
      context.spawner
    );
  }
  console.log(`diff gate: green (changed=${changed.length} ignored=${partition.ignored.length})`);
}

function assertGate(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality diff gate self-test: ${message}`);
}

function fixtureGit(root: string, args: string[]): void {
  const outcome = spawnSyncCommand({
    label: `fixture git ${args[0]}`,
    operation: 'git',
    args: ['-C', root, ...args],
    cwd: root,
    timeoutMs: GIT_TIMEOUT_MS,
    capture: true
  });
  if (outcome.status !== 0) throw new Error(`quality diff gate self-test: git ${args.join(' ')} failed`);
}

function isFormatCommand(request: { operation: string; args: string[] }): boolean {
  return request.operation.includes('prettier') || request.args.some((arg) => arg.includes('format'));
}

// Both non-source routes run with a misformatted docs surface on disk: the docs route must spawn
// the docs step alone, and the unattributable route must take a fallback chain that carries no
// format stage. Neither may reach prettier.
async function runDiffGateRouteSelfTest(root: string): Promise<void> {
  fs.mkdirSync(path.join(root, 'issues', '.scripts'), { recursive: true });
  fs.writeFileSync(path.join(root, 'issues', 'config.yaml'), 'issues_root:    issues\n');
  const spawned: { operation: string; args: string[] }[] = [];
  let fallbacks = 0;
  const context: DiffGateContext = {
    repoRoot: root,
    scriptsDir: path.join(root, 'issues', '.scripts'),
    scopes: ['issues/.scripts'],
    runDir: path.join(root, 'run'),
    spawner: (request) => {
      spawned.push({ operation: request.operation, args: request.args });
      return { status: 0, signal: null, stdout: '', hung: false };
    },
    runFallback: () => {
      fallbacks += 1;
      return Promise.resolve();
    }
  };
  await runDiffGate(context, ['issues/config.yaml']);
  assertGate(
    spawned.length === 1 && spawned[0].args.join(' ') === `run ${DOCS_SCRIPT}`,
    `docs route spawns the docs step alone: ${JSON.stringify(spawned)}`
  );
  assertGate(!spawned.some(isFormatCommand), 'docs route reaches no format command');
  await runDiffGate(context, ['issues/.scripts/settings.json']);
  assertGate(fallbacks === 1 && spawned.length === 1, 'unattributable route takes the fallback and spawns nothing');
  assertGate(
    DIFF_GATE_FALLBACK_CHAIN.join('|') ===
      MAINTAINER_CHAIN.map((s) => (s === FORMAT_BEARING_SCRIPT ? DOCS_SCRIPT : s)).join('|') &&
      !DIFF_GATE_FALLBACK_CHAIN.includes(FORMAT_BEARING_SCRIPT) &&
      DIFF_GATE_FALLBACK_CHAIN.includes(DOCS_SCRIPT) &&
      DIFF_GATE_FALLBACK_CHAIN.length === MAINTAINER_CHAIN.length,
    `fallback chain keeps every stage but the format-bearing one: ${DIFF_GATE_FALLBACK_CHAIN.join('|')}`
  );
}

const FIXTURE_CONFIG =
  'gate:\n  thresholds:\n    cyclomatic: 3\n    cognitive: 50\n    max_depth: 50\n    function_lines: 500\n    params: 50\n';

const BROWSER_POLICY_FIXTURE_PATHS = [
  '.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/scripts/red-team.ts',
  '.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/workspaces/site/scripts/red-team.ts',
  '.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts',
  '.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts'
] as const;

// A real repository run through the source route with the real cruise, eslint and tsc: b.ts is a
// direct dependent of the changed a.ts and carries its own untouched violation.
function createSourceRouteFixture(): DiffGateContext {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-diff-gate-source-'));
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.writeFileSync(path.join(root, 'issues', 'config.yaml'), FIXTURE_CONFIG);
  fs.writeFileSync(path.join(root, 'src', 'a.ts'), TANGLED);
  for (const relativeFile of [
    ...BROWSER_POLICY_FIXTURE_PATHS,
    '.claude/hooks/.hidden/nested.ts',
    '.claude/hooks/component.tsx'
  ]) {
    const file = path.join(root, relativeFile);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'export const fixture = 1;\n');
  }
  fs.writeFileSync(
    path.join(root, 'src', 'b.ts'),
    [
      "import { plain } from './a.ts';",
      '',
      'export function dependentTangled(value: number): number {',
      '  let total = plain(value);',
      '  if (value > 1) total += 1;',
      '  if (value > 2) total += 2;',
      '  if (value > 3) total += 3;',
      '  if (value > 4) total += 4;',
      '  return total;',
      '}',
      ''
    ].join('\n')
  );
  fs.writeFileSync(path.join(root, '.gitignore'), 'run/\n');
  fixtureGit(root, ['init', '-b', 'main']);
  fixtureGit(root, ['config', 'user.name', 'Fixture']);
  fixtureGit(root, ['config', 'user.email', 'fixture@example.com']);
  fixtureGit(root, ['add', '.']);
  fixtureGit(root, ['commit', '-q', '-m', 'fixture']);
  return {
    repoRoot: root,
    scriptsDir: path.resolve(import.meta.dir, '..'),
    scopes: ['src', '.claude/hooks'],
    runDir: path.join(root, 'run'),
    spawner: spawnSyncCommand,
    runFallback: () => Promise.reject(new Error('quality diff gate self-test: unexpected fallback'))
  };
}

async function sourceRouteVerdict(context: DiffGateContext): Promise<{ red: string | undefined; output: string[] }> {
  const output: string[] = [];
  const log = console.log;
  console.log = (line: string): void => {
    output.push(line);
  };
  try {
    fs.mkdirSync(context.runDir, { recursive: true });
    await runDiffGate(context, ['src/a.ts']);
    return { red: undefined, output };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { red: error.message, output };
  } finally {
    console.log = log;
  }
}

// Through the real route both ways: the changed file's untouched violation and the dependent's
// violation print as information and the route is green; the touched function reds with its
// signature and the dependent's finding stays out of it.
async function runSourceRouteSelfTest(): Promise<void> {
  const context = createSourceRouteFixture();
  try {
    const source = path.join(context.repoRoot, 'src', 'a.ts');
    fs.writeFileSync(source, TANGLED.replace('return value + 1;', 'return value + 2;'));
    const untouched = await sourceRouteVerdict(context);
    assertGate(untouched.red === undefined, `untouched violations keep the source route green: ${untouched.red}`);
    const fullProjectFiles = parseTsconfigProjectFiles(
      fs.readFileSync(path.join(context.runDir, 'tsconfig-full.json'), 'utf8'),
      context.repoRoot
    );
    for (const relativeFile of [
      ...BROWSER_POLICY_FIXTURE_PATHS,
      '.claude/hooks/.hidden/nested.ts',
      '.claude/hooks/component.tsx'
    ]) {
      assertGate(
        fullProjectFiles.filter((file) => file === path.resolve(context.repoRoot, relativeFile)).length === 1,
        `diff full tsconfig includes ${relativeFile}`
      );
    }
    assertGate(
      untouched.output.some((line) => line.includes('dependents=1')) &&
        untouched.output.some((line) => line.includes('diff gate: complexity-red count=0')) &&
        untouched.output.some((line) => /diff gate: complexity-info count=3 report=/.test(line)),
      `source route prints the dependent's finding as information: ${untouched.output.join('|')}`
    );
    fs.writeFileSync(source, TANGLED.replace('total += 1;', 'total += 10;'));
    const touched = await sourceRouteVerdict(context);
    assertGate(
      touched.red !== undefined &&
        touched.red.includes('"label":"diff-gate lint"') &&
        touched.red.includes('src/a.ts:1 rule=complexity measured=5 threshold=3') &&
        !touched.red.includes('src/b.ts'),
      `touched function reds the source route alone: ${touched.red}`
    );
  } finally {
    fs.rmSync(context.repoRoot, { recursive: true, force: true });
  }
}

export async function runDiffGateSelfTest(): Promise<void> {
  const routeRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-diff-gate-routes-'));
  try {
    await runDiffGateRouteSelfTest(routeRoot);
  } finally {
    fs.rmSync(routeRoot, { recursive: true, force: true });
  }
  await runSourceRouteSelfTest();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-diff-gate-'));
  try {
    fs.writeFileSync(path.join(root, 'tracked.ts'), 'export const tracked = 1;\n');
    fs.writeFileSync(path.join(root, 'stable.ts'), 'export const stable = 1;\n');
    fixtureGit(root, ['init', '-b', 'main']);
    fixtureGit(root, ['config', 'user.name', 'Fixture']);
    fixtureGit(root, ['config', 'user.email', 'fixture@example.com']);
    fixtureGit(root, ['add', '.']);
    fixtureGit(root, ['commit', '-m', 'fixture']);
    fs.writeFileSync(path.join(root, 'tracked.ts'), 'export const tracked = 2;\n');
    fs.writeFileSync(path.join(root, 'fresh.ts'), 'export const fresh = 1;\n');
    const changed = measureChangedFiles(root);
    assertGate(changed.join('|') === 'fresh.ts|tracked.ts', `measured changed files: ${changed.join('|')}`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log('quality diff gate: self-test ok');
}
