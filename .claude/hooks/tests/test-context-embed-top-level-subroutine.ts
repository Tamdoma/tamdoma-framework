#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

const rule = require('../infrastructure/enforcement/rules/context-embed').default;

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
    console.log(`    ${(e as Error).message}`);
  }
}

function assertNoBlocks(result: any): void {
  const blocks = result.blocks || [];
  if (blocks.length > 0) {
    throw new Error(`Expected no blocks, got ${JSON.stringify(blocks)}`);
  }
}

function assertHasNotice(result: any, code: string): void {
  const notices = result.notices || [];
  if (!notices.some((notice: any) => notice.code === code)) {
    throw new Error(`Expected notice ${code}, got ${JSON.stringify(notices)}`);
  }
}

const TEST_ROOT = path.join(process.cwd(), '.spec', '_test-context-embed');

function setupFiles(): { unitSpecPath: string; brandVoicePath: string } {
  fs.mkdirSync(TEST_ROOT, { recursive: true });

  const unitSpecPath = path.join(TEST_ROOT, 'unit-spec.md');
  const brandVoicePath = path.join(TEST_ROOT, 'brand-voice.md');

  fs.writeFileSync(
    unitSpecPath,
    `---
inputs:
  voice: "Embedded brand voice"
---
`,
    'utf8'
  );
  fs.writeFileSync(brandVoicePath, '# voice\n', 'utf8');

  return { unitSpecPath, brandVoicePath };
}

function cleanup(): void {
  fs.rmSync(TEST_ROOT, { recursive: true, force: true });
}

console.log('Context Embed Top-Level Subroutine Tests');
console.log('========================================\n');

cleanup();
process.on('exit', cleanup);

test('top-level plural subroutines trigger unit execution context checks', () => {
  const { unitSpecPath, brandVoicePath } = setupFiles();

  const result = rule.run({
    tool: 'Task',
    skillName: 'write-content',
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: 'Execute write-content handoff',
    handoffPath: null,
    handoff: {
      skill: 'write-content',
      subroutines: ['units/service-page'],
      inputs: {
        unit_spec_path: path.relative(process.cwd(), unitSpecPath).replace(/\\/g, '/'),
        brand_voice_path: path.relative(process.cwd(), brandVoicePath).replace(/\\/g, '/')
      }
    },
    skillPath: '.claude/skills/write-content/SKILL.md',
    filePath: null,
    content: null,
    model: null,
    raw: {}
  }, { phase: 'pre' });

  assertNoBlocks(result);
  assertHasNotice(result, 'context-embed-validated');
});

test('plural mixed subroutines trigger unit execution context checks', () => {
  const { unitSpecPath, brandVoicePath } = setupFiles();

  const result = rule.run({
    tool: 'Task',
    skillName: 'write-content',
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: 'Execute write-content handoff',
    handoffPath: null,
    handoff: {
      skill: 'write-content',
      subroutines: ['prep/extract-unit-specs', 'units/service-page'],
      inputs: {
        unit_spec_path: path.relative(process.cwd(), unitSpecPath).replace(/\\/g, '/'),
        brand_voice_path: path.relative(process.cwd(), brandVoicePath).replace(/\\/g, '/')
      }
    },
    skillPath: '.claude/skills/write-content/SKILL.md',
    filePath: null,
    content: null,
    model: null,
    raw: {}
  }, { phase: 'pre' });

  assertNoBlocks(result);
  assertHasNotice(result, 'context-embed-validated');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
