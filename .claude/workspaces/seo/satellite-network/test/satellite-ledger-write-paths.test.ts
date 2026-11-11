import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from 'bun:test';

// D10 invariant: satellite-ledger.ts is the only script source allowed to write a ledger path.
// Fixture generators (regenerate-fixture.ts) and test harnesses seed ledgers by design and are excluded.
const repoRoot = join(import.meta.dir, '..', '..', '..', '..', '..');
const scanRoots = ['.claude/skills', '.claude/workspaces'];
const allowedFiles = new Set([
  '.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts'
]);
const skippedDirNames = new Set(['test', 'tests', 'fixtures', 'node_modules', '.temp']);
const skippedFileNames = new Set(['regenerate-fixture.ts']);
const writeCall = /\b(writeFileSync|writeFile|writeJsonAtomic|writeJson|writeTextAtomic|writeText|appendFileSync|appendFile|renameSync|rename|linkSync|link|cpSync|cp|rmSync|rm|mkdirSync|mkdir)\s*\(/;

function* scriptFiles(dir: string): Generator<string> {
  for (const entry of readdirSync(join(repoRoot, dir), { withFileTypes: true })) {
    const rel = dir + '/' + entry.name;
    if (entry.isDirectory()) {
      if (!skippedDirNames.has(entry.name)) yield* scriptFiles(rel);
      continue;
    }
    if (!/\.(ts|mts|cts|js|mjs|cjs)$/.test(entry.name)) continue;
    // Test files stage their own ledger fixtures under temp roots; the
    // guard covers production sources only.
    if (/\.test\.(ts|mts|cts|js|mjs|cjs)$/.test(entry.name)) continue;
    if (skippedFileNames.has(entry.name)) continue;
    if (allowedFiles.has(rel)) continue;
    yield rel;
  }
}

test('no script source outside satellite-ledger.ts writes a ledger path', () => {
  const violations: string[] = [];
  for (const root of scanRoots) {
    for (const file of scriptFiles(root)) {
      const lines = readFileSync(join(repoRoot, file), 'utf8').split('\n');
      lines.forEach((line, index) => {
        if (/ledger/i.test(line) && writeCall.test(line)) {
          violations.push(file + ':' + (index + 1) + ': ' + line.trim());
        }
      });
    }
  }
  expect(violations).toEqual([]);
});
