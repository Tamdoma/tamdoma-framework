import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { collectFrameworkVerifyEvidence, reachableScriptNames } from '../../workflow/scripts/contracts-verify';
import { afterAll, describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const akrogonBase = process.env.AKROGON_BASE ?? 'HEAD';
const guardCommand = 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --';
const stageRunner = path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-verify-stages.ts');
const stagedVerifyBody = `${guardCommand} bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`;

interface PackageManifest {
  scripts: Record<string, string>;
}

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

function fixtureRoot(prefix: string, scripts: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanupPaths.push(root);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts }), 'utf8');
  return root;
}

function manifestAt(ref: string): PackageManifest {
  const show = ref === 'worktree'
    ? { status: 0, stdout: fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8'), stderr: '' }
    : spawnSync('git', ['show', `${ref}:package.json`], { cwd: sourceRoot, encoding: 'utf8' });
  if (show.status !== 0) {
    throw new Error(`git show ${ref}:package.json failed: ${show.stderr}`);
  }
  return JSON.parse(show.stdout) as PackageManifest;
}

function script(manifest: PackageManifest, name: string): string {
  const value = manifest.scripts[name];
  if (!value) {
    throw new Error(`Missing package script: ${name}`);
  }
  return value;
}

// Pure composition aliases (bodies made only of bun run invocations, e.g. base
// hooks:verify:core) are preserved by their member commands, not by their name.
function isCompositionAlias(value: string): boolean {
  const segments = value.split('&&').map((segment) => segment.trim()).filter((segment) => segment !== '');
  return segments.length > 0 && segments.every((segment) => {
    const tokens = segment.split(/\s+/);
    return tokens[0] === 'bun'
      && tokens[1] === 'run'
      && tokens.slice(2).every((token) => token !== '' && !/^[&|;<>()]/.test(token));
  });
}

function effectiveSteps(manifest: PackageManifest, rootScript: string): Set<string> {
  const steps = new Set<string>();
  for (const name of reachableScriptNames(manifest.scripts, rootScript)) {
    if (name !== rootScript && !isCompositionAlias(manifest.scripts[name])) {
      steps.add(name);
    }
  }
  return steps;
}

function setDiff(left: Set<string>, right: Set<string>): string[] {
  return [...left].filter((name) => !right.has(name));
}

function directTokens(value: string): string[] {
  const tokens: string[] = [];
  for (const segment of value.split('&&').map((part) => part.trim()).filter((part) => part !== '')) {
    const parts = segment.split(/\s+/);
    if (parts[0] === 'bun' && parts[1] === 'run') {
      for (const token of parts.slice(2)) {
        if (token !== '' && !token.startsWith('--')) tokens.push(token);
      }
    }
  }
  return tokens;
}

// Total `bun run` references each script collects across the closure of a
// stage root: membership alone under-counts (a body may name a step twice)
// and a script run under two stage members runs twice. `via` names each
// member whose body references the step, for the failure message.
function scriptReachCounts(scripts: Record<string, string>, root: string): Map<string, { count: number; via: Set<string> }> {
  const counts = new Map<string, { count: number; via: Set<string> }>();
  for (const member of reachableScriptNames(scripts, root)) {
    for (const token of directTokens(scripts[member] ?? '')) {
      const entry = counts.get(token) ?? { count: 0, via: new Set<string>() };
      entry.count += 1;
      entry.via.add(member);
      counts.set(token, entry);
    }
  }
  return counts;
}

// "name via referrer-a, referrer-b", sorted; an executable step reached by
// the union closure more than once is a duplicate run. Pure composition
// aliases (bun-run-only bodies like rest lanes) aggregate their members and
// are exempt by the same isCompositionAlias rule used for coverage.
function findAliasConflicts(scripts: Record<string, string>, roots: string[]): string[] {
  const totals = new Map<string, { count: number; via: Set<string> }>();
  for (const root of roots) {
    for (const [name, reach] of scriptReachCounts(scripts, root)) {
      const entry = totals.get(name) ?? { count: 0, via: new Set<string>() };
      entry.count += reach.count;
      for (const via of reach.via) entry.via.add(via);
      totals.set(name, entry);
    }
  }
  return [...totals.entries()]
    .filter(([name, reach]) => reach.count > 1 && name in scripts && !isCompositionAlias(scripts[name]))
    .map(([name, reach]) => `${name} reached ${reach.count} times via ${[...reach.via].sort().join(', ')}`)
    .sort();
}

interface TreeAccess {
  isFile(entry: string): boolean;
  isDirectory(entry: string): boolean;
  listTestFiles(dir: string): string[];
}

function normalizeTestArg(arg: string): string {
  return arg.replace(/^\.\//, '').replace(/\/+$/, '');
}

function isTestFileName(fileName: string): boolean {
  return /\.(test|spec)\.[^.]+$/.test(fileName) || /_test\.[^.]+$/.test(fileName);
}

// ponytail: matches *.test.* / *.spec.* / *_test.* by name instead of bun's
// exact discovery rules; a double-run under an exotic bun-matched name would
// be missed. Upgrade path: ask bun for the file list per script if bun ever
// exposes a stable list-only mode.
interface BunTestInvocation {
  paths: string[];
  ignorePatterns: string[];
  // `--shard=<n>/<m>` in = or space form; null when the invocation is unsharded.
  shard: { index: number; total: number } | null;
}

// bun matches --path-ignore-patterns against cwd-relative paths without a
// ./ prefix (verified on this host: `a.test.ts` and `dir/a.test.ts` match,
// `/abs` and `./rel` forms do not). The flag is repeatable and accepts both
// `--flag=glob` and `--flag glob` (the space form consumes the next token).
function bunTestInvocations(body: string): BunTestInvocation[] {
  const invocations: BunTestInvocation[] = [];
  for (const segment of body.split('&&')) {
    const tokens = segment.trim().split(/\s+/).filter((token) => token !== '');
    // A wrapper (hooks:selftest's checkout guard) may precede the bun test call.
    const start = tokens.findIndex((token, index) => token === 'bun' && tokens[index + 1] === 'test');
    if (start === -1) continue;
    const invocation: BunTestInvocation = { paths: [], ignorePatterns: [], shard: null };
    for (let index = start + 2; index < tokens.length; index += 1) {
      const token = tokens[index];
      if (token === '--shard' || token.startsWith('--shard=')) {
        const value = token === '--shard' ? tokens[index + 1] : token.slice('--shard='.length);
        const parsed = value?.match(/^(\d+)\/(\d+)$/);
        if (parsed === null) {
          throw new Error(`Malformed --shard value in a bun test invocation: ${value}`);
        }
        invocation.shard = { index: Number(parsed[1]), total: Number(parsed[2]) };
        if (token === '--shard') index += 1;
        continue;
      }
      if (token === '--path-ignore-patterns') {
        const value = tokens[index + 1];
        if (value !== undefined) {
          invocation.ignorePatterns.push(value);
          index += 1;
        }
      } else if (token.startsWith('--path-ignore-patterns=')) {
        invocation.ignorePatterns.push(token.slice('--path-ignore-patterns='.length));
      } else if (!token.startsWith('-')) {
        invocation.paths.push(token);
      }
    }
    invocations.push(invocation);
  }
  return invocations;
}

function ignoredByPatterns(entry: string, patterns: string[]): boolean {
  return patterns.some((pattern) => new Bun.Glob(pattern).match(entry));
}

interface TaggedFile {
  file: string;
  // Coverer label: the script name, or `name#i/m` for a sharded invocation.
  key: string;
  // Sharded invocations partitioning one path set share a family identity;
  // complementary indices collapse to one coverer in coreCoverage.
  family: string | null;
}

function expandScriptFilesTagged(scripts: Record<string, string>, name: string, tree: TreeAccess): TaggedFile[] {
  const body = scripts[name];
  if (typeof body !== 'string') return [];
  const out: TaggedFile[] = [];
  for (const invocation of bunTestInvocations(body)) {
    const family = invocation.shard === null
      ? null
      : `${invocation.paths.map(normalizeTestArg).sort().join(' ')}|${[...invocation.ignorePatterns].sort().join(' ')}|/${invocation.shard.total}`;
    for (const arg of invocation.paths) {
      const entry = normalizeTestArg(arg);
      if (entry === '') {
        throw new Error(`Whole-repo bun test arg in ${name}: refusing to expand silently`);
      }
      if (ignoredByPatterns(entry, invocation.ignorePatterns)) continue;
      const tag = (file: string): void => {
        out.push({
          file,
          key: invocation.shard === null ? name : `${name}#${invocation.shard.index}/${invocation.shard.total}`,
          family,
        });
      };
      if (tree.isFile(entry)) {
        tag(entry);
      } else if (tree.isDirectory(entry)) {
        for (const file of tree.listTestFiles(entry)) {
          if (!ignoredByPatterns(file, invocation.ignorePatterns)) tag(file);
        }
      }
      // Anything else is a name filter or flag value, not a path.
    }
  }
  return out;
}

function expandScriptFiles(scripts: Record<string, string>, name: string, tree: TreeAccess): string[] {
  return [...new Set(expandScriptFilesTagged(scripts, name, tree).map((entry) => entry.file))].sort();
}

function worktreeTree(root: string): TreeAccess {
  const stats = (entry: string): fs.Stats | null => {
    try {
      return fs.statSync(path.join(root, entry));
    } catch {
      return null;
    }
  };
  return {
    isFile: (entry) => stats(entry)?.isFile() ?? false,
    isDirectory: (entry) => stats(entry)?.isDirectory() ?? false,
    listTestFiles: (dir) => {
      const found: string[] = [];
      const walk = (current: string): void => {
        for (const child of fs.readdirSync(path.join(root, current), { withFileTypes: true })) {
          const rel = `${current}/${child.name}`;
          if (child.isDirectory()) walk(rel);
          else if (isTestFileName(child.name)) found.push(rel);
        }
      };
      walk(dir);
      return found.sort();
    },
  };
}

function baseTree(root: string, ref: string): TreeAccess {
  const listed = spawnSync('git', ['ls-tree', '-r', '--name-only', ref], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (listed.status !== 0) {
    throw new Error(`git ls-tree ${ref} failed: ${listed.stderr}`);
  }
  const all = new Set(listed.stdout.split('\n').filter((line) => line !== ''));
  return {
    isFile: (entry) => all.has(entry),
    isDirectory: (entry) => {
      const prefix = `${entry}/`;
      for (const file of all) {
        if (file.startsWith(prefix)) return true;
      }
      return false;
    },
    listTestFiles: (dir) => {
      const prefix = `${dir}/`;
      return [...all]
        .filter((file) => file.startsWith(prefix) && isTestFileName(file.slice(prefix.length).split('/').pop() ?? ''))
        .sort();
    },
  };
}

// A base script whose every runner file target is gone from the worktree was
// retired together with its files, not dropped from the verify closure.
// `bun` and `python3` runner words count; the target is the first token after
// the runner that names a path.
function runsOnlyDeletedFiles(body: string, tree: TreeAccess): boolean {
  const targets: string[] = body
    .split('&&')
    .map((segment) => segment.trim().split(/\s+/))
    .map((tokens) => (tokens[0] === 'bun' || tokens[0] === 'python3' ? tokens.slice(1).find((token) => token.includes('/')) : undefined))
    .filter((target): target is string => target !== undefined)
    .map((target) => normalizeTestArg(target));
  return targets.length > 0 && targets.every((target) => !tree.isFile(target));
}

function coreCoverage(manifest: PackageManifest, coreRoot: string, tree: TreeAccess): Map<string, string[]> {
  const raw = new Map<string, TaggedFile[]>();
  for (const name of effectiveSteps(manifest, coreRoot)) {
    for (const tagged of expandScriptFilesTagged(manifest.scripts, name, tree)) {
      const entries = raw.get(tagged.file) ?? [];
      if (!entries.some((entry) => entry.key === tagged.key)) entries.push(tagged);
      raw.set(tagged.file, entries);
    }
  }
  const coverage = new Map<string, string[]>();
  for (const [file, entries] of raw) {
    const coverers: string[] = [];
    const shardGroups = new Map<string, string[]>();
    for (const entry of entries) {
      if (entry.family === null) {
        if (!coverers.includes(entry.key)) coverers.push(entry.key);
      } else {
        const group = shardGroups.get(entry.family) ?? [];
        group.push(entry.key);
        shardGroups.set(entry.family, group);
      }
    }
    // Complementary indices (distinct i in name#i/m over one family) partition
    // the file set and count as one coverer, labelled by the member names.
    for (const group of shardGroups.values()) {
      const indices = new Set(group.map((key) => key.split('#')[1].split('/')[0]));
      coverers.push(
        indices.size > 1
          ? group.map((key) => key.split('#')[0]).sort().join('+')
          : group[0]
      );
    }
    coverage.set(file, coverers);
  }
  return coverage;
}

// "file: script-a, script-b", sorted; empty means no double-run.
function findConflicts(coverage: Map<string, string[]>): string[] {
  return [...coverage.entries()]
    .filter(([, scripts]) => scripts.length > 1)
    .map(([file, scripts]) => `${file}: ${[...scripts].sort().join(', ')}`)
    .sort();
}

// Every sharded bun-test step in a stage closure contributes its index to a
// family keyed by (paths, ignore patterns, shard total); the family is complete
// only when indices 1..total are all present. Missing indices mean files the
// shards were meant to split never run anywhere.
function findShardGaps(manifest: PackageManifest, roots: string[]): string[] {
  const families = new Map<string, { total: number; indices: Map<number, string> }>();
  const members = new Set<string>();
  for (const root of roots) {
    for (const name of reachableScriptNames(manifest.scripts, root)) members.add(name);
  }
  for (const name of [...members].sort()) {
    for (const invocation of bunTestInvocations(manifest.scripts[name] ?? '')) {
      if (invocation.shard === null) continue;
      const key = `${invocation.paths.map(normalizeTestArg).sort().join(' ')}|${invocation.ignorePatterns.sort().join(' ')}|/${invocation.shard.total}`;
      const family = families.get(key) ?? { total: invocation.shard.total, indices: new Map() };
      family.indices.set(invocation.shard.index, name);
      families.set(key, family);
    }
  }
  const gaps: string[] = [];
  for (const [key, family] of families) {
    const missing: number[] = [];
    for (let index = 1; index <= family.total; index += 1) {
      if (!family.indices.has(index)) missing.push(index);
    }
    if (missing.length > 0) {
      gaps.push(`shard family ${key} missing indices ${missing.join(',')} (has ${[...family.indices.values()].sort().join(', ')})`);
    }
  }
  return gaps.sort();
}

function findOrphaned(baseFiles: Set<string>, currentFiles: Set<string>): string[] {
  return [...baseFiles].filter((file) => !currentFiles.has(file)).sort();
}

describe('verify-aliases', () => {

const current = manifestAt('worktree');
const base = manifestAt(akrogonBase);

test('hooks:selftest is a direct framework:verify:core member reached exactly once', () => {
  // selftest-in-core: selftest moved out of the retired framework:verify:fast
  // stage into core's parallel set; cheap alone stays the stage before core.
  // lanes-rebalance: it composes two shard members; the alias itself must stay
  // a pure bun-run composition so the shards are the counted steps.
  const coreTokens = directTokens(script(current, 'framework:verify:core'));
  expect(
    coreTokens.filter((member) => member === 'hooks:selftest').length,
    'hooks:selftest direct core membership'
  ).toBe(1);
  expect(
    [...reachableScriptNames(current.scripts, 'framework:verify')]
      .filter((name) => name === 'hooks:selftest').length,
    'hooks:selftest occurrences in the framework:verify closure'
  ).toBe(1);
  expect(
    isCompositionAlias(script(current, 'hooks:selftest')),
    'hooks:selftest is a pure composition over its shard members'
  ).toBe(true);
  const shardMembers = directTokens(script(current, 'hooks:selftest'));
  expect(shardMembers, 'hooks:selftest shard members').toEqual(['hooks:selftest:1', 'hooks:selftest:2']);
  for (const member of shardMembers) {
    const invocations = bunTestInvocations(script(current, member));
    expect(invocations.length, `${member} carries one bun test invocation`).toBe(1);
  }
  expect(
    script(current, 'framework:verify:cheap'),
    'framework:verify:cheap runner'
  ).toStartWith('bun run --sequential --no-exit-on-error ');
  expect(
    script(current, 'framework:verify').includes('framework:verify:fast'),
    'no framework:verify:fast stage remains'
  ).toBe(false);
});

test('every shard family in the verify closure is complete', () => {
  const shards = ['hooks:selftest:1', 'hooks:selftest:2']
    .map((name) => bunTestInvocations(current.scripts[name] ?? '')[0]?.shard ?? null);
  expect(shards, 'hooks:selftest shard indices').toEqual([
    { index: 1, total: 2 },
    { index: 2, total: 2 },
  ]);
  expect(
    findShardGaps(current, ['framework:verify:cheap', 'framework:verify:core']),
    'shard indices missing across cheap+core'
  ).toEqual([]);
});

test('test:schema-version-bumps is reached exactly once in the framework:verify closure', () => {
  const laneClosures = ['framework:verify:cheap', 'framework:verify:core']
    .map((lane) => reachableScriptNames(current.scripts, lane));
  const hits = laneClosures.filter((closure) => closure.has('test:schema-version-bumps')).length;
  expect(hits, 'lane closures containing test:schema-version-bumps').toBe(1);
});

test('framework:verify closure preserves fast steps, base verify files and base verify names', () => {
  const reached = effectiveSteps(current, 'framework:verify');

  const missingCheap = setDiff(effectiveSteps(current, 'framework:verify:cheap'), reached);

  // A test file is preserved when any framework:verify step still runs it,
  // so moving a file's only run between fast and core is not an orphan.
  const baseCoverage = coreCoverage(base, 'framework:verify', baseTree(sourceRoot, akrogonBase));
  const tree = worktreeTree(sourceRoot);
  const currentCoverage = coreCoverage(current, 'framework:verify', tree);
  // Files deliberately removed from merge coverage by a leaf brief; each
  // names the leaf that took it out and stays until it returns or is deleted.
  const allowedOrphans = new Set([
    // prereq-fails: env-presence-only smoke check, out of test:cf-pages-deploy (D8)
    '.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts',
  ]);
  const orphaned = findOrphaned(new Set([...baseCoverage.keys()].filter((file) => tree.isFile(file) && !allowedOrphans.has(file))), new Set(currentCoverage.keys()));

  const fileCoveredScripts = new Set<string>();
  for (const scripts of baseCoverage.values()) {
    for (const name of scripts) fileCoveredScripts.add(name);
  }
  const missingNames: string[] = [];
  for (const name of effectiveSteps(base, 'framework:verify')) {
    if (fileCoveredScripts.has(name)) continue;
    if (!(name in current.scripts)) {
      if (!runsOnlyDeletedFiles(script(base, name), tree)) missingNames.push(name);
    } else if (isCompositionAlias(script(current, name))) {
      missingNames.push(...[...effectiveSteps(current, name)].filter((step) => !reached.has(step)));
    } else if (!reached.has(name)) {
      missingNames.push(name);
    }
  }

  expect(
    { missingCheap, orphaned, missingNames },
    'fast steps, base verify test files and base verify script names missing from framework:verify'
  ).toEqual({ missingCheap: [], orphaned: [], missingNames: [] });
});

test('no test file sits under two core scripts', () => {
  const conflicts = findConflicts(coreCoverage(current, 'framework:verify:core', worktreeTree(sourceRoot)));
  expect(conflicts, 'test files covered by more than one core script (file: scripts)').toEqual([]);
});

test('no executable check alias is reached twice across cheap+core', () => {
  const conflicts = findAliasConflicts(current.scripts, ['framework:verify:cheap', 'framework:verify:core']);
  expect(conflicts, 'executable scripts reached more than once across cheap and core').toEqual([]);
});

test('no test file is reached twice across cheap+core scripts', () => {
  const conflicts = findConflicts(coreCoverage(current, 'framework:verify', worktreeTree(sourceRoot)));
  expect(conflicts, 'test files covered by more than one framework:verify script (file: scripts)').toEqual([]);
});

test('hooks:selftest leaves the spine file to its cheap alias via --path-ignore-patterns', () => {
  const spineFile = '.claude/hooks/tests/backlink-audit-spine.test.ts';
  const tree = worktreeTree(sourceRoot);
  expect(expandScriptFiles(current.scripts, 'test:backlink-audit-spine', tree))
    .toEqual([spineFile]);
  for (const member of directTokens(script(current, 'hooks:selftest'))) {
    expect(expandScriptFiles(current.scripts, member, tree), `${member} expanded files`)
      .not.toContain(spineFile);
  }
});

test('alias conflict detector names the twice-reached script and both referrers', () => {
  const manifest = {
    scripts: {
      'cheap': 'bun run --sequential --no-exit-on-error cheap-a dup-alias',
      'core': 'bun run --parallel --no-exit-on-error lane-a',
      'lane-a': 'bun run --sequential --no-exit-on-error dup-alias lane-leaf',
      'cheap-a': 'bun ./x/cheap-a.ts',
      'dup-alias': 'bun test ./x/dup.test.ts',
      'lane-leaf': 'bun ./x/lane-leaf.ts',
    },
  };
  const conflicts = findAliasConflicts(manifest.scripts, ['cheap', 'core']);
  expect(conflicts).toEqual([
    'dup-alias reached 2 times via cheap, lane-a',
  ]);
});

test('expansion honours --path-ignore-patterns on directory and explicit file args', () => {
  const tree: TreeAccess = {
    isFile: (entry) => entry === 't/explicit.test.ts',
    isDirectory: (entry) => entry === 't' || entry === 't/sub',
    listTestFiles: (dir) => (dir === 't' ? ['t/keep.test.ts', 't/skip.test.ts', 't/sub/deep.test.ts'] : []),
  };
  const scripts: Record<string, string> = {
    'ignored-eq': 'bun test --path-ignore-patterns=t/skip.test.ts --path-ignore-patterns=t/sub/** ./t',
    'ignored-spaced': 'bun test --path-ignore-patterns t/skip.test.ts ./t',
    'ignored-explicit': 'bun test --path-ignore-patterns=t/explicit.test.ts ./t/explicit.test.ts',
    'unfiltered': 'bun test ./t',
  };
  expect(expandScriptFiles(scripts, 'ignored-eq', tree)).toEqual(['t/keep.test.ts']);
  expect(expandScriptFiles(scripts, 'ignored-spaced', tree))
    .toEqual(['t/keep.test.ts', 't/sub/deep.test.ts']);
  expect(expandScriptFiles(scripts, 'ignored-explicit', tree)).toEqual([]);
  expect(expandScriptFiles(scripts, 'unfiltered', tree))
    .toEqual(['t/keep.test.ts', 't/skip.test.ts', 't/sub/deep.test.ts']);
});

test('file conflict detector names a file reached under two stage roots', () => {
  const manifest = {
    scripts: {
      'cheap': 'bun run --sequential --no-exit-on-error cheap-alias',
      'core': 'bun run --sequential --no-exit-on-error core-dir',
      'cheap-alias': 'bun test ./t/same.test.ts',
      'core-dir': 'bun test ./t/',
      'framework:verify': 'bun run cheap -- bun run core',
    },
  };
  const tree: TreeAccess = {
    isFile: (entry) => entry === 't/same.test.ts',
    isDirectory: (entry) => entry === 't',
    listTestFiles: (dir) => (dir === 't' ? ['t/same.test.ts'] : []),
  };
  expect(findConflicts(coreCoverage(manifest, 'framework:verify', tree)))
    .toEqual(['t/same.test.ts: cheap-alias, core-dir']);
});

test('conflict detector names the file and both covering scripts', () => {
  const manifest = {
    scripts: {
      'core': 'bun run --sequential --no-exit-on-error both-dir single-file',
      'both-dir': 'bun test ./t/',
      'single-file': 'bun test ./t/same.test.ts',
    },
  };
  const tree: TreeAccess = {
    isFile: (entry) => entry === 't/same.test.ts',
    isDirectory: (entry) => entry === 't',
    listTestFiles: (dir) => (dir === 't' ? ['t/same.test.ts'] : []),
  };
  expect(findConflicts(coreCoverage(manifest, 'core', tree))).toEqual(['t/same.test.ts: both-dir, single-file']);
});

test('expansion finds bun test after && and reports files a dropped script orphaned', () => {
  const baseManifest = {
    scripts: {
      'core': 'bun run --sequential mixed',
      'mixed': 'node ./t/run.ts --self-test && bun test ./t/keep.test.ts',
    },
  };
  const currentManifest = {
    scripts: {
      'core': 'bun run --sequential other',
      'other': 'node ./t/run.ts --self-test',
    },
  };
  const tree: TreeAccess = {
    isFile: (entry) => entry === 't/keep.test.ts',
    isDirectory: () => false,
    listTestFiles: () => [],
  };
  const baseFiles = new Set(coreCoverage(baseManifest, 'core', tree).keys());
  expect([...baseFiles]).toEqual(['t/keep.test.ts']);
  const currentFiles = new Set(coreCoverage(currentManifest, 'core', tree).keys());
  expect(findOrphaned(baseFiles, currentFiles)).toEqual(['t/keep.test.ts']);
});

test('a dropped base script is excused only when every file it runs is deleted', () => {
  const tree: TreeAccess = {
    isFile: (entry) => entry === 't/kept-runner.ts',
    isDirectory: () => false,
    listTestFiles: () => [],
  };
  expect(runsOnlyDeletedFiles('bun ./t/deleted-runner.ts', tree)).toBe(true);
  expect(runsOnlyDeletedFiles('bun ./t/kept-runner.ts', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('bun ./t/deleted-runner.ts && bun ./t/kept-runner.ts', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('bun run other-script', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('python3 ./t/deleted-runner.py', tree)).toBe(true);
  expect(runsOnlyDeletedFiles('python3 ./t/kept-runner.ts', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('python3 -I ./t/deleted-runner.py', tree)).toBe(true);
});

test('sequential no-exit-on-error run names every failing step and exits non-zero', () => {
  const root = fixtureRoot('verify-aliases-reporting-', {
    'framework:verify': 'bun run --sequential --no-exit-on-error ok-one bad-two ok-three bad-four',
    'ok-one': 'exit 0',
    'bad-two': 'exit 1',
    'ok-three': 'exit 0',
    'bad-four': 'exit 1'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', ['run', 'framework:verify'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'run with two failing steps should exit non-zero').not.toBe(0);
  expect(output, 'run output should name bad-two').toContain('bad-two');
  expect(output, 'run output should name bad-four').toContain('bad-four');
});

test('traversal reaches scripts inside --sequential and --parallel lists and their .claude leaf paths', () => {
  // On the base version this fails: collectFrameworkVerifyEvidence was not
  // exported, and the traversal captured "--sequential" as a script name
  // instead of the names listed after the flag.
  const root = fixtureRoot('verify-aliases-traversal-', {
    'framework:verify': 'bun run --sequential --no-exit-on-error seq-group par-group',
    'seq-group': 'bun run --sequential --no-exit-on-error seq-leaf',
    'par-group': 'bun run --parallel --no-exit-on-error par-leaf-a par-leaf-b',
    'seq-leaf': 'bun .claude/hooks/validation/seq-leaf.ts',
    'par-leaf-a': 'bun .claude/hooks/validation/par-leaf-a.ts',
    'par-leaf-b': 'bun .claude/skills/fixture-skill/scripts/par-leaf-b.ts'
  });
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as PackageManifest;

  const reachable = reachableScriptNames(manifest.scripts, 'framework:verify');
  for (const name of ['seq-group', 'par-group', 'seq-leaf', 'par-leaf-a', 'par-leaf-b']) {
    expect(reachable.has(name), `reachableScriptNames should include ${name}`).toBe(true);
  }

  const evidence = collectFrameworkVerifyEvidence(root);
  for (const evidencePath of [
    '.claude/hooks/validation/seq-leaf.ts',
    '.claude/hooks/validation/par-leaf-a.ts',
    '.claude/skills/fixture-skill/scripts/par-leaf-b.ts'
  ]) {
    expect(evidence.has(evidencePath), `evidence should include ${evidencePath}`).toBe(true);
  }
});

test('framework:verify stays wrapped by the root-state guard over the staged runner', () => {
  // Sentinel-change behavior is proven by the run-with-root-state-guard describe
  // in run-with-root-state-guard.test.ts; this asserts the guarded wrapper text.
  expect(
    script(current, 'framework:verify'),
    'framework:verify body'
  ).toBe(stagedVerifyBody);
});

test('a red cheap stage stops the staged verify run before core starts', () => {
  const root = fixtureRoot('verify-stages-cheap-red-', {
    'verify': `bun ${stageRunner} -- bun run cheap -- bun run core`,
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok cheap-bad-a cheap-bad-b',
    'core': 'bun run --sequential --no-exit-on-error core-ran',
    'cheap-ok': 'exit 0',
    'cheap-bad-a': 'exit 1',
    'cheap-bad-b': 'exit 1',
    'core-ran': 'bun -e "require(\'fs\').writeFileSync(\'core-ran.txt\',\'x\')"'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', ['run', 'verify'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'verify with a red cheap stage should exit non-zero').not.toBe(0);
  expect(output, 'run output should name cheap-bad-a').toContain('cheap-bad-a');
  expect(output, 'run output should name cheap-bad-b').toContain('cheap-bad-b');
  expect(output, 'cheap stage line should report exit code').toMatch(/verify-stage cheap wall_time=\S+s exit_code=1/);
  expect(output, 'core stage line should report not_run').toContain('verify-stage core not_run');
  expect(output, 'output should state core did not run').toContain('core did not run: cheap failed');
  expect(fs.existsSync(path.join(root, 'core-ran.txt')), 'core script should not have run').toBe(false);
});

test('a green cheap stage plus one red core lane runs every core lane and exits non-zero', () => {
  const root = fixtureRoot('verify-stages-core-red-', {
    'verify': `bun ${stageRunner} -- bun run cheap -- bun run core`,
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok',
    'core': 'bun run --sequential --no-exit-on-error core-a core-bad core-b',
    'cheap-ok': 'exit 0',
    'core-a': 'bun -e "require(\'fs\').writeFileSync(\'core-a.txt\',\'x\')"',
    'core-bad': 'exit 7',
    'core-b': 'bun -e "require(\'fs\').writeFileSync(\'core-b.txt\',\'x\')"'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', ['run', 'verify'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'verify with a red core lane should exit non-zero').toBe(7);
  expect(output, 'run output should name core-bad').toContain('core-bad');
  expect(output, 'cheap stage line should report success').toMatch(/verify-stage cheap wall_time=\S+s exit_code=0/);
  expect(output, 'core stage line should report exit code').toMatch(/verify-stage core wall_time=\S+s exit_code=7/);
  expect(fs.existsSync(path.join(root, 'core-a.txt')), 'core lane before the failure should have run').toBe(true);
  expect(fs.existsSync(path.join(root, 'core-b.txt')), 'core lane after the failure should have run').toBe(true);
});

test('a green staged verify run prints a wall time and exit code line per stage', () => {
  const root = fixtureRoot('verify-stages-green-', {
    'verify': `bun ${stageRunner} -- bun run cheap -- bun run core`,
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok',
    'core': 'bun run --sequential --no-exit-on-error core-ok',
    'cheap-ok': 'exit 0',
    'core-ok': 'exit 0'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', ['run', 'verify'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'green staged verify run status').toBe(0);
  expect(output, 'cheap stage line should report wall time and exit code').toMatch(/verify-stage cheap wall_time=\S+s exit_code=0/);
  expect(output, 'core stage line should report wall time and exit code').toMatch(/verify-stage core wall_time=\S+s exit_code=0/);
  expect(output, 'green run should print no not_run lines').not.toContain('not_run');
});

test('the staged verify runner rejects a command line with no stage groups', () => {
  const result: SpawnSyncReturns<string> = spawnSync('bun', [stageRunner], { encoding: 'utf8' });

  expect(result.status, 'no-stages wrapper status').toBe(1);
  expect(result.stderr, 'no-stages usage error').toContain('Usage: run-verify-stages.ts -- <command> [args...]');
});

test('framework:verify:core is parallel lanes with each script reached exactly once', () => {
  const laneRoots = directTokens(script(current, 'framework:verify:core'));

  const counts = new Map<string, string[]>();
  for (const root of laneRoots) {
    for (const name of reachableScriptNames(current.scripts, root)) {
      counts.set(name, [...(counts.get(name) ?? []), root]);
    }
  }
  const duplicated = [...counts.entries()]
    .filter(([, roots]) => roots.length > 1)
    .map(([name, roots]) => `${name} via ${roots.join(', ')}`);
  expect(duplicated, 'scripts reached from two lanes').toEqual([]);

  const union = new Set([...counts.keys(), 'framework:verify:core']);
  const coreClosure = reachableScriptNames(current.scripts, 'framework:verify:core');
  expect([...union].sort(), 'lane union plus core').toEqual([...coreClosure].sort());
});

test('parallel no-exit-on-error run names every failing lane script and exits non-zero', () => {
  const root = fixtureRoot('verify-aliases-parallel-', {
    'par-verify': 'bun run --parallel --no-exit-on-error lane-a lane-b',
    'lane-a': 'bun run --sequential --no-exit-on-error a-ok-before a-bad a-ok-after',
    'lane-b': 'bun run --sequential --no-exit-on-error b-ok-before b-bad b-ok-after',
    'a-ok-before': 'exit 0',
    'a-bad': 'exit 1',
    'a-ok-after': 'exit 0',
    'b-ok-before': 'exit 0',
    'b-bad': 'exit 1',
    'b-ok-after': 'exit 0'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', ['run', 'par-verify'], { cwd: root, encoding: 'utf8' });
  const output = result.stdout + result.stderr;

  expect(result.status, 'run with two failing lanes should exit non-zero').not.toBe(0);
  expect(output, 'run output should name a-bad').toContain('a-bad');
  expect(output, 'run output should name b-bad').toContain('b-bad');
  expect(output, 'lane-a should run a-ok-after').toContain('a-ok-after');
  expect(output, 'lane-b should run b-ok-after').toContain('b-ok-after');
});

test('test:meta-content-coverage is a direct core member reached from no rest lane', () => {
  const coreTokens = directTokens(script(current, 'framework:verify:core'));
  expect(
    coreTokens.filter((m) => m === 'test:meta-content-coverage').length,
    'test:meta-content-coverage direct core membership'
  ).toBe(1);
  const restLanes = coreTokens.filter((name) => name.startsWith('framework:verify:rest'));
  const holders = restLanes.filter((lane) =>
    directTokens(script(current, lane)).includes('test:meta-content-coverage'));
  expect(holders, 'rest lanes reaching test:meta-content-coverage').toEqual([]);
});

test('the rest lanes are four sequential core members with disjoint members', () => {
  // rest-lanes: rest-a's sequential items split into rest-a + rest-d and
  // test:variant-parity leaves rest-b; the lane holding
  // test:backlink-promotion-map keeps the rest-b name.
  const coreTokens = directTokens(script(current, 'framework:verify:core'));
  const restLanes = coreTokens.filter((name) => name.startsWith('framework:verify:rest'));
  expect(restLanes, 'four rest lanes in core').toEqual([
    'framework:verify:rest-a',
    'framework:verify:rest-b',
    'framework:verify:rest-c',
    'framework:verify:rest-d',
  ]);
  const memberSets = restLanes.map((lane) => directTokens(script(current, lane)));
  restLanes.forEach((lane, index) => {
    expect(script(current, lane), `${lane} runner`)
      .toStartWith('bun run --sequential --no-exit-on-error ');
    for (const member of memberSets[index]) {
      const holders = restLanes.filter((_, other) => memberSets[other].includes(member));
      expect(holders, `${member} reached from more than one rest lane`).toEqual([lane]);
    }
  });
  // dedup-guard: the rest-b membership pin for test:backlink-promotion-map
  // was superseded by the once-across-cheap+core property (it moved to cheap
  // only); the variant-parity absence pin stays for verify-lanes-rebalance.
  const restB = memberSets[restLanes.indexOf('framework:verify:rest-b')];
  expect(restB, 'framework:verify:rest-b no longer holds test:variant-parity')
    .not.toContain('test:variant-parity');
});

test('the verify lane namespace is exactly the pinned script names', () => {
  const names = Object.keys(current.scripts)
    .filter((name) => name.startsWith('framework:verify'))
    .sort();
  expect(names, 'framework:verify* script names').toEqual([
    'framework:verify',
    'framework:verify:cheap',
    'framework:verify:core',
    'framework:verify:rest-a',
    'framework:verify:rest-b',
    'framework:verify:rest-c',
    'framework:verify:rest-d',
  ]);
});

test('emdash-kit unit and e2e stay in one lane in order', () => {
  const laneRoots = directTokens(script(current, 'framework:verify:core'));
  const restLanes = laneRoots.filter((name) => name.startsWith('framework:verify:rest'));
  const lanesWith = (member: string): string[] => restLanes.filter((lane) =>
    directTokens(script(current, lane)).includes(member));
  expect(lanesWith('test:emdash-kit'), 'lanes holding test:emdash-kit').toHaveLength(1);
  expect(lanesWith('test:e2e:emdash-kit'), 'lanes holding test:e2e:emdash-kit')
    .toEqual(lanesWith('test:emdash-kit'));
  const restDirect = directTokens(script(current, lanesWith('test:emdash-kit')[0]));
  const kitIndex = restDirect.indexOf('test:emdash-kit');
  const e2eIndex = restDirect.indexOf('test:e2e:emdash-kit');
  expect(kitIndex < e2eIndex, 'unit before e2e').toBe(true);

  const segments = script(current, 'test:emdash-kit').split('&&');
  const installIndex = segments.findIndex((segment) => segment.includes('bun install'));
  const unitIndex = segments.findIndex((segment) => segment.includes('bun test'));
  expect(installIndex, 'fixture installs belong to the tests').toBe(-1);
  expect(unitIndex, 'unit command present').not.toBe(-1);
});

});
