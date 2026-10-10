/**
 * run-test-changed tests: temp git repos + fixture package.json manifests,
 * real git/bun calls (standing design; pattern from verify-aliases.test.ts).
 * Covers AC1-AC5 of the test:changed area selector brief.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, describe, expect, test } from 'bun:test';
import { leafScriptNames, loadOwnership, scriptOwnership, selectScripts } from './run-test-changed';

const selectorPath = path.join(__dirname, 'run-test-changed.ts');

interface FixtureRepo {
  root: string;
  base: string;
  ownershipPath: string;
}

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

function git(root: string, args: string[]): void {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
  }
}

function fixtureScripts(variant: 'passing' | 'failing' | 'alias'): Record<string, string> {
  if (variant === 'alias') {
    return {
      'framework:verify': 'bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core test:all',
      'framework:verify:fast': 'bun run --sequential --no-exit-on-error fast:leaf',
      'fast:leaf': 'echo fast-leaf-ran',
      'framework:verify:core': 'bun run --sequential --no-exit-on-error test:scan-all test:suite-workers test:suite-pages',
      'test:all': 'echo all-leaf-ran',
      'test:scan-all': 'bun .claude/hooks/scripts/scan-all.ts',
      'test:suite-workers': 'bun .claude/skills/dev-cf-workers-deploy/scripts/check.ts',
      'test:suite-pages': 'bun .claude/skills/dev-cf-pages-deploy/scripts/check.ts'
    };
  }
  if (variant === 'failing') {
    return {
      'framework:verify': 'bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core',
      'framework:verify:fast': 'bun run --sequential --no-exit-on-error fast:leaf',
      'fast:leaf': 'echo fast-leaf-ran',
      'framework:verify:core': 'bun run --sequential --no-exit-on-error test:suite-workers test:fail-a test:fail-b',
      'test:suite-workers': 'bun .claude/skills/dev-cf-workers-deploy/scripts/check.ts',
      'test:fail-a': 'echo failing-leaf-a && exit 1',
      'test:fail-b': 'echo failing-leaf-b && exit 1'
    };
  }
  return {
    'framework:verify': 'bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core',
    'framework:verify:fast': 'bun run --sequential --no-exit-on-error fast:leaf',
    'fast:leaf': 'echo fast-leaf-ran',
    'framework:verify:core': 'bun run --sequential --no-exit-on-error test:scan-all test:suite-workers test:suite-pages',
    'test:scan-all': 'bun .claude/hooks/scripts/scan-all.ts',
    'test:suite-workers': 'bun .claude/skills/dev-cf-workers-deploy/scripts/check.ts',
    'test:suite-pages': 'bun .claude/skills/dev-cf-pages-deploy/scripts/check.ts'
  };
}

function touch(root: string, relPath: string): void {
  const filePath = path.join(root, relPath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, 'export {};\n', 'utf8');
}

function mkRepo(prefix: string, ownership: Record<string, unknown>, variant: 'passing' | 'failing' | 'alias' = 'passing'): FixtureRepo {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanupPaths.push(root);
  const scripts = fixtureScripts(variant);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts }), 'utf8');
  for (const relPath of [
    '.claude/hooks/scripts/scan-all.ts',
    '.claude/skills/dev-cf-workers-deploy/scripts/check.ts',
    '.claude/skills/dev-cf-pages-deploy/scripts/check.ts',
    '.claude/skills/_shared/libraries/lib.ts'
  ]) {
    touch(root, relPath);
  }
  const ownershipPath = path.join(root, 'ownership.json');
  fs.writeFileSync(ownershipPath, JSON.stringify(ownership), 'utf8');
  git(root, ['init']);
  git(root, ['-c', 'user.email=fixture@example', '-c', 'user.name=fixture', 'add', '-A']);
  git(root, ['-c', 'user.email=fixture@example', '-c', 'user.name=fixture', 'commit', '-m', 'base']);
  const base = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  return { root, base, ownershipPath };
}

function runSelector(repo: FixtureRepo, baseEnv: string | undefined): SpawnSyncReturns<string> {
  const env = { ...process.env };
  if (baseEnv === undefined) {
    delete env.AKROGON_BASE;
  } else {
    env.AKROGON_BASE = baseEnv;
  }
  return spawnSync(process.execPath, [selectorPath, '--repo', repo.root, '--ownership', repo.ownershipPath], {
    cwd: repo.root,
    encoding: 'utf8',
    env
  });
}

const alwaysOwnership = { 'test:scan-all': 'always' };

describe('run-test-changed', () => {

test('base env missing or empty exits non-zero naming AKROGON_BASE', () => {
  const repo = mkRepo('test-changed-base-', alwaysOwnership);
  const missing = runSelector(repo, undefined);
  expect(missing.status).not.toBe(0);
  expect(missing.stderr).toContain('AKROGON_BASE');
  const empty = runSelector(repo, '');
  expect(empty.status).not.toBe(0);
  expect(empty.stderr).toContain('AKROGON_BASE');
});

test('dev-cf-workers-deploy change selects only that folder plus always scripts', () => {
  const repo = mkRepo('test-changed-skill-', alwaysOwnership);
  touch(repo.root, '.claude/skills/dev-cf-workers-deploy/scripts/new-check.ts');
  const result = runSelector(repo, repo.base);
  const output = result.stdout + result.stderr;
  expect(result.status, output).toBe(0);
  expect(output).toContain('test:suite-workers');
  expect(output).toContain('test:scan-all');
  expect(output).not.toContain('test:suite-pages');
  expect(output).not.toContain('fast-leaf-ran');
});

test('uncommitted and untracked changes are selected', () => {
  const repo = mkRepo('test-changed-dirty-', alwaysOwnership);
  fs.appendFileSync(path.join(repo.root, '.claude/skills/dev-cf-pages-deploy/scripts/check.ts'), '// dirty\n');
  const dirty = runSelector(repo, repo.base);
  expect(dirty.status, dirty.stdout + dirty.stderr).toBe(0);
  expect(dirty.stdout + dirty.stderr).toContain('test:suite-pages');
  expect(dirty.stdout + dirty.stderr).not.toContain('test:suite-workers');
  const untrackedRepo = mkRepo('test-changed-untracked-', alwaysOwnership);
  touch(untrackedRepo.root, '.claude/skills/dev-cf-pages-deploy/notes.md');
  const untracked = runSelector(untrackedRepo, untrackedRepo.base);
  expect(untracked.status, untracked.stdout + untracked.stderr).toBe(0);
  expect(untracked.stdout + untracked.stderr).toContain('test:suite-pages');
  expect(untracked.stdout + untracked.stderr).not.toContain('test:suite-workers');
});

test('_shared, package.json, or bun.lock change selects every leaf script', () => {
  for (const changedRelPath of ['.claude/skills/_shared/libraries/lib.ts', 'package.json', 'bun.lock']) {
    const repo = mkRepo('test-changed-shared-', alwaysOwnership);
    fs.appendFileSync(path.join(repo.root, changedRelPath), changedRelPath === 'bun.lock' ? '# dirty\n' : '\n');
    const result = runSelector(repo, repo.base);
    const output = result.stdout + result.stderr;
    expect(result.status, `${changedRelPath}: ${output}`).toBe(0);
    for (const name of ['test:scan-all', 'test:suite-workers', 'test:suite-pages']) {
      expect(output, `${changedRelPath} should select ${name}`).toContain(name);
    }
    expect(output).not.toContain('fast-leaf-ran');
  }
});

test('mixed owned and shared changes select every leaf script', () => {
  for (const sharedPath of ['.claude/skills/_shared/libraries/lib.ts', 'package.json', 'bun.lock']) {
    const repo = mkRepo('test-changed-mixed-', alwaysOwnership);
    fs.appendFileSync(path.join(repo.root, '.claude/skills/dev-cf-workers-deploy/scripts/check.ts'), '\n');
    fs.appendFileSync(path.join(repo.root, sharedPath), '\n');
    const result = runSelector(repo, repo.base);
    const output = result.stdout + result.stderr;
    expect(result.status, `${sharedPath}: ${output}`).toBe(0);
    for (const name of ['test:scan-all', 'test:suite-workers', 'test:suite-pages']) {
      expect(output, `${sharedPath} with an owned change should select ${name}`).toContain(name);
    }
    expect(output).not.toContain('fast-leaf-ran');
  }
});

test('unowned leaf script exits non-zero naming it before running', () => {
  const repo = mkRepo('test-changed-unowned-', {});
  touch(repo.root, '.claude/skills/dev-cf-workers-deploy/extra.ts');
  const result = runSelector(repo, repo.base);
  const output = result.stdout + result.stderr;
  expect(result.status).not.toBe(0);
  expect(output).toContain('no owner for leaf script test:scan-all');
  expect(output).not.toContain('running');
});

test('failing selected scripts are both named and exit is non-zero', () => {
  const repo = mkRepo('test-changed-failing-', {
    'test:fail-a': ['.claude/skills/dev-cf-workers-deploy/'],
    'test:fail-b': ['.claude/skills/dev-cf-workers-deploy/']
  }, 'failing');
  touch(repo.root, '.claude/skills/dev-cf-workers-deploy/trigger.ts');
  const result = runSelector(repo, repo.base);
  const output = result.stdout + result.stderr;
  expect(result.status).not.toBe(0);
  expect(output).toContain('test:fail-a');
  expect(output).toContain('test:fail-b');
  expect(output).toContain('test:suite-workers');
});

test('leaf set and folder-entry ownership resolve on pure inputs', () => {
  const scripts: Record<string, string> = {
    ...fixtureScripts('passing'),
    'test:docs-check': 'echo docs',
    'test:no-owner': 'bun .claude/hooks/scripts/no-owner.ts'
  };
  scripts['framework:verify:core'] = 'bun run --sequential --no-exit-on-error test:scan-all test:suite-workers test:suite-pages test:docs-check test:no-owner';
  const leaves = leafScriptNames(scripts);
  expect(leaves).toEqual(['test:scan-all', 'test:suite-workers', 'test:suite-pages', 'test:docs-check', 'test:no-owner']);
  const selected = selectScripts(scripts, {
    'test:scan-all': 'always',
    'test:docs-check': ['docs/']
  }, ['docs/guide.md']);
  expect(selected.unowned).toEqual(['test:no-owner']);
  expect(selected.selected).toEqual(['test:scan-all', 'test:docs-check']);
  const none = selectScripts(scripts, alwaysOwnership, []);
  expect(none.selected).toEqual([]);
});

test('issues/ and learnings/ paths alone select nothing', () => {
  const scripts = fixtureScripts('passing');
  const excluded = selectScripts(scripts, alwaysOwnership, ['issues/open/x/brief.md', 'learnings/note.md']);
  expect(excluded.selected).toEqual([]);
  const mixed = selectScripts(scripts, alwaysOwnership, ['issues/open/x/brief.md', '.claude/skills/dev-cf-workers-deploy/a.ts']);
  expect(mixed.selected).toEqual(['test:scan-all', 'test:suite-workers']);
  expect(mixed.causes['test:suite-workers']).toEqual(['.claude/skills/dev-cf-workers-deploy/a.ts']);
});

test('changes only under issues/ and learnings/ exit 0 with nothing selected', () => {
  const repo = mkRepo('test-changed-nonchange-', alwaysOwnership);
  touch(repo.root, 'issues/open/x/brief.md');
  touch(repo.root, 'learnings/note.md');
  const result = runSelector(repo, repo.base);
  const output = result.stdout + result.stderr;
  expect(result.status, output).toBe(0);
  expect(output).toContain('nothing selected');
  expect(output).not.toContain('leaf scripts');
});

test('issues/ change plus owned change selects the owner, not the exclusion', () => {
  const repo = mkRepo('test-changed-issues-', alwaysOwnership);
  touch(repo.root, 'issues/open/x/brief.md');
  touch(repo.root, '.claude/skills/dev-cf-workers-deploy/scripts/new-check.ts');
  const result = runSelector(repo, repo.base);
  const output = result.stdout + result.stderr;
  expect(result.status, output).toBe(0);
  expect(output).toContain('test:suite-workers');
  expect(output).toContain('test:scan-all');
  expect(output).not.toContain('test:suite-pages');
  expect(output).toContain('.claude/skills/dev-cf-workers-deploy/scripts/new-check.ts');
});

test('select-all runs the framework:verify:core alias, not the leaf list', () => {
  const repo = mkRepo('test-changed-alias-', { ...alwaysOwnership, 'test:all': ['docs/'] }, 'alias');
  fs.appendFileSync(path.join(repo.root, 'bun.lock'), '# dirty\n');
  const result = runSelector(repo, repo.base);
  const output = result.stdout + result.stderr;
  expect(result.status, output).toBe(0);
  expect(output).toContain('$ bun run framework:verify:core');
  expect(output).toContain('bun.lock');
  expect(output).not.toContain('all-leaf-ran');
});

test('every leaf script in the real package.json resolves an owner', () => {
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const ownership = loadOwnership(path.join(__dirname, 'test-changed-ownership.json'));
  const unowned = leafScriptNames(scripts).filter((name) => scriptOwnership(scripts[name], ownership[name]) === null);
  expect(unowned).toEqual([]);
});

});
