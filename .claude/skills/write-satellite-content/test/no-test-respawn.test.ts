// runner-tests guard: no test in the owned surfaces spawns
// another test file, a test lane, or a --self-test run.
// A literal counts only when it appears inside a spawn call's argument list
// (spawn/spawnSync/Bun.spawn*/exec*, and the run()/runBunScript() wrappers the
// run.js lanes use). Product script paths, hooks, git and plain flags stay.
// run.js files are exempt from the spec-file ban: their e2e-spec runner
// step is the lane's own browser boundary, not a rerun.

import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';

const REPO = path.resolve(import.meta.dir, '..', '..', '..', '..');
const TEST_DIRS = [
  path.join(REPO, '.claude/skills'),
  path.join(REPO, '.claude/workflow'),
];
const EXCLUDED = new Set([
  // playback-one-browser owns this file.
  '.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts',
  // kit-fixture-dispose owns this file.
  '.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts',
  // timed-out-case-keeps-its-root owns this file: its locked proof runs a child bun test over an undiscovered fixture.
  '.claude/skills/admin-satellite-discard/test/late-case.test.ts',
]);

// Banned spellings are concatenated so this file never matches its own scan.
const TEST_FILE = '.test' + '.';
const SPEC_FILE = '.spec' + '.';
const SELF_TEST = '--self' + '-test';
const SELFCHECK = '--self' + 'check';
const LANE_PREFIX = 'test' + ':';
const BUN_TEST_ARG = 'test';

function* walk(dir: string): Generator<string> {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'fixtures', 'e2e'].includes(entry.name)) continue;
      yield* walk(full);
    } else {
      yield full;
    }
  }
}

function scannedFiles(): string[] {
  const out: string[] = [];
  for (const base of TEST_DIRS) {
    for (const file of walk(base)) {
      const rel = path.relative(REPO, file);
      if (rel.startsWith('.claude/hooks/')) continue;
      if (rel.includes('/kit/scripts/lib/')) continue;
      const isTest = file.includes(TEST_FILE);
      const isRunner = /\/test\/run.*\.(js|ts|mjs)$/.test(rel) || /\/run\.js$/.test(rel);
      const isFixtureHelper = /\.fixtures\.(ts|js)$/.test(file);
      if (!isTest && !isRunner && !isFixtureHelper) continue;
      if (EXCLUDED.has(rel)) continue;
      if (rel.endsWith('no-test-respawn' + TEST_FILE + 'ts')) continue;
      out.push(rel);
    }
  }
  return out.sort();
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

// Balanced-close scan: returns the source slice of each spawn call
// (callee name through its matching ')').
function spawnCalls(source: string): { callee: string; args: string }[] {
  const calls: { callee: string; args: string }[] = [];
  const re = /\b(spawnSync|Bun\.spawnSync|Bun\.spawn\b|spawn\b|execFileSync|execSync|runBunScript|run)\s*\(/g;
  for (const m of source.matchAll(re)) {
    let depth = 0;
    let end = m.index + m[0].length;
    for (let i = m.index + m[0].indexOf('('); i < source.length; i++) {
      if (source[i] === '(') depth++;
      else if (source[i] === ')') {
        depth--;
        if (depth === 0) { end = i + 1; break; }
      }
    }
    calls.push({ callee: m[1], args: source.slice(m.index, end) });
  }
  return calls;
}

function argLiterals(callText: string): string[] {
  const lits: string[] = [];
  for (const m of callText.matchAll(/(['"`])((?:(?!\1).)*)\1/g)) lits.push(m[2]);
  return lits;
}

// run.js files carry their own e2e-spec runner step; spec-file literals
// inside their run() calls are the lane body, so the spec ban skips them.
// The --self-test and test-file bans apply everywhere.
function bannedInCall(rel: string, callText: string): string[] {
  const isRunJs = /\/run\.js$/.test(rel);
  const hits: string[] = [];
  for (const lit of argLiterals(callText)) {
    if (lit === SELF_TEST || lit === SELFCHECK) hits.push(lit);
    if (lit.includes(TEST_FILE)) hits.push(lit);
    if (!isRunJs && lit.includes(SPEC_FILE)) hits.push(lit);
    if (lit.startsWith(LANE_PREFIX)) hits.push(lit);
    if (lit === BUN_TEST_ARG && /\b(bun|execPath)\b/.test(callText)) hits.push(lit);
  }
  return hits;
}

const ALLOWLIST: Record<string, string[]> = {};

describe('owned surfaces spawn no test files, lanes or self-test runs', () => {
  test('no banned literal inside any spawn call', () => {
    const failures: string[] = [];
    for (const rel of scannedFiles()) {
      const source = stripComments(fs.readFileSync(path.join(REPO, rel), 'utf8'));
      const allowed = new Set(ALLOWLIST[rel] ?? []);
      for (const call of spawnCalls(source)) {
        for (const hit of bannedInCall(rel, call.args)) {
          if (!allowed.has(hit)) failures.push(rel + ' :: ' + call.callee + ' -> ' + hit);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
