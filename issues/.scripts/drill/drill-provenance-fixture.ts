import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { activeIssuesRoot, readConfig } from '../lifecycle';
import { recordMergeReplayProvenance } from '../merge-replay-provenance';

function git(root: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
}

function write(root: string, repoPath: string, content: string): void {
  const filePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function fixtureConfig(): string {
  return [
    'issues_root: issues',
    'scripts_dir: issues/.scripts',
    'worktree_root: issues/worktrees',
    'branch_prefix: worktree-',
    'grounding: none',
    'orchestrator:',
    '  enabled: false',
    '  issue_master_context_threshold: 150000',
    '  checkpoint_context_threshold:',
    '    claude: 120000',
    '  drill:',
    '    enabled: true',
    '    window: 20',
    '    floor: 0.8',
    ''
  ].join('\n');
}

export function createProvenanceFixture(request: { qualityScript?: string } = {}): {
  root: string;
  base: string;
  head: string;
} {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'opaque-fixture-'));
  write(root, 'issues/config.yaml', fixtureConfig());
  if (request.qualityScript !== undefined)
    write(
      root,
      'issues/.scripts/package.json',
      JSON.stringify({ private: true, scripts: { quality: request.qualityScript } }, null, 2) + '\n'
    );
  fs.mkdirSync(path.join(root, 'issues', 'open'), { recursive: true });
  git(root, ['init']);
  git(root, ['config', 'user.name', 'Fixture']);
  git(root, ['config', 'user.email', 'fixture@example.com']);
  git(root, ['add', '.']);
  git(root, ['commit', '-m', 'fixture']);
  const baseBranch = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const base = git(root, ['rev-parse', 'HEAD']);
  git(root, ['checkout', '-b', 'source']);
  write(
    root,
    'src/feature.ts',
    [
      'export function boundary(count: number, limit: number): number {',
      '  if (count < limit) return count;',
      '  return limit;',
      '}',
      ''
    ].join('\n')
  );
  git(root, ['add', 'src/feature.ts']);
  git(root, ['commit', '-m', 'merged feature']);
  const head = git(root, ['rev-parse', 'HEAD']);
  const patch = runExecFileSync('git', ['-C', root, 'diff', '--binary', '--full-index', base, head], {
    encoding: 'utf8'
  });
  git(root, ['checkout', baseBranch]);
  recordMergeReplayProvenance({
    execRoot: root,
    target: { target: 'issue', slug: 'merged-feature' },
    rootPath: 'issues/open/merged-feature',
    branch: 'source',
    sourceCommit: head,
    baseCommit: base,
    headCommit: head,
    patch,
    recordedAt: '2026-08-14T00:00:00.000Z'
  });
  return { root, base, head };
}

export function activeIssueDirectory(root: string, slug: string): string {
  return path.join(root, activeIssuesRoot(readConfig(root)), slug);
}
