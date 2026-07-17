#!/usr/bin/env bun
/**
 * Parallel-With Phase Flow Tests
 *
 * Validates structured phase targeting in validate-phase-sequence.ts.
 */

import * as path from 'path';
import * as fs from 'fs';
import { assertEqual } from './harness/asserts';
import type { EnforcementContext, NormalizedInvocation } from '../types';
import { rootSpecDir } from '../infrastructure/paths';

process.chdir(path.join(__dirname, '../../..'));

let passed = 0;
let failed = 0;
const results: Array<{ name: string; status: string; error?: string }> = [];

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    results.push({ name, status: 'PASS' });
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    results.push({ name, status: 'FAIL', error: (e as Error).message });
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected output to include "${needle}"`);
  }
}

const SPEC_ROOT = rootSpecDir();
const ROOT_STATE_PATH = path.join(SPEC_ROOT, 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.parallel-with-test-backup';
const WORKSPACE_STATE_PATH = path.join(SPEC_ROOT, 'workspaces', 'website', 'orchestrator', 'state.md');
const WORKSPACE_STATE_BACKUP = WORKSPACE_STATE_PATH + '.parallel-with-test-backup';
const ORIGINAL_STATE_ENV = process.env.TAMDOMA_STATE_PATH;

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function backupFile(source: string, backup: string): void {
  if (!fs.existsSync(source)) {
    return;
  }
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  fs.copyFileSync(source, backup);
}

function restoreFile(source: string, backup: string): void {
  if (fs.existsSync(backup)) {
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.copyFileSync(backup, source);
    fs.unlinkSync(backup);
    return;
  }
  if (fs.existsSync(source)) {
    fs.rmSync(source, { force: true });
  }
}

function backupState(): void {
  backupFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  backupFile(WORKSPACE_STATE_PATH, WORKSPACE_STATE_BACKUP);
}

function restoreState(): void {
  restoreFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  restoreFile(WORKSPACE_STATE_PATH, WORKSPACE_STATE_BACKUP);
  resetWorkspaceCache();
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---
mode: direct
workspace: website
---
`, 'utf8');
  resetWorkspaceCache();
}

function writeWorkspaceStateMd(content: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function loadPhaseSequence(): any {
  delete require.cache[require.resolve('../validation/validate-phase-sequence')];
  return require('../validation/validate-phase-sequence');
}

function skillInvocation(phase: string): NormalizedInvocation {
  return {
    tool: 'Skill',
    skillName: 'dev-build-astro',
    skillNameFromText: null,
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: {
      skill: 'dev-build-astro',
      mode: 'blueprint',
      blueprint: 'website/local-business-website',
      phase,
      scope: null,
      inputs: {},
      outputs: { log_path: '/.spec/workspaces/website/logs/test.md' }
    },
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {}
  };
}

console.log('\nParallel-With Phase Flow Tests');
console.log('='.repeat(50));

backupState();
activateWebsiteWorkspace();
process.env.TAMDOMA_STATE_PATH = WORKSPACE_STATE_PATH;

try {
  test('1. Parallel-with sibling allowed at slot boundary', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: 12
phase: development-data-extraction
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-component-build'
    });
    assertEqual(result.allowed, true, 'Spawning parallel-with sibling in same slot should be allowed');
  });

  test('2. Skipping past parallel-with cohort to next phase is blocked', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: 12
phase: development-data-extraction
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-page-assembly'
    });
    assertEqual(result.allowed, false, 'Skipping past the cohort slot should be blocked');
    assertContains(result.message, 'Skipped', 'Block message should mention skipping');
  });

  test('3. Return to prior phase from later index is allowed', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: 14
phase: development-page-assembly
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction'
    });
    assertEqual(result.allowed, true, 'Returning to a prior phase should be allowed');
  });

  test('4. Non-parallel phases block on forward skip', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: 4
phase: seo-planning
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'write-content',
      phaseName: 'content-writing-execution'
    });
    assertEqual(result.allowed, false, 'Skipping non-parallel phases should be blocked');
    assertContains(result.message, 'Skipped', 'Block message should mention skipping');
  });

  test('5. Duplicate skill without phase or scope is blocked', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: 14
phase: development-page-assembly
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro'
    });
    assertEqual(result.allowed, false, 'Duplicate skill without discriminator should be blocked');
    assertContains(result.message, 'appears in', 'Block message should mention duplicate phases');
    assertContains(result.message, 'disambiguate', 'Block message should request disambiguation');
  });

  test('6. Skill-path unknown handoff.phase blocks in Blueprint mode', () => {
    delete require.cache[require.resolve('../infrastructure/enforcement/rules/phase-sequence')];
    const ruleModule = require('../infrastructure/enforcement/rules/phase-sequence');
    const rule = ruleModule.default || ruleModule;

    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 12
phase: development-data-extraction
---
`);

    const result = rule.run(skillInvocation('nonexistent-phase'), { phase: 'pre' } satisfies EnforcementContext);

    const hasBlock = result.blocks && result.blocks.length > 0;
    assertEqual(hasBlock, true, 'Unknown handoff.phase in Blueprint mode should produce a block');
    if (hasBlock) {
      assertContains(result.blocks[0].message, 'Unknown phase', 'Block message should mention unknown phase');
      assertContains(result.blocks[0].message, 'nonexistent-phase', 'Block message should include the bad phase name');
    }
  });

  test('7. Skill path returns invalid extension selection as a blocking rule result', () => {
    delete require.cache[require.resolve('../infrastructure/enforcement/rules/phase-sequence')];
    const ruleModule = require('../infrastructure/enforcement/rules/phase-sequence');
    const rule = ruleModule.default || ruleModule;

    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: 12
phase: development-data-extraction
selected_extension_ids:
  - missing-extension
---
`);

    const result = rule.run(skillInvocation('development-data-extraction'), { phase: 'pre' } satisfies EnforcementContext);

    assertEqual(result.blocks.length, 1, 'Invalid selection should produce one blocking result');
    assertEqual(result.blocks[0].code, 'phase-sequence', 'Invalid selection should use the phase-sequence block lane');
    assertContains(result.blocks[0].message, 'Invalid extension selection', 'Block should preserve the typed invalid-selection diagnostic');
    assertEqual(result.blocks[0].message.includes('Phase sequence check failed'), false, 'Invalid selection should not enter the exception catch');
  });
} finally {
  restoreState();
  if (ORIGINAL_STATE_ENV === undefined) {
    delete process.env.TAMDOMA_STATE_PATH;
  } else {
    process.env.TAMDOMA_STATE_PATH = ORIGINAL_STATE_ENV;
  }
}

console.log('\n' + '='.repeat(50));
console.log(`Parallel-With Phase Flow Tests: ${passed} passed, ${failed} failed out of ${passed + failed} tests`);

if (failed > 0) {
  console.log('\nFailed tests:');
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log(`  - ${r.name}: ${r.error}`);
  });
  process.exit(1);
} else {
  console.log('\nAll parallel-with phase flow tests passed!');
  process.exit(0);
}
