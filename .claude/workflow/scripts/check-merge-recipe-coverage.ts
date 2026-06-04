#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

interface OperatorAction {
  action: string;
  coveredBy: string[];
}

export interface FixtureCoverageResult {
  fixture_path: string;
  passed: boolean;
  unmatched_operator_actions: string[];
}

export interface RecipeCoverageReport {
  fixtures: FixtureCoverageResult[];
}

const KNOWN_COVERAGE: Record<string, RegExp[]> = {
  'happy:resolve-worktree': [/resolve-worktree\.ts|resolve worktree/i],
  'happy:auto-commit-if-dirty': [/auto-commit-if-dirty\.ts|auto-commit/i],
  'happy:merge': [/merge-branch\.ts|\bgit merge\b|merge workflow/i],
  'happy:push': [/\bgit push\b|\bpush\b/i],
  'happy:broadcast': [/cast-broadcast-framework-update|\bbroadcast\b/i],
  'happy:cleanup': [/worktree remove|branch -d|\bcleanup\b/i],
  'happy:report': [/6-line|happy-path report|final report/i],
  'conflict:stop': [/\bconflict[\s\S]*\b(stop|halt|abort)\b|\b(stop|halt|abort)\b[\s\S]*\bconflict/i],
  'failure:preserve-issue-and-branch': [/keep the issue in `D-merge` lifecycle state/i, /keep the branch unless it is confirmed merged into `HEAD`/i],
  'audit-reference-index-drift': [/audit-reference-index-drift\.ts/i],
  'classify-merge-for-docs-review': [/classify-merge-for-docs-review\.ts/i],
  'pre-merge-audit': [/pre-merge audit/i, /reference-index drift/i],
  'docs-review-trigger': [/documentation-review trigger/i, /docs review/i],
  'normalize:foreign-tolerated': [/foreign \(other-issue\)/i, /\bignore[sd]?\b/i, /\bproceed/i],
  'normalize:overlap-stop': [/\boverlap/i, /\bstop\b/i, /offending path/i],
  'normalize:disjoint-commit-rebaseline': [/\bdisjoint\b/i, /\bre-?baselin(?:e|ed|ing)\b|\brebase\b/i, /\bproceed/i],
  'merge:file-class': [/OWNED/, /SHARED-REGISTRY/, /SHARED-LOGIC/],
  'merge:ban-x-theirs': [/-X theirs/, /\bbanned\b/i],
  'merge:own-folder-reconcile': [/issues\/open\/<slug>\/\*\*|issues\/open\/<slug>/i, /\breconcile/i, /control-root/i],
  'merge:cross-issue-stop': [/cross-issue|issues\/open\/<other>/i, /\bhard-?stops?|\bstop\b|\bthrow/i],
  'finalize:cleanup-commit': [/chore\(<slug>\): remove merged issue folder/],
  'sweep:merged-residue': [/classify-merged-issue-roots\.ts/, /\bMERGED\b/, /\bPENDING\b/],
  'series:reconcile': [/SERIES\.md/, /\breconcile\b/i]
};

interface Heading {
  level: number;
  text: string;
}

function parseHeading(line: string): Heading | null {
  const match = /^(#{1,6})\s+(.+?)\s*$/.exec(line.trim());
  if (!match) return null;
  return {
    level: match[1].length,
    text: match[2]
  };
}

function edgeCasesSection(skillContent: string): string {
  const lines = skillContent.split(/\r?\n/);
  const start = lines.findIndex((line) => {
    const heading = parseHeading(line);
    return heading !== null && heading.text.toLowerCase() === 'edge cases';
  });
  if (start < 0) return '';

  const startHeading = parseHeading(lines[start]);
  const end = lines.findIndex((line, index) => {
    if (index <= start) return false;
    const heading = parseHeading(line);
    return heading !== null && startHeading !== null && heading.level <= startHeading.level;
  });

  return lines.slice(start + 1, end < 0 ? lines.length : end).join('\n');
}

function namedRecipeCovered(skillContent: string, token: string): boolean {
  const section = edgeCasesSection(skillContent);
  const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const recipePattern = new RegExp(`(^|\\n)\\s*(?:[-*]\\s+)?(?:#{3,6}\\s*)?(?:\\*\\*)?${escapedToken}(?:\\*\\*)?\\s*(?:\\([^)]+\\)|[-:]\\s*\\S)`, 'i');
  return recipePattern.test(section);
}

function splitMarkdownRow(line: string): string[] {
  const trimmed = line.trim();
  const withoutLeading = trimmed.startsWith('|') ? trimmed.slice(1) : trimmed;
  const withoutTrailing = withoutLeading.endsWith('|') ? withoutLeading.slice(0, -1) : withoutLeading;
  return withoutTrailing.split('|').map((cell) => cell.trim());
}

function isSeparatorRow(line: string): boolean {
  return splitMarkdownRow(line).every((cell) => /^:?-{3,}:?$/.test(cell));
}

function parseOperatorActions(fixtureContent: string): OperatorAction[] {
  const lines = fixtureContent.split(/\r?\n/);
  const sectionStart = lines.findIndex((line) => /^##\s+Operator Actions\s*$/.test(line.trim()));
  if (sectionStart < 0) {
    throw new Error('Fixture is missing ## Operator Actions');
  }
  const sectionEnd = lines.findIndex((line, index) => index > sectionStart && /^##\s+/.test(line.trim()));
  const section = lines.slice(sectionStart + 1, sectionEnd < 0 ? lines.length : sectionEnd);
  const tableHeaderIndex = section.findIndex((line) => line.trim().startsWith('|'));
  if (tableHeaderIndex < 0 || tableHeaderIndex + 1 >= section.length || !isSeparatorRow(section[tableHeaderIndex + 1])) {
    throw new Error('Fixture Operator Actions section must contain a markdown table');
  }
  const headers = splitMarkdownRow(section[tableHeaderIndex]).map((cell) => cell.toLowerCase());
  if (headers.length !== 2 || headers[0] !== 'action' || headers[1] !== 'covered_by') {
    throw new Error('Fixture Operator Actions table must use action and covered_by headers');
  }

  return section.slice(tableHeaderIndex + 2)
    .filter((line) => line.trim().startsWith('|'))
    .map((line): OperatorAction => {
      const cells = splitMarkdownRow(line);
      return {
        action: cells[0],
        coveredBy: cells[1].split(',').map((token) => token.trim()).filter((token) => token !== '')
      };
    });
}

function recipeTokenCovered(skillContent: string, token: string): boolean {
  if (/^D[1-8]$/.test(token)) return namedRecipeCovered(skillContent, token);

  const predicates = KNOWN_COVERAGE[token];
  if (!predicates) return false;
  return predicates.every((predicate) => predicate.test(skillContent));
}

export function checkMergeRecipeCoverageContent(
  fixturePath: string,
  fixtureContent: string,
  skillContent: string
): FixtureCoverageResult {
  const unmatched = parseOperatorActions(fixtureContent)
    .filter((action) => !action.coveredBy.some((token) => recipeTokenCovered(skillContent, token)))
    .map((action) => `${action.action} [${action.coveredBy.join(', ')}]`);

  return {
    fixture_path: fixturePath,
    passed: unmatched.length === 0,
    unmatched_operator_actions: unmatched
  };
}

export function checkMergeRecipeCoverage(fixturePaths: string[], skillPath: string): RecipeCoverageReport {
  const skillContent = fs.readFileSync(skillPath, 'utf8');
  return {
    fixtures: fixturePaths.map((fixturePath) => checkMergeRecipeCoverageContent(
      fixturePath,
      fs.readFileSync(fixturePath, 'utf8'),
      skillContent
    ))
  };
}

interface CliOptions {
  fixtures: string[];
  fixtureDirs: string[];
  skillPath: string;
  selfTest: boolean;
}

function resolveCliPath(value: string): string {
  if (value === '~') return os.homedir();
  if (value.startsWith('~/') || value.startsWith('~\\')) return path.join(os.homedir(), value.slice(2));
  return path.resolve(value);
}

function transcriptFixturesInDirectory(directoryPath: string): string[] {
  return fs.readdirSync(directoryPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.transcript.md'))
    .map((entry) => path.join(directoryPath, entry.name))
    .sort((left, right) => left.localeCompare(right));
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    fixtures: [],
    fixtureDirs: [],
    skillPath: '',
    selfTest: false
  };

  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--self-test') {
      options.selfTest = true;
    } else if (arg === '--fixture') {
      options.fixtures.push(resolveCliPath(argv[index + 1]));
      index++;
    } else if (arg === '--fixture-dir') {
      options.fixtureDirs.push(resolveCliPath(argv[index + 1]));
      index++;
    } else if (arg === '--skill') {
      options.skillPath = resolveCliPath(argv[index + 1]);
      index++;
    }
  }

  return options;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function runSelfTest(): void {
  const fixture = [
    '# Fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| filter CRLF stderr | D6 |',
    '| push merged branch | happy:push |',
    '| stop on conflicts | conflict:stop |',
    '| preserve failed merge state | failure:preserve-issue-and-branch |'
  ].join('\n');
  const skill = [
    '# Skill',
    '',
    '## Merge Workflow',
    '',
    'Run git push after merge.',
    'On conflict, stop and report.',
    'Keep the issue in `D-merge` lifecycle state.',
    'Keep the branch unless it is confirmed merged into `HEAD`.',
    '',
    '## Edge cases',
    '',
    '- **D6** (Windows CRLF stderr noise).'
  ].join('\n');
  const result = checkMergeRecipeCoverageContent('self-test.md', fixture, skill);
  assert(result.passed, `expected self-test fixture to pass: ${result.unmatched_operator_actions.join(', ')}`);

  const genericCleanup = checkMergeRecipeCoverageContent('self-test.md', fixture, [
    '# Skill',
    '',
    '## Merge Workflow',
    '',
    'Run git push after merge.',
    'On conflict, stop and report.',
    'Run cleanup after successful merge.',
    '',
    '## Edge cases',
    '',
    '- **D6** (Windows CRLF stderr noise).'
  ].join('\n'));
  assert(!genericCleanup.passed, 'expected generic cleanup wording not to cover failed-merge preservation');

  const incidental = checkMergeRecipeCoverageContent('self-test.md', fixture, '## Edge cases\n\nD6 is not implemented yet.\n');
  assert(!incidental.passed, 'expected incidental D-token mention to fail recipe coverage');

  const normalizeFixture = [
    '# Normalize fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| tolerate path-disjoint foreign work | normalize:foreign-tolerated |',
    '| stop on overlapping foreign work | normalize:overlap-stop |',
    '| re-baseline after path-disjoint committed main movement | normalize:disjoint-commit-rebaseline |'
  ].join('\n');
  const rewrittenNormalizeSkill = [
    '# Skill',
    '',
    '## Merge Workflow',
    '',
    'If `main` changed by merge start, compute changed paths, stop only on overlap with the run write set, and otherwise re-baseline the worktree branch onto current main and proceed.',
    'If `main` carries foreign (other-issue) uncommitted or untracked changes outside issue-owned paths, ignore that path-disjoint foreign work and proceed.',
    'Stop only when a foreign change overlaps a path in the full run write set; name the offending path.'
  ].join('\n');
  const normalizeResult = checkMergeRecipeCoverageContent('normalize-self-test.md', normalizeFixture, rewrittenNormalizeSkill);
  assert(normalizeResult.passed, `expected normalize self-test fixture to pass: ${normalizeResult.unmatched_operator_actions.join(', ')}`);

  const oldNormalizeSkill = [
    '# Skill',
    '',
    '## Merge Workflow',
    '',
    'If `main` itself carries foreign (other-issue) uncommitted changes this run cannot attribute, **stop** with the exact remedy `git -C <main-checkout> stash push -m "<owning-issue>" -- <paths>`; never auto-commit or auto-stash foreign work.'
  ].join('\n');
  const oldNormalizeResult = checkMergeRecipeCoverageContent('normalize-self-test.md', normalizeFixture, oldNormalizeSkill);
  assert(!oldNormalizeResult.passed, 'expected old NORMALIZE wording to fail new normalize tokens');
  assert(oldNormalizeResult.unmatched_operator_actions.length === 3, `expected all normalize tokens unmatched, got ${oldNormalizeResult.unmatched_operator_actions.length}`);

  const mergeFixture = [
    '# Merge fixture',
    '',
    '## Operator Actions',
    '',
    '| action | covered_by |',
    '|---|---|',
    '| reconcile own issue-folder delta to control root | merge:own-folder-reconcile |',
    '| hard-stop on cross-issue issue-folder delta | merge:cross-issue-stop |'
  ].join('\n');
  const rewrittenMergeSkill = [
    '# Skill',
    '',
    '## Merge Workflow',
    '',
    '`merge-branch.ts` reconciles the issue\'s own `issues/open/<slug>/**` branch delta to the pre-merge control-root version.',
    'It hard-stops on any cross-issue `issues/open/<other>/**` delta with the exact paths and a control-root remedy.'
  ].join('\n');
  const mergeResult = checkMergeRecipeCoverageContent('merge-self-test.md', mergeFixture, rewrittenMergeSkill);
  assert(mergeResult.passed, `expected merge self-test fixture to pass: ${mergeResult.unmatched_operator_actions.join(', ')}`);

  const oldMergeResult = checkMergeRecipeCoverageContent('merge-self-test.md', mergeFixture, '## Merge Workflow\n\nRun `merge-branch.ts` and resolve conflicts by file class.\n');
  assert(!oldMergeResult.passed, 'expected old MERGE wording to fail own-folder and cross-issue tokens');
  assert(oldMergeResult.unmatched_operator_actions.length === 2, `expected both merge tokens unmatched, got ${oldMergeResult.unmatched_operator_actions.length}`);

  console.log('check-merge-recipe-coverage: self-test ok');
}

function runCli(): void {
  const options = parseArgs(process.argv.slice(2));
  if (options.selfTest) {
    runSelfTest();
    return;
  }
  const fixtures = [
    ...options.fixtures,
    ...options.fixtureDirs.flatMap((fixtureDir) => transcriptFixturesInDirectory(fixtureDir))
  ];
  if (fixtures.length === 0 || options.skillPath === '') {
    throw new Error('Usage: check-merge-recipe-coverage.ts --fixture <path> [--fixture <path>] [--fixture-dir <path>] --skill <path>');
  }

  const report = checkMergeRecipeCoverage(fixtures, options.skillPath);
  console.log(JSON.stringify(report, null, 2));
  if (report.fixtures.some((fixture) => !fixture.passed)) {
    process.exit(1);
  }
}

if (require.main === module) {
  runCli();
}
