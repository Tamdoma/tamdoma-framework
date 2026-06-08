#!/usr/bin/env bun

import { execFileSync } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const PAYLOAD_FILES: string[] = [
  'lifecycle.ts',
  'resolve-worktree.ts',
  'merge-branch.ts',
  'auto-commit-if-dirty.ts',
  'create-worktree.ts',
  'prune-worktree.ts',
  'classify-merged-issue-roots.ts',
  'audit-reference-index-drift.ts'
];

interface PayloadTarget {
  label: string;
  scriptsDir: string;
}

function repoRoot(): string {
  return path.resolve(__dirname, '../../..');
}

function sha256(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function assertByteIdentity(originFile: string, targetFile: string): void {
  const originHash = sha256(originFile);
  const targetHash = sha256(targetFile);
  if (originHash !== targetHash) {
    throw new Error(`Payload drift after copy: ${targetFile} (${targetHash}) differs from ${originFile} (${originHash})`);
  }
}

function copyPayload(originDir: string, target: PayloadTarget): void {
  fs.mkdirSync(target.scriptsDir, { recursive: true });
  for (const fileName of PAYLOAD_FILES) {
    const originFile = path.join(originDir, fileName);
    const targetFile = path.join(target.scriptsDir, fileName);
    fs.copyFileSync(originFile, targetFile);
    assertByteIdentity(originFile, targetFile);
  }
}

function runSelfTest(target: PayloadTarget): void {
  const selfTestFiles = [
    'lifecycle.ts',
    'classify-merged-issue-roots.ts',
    'audit-reference-index-drift.ts'
  ];
  for (const fileName of selfTestFiles) {
    execFileSync('bun', [path.join(target.scriptsDir, fileName), '--self-test'], { stdio: 'inherit' });
  }
}

function main(): void {
  const root = repoRoot();
  const originDir = path.join(root, 'issues', '.scripts');
  const home = os.homedir();
  const targets: PayloadTarget[] = [
    { label: 'claude', scriptsDir: path.join(home, '.claude', 'skills', 'init-issues', 'payload', 'issues', '.scripts') },
    { label: 'codex', scriptsDir: path.join(home, '.codex', 'skills', 'init-issues', 'payload', 'issues', '.scripts') }
  ];

  for (const fileName of PAYLOAD_FILES) {
    const originFile = path.join(originDir, fileName);
    if (!fs.existsSync(originFile)) {
      throw new Error(`Missing payload origin file: ${originFile}`);
    }
  }

  for (const target of targets) {
    copyPayload(originDir, target);
    runSelfTest(target);
    console.log(`refresh-init-issues-payload: refreshed ${target.label} payload at ${target.scriptsDir}`);
  }
}

main();
