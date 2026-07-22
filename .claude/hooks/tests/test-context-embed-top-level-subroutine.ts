#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import rule from '../infrastructure/enforcement/rules/context-embed';
import { repoRelativePath, repoRoot, rootSpecDir } from '../infrastructure/paths';
import type { RuleResult } from '../types';

import { test, finish } from './harness/test-harness';

function assertNoBlocks(result: RuleResult): void {
  if (result.blocks.length > 0) {
    throw new Error(`Expected no blocks, got ${JSON.stringify(result.blocks)}`);
  }
}

function assertHasNotice(result: RuleResult, code: string): void {
  if (!result.notices.some((notice) => notice.code === code)) {
    throw new Error(`Expected notice ${code}, got ${JSON.stringify(result.notices)}`);
  }
}

const TEST_ROOT = path.join(rootSpecDir(), '_test-context-embed');
const ROOTED_REPO_TEST_ROOT = path.join(repoRoot(), '.context-embed-test');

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
  fs.rmSync(ROOTED_REPO_TEST_ROOT, { recursive: true, force: true });
}

function runContextEmbed(unitSpecPath: string, brandVoicePath: string, subroutines: string[]): RuleResult {
  return rule.run({
    tool: 'Agent',
    skillName: 'write-content',
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: 'Execute write-content handoff',
    handoffPath: null,
    handoff: {
      skill: 'write-content',
      subroutines,
      inputs: {
        unit_spec_path: unitSpecPath,
        brand_voice_path: brandVoicePath
      }
    },
    skillPath: '.claude/skills/write-content/SKILL.md',
    filePath: null,
    content: null,
    model: null,
    raw: {}
  }, { phase: 'pre', sessionId: null });
}

console.log('Context Embed Top-Level Subroutine Tests');
console.log('========================================\n');

cleanup();
process.on('exit', cleanup);

test('top-level plural subroutines trigger unit execution context checks', () => {
  const { unitSpecPath, brandVoicePath } = setupFiles();

  const result = runContextEmbed(
    repoRelativePath(unitSpecPath),
    repoRelativePath(brandVoicePath),
    ['units/service-page']
  );

  assertNoBlocks(result);
  assertHasNotice(result, 'context-embed-validated');
});

test('plural mixed subroutines trigger unit execution context checks', () => {
  const { unitSpecPath, brandVoicePath } = setupFiles();

  const result = runContextEmbed(
    repoRelativePath(unitSpecPath),
    repoRelativePath(brandVoicePath),
    ['prep/extract-unit-specs', 'units/service-page']
  );

  assertNoBlocks(result);
  assertHasNotice(result, 'context-embed-validated');
});

test('rooted non-marker unit spec paths retain the repo-root convention', () => {
  fs.mkdirSync(ROOTED_REPO_TEST_ROOT, { recursive: true });
  fs.writeFileSync(
    path.join(ROOTED_REPO_TEST_ROOT, 'unit-spec.md'),
    `---
inputs:
  voice: "Embedded brand voice"
---
`,
    'utf8'
  );

  const result = runContextEmbed(
    '/.context-embed-test/unit-spec.md',
    '/.context-embed-test/brand-voice.md',
    ['units/service-page']
  );

  assertNoBlocks(result);
  assertHasNotice(result, 'context-embed-validated');
});

finish();
