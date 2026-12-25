#!/usr/bin/env bun

// Reruns the failing tests akrogon names after a red merge verify, once.
// AKROGON_RERUN_NAMES points to a file with one name per line, as akrogon's failureNames prints them:
// a Bun test title ("describe > test"), "(unnamed) <script>" or "(script) <script>".
// A title reruns through the framework:verify script whose `bun test` paths hold the file that
// defines it, filtered with -t to that title. A script name reruns that whole script. A
// `suite > (unnamed)` setup failure (#1015) reruns the owning file whole through the lane's
// own bun test flags, never the rest of the lane.

import * as fs from 'fs';
import { spawnSync } from 'child_process';
import { isTestFileName } from './verify-lanes';

interface BunTestScript {
  name: string;
  paths: string[];
  ignored: string[];
  flags: string[];
}

const ROOT_SCRIPT = 'framework:verify';
const TEST_FILE = /\.(?:test|spec)\.(ts|tsx|mts|js|mjs)$/;

function readNames(): string[] {
  const file = process.env.AKROGON_RERUN_NAMES;
  if (file === undefined || file === '') throw new Error('AKROGON_RERUN_NAMES is not set');
  return fs.readFileSync(file, 'utf8').split('\n').filter((line) => line.trim() !== '');
}

function reachable(scripts: Record<string, string>): string[] {
  const seen = new Set<string>([ROOT_SCRIPT]);
  const queue: string[] = [ROOT_SCRIPT];
  while (queue.length > 0) {
    const command = scripts[queue.shift() as string];
    for (const token of command.split(/\s+/)) {
      if (token in scripts && !seen.has(token)) {
        seen.add(token);
        queue.push(token);
      }
    }
  }
  return [...seen];
}

function stripDot(value: string): string {
  return value.replace(/^\.\//, '').replace(/\/$/, '');
}

// The only `bun test` run must be last, after any && setup steps.
function bunTestScript(name: string, command: string): BunTestScript[] {
  const steps: string[] = command.split(/\s+&&\s+/);
  if (steps.some((step) => /[|;&]/.test(step))) return [];
  const tail: string = steps.pop() as string;
  if (steps.some((step) => /(?:^|\s)bun\s+test(?:\s|$)/.test(step))) return [];
  const at = tail.startsWith('bun test ') ? 0 : tail.indexOf(' bun test ');
  if (at < 0) return [];
  const tokens = tail.slice(at).trim().split(/\s+/).slice(2);
  const flags = tokens.filter((token) => token.startsWith('-'));
  const paths = tokens.filter((token) => !token.startsWith('-')).map(stripDot);
  const ignored = tokens
    .filter((token) => token.startsWith('--path-ignore-patterns='))
    .map((token) => stripDot(token.slice('--path-ignore-patterns='.length)));
  return paths.length === 0 ? [] : [{ name, paths, ignored, flags }];
}

function covers(script: BunTestScript, file: string): boolean {
  const under = (base: string): boolean => file === base || file.startsWith(`${base}/`);
  const ignored = (pattern: string): boolean => under(pattern) || new Bun.Glob(pattern).match(file);
  return script.paths.some(under) && !script.ignored.some(ignored);
}

function trackedTestFiles(): string[] {
  const listed = spawnSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (listed.status !== 0) throw new Error(`git ls-files exited ${listed.status}: ${listed.stderr}`);
  return listed.stdout.split('\0').filter((file) => TEST_FILE.test(file));
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

interface Owner {
  script: BunTestScript;
  file: string;
}

function ownersForTitle(title: string, candidates: BunTestScript[], files: string[]): Owner[] {
  const last = title.split(' > ').at(-1) as string;
  const owners: Owner[] = [];
  for (const script of candidates) {
    for (const file of files) {
      if (covers(script, file) && fs.readFileSync(file, 'utf8').includes(last)) {
        owners.push({ script, file });
      }
    }
  }
  if (owners.length === 0) throw new Error(`no framework:verify bun test script holds a file naming: ${title}`);
  // Walk specs can mention an ordinary suite in their assertions.
  const tests = owners.filter(({ file }) => isTestFileName(file));
  return tests.length > 0 ? tests : owners;
}

function scriptsForTitle(title: string, candidates: BunTestScript[], files: string[]): string[] {
  return ownersForTitle(title, candidates, files).map((owner) => owner.script.name);
}

// #1015: a title ending in ` > (unnamed)` is a beforeAll/beforeEach failure
// Bun reports without a case name. Filtering it with -t matches nothing, so
// the whole owning file reruns instead: the owning script is the one whose
// paths cover the file naming the suite (the title minus the trailing
// ` > (unnamed)`).
function setupFailureSuite(title: string): string | null {
  return title.endsWith(' > (unnamed)') ? title.slice(0, -' > (unnamed)'.length) : null;
}

function main(): number {
  const scripts: Record<string, string> = JSON.parse(fs.readFileSync('package.json', 'utf8')).scripts;
  const inVerify = reachable(scripts);
  const candidates = inVerify.flatMap((name) => bunTestScript(name, scripts[name]));
  const files = trackedTestFiles();
  const whole = new Set<string>();
  const filtered = new Map<string, string[]>();
  const fileScoped = new Map<string, string[]>();
  for (const name of readNames()) {
    const script = /^\((unnamed|script)\) (.+)$/.exec(name);
    if (script !== null) {
      if (!inVerify.includes(script[2])) throw new Error(`rerun names no framework:verify script: ${name}`);
      whole.add(script[2]);
      continue;
    }
    const suite = setupFailureSuite(name);
    if (suite !== null) {
      // Setup failure: rerun the owning file whole, unfiltered — a beforeAll
      // failure matches no case filter, but the lane's other files are
      // unrelated work whose failures must not decide this retry. The lane's
      // own bun test flags (timeout, isolation, ignores) carry over verbatim.
      for (const owner of ownersForTitle(suite, candidates, files)) {
        const argv = ['test', ...owner.script.flags, `./${owner.file}`];
        const key = argv.join('\0');
        if (!fileScoped.has(key)) fileScoped.set(key, argv);
      }
      continue;
    }
    const pattern = `^${escapeRegex(name.split(' > ').join(' '))}$`;
    for (const owner of scriptsForTitle(name, candidates, files)) {
      filtered.set(owner, [...(filtered.get(owner) ?? []), pattern]);
    }
  }
  const runs: string[][] = [
    ...[...whole].map((name) => ['run', name]),
    ...[...filtered].filter(([name]) => !whole.has(name)).map(([name, patterns]) => ['run', name, '-t', patterns.join('|')]),
    ...[...fileScoped.values()],
  ];
  let failed = 0;
  for (const argv of runs) {
    process.stdout.write(`rerun: bun ${argv.join(' ')}\n`);
    // Whole scripts include skipped stages. Keep the runner's job limit and K1 protections.
    const command = argv[0] === 'run' && argv.length === 2
      ? [`${import.meta.dir}/run-verify-stages.ts`, '--', 'bun', ...argv]
      : argv;
    const result = spawnSync('bun', command, { stdio: 'inherit' });
    if (result.status !== 0) failed += 1;
  }
  return failed === 0 ? 0 : 1;
}

process.exit(main());
