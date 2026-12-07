#!/usr/bin/env bun

// check-test-timeouts.ts — the K2 cheap scan. Fails when:
//   1. any package script carries --timeout=<n> with n > 10000 or a bun test
//      invocation without a --timeout flag at all;
//   2. any package script carries --pass-with-no-tests;
//   3. a tracked test file holds a per-case timeout above 10000: a
//      `timeout: <n>` property with n > 10000, or a trailing `, <n>)` numeric
//      literal over 10000 on a test/it/describe call line.
// K2 has no exception list (door decision W2). Runs no tests.

import * as fs from 'fs';
import { spawnSync } from 'child_process';

const violations: string[] = [];

// ---- package scripts ----
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
for (const [name, body] of Object.entries(manifest.scripts)) {
  if (body.includes('--pass-with-no-tests')) {
    violations.push(`package.json script ${name}: carries --pass-with-no-tests`);
  }
  if (!/\bbun test\b/.test(body)) continue;
  const timeouts = [...body.matchAll(/--timeout=(\d+)/g)].map((match) => Number(match[1]));
  if (timeouts.length === 0) {
    violations.push(`package.json script ${name}: bun test invocation without --timeout`);
  }
  for (const timeout of timeouts) {
    if (timeout > 10000) {
      violations.push(`package.json script ${name}: --timeout=${timeout} over the 10000 ceiling`);
    }
  }
}

// ---- tracked test files: per-case timeouts only ----
// A per-case timeout is a `timeout: <n>` property or trailing numeric
// argument inside a test/it/describe call. Spawned-child timeouts
// (spawnSync timeout: <n> options) are process guards, not case timeouts,
// and are out of scope for this scan; K2's runtime enforcement is the lane
// --timeout=10000.
const listed = spawnSync('git', ['ls-files'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
if (listed.status !== 0) {
  console.error(`test-timeouts: git ls-files failed: ${listed.stderr}`);
  process.exit(1);
}
const testFiles = listed.stdout.split('\n').filter((line) => line !== '' && /\.test\.[^.]+$/.test(line) && !line.startsWith('issues/'));

const OPENER = /\b(?:test|it|describe)(?:\.\w+)*\s*\(/;
const SPAWN_OPEN = /\b(?:spawnSync|spawn|execFileSync|execSync|execFile|exec)\s*\(|Bun\.spawn(?:Sync)?\s*\(/;

for (const file of testFiles) {
  let content: string;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const lines = content.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!OPENER.test(line)) continue;
    // scan the opener line plus up to 4 continuation lines, stopping at a
    // spawn opener (a timeout there belongs to the child process)
    let context = line;
    for (let ahead = 1; ahead <= 4 && index + ahead < lines.length; ahead += 1) {
      if (OPENER.test(lines[index + ahead])) break;
      if (/\)\s*=>\s*\{?\s*$/.test(lines[index + ahead - 1])) break;
      context += '\n' + lines[index + ahead];
    }
    if (SPAWN_OPEN.test(context)) continue;
    for (const match of context.matchAll(/timeout:\s*(\d{5,})/g)) {
      if (Number(match[1]) > 10000) {
        violations.push(`${file}:${index + 1}: per-case timeout: ${match[1]} over the 10000 ceiling`);
      }
    }
    const trailing = line.match(/,\s*(\d{4,})\s*\)\s*;?\s*$/);
    if (trailing && Number(trailing[1]) > 10000) {
      violations.push(`${file}:${index + 1}: per-case timeout ${trailing[1]} over the 10000 ceiling`);
    }
  }
}

if (violations.length > 0) {
  for (const violation of violations) console.error(`test-timeouts: ${violation}`);
  console.error(`test-timeouts: ${violations.length} violation(s)`);
  process.exit(1);
}
console.log(`test-timeouts: ok (${testFiles.length} test files scanned)`);
process.exit(0);
