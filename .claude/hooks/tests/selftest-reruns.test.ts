import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * selftest-reruns guard: the owned hooks test files never spawn another test
 * file or a --self-test/--selfcheck run. A spawn is banned when a string
 * literal in the file names a repo test/spec path (the only way a child
 * invocation can point at a test file) or the file contains a self-test
 * flag. verify-aliases.test.ts is the brief's named exception: it reads
 * the test closure without executing it and is not scanned.
 *
 * Read-only literals that must stay are allowlisted per file.
 */

const repoRoot: string = resolve(import.meta.dir, '../../..');

const scanned: readonly string[] = [
  '.claude/hooks/tests/scratch-writer-isolation.test.ts',
  '.claude/hooks/tests/scratch-writer-cleanup.test.ts',
  '.claude/hooks/tests/prereq-fails.test.ts',
  '.claude/hooks/tests/prereq-fails-repair.test.ts',
  '.claude/hooks/tests/page-line-missing.test.ts',
];

// Literals naming a repo test file that are read, not spawned.
const readAllowed: Readonly<Record<string, readonly string[]>> = {
  '.claude/hooks/tests/prereq-fails.test.ts': [
    'real-cloudflare.test.ts',
    'smoke/real-cloudflare.test.ts',
    '.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts',
  ],
};

const stripComments = (source: string): string =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const testPathLiterals = (source: string): string[] => {
  const found: string[] = [];
  for (const m of source.matchAll(/(['"`])((?:[A-Za-z0-9_./-]+\/)*[A-Za-z0-9_-]+\.(?:test|spec)\.[tj]s|[A-Za-z0-9_/-]+_test\.[tj]s)\1/g)) {
    found.push(m[2]!);
  }
  return [...new Set(found)].sort();
};

test('owned hooks tests name no repo test-file path and no self-test flag', () => {
  const failures: string[] = [];
  for (const rel of scanned) {
    const abs: string = resolve(repoRoot, rel);
    if (!existsSync(abs)) continue; // a deleted file trivially satisfies the ban
    const source: string = stripComments(readFileSync(abs, 'utf8'));
    const allowed: readonly string[] = readAllowed[rel] ?? [];
    for (const literal of testPathLiterals(source)) {
      if (!allowed.includes(literal)) {
        failures.push(`${rel}: test-file literal ${literal}`);
      }
    }
    for (const flag of ['--self-test', '--selfcheck']) {
      if (source.includes(`'${flag}'`) || source.includes(`"${flag}"`) || source.includes(` ${flag}`)) {
        failures.push(`${rel}: self-test flag ${flag}`);
      }
    }
  }
  expect(failures).toEqual([]);
});
