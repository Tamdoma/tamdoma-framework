#!/usr/bin/env bun
/**
 * Shared Promotion Automation Tests
 *
 * Verifies:
 * - pre-execution ownership resolution writes outputs.ownership into the handoff
 * - subroutine ownership overrides skill-level defaults
 * - shared promotion moves canonical deliverables and writes forwarding metadata
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (error) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(error as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertTrue(actual: unknown, message: string): void {
  if (!actual) {
    throw new Error(`${message}: expected truthy value`);
  }
}

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const sourceRepoRoot = process.cwd();
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-promotion-automation-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;

const modulePath = path.join(__dirname, '..', 'infrastructure', 'shared-promotion.ts');
const promotionModule = require(modulePath) as {
  prepareHandoffOwnershipForExecution: (inputPath: string, skillName?: string) => { handoff: any; fullPath: string } | null;
  resolveEffectiveOwnership: (handoff: any, skillName?: string) => { ownership: 'workspace' | 'shared'; source: 'subroutine' | 'subroutine-conflict' | 'skill' | 'skill-manifest' | 'default' };
  promoteSharedDeliverableForHandoff: (inputPath: string) => { promoted: boolean; alreadyPromoted: boolean; error?: string };
};

function writeFile(relativePath: string, content: string): void {
  const fullPath = path.join(tempRoot, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function writeState(): void {
  writeFile('.spec/orchestrator/state.md', `---
mode: blueprint
blueprint: local-business-website
phase: brand-system
current_phase_index: 0
workspace: website
---

# State
`);
}

function copyRepoFile(relativePath: string): void {
  const sourcePath = path.join(sourceRepoRoot, relativePath);
  const destinationPath = path.join(tempRoot, relativePath);
  fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
  fs.writeFileSync(destinationPath, fs.readFileSync(sourcePath, 'utf8'), 'utf8');
}

function writeGitRepo(root: string = tempRoot): void {
  const opts = { cwd: root, stdio: 'ignore' as const, shell: false };
  spawnSync('git', ['init'], opts);
  spawnSync('git', ['config', 'user.email', 'codex@example.com'], opts);
  spawnSync('git', ['config', 'user.name', 'Codex'], opts);
}

function writeRealSkillAndSubroutine(): void {
  writeFile('.claude/workflow/orchestrator.md', '# orchestrator\n');
  copyRepoFile('.claude/skills/design-create-design-system/SKILL.md');
  copyRepoFile('.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md');
  writeFile('.claude/skills/design-create-design-system/subroutines/finalize/workspace-conflict-test.md', `---
name: finalize/workspace-conflict-test
parent_skill: design-create-design-system
description: Temporary test subroutine with workspace ownership.
outputs_written:
  - path: "[output_path]"
    description: Temporary conflicting ownership target
    ownership: workspace
---

# Temporary Test Subroutine
`);
}

function writeWorkspaceDefaultSkill(): void {
  writeFile('.claude/skills/test-workspace-default/SKILL.md', `---
name: test-workspace-default
description: Test skill without shared output scope.
workspace: test
---

# Workspace Default Test Skill
`);
}

function writeLocalDeliverable(): void {
  writeFile('.spec/workspaces/website/deliverables/design/brand-tokens/tokens.yaml', 'meta:\n  project: test\n');
  writeFile('.spec/workspaces/website/logs/test-owned-skill/run.md', '# log\n');
}

function writeTrackedHandoff(relativePath: string, ownership?: string): void {
  const handoff = {
    $schema: 'handoff-v1',
    skill: 'design-create-design-system',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'brand-system',
    subroutines: ['finalize/brand-tokens'],
    inputs: {
      output_path: '.spec/workspaces/website/deliverables/design/brand-tokens/'
    },
    outputs: {
      deliverable_dir: '.spec/workspaces/website/deliverables/design/brand-tokens/',
      log_path: '.spec/workspaces/website/logs/test-owned-skill/run.md',
      ...(ownership === undefined ? {} : { ownership })
    },
    user_confirmation: { proceed: true }
  };
  writeFile(relativePath, `${JSON.stringify(handoff, null, 2)}\n`);
}

function writeDesignSkillHandoff(relativePath: string, deliverableName: string, ownership?: string): void {
  const handoff = {
    $schema: 'handoff-v1',
    skill: 'design-create-design-system',
    mode: 'direct',
    inputs: {
      output_path: `.spec/workspaces/website/deliverables/design/${deliverableName}/`
    },
    outputs: {
      deliverable_dir: `.spec/workspaces/website/deliverables/design/${deliverableName}/`,
      log_path: `.spec/workspaces/website/logs/design-create-design-system/${deliverableName}.md`,
      ...(ownership === undefined ? {} : { ownership })
    },
    user_confirmation: { proceed: true }
  };
  writeFile(relativePath, `${JSON.stringify(handoff, null, 2)}\n`);
}

function writeWorkspaceDefaultHandoff(relativePath: string, deliverableName: string): void {
  const handoff = {
    $schema: 'handoff-v1',
    skill: 'test-workspace-default',
    mode: 'direct',
    inputs: {
      output_path: `.spec/workspaces/website/deliverables/design/${deliverableName}/`
    },
    outputs: {
      deliverable_dir: `.spec/workspaces/website/deliverables/design/${deliverableName}/`,
      log_path: `.spec/workspaces/website/logs/design-create-design-system/${deliverableName}.md`
    },
    user_confirmation: { proceed: true }
  };
  writeFile(relativePath, `${JSON.stringify(handoff, null, 2)}\n`);
}

console.log('\nShared Promotion Automation Tests');
console.log('='.repeat(50));

try {
  writeGitRepo();
  writeState();
  writeRealSkillAndSubroutine();
  writeWorkspaceDefaultSkill();
  writeLocalDeliverable();
  writeTrackedHandoff('.spec/workspaces/website/orchestrator/handoffs/shared.json', 'workspace');
  spawnSync('git', ['add', '.'], { cwd: tempRoot, stdio: 'ignore', shell: false });
  spawnSync('git', ['commit', '-m', 'test fixtures'], { cwd: tempRoot, stdio: 'ignore', shell: false });

  test('subroutine ownership wins over explicit handoff and skill manifest output scope', () => {
    const handoff = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'shared.json'), 'utf8'));
    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'design-create-design-system');
    assertEqual(resolved.ownership, 'shared', 'Resolved ownership');
    assertEqual(resolved.source, 'subroutine', 'Ownership source');

    const prepared = promotionModule.prepareHandoffOwnershipForExecution('.spec/workspaces/website/orchestrator/handoffs/shared.json', 'design-create-design-system');
    assertTrue(prepared, 'Expected prepared handoff');
    assertEqual(prepared!.handoff.outputs.ownership, 'shared', 'Resolved ownership');

    const persisted = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'shared.json'), 'utf8'));
    assertEqual(persisted.outputs.ownership, 'shared', 'Persisted ownership');
  });

  test('cross-entry ownership conflict is detected without writeback', () => {
    const handoffPath = '.spec/workspaces/website/orchestrator/handoffs/conflict.json';
    const handoff = {
      $schema: 'handoff-v1',
      skill: 'design-create-design-system',
      mode: 'direct',
      subroutines: ['finalize/brand-tokens', 'finalize/workspace-conflict-test'],
      inputs: {
        output_path: '.spec/workspaces/website/deliverables/design/brand-tokens/'
      },
      outputs: {
        deliverable_dir: '.spec/workspaces/website/deliverables/design/brand-tokens/',
        log_path: '.spec/workspaces/website/logs/test-owned-skill/run.md'
      },
      user_confirmation: { proceed: true }
    };
    writeFile(handoffPath, `${JSON.stringify(handoff, null, 2)}\n`);

    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'design-create-design-system');
    assertEqual(resolved.source, 'subroutine-conflict', 'Ownership source');

    const prepared = promotionModule.prepareHandoffOwnershipForExecution(handoffPath, 'design-create-design-system');
    assertTrue(prepared, 'Expected prepared conflict handoff');

    const persisted = JSON.parse(fs.readFileSync(path.join(tempRoot, handoffPath), 'utf8'));
    assertEqual(persisted.outputs.ownership, undefined, 'Conflict should not write partial ownership state');
  });

  test('promoteSharedDeliverableForHandoff moves canonical deliverable to shared and leaves markers', () => {
    const result = promotionModule.promoteSharedDeliverableForHandoff('.spec/workspaces/website/orchestrator/handoffs/shared.json');
    assertTrue(result.promoted || result.alreadyPromoted, `Promotion should succeed: ${result.error || 'unknown error'}`);

    const sharedRoot = path.join(tempRoot, '.spec/shared/deliverables/design/brand-tokens');
    const localRoot = path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'design', 'brand-tokens');

    assertTrue(fs.existsSync(path.join(sharedRoot, 'tokens.yaml')), 'Shared tokens.yaml should exist');
    assertTrue(fs.existsSync(path.join(sharedRoot, 'promotion.yaml')), 'promotion.yaml should exist');
    assertTrue(fs.existsSync(path.join(localRoot, 'promoted-to.txt')), 'promoted-to.txt should exist');
  });

  test('skill manifest output scope resolves and auto-promotes without a subroutine', () => {
    writeFile('.spec/workspaces/website/deliverables/design/direct-brand-tokens/tokens.yaml', 'meta:\n  project: direct\n');
    writeDesignSkillHandoff('.spec/workspaces/website/orchestrator/handoffs/direct-shared.json', 'direct-brand-tokens');

    spawnSync('git', ['add', '.'], { cwd: tempRoot, stdio: 'ignore', shell: false });

    const handoff = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'direct-shared.json'), 'utf8'));
    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'design-create-design-system');
    assertEqual(resolved.ownership, 'shared', 'Resolved ownership');
    assertEqual(resolved.source, 'skill-manifest', 'Ownership source');

    const prepared = promotionModule.prepareHandoffOwnershipForExecution('.spec/workspaces/website/orchestrator/handoffs/direct-shared.json', 'design-create-design-system');
    assertTrue(prepared, 'Expected prepared direct handoff');
    assertEqual(prepared!.handoff.outputs.ownership, 'shared', 'Missing ownership should use skill manifest output scope');

    const result = promotionModule.promoteSharedDeliverableForHandoff('.spec/workspaces/website/orchestrator/handoffs/direct-shared.json');
    assertTrue(result.promoted || result.alreadyPromoted, `Direct-mode promotion should succeed: ${result.error || 'unknown error'}`);
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec/shared/deliverables/design/direct-brand-tokens/tokens.yaml')), 'Shared direct-mode tokens.yaml should exist');
  });

  test('explicit handoff ownership overrides skill manifest output scope', () => {
    writeDesignSkillHandoff('.spec/workspaces/website/orchestrator/handoffs/explicit-workspace.json', 'explicit-workspace-brand-tokens', 'workspace');

    const handoff = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'explicit-workspace.json'), 'utf8'));
    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'design-create-design-system');
    assertEqual(resolved.ownership, 'workspace', 'Resolved ownership');
    assertEqual(resolved.source, 'skill', 'Ownership source');
  });

  test('workspace-owned outputs remain local when no output scope is declared', () => {
    writeFile('.spec/workspaces/website/deliverables/design/workspace-brand-tokens/tokens.yaml', 'meta:\n  project: workspace\n');
    writeWorkspaceDefaultHandoff('.spec/workspaces/website/orchestrator/handoffs/workspace-default.json', 'workspace-brand-tokens');

    const handoff = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'workspace-default.json'), 'utf8'));
    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'test-workspace-default');
    assertEqual(resolved.ownership, 'workspace', 'Resolved ownership');
    assertEqual(resolved.source, 'default', 'Ownership source');

    const prepared = promotionModule.prepareHandoffOwnershipForExecution('.spec/workspaces/website/orchestrator/handoffs/workspace-default.json', 'test-workspace-default');
    assertTrue(prepared, 'Expected prepared workspace handoff');
    assertEqual(prepared!.handoff.outputs.ownership, 'workspace', 'Missing ownership should default to workspace');

    const result = promotionModule.promoteSharedDeliverableForHandoff('.spec/workspaces/website/orchestrator/handoffs/workspace-default.json');
    assertEqual(result.attempted, false, 'Workspace-owned outputs should not attempt promotion');
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'design', 'workspace-brand-tokens', 'tokens.yaml')), 'Workspace-local deliverable should remain in place');
  });
} finally {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
}

console.log('\n' + '='.repeat(50));
console.log(`Shared Promotion Automation Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
