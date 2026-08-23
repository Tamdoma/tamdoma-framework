// Usage: bun issues/.scripts/auto-commit-if-dirty.ts <name> --message <finalize-message>
// Check whether the worktree has uncommitted changes. If dirty, stage safe paths and commit.
// Output: reports what happened (clean / auto-committed N files)
// Exit codes: 0=success, 1=error
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runExecFileSync } from './child-process';
import { normalizeRepoPath, readConfig } from './lifecycle.ts';

class AutoCommitError extends Error {}

function parsePorcelainPaths(raw: string): string[] {
  const parts = raw.split('\0').filter((part) => part.length > 0);
  const paths: string[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const entry = parts[index];
    const status = entry.slice(0, 2);
    paths.push(normalizeRepoPath(entry.slice(3)));
    if (status.includes('R') || status.includes('C')) {
      index += 1;
      paths.push(normalizeRepoPath(parts[index]));
    }
  }
  return Array.from(new Set(paths));
}

function isIssueLifecyclePath(repoPath: string): boolean {
  return (
    repoPath === 'issues/open' ||
    repoPath.startsWith('issues/open/') ||
    repoPath === 'issues/continuity' ||
    repoPath.startsWith('issues/continuity/')
  );
}

function execGitText(root: string, args: string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
}

function literalPathspec(repoPath: string): string {
  return `:(literal)${repoPath}`;
}

function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const absolutePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content, 'utf8');
}

function createFixtureRepo(): { root: string; worktreePath: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issues-auto-commit-'));
  writeFixtureFile(
    root,
    'issues/config.yaml',
    [
      'issues_root: issues',
      'scripts_dir: issues/.scripts',
      'worktree_root: issues/worktrees',
      'branch_prefix: worktree-',
      'grounding: none',
      ''
    ].join('\n')
  );
  writeFixtureFile(
    root,
    'issues/open/sample/state.yaml',
    "slug: sample\nphase: I-ready\ncreated: '2026-05-31T08:17:17+02:00'\n"
  );
  writeFixtureFile(root, 'src/feature1.txt', 'base feature\n');
  writeFixtureFile(root, 'issues/continuity/debt.yaml', 'base debt\n');
  writeFixtureFile(root, 'issues/continuity/delegations.yaml', 'base delegations\n');
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  execGitText(root, ['config', 'user.name', 'Fixture']);
  execGitText(root, ['config', 'user.email', 'fixture@example.com']);
  execGitText(root, ['add', '.']);
  execGitText(root, ['commit', '-m', 'fixture']);
  execGitText(root, ['worktree', 'add', '-b', 'worktree-sample', 'issues/worktrees/sample', 'HEAD']);
  return { root, worktreePath: path.join(root, 'issues', 'worktrees', 'sample') };
}

function runAutoCommit(execRoot: string, name: string, commitMessage: string): string {
  const config = readConfig(execRoot);
  const worktreePath = path.join(execRoot, config.worktree_root, name);
  if (!fs.existsSync(worktreePath)) {
    throw new AutoCommitError(`Worktree not found at ${worktreePath}`);
  }

  execGitText(worktreePath, ['rev-parse', '--git-dir']);
  const status = runExecFileSync('git', ['-C', worktreePath, 'status', '--porcelain=v1', '-z'], { encoding: 'utf8' });
  const dirtyPaths = parsePorcelainPaths(status);
  if (dirtyPaths.length === 0) {
    return 'Worktree is clean - no uncommitted changes.';
  }

  const eligiblePaths = dirtyPaths.filter((repoPath) => !isIssueLifecyclePath(repoPath));
  const skippedLifecycleStatePaths = dirtyPaths.filter(isIssueLifecyclePath);
  const skippedReport =
    skippedLifecycleStatePaths.length === 0
      ? ''
      : ` Skipped ${skippedLifecycleStatePaths.length} lifecycle-state path(s): ${JSON.stringify(
          skippedLifecycleStatePaths
        )}.`;

  if (eligiblePaths.length === 0) {
    return `No eligible deliverable paths to auto-commit in ${worktreePath.replace(/\\/g, '/')}.${skippedReport}`;
  }

  const literalPaths = eligiblePaths.map(literalPathspec);
  runExecFileSync('git', ['-C', worktreePath, 'add', '--', ...literalPaths], { stdio: 'inherit' });
  runExecFileSync('git', ['-C', worktreePath, 'commit', '-m', commitMessage, '--', ...literalPaths], {
    stdio: 'inherit'
  });
  return `Auto-committed ${eligiblePaths.length} file(s) in ${worktreePath.replace(/\\/g, '/')}.${skippedReport}`;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function assertPathClassification(): void {
  assert(isIssueLifecyclePath('issues/continuity'), 'expected continuity root to be a lifecycle-state path');
  assert(isIssueLifecyclePath('issues/continuity/debt.yaml'), 'expected continuity child to be a lifecycle-state path');
  assert(!isIssueLifecyclePath('issues/continuity-old'), 'expected continuity near-miss to be a deliverable path');
}

function assertCleanWorktree(): void {
  const fixture = createFixtureRepo();
  assert(runAutoCommit(fixture.root, 'sample', 'clean').includes('clean'), 'expected clean worktree report');
}

function assertImplementationCommit(): void {
  const fixture = createFixtureRepo();
  writeFixtureFile(fixture.worktreePath, 'src/feature.txt', 'feature\n');
  assert(
    runAutoCommit(fixture.root, 'sample', 'commit feature').includes('Auto-committed 1 file'),
    'expected implementation change to commit'
  );
  assert(
    execGitText(fixture.worktreePath, ['status', '--short']).length === 0,
    'expected implementation worktree to be clean after commit'
  );
}

interface SkippedPathCase {
  repoPath: string;
  reportPath: string;
  content: string;
  statusText: string;
  staged: boolean;
}

function assertDeliverableWithSkippedPath(testCase: SkippedPathCase): void {
  const fixture = createFixtureRepo();
  writeFixtureFile(fixture.worktreePath, 'src/feature.txt', 'feature\n');
  writeFixtureFile(fixture.worktreePath, testCase.repoPath, testCase.content);
  if (testCase.staged) execGitText(fixture.worktreePath, ['add', '--', testCase.repoPath]);
  const report = runAutoCommit(fixture.root, 'sample', 'commit feature');
  assert(report.includes('Auto-committed 1 file'), 'expected eligible implementation change to commit');
  assert(
    report.includes(`Skipped 1 lifecycle-state path(s): ${JSON.stringify([testCase.reportPath])}.`),
    'expected the skipped lifecycle-state path to be reported'
  );
  assert(
    execGitText(fixture.worktreePath, ['show', '--name-only', '--format=', 'HEAD']) === 'src/feature.txt',
    'expected the skipped path to stay outside the deliverable commit'
  );
  assert(
    execGitText(fixture.worktreePath, ['status', '--short']).includes(testCase.statusText),
    'expected the skipped path to retain its prepared worktree state'
  );
}

function assertOnlyIssueDirt(): void {
  const fixture = createFixtureRepo();
  const before = execGitText(fixture.worktreePath, ['rev-parse', 'HEAD']);
  writeFixtureFile(fixture.worktreePath, 'issues/open/sample/implementation/plan.md', 'worktree plan\n');
  const report = runAutoCommit(fixture.root, 'sample', 'commit issue plan');
  assert(report.includes('No eligible deliverable paths'), 'expected issue-only dirt to skip commit');
  assert(
    report.includes('Skipped 1 lifecycle-state path(s): ["issues/open/sample/implementation/"].'),
    'expected issue-only dirt to be reported as skipped'
  );
  assert(
    before === execGitText(fixture.worktreePath, ['rev-parse', 'HEAD']),
    'expected issue-only dirt to leave branch tip unchanged'
  );
}

function assertLiteralAutoCommitPath(): void {
  const fixture = createFixtureRepo();
  writeFixtureFile(fixture.worktreePath, 'src/feature[1].txt', 'literal feature\n');
  runAutoCommit(fixture.root, 'sample', 'commit literal feature');
  assert(
    execGitText(fixture.worktreePath, ['show', '--name-only', '--format=', 'HEAD']) === 'src/feature[1].txt',
    'expected a glob-pattern deliverable to be committed literally'
  );
  assert(
    execGitText(fixture.worktreePath, ['status', '--short', '--', 'src/feature1.txt']) === '',
    'expected a clean path matching the glob to stay outside the commit'
  );
}

function runSelfTest(): void {
  assertPathClassification();
  assertCleanWorktree();
  assertImplementationCommit();
  assertDeliverableWithSkippedPath({
    repoPath: 'issues/open/sample/implementation/plan.md',
    reportPath: 'issues/open/sample/implementation/',
    content: 'worktree plan\n',
    statusText: 'issues/open/sample/implementation',
    staged: false
  });
  assertDeliverableWithSkippedPath({
    repoPath: 'issues/open/other/implementation/plan.md',
    reportPath: 'issues/open/other/',
    content: 'other issue plan\n',
    statusText: 'issues/open/other/',
    staged: false
  });
  assertOnlyIssueDirt();
  assertDeliverableWithSkippedPath({
    repoPath: 'issues/continuity/debt.yaml',
    reportPath: 'issues/continuity/debt.yaml',
    content: 'continuity debt\n',
    statusText: 'M issues/continuity/debt.yaml',
    staged: false
  });
  assertDeliverableWithSkippedPath({
    repoPath: 'issues/continuity/delegations.yaml',
    reportPath: 'issues/continuity/delegations.yaml',
    content: 'continuity delegation\n',
    statusText: 'M  issues/continuity/delegations.yaml',
    staged: true
  });
  assertLiteralAutoCommitPath();

  // Boundary-spanning renames are an unsupported finalize input; ordinary issue-folder dirt is skipped without rename reconciliation.

  console.log('auto-commit-if-dirty: self-test ok');
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const name = process.argv[2];
const messageFlag = process.argv[3];
const commitMessage = process.argv[4];
if (!name || messageFlag !== '--message' || !commitMessage || process.argv.length !== 5) {
  console.error('Usage: auto-commit-if-dirty.ts <worktree-name> --message <finalize-message>');
  process.exit(1);
}

const execRoot = runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
try {
  console.log(runAutoCommit(execRoot, name, commitMessage));
} catch (error) {
  if (!(error instanceof AutoCommitError)) throw error;
  console.error(error.message);
  process.exit(1);
}
