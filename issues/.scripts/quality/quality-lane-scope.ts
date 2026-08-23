import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { runSpawnSync } from '../child-process';
import type { QualityContext, QualityStep } from './quality-contract.ts';
import { QualityCommandError, type CommandRequest } from './quality-command.ts';
import { staticClosure } from './quality-size-audit.ts';

// A lane gate runs from a managed worktree, where repo-wide format or lint debt would fail every
// lane regardless of what its issue changed, and the full self-test tier re-pays its whole cost on
// every lane run. The lane scope narrows exactly those steps: format and lint findings outside the
// lane's changed files become advisory report lines, and the self-test tiers run only the entries
// whose static import closure intersects the changed sources. Repo-global steps and every gate run
// outside a managed worktree are untouched.
interface LaneScope {
  readonly controlRoot: string;
  readonly changedFiles: readonly string[];
}

type LaneCommandContext = Pick<QualityContext, 'repoRoot' | 'runCommand' | 'report'>;
type LaneSelectionContext = Pick<QualityContext, 'repoRoot' | 'absoluteScopes' | 'report'>;

const LANE_SCOPES = new Map<string, LaneScope | undefined>();

function laneGitText(root: string, args: string[]): string {
  const result = runSpawnSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (result.status !== 0) {
    throw new Error(
      `quality lane scope git failed: ${JSON.stringify({ root, args, status: result.status, stderr: result.stderr })}`
    );
  }
  return result.stdout.trim();
}

function measureLaneScope(repoRoot: string): LaneScope | undefined {
  const worktreesDir = path.dirname(repoRoot);
  const issuesDir = path.dirname(worktreesDir);
  const controlRoot = path.dirname(issuesDir);
  if (path.basename(worktreesDir) !== 'worktrees' || path.basename(issuesDir) !== 'issues') return undefined;
  if (!fs.existsSync(path.join(controlRoot, 'issues', 'config.yaml'))) return undefined;
  const base = laneGitText(repoRoot, ['merge-base', 'main', 'HEAD']);
  const changed = [
    ...laneGitText(repoRoot, ['diff', '--name-only', base]).split(/\r?\n/),
    ...laneGitText(repoRoot, ['ls-files', '--others', '--exclude-standard']).split(/\r?\n/)
  ].filter((line) => line.length > 0);
  return { controlRoot, changedFiles: [...new Set(changed)].sort() };
}

function resolveLaneScope(repoRoot: string): LaneScope | undefined {
  if (!LANE_SCOPES.has(repoRoot)) LANE_SCOPES.set(repoRoot, measureLaneScope(repoRoot));
  return LANE_SCOPES.get(repoRoot);
}

function repoRelative(repoRoot: string, absolute: string): string {
  return path.relative(repoRoot, absolute).replace(/\\/g, '/');
}

interface LaneFindingsRequest {
  readonly context: LaneCommandContext;
  readonly step: QualityStep;
  readonly lane: LaneScope;
  readonly findingFiles: readonly string[];
  readonly error: QualityCommandError;
}

// An empty finding list means the analyzer failed for a reason other than findings, so the original
// command failure is raised untouched rather than swallowed as advisory.
function raiseLaneFindings(request: LaneFindingsRequest): void {
  const { context, step, lane, findingFiles, error } = request;
  if (findingFiles.length === 0) throw error;
  const changedSet = new Set(lane.changedFiles.map((file) => path.resolve(context.repoRoot, file)));
  const changed = findingFiles
    .filter((file) => changedSet.has(file))
    .map((file) => repoRelative(context.repoRoot, file));
  const advisory = findingFiles
    .filter((file) => !changedSet.has(file))
    .map((file) => repoRelative(context.repoRoot, file));
  if (changed.length > 0) {
    throw new QualityCommandError(
      error.result,
      `Quality command failed: ${JSON.stringify({ step, laneChangedFindings: changed, repoWideAdvisory: advisory, status: error.result.status })}`,
      { cause: error }
    );
  }
  context.report(step, `quality: step=${step} lane-advisory repoWideFindings=${JSON.stringify(advisory)}`);
}

// Prettier colors its warn markers, so the lines are matched with ANSI escapes stripped. The
// escape byte is built at runtime so no control character appears in this source.
const ANSI_COLOR_PATTERN = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

function prettierFindingFiles(request: CommandRequest, stderr: string, targets: readonly string[]): string[] {
  const targetSet = new Set(targets.map((target) => path.resolve(target)));
  return stderr
    .replace(ANSI_COLOR_PATTERN, '')
    .split(/\r?\n/)
    .filter((line) => line.startsWith('[warn] '))
    .map((line) => path.resolve(request.cwd, line.slice('[warn] '.length)))
    .filter((file) => targetSet.has(file));
}

export async function runLaneScopedFormat(
  context: LaneCommandContext,
  targets: readonly string[],
  request: CommandRequest
): Promise<void> {
  const lane = resolveLaneScope(context.repoRoot);
  if (lane === undefined) {
    await context.runCommand(request);
    return;
  }
  try {
    await context.runCommand(request);
  } catch (error) {
    if (!(error instanceof QualityCommandError)) throw error;
    raiseLaneFindings({
      context,
      step: 'format',
      lane,
      findingFiles: prettierFindingFiles(request, error.result.stderr, targets),
      error
    });
  }
}

function lintFailureFiles(stdout: string): string[] | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return undefined;
  }
  if (!Array.isArray(parsed)) return undefined;
  const failing: string[] = [];
  for (const entry of parsed) {
    const record = entry as { filePath?: unknown; errorCount?: unknown };
    if (typeof record.filePath !== 'string' || typeof record.errorCount !== 'number') return undefined;
    if (record.errorCount > 0) failing.push(record.filePath);
  }
  return failing;
}

export async function runLaneScopedLint(context: LaneCommandContext, request: CommandRequest): Promise<string> {
  const lane = resolveLaneScope(context.repoRoot);
  if (lane === undefined) return (await context.runCommand(request)).stdout;
  try {
    return (await context.runCommand(request)).stdout;
  } catch (error) {
    if (!(error instanceof QualityCommandError)) throw error;
    const failing = lintFailureFiles(error.result.stdout);
    if (failing === undefined) throw error;
    raiseLaneFindings({ context, step: 'lint', lane, findingFiles: failing.map((file) => path.resolve(file)), error });
    return error.result.stdout;
  }
}

interface LaneChangeAttribution {
  readonly sources: readonly string[];
  readonly unattributable: readonly string[];
}

// A changed scope file that is not an existing TypeScript source (a config, a deletion, a rename
// source) cannot be attributed through import closures, so its presence keeps the full tier.
function attributeLaneChanges(context: LaneSelectionContext, lane: LaneScope): LaneChangeAttribution {
  const inScope = (absolute: string): boolean =>
    context.absoluteScopes.some((scope) => absolute === scope || absolute.startsWith(`${scope}${path.sep}`));
  const scoped = lane.changedFiles.map((file) => path.resolve(context.repoRoot, file)).filter(inScope);
  return {
    sources: scoped.filter((file) => /\.tsx?$/.test(file) && fs.existsSync(file)),
    unattributable: scoped.filter((file) => !/\.tsx?$/.test(file) || !fs.existsSync(file))
  };
}

function selectLaneEntries(
  context: LaneSelectionContext,
  step: QualityStep,
  lane: LaneScope,
  entries: readonly string[]
): readonly string[] {
  const attribution = attributeLaneChanges(context, lane);
  if (attribution.unattributable.length > 0) {
    const kept = attribution.unattributable.map((file) => repoRelative(context.repoRoot, file));
    context.report(step, `quality: step=${step} lane-scope=full unattributable=${JSON.stringify(kept)}`);
    return entries;
  }
  const changed = new Set(attribution.sources);
  const selected = entries.filter((entry) => staticClosure(entry).some((file) => changed.has(path.resolve(file))));
  context.report(
    step,
    `quality: step=${step} lane-scoped selected=${selected.length}/${entries.length} changedSources=${attribution.sources.length}`
  );
  return selected;
}

export function laneSelfTestEntries(
  context: LaneSelectionContext,
  step: QualityStep,
  entries: readonly string[]
): readonly string[] {
  const lane = resolveLaneScope(context.repoRoot);
  return lane === undefined ? entries : selectLaneEntries(context, step, lane, entries);
}

function assertLane(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality lane scope self-test: ${message}`);
}

function writeLaneFile(root: string, relative: string, content: string): void {
  const absolute = path.join(root, relative);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content);
}

function createLaneFixture(): { controlRoot: string; worktreePath: string } {
  const controlRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-lane-scope-'));
  writeLaneFile(controlRoot, 'issues/config.yaml', 'issues_root: issues\n');
  writeLaneFile(controlRoot, 'src/a.ts', 'export const a = 1;\n');
  writeLaneFile(controlRoot, 'src/c.ts', 'export const c = 1;\n');
  writeLaneFile(controlRoot, 'scripts/helper.ts', 'export const helper = 1;\n');
  writeLaneFile(controlRoot, 'scripts/entry-a.ts', "import './helper.ts';\n");
  writeLaneFile(controlRoot, 'scripts/entry-b.ts', 'export const b = 1;\n');
  laneGitText(controlRoot, ['init', '-b', 'main']);
  laneGitText(controlRoot, ['config', 'user.name', 'Fixture']);
  laneGitText(controlRoot, ['config', 'user.email', 'fixture@example.com']);
  laneGitText(controlRoot, ['add', '.']);
  laneGitText(controlRoot, ['commit', '-m', 'fixture']);
  laneGitText(controlRoot, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD']);
  return { controlRoot, worktreePath: path.join(controlRoot, 'issues', 'worktrees', 'sample') };
}

function runLaneDetectionSelfTest(fixture: { controlRoot: string; worktreePath: string }): LaneScope {
  writeLaneFile(fixture.worktreePath, 'src/a.ts', 'export const a = 2;\n');
  writeLaneFile(fixture.worktreePath, 'src/b.ts', 'export const b = 1;\n');
  writeLaneFile(fixture.worktreePath, 'src/c.ts', 'export const c = 2;\n');
  laneGitText(fixture.worktreePath, ['add', 'src/c.ts']);
  laneGitText(fixture.worktreePath, ['commit', '-m', 'change c']);
  writeLaneFile(fixture.worktreePath, 'scripts/helper.ts', 'export const helper = 2;\n');
  assertLane(resolveLaneScope(fixture.controlRoot) === undefined, 'control root resolves no lane');
  const lane = resolveLaneScope(fixture.worktreePath);
  if (lane === undefined) throw new Error('quality lane scope self-test: managed worktree resolves a lane');
  assertLane(
    lane.changedFiles.join('|') === 'scripts/helper.ts|src/a.ts|src/b.ts|src/c.ts',
    `lane changed files: ${lane.changedFiles.join('|')}`
  );
  return lane;
}

function runLaneSelectionSelfTest(worktreePath: string, lane: LaneScope, reports: string[]): void {
  const context: LaneSelectionContext = {
    repoRoot: worktreePath,
    absoluteScopes: [path.join(worktreePath, 'scripts')],
    report: (_step, line) => {
      reports.push(line);
    }
  };
  const entries = [path.join(worktreePath, 'scripts', 'entry-a.ts'), path.join(worktreePath, 'scripts', 'entry-b.ts')];
  const selected = laneSelfTestEntries(context, 'test-self-unit', entries);
  assertLane(selected.length === 1 && selected[0] === entries[0], 'closure-affected entry selected');
  assertLane(
    reports.some((line) => line.includes('lane-scoped selected=1/2')),
    'lane selection reported'
  );
  const withConfig: LaneScope = { controlRoot: lane.controlRoot, changedFiles: ['scripts/settings.json'] };
  assertLane(
    selectLaneEntries(context, 'test-self-unit', withConfig, entries).length === entries.length,
    'unattributable scope change keeps the full tier'
  );
  const outsideScope: LaneScope = { controlRoot: lane.controlRoot, changedFiles: ['docs/readme.md'] };
  assertLane(
    selectLaneEntries(context, 'test-self-unit', outsideScope, entries).length === 0,
    'out-of-scope change selects no entries'
  );
}

async function expectLaneFailure(run: () => Promise<unknown>, marker: string, message: string): Promise<void> {
  try {
    await run();
  } catch (error) {
    assertLane(error instanceof Error && error.message.includes(marker), `${message}: ${(error as Error).message}`);
    return;
  }
  throw new Error(`quality lane scope self-test: ${message} did not raise`);
}

async function runLaneFormatSelfTest(worktreePath: string, reports: string[]): Promise<void> {
  const changedTarget = path.join(worktreePath, 'src', 'a.ts');
  const unrelatedTarget = path.join(worktreePath, 'src', 'unrelated.ts');
  const request: CommandRequest = { step: 'format', operation: 'prettier', args: [], cwd: worktreePath };
  const failing = (stderr: string): LaneCommandContext => ({
    repoRoot: worktreePath,
    runCommand: () =>
      Promise.reject(
        new QualityCommandError(
          { status: 1, signal: null, stdout: '', stderr },
          'Quality command failed: fixture-format'
        )
      ),
    report: (_step, line) => {
      reports.push(line);
    }
  });
  const summary = '[warn] Code style issues found in 1 file. Run Prettier with --write to fix.';
  const esc = String.fromCharCode(27);
  const coloredWarn = `[${esc}[33mwarn${esc}[39m]`;
  await expectLaneFailure(
    () => runLaneScopedFormat(failing(`${coloredWarn} src/a.ts\n${summary}\n`), [changedTarget], request),
    'laneChangedFindings',
    'changed format finding fails the lane through colored output'
  );
  await runLaneScopedFormat(failing(`[warn] src/unrelated.ts\n${summary}\n`), [unrelatedTarget], request);
  assertLane(
    reports.some((line) => line.includes('step=format lane-advisory') && line.includes('src/unrelated.ts')),
    'repo-wide format finding reported as advisory'
  );
  await expectLaneFailure(
    () => runLaneScopedFormat(failing('prettier exploded\n'), [changedTarget], request),
    'fixture-format',
    'format crash rethrows the original failure'
  );
}

async function runLaneLintSelfTest(worktreePath: string, reports: string[]): Promise<void> {
  const request: CommandRequest = { step: 'lint', operation: 'eslint', args: [], cwd: worktreePath };
  const failing = (stdout: string): LaneCommandContext => ({
    repoRoot: worktreePath,
    runCommand: () =>
      Promise.reject(
        new QualityCommandError({ status: 1, signal: null, stdout, stderr: '' }, 'Quality command failed: fixture-lint')
      ),
    report: (_step, line) => {
      reports.push(line);
    }
  });
  const results = (rows: { file: string; errors: number }[]): string =>
    JSON.stringify(rows.map((row) => ({ filePath: path.join(worktreePath, row.file), errorCount: row.errors })));
  await expectLaneFailure(
    () =>
      runLaneScopedLint(
        failing(
          results([
            { file: 'src/a.ts', errors: 1 },
            { file: 'src/clean.ts', errors: 0 }
          ])
        ),
        request
      ),
    'laneChangedFindings',
    'changed lint finding fails the lane'
  );
  const advisoryStdout = results([{ file: 'src/unrelated.ts', errors: 2 }]);
  assertLane(
    (await runLaneScopedLint(failing(advisoryStdout), request)) === advisoryStdout,
    'advisory lint failure returns the result stdout'
  );
  assertLane(
    reports.some((line) => line.includes('step=lint lane-advisory') && line.includes('src/unrelated.ts')),
    'repo-wide lint finding reported as advisory'
  );
  await expectLaneFailure(
    () => runLaneScopedLint(failing('eslint exploded'), request),
    'fixture-lint',
    'lint crash rethrows the original failure'
  );
}

export async function runLaneScopeSelfTest(): Promise<void> {
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-lane-plain-'));
  try {
    assertLane(resolveLaneScope(plain) === undefined, 'plain directory resolves no lane');
    const passthrough: CommandRequest[] = [];
    const plainContext: LaneCommandContext = {
      repoRoot: plain,
      runCommand: (request) => {
        passthrough.push(request);
        return Promise.resolve({ status: 0, signal: null, stdout: '[]', stderr: '' });
      },
      report: () => {}
    };
    const request: CommandRequest = { step: 'format', operation: 'prettier', args: [], cwd: plain };
    await runLaneScopedFormat(plainContext, [], request);
    assertLane(
      (await runLaneScopedLint(plainContext, { ...request, step: 'lint' })) === '[]',
      'non-lane lint returns command stdout'
    );
    assertLane(passthrough.length === 2, 'non-lane wrappers pass the command through');
  } finally {
    fs.rmSync(plain, { recursive: true, force: true });
  }
  const fixture = createLaneFixture();
  try {
    const reports: string[] = [];
    const lane = runLaneDetectionSelfTest(fixture);
    runLaneSelectionSelfTest(fixture.worktreePath, lane, reports);
    await runLaneFormatSelfTest(fixture.worktreePath, reports);
    await runLaneLintSelfTest(fixture.worktreePath, reports);
  } finally {
    fs.rmSync(fixture.controlRoot, { recursive: true, force: true });
  }
  console.log('quality lane scope: self-test ok');
}
