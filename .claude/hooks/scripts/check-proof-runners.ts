#!/usr/bin/env bun

// check-proof-runners.ts — the proof-runner brake (regrowth 2a, cut-rule D4).
// A tracked run-*-proof.{ts,mjs,js} script outside issues/ is a one-time
// proof runner. Each must be referenced: imported or spawned by a tracked
// test file or verify step, or named as its capture command by a kept
// recording's stamp (meta.json, evidence.json, PROVENANCE.md). An
// unreferenced runner is garbage left after its proof and fails cheap.
// Runs no tests; exits 1 naming every unreferenced runner.

import * as fs from 'fs';
import { spawnSync } from 'child_process';

const PROOF_RUNNER = /(?:^|\/)run-[\w.-]*proof\.(?:ts|mjs|js)$/;
const STAMP_FILE = /(?:^|\/)(?:meta\.json|evidence\.json|PROVENANCE\.md)$/;

function gitFiles(): string[] {
  const listed = spawnSync('git', ['ls-files'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (listed.status !== 0) {
    console.error(`proof-runners: git ls-files failed: ${listed.stderr}`);
    process.exit(1);
  }
  return listed.stdout.split('\n').filter((line) => line !== '' && !line.startsWith('issues/'));
}

const tracked = gitFiles();
const runners = tracked.filter((file) => PROOF_RUNNER.test(file));

// Referencing surfaces: test files, package scripts, recording stamps. A
// runner is referenced when its path or basename appears in one of them.
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
const scriptText = Object.values(manifest.scripts).join('\n');
const testFiles = tracked.filter((file) => /\.test\.[^.]+$/.test(file));
const stampFiles = tracked.filter((file) => STAMP_FILE.test(file) && /(?:^|\/)(fixtures|recordings)\//.test(file));

function referencedBy(runner: string): string | null {
  const basename = runner.split('/').pop() as string;
  const stem = basename.replace(/\.(?:ts|mjs|js)$/, '');
  if (scriptText.includes(runner) || scriptText.includes(basename)) return 'package.json script';
  for (const testFile of testFiles) {
    let content: string;
    try {
      content = fs.readFileSync(testFile, 'utf8');
    } catch {
      continue;
    }
    if (content.includes(runner) || content.includes(basename) || content.includes(stem)) {
      return testFile;
    }
  }
  for (const stamp of stampFiles) {
    let content: string;
    try {
      content = fs.readFileSync(stamp, 'utf8');
    } catch {
      continue;
    }
    if (content.includes(runner) || content.includes(basename) || content.includes(stem)) {
      return stamp;
    }
  }
  return null;
}

const violations: string[] = [];
for (const runner of runners) {
  const reference = referencedBy(runner);
  if (reference === null) {
    violations.push(`${runner}: no test file, verify step or recording stamp references it`);
  }
}

if (violations.length > 0) {
  for (const violation of violations) console.error(`proof-runners: ${violation}`);
  console.error(`proof-runners: ${violations.length} violation(s)`);
  process.exit(1);
}
console.log(`proof-runners: ok (${runners.length} proof runners, all referenced)`);
process.exit(0);
