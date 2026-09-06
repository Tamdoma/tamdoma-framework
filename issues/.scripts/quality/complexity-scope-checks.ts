import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { GateStep } from './quality-contract.ts';
import {
  QualityCommandError,
  spawnSyncCommand,
  type CommandRequest,
  type CommandResult,
  type CommandRunner
} from './quality-command.ts';
import {
  functionSpan,
  gitStdout,
  measuredAgainstThreshold,
  parseChangedLines,
  scopeComplexity,
  type LintResult
} from './complexity-scope.ts';

// The complexity scope's self-tests: pure fixtures for hunk parsing, deletion gaps, function
// ownership and message shapes, then a real repository with a real eslint run judged both ways
// through the gate's lint wrapper.

interface LintRunnerContext {
  readonly repoRoot: string;
  readonly runCommand: CommandRunner;
  readonly report: (step: GateStep, line: string) => void;
}

export type LintRunner = (context: LintRunnerContext, request: CommandRequest) => Promise<string>;

function assertScope(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality complexity scope self-test: ${message}`);
}

function runParseSelfTest(root: string): void {
  const diff = [
    'diff --git src/a.ts src/a.ts',
    '--- src/a.ts',
    '+++ src/a.ts',
    '@@ -10,2 +10,3 @@ context',
    '@@ -30 +31 @@',
    '@@ -40,2 +40,0 @@',
    'diff --git src/gone.ts src/gone.ts',
    '--- src/gone.ts',
    '+++ /dev/null',
    '@@ -1,5 +0,0 @@'
  ].join('\n');
  const changed = parseChangedLines(root, diff);
  assertScope(changed.size === 1, `deleted file is not a changed file: ${changed.size}`);
  assertScope(
    JSON.stringify(changed.get(path.resolve(root, 'src/a.ts'))) ===
      JSON.stringify({
        lines: [
          { start: 10, end: 12 },
          { start: 31, end: 31 }
        ],
        gaps: [40]
      }),
    'hunk ranges and deletion gap'
  );
}

const SPAN_SOURCE = [
  'export function outer(value: number, callback = () => 0): number {',
  '  const inner = (x: number): number => {',
  '    return x + 1;',
  '  };',
  '  return inner(value) + callback();',
  '}',
  '',
  'export const top = 1;'
].join('\n');

function runSpanSelfTest(): void {
  const span = (line: number, column: number): string =>
    JSON.stringify(functionSpan(SPAN_SOURCE, 'span.ts', line, column));
  assertScope(span(1, 8) === '{"start":1,"end":6}', `outer keyword, not the default arrow: ${span(1, 8)}`);
  assertScope(span(1, 17) === '{"start":1,"end":6}', `outer name: ${span(1, 17)}`);
  assertScope(span(1, 49) === '{"start":1,"end":1}', `default arrow itself: ${span(1, 49)}`);
  assertScope(span(3, 5) === '{"start":2,"end":4}', `innermost arrow: ${span(3, 5)}`);
  assertScope(span(5, 3) === '{"start":1,"end":6}', `outer body: ${span(5, 3)}`);
  assertScope(span(8, 1) === '{"start":8,"end":8}', `no function: ${span(8, 1)}`);
}

// Real message shapes with digits in the function names: the measurement never reads a name.
function runMessageSelfTest(): void {
  const cases: [string, string, number, number][] = [
    ['complexity', "Function 'parse2026' has a complexity of 2. Maximum allowed is 1.", 2, 1],
    ['max-params', "Function 'parse2026' has too many parameters (3). Maximum allowed is 1.", 3, 1],
    ['max-lines-per-function', "Getter 'x9' has too many lines (4). Maximum allowed is 1.", 4, 1],
    ['max-depth', 'Blocks are nested too deeply (2). Maximum allowed is 1.', 2, 1],
    [
      'sonarjs/cognitive-complexity',
      'Refactor this function to reduce its Cognitive Complexity from 20 to the 15 allowed.',
      20,
      15
    ]
  ];
  for (const [rule, message, measured, threshold] of cases) {
    const parsed = measuredAgainstThreshold(rule, message);
    assertScope(parsed.measured === measured && parsed.threshold === threshold, `${rule}: ${JSON.stringify(parsed)}`);
  }
  try {
    measuredAgainstThreshold('complexity', "Function 'x' has a complexity of 2.");
    throw new Error('quality complexity scope self-test: unmatched message accepted');
  } catch (error) {
    assertScope(
      error instanceof Error && error.message.includes('unrecognized complexity message'),
      'unmatched message'
    );
  }
}

function complexityAt(file: string, line: number, column: number): LintResult {
  return {
    filePath: file,
    errorCount: 1,
    messages: [
      {
        ruleId: 'complexity',
        severity: 2,
        line,
        column,
        message: "Function 'outer' has a complexity of 12. Maximum allowed is 10."
      }
    ]
  };
}

// Deletions: inside the function it touches, after the closing brace it does not, and a deleted
// neighbor leaves the function untouched.
function runDeletionSelfTest(root: string): void {
  const file = path.join(root, 'src', 'deleted.ts');
  const verdict = (hunk: string): string => {
    const changed = parseChangedLines(root, `--- src/deleted.ts\n+++ src/deleted.ts\n${hunk}\n`);
    const scoped = scopeComplexity({ results: [complexityAt(file, 1, 8)], changed, readSource: () => SPAN_SOURCE });
    return scoped.touched.length === 1 ? 'touched' : 'untouched';
  };
  assertScope(verdict('@@ -3 +2,0 @@') === 'touched', 'internal deletion touches the function');
  assertScope(verdict('@@ -7 +6,0 @@') === 'untouched', 'deletion after the closing brace leaves it untouched');
  assertScope(verdict('@@ -8,3 +7,0 @@') === 'untouched', 'deleted neighbor leaves it untouched');
  assertScope(verdict('@@ -1 +0,0 @@') === 'untouched', 'deletion before the function leaves it untouched');
}

function runScopingSelfTest(root: string): void {
  const file = path.join(root, 'src', 'scoped.ts');
  const results: LintResult[] = [
    {
      filePath: file,
      errorCount: 3,
      messages: [
        { ruleId: '@typescript-eslint/no-explicit-any', severity: 2, line: 8, column: 1, message: 'Unexpected any.' },
        {
          ruleId: 'complexity',
          severity: 2,
          line: 2,
          column: 17,
          message: 'Arrow function has a complexity of 12. Maximum allowed is 10.'
        },
        {
          ruleId: 'max-depth',
          severity: 2,
          line: 8,
          column: 1,
          message: 'Blocks are nested too deeply (5). Maximum allowed is 4.'
        }
      ]
    }
  ];
  const scoped = scopeComplexity({
    results,
    changed: new Map([[file, { lines: [{ start: 3, end: 3 }], gaps: [] }]]),
    readSource: () => SPAN_SOURCE
  });
  assertScope(
    scoped.carried[0].errorCount === 1 && scoped.carried[0].messages.length === 1,
    'carried keeps non-complexity'
  );
  assertScope(
    scoped.touched.length === 1 && scoped.touched[0].measured === 12 && scoped.touched[0].threshold === 10,
    `touched finding: ${JSON.stringify(scoped.touched)}`
  );
  assertScope(scoped.untouched.length === 1 && scoped.untouched[0].rule === 'max-depth', 'untouched finding');
  const defaultArrow = scopeComplexity({
    results: [complexityAt(file, 1, 8)],
    changed: new Map([[file, { lines: [{ start: 5, end: 5 }], gaps: [] }]]),
    readSource: () => SPAN_SOURCE
  });
  assertScope(defaultArrow.touched.length === 1, 'outer body edit touches the outer finding past its default arrow');
}

// The fixture tree: `tangled` measures cyclomatic 5, `guarded` carries a default-argument arrow
// (the default counts one) and measures 5, `plain` is clean.
export const TANGLED = [
  'export function tangled(value: number): number {',
  '  let total = 0;',
  '  if (value > 1) total += 1;',
  '  if (value > 2) total += 2;',
  '  if (value > 3) total += 3;',
  '  if (value > 4) total += 4;',
  '  return total;',
  '}',
  '',
  'export function guarded(value: number, fallback: () => number = () => 0): number {',
  '  if (value > 1) return 1;',
  '  if (value > 2) return 2;',
  '  if (value > 3) return 3;',
  '  return fallback();',
  '}',
  '',
  'export function plain(value: number): number {',
  '  return value + 1;',
  '}',
  ''
].join('\n');

export function fixtureGit(root: string, args: string[]): void {
  gitStdout(root, args, spawnSyncCommand);
}

export function writeThresholds(root: string, cyclomatic: number): void {
  fs.writeFileSync(
    path.join(root, 'run', 'gate-thresholds.json'),
    JSON.stringify({ cyclomatic, cognitive: 50, max_depth: 50, function_lines: 500, params: 50 })
  );
}

function createLintFixture(): { root: string; request: CommandRequest } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-complexity-scope-'));
  const scriptsDir = path.resolve(import.meta.dir, '..');
  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.mkdirSync(path.join(root, 'run'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'complex.ts'), TANGLED);
  fs.writeFileSync(path.join(root, '.gitignore'), 'run/\n');
  fs.writeFileSync(
    path.join(root, 'run', 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { strict: true, target: 'es2022', module: 'esnext', moduleResolution: 'bundler', noEmit: true },
      include: [path.join(root, 'src', '**', '*.ts')]
    })
  );
  writeThresholds(root, 3);
  fixtureGit(root, ['init', '-b', 'main']);
  fixtureGit(root, ['config', 'user.name', 'Fixture']);
  fixtureGit(root, ['config', 'user.email', 'fixture@example.com']);
  fixtureGit(root, ['add', '.']);
  fixtureGit(root, ['commit', '-q', '-m', 'fixture']);
  const request: CommandRequest = {
    step: 'lint',
    operation: path.join(scriptsDir, 'node_modules', '.bin', 'eslint'),
    args: [
      '--config',
      path.join(scriptsDir, 'quality', 'eslint.config.mjs'),
      '--format',
      'json',
      path.join(root, 'src')
    ],
    cwd: root,
    env: { ...process.env, ISSUES_QUALITY_TSCONFIG: path.join(root, 'run', 'tsconfig.json') }
  };
  return { root, request };
}

function fixtureRunCommand(request: CommandRequest): Promise<CommandResult> {
  const outcome = spawnSyncCommand({
    label: 'fixture eslint',
    operation: request.operation,
    args: request.args,
    cwd: request.cwd,
    env: request.env,
    timeoutMs: 300_000,
    capture: true
  });
  const result: CommandResult = { status: outcome.status, signal: outcome.signal, stdout: outcome.stdout, stderr: '' };
  if (outcome.status !== 0)
    return Promise.reject(new QualityCommandError(result, 'Quality command failed: fixture eslint'));
  return Promise.resolve(result);
}

async function lintVerdict(
  runLint: LintRunner,
  fixture: { root: string; request: CommandRequest }
): Promise<{ red: string | undefined; reports: string[] }> {
  const reports: string[] = [];
  const context: LintRunnerContext = {
    repoRoot: fixture.root,
    runCommand: fixtureRunCommand,
    report: (_step, line) => {
      reports.push(line);
    }
  };
  try {
    await runLint(context, fixture.request);
    return { red: undefined, reports };
  } catch (error) {
    if (!(error instanceof QualityCommandError)) throw error;
    return { red: error.message, reports };
  }
}

function hasReport(reports: readonly string[], pattern: RegExp): boolean {
  return reports.some((line) => pattern.test(line));
}

// Both ways against real lint output: violations outside the diff print and never red, the
// violation the diff touched reds (the default-arrow function included), and a raised threshold
// in the fixture config flips that red to green with no code edit.
async function runLintFixtureSelfTest(runLint: LintRunner): Promise<void> {
  const fixture = createLintFixture();
  try {
    const source = path.join(fixture.root, 'src', 'complex.ts');
    fs.writeFileSync(source, TANGLED.replace('return value + 1;', 'return value + 2;'));
    const untouched = await lintVerdict(runLint, fixture);
    assertScope(untouched.red === undefined, `untouched violations are green: ${untouched.red}`);
    assertScope(
      hasReport(untouched.reports, /complexity-red count=0/) &&
        hasReport(untouched.reports, /complexity-info count=2 report=.*complexity-info\.txt$/),
      `untouched violations print as information: ${untouched.reports.join('|')}`
    );
    fs.writeFileSync(source, TANGLED.replace('total += 1;', 'total += 10;'));
    const touched = await lintVerdict(runLint, fixture);
    assertScope(
      touched.red !== undefined &&
        touched.red.includes('complexityRed') &&
        touched.red.includes('src/complex.ts:1 rule=complexity measured=5 threshold=3') &&
        !touched.red.includes('src/complex.ts:10'),
      `touched violation reds with its signature alone: ${touched.red}`
    );
    assertScope(hasReport(touched.reports, /complexity-red src\/complex\.ts:1 /), 'touched finding line printed');
    fs.writeFileSync(source, TANGLED.replace('return fallback();', 'return fallback() + 1;'));
    const guarded = await lintVerdict(runLint, fixture);
    assertScope(
      guarded.red !== undefined && guarded.red.includes('src/complex.ts:10 rule=complexity measured=5 threshold=3'),
      `default-arrow function body edit reds the outer finding: ${guarded.red}`
    );
    writeThresholds(fixture.root, 30);
    const raised = await lintVerdict(runLint, fixture);
    assertScope(
      raised.red === undefined && hasReport(raised.reports, /complexity-red count=0/),
      `raised threshold flips the verdict: ${raised.red}`
    );
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

export async function runComplexityScopeSelfTest(runLint: LintRunner): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-complexity-parse-'));
  try {
    runParseSelfTest(root);
    runSpanSelfTest();
    runMessageSelfTest();
    runDeletionSelfTest(root);
    runScopingSelfTest(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  await runLintFixtureSelfTest(runLint);
  console.log('quality complexity scope: self-test ok');
}
