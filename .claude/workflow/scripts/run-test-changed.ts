#!/usr/bin/env bun
/**
 * test:changed area selector
 *
 * Selects framework:verify leaf scripts by folder ownership against the paths
 * changed since $AKROGON_BASE, then runs the selection sequentially. A leaf
 * with no auto-detectable skill folder and no entry in
 * test-changed-ownership.json refuses the run so new scripts cannot silently
 * drop out of the selection.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { reachableScriptNames } from './contracts-verify';
import { assert, defaultRoot, normalizeRepoPath } from './shared-utils';

export type OwnershipEntry = 'always' | string | string[];
export type OwnershipMap = Record<string, OwnershipEntry>;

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
      || (typeof entry === 'string' && entry.endsWith('/'))
      || (Array.isArray(entry) && entry.length > 0 && entry.every((folder) => typeof folder === 'string' && folder.endsWith('/')));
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

export function selectScripts(
  scripts: Record<string, string>,
  ownership: OwnershipMap,
  changedPaths: string[]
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
  const matched = new Set<string>();
  for (const changedPath of changed) {
    for (const folder of folders) {
      if (changedPath.startsWith(folder)) matched.add(folder);
    }
  }

  let selected: string[];
  if (changed.length === 0) {
    selected = [];
  } else if (changed.some((changedPath) => !folders.some((folder) => changedPath.startsWith(folder)))) {
    selected = leaves;
  } else {
    selected = leaves.filter((name) => {
      const owner = owned.get(name);
      return owner !== undefined && (owner.always || owner.folders.some((folder) => matched.has(folder)));
    });
  }
  const causes: Record<string, string[]> = {};
  for (const name of selected) {
    const owner = owned.get(name);
    causes[name] = owner === undefined
      ? []
      : changed.filter((changedPath) => owner.folders.some((folder) => changedPath.startsWith(folder)));
  }
  return { selected, unowned, changed, causes };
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

function parseArgs(argv: string[]): { repo: string; ownership: string } {
  let repo = defaultRoot();
  let ownership = path.join(__dirname, 'test-changed-ownership.json');
  for (let index = 0; index < argv.length; index++) {
    if (argv[index] === '--repo' && argv[index + 1] !== undefined) {
      repo = path.resolve(argv[++index]);
    } else if (argv[index] === '--ownership' && argv[index + 1] !== undefined) {
      ownership = path.resolve(argv[++index]);
    } else {
      throw new Error(`unknown argument: ${argv[index]}`);
    }
  }
  return { repo, ownership };
}

function runCli(argv: string[]): number {
  const base = (process.env.AKROGON_BASE ?? '').trim();
  if (base === '') {
    console.error('test:changed: AKROGON_BASE is required and must name a base ref');
    return 1;
  }

  let options: { repo: string; ownership: string };
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`test:changed: ${(error as Error).message}`);
    return 1;
  }

  const scripts = (JSON.parse(fs.readFileSync(path.join(options.repo, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const ownership = loadOwnership(options.ownership);
  const leaves = leafScriptNames(scripts);
  const selection = selectScripts(scripts, ownership, changedPaths(options.repo, base));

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

