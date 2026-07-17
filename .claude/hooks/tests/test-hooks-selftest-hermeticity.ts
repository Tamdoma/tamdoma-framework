#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { assert } from './harness/asserts';
import { finish, test } from './harness/test-harness';

interface SourceMatch {
  file: string;
  line: number;
  source: string;
}

const TEST_ROOT = path.join(process.cwd(), '.claude', 'hooks', 'tests');
const PATHS_FILE = path.join(process.cwd(), '.claude', 'hooks', 'infrastructure', 'paths.ts');

function tsFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return tsFiles(fullPath);
    }
    return entry.name.endsWith('.ts') ? [fullPath] : [];
  });
}

function matches(filePath: string, pattern: RegExp): SourceMatch[] {
  return fs.readFileSync(filePath, 'utf8').split(/\r?\n/).flatMap((source, index) =>
    pattern.test(source)
      ? [{ file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'), line: index + 1, source: source.trim() }]
      : []
  );
}

test('fixture lane has no direct control-root spec construction', () => {
  const patterns: RegExp[] = [
    /path\.join\(\s*process\.cwd\(\)\s*,\s*['"]\.spec['"]/,
    /path\.join\(\s*process\.cwd\(\)\s*,\s*\w+\.replace\(/,
    /resolveInRepo\(\s*['"]\.spec['"]/,
    /process\.cwd\(\)\s*\+\s*['"][/\\]\.spec/
  ];
  const offenders = tsFiles(TEST_ROOT).flatMap((filePath) =>
    patterns.flatMap((pattern) => matches(filePath, pattern))
  );
  assert(offenders.length === 0, `live .spec construction found: ${JSON.stringify(offenders)}`);
});

test('paths owns the only production-default resolveInRepo spec construction', () => {
  const matchesInPaths = matches(PATHS_FILE, /resolveInRepo\(\s*['"]\.spec['"]\s*\)/);
  assert(
    matchesInPaths.length === 1 && matchesInPaths[0].source.includes('testRoot ? path.resolve(testRoot)'),
    `canonical spec resolver drift: ${JSON.stringify(matchesInPaths)}`
  );
});

test('parity repo-file fixtures use the canonical spec-aware resolver', () => {
  const source = fs.readFileSync(path.join(process.cwd(), '.claude/hooks/tests/harness/run-hook.ts'), 'utf8');
  assert(
    source.includes('const fullPath = resolveRepoPathField(repoRelativePath);'),
    'run-hook repo-file fixtures must resolve through the spec-aware path seam'
  );
});

test('explicit child project-root rebinds preserve or deliberately bind sandbox state', () => {
  const offenders: SourceMatch[] = [];
  for (const filePath of tsFiles(TEST_ROOT)) {
    if (filePath === __filename) {
      continue;
    }
    const source = fs.readFileSync(filePath, 'utf8');
    const lines = source.split(/\r?\n/);
    for (let index = 0; index < lines.length; index++) {
      if (!lines[index].includes('CLAUDE_PROJECT_DIR:')) {
        continue;
      }
      const window = lines.slice(Math.max(0, index - 4), index + 5).join('\n');
      if (
        !window.includes('...process.env')
        && !window.includes('TAMDOMA_TEST_SPEC_ROOT')
        && !window.includes('...invalidEnvironment')
      ) {
        offenders.push({
          file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
          line: index + 1,
          source: lines[index].trim()
        });
      }
    }
  }
  assert(offenders.length === 0, `child sandbox propagation drift: ${JSON.stringify(offenders)}`);
});

finish();
