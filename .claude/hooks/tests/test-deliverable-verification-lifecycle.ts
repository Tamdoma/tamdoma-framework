#!/usr/bin/env bun
/**
 * Deliverable Verification Lifecycle Tests
 */

import * as fs from 'fs';
import * as path from 'path';
import { runDeliverableVerification } from '../infrastructure/deliverable-verification';
import { evaluateVerificationDisposition } from '../posttool/posttool-core';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  [FAIL] ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertTrue(actual: boolean, msg: string): void {
  if (!actual) {
    throw new Error(`${msg}: expected true, got false`);
  }
}

const TEST_ROOT = path.join(process.cwd(), '.tmp');
fs.mkdirSync(TEST_ROOT, { recursive: true });
const TEMP_ROOT = fs.mkdtempSync(path.join(TEST_ROOT, 'deliverable-verification-'));

function writeTempFile(relativePath: string, content: string): string {
  const fullPath = path.join(TEMP_ROOT, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
  return fullPath;
}

function repoStylePath(fullPath: string): string {
  return path.relative(process.cwd(), fullPath).replaceAll('\\', '/');
}

console.log('Deliverable Verification Lifecycle Tests');
console.log('==================================================\n');

test('runDeliverableVerification passes when log and deliverable exist', () => {
  const deliverablePath = writeTempFile('deliverables/output.md', '# Real content\n');
  const logPath = writeTempFile(
    'logs/run.md',
    ['# Log', '## Deliverables Created', `- ${repoStylePath(deliverablePath)}`].join('\n')
  );

  const result = runDeliverableVerification(repoStylePath(logPath), {
    outputs: {
      deliverable_path: repoStylePath(deliverablePath)
    }
  });

  assertTrue(result.passed, 'verification should pass');
});

test('runDeliverableVerification fails when placeholder text is present', () => {
  const deliverablePath = writeTempFile('deliverables/placeholder.md', '# [TODO]\n');
  const logPath = writeTempFile(
    'logs/placeholder.md',
    ['# Log', '## Deliverables Created', `- ${repoStylePath(deliverablePath)}`].join('\n')
  );

  const result = runDeliverableVerification(repoStylePath(logPath), {
    outputs: {
      deliverable_path: repoStylePath(deliverablePath)
    }
  });

  assertEqual(result.passed, false, 'verification should fail');
});

test('evaluateVerificationDisposition blocks shared outputs when handoff path is missing', () => {
  const deliverablePath = writeTempFile('shared/tokens.md', '# Tokens\n');
  const logPath = writeTempFile(
    'logs/shared.md',
    ['# Log', '## Deliverables Created', `- ${repoStylePath(deliverablePath)}`].join('\n')
  );

  const result = evaluateVerificationDisposition({
    skillName: 'design-create-design-system',
    logPath: repoStylePath(logPath),
    handoff: {
      skill: 'design-create-design-system',
      inputs: {},
      outputs: {
        log_path: repoStylePath(logPath),
        deliverable_path: repoStylePath(deliverablePath),
        ownership: 'shared'
      }
    },
    handoffPath: null
  });

  assertEqual(result.disposition, 'blocked', 'shared outputs should block without handoff path');
});

console.log('\n==================================================');
console.log(`Deliverable Verification Lifecycle Tests: ${passed} passed, ${failed} failed`);

fs.rmSync(TEMP_ROOT, { recursive: true, force: true });

if (failed > 0) {
  process.exit(1);
}
