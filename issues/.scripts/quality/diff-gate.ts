import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { readConfig } from '../lifecycle/config-state-codec';
import { runWithHangRetry, spawnSyncCommand, type SyncCommandSpawner } from './quality-command.ts';
import { QUALITY_MAINTAINER_SELF_TEST_PATHS, QUALITY_PRETTIER_ARGS } from './quality-contract.ts';
import { selfTestPlan } from './quality-discovery.ts';
import { staticClosure } from './quality-size-audit.ts';
import { maintainerAnalyzedScopes, resolveInitializedRepoRoot, runMaintainerGateCli } from './maintainer-gate.ts';
import {
  directDependents,
  effectiveTsconfigContent,
  parseCruiseModules,
  partitionChangedFiles,
  selectByClosure,
  type DiffPartition
} from './diff-scope.ts';

// The mid-cycle diff gate: format, lint, and typecheck over the changed files against main plus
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

interface DiffGateContext {
  repoRoot: string;
  scriptsDir: string;
  scopes: readonly string[];
  runDir: string;
  spawner: SyncCommandSpawner;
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
      selection: { kind: 'include', absoluteScopes: context.scopes.map((scope) => absoluteRepoPath(context, scope)) }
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
  run('diff-gate format', binPath(context, 'prettier'), [
    ...QUALITY_PRETTIER_ARGS,
    '--check',
    ...partition.sources.map((repoPath) => absoluteRepoPath(context, repoPath))
  ]);
  // The eslint bin resolves through a cmd shim on Windows, whose 8191-character command line dies
  // silently (observed exit 5, no output) once a widely-imported source drags in enough dependents.
  // Batching by cumulative argument length keeps every invocation under that ceiling.
  const lintEnv = { ...process.env, ISSUES_QUALITY_TSCONFIG: path.join(context.runDir, 'tsconfig-full.json') };
  const lintConfigArgs = ['--config', path.join(context.scriptsDir, 'quality', 'eslint.config.mjs')];
  for (const batch of batchByArgLength(targets)) {
    run('diff-gate lint', binPath(context, 'eslint'), [...lintConfigArgs, ...batch], lintEnv);
  }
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
    spawner: spawnSyncCommand
  };
  fs.mkdirSync(context.runDir, { recursive: true });
  const changed = measureChangedFiles(repoRoot);
  const partition = partitionChangedFiles({
    changed,
    scopes: context.scopes,
    isSourceFile: (repoPath) => fs.existsSync(absoluteRepoPath(context, repoPath))
  });
  if (partition.unattributable.length > 0) {
    console.log(
      `diff gate: cannot attribute ${JSON.stringify(partition.unattributable)}; falling back to the full maintainer gate`
    );
    await runMaintainerGateCli();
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
        args: ['run', 'quality:chunk:maintainer'],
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

export function runDiffGateSelfTest(): void {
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
