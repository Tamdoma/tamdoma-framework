#!/usr/bin/env bun
/**
 * test:changed area selector
 *
 * Selects framework:verify leaf scripts for the paths changed since
 * $AKROGON_BASE, then runs the selection sequentially. Changed paths are
 * accounted for by, in order: ownership folders and files, the test-changed-paths.json
 * skip list and shared-file map, the .claude/hooks/checksums.json rule, and
 * the package.json script-delta rule. A path no rule accounts for selects all
 * leaves. A leaf with no auto-detectable skill folder and no entry in
 * test-changed-ownership.json refuses the run so new scripts cannot silently
 * drop out of the selection.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { reachableScriptNames } from './contracts-verify';
import { assert, defaultRoot, normalizeRepoPath } from './shared-utils';
import { ensureRunOwner } from '../../skills/_shared/libraries/browser-owner/index.mjs';

export type OwnershipEntry = 'always' | string | string[];
export type OwnershipMap = Record<string, OwnershipEntry>;

export interface PathMap {
  skip: string[];
  map: Record<string, string[]>;
}

export interface PackageDelta {
  selectAll: boolean;
  names: string[];
}

export interface ScriptOwnership {
  always: boolean;
  folders: string[];
}

export interface Selection {
  selected: string[];
  unowned: string[];
  changed: string[];
  causes: Record<string, string[]>;
}

// Diff paths that never justify a verify run.
const NON_CHANGE_PREFIXES = ['issues/', 'learnings/'];

const CHECKSUMS_PATH = '.claude/hooks/checksums.json';
const HOOKS_PREFIX = '.claude/hooks/';
const PACKAGE_JSON_PATH = 'package.json';

// Pure composition aliases (bodies made only of bun run invocations) are
// preserved by their member commands, not by their name. Same shape as
// isCompositionAlias in .claude/hooks/tests/verify-aliases.test.ts.
export function isCompositionAlias(value: string): boolean {
  const segments = value.split('&&').map((segment) => segment.trim()).filter((segment) => segment !== '');
  return segments.length > 0 && segments.every((segment) => {
    const tokens = segment.split(/\s+/);
    return tokens[0] === 'bun'
      && tokens[1] === 'run'
      && tokens.slice(2).every((token) => token !== '' && !/^[&|;<>()]/.test(token));
  });
}

export function leafScriptNames(scripts: Record<string, string>): string[] {
  const fast = reachableScriptNames(scripts, 'framework:verify:fast');
  return [...reachableScriptNames(scripts, 'framework:verify')]
    .filter((name) => name !== 'framework:verify' && !fast.has(name) && !isCompositionAlias(scripts[name]));
}

export function skillFolderSegments(command: string): string[] {
  const segments = new Set<string>();
  for (const match of command.matchAll(/\.claude\/skills\/([^/\s'"&|]+)\//g)) {
    if (!match[1].startsWith('_')) segments.add(match[1]);
  }
  return [...segments];
}

export function loadOwnership(filePath: string): OwnershipMap {
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  const map: OwnershipMap = {};
  for (const [name, entry] of Object.entries(parsed)) {
    const valid = entry === 'always'
      || (typeof entry === 'string' && entry !== '')
      || (Array.isArray(entry) && entry.length > 0 && entry.every((folder) => typeof folder === 'string' && folder !== ''));
    assert(valid, `test-changed-ownership: invalid entry for ${name}`);
    map[name] = entry as OwnershipEntry;
  }
  return map;
}

export function scriptOwnership(command: string, entry: OwnershipEntry | undefined): ScriptOwnership | null {
  if (entry === 'always') return { always: true, folders: [] };
  const folders = entry === undefined
    ? []
    : (typeof entry === 'string' ? [entry] : entry);
  const segments = skillFolderSegments(command);
  if (segments.length === 1) {
    const autoFolder = `.claude/skills/${segments[0]}/`;
    return folders.includes(autoFolder)
      ? { always: false, folders }
      : { always: false, folders: [...folders, autoFolder] };
  }
  return folders.length > 0 ? { always: false, folders } : null;
}

// Keys ending in '/' match by prefix; other keys match the file itself.
// Skip keys also match anything under a same-named directory.
function keyMatches(key: string, changedPath: string, isSkip: boolean): boolean {
  if (key.endsWith('/')) return changedPath.startsWith(key);
  return changedPath === key || (isSkip && changedPath.startsWith(key + '/'));
}

function loadPathMap(filePath: string): PathMap {
  // local twin of U1's loader in test-changed-reads.ts (cross-import forbidden)
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { skip?: unknown; map?: unknown };
  const skip = Array.isArray(parsed.skip) ? parsed.skip : [];
  const map = parsed.map !== null && typeof parsed.map === 'object' && !Array.isArray(parsed.map)
    ? parsed.map as Record<string, unknown>
    : {};
  assert(skip.every((entry) => typeof entry === 'string'), `test-changed-paths: invalid skip entry in ${filePath}`);
  const entries: Record<string, string[]> = {};
  for (const [key, names] of Object.entries(map)) {
    assert(Array.isArray(names) && names.every((name) => typeof name === 'string'),
      `test-changed-paths: invalid map entry for ${key} in ${filePath}`);
    entries[key] = names as string[];
  }
  return { skip: skip.map(normalizeRepoPath), map: Object.fromEntries(
    Object.entries(entries).map(([key, names]) => [normalizeRepoPath(key), names])) };
}

// Scripts that reach `target` over `bun run` edges, including `target` itself:
// the reverse of reachableScriptNames. An edited key affects every script that
// can invoke it, not the scripts it invokes.
export function reacherScriptNames(scripts: Record<string, string>, target: string): Set<string> {
  const callers = new Map<string, string[]>();
  for (const [name, command] of Object.entries(scripts)) {
    for (const match of command.matchAll(/\bbun\s+run\b([^&|;]*)/g)) {
      for (const token of match[1].split(/\s+/)) {
        if (token !== '' && !token.startsWith('--')) {
          const list = callers.get(token) ?? [];
          list.push(name);
          callers.set(token, list);
        }
      }
    }
  }
  const reachers = new Set<string>([target]);
  const queue = [target];
  while (queue.length > 0) {
    const name = queue.shift() as string;
    for (const caller of callers.get(name) ?? []) {
      if (!reachers.has(caller)) {
        reachers.add(caller);
        queue.push(caller);
      }
    }
  }
  return reachers;
}

// package.json script-delta rule: a changed top-level key outside scripts, or a
// removed scripts key, selects all. Edited or added keys select the leaves
// that reach them in the new manifest (the key itself plus its callers). A
// scripts parse that finds no leaf cannot account for the diff, so it also
// selects all.
export function packageScriptsDelta(
  before: Record<string, string>,
  after: Record<string, string>,
  topKeysChanged: boolean
): PackageDelta {
  if (topKeysChanged) return { selectAll: true, names: [] };
  const leaves = new Set(leafScriptNames(after));
  const names = new Set<string>();
  const changedKeys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of changedKeys) {
    if (!(key in after)) return { selectAll: true, names: [] };
    if (before[key] !== after[key]) {
      for (const name of reacherScriptNames(after, key)) {
        if (leaves.has(name)) names.add(name);
      }
    }
  }
  // An edited scripts entry that reaches no leaf still accounts for the
  // change: nothing it could exercise is runnable. Only an untouched scripts
  // table fails to account for the diff.
  const scriptsTouched = [...changedKeys].some((key) => before[key] !== after[key]);
  return { selectAll: !scriptsTouched, names: [...names] };
}

export function selectionForChanges(
  scripts: Record<string, string>,
  ownership: OwnershipMap,
  pathMap: PathMap,
  changedPaths: string[],
  pkg: PackageDelta,
  accountedPaths: string[] = []
): Selection {
  const leaves = leafScriptNames(scripts);
  const owned = new Map<string, ScriptOwnership>();
  const unowned: string[] = [];
  for (const name of leaves) {
    const resolution = scriptOwnership(scripts[name], ownership[name]);
    if (resolution === null) {
      unowned.push(name);
    } else {
      owned.set(name, resolution);
    }
  }

  const folders = [...new Set([...owned.values()].flatMap((owner) => owner.folders))];
  const changed = changedPaths.map(normalizeRepoPath)
    .filter((changedPath) => changedPath !== '' && !NON_CHANGE_PREFIXES.some((prefix) => changedPath.startsWith(prefix)));
  const accounted = new Set(accountedPaths.map(normalizeRepoPath));
  const hookPaths = changed.filter((changedPath) => changedPath.startsWith(HOOKS_PREFIX));
  const checksumsAlone = changed.includes(CHECKSUMS_PATH) && hookPaths.every((hookPath) => hookPath === CHECKSUMS_PATH);

  const skipKeys = pathMap.skip.map(normalizeRepoPath);
  const mapEntries = Object.entries(pathMap.map)
    .map(([key, names]) => [normalizeRepoPath(key), names] as [string, string[]]);
  const contributed = new Set<string>();
  const pathCauses = new Map<string, string[]>();
  const addCause = (name: string, changedPath: string): void => {
    const list = pathCauses.get(name);
    if (list === undefined) {
      pathCauses.set(name, [changedPath]);
    } else {
      list.push(changedPath);
    }
  };
  const addContribution = (name: string, changedPath: string): void => {
    const owner = owned.get(name);
    if (owner !== undefined && !owner.always) {
      contributed.add(name);
      addCause(name, changedPath);
    }
  };

  let unaccounted = false;
  for (const changedPath of changed) {
    let counted = false;
    for (const key of skipKeys) {
      if (keyMatches(key, changedPath, true)) counted = true;
    }
    for (const [key, names] of mapEntries) {
      if (keyMatches(key, changedPath, false)) {
        counted = true;
        for (const name of names) addContribution(name, changedPath);
      }
    }
    for (const folder of folders) {
      const isOwned = folder.endsWith('/') ? changedPath.startsWith(folder) : changedPath === folder;
      if (isOwned) {
        counted = true;
        for (const [name, owner] of owned) {
          if (owner.folders.includes(folder)) {
            contributed.add(name);
            addCause(name, changedPath);
          }
        }
      }
    }
    if (changedPath === PACKAGE_JSON_PATH) {
      if (pkg.selectAll || pkg.names.length === 0) {
        counted = false;
      } else {
        counted = true;
        for (const name of pkg.names) addContribution(name, changedPath);
      }
    } else if (changedPath === CHECKSUMS_PATH && checksumsAlone) {
      counted = false;
    }
    if (!counted && !accounted.has(changedPath)) unaccounted = true;
  }

  let selected: string[];
  if (changed.length === 0) {
    selected = [];
  } else if (unaccounted || pkg.selectAll) {
    selected = leaves;
  } else {
    const wanted = new Set(contributed);
    for (const [name, owner] of owned) {
      if (owner.always) wanted.add(name);
    }
    selected = leaves.filter((name) => wanted.has(name));
  }
  const causes: Record<string, string[]> = {};
  for (const name of selected) {
    causes[name] = pathCauses.get(name) ?? [];
  }
  return { selected, unowned, changed, causes };
}

export function selectScripts(
  scripts: Record<string, string>,
  ownership: OwnershipMap,
  changedPaths: string[]
): Selection {
  return selectionForChanges(scripts, ownership, { skip: [], map: {} }, changedPaths, { selectAll: false, names: [] });
}

export function changedPaths(root: string, base: string): string[] {
  const diff = spawnSync('git', ['diff', '--name-only', base], { cwd: root, encoding: 'utf8' });
  assert(diff.status === 0, `git diff --name-only ${base} failed: ${diff.stderr}`);
  const untracked = spawnSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' });
  assert(untracked.status === 0, `git ls-files --others failed: ${untracked.stderr}`);
  return [...diff.stdout.split('\n'), ...untracked.stdout.split('\n')]
    .map(normalizeRepoPath)
    .filter((changedPath) => changedPath !== '');
}

interface CliOptions {
  repo: string;
  ownership: string;
  paths: string;
  pathsProvided: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    repo: defaultRoot(),
    ownership: path.join(__dirname, 'test-changed-ownership.json'),
    paths: '',
    pathsProvided: false
  };
  for (let index = 0; index < argv.length; index++) {
    if (argv[index] === '--repo' && argv[index + 1] !== undefined) {
      options.repo = path.resolve(argv[++index]);
    } else if (argv[index] === '--ownership' && argv[index + 1] !== undefined) {
      options.ownership = path.resolve(argv[++index]);
    } else if (argv[index] === '--paths' && argv[index + 1] !== undefined) {
      options.paths = path.resolve(argv[++index]);
      options.pathsProvided = true;
    } else {
      throw new Error(`unknown argument: ${argv[index]}`);
    }
  }
  // The default lives beside the script inside the selected repo so fixture
  // repos do not pick up this checkout's generated map.
  if (!options.pathsProvided) {
    options.paths = path.join(options.repo, '.claude', 'workflow', 'scripts', 'test-changed-paths.json');
  }
  return options;
}

function nonScriptsTopKeysChanged(before: Record<string, unknown>, after: Record<string, unknown>): boolean {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  keys.delete('scripts');
  for (const key of keys) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) return true;
  }
  return false;
}

function runCli(argv: string[]): number {
  const base = (process.env.AKROGON_BASE ?? '').trim();
  if (base === '') {
    console.error('test:changed: AKROGON_BASE is required and must name a base ref');
    return 1;
  }

  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`test:changed: ${(error as Error).message}`);
    return 1;
  }

  if (options.pathsProvided && !fs.existsSync(options.paths)) {
    console.error(`test:changed: paths file not found: ${options.paths}`);
    return 1;
  }

  const afterPackage = JSON.parse(fs.readFileSync(path.join(options.repo, 'package.json'), 'utf8')) as Record<string, unknown>;
  const scripts = (afterPackage.scripts ?? {}) as Record<string, string>;
  const ownership = loadOwnership(options.ownership);
  const pathMap = fs.existsSync(options.paths) ? loadPathMap(options.paths) : { skip: [], map: {} };
  const leaves = leafScriptNames(scripts);
  const changed = changedPaths(options.repo, base);

  let pkg: PackageDelta = { selectAll: false, names: [] };
  if (changed.includes(PACKAGE_JSON_PATH)) {
    // package.json new since base or unparseable at base: no delta to account
    // for the diff, so select all.
    const show = spawnSync('git', ['show', `${base}:package.json`], { cwd: options.repo, encoding: 'utf8' });
    let beforePackage: Record<string, unknown> | null = null;
    if (show.status === 0) {
      try {
        beforePackage = JSON.parse(show.stdout) as Record<string, unknown>;
      } catch {
        beforePackage = null;
      }
    }
    pkg = beforePackage === null
      ? { selectAll: true, names: [] }
      : packageScriptsDelta(
        (beforePackage.scripts ?? {}) as Record<string, string>,
        scripts,
        nonScriptsTopKeysChanged(beforePackage, afterPackage)
      );
  }

  // The paths file itself is accounted even when no rule covers it: it is
  // selector config, and in fixtures it is written untracked into the repo.
  const pathsRel = path.relative(options.repo, options.paths);
  const accountedPaths = pathsRel !== '' && !pathsRel.startsWith('..') && !path.isAbsolute(pathsRel)
    ? [normalizeRepoPath(pathsRel)]
    : [];
  const selection = selectionForChanges(scripts, ownership, pathMap, changed, pkg, accountedPaths);

  if (selection.unowned.length > 0) {
    for (const name of selection.unowned) {
      console.error(`test:changed: no owner for leaf script ${name} (add an entry to ${path.relative(options.repo, options.ownership)})`);
    }
    return 1;
  }

  if (selection.selected.length === 0) {
    console.log('test:changed: nothing selected');
    return 0;
  }

  ensureRunOwner();

  if (selection.selected.length === leaves.length) {
    console.log(`test:changed: all ${leaves.length} leaf scripts selected by:`);
    for (const changedPath of selection.changed) {
      console.log(`  ${changedPath}`);
    }
    console.log('$ bun run framework:verify:core');
    const run = spawnSync('bun', ['run', 'framework:verify:core'], { cwd: options.repo, stdio: 'inherit' });
    return run.status ?? 1;
  }

  console.log(`test:changed: running ${selection.selected.length} of ${leaves.length} leaf scripts`);
  for (const name of selection.selected) {
    const paths = selection.causes[name];
    console.log(paths.length === 0 ? `  ${name} (always)` : `  ${name} <- ${paths.join(', ')}`);
  }
  const run = spawnSync('bun', ['run', '--sequential', '--no-exit-on-error', ...selection.selected], {
    cwd: options.repo,
    stdio: 'inherit'
  });
  return run.status ?? 1;
}

if (require.main === module) {
  process.exit(runCli(process.argv.slice(2)));
}
