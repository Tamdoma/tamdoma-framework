import * as fs from 'node:fs';
import * as path from 'node:path';
import * as ts from 'typescript';
import { COMPLEXITY_RULES } from './gate-thresholds.ts';
import { spawnSyncCommand, type SyncCommandSpawner } from './quality-command.ts';

// Complexity is a diff-scoped regression ceiling: a complexity-family finding reds the gate only when
// the function it sits in overlaps a line the item changed. Every other complexity finding is
// information. The never-block rule is structural — the untouched list feeds a report line and
// nothing else — so no setting can turn a pre-existing violation into a red. Both lint routes (the
// gate's lint step and the diff gate's source route) judge through this module.

export interface LineRange {
  readonly start: number;
  readonly end: number;
}

// What the item changed in one file: post-image line ranges, plus deletion gaps — a deletion-only
// hunk leaves no post-image line, so it is recorded as the post-image line it sits after. A gap
// touches a function only when it lies strictly inside the function's lines.
export interface FileChanges {
  readonly lines: readonly LineRange[];
  readonly gaps: readonly number[];
}

// Absolute file path to its changes.
export type ChangedLines = ReadonlyMap<string, FileChanges>;

export interface LintMessage {
  readonly ruleId: string | null;
  readonly severity: number;
  readonly line: number;
  readonly column: number;
  readonly message: string;
}

export interface LintResult {
  readonly filePath: string;
  readonly messages: readonly LintMessage[];
  readonly errorCount: number;
}

export interface ComplexityFinding {
  readonly file: string;
  readonly line: number;
  readonly rule: string;
  readonly measured: number;
  readonly threshold: number;
  readonly span: LineRange;
}

export interface ScopedLint {
  // The eslint results with the complexity family removed: the carried lint rules judge these.
  readonly carried: readonly LintResult[];
  readonly touched: readonly ComplexityFinding[];
  readonly untouched: readonly ComplexityFinding[];
}

const GIT_TIMEOUT_MS = 120_000;

export function gitStdout(repoRoot: string, args: string[], spawner: SyncCommandSpawner): string {
  const outcome = spawner({
    label: `complexity-scope git ${args[0]}`,
    operation: 'git',
    args: ['-C', repoRoot, ...args],
    cwd: repoRoot,
    timeoutMs: GIT_TIMEOUT_MS,
    capture: true
  });
  if (outcome.status !== 0) {
    throw new Error(`complexity scope git failed: ${JSON.stringify({ repoRoot, args, status: outcome.status })}`);
  }
  return outcome.stdout;
}

const HUNK_PATTERN = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/;
const WHOLE_FILE: FileChanges = { lines: [{ start: 1, end: Number.MAX_SAFE_INTEGER }], gaps: [] };

// Post-image ranges from a zero-context, prefix-free unified diff (git's a/ b/ prefixes are
// user-configurable, so the diff is asked for without them).
export function parseChangedLines(repoRoot: string, unifiedDiff: string): Map<string, FileChanges> {
  const changed = new Map<string, { lines: LineRange[]; gaps: number[] }>();
  let current: { lines: LineRange[]; gaps: number[] } | undefined;
  for (const line of unifiedDiff.split(/\r?\n/)) {
    if (line.startsWith('+++ ')) {
      const target = line.slice('+++ '.length);
      current = undefined;
      if (target === '/dev/null') continue;
      const file = path.resolve(repoRoot, target);
      current = changed.get(file) ?? { lines: [], gaps: [] };
      changed.set(file, current);
      continue;
    }
    const hunk = HUNK_PATTERN.exec(line);
    if (hunk === null || current === undefined) continue;
    const start = Number(hunk[1]);
    const count = hunk[2] === undefined ? 1 : Number(hunk[2]);
    if (count === 0) current.gaps.push(start);
    else current.lines.push({ start, end: start + count - 1 });
  }
  return changed;
}

// The item's diff: working tree against the merge base with main, plus untracked files as whole
// files. On the main checkout the merge base is HEAD, so this reads the uncommitted work.
export function measureChangedLines(repoRoot: string, spawner: SyncCommandSpawner = spawnSyncCommand): ChangedLines {
  const base = gitStdout(repoRoot, ['merge-base', 'main', 'HEAD'], spawner).trim();
  return assembleChangedLines(repoRoot, {
    unifiedDiff: gitStdout(repoRoot, ['diff', ...CHANGED_LINES_DIFF_ARGS, base], spawner),
    untracked: gitStdout(repoRoot, ['ls-files', ...UNTRACKED_ARGS], spawner)
  });
}

export const CHANGED_LINES_DIFF_ARGS = ['--no-color', '--no-prefix', '-U0'] as const;
export const UNTRACKED_ARGS = ['--others', '--exclude-standard'] as const;

// The same assembly from git output already in hand, for a step that reads git through the gate's
// asynchronous command adapter rather than the synchronous spawner.
export function assembleChangedLines(
  repoRoot: string,
  output: { unifiedDiff: string; untracked: string }
): ChangedLines {
  const changed: Map<string, FileChanges> = parseChangedLines(repoRoot, output.unifiedDiff);
  const untracked = output.untracked.split(/\r?\n/).filter((entry) => entry.length > 0);
  for (const file of untracked) changed.set(path.resolve(repoRoot, file), WHOLE_FILE);
  return changed;
}

export function lineChanged(changes: FileChanges, line: number): boolean {
  return changes.lines.some((range) => range.start <= line && line <= range.end);
}

function nodeLines(source: ts.SourceFile, node: ts.Node): LineRange {
  return {
    start: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
    end: source.getLineAndCharacterOfPosition(node.getEnd()).line + 1
  };
}

// The innermost function-like node containing the finding's position. eslint places a finding on
// the function keyword or name (complexity, lines, params, cognitive complexity) or on the nested
// block (max-depth); the position, not just the line, decides ownership, so a default-argument
// arrow on the declaration line never steals its outer function's finding.
export function functionSpan(sourceText: string, fileName: string, line: number, column: number): LineRange {
  const source = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);
  const position = source.getPositionOfLineAndCharacter(line - 1, Math.max(0, column - 1));
  let innermost: LineRange = { start: line, end: line };
  const visit = (node: ts.Node): void => {
    if (node.getStart(source) > position || node.getEnd() <= position) return;
    if (ts.isFunctionLike(node)) innermost = nodeLines(source, node);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return innermost;
}

function touches(span: LineRange, changes: FileChanges): boolean {
  return (
    changes.lines.some((range) => range.start <= span.end && range.end >= span.start) ||
    changes.gaps.some((gap) => gap >= span.start && gap < span.end)
  );
}

// Each rule's message is matched by its own shape, so digits in a function name never read as a
// measurement; an unmatched message is a rule whose format moved, raised rather than misread.
const MESSAGE_SHAPES: Readonly<Record<string, RegExp>> = {
  complexity: /has a complexity of (\d+)\. Maximum allowed is (\d+)\.$/,
  'sonarjs/cognitive-complexity':
    /^Refactor this function to reduce its Cognitive Complexity from (\d+) to the (\d+) allowed\.$/,
  'max-depth': /^Blocks are nested too deeply \((\d+)\)\. Maximum allowed is (\d+)\.$/,
  'max-lines-per-function': /has too many lines \((\d+)\)\. Maximum allowed is (\d+)\.$/,
  'max-params': /has too many parameters \((\d+)\)\. Maximum allowed is (\d+)\.$/
};

export function measuredAgainstThreshold(rule: string, message: string): { measured: number; threshold: number } {
  const match = MESSAGE_SHAPES[rule].exec(message);
  if (match === null) {
    throw new Error(`complexity scope: unrecognized ${rule} message ${JSON.stringify(message)}`);
  }
  return { measured: Number(match[1]), threshold: Number(match[2]) };
}

export function parseLintResults(stdout: string): LintResult[] | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return undefined;
  }
  if (!Array.isArray(parsed)) return undefined;
  const results: LintResult[] = [];
  for (const entry of parsed) {
    const record = entry as { filePath?: unknown; errorCount?: unknown; messages?: unknown };
    if (typeof record.filePath !== 'string' || typeof record.errorCount !== 'number') return undefined;
    results.push({
      filePath: record.filePath,
      messages: Array.isArray(record.messages) ? (record.messages as LintMessage[]) : [],
      errorCount: record.errorCount
    });
  }
  return results;
}

function isComplexity(message: LintMessage): boolean {
  return message.ruleId !== null && message.ruleId in COMPLEXITY_RULES;
}

export function scopeComplexity(request: {
  results: readonly LintResult[];
  changed: ChangedLines;
  readSource: (file: string) => string;
}): ScopedLint {
  const carried: LintResult[] = [];
  const touched: ComplexityFinding[] = [];
  const untouched: ComplexityFinding[] = [];
  for (const result of request.results) {
    const complexity = result.messages.filter(isComplexity);
    carried.push({
      filePath: result.filePath,
      messages: result.messages.filter((message) => !isComplexity(message)),
      errorCount: result.errorCount - complexity.filter((message) => message.severity === 2).length
    });
    if (complexity.length === 0) continue;
    const file = path.resolve(result.filePath);
    const sourceText = request.readSource(file);
    const changes = request.changed.get(file) ?? { lines: [], gaps: [] };
    for (const message of complexity) {
      const rule = message.ruleId ?? '';
      const finding: ComplexityFinding = {
        file,
        line: message.line,
        rule,
        ...measuredAgainstThreshold(rule, message.message),
        span: functionSpan(sourceText, file, message.line, message.column)
      };
      (touches(finding.span, changes) ? touched : untouched).push(finding);
    }
  }
  return { carried, touched, untouched };
}

// Parse eslint's JSON output and scope its complexity family against the item's diff. The diff is
// read only when a complexity finding exists, so a clean run spawns no git. Undefined means the
// output was not eslint's JSON: the caller raises the command failure it already holds.
export function scopeLintOutput(request: {
  repoRoot: string;
  stdout: string;
  spawner?: SyncCommandSpawner;
}): ScopedLint | undefined {
  const results = parseLintResults(request.stdout);
  if (results === undefined) return undefined;
  if (!results.some((result) => result.messages.some(isComplexity))) {
    return { carried: results, touched: [], untouched: [] };
  }
  return scopeComplexity({
    results,
    changed: measureChangedLines(request.repoRoot, request.spawner),
    readSource: (file) => fs.readFileSync(file, 'utf8')
  });
}

export function findingLine(repoRoot: string, finding: ComplexityFinding): string {
  const file = path.relative(repoRoot, finding.file).replace(/\\/g, '/');
  return `${file}:${finding.line} rule=${finding.rule} measured=${finding.measured} threshold=${finding.threshold}`;
}

// The output form both routes print: one line per touched finding, a zero count when there is none,
// and the untouched list as a count plus the path of the full report, never the list.
export function complexityOutputLines(repoRoot: string, scoped: ScopedLint, reportDir: string): string[] {
  const lines = scoped.touched.map((finding) => `complexity-red ${findingLine(repoRoot, finding)}`);
  if (lines.length === 0) lines.push('complexity-red count=0');
  if (scoped.untouched.length === 0) return lines;
  const report = path.join(reportDir, 'complexity-info.txt');
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(report, `${scoped.untouched.map((finding) => findingLine(repoRoot, finding)).join('\n')}\n`);
  lines.push(`complexity-info count=${scoped.untouched.length} report=${report}`);
  return lines;
}
