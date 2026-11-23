import { test, expect } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  validateOutputPathPolicy,
  validatePathSecurity
} from '../infrastructure/path-security';
import { normalizePath, repoRoot, resolveRepoPathField, setTestSpecRoot } from '../infrastructure/paths';

// These assert rejection plus the violated policy, not exact wording:
// no consumer parses the message text (verified by grep of all callers).

function expectRejection(result: string | null, key: string, reason: string): void {
  expect(typeof result, 'expected a rejection message, got null').toBe('string');
  expect(result, 'rejection must name the input key').toContain(key);
  expect(result!.toLowerCase(), 'rejection must name the violated policy').toContain(reason);
}

test('non-string path is rejected naming the key and the string requirement', () => {
  expectRejection(validatePathSecurity(42, 'input_path'), 'input_path', 'expected string');
});

test('empty path is rejected naming the key and the emptiness', () => {
  expectRejection(validatePathSecurity('', 'input_path'), 'input_path', 'empty');
});

test('traversal path is rejected naming the key and traversal', () => {
  expectRejection(validatePathSecurity('../secret.md', 'input_path'), 'input_path', 'traversal');
});

test('absolute Windows path is rejected naming the key and the absolute-path ban', () => {
  expectRejection(validatePathSecurity('C:\\secret\\file.md', 'input_path'), 'input_path', 'absolute windows');
});

test('UNC path is rejected naming the key and the UNC ban', () => {
  expectRejection(validatePathSecurity('\\\\server\\share\\file.md', 'input_path'), 'input_path', 'unc');
});

test('sensitive path is rejected naming the key and the sensitive-path ban', () => {
  expectRejection(validatePathSecurity('.git/config', 'input_path'), 'input_path', 'sensitive');
});

test('foreign absolute path is rejected naming the key and repo-relative policy', () => {
  expectRejection(validatePathSecurity('/tmp/file.md', 'input_path'), 'input_path', 'repo-relative');
});

test('output path outside .spec/.temp is rejected naming the key and the output policy', () => {
  const result = validateOutputPathPolicy('.claude/skills/out.md', 'outputs.log_path');
  expect(typeof result, 'expected a rejection message, got null').toBe('string');
  expect(result, 'rejection must name the output key').toContain('outputs.log_path');
  expect(result!.toLowerCase(), 'rejection must name the allowed output roots').toContain('/.spec/');
  expect(result!.toLowerCase(), 'rejection must name the allowed output roots').toContain('/.temp/');
});

// Segment-semantics cases (#836): matching is per split segment, so substrings
// like `[...home]` / `a..b` / `credentials` / committed URL-only env files pass,
// while the refused set is evaluated at any nesting depth.

function withActiveWorkspace(workspace: string, action: () => void): void {
  const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'path-security-spec-'));
  const statePath = path.join(specRoot, 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `---\nworkspace: ${workspace}\n---\n`, 'utf8');
  const restore = setTestSpecRoot(specRoot);
  try {
    action();
  } finally {
    restore();
    fs.rmSync(specRoot, { recursive: true, force: true });
  }
}

const passingPaths = [
  'website/src/pages/[...home].astro',
  'website/a..b',
  'website/src/pages/credentials.astro',
  'website/.env.production',
  'website/.env.development',
  'website/.env.example',
  'assets/secrets'
];
for (const p of passingPaths) {
  test(`relative path ${p} passes without substring rejection`, () => {
    expect(validatePathSecurity(p, 'input_path'), `expected ${p} to pass`).toBeNull();
  });
}

const workspacePassingPaths = [
  '/website/src/pages/[...home].astro',
  '/website/a..b',
  '/website/src/pages/credentials.astro'
];
for (const p of workspacePassingPaths) {
  test(`leading-slash ${p} passes under an active website workspace`, () => {
    withActiveWorkspace('website', () => {
      expect(validatePathSecurity(p, 'input_path'), `expected ${p} to pass`).toBeNull();
    });
  });
}

const traversalPaths = ['../secret.md', 'a/../b', 'a\\..\\b', 'a/..'];
for (const p of traversalPaths) {
  test(`traversal segment in ${p} is rejected naming traversal`, () => {
    expectRejection(validatePathSecurity(p, 'input_path'), 'input_path', 'traversal');
  });
}

// normalizePath (repo-paths) trims and strips edge quotes before joining, so
// edge-decorated segments must be validated on the normalized spelling too —
// x/.. " resolves to the parent while raw `.. "` misses the segment check.
const normalizedTraversalPaths = ['x/.. ', 'x/.."', "x/..'"];
for (const p of normalizedTraversalPaths) {
  test(`edge-decorated traversal ${JSON.stringify(p)} is rejected naming traversal`, () => {
    expectRejection(validatePathSecurity(p, 'input_path'), 'input_path', 'traversal');
  });
}

// The completion path normalizes twice (normalizeDeclaredOutputPath, then
// resolveRepoPathField), and normalizePath is non-idempotent: 'x/..  "' →
// 'x/.. ' → 'x/..', which joins to the parent. Validation must agree with the
// spelling the consumer actually resolves.
for (const p of ['x/..  "', 'x/.. \'"', 'x/.. "  ']) {
  test(`repeated-normalization traversal ${JSON.stringify(p)} is refused before the consumer joins the parent`, () => {
    const consumed = resolveRepoPathField(normalizePath(p));
    expect(consumed, 'fixture must reach the parent through the real resolver').toBe(path.resolve(path.join(repoRoot(), 'x', '..')));
    expectRejection(validatePathSecurity(p, 'input_path'), 'input_path', 'traversal');
  });
}

// A '.. ' literal segment that never reaches '..' under repeated normalization
// keeps the base behavior (not a parent reference).
for (const p of ['x/.. /y']) {
  test(`literal '.. ' segment ${JSON.stringify(p)} stays allowed`, () => {
    expect(validatePathSecurity(p, 'input_path'), `expected ${JSON.stringify(p)} to pass`).toBeNull();
  });
}

const sensitivePaths = [
  'website/.env',
  'website/.ENV',
  'website/.env.local',
  'website/.env.staging.local',
  'x/.env/y',
  '.envrc',
  'x/.envrc',
  '.git/config',
  'x/.git',
  'x/secrets/y',
  'x/secret/y',
  'x/SECRETS/y'
];
for (const p of sensitivePaths) {
  test(`sensitive segment in ${p} is rejected naming the sensitive-path ban`, () => {
    expectRejection(validatePathSecurity(p, 'input_path'), 'input_path', 'sensitive');
  });
}
