import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { collectFrameworkVerifyEvidence, reachableScriptNames } from '../../workflow/scripts/contracts-verify';
import { afterAll, describe, expect, test } from 'bun:test';
import ts from 'typescript';

const sourceRoot = path.resolve(__dirname, '../../..');
const akrogonBase = process.env.AKROGON_BASE ?? 'HEAD';
const guardCommand = 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --';
const stageRunner = path.join(sourceRoot, '.claude', 'hooks', 'scripts', 'run-verify-stages.ts');
const spacedHolder = fs.mkdtempSync(path.join(os.tmpdir(), 'spaced checkout '));
fs.symlinkSync(sourceRoot, path.join(spacedHolder, 'checkout'));
const spacedRunner = path.join(spacedHolder, 'checkout', path.relative(sourceRoot, stageRunner));
const stagedRunnerInvocation = 'bun .claude/hooks/scripts/run-verify-stages.ts';

interface PackageManifest {
  scripts: Record<string, string>;
}

const cleanupPaths: string[] = [spacedHolder];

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

interface TscConfig {
  include?: string[];
  exclude?: string[];
}

function configAt(ref: string, configPath: string): TscConfig {
  const show = ref === 'worktree'
    ? { status: 0, stdout: fs.readFileSync(path.join(sourceRoot, configPath), 'utf8'), stderr: '' }
    : spawnSync('git', ['show', `${ref}:${configPath}`], { cwd: sourceRoot, encoding: 'utf8' });
  if (show.status !== 0) {
    throw new Error(`git show ${ref}:${configPath} failed: ${show.stderr}`);
  }
  return JSON.parse(show.stdout) as TscConfig;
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
  readFile?(entry: string): string;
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
  // Each file gets a fresh global: --isolate, or --parallel (implies isolate)
  // unless --no-isolate turns it off.
  isolated: boolean;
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
    const args = tokens.slice(start + 2);
    const invocation: BunTestInvocation = {
      paths: [],
      ignorePatterns: [],
      isolated: !args.includes('--no-isolate')
        && args.some((arg) => arg === '--isolate' || arg === '--parallel' || arg.startsWith('--parallel=')),
    };
    for (let index = start + 2; index < tokens.length; index += 1) {
      const token = tokens[index];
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

const leadTriggerRunner: string = '.claude/skills/dev-build-astro/test/lead-trigger/run.js';
const mpaNavigationRunner: string = '.claude/skills/dev-build-astro/test/mpa-navigation/run.js';

// Runners that launch playwright inside a verify step but never name their
// specs in package.json: each declares a literal array (PROJECTS objects or
// SPECS strings) the coverage map expands instead.
const specRunners: Map<string, string> = new Map([
  [leadTriggerRunner, 'PROJECTS'],
  [mpaNavigationRunner, 'SPECS'],
]);

function runnerProjectSpecs(runner: string, arrayName: string, tree: TreeAccess): string[] {
  if (tree.readFile === undefined) return [];
  let sourceText: string;
  try {
    sourceText = tree.readFile(runner);
  } catch {
    // A base tree without this runner declares no specs through it.
    return [];
  }
  const source: ts.SourceFile = ts.createSourceFile(
    runner, sourceText, ts.ScriptTarget.Latest, true,
  );
  const projects: ts.VariableDeclaration | undefined = source.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .find((declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === arrayName);
  if (projects === undefined) {
    // A base revision of a runner that predates the declaration contributes
    // no specs; its files read as uncovered there, which is what they were.
    return [];
  }
  if (projects.initializer === undefined || !ts.isArrayLiteralExpression(projects.initializer)) {
    throw new Error(`${runner}: expected a ${arrayName} array`);
  }
  return projects.initializer.elements.map((project): string => {
    let specText: string;
    if (ts.isObjectLiteralExpression(project)) {
      const spec: ts.PropertyAssignment | undefined = project.properties
        .filter(ts.isPropertyAssignment)
        .find((property) => ts.isIdentifier(property.name) && property.name.text === 'spec');
      if (spec === undefined || !ts.isStringLiteral(spec.initializer)) {
        throw new Error(`${runner}: expected a literal project spec`);
      }
      specText = spec.initializer.text;
    } else if (ts.isStringLiteral(project)) {
      specText = project.text;
    } else {
      throw new Error(`${runner}: expected a project object or spec string`);
    }
    return path.posix.join(path.posix.dirname(runner), specText);
  });
}

function expandScriptFiles(scripts: Record<string, string>, name: string, tree: TreeAccess): string[] {
  const body = scripts[name];
  if (typeof body !== 'string') return [];
  const files = new Set<string>();
  for (const segment of body.split('&&')) {
    const tokens = segment.trim().split(/\s+/);
    const nodeIndex = tokens.indexOf('node');
    if (nodeIndex !== -1) {
      const declaration = specRunners.get(normalizeTestArg(tokens[nodeIndex + 1] ?? ''));
      if (declaration !== undefined) {
        for (const specFile of runnerProjectSpecs(tokens[nodeIndex + 1], declaration, tree)) {
          files.add(specFile);
        }
      }
    }
  }
  for (const invocation of bunTestInvocations(body)) {
    for (const arg of invocation.paths) {
      if (arg.startsWith('.') && !arg.startsWith('./')) {
        throw new Error(`Bare dot-path bun test arg in ${name}: refusing to expand ${arg} silently`);
      }
      const entry = normalizeTestArg(arg);
      if (entry === '') {
        throw new Error(`Whole-repo bun test arg in ${name}: refusing to expand silently`);
      }
      if (ignoredByPatterns(entry, invocation.ignorePatterns)) continue;
      if (tree.isFile(entry)) {
        files.add(entry);
      } else if (tree.isDirectory(entry)) {
        for (const file of tree.listTestFiles(entry)) {
          if (!ignoredByPatterns(file, invocation.ignorePatterns)) files.add(file);
        }
      }
      // Anything else is a name filter or flag value, not a path.
    }
  }
  return [...files].sort();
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
    readFile: (entry: string): string => fs.readFileSync(path.join(root, entry), 'utf8'),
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
    readFile(entry: string): string {
      const result: SpawnSyncReturns<string> = spawnSync('git', ['show', `${ref}:${entry}`], { cwd: root, encoding: 'utf8' });
      if (result.status !== 0) throw new Error(`git show ${ref}:${entry} failed: ${result.stderr}`);
      return result.stdout;
    },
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

// Repo file targets a script body names: `.claude/` or `integrations/`
// paths with an optional `./` prefix, anywhere in the body including inside
// `sh -c` quoting (playwright bodies name their spec and config bare inside
// the quoted command). The lookbehind stops `$out`-style concatenations.
// Generic paths outside the two roots are not matched: no verify script
// runs files there, and under-matching only ever denies an excuse.
function scriptFileTargets(body: string): string[] {
  const matches = body.match(/(?<![\w$])(?:\.\/)?(?:\.claude|integrations)\/[\w.\-/]+/g) ?? [];
  return [...new Set(matches.map((match) => normalizeTestArg(match)))].sort();
}

// A base script whose every file target is gone from the worktree was
// retired together with its files, not dropped from the verify closure.
function runsOnlyDeletedFiles(body: string, tree: TreeAccess): boolean {
  const targets = scriptFileTargets(body);
  return targets.length > 0 && targets.every((target) => !tree.isFile(target) && !tree.isDirectory(target));
}

// A script excused from the verify closure on demand: its definition stays
// invocable in package.json while every file it runs is on the on-demand list.
function onDemandExcused(currentManifest: PackageManifest, name: string, onDemandList: Set<string>): boolean {
  const body = currentManifest.scripts[name];
  if (body === undefined) return false;
  const targets = scriptFileTargets(body);
  return targets.length > 0 && targets.every((target) => onDemandList.has(target));
}

// A script reduced to `true` (heavy-out: a runner whose work all moved onto
// the on-demand list) is excused when every file target its base body named
// is on the on-demand list or gone from the tree. A base body that never
// named a file keeps its ordinary judgment.
function trueBodyExcused(
  baseManifest: PackageManifest,
  currentManifest: PackageManifest,
  name: string,
  tree: TreeAccess,
  onDemandList: Set<string>,
): boolean {
  if ((currentManifest.scripts[name] ?? '').trim() !== 'true') return false;
  if (!(name in baseManifest.scripts)) return false;
  const targets = scriptFileTargets(baseManifest.scripts[name]);
  return targets.length > 0 && targets.every((target) => onDemandList.has(target) || !tree.isFile(target));
}

// The on-demand list holds repo-relative file paths run outside
// framework:verify, one per line; blank lines and # comment lines are ignored.
function readOnDemandList(root: string): string[] {
  const listPath = path.join(root, '.claude', 'hooks', 'tests', 'verify-on-demand.txt');
  if (!fs.existsSync(listPath)) return [];
  return fs.readFileSync(listPath, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
}

// A base tsc step an approved leaf retired is exempt when the whole-tree
// skills:typecheck project is still a framework:verify step and the
// tsconfig it runs includes every surviving file the retired step named,
// so a script list or a narrowed include still surfaces as a missing name.
function skillsTypecheckInClosure(manifest: PackageManifest, closureRoot: string): boolean {
  return (manifest.scripts['skills:typecheck'] ?? '') === 'tsc --noEmit -p tsconfig.skills.json'
    && effectiveSteps(manifest, closureRoot).has('skills:typecheck');
}

function tscFileArgs(body: string): string[] {
  return body
    .split('&&')
    .map((segment) => segment.trim().split(/\s+/))
    .filter((tokens) => tokens[0] === 'tsc')
    .flatMap((tokens) => tokens.slice(1))
    .filter((token) => !token.startsWith('-') && token.includes('/'))
    .map((token) => normalizeTestArg(token));
}

function retiredUnderSkillsTypecheck(
  baseManifest: PackageManifest,
  name: string,
  currentManifest: PackageManifest,
  closureRoot: string,
  tree: TreeAccess,
): boolean {
  if (name === 'skills:typecheck' || !skillsTypecheckInClosure(currentManifest, closureRoot)) return false;
  const targets = tscFileArgs(script(baseManifest, name)).filter((target) => tree.isFile(target));
  if (targets.length === 0) return false;
  const tsconfig = JSON.parse(
    fs.readFileSync(path.join(sourceRoot, 'tsconfig.skills.json'), 'utf8'),
  ) as { include?: string[] };
  const includes = tsconfig.include ?? [];
  return targets.every((target) => includes.some((pattern) => new Bun.Glob(pattern).match(target)));
}

// The -p/--project value of a tsc segment, both `-p cfg` and `-p=cfg`
// forms; undefined when the body runs no tsc -p segment.
function tscProjectConfigArg(body: string): string | undefined {
  for (const segment of body.split('&&')) {
    const tokens = segment.trim().split(/\s+/).filter((token) => token !== '');
    if (tokens[0] !== 'tsc') continue;
    for (let index = 1; index < tokens.length; index += 1) {
      const token = tokens[index];
      if (token === '-p' || token === '--project') return tokens[index + 1];
      if (token.startsWith('-p=')) return token.slice('-p='.length);
      if (token.startsWith('--project=')) return token.slice('--project='.length);
    }
  }
  return undefined;
}

// tsconfig program membership over a file list: an include pattern without
// glob magic names a directory (equivalent to a `/**/*` suffix) except a
// literal .ts path kept verbatim; exclude drops by the same matching and
// only .ts/.d.ts entries belong to the program.
function tscProgramFiles(config: TscConfig, files: string[]): Set<string> {
  const matches = (pattern: string, file: string): boolean =>
    file === pattern || file.startsWith(`${pattern}/`) || new Bun.Glob(pattern).match(file);
  const program = new Set<string>();
  for (const file of files) {
    if (!file.endsWith('.ts')) continue;
    if (!(config.include ?? []).some((pattern) => matches(pattern, file))) continue;
    if ((config.exclude ?? []).some((pattern) => matches(pattern, file))) continue;
    program.add(file);
  }
  return program;
}

// Deleted files need no surviving coverage; an all-deleted retired set is the
// runsOnlyDeletedFiles case, not a program retirement.
function retiredCoveredBySurvivor(
  retired: Set<string>,
  survivor: Set<string>,
  stillThere: (file: string) => boolean,
): boolean {
  const kept = [...retired].filter((file) => stillThere(file));
  return kept.length > 0 && kept.every((file) => survivor.has(file));
}

// A base tsc -p step is excused when its config file was deleted with the
// step (a kept config is an ordinary removal, not a program retirement), the
// retired program is expanded from the base tree, and the union of surviving
// framework:verify tsc -p programs covers every retired-program file that
// still exists in the worktree.
function retiredUnderSurvivingTscProject(
  baseManifest: PackageManifest,
  name: string,
  currentManifest: PackageManifest,
  closureRoot: string,
  tree: TreeAccess,
  baseTreeAccess: TreeAccess,
  baseFiles: string[],
): boolean {
  if (name in currentManifest.scripts) return false;
  const configArg = tscProjectConfigArg(script(baseManifest, name));
  if (configArg === undefined) return false;
  const configPath = normalizeTestArg(configArg);
  if (tree.isFile(configPath)) return false;
  const retired = tscProgramFiles(
    configAt(akrogonBase, configPath),
    baseFiles.filter((file) => baseTreeAccess.isFile(file)),
  );
  const steps = effectiveSteps(currentManifest, closureRoot);
  const survivor = new Set<string>();
  for (const [stepName, body] of Object.entries(currentManifest.scripts)) {
    const survivorConfig = tscProjectConfigArg(body);
    if (survivorConfig === undefined || !steps.has(stepName)) continue;
    for (const file of tscProgramFiles(configAt('worktree', normalizeTestArg(survivorConfig)), baseFiles)) {
      survivor.add(file);
    }
  }
  return retiredCoveredBySurvivor(retired, survivor, (file) => tree.isFile(file));
}

function coreCoverage(manifest: PackageManifest, coreRoot: string, tree: TreeAccess): Map<string, string[]> {
  const coverage = new Map<string, string[]>();
  for (const name of effectiveSteps(manifest, coreRoot)) {
    for (const file of expandScriptFiles(manifest.scripts, name, tree)) {
      const covering = coverage.get(file) ?? [];
      if (!covering.includes(name)) covering.push(name);
      coverage.set(file, covering);
    }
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

function findOrphaned(baseFiles: Set<string>, currentFiles: Set<string>): string[] {
  return [...baseFiles].filter((file) => !currentFiles.has(file)).sort();
}

function listTrackedFiles(root: string): string[] {
  const listed = spawnSync('git', ['ls-files'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (listed.status !== 0) {
    throw new Error(`git ls-files failed: ${listed.stderr}`);
  }
  return listed.stdout.split('\n').filter((line) => line !== '');
}

// Test files tracked in the worktree, absent at the base and reached by no
// framework:verify step — the never-wired class issue #447 shipped. A null
// base means AKROGON_BASE was unset: a plain run stays a no-op, the guard
// only binds where akrogon pins a merge base.
function unwiredNewTests(
  candidates: string[],
  base: TreeAccess | null,
  coverage: Map<string, string[]>,
  allowedOrphans: Set<string>,
): string[] {
  if (base === null) return [];
  return candidates
    .filter((entry) =>
      (entry.startsWith('.claude/') || entry.startsWith('integrations/'))
      && isTestFileName(entry)
      && !base.isFile(entry)
      && !coverage.has(entry)
      && !allowedOrphans.has(entry))
    .sort();
}

describe('verify-aliases', () => {

const current = manifestAt('worktree');
const base = manifestAt(akrogonBase);

test('hooks:selftest is a direct framework:verify:core member reached exactly once', () => {
  // selftest-in-core: selftest moved out of the retired framework:verify:fast
  // stage into core's parallel set; cheap alone stays the stage before core.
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
    script(current, 'framework:verify').includes('framework:verify:fast'),
    'no framework:verify:fast stage remains'
  ).toBe(false);
});

test('test:schema-version-bumps is reached exactly once in the framework:verify closure', () => {
  // verify-pin-unlock: the pin holds only while the script is wired; absence
  // is the missingNames check's case, so a deletion or an on-demand move of
  // the script does not fail here.
  if (!effectiveSteps(current, 'framework:verify').has('test:schema-version-bumps')) return;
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
  const baseTreeAccess = baseTree(sourceRoot, akrogonBase);
  const baseCoverage = coreCoverage(base, 'framework:verify', baseTreeAccess);
  const baseFiles = listTrackedFiles(sourceRoot);
  const tree = worktreeTree(sourceRoot);
  const currentCoverage = coreCoverage(current, 'framework:verify', tree);
  // Files deliberately removed from merge coverage by a leaf brief live on
  // the on-demand list; each entry names the leaf that took it out and stays
  // until the file returns or is deleted.
  const allowedOrphans = new Set(readOnDemandList(sourceRoot));
  const orphaned = findOrphaned(new Set([...baseCoverage.keys()].filter((file) => tree.isFile(file) && !allowedOrphans.has(file))), new Set(currentCoverage.keys()));

  const unwired = unwiredNewTests(
    baseFiles,
    process.env.AKROGON_BASE === undefined ? null : baseTreeAccess,
    currentCoverage,
    allowedOrphans,
  );

  const fileCoveredScripts = new Set<string>();
  for (const scripts of baseCoverage.values()) {
    for (const name of scripts) fileCoveredScripts.add(name);
  }
  const missingNames: string[] = [];
  for (const name of effectiveSteps(base, 'framework:verify')) {
    if (fileCoveredScripts.has(name)) continue;
    if (!(name in current.scripts)) {
      if (!runsOnlyDeletedFiles(script(base, name), tree)
        && !retiredUnderSkillsTypecheck(base, name, current, 'framework:verify', tree)
        && !retiredUnderSurvivingTscProject(base, name, current, 'framework:verify', tree, baseTreeAccess, baseFiles)) missingNames.push(name);
    } else if (isCompositionAlias(script(current, name))) {
      missingNames.push(...[...effectiveSteps(current, name)].filter((step) => !reached.has(step) && !onDemandExcused(current, step, allowedOrphans) && !trueBodyExcused(base, current, step, tree, allowedOrphans)));
    } else if (!reached.has(name) && !onDemandExcused(current, name, allowedOrphans) && !trueBodyExcused(base, current, name, tree, allowedOrphans)) {
      missingNames.push(name);
    }
  }
  // heavy-out review F5: the loop above skips every script that covered
  // files at base, so a `true` line whose base files are neither listed nor
  // deleted never reaches its branches. Judge every verify step whose body
  // collapsed to `true` directly: without the excuse the line is a silent
  // drop of the work the base body ran.
  for (const stepName of effectiveSteps(base, 'framework:verify')) {
    if (!reached.has(stepName)) continue;
    // a step already true at base was judged when it was introduced; on a
    // release consumer base is the release commit itself, where every
    // heavy-out true line reads as unchanged rather than as a regression.
    if (script(base, stepName).trim() === 'true') continue;
    if (script(current, stepName).trim() === 'true'
      && !trueBodyExcused(base, current, stepName, tree, allowedOrphans)) {
      missingNames.push(`${stepName} (true while reached)`);
    }
  }

  expect(
    { missingCheap, orphaned, missingNames, unwired },
    'fast steps, base verify test files, base verify script names and new unwired test files in framework:verify'
  ).toEqual({ missingCheap: [], orphaned: [], missingNames: [], unwired: [] });
});

test('each top-level shared-libraries test file is run by exactly one package script', () => {
  // library-tests-wired criterion 2: the framework:verify coverage map only
  // reaches files a verify step runs, so an unwired or twice-wired library
  // test is invisible to it. Count every package.json script's bun test
  // coverage instead: exactly one script per top-level file.
  const libDir = '.claude/skills/_shared/libraries';
  const tree = worktreeTree(sourceRoot);
  const topLevel = fs
    .readdirSync(path.join(sourceRoot, libDir))
    .filter((entry) => isTestFileName(entry))
    .map((entry) => `${libDir}/${entry}`)
    .sort();
  expect(topLevel.length, 'top-level shared-libraries test files found').toBeGreaterThan(0);
  const counts = new Map<string, string[]>();
  for (const name of Object.keys(current.scripts)) {
    for (const file of expandScriptFiles(current.scripts, name, tree)) {
      counts.set(file, [...(counts.get(file) ?? []), name]);
    }
  }
  // heavy-out: files on the on-demand list deliberately run in no package
  // script; they are exempt here because the closure case already requires
  // them off every framework:verify step.
  const onDemand = new Set(readOnDemandList(sourceRoot));
  const wrong = topLevel
    .map((file) => `${file}: ${(counts.get(file) ?? []).join(', ') || 'none'}`)
    .filter((line) => !onDemand.has(line.split(':')[0]) && (counts.get(line.split(':')[0]) ?? []).length !== 1);
  expect(wrong, 'library test files not run by exactly one script').toEqual([]);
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
  expect(expandScriptFiles(current.scripts, 'hooks:selftest', tree), 'hooks:selftest expanded files')
    .not.toContain(spineFile);
});

test('wiring checks run under test:wiring-checks in cheap and hooks core, not hooks:selftest', () => {
  // wiring-checks-cheap: the wiring checks move from hooks:selftest into one
  // cheap alias so a wiring mistake fails inside the cheap stage. Only
  // verify-aliases.test.ts is pinned here: the other wiring files may be
  // deleted by audit leaves without this case turning red (verify-pin-unlock).
  const wiringFile = '.claude/hooks/tests/verify-aliases.test.ts';
  const tree = worktreeTree(sourceRoot);
  expect(expandScriptFiles(current.scripts, 'test:wiring-checks', tree), 'test:wiring-checks expanded files')
    .toContain(wiringFile);
  expect(directTokens(script(current, 'framework:verify:cheap')), 'framework:verify:cheap direct members')
    .toContain('test:wiring-checks');
  expect(directTokens(script(current, 'hooks:verify:core')), 'hooks:verify:core direct members')
    .toContain('test:wiring-checks');
  const selftestFiles = expandScriptFiles(current.scripts, 'hooks:selftest', tree);
  expect(selftestFiles, 'hooks:selftest must not cover the wiring file').not.toContain(wiringFile);
});

test('wiring checks keep the hook selftest timeout', () => {
  expect(script(current, 'test:wiring-checks').split(/\s+/)).toContain('--timeout=30000');
});

test('framework:verify attributes the registered Formspark browser spec to lead-trigger', () => {
  // verify-pin-unlock: asserts only while the spec file exists and
  // test:lead-trigger is wired in the verify closure; a leaf deleting the
  // spec or moving the script onto the on-demand list does not fail here,
  // while a wired script that loses the spec still does.
  const spec: string = '.claude/skills/dev-build-astro/test/lead-trigger/e2e/formspark-wired.spec.ts';
  if (!worktreeTree(sourceRoot).isFile(spec)) return;
  if (new Set(readOnDemandList(sourceRoot)).has(spec)) return;
  if (!reachableScriptNames(current.scripts, 'framework:verify').has('test:lead-trigger')) return;
  const coverage: Map<string, string[]> = coreCoverage(current, 'framework:verify', worktreeTree(sourceRoot));
  expect(coverage.get(spec)).toEqual(['test:lead-trigger']);
});

test('a tracked test file new since the base and run by no verify step is named unless listed', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-aliases-unwired-'));
  cleanupPaths.push(root);
  const git = (args: string[]): SpawnSyncReturns<string> =>
    spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  for (const entry of [
    '.claude/x/old.test.ts',
    '.claude/x/listed.spec.ts',
    'integrations/new.test.ts',
    'packages/out.test.ts',
    'docs/notes.test.ts',
  ]) {
    fs.mkdirSync(path.dirname(path.join(root, entry)), { recursive: true });
    fs.writeFileSync(path.join(root, entry), 'x', 'utf8');
  }
  git(['init', '-q', '-b', 'main']);
  git(['add', '.claude/x/old.test.ts', 'docs/notes.test.ts', 'packages/out.test.ts']);
  expect(git(['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'base']).status, 'base commit').toBe(0);  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({
    scripts: { 'framework:verify': 'bun run --sequential --no-exit-on-error lane', 'lane': 'bun test ./packages/out.test.ts' },
  }), 'utf8');
  expect(git(['add', '.claude/x/listed.spec.ts', 'integrations/new.test.ts']).status, 'tracked new test files').toBe(0);
  // New but never added is untracked and stays invisible to the guard.
  fs.writeFileSync(path.join(root, '.claude/x/untracked.test.ts'), 'x', 'utf8');

  const base = baseTree(root, 'HEAD');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as PackageManifest;
  const coverage = coreCoverage(manifest, 'framework:verify', worktreeTree(root));
  const candidates = listTrackedFiles(root);
  expect(candidates, 'untracked file invisible to git ls-files').not.toContain('.claude/x/untracked.test.ts');

  expect(unwiredNewTests(candidates, base, coverage, new Set<string>()))
    .toEqual(['.claude/x/listed.spec.ts', 'integrations/new.test.ts']);
  expect(unwiredNewTests(candidates, base, coverage, new Set(['.claude/x/listed.spec.ts'])))
    .toEqual(['integrations/new.test.ts']);
  expect(unwiredNewTests(candidates, null, coverage, new Set<string>()), 'no base: no-op').toEqual([]);
});

test('the on-demand list holds file paths that exist in the tree', () => {
  // verify-pin-unlock criterion 5: a path the tree does not have is a stale
  // or wrong entry; the check names every offending entry.
  const tree = worktreeTree(sourceRoot);
  const missing = readOnDemandList(sourceRoot).filter((entry) => !tree.isFile(entry));
  expect(missing, 'on-demand entries that are not files in the tree').toEqual([]);
});

test('no framework:verify step names an on-demand file outside an ignore pattern', () => {
  // heavy-out criterion 2: the on-demand list is files and runners taken out
  // of the merge run, so no script framework:verify reaches may run one.
  // --path-ignore-patterns values are exempt: naming the file there is how a
  // directory run keeps it out. The orphaned/unwired cases cover bun test
  // files; this covers runner files a script body names directly or inside a
  // chained or quoted command, which coverage expansion never sees.
  const onDemandList = new Set(readOnDemandList(sourceRoot));
  const violations: string[] = [];
  const tree = worktreeTree(sourceRoot);
  for (const stepName of effectiveSteps(current, 'framework:verify')) {
    const body = script(current, stepName);
    const ignored = bunTestInvocations(body).flatMap((invocation) => invocation.ignorePatterns);
    for (const target of scriptFileTargets(body)) {
      if (!onDemandList.has(target)) continue;
      if (ignoredByPatterns(target, ignored)) continue;
      violations.push(`${stepName}: ${target}`);
    }
    // Directory coverage: an on-demand test file a bun test directory arg
    // expands to runs unless an ignore pattern names it; the scriptFileTargets
    // scan above never sees it because the body only carries the flag.
    for (const file of expandScriptFiles(current.scripts, stepName, tree)) {
      if (!onDemandList.has(file)) continue;
      violations.push(`${stepName}: ${file} (directory run)`);
    }
  }
  expect(violations, 'on-demand files named by a framework:verify step outside an ignore pattern').toEqual([]);
});

test('a script set to true is excused only when every base file it ran is on the on-demand list or gone', () => {
  // heavy-out criterion 2: a runner whose work all moved onto the on-demand
  // list keeps an invocable `true` line without tripping missingNames; a
  // file it ran at base that is neither listed nor deleted denies the
  // excuse, so dropping a runner silently still fails.
  const base = {
    scripts: {
      'runner-moved': 'bun ./.claude/t/heavy-runner.ts',
      'runner-partial': 'bun ./.claude/t/heavy-runner.ts && bun test ./.claude/t/kept.test.ts',
      'runner-shapeless': 'bun run other-step',
    },
  } as PackageManifest;
  const excused = {
    scripts: {
      'runner-moved': 'true',
      'runner-partial': 'true',
      'runner-shapeless': 'true',
      'runner-still-running': 'bun ./.claude/t/heavy-runner.ts',
      'runner-new': 'true',
    },
  } as PackageManifest;
  const tree: TreeAccess = {
    isFile: (entry) => entry !== '.claude/t/deleted-runner.ts',
    isDirectory: () => false,
    listTestFiles: () => [],
  };
  const onDemand = new Set(['.claude/t/heavy-runner.ts', '.claude/t/deleted-runner.ts']);
  expect(trueBodyExcused(base, excused, 'runner-moved', tree, onDemand)).toBe(true);
  expect(trueBodyExcused(base, excused, 'runner-partial', tree, onDemand)).toBe(false);
  expect(trueBodyExcused(base, excused, 'runner-shapeless', tree, onDemand)).toBe(false);
  expect(trueBodyExcused(base, excused, 'runner-still-running', tree, onDemand)).toBe(false);
  expect(trueBodyExcused(base, excused, 'runner-new', tree, onDemand)).toBe(false);
  const deleted = {
    scripts: { 'runner-deleted': 'node ./.claude/t/deleted-runner.js' },
  } as PackageManifest;
  const deletedNow = { scripts: { 'runner-deleted': 'true' } } as PackageManifest;
  const treeGone: TreeAccess = {
    isFile: () => false,
    isDirectory: () => false,
    listTestFiles: () => [],
  };
  expect(trueBodyExcused(deleted, deletedNow, 'runner-deleted', treeGone, new Set())).toBe(true);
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

test('isolation is judged per bun test invocation, wrapped or chained', () => {
  const isolated = (body: string): boolean[] => bunTestInvocations(body).map((invocation) => invocation.isolated);
  expect(isolated('bun test ./t')).toEqual([false]);
  expect(isolated('bun test --timeout=30000 --isolate ./t')).toEqual([true]);
  expect(isolated('bun guard.ts -- -- bun test --isolate ./t')).toEqual([true]);
  expect(isolated('bun test --isolate ./a && bun prep.ts && bun test ./b')).toEqual([true, false]);
  expect(isolated('bun test --parallel=4 ./t')).toEqual([true]);
  expect(isolated('bun test --parallel=2 --no-isolate ./t')).toEqual([false]);
});

test('every package script bun test invocation runs each file in a fresh global', () => {
  const unisolated = Object.entries(current.scripts)
    .filter(([, body]) => bunTestInvocations(body).some((invocation) => !invocation.isolated))
    .map(([name]) => name);
  expect(unisolated, 'scripts with a bun test call lacking --isolate').toEqual([]);
});

test('a bare dot-directory bun test arg is refused naming script and arg', () => {
  // Bun reads a bare dot-path arg as a name filter: alone it exits 1, in a
  // mixed command it silently skips the file. normalizeTestArg strips ./,
  // so the coverage check must refuse the raw form instead of expanding it.
  // The broken bodies are built from `bare` so the criterion-2 report grep
  // finds no bare-dot instruction literal inside this file.
  const bare = '.claude/x.test.ts';
  const tree: TreeAccess = {
    isFile: (entry) => entry === '.claude/x.test.ts' || entry === 'vis/v.test.ts',
    isDirectory: () => false,
    listTestFiles: () => [],
  };
  const scripts: Record<string, string> = {
    'lane-broken': `bun test ${bare} vis/v.test.ts`,
    'lane-broken-second': `bun test vis/v.test.ts ${bare}`,
    'lane-broken-flagged': `bun test --timeout=30000 ${bare}`,
    'lane-good': `bun test ./.claude/x.test.ts vis/v.test.ts name-filter-word`,
  };
  expect(() => expandScriptFiles(scripts, 'lane-broken', tree)).toThrow('lane-broken');
  expect(() => expandScriptFiles(scripts, 'lane-broken', tree)).toThrow('.claude/x.test.ts');
  expect(() => expandScriptFiles(scripts, 'lane-broken-second', tree)).toThrow('.claude/x.test.ts');
  expect(() => expandScriptFiles(scripts, 'lane-broken-flagged', tree)).toThrow('.claude/x.test.ts');
  expect(expandScriptFiles(scripts, 'lane-good', tree))
    .toEqual(['.claude/x.test.ts', 'vis/v.test.ts']);
  const currentTree: TreeAccess = worktreeTree(sourceRoot);
  for (const name of Object.keys(current.scripts)) {
    expect(() => expandScriptFiles(current.scripts, name, currentTree),
      `${name} holds no bare dot-directory bun test arg`).not.toThrow();
  }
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
    isFile: (entry) => entry === '.claude/t/kept-runner.ts' || entry === '.claude/t/e2e.spec.ts',
    isDirectory: () => false,
    listTestFiles: () => [],
  };
  expect(runsOnlyDeletedFiles('bun ./.claude/t/deleted-runner.ts', tree)).toBe(true);
  expect(runsOnlyDeletedFiles('bun ./.claude/t/kept-runner.ts', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('bun ./.claude/t/deleted-runner.ts && bun ./.claude/t/kept-runner.ts', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('bun run other-script', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('python3 ./.claude/t/deleted-runner.py', tree)).toBe(true);
  expect(runsOnlyDeletedFiles('python3 ./.claude/t/kept-runner.ts', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('python3 -I ./.claude/t/deleted-runner.py', tree)).toBe(true);
  expect(runsOnlyDeletedFiles('node ./.claude/t/deleted-runner.js', tree)).toBe(true);
  expect(runsOnlyDeletedFiles('node ./.claude/t/kept-runner.ts', tree)).toBe(false);
  expect(runsOnlyDeletedFiles('node ./.claude/t/deleted-runner.js && bun ./.claude/t/kept-runner.ts', tree)).toBe(false);
  // sh -c playwright bodies name their spec and config bare inside the quoted
  // command; the excuse needs every one of them deleted, spec alone is not enough.
  const sh = (spec: string, config: string): string =>
    `sh -c 'out=$(mktemp -d "\${TMPDIR:-/tmp}/x-XXXXXX") && playwright test ${spec} --config ${config} --output="$out"'`;
  const fakeTree = (files: string[]): TreeAccess => ({
    isFile: (entry) => files.includes(entry),
    isDirectory: () => false,
    listTestFiles: () => [],
  });
  const spec = '.claude/t/e2e.spec.ts';
  const config = '.claude/t/playwright.config.ts';
  expect(runsOnlyDeletedFiles(sh(spec, config), fakeTree([spec, config]))).toBe(false);
  expect(runsOnlyDeletedFiles(sh(spec, config), fakeTree([config]))).toBe(false);
  expect(runsOnlyDeletedFiles(sh(spec, config), fakeTree([]))).toBe(true);
  expect(scriptFileTargets(sh(spec, config))).toEqual(['.claude/t/e2e.spec.ts', '.claude/t/playwright.config.ts']);
});

test('a removed tsc -p step is excused only while a surviving tsc -p step covers its files', () => {
  // hooks:typecheck:state-fixtures retirement: removing a base tsc -p step is
  // not dropped coverage when a surviving framework:verify tsc -p step's
  // program holds every file the retired project covered that still exists.
  const covered = new Set(['ts/retired/a.ts', 'ts/retired/b.ts', 'ts/other/x.ts']);
  const survivorsCovering = new Set(['ts/retired/a.ts', 'ts/retired/b.ts', 'ts/other/x.ts', 'ts/extra.ts']);
  const survivorsNarrowed = new Set(['ts/retired/a.ts', 'ts/other/x.ts']);
  const stillThere = (file: string): boolean => file !== 'ts/deleted.ts';

  expect(retiredCoveredBySurvivor(new Set(['ts/retired/a.ts', 'ts/retired/b.ts']), survivorsCovering, stillThere))
    .toBe(true);
  // A surviving program missing one covered file keeps the retired step named.
  expect(retiredCoveredBySurvivor(new Set(['ts/retired/a.ts', 'ts/retired/b.ts']), survivorsNarrowed, stillThere))
    .toBe(false);
  // Files deleted with the step need no coverage; all deleted files is not a
  // coverage retirement (the deleted-files rule owns that case).
  expect(retiredCoveredBySurvivor(new Set(['ts/retired/a.ts', 'ts/deleted.ts']), survivorsCovering, stillThere))
    .toBe(true);
  expect(retiredCoveredBySurvivor(new Set(['ts/deleted.ts']), survivorsCovering, stillThere))
    .toBe(false);
});

test('tsc -p project file expansion honours include globs and exclude', () => {
  const config = {
    include: ['.claude/hooks/**/*.ts', '.claude/workflow/**/*.ts'],
    exclude: ['.claude/hooks/tests/fixtures/data/**'],
  };
  const files = [
    '.claude/hooks/index.ts',
    '.claude/hooks/tests/sample.test.ts',
    '.claude/hooks/tests/fixtures/data/site.ts',
    '.claude/workflow/scripts/run.ts',
    '.claude/skills/skill-file.ts',
  ];
  expect([...tscProgramFiles(config, files)].sort())
    .toEqual(['.claude/hooks/index.ts', '.claude/hooks/tests/sample.test.ts', '.claude/workflow/scripts/run.ts']);
  expect(tscProjectConfigArg('tsc --noEmit -p tsconfig.hooks.json'))
    .toBe('tsconfig.hooks.json');
  expect(tscProjectConfigArg('tsc -p tsconfig.hooks.json'))
    .toBe('tsconfig.hooks.json');
  expect(tscProjectConfigArg('tsc --noEmit src/a.ts'))
    .toBe(undefined);
  expect(tscProjectConfigArg('bun test ./t.ts'))
    .toBe(undefined);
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
  // in run-with-root-state-guard.test.ts; this asserts the guarded wrapper
  // properties: one guard, the staged runner, cheap before core, no hooks:verify.
  const value = script(current, 'framework:verify');
  expect(value.split(guardCommand).length - 1, 'framework:verify guard count').toBe(1);
  const rest = value.slice(value.indexOf(guardCommand) + guardCommand.length).trim();
  expect(rest.startsWith(`${stagedRunnerInvocation} -- `), 'framework:verify should invoke the staged runner').toBe(true);
  expect(rest.includes('bun run framework:verify:cheap'), 'framework:verify should invoke cheap').toBe(true);
  expect(rest.includes('bun run framework:verify:core'), 'framework:verify should invoke core').toBe(true);
  expect(rest.indexOf('bun run framework:verify:cheap') < rest.indexOf('bun run framework:verify:core'), 'cheap should be ordered before core').toBe(true);
  expect(value.includes('hooks:verify'), 'framework:verify should not invoke hooks:verify').toBe(false);
});

test('a red cheap stage stops the staged verify run before core starts', () => {
  const root = fixtureRoot('verify-stages-cheap-red-', {
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok cheap-bad-a cheap-bad-b',
    'core': 'bun run --sequential --no-exit-on-error core-ran',
    'cheap-ok': 'exit 0',
    'cheap-bad-a': 'exit 1',
    'cheap-bad-b': 'exit 1',
    'core-ran': 'bun -e "require(\'fs\').writeFileSync(\'core-ran.txt\',\'x\')"'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', [spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'], { cwd: root, encoding: 'utf8' });
  expect(spacedRunner, 'runner is reached through a directory path containing a space').toContain(' ');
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
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok',
    'core': 'bun run --sequential --no-exit-on-error core-a core-bad core-b',
    'cheap-ok': 'exit 0',
    'core-a': 'bun -e "require(\'fs\').writeFileSync(\'core-a.txt\',\'x\')"',
    'core-bad': 'exit 7',
    'core-b': 'bun -e "require(\'fs\').writeFileSync(\'core-b.txt\',\'x\')"'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', [spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'], { cwd: root, encoding: 'utf8' });
  expect(spacedRunner, 'runner is reached through a directory path containing a space').toContain(' ');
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
    'cheap': 'bun run --sequential --no-exit-on-error cheap-ok',
    'core': 'bun run --sequential --no-exit-on-error core-ok',
    'cheap-ok': 'exit 0',
    'core-ok': 'exit 0'
  });

  const result: SpawnSyncReturns<string> = spawnSync('bun', [spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'], { cwd: root, encoding: 'utf8' });
  expect(spacedRunner, 'runner is reached through a directory path containing a space').toContain(' ');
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
  // verify-pin-unlock: the pin holds only while the script is wired; absence
  // is the missingNames check's case.
  if (!reachableScriptNames(current.scripts, 'framework:verify').has('test:meta-content-coverage')) return;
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

test('audit-satellite-network halves and sb-hero-first-paint are direct core members', () => {
  // suite-lanes: the fixture-runner and bun halves of test:audit-satellite-network
  // plus test:sb-hero-first-paint leave the rest lanes for direct core
  // membership; the test:audit-satellite-network alias stays as a composition
  // alias over its two halves so the lane closures still reach the name.
  // verify-pin-unlock: each member's pin holds only while it is wired.
  const members = [
    'test:audit-satellite-network:fixtures',
    'test:audit-satellite-network:unit',
    'test:sb-hero-first-paint',
  ].filter((member) => effectiveSteps(current, 'framework:verify').has(member));
  const coreTokens = directTokens(script(current, 'framework:verify:core'));
  for (const member of members) {
    expect(
      coreTokens.filter((m) => m === member).length,
      `${member} direct core membership`
    ).toBe(1);
  }
  const restLanes = coreTokens.filter((name) => name.startsWith('framework:verify:rest'));
  for (const member of members) {
    const holders = restLanes.filter((lane) =>
      directTokens(script(current, lane)).includes(member));
    expect(holders, `rest lanes reaching ${member}`).toEqual([]);
  }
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
  // verify-pin-unlock: guarded so a deleted rest-b lane cannot crash here.
  const restB = memberSets[restLanes.indexOf('framework:verify:rest-b')];
  if (restB !== undefined) {
    expect(restB, 'framework:verify:rest-b no longer holds test:variant-parity')
      .not.toContain('test:variant-parity');
  }
});

test('the verify lane namespace stays within the pinned script names', () => {
  // verify-pin-unlock: narrowed from exact equality to a subset — deleting a
  // lane with its line must not fail here; adding a verify-namespace script
  // still fails.
  const pinned = new Set([
    'framework:verify',
    'framework:verify:cheap',
    'framework:verify:core',
    'framework:verify:rest-a',
    'framework:verify:rest-b',
    'framework:verify:rest-c',
    'framework:verify:rest-d',
  ]);
  const unpinned = Object.keys(current.scripts)
    .filter((name) => name.startsWith('framework:verify') && !pinned.has(name))
    .sort();
  expect(unpinned, 'framework:verify* script names outside the pinned set').toEqual([]);
});

test('emdash-kit unit and e2e stay in one lane in order', () => {
  // verify-pin-unlock: same-lane and order assert only while both members are
  // wired in rest lanes; a deletion or an on-demand move of either is the
  // missingNames check's case.
  const laneRoots = directTokens(script(current, 'framework:verify:core'));
  const restLanes = laneRoots.filter((name) => name.startsWith('framework:verify:rest'));
  const lanesWith = (member: string): string[] => restLanes.filter((lane) =>
    directTokens(script(current, lane)).includes(member));
  const unitLanes = lanesWith('test:emdash-kit');
  const e2eLanes = lanesWith('test:e2e:emdash-kit');
  if (unitLanes.length > 0 && e2eLanes.length > 0) {
    expect(e2eLanes, 'lanes holding test:e2e:emdash-kit').toEqual(unitLanes);
    const restDirect = directTokens(script(current, unitLanes[0]));
    const kitIndex = restDirect.indexOf('test:emdash-kit');
    const e2eIndex = restDirect.indexOf('test:e2e:emdash-kit');
    expect(kitIndex < e2eIndex, 'unit before e2e').toBe(true);
  }

  if ('test:emdash-kit' in current.scripts) {
    const segments = script(current, 'test:emdash-kit').split('&&');
    const installIndex = segments.findIndex((segment) => segment.includes('bun install'));
    const unitIndex = segments.findIndex((segment) => segment.includes('bun test'));
    expect(installIndex, 'fixture installs belong to the tests').toBe(-1);
    expect(unitIndex, 'unit command present').not.toBe(-1);
  }
});

test('every test file under the two area roots is owned by exactly one of the area pair', () => {
  // verify-area-lanes criterion 1: each area splits into a light root over
  // the directory and a serial script naming its heavy files, and every
  // test file the single directory script ran before belongs to exactly one
  // of the pair — never both and never none. Reading the tree live, a new
  // file in the light set is covered by the root; a file meant for the
  // serial script needs its path in that script and the root's ignore list.
  // heavy-out: a file on the on-demand list must be owned by NO script at
  // all (zero owners); live files keep the exactly-one-owner rule.
  const tree = worktreeTree(sourceRoot);
  const coverage = coreCoverage(current, 'framework:verify', tree);
  const onDemand = new Set(readOnDemandList(sourceRoot));
  const wrong: string[] = [];
  for (const [dir, light, serial] of [
    ['.claude/skills/dev-build-emdash/test', 'test:emdash-conversion', 'test:emdash-conversion:serial'],
    ['.claude/workspaces/seo/satellite-network/test', 'test:satellite-network', 'test:satellite-network:serial'],
  ] as const) {
    const files = (tree.isDirectory(dir) ? tree.listTestFiles(dir) : []).sort();
    for (const file of files) {
      const owners = coverage.get(file) ?? [];
      if (onDemand.has(file)) {
        if (owners.length > 0) wrong.push(`${file}: on-demand but reached by ${owners.join(', ')}`);
        continue;
      }
      const own = owners.filter((name) => name === light || name === serial).length;
      const others = owners.filter((name) => name !== light && name !== serial);
      if (own !== 1 || others.length > 0) {
        wrong.push(`${file}: ${owners.join(', ') || 'none'}`);
      }
    }
  }
  expect(wrong, 'area test files not owned exactly once by their light or serial script').toEqual([]);
});

test('area lanes: light roots are one directory bun test run, serial scripts one literal-file run chained in one core member', () => {
  // verify-area-lanes criterion 2: the light root is a direct
  // framework:verify:core member over the directory ignoring exactly the
  // serial set and runs at its area's main worker count (lanes-timing Q2
  // keeps each area at its main worker count: emdash --parallel=4,
  // satellite no --parallel flag — the 2026-12-06 second red merge, run
  // 23e6ea35, showed satellite's light files hitting their unchanged case
  // timeouts when the light root ran four files at once, while the same
  // titles passed on the main base without the flag); the serial script
  // runs its literal file paths at the
  // area's operator-approved worker count (lanes-timing Taken Q2 2026-12-06:
  // emdash --parallel=4, satellite --parallel=1); both serial scripts are
  // the direct children of one
  // --sequential --no-exit-on-error chain member, the new member core gains
  // (the pre-existing sequential lanes stay as they are, per the criterion),
  // and no serial script is a direct core member itself. rerun-named-failures
  // only accepts the bunTestScript shape — no && chain and one bun test
  // tail — so every test-owning body pins that shape.
  for (const [dir, light, serial, lightWorkers, serialWorkers] of [
    ['.claude/skills/dev-build-emdash/test', 'test:emdash-conversion', 'test:emdash-conversion:serial', '--parallel=4', '--parallel=4'],
    ['.claude/workspaces/seo/satellite-network/test', 'test:satellite-network', 'test:satellite-network:serial', null, '--parallel=1'],
  ] as const) {
    const lightBody = script(current, light);
    expect(lightBody.includes('&&'), `no && chain in ${light}`).toBe(false);
    const lightInvocations = bunTestInvocations(lightBody);
    expect(lightInvocations.length, `${light} is one bun test invocation`).toBe(1);
    const lightRun = lightInvocations[0];
    expect(lightRun?.isolated, `${light} files run isolated`).toBe(true);
    expect(lightRun?.paths.map(normalizeTestArg), `${light} covers the area directory`).toEqual([dir]);
    const lightParallel = lightBody.split(/\s+/)
      .find((token) => token === '--parallel' || token.startsWith('--parallel=')) ?? null;
    expect(lightParallel, `${light} runs at its area's main worker count`).toBe(lightWorkers);
    expect(directTokens(script(current, 'framework:verify:core')), `${light} direct core member`).toContain(light);

    const serialBody = script(current, serial);
    const tree = worktreeTree(sourceRoot);
    const onDemand = new Set(readOnDemandList(sourceRoot));
    const onDemandHere = (tree.isDirectory(dir) ? tree.listTestFiles(dir) : [])
      .filter((file) => onDemand.has(file));
    let serialFiles: string[] = [];
    if (serialBody !== 'true') {
      // heavy-out end state tolerates a reduced serial body; the landed lanes
      // shape assertions apply while the script is a live bun test run.
      expect(serialBody.includes('&&'), `no && chain in ${serial}`).toBe(false);
      const serialInvocations = bunTestInvocations(serialBody);
      expect(serialInvocations.length, `${serial} is one bun test invocation`).toBe(1);
      const serialRun = serialInvocations[0];
      expect(serialRun?.isolated, `${serial} files run isolated`).toBe(true);
      const serialParallel = serialBody.split(/\s+/)
        .find((token) => token === '--parallel' || token.startsWith('--parallel=')) ?? null;
      expect(serialParallel, `${serial} runs at its area's approved worker count`).toBe(serialWorkers);
      serialFiles = (serialRun?.paths ?? []).map(normalizeTestArg);
      expect(serialFiles.length, `${serial} names literal file paths`).toBeGreaterThan(0);
      expect(serialFiles.every((file) => file.startsWith(`${dir}/`) && isTestFileName(file.split('/').pop() ?? '')),
        `${serial} paths are test files inside the area directory`).toBe(true);
      expect(serialFiles, `${serial} does not name the directory`).not.toContain(dir);
      expect(serialRun?.ignorePatterns ?? [], `${serial} carries no ignore list`).toEqual([]);
    }
    // heavy-out: the light root ignores the serial set plus every on-demand
    // file under the area directory — those files run in no lane but must
    // stay out of the light directory run.
    const expectedIgnores = [...new Set([...serialFiles, ...onDemandHere])].sort();
    expect([...lightRun!.ignorePatterns].sort(), `${light} ignores the serial set plus on-demand files`)
      .toEqual(expectedIgnores);
  }

  // heavy-out: core-heavy reduces to true when both serial scripts left it;
  // a surviving emdash serial then sits in core as a direct member. The
  // original lanes shape (chain member, no direct serial) holds only while
  // both serial scripts are live children of the chain.
  const coreTokens = directTokens(script(current, 'framework:verify:core'));
  const coreHeavyBody = script(current, 'framework:core-heavy');
  if (coreHeavyBody === 'true') {
    expect(coreTokens, 'framework:core-heavy reduced to true leaves core').not.toContain('framework:core-heavy');
    expect(script(current, 'test:satellite-network:serial'), 'satellite serial reduced').toBe('true');
    expect(coreTokens, 'emdash serial carries the only-catchers as a direct core member')
      .toContain('test:emdash-conversion:serial');
  } else {
    expect(script(current, 'framework:core-heavy'))
      .toBe('bun run --sequential --no-exit-on-error test:emdash-conversion:serial test:satellite-network:serial');
    // verify-area-lanes correction: the planned "exactly one --sequential
    // member" assertion contradicted the brief criterion 2 lock "the other
    // existing core members stay as they are" — lane-a/b/c and rest-a..d are
    // pre-existing sequential core members this leaf never rewires (the
    // single-chain shape belongs to verify-area-collapse). What criterion 2
    // requires of this leaf is pinned instead: the chain's exact body above
    // and its direct core membership here.
    expect(coreTokens, 'framework:core-heavy is a direct framework:verify:core member')
      .toContain('framework:core-heavy');
    expect(coreTokens, 'serial scripts are not direct core members').not.toContain('test:emdash-conversion:serial');
  }
  expect(directTokens(script(current, 'framework:core-lane-b')))
    .toEqual(['test:form-delivery', 'test:port-parallel', 'test:recording-replay']);
});

});
