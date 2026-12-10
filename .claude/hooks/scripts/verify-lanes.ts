#!/usr/bin/env bun

// Shared verify-lane wiring surface. The cheap wiring check
// (check-verify-wiring.ts), the test-growth census (check-test-census.ts)
// and rerun-named-failures.ts all read lanes through this module so the
// rules live once: lane scripts are one `bun test` invocation each over
// `./` folder prefixes or `./` file paths, ignoring `**/*.spec.*`.

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';

export interface PackageManifest {
  scripts: Record<string, string>;
}

export interface TreeAccess {
  isFile(entry: string): boolean;
  isDirectory(entry: string): boolean;
  listTestFiles(dir: string): string[];
  readFile?(entry: string): string;
}

export function normalizeTestArg(arg: string): string {
  return arg.replace(/^\.\//, '').replace(/\/+$/, '');
}

export function isTestFileName(fileName: string): boolean {
  return /\.test\.[^.]+$/.test(fileName);
}

export function isTestPath(filePath: string): boolean {
  return isTestFileName(filePath.split('/').pop() ?? '');
}

export interface BunTestInvocation {
  paths: string[];
  ignorePatterns: string[];
  isolated: boolean;
  timeoutMs: number | null;
}

// bun matches --path-ignore-patterns against cwd-relative paths without a
// ./ prefix. The flag is repeatable and accepts both `--flag=glob` and
// `--flag glob`.
export function bunTestInvocations(body: string): BunTestInvocation[] {
  const invocations: BunTestInvocation[] = [];
  for (const segment of body.split('&&')) {
    const tokens = segment.trim().split(/\s+/).filter((token) => token !== '');
    const start = tokens.findIndex((token, index) => token === 'bun' && tokens[index + 1] === 'test');
    if (start === -1) continue;
    const args = tokens.slice(start + 2);
    const invocation: BunTestInvocation = {
      paths: [],
      ignorePatterns: [],
      isolated: !args.includes('--no-isolate')
        && args.some((arg) => arg === '--isolate' || arg === '--parallel' || arg.startsWith('--parallel=')),
      timeoutMs: null,
    };
    for (let index = 0; index < args.length; index += 1) {
      const token = args[index];
      if (token === '--path-ignore-patterns') {
        const value = args[index + 1];
        if (value !== undefined) {
          invocation.ignorePatterns.push(value);
          index += 1;
        }
      } else if (token.startsWith('--path-ignore-patterns=')) {
        invocation.ignorePatterns.push(token.slice('--path-ignore-patterns='.length));
      } else if (token.startsWith('--timeout=')) {
        invocation.timeoutMs = Number(token.slice('--timeout='.length));
      } else if (!token.startsWith('-')) {
        invocation.paths.push(token);
      }
    }
    invocations.push(invocation);
  }
  return invocations;
}

export function ignoredByPatterns(entry: string, patterns: string[]): boolean {
  return patterns.some((pattern) => new Bun.Glob(pattern).match(entry));
}

export function isCompositionAlias(value: string): boolean {
  const segments = value.split('&&').map((segment) => segment.trim()).filter((segment) => segment !== '');
  return segments.length > 0 && segments.every((segment) => {
    const tokens = segment.split(/\s+/);
    return tokens[0] === 'bun'
      && tokens[1] === 'run'
      && tokens.slice(2).every((token) => token !== '' && !/^[&|;<>()]/.test(token));
  });
}

export function directTokens(value: string): string[] {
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

// A lane body is exactly one `bun test` invocation over `./` roots plus
// flags; nothing else (no && chain, no custom runner step).
export function laneRoots(body: string): { roots: string[]; ignorePatterns: string[]; timeoutMs: number | null } | null {
  const trimmed = body.trim();
  if (!/^bun test(\s|$)/.test(trimmed)) return null;
  if (trimmed.includes('&&')) return null;
  const invocations = bunTestInvocations(trimmed);
  if (invocations.length !== 1) return null;
  const invocation = invocations[0];
  const roots = invocation.paths.filter((token) => token.startsWith('./'));
  if (roots.length === 0 || roots.length !== invocation.paths.length) return null;
  return { roots: roots.map(normalizeTestArg), ignorePatterns: invocation.ignorePatterns, timeoutMs: invocation.timeoutMs };
}

export interface LaneListPlan {
  mode: 'parallel' | 'sequential';
  continueOnError: boolean;
  lanes: string[];
}

// One `bun run --parallel|--sequential [--no-exit-on-error...] <lanes...>`
// list and nothing else. The stage runner expands it to per-lane children
// and the wiring check refuses a core script that is not one parallel list,
// so both read this one pattern.
export function parseLaneList(body: string): LaneListPlan | null {
  const match = body.match(/^bun run[ \t]+--(parallel|sequential)((?:[ \t]+--no-exit-on-error)*)[ \t]+([^&|;<>()\r\n]+)$/);
  if (!match) return null;
  return {
    mode: match[1] as 'parallel' | 'sequential',
    continueOnError: match[2].includes('--no-exit-on-error'),
    lanes: match[3].trim().split(/\s+/).filter((token) => token !== ''),
  };
}

export function expandScriptFiles(scripts: Record<string, string>, name: string, tree: TreeAccess): string[] {
  const body = scripts[name];
  if (typeof body !== 'string') return [];
  const files = new Set<string>();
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
    }
  }
  return [...files].sort();
}

export function worktreeTree(root: string): TreeAccess {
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
        let children: fs.Dirent[];
        try {
          children = fs.readdirSync(path.join(root, current), { withFileTypes: true });
        } catch {
          return;
        }
        for (const child of children) {
          if (child.name === 'node_modules') continue;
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

export function readOnDemandList(root: string): string[] {
  const listPath = path.join(root, '.claude', 'hooks', 'tests', 'verify-on-demand.txt');
  if (!fs.existsSync(listPath)) return [];
  return fs.readFileSync(listPath, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
}

export function listTrackedTestFiles(root: string): string[] {
  const listed = spawnSync('git', ['ls-files'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (listed.status !== 0) {
    throw new Error(`git ls-files failed: ${listed.stderr}`);
  }
  return listed.stdout.split('\n').filter((line) => line !== '' && isTestPath(line) && !line.startsWith('issues/'));
}

export function effectiveSteps(scripts: Record<string, string>, rootScript: string): Set<string> {
  const steps = new Set<string>();
  const seen = new Set<string>([rootScript]);
  const queue: string[] = [rootScript];
  while (queue.length > 0) {
    const command = scripts[queue.shift() as string];
    if (command === undefined) continue;
    for (const token of command.split(/\s+/)) {
      if (token in scripts && !seen.has(token)) {
        seen.add(token);
        queue.push(token);
      }
    }
  }
  for (const name of seen) {
    if (name !== rootScript && !isCompositionAlias(scripts[name] ?? '')) {
      steps.add(name);
    }
  }
  return steps;
}
