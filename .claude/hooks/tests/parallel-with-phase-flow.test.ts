/**
 * Parallel-With Phase Flow Tests
 *
 * Validates structured phase targeting in validate-phase-sequence.ts.
 */

import * as path from 'path';
import * as fs from 'fs';

import { createTempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseIndex } from './harness/state-fixtures';
import type { EnforcementContext, NormalizedInvocation } from '../types';
import { afterAll, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('parallel-with-phase-flow-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['extensions'],
  ['schemas'],
  ['skills', 'dev-build-astro']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected output to include "${needle}"`);
  }
}

const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
const ORIGINAL_STATE_ENV = process.env.TAMDOMA_STATE_PATH;

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), `---
mode: blueprint
---
`, 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, `---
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

function loadPhaseSequence(): typeof import('../validation/validate-phase-sequence') {
  delete require.cache[require.resolve('../validation/validate-phase-sequence')];
  return require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');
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
      id: 'test-handoff',
      skill: 'dev-build-astro',
      mode: 'blueprint',
      blueprint: 'website/local-business-website',
      phase,
      inputs: {},
      outputs: { log_path: '/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-12-run.md' }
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

activateWebsiteWorkspace();
process.env.TAMDOMA_STATE_PATH = WORKSPACE_STATE_PATH;

test('1. Parallel-with sibling allowed at slot boundary', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: ${blueprintPhaseIndex('website/local-business-website', 'development-data-extraction')}
phase: development-data-extraction
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-component-build'
    });
    expect(result.allowed, 'Spawning parallel-with sibling in same slot should be allowed').toBe(true);
  });

  test('2. Skipping past parallel-with cohort to next phase is blocked', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: ${blueprintPhaseIndex('website/local-business-website', 'development-data-extraction')}
phase: development-data-extraction
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-assemble-batch',
      phaseName: 'development-page-assembly'
    });
    expect(result.allowed, 'Skipping past the cohort slot should be blocked').toBe(false);
    assertContains(result.message, 'Skipped', 'Block message should mention skipping');
  });

  test('3. Return to prior phase from later index is allowed', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: ${blueprintPhaseIndex('website/local-business-website', 'development-page-assembly')}
phase: development-page-assembly
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-extract-batch',
      phaseName: 'development-data-extraction'
    });
    expect(result.allowed, 'Returning to a prior phase should be allowed').toBe(true);
  });

  test('4. Non-parallel phases block on forward skip', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: ${blueprintPhaseIndex('website/local-business-website', 'seo-planning')}
phase: seo-planning
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'write-batch',
      phaseName: 'content-writing'
    });
    expect(result.allowed, 'Skipping non-parallel phases should be blocked').toBe(false);
    assertContains(result.message, 'Skipped', 'Block message should mention skipping');
  });

  test('5. Duplicate skill without phase or scope is blocked', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
current_phase_index: ${blueprintPhaseIndex('website/local-business-website', 'development-page-assembly')}
phase: development-page-assembly
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro'
    });
    expect(result.allowed, 'Duplicate skill without discriminator should be blocked').toBe(false);
    assertContains(result.message, 'appears in', 'Block message should mention duplicate phases');
    assertContains(result.message, 'disambiguate', 'Block message should request disambiguation');
  });

  test('6. Skill-path unknown handoff.phase blocks in Blueprint mode', () => {
    delete require.cache[require.resolve('../infrastructure/enforcement/rules/phase-sequence')];
    const ruleModule = require('../infrastructure/enforcement/rules/phase-sequence') as typeof import('../infrastructure/enforcement/rules/phase-sequence');
    const rule = ruleModule.default || ruleModule;

    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'development-data-extraction')}
phase: development-data-extraction
---
`);

    const result = rule.run(skillInvocation('nonexistent-phase'), { phase: 'pre', sessionId: null } satisfies EnforcementContext);

    const hasBlock = result.blocks && result.blocks.length > 0;
    expect(hasBlock, 'Unknown handoff.phase in Blueprint mode should produce a block').toBe(true);
    if (hasBlock) {
      assertContains(result.blocks[0].message, 'Unknown phase', 'Block message should mention unknown phase');
      assertContains(result.blocks[0].message, 'nonexistent-phase', 'Block message should include the bad phase name');
    }
  });

  test('7. Skill path returns invalid extension selection as a blocking rule result', () => {
    delete require.cache[require.resolve('../infrastructure/enforcement/rules/phase-sequence')];
    const ruleModule = require('../infrastructure/enforcement/rules/phase-sequence') as typeof import('../infrastructure/enforcement/rules/phase-sequence');
    const rule = ruleModule.default || ruleModule;

    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'development-data-extraction')}
phase: development-data-extraction
selected_extension_ids:
  - missing-extension
---
`);

    const result = rule.run(skillInvocation('development-data-extraction-prep'), { phase: 'pre', sessionId: null } satisfies EnforcementContext);

    expect(result.blocks.length, 'Invalid selection should produce one blocking result').toBe(1);
    expect(result.blocks[0].code, 'Invalid selection should use the phase-sequence block lane').toBe('phase-sequence');
    assertContains(result.blocks[0].message, 'Invalid extension selection', 'Block should preserve the typed invalid-selection diagnostic');
    expect(result.blocks[0].message.includes('Phase sequence check failed'), 'Invalid selection should not enter the exception catch').toBe(false);
  });
afterAll(() => {
  if (ORIGINAL_STATE_ENV === undefined) {
    delete process.env.TAMDOMA_STATE_PATH;
  } else {
    process.env.TAMDOMA_STATE_PATH = ORIGINAL_STATE_ENV;
  }
  cleanupFixture();
});
