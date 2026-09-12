import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix, resolve, win32 } from 'node:path';
import { resolveRepoPathField, resolveRepoPathWithOps, type PathOperations } from '..';

interface Fixture {
  name: string;
  input: string;
  expected(implementation: PathOperations, repoRoot: string, specRoot: string): string;
}

const fixtures: Fixture[] = [
  { name: 'spec marker', input: '/.spec/workspaces/site/state.md', expected: (impl, _repo, spec) => impl.join(spec, 'workspaces/site/state.md') },
  { name: 'claude marker', input: '/.claude/workflow/orchestrator.md', expected: (impl, repo) => impl.join(repo, '.claude/workflow/orchestrator.md') },
  { name: 'temp marker', input: '/.temp/report.json', expected: (impl, repo) => impl.join(repo, '.temp/report.json') },
  { name: 'bare relative', input: 'website/dist/index.html', expected: (impl, repo) => impl.join(repo, 'website/dist/index.html') },
  { name: 'unknown root', input: '/var/report.json', expected: (impl) => impl.resolve('/var/report.json') },
  { name: 'drive path', input: 'C:\\project\\report.json', expected: (impl) => impl.resolve('C:\\project\\report.json') },
  { name: 'UNC path', input: '\\\\server\\share\\report.json', expected: (impl) => impl.resolve('\\\\server\\share\\report.json') },
];

const platforms: Array<{ name: string; implementation: PathOperations; repoRoot: string; specRoot: string }> = [
  { name: 'posix', implementation: posix, repoRoot: '/repo', specRoot: '/sandbox/.spec' },
  { name: 'win32', implementation: win32, repoRoot: 'C:\\repo', specRoot: 'D:\\sandbox\\.spec' },
];

for (const platform of platforms) {
  for (const fixture of fixtures) {
    const actual = resolveRepoPathWithOps(
      {
        operations: platform.implementation,
        repositoryRoot: platform.repoRoot,
        specRoot: platform.specRoot,
      },
      fixture.input,
    );
    const expected = fixture.expected(platform.implementation, platform.repoRoot, platform.specRoot);
    if (actual !== expected) {
      throw new Error(`${platform.name} ${fixture.name}: expected ${expected}, received ${actual}`);
    }
  }

  const defaultSpecRoot = platform.implementation.join(platform.repoRoot, '.spec');
  const defaultSpecResult = resolveRepoPathWithOps(
    {
      operations: platform.implementation,
      repositoryRoot: platform.repoRoot,
      specRoot: defaultSpecRoot,
    },
    '/.spec/workspaces/site/state.md',
  );
  const expectedDefaultSpec = platform.implementation.join(defaultSpecRoot, 'workspaces/site/state.md');
  if (defaultSpecResult !== expectedDefaultSpec) {
    throw new Error(`${platform.name} default spec root: expected ${expectedDefaultSpec}, received ${defaultSpecResult}`);
  }

  for (const canonical of ['/.spec/workspaces/site/state.md', '/.claude/workflow/orchestrator.md', '/.temp/report.json']) {
    const canonicalResult = resolveRepoPathWithOps(
      {
        operations: platform.implementation,
        repositoryRoot: platform.repoRoot,
        specRoot: platform.specRoot,
      },
      canonical,
    );
    if (platform.implementation.resolve(canonical) === canonicalResult) {
      throw new Error(`${platform.name} negative control did not distinguish bare resolve for ${canonical}`);
    }
  }
}

const sandbox = mkdtempSync(join(tmpdir(), 'repo-paths-rooted-'));
const previousProjectDir = process.env.CLAUDE_PROJECT_DIR;
try {
  mkdirSync(join(sandbox, 'website'));
  process.env.CLAUDE_PROJECT_DIR = sandbox;

  const rooted = resolveRepoPathField('/website/dist/');
  const expectedRooted = join(sandbox, 'website', 'dist');
  if (rooted !== expectedRooted) {
    throw new Error(`rooted artifact dir: expected ${expectedRooted}, received ${rooted}`);
  }

  const unrooted = resolveRepoPathField('/other/dist/');
  const expectedUnrooted = resolve('/other/dist/');
  if (unrooted !== expectedUnrooted) {
    throw new Error(`unrooted negative control: expected ${expectedUnrooted}, received ${unrooted}`);
  }
} finally {
  if (previousProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = previousProjectDir;
  }
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('repo-path fixtures passed');
