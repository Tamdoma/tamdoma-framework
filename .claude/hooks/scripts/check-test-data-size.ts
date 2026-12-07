#!/usr/bin/env bun

// check-test-data-size.ts — the 512 KB single-file test-data cap (fixtures
// 3a with its corrections). A tracked test-data file (under test/, tests/,
// fixtures/, recordings/ or snapshots/, test source code excluded) over
// 512 KB fails cheap unless listed in
// .claude/hooks/tests/test-data-size-exceptions.txt. issues/ is excluded.
// Runs no tests; exits 1 naming every violation.

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';

const CEILING = 512 * 1024;

function isTestData(filePath: string): boolean {
  const parts = filePath.split('/');
  return parts.some((part) => /^(test|tests|fixtures|recordings|snapshots)$/.test(part));
}

const exceptions = new Set<string>();
const exceptionPath = path.join(process.cwd(), '.claude', 'hooks', 'tests', 'test-data-size-exceptions.txt');
if (fs.existsSync(exceptionPath)) {
  for (const line of fs.readFileSync(exceptionPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    exceptions.add(trimmed.split('|')[0].trim());
  }
}

const listed = spawnSync('git', ['ls-tree', '-r', '-l', '-z', 'HEAD'], { maxBuffer: 128 * 1024 * 1024 });
if (listed.status !== 0) {
  console.error(`test-data-size: git ls-tree failed: ${listed.stderr}`);
  process.exit(1);
}

const violations: string[] = [];
for (const line of listed.stdout.toString('utf8').split('\0')) {
  if (line === '') continue;
  const match = line.match(/^\d+ blob [0-9a-f]{40} +(\d+)\t(.+)$/);
  if (!match) continue;
  const size = Number(match[1]);
  const filePath = match[2];
  if (size <= CEILING) continue;
  if (filePath.startsWith('issues/')) continue;
  if (/\.test\.[^.]+$/.test(filePath)) continue;
  if (!isTestData(filePath)) continue;
  if (exceptions.has(filePath)) continue;
  violations.push(`${filePath}: ${Math.round(size / 1024)} KB over the 512 KB cap and not on test-data-size-exceptions.txt`);
}

if (violations.length > 0) {
  for (const violation of violations) console.error(`test-data-size: ${violation}`);
  console.error(`test-data-size: ${violations.length} violation(s)`);
  process.exit(1);
}
console.log('test-data-size: ok');
process.exit(0);
