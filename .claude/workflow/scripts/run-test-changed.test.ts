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

interface FixtureRepo2 extends FixtureRepo {
  pathsPath: string;
}

function mkRepo2(prefix: string, ownership: Record<string, unknown>, paths: Record<string, unknown>, variant: 'passing' | 'failing' | 'alias' = 'passing'): FixtureRepo2 {
  const repo = mkRepo(prefix, ownership, variant) as FixtureRepo2;
  repo.pathsPath = path.join(repo.root, 'paths.json');
  fs.writeFileSync(repo.pathsPath, JSON.stringify(paths), 'utf8');
  return repo;
}

function runSelector2(repo: FixtureRepo2, baseEnv: string | undefined): SpawnSyncReturns<string> {
  const env = { ...process.env };
  if (baseEnv === undefined) {
    delete env.AKROGON_BASE;
  } else {
    env.AKROGON_BASE = baseEnv;
  }
  return spawnSync(process.execPath, [selectorPath, '--repo', repo.root, '--ownership', repo.ownershipPath, '--paths', repo.pathsPath], {
    cwd: repo.root,
    encoding: 'utf8',
    env
  });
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

describe('test-changed shared-file selection and reference check', () => {

const emptyPaths = { skip: [], map: {} };

test('reference check rejects directory skips containing leaf file reads', async () => {
  const { computeReadSets, expectedPathMap, checkPathsFile } = await import('./test-changed-reads');
  const repo = mkRepo2('test-changed-directory-skip-', alwaysOwnership, emptyPaths);
  const scripts = fixtureScripts('passing');
  const sets = computeReadSets(scripts, repo.root);
  const map = expectedPathMap(scripts, sets, alwaysOwnership);
  for (const skip of ['.claude/skills/dev-cf-pages-deploy/', '.claude/skills/dev-cf-pages-deploy']) {
    const violations = checkPathsFile(scripts, alwaysOwnership, { skip: [skip], map }, sets, repo.root);
    expect(violations).toContain(`skip entry covered by leaf test:suite-pages: ${skip}`);
  }
});

test('computed point reads cover descendants and trailing-comma paths stay exact', async () => {
  const { computeReadSets, expectedPathMap, checkPathsFile } = await import('./test-changed-reads');
  const { selectionForChanges } = await import('./run-test-changed');
  const repo = mkRepo2('test-changed-point-read-', alwaysOwnership, emptyPaths);
  const sharedDir = '.claude/skills/_shared/libraries';
  fs.writeFileSync(path.join(repo.root, '.claude/skills/dev-cf-pages-deploy/scripts/check.ts'),
    `import * as fs from 'fs'; import * as path from 'path'; fs.readFileSync(path.join('${sharedDir}', getName()), 'utf8');`, 'utf8');
  fs.writeFileSync(path.join(repo.root, '.claude/skills/dev-cf-workers-deploy/scripts/check.ts'),
    `import * as fs from 'fs'; fs.readFileSync('${sharedDir}/lib.ts', 'utf8');`, 'utf8');
  const scripts = fixtureScripts('passing');
  const sets = computeReadSets(scripts, repo.root);
  const sharedFile = `${sharedDir}/lib.ts`;
  const pathMap = { skip: [], map: expectedPathMap(scripts, sets, alwaysOwnership) };
  expect(checkPathsFile(scripts, alwaysOwnership, pathMap, sets, repo.root)).toEqual([]);
  const selection = selectionForChanges(scripts, alwaysOwnership, pathMap, [sharedFile], { selectAll: false, names: [] });
  expect(selection.selected).toContain('test:suite-pages');
  fs.writeFileSync(path.join(repo.root, '.claude/skills/dev-cf-workers-deploy/scripts/check.ts'),
    `import * as fs from 'fs'; import * as path from 'path'; const file = path.join('${sharedDir}', 'lib.ts',); fs.readFileSync(file, 'utf8');`, 'utf8');
  const trailingCommaSets = computeReadSets(scripts, repo.root);
  expect(trailingCommaSets.get('test:suite-workers')!.files).toContain(sharedFile);
  expect(trailingCommaSets.get('test:suite-workers')!.dirs).not.toContain(`${sharedDir}/`);
});

test('repository-root computed reads remain repoAll across direct, deferred and subprocess reads', async () => {
  const { computeReadSets } = await import('./test-changed-reads');
  const repo = mkRepo2('test-changed-root-read-', alwaysOwnership, emptyPaths);
  const entry = path.join(repo.root, '.claude/skills/dev-cf-pages-deploy/scripts/check.ts');
  const sources = [
    `import * as fs from 'fs'; import * as path from 'path'; const root = process.cwd(); fs.existsSync(path.join(root, getName()));`,
    `import * as fs from 'fs'; import * as path from 'path'; function read(root: string) { fs.readFileSync(path.join(root, getName())); } read(process.cwd());`,
    `import * as path from 'path'; import { spawnSync } from 'child_process'; const root = process.cwd(); spawnSync('bun', [path.join(root, getName())]);`
  ];
  for (const source of sources) {
    fs.writeFileSync(entry, source, 'utf8');
    const sets = computeReadSets(fixtureScripts('passing'), repo.root);
    expect(sets.get('test:suite-pages')!.repoAll, source).toBe(true);
  }
});

// Criterion 1: a change to a skip-listed path alone selects only `always` owners.
test('skip-listed change alone selects only always owners', () => {
  const repo = mkRepo2('test-changed-skip-', alwaysOwnership, {
    skip: ['.claude/docs/'],
    map: {}
  });
  touch(repo.root, '.claude/docs/new-doc.md');
  const result = runSelector2(repo, repo.base);
  const output = result.stdout + result.stderr;
  expect(result.status, output).toBe(0);
  expect(output).toContain('test:scan-all');
  expect(output).not.toContain('test:suite-workers');
  expect(output).not.toContain('test:suite-pages');
  expect(output).not.toContain('bun run framework:verify:core');
});

// Criterion 1: the reference check fails when a leaf script reads a skip-listed path.
test('reference check fails when a leaf script reads a skip-listed path', async () => {
  const { loadPathMap } = await import('./test-changed-reads');
  void loadPathMap;
  const checkPath = path.join(__dirname, 'test-changed-reads.ts');
  const repo = mkRepo2('test-changed-skipcheck-', alwaysOwnership, {
    skip: ['.claude/skills/dev-cf-workers-deploy/scripts/check.ts'],
    map: {}
  });
  const result = spawnSync(process.execPath, [checkPath, '--repo', repo.root, '--ownership', repo.ownershipPath, '--paths', repo.pathsPath], {
    cwd: repo.root,
    encoding: 'utf8'
  });
  const output = result.stdout + result.stderr;
  expect(result.status, output).not.toBe(0);
  expect(output).toContain('dev-cf-workers-deploy');
});

// Criterion 2: a mapped shared file selects the scripts listed for it plus always owners.
test('mapped shared file selects its scripts plus always owners', () => {
  const repo = mkRepo2('test-changed-map-', alwaysOwnership, {
    skip: [],
    map: { '.claude/skills/_shared/libraries/lib.ts': ['test:suite-workers'] }
  });
  fs.appendFileSync(path.join(repo.root, '.claude/skills/_shared/libraries/lib.ts'), '\n');
  const result = runSelector2(repo, repo.base);
  const output = result.stdout + result.stderr;
  expect(result.status, output).toBe(0);
  expect(output).toContain('test:suite-workers');
  expect(output).toContain('test:scan-all');
  expect(output).not.toContain('test:suite-pages');
});

// Criterion 2: adding a script that reads the shared file without updating the
// entry makes the reference check fail.
test('reference check fails on a stale shared-file entry', async () => {
  const { computeReadSets } = await import('./test-changed-reads');
  void computeReadSets;
  const checkPath = path.join(__dirname, 'test-changed-reads.ts');
  // test:suite-pages reads .claude/skills/dev-cf-pages-deploy/scripts/check.ts
  // but the map entry is wrong (lists only workers for its own file).
  const repo = mkRepo2('test-changed-stale-', alwaysOwnership, {
    skip: [],
    map: { '.claude/skills/dev-cf-pages-deploy/scripts/check.ts': ['test:suite-workers'] }
  });
  const result = spawnSync(process.execPath, [checkPath, '--repo', repo.root, '--ownership', repo.ownershipPath, '--paths', repo.pathsPath], {
    cwd: repo.root,
    encoding: 'utf8'
  });
  const output = result.stdout + result.stderr;
  expect(result.status, output).not.toBe(0);
  expect(output).toContain('test:suite-pages');
});

// Criterion 2: a script reading through an unresolvable path is selected for
// any change under that path's root.
test('unresolvable path read counts under its resolvable root', async () => {
  const { computeReadSets } = await import('./test-changed-reads');
  const repo = mkRepo2('test-changed-unres-', alwaysOwnership, emptyPaths);
  // script reads a computed path under a literal dir
  fs.writeFileSync(path.join(repo.root, '.claude/skills/dev-cf-pages-deploy/scripts/check.ts'),
    `import * as fs from 'fs';\nconst root = '.claude/skills/dev-cf-pages-deploy';\nfor (const f of fs.readdirSync(root + '/fixtures')) { fs.readFileSync(f); }\n`, 'utf8');
  fs.mkdirSync(path.join(repo.root, '.claude/skills/dev-cf-pages-deploy/fixtures'), { recursive: true });
  const scripts = fixtureScripts('passing');
  const sets = computeReadSets(scripts, repo.root);
  const pages = sets.get('test:suite-pages');
  expect(pages).toBeDefined();
  const dirs = pages ? [...pages.dirs, ...pages.files] : [];
  expect(dirs.some((d) => '.claude/skills/dev-cf-pages-deploy/fixtures'.startsWith(d.replace(/\/$/, '')) || d.replace(/\/$/, '').startsWith('.claude/skills/dev-cf-pages-deploy'))).toBe(true);
});

// bounded-lane-ownership C1: a bare call to an Object.prototype method name
// (toLocaleString, valueOf) must not reach the function-table lookups as a
// path base and crash the resolver.
test('bare Object.prototype-name calls resolve unknown instead of crashing', async () => {
  const { computeReadSets } = await import('./test-changed-reads');
  const repo = mkRepo2('test-changed-proto-', alwaysOwnership, emptyPaths);
  fs.writeFileSync(path.join(repo.root, '.claude/skills/dev-cf-pages-deploy/scripts/check.ts'),
    `const n = toLocaleString(a, b, c);\nconst m = valueOf(x);\n`, 'utf8');
  const sets = computeReadSets(fixtureScripts('passing'), repo.root);
  expect(sets.get('test:suite-pages')!.repoAll).toBe(false);
});

// bounded-lane-ownership C1/C2: the real package.json resolves without a crash
// and the six de-always lanes are bounded.
test('the six de-always lanes resolve bounded in the real package.json', async () => {
  const { computeReadSets } = await import('./test-changed-reads');
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const sets = computeReadSets(scripts, repoRoot);
  const bounded = ['hooks:verify-mojibake', 'validators:verify-motion-vocabulary-fixtures', 'test:motion-probe', 'test:e2e:emdash-kit', 'test:e2e:hero-small-h1', 'test:version-migration'];
  for (const name of bounded) {
    expect(sets.get(name)!.repoAll, name).toBe(false);
  }
});

// bounded-lane-ownership C2: an unrelated shared-file change selects none of
// the six; a change inside each lane's owned paths selects it.
test('de-always lanes select on their owned paths and skip unrelated changes', async () => {
  const { selectionForChanges } = await import('./run-test-changed');
  const { loadPathMap } = await import('./test-changed-reads');
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const ownership = loadOwnership(path.join(__dirname, 'test-changed-ownership.json'));
  const pathMap = loadPathMap(path.join(__dirname, 'test-changed-paths.json'));
  const six = ['hooks:verify-mojibake', 'validators:verify-motion-vocabulary-fixtures', 'test:motion-probe', 'test:e2e:emdash-kit', 'test:e2e:hero-small-h1', 'test:version-migration'];
  const pick = (changed: string[]) => selectionForChanges(scripts, ownership, pathMap, changed, { selectAll: false, names: [] }).selected;
  // hooks:verify-mojibake owns .claude/skills/ (it scans it at runtime), so it
  // is selected by the unrelated path; the other five lanes are not.
  const unrelated = pick(['.claude/skills/_shared/libraries/ahrefs-client/index.ts']);
  for (const name of six.filter((n) => n !== 'hooks:verify-mojibake')) expect(unrelated, `unrelated change selected ${name}`).not.toContain(name);
  expect(unrelated).toContain('test:ahrefs-client');
  expect(pick(['.claude/skills/test-audit-design-impeccable/x.ts'])).toContain('test:motion-probe');
  expect(pick(['.claude/skills/_shared/libraries/motion-vocabulary/x.ts'])).toContain('validators:verify-motion-vocabulary-fixtures');
  expect(pick(['.claude/skills/design-create-compositions/x.ts'])).toContain('test:e2e:hero-small-h1');
  expect(pick(['.claude/workflow/foo.md'])).toContain('hooks:verify-mojibake');
  const migration = pick(['.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js']);
  expect(migration).toContain('test:version-migration');
  expect(migration).toContain('test:e2e:emdash-kit');
  // The spawned motion-probe engine reads shared-library files the resolver
  // cannot see (spawn() arg, not an import); file-level ownership selects it.
  expect(pick(['.claude/skills/_shared/libraries/static-http.mjs'])).toContain('test:motion-probe');
  expect(pick(['.claude/skills/_shared/libraries/page-measure.mjs'])).toContain('test:motion-probe');
  expect(pick(['integrations/lens/mockup-types.ts'])).toContain('test:motion-probe');
  // A neighboring shared-library file (accounted via its map key) must not select it.
  expect(pick(['.claude/skills/_shared/libraries/markdown-leak-walker/index.js'])).not.toContain('test:motion-probe');
});

// bounded-lane-ownership C3: dropping a lane from a real map key makes the
// reference check name it.
test('reference check names a de-always lane missing from its map entry', async () => {
  const { computeReadSets, checkPathsFile, loadPathMap } = await import('./test-changed-reads');
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const ownership = loadOwnership(path.join(__dirname, 'test-changed-ownership.json'));
  const sets = computeReadSets(scripts, repoRoot);
  const pathMap = loadPathMap(path.join(__dirname, 'test-changed-paths.json'));
  const key = Object.keys(pathMap.map).find((k) => pathMap.map[k].includes('test:motion-probe'));
  expect(key, 'no map key lists test:motion-probe').toBeDefined();
  const broken = {
    skip: pathMap.skip,
    map: { ...pathMap.map, [key as string]: pathMap.map[key as string].filter((name) => name !== 'test:motion-probe') }
  };
  const violations = checkPathsFile(scripts, ownership, broken, sets, repoRoot);
  expect(violations.some((v) => v.includes('test:motion-probe'))).toBe(true);
});

const slowLanes = ['test:playback-probe', 'test:variant-parity', 'test:variant-review'];

// slow-lane-reads C2: the converted slow lanes resolve bounded in the real package.json.
test('converted slow lanes resolve bounded in the real package.json', async () => {
  const { computeReadSets } = await import('./test-changed-reads');
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const sets = computeReadSets(scripts, repoRoot);
  for (const name of slowLanes) expect(sets.get(name)!.repoAll, name).toBe(false);
});

// slow-lane-reads C1: an unrelated change selects none of the converted slow
// lanes; a change to an owned path or a resolver-found read selects each.
test('converted slow lanes select on their reads and skip unrelated changes', async () => {
  const { selectionForChanges } = await import('./run-test-changed');
  const { loadPathMap } = await import('./test-changed-reads');
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const ownership = loadOwnership(path.join(__dirname, 'test-changed-ownership.json'));
  const pathMap = loadPathMap(path.join(__dirname, 'test-changed-paths.json'));
  const pick = (changed: string[]) => selectionForChanges(scripts, ownership, pathMap, changed, { selectAll: false, names: [] }).selected;
  const unrelated = pick(['.claude/skills/dev-cf-workers-deploy/scripts/x.ts']);
  for (const name of slowLanes) expect(unrelated, `unrelated change selected ${name}`).not.toContain(name);
  expect(pick(['.claude/skills/test-audit-design-impeccable/kit/scripts/lib/x.mjs'])).toContain('test:playback-probe');
  expect(pick(['.claude/skills/dev-build-astro/test/x.ts'])).toContain('test:variant-parity');
  expect(pick(['.claude/skills/design-create-mockup/scripts/x.ts'])).toContain('test:variant-review');
  expect(pick(['.claude/skills/_shared/scripts/mockup-dependencies.ts'])).toContain('test:variant-review');
  expect(pick(['.claude/skills/_shared/libraries/browser-owner/index.mjs'])).toContain('test:variant-parity');
});

// slow-lane-reads C3: dropping a converted slow lane from a real map key makes
// the reference check name it.
test('reference check names a converted slow lane missing from its map entry', async () => {
  const { computeReadSets, checkPathsFile, loadPathMap } = await import('./test-changed-reads');
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const ownership = loadOwnership(path.join(__dirname, 'test-changed-ownership.json'));
  const sets = computeReadSets(scripts, repoRoot);
  const pathMap = loadPathMap(path.join(__dirname, 'test-changed-paths.json'));
  for (const name of ['test:variant-parity', 'test:variant-review']) {
    const key = Object.keys(pathMap.map).find((k) => pathMap.map[k].includes(name));
    expect(key, `no map key lists ${name}`).toBeDefined();
    const broken = {
      skip: pathMap.skip,
      map: { ...pathMap.map, [key as string]: pathMap.map[key as string].filter((listed) => listed !== name) }
    };
    expect(checkPathsFile(scripts, ownership, broken, sets, repoRoot).some((v) => v.includes(name)), name).toBe(true);
  }
});

// slow-lane-reads D1: a param-bound read whose param is fed a temp path stays
// off repoAll when the scanner must see past strings and regex literals that
// hold brackets or quotes, a return-type annotation with braces, a nested
// function, or a same-named const in another function.
test('param-bound reads defer past brackets in strings, annotations, nesting and shadowed consts', async () => {
  const { computeReadSets } = await import('./test-changed-reads');
  const repo = mkRepo2('test-changed-scan-', alwaysOwnership, emptyPaths);
  const entry = path.join(repo.root, '.claude/skills/dev-cf-pages-deploy/scripts/check.ts');
  const head = `import * as fs from 'fs'; import * as os from 'os'; import * as path from 'path';\n`;
  const call = `read(path.join(os.tmpdir(), 'x'));\n`;
  const sources = [
    `${head}function strip(s: string): string { return s + '}'; }\nfunction read(base: string) { fs.readFileSync(path.join(base, 'x.json')); }\n${call}`,
    `${head}function strip(s: string): string { return s.replace(/["'(]/g, ''); }\nfunction read(base: string) { fs.readFileSync(path.join(base, 'x.json')); }\n${call}`,
    `${head}function read(base: string): Promise<{ ok: boolean }> { fs.readFileSync(path.join(base, 'x.json')); return Promise.resolve({ ok: true }); }\n${call}`,
    `${head}const read = (base: string): string | undefined => { fs.readFileSync(path.join(base, 'x.json')); return undefined; };\n${call}`,
    `${head}function read(top: string) { function walk(dir: string) { fs.readFileSync(path.join(dir, 'x.json')); } walk(top); }\n${call}`,
    `${head}function read(base: string) { const file = path.join(base, 'x.json'); fs.readFileSync(file); }\nfunction other() { const file = path.join(getRoot(), 'y.json'); return file; }\n${call}`
  ];
  for (const source of sources) {
    fs.writeFileSync(entry, source, 'utf8');
    expect(computeReadSets(fixtureScripts('passing'), repo.root).get('test:suite-pages')!.repoAll, source).toBe(false);
  }
});

// slow-lane-reads: a helper read fed exact paths at every call site records
// those files, not the common dir they share.
test('param-bound read fed exact paths records the files, not their common dir', async () => {
  const { computeReadSets } = await import('./test-changed-reads');
  const repo = mkRepo2('test-changed-exact-', alwaysOwnership, emptyPaths);
  const workers = '.claude/skills/dev-cf-workers-deploy/scripts/check.ts';
  const shared = '.claude/skills/_shared/libraries/lib.ts';
  fs.writeFileSync(path.join(repo.root, '.claude/skills/dev-cf-pages-deploy/scripts/check.ts'),
    `import * as fs from 'fs';\nfunction readOne(file: string) { return fs.readFileSync(file, 'utf8'); }\nreadOne('${workers}');\nreadOne('${shared}');\n`, 'utf8');
  const pages = computeReadSets(fixtureScripts('passing'), repo.root).get('test:suite-pages')!;
  expect(pages.files).toContain(workers);
  expect(pages.files).toContain(shared);
  expect(pages.dirs).not.toContain('.claude/skills/');
});

// Criterion 3: a package.json change editing one scripts entry selects that
// script, scripts reaching it and always owners; other changes select all.
test('package.json scripts entry edit selects it, removed key selects all', () => {
  const repo = mkRepo2('test-changed-pkg-', alwaysOwnership, emptyPaths);
  const pkgPath = path.join(repo.root, 'package.json');
  // Caller proof: amend the base so test:suite-workers invokes test:suite-pages
  // via bun run. Editing only test:suite-pages must also select its caller.
  const basePkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  basePkg.scripts['test:suite-workers'] = 'bun .claude/skills/dev-cf-workers-deploy/scripts/check.ts && bun run test:suite-pages';
  fs.writeFileSync(pkgPath, JSON.stringify(basePkg), 'utf8');
  git(repo.root, ['-c', 'user.email=fixture@example', '-c', 'user.name=fixture', 'add', 'package.json']);
  git(repo.root, ['-c', 'user.email=fixture@example', '-c', 'user.name=fixture', 'commit', '--amend', '--no-edit']);
  const amendedBase = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repo.root, encoding: 'utf8' }).stdout.trim();

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  pkg.scripts['test:suite-pages'] = 'bun .claude/skills/dev-cf-pages-deploy/scripts/check.ts --strict';
  fs.writeFileSync(pkgPath, JSON.stringify(pkg), 'utf8');
  const edited = runSelector2(repo, amendedBase);
  const editedOut = edited.stdout + edited.stderr;
  expect(edited.status, editedOut).toBe(0);
  expect(editedOut).toContain('test:suite-pages');
  expect(editedOut).toContain('test:scan-all');
  expect(editedOut).toContain('test:suite-workers');
  expect(editedOut).not.toContain('test:all');

  // Removing a scripts entry selects all. The fixture deletes fast:leaf
  // (referenced only by framework:verify:fast) so the select-all run of
  // framework:verify:core can still resolve its member scripts.
  const repo2 = mkRepo2('test-changed-pkgdel-', alwaysOwnership, emptyPaths);
  const pkg2 = JSON.parse(fs.readFileSync(path.join(repo2.root, 'package.json'), 'utf8'));
  delete pkg2.scripts['fast:leaf'];
  fs.writeFileSync(path.join(repo2.root, 'package.json'), JSON.stringify(pkg2), 'utf8');
  const removed = runSelector2(repo2, repo2.base);
  const removedOut = removed.stdout + removed.stderr;
  expect(removed.status, removedOut).toBe(0);
  expect(removedOut).toContain('bun run framework:verify:core');
});

// Criterion 4: checksums.json changed with one hook file selects what that hook
// file alone selects; changed alone it selects all.
test('checksums.json with a hook file selects the hook file selection, alone selects all', () => {
  const ownership = { ...alwaysOwnership, 'test:suite-pages': ['.claude/hooks/'] };
  const repo = mkRepo2('test-changed-chk-', ownership, emptyPaths);
  touch(repo.root, '.claude/hooks/checksums.json');
  touch(repo.root, '.claude/hooks/infrastructure/hook-state.ts');
  const repoBase2 = repo.base;
  // amend: checksums alone
  const repoSolo = mkRepo2('test-changed-chksolo-', ownership, emptyPaths);
  touch(repoSolo.root, '.claude/hooks/checksums.json');
  const solo = runSelector2(repoSolo, repoSolo.base);
  const soloOut = solo.stdout + solo.stderr;
  expect(solo.status, soloOut).toBe(0);
  expect(soloOut).toContain('bun run framework:verify:core');

  void repoBase2;
  const both = runSelector2(repo, repo.base);
  const bothOut = both.stdout + both.stderr;
  expect(both.status, bothOut).toBe(0);
  expect(bothOut).toContain('test:suite-pages');
  expect(bothOut).toContain('test:scan-all');
  expect(bothOut).not.toContain('bun run framework:verify:core');
});

// Criterion 5: the reference check is composed into framework:verify:cheap.
test('framework:verify:cheap includes the reference check script', () => {
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  expect(scripts['test:changed-reads']).toBeDefined();
  expect(scripts['framework:verify:cheap']).toContain('test:changed-reads');
});

// Criterion 6: replaying the selector over the frozen ranges selects all leaf
// scripts in at most 13 of them.
test('frozen ranges select all leaf scripts in at most 13 ranges', async () => {
  const { loadPathMap } = await import('./test-changed-reads');
  const { selectionForChanges } = await import('./run-test-changed');
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const scripts = (JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const ownership = loadOwnership(path.join(__dirname, 'test-changed-ownership.json'));
  const pathMap = loadPathMap(path.join(__dirname, 'test-changed-paths.json'));
  const leafCount = leafScriptNames(scripts).length;
  const ranges: Array<[string, string]> = [
    ['5cb74c3c6002', '4584cf7cb3f0'], ['4584cf7cb3f0', '279180f213b6'],
    ['279180f213b6', '1c45d4bb0a6a'], ['1c45d4bb0a6a', 'ac40f01aeb9f'],
    ['ac40f01aeb9f', '7dcec04b8840'], ['7dcec04b8840', 'a9253998a403'],
    ['a9253998a403', '35bd4ce02db8'], ['36da94713f93', 'b98039b3297d'],
    ['57e4c56826f4', 'ee8255d11184'], ['ee8255d11184', '2ac1af1cbbe3'],
    ['ff3d9e51fc79', 'dbcdcd470f41'], ['dbcdcd470f41', '75e656fcf435'],
    ['75e656fcf435', '1b6d510afbb0'], ['1b6d510afbb0', 'd47c84b03cd9'],
    ['d47c84b03cd9', '9a3e8312dfec'], ['9a3e8312dfec', '24375747c617'],
    ['5a7718c10d99', 'd7e27f79e1dc'], ['d7e27f79e1dc', '349c15739585'],
    ['349c15739585', '1a9e863f6d84'], ['1a9e863f6d84', 'f325a605ce63'],
    ['58df9333cbae', '23cd3d8c949a'], ['23cd3d8c949a', '2e5b2aaf3a37'],
    ['2e5b2aaf3a37', '1b8d3a4373f3'], ['1b8d3a4373f3', 'c4d58d025807'],
    ['c4d58d025807', 'db34a05bba10'], ['bd562668dea9', '9ac6e93c798e'],
    ['9ac6e93c798e', 'da66df6ac117']
  ];
  let allCount = 0;
  const allRanges: string[] = [];
  for (const [base, top] of ranges) {
    const diff = spawnSync('git', ['diff', '--name-only', `${base}..${top}`], { cwd: repoRoot, encoding: 'utf8' });
    expect(diff.status).toBe(0);
    const changed = diff.stdout.split('\n').filter((p) => p !== '');
    const oldPkg = spawnSync('git', ['show', `${base}:package.json`], { cwd: repoRoot, encoding: 'utf8' });
    const newPkg = spawnSync('git', ['show', `${top}:package.json`], { cwd: repoRoot, encoding: 'utf8' });
    const pkg = { selectAll: false, names: [] as string[] };
    if (changed.includes('package.json')) {
      const { packageScriptsDelta } = await import('./run-test-changed');
      const before = JSON.parse(oldPkg.stdout).scripts as Record<string, string>;
      const after = JSON.parse(newPkg.stdout).scripts as Record<string, string>;
      const other = (o: Record<string, unknown>) => Object.keys(o).filter((k) => k !== 'scripts');
      const ob = JSON.parse(oldPkg.stdout) as Record<string, unknown>;
      const nb = JSON.parse(newPkg.stdout) as Record<string, unknown>;
      const topChanged = other(ob).concat(other(nb)).some((k) => JSON.stringify(ob[k]) !== JSON.stringify(nb[k]));
      const delta = packageScriptsDelta(before, after, topChanged);
      pkg.selectAll = delta.selectAll;
      pkg.names = delta.names;
    }
    const selection = selectionForChanges(scripts, ownership, pathMap, changed, pkg);
    if (selection.selected.length >= leafCount) {
      allCount++;
      allRanges.push(`${base}..${top}`);
    }
  }
  expect(allRanges).toEqual(expect.arrayContaining([]));
  expect(allCount, `select-all ranges: ${allRanges.join(', ')}`).toBeLessThanOrEqual(13);
});

});
