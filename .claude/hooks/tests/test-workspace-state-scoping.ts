#!/usr/bin/env bun
/**
 * Workspace State Scoping Tests
 *
 * Covers the live root-sentinel vs workspace-execution split:
 * - ensure-spec-exists scaffolding policy
 * - hook-state writes under workspace scope
 * - phase/state readers use workspace state
 * - validators accept active-workspace runtime paths
 * - posttool flows persist workspace-local state and advancement
 * - blueprint readers resolve active-workspace package blueprints
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, SpawnSyncReturns } from 'child_process';
import { test as runTest, finish } from './harness/test-harness';
import { assertEqual, assertTrue, assertFalse } from './harness/asserts';
import { setTestSpecRoot } from '../infrastructure/paths';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetRepo();
    fn();
  });
}

function assertContains(actual: string, needle: string, message: string): void {
  if (!actual.includes(needle)) {
    throw new Error(`${message}: expected "${actual}" to include "${needle}"`);
  }
}

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-state-scoping-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;
setTestSpecRoot(path.join(tempRoot, '.spec'));
fs.mkdirSync(path.join(tempRoot, '.claude', 'schemas'), { recursive: true });
fs.copyFileSync(
  path.join(__dirname, '..', '..', 'schemas', 'operator-invariant.schema.yaml'),
  path.join(tempRoot, '.claude', 'schemas', 'operator-invariant.schema.yaml')
);

const pathsModule = require(path.join(__dirname, '..', 'infrastructure', 'paths.ts')) as {
  resetWorkspaceCache: () => void;
  specPath: (...segments: string[]) => string;
};
const hookStateModule = require(path.join(__dirname, '..', 'infrastructure', 'hook-state.ts')) as {
  setPendingLogRead: (logPath: string) => void;
  findMatchingPendingLogPath: (filePath: string) => string | null;
  readHookState: () => Record<string, unknown>;
  invalidateCache: () => void;
  advancePhase: () => { from: string; to: string } | null;
};
const phaseActorModule = require(path.join(__dirname, '..', 'infrastructure', 'phase-actor.ts')) as {
  getCurrentPhaseActor: () => { status: string; value?: { actor: string; phase: string } | null };
  invalidatePhaseSkillCache: () => void;
};
const skillRegistryModule = require(path.join(__dirname, '..', 'infrastructure', 'skill-registry.ts')) as {
  invalidateCache: () => void;
};
const { ensureSpecExists } = require(path.join(__dirname, '..', 'infrastructure', 'ensure-spec-exists.ts')) as {
  ensureSpecExists: () => { created: boolean; warning?: string };
};
const { validatePhaseSequence } = require(path.join(__dirname, '..', 'validation', 'validate-phase-sequence.ts')) as {
  validatePhaseSequence: (request: { phaseName?: string; skillName?: string }) => { allowed: boolean; message: string };
};
const { validateHandoffSchema } = require(path.join(__dirname, '..', 'validation', 'validate-handoff-schema.ts')) as {
  validateHandoffSchema: (handoff: unknown, invokedSkill?: string) => { valid: boolean; errors: string[]; warnings: string[] };
};
const { validateSpecPath } = require(path.join(__dirname, '..', 'validation', 'validate-spec-path.ts')) as {
  validateSpecPath: (filePath: string) => { allowed: boolean; message: string };
};
const { validateOrchestratorWork } = require(path.join(__dirname, '..', 'validation', 'validate-orchestrator-work.ts')) as {
  validateOrchestratorWork: (toolName: string, toolInput: Record<string, unknown>) => { allowed: boolean; type?: string };
};
const manifestRule = require(path.join(__dirname, '..', 'infrastructure', 'enforcement', 'rules', 'manifest-enforcement.ts')).default as {
  run: (invocation: Record<string, unknown>, ctx: Record<string, unknown>) => { blocks: Array<{ code: string; message: string }> };
};

const posttoolAgentScript = path.join(__dirname, '..', 'posttool', 'posttool-agent.ts');

function invalidateCaches(): void {
  pathsModule.resetWorkspaceCache();
  hookStateModule.invalidateCache();
  phaseActorModule.invalidatePhaseSkillCache();
  skillRegistryModule.invalidateCache();
}

function resetRepo(): void {
  for (const entry of ['.spec', 'website', '.claude']) {
    fs.rmSync(path.join(tempRoot, entry), { recursive: true, force: true });
  }

  fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'patches'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', 'templates'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces', 'global', 'blueprints'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.claude', 'skills', 'write-content'), { recursive: true });

  fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'config.md'), `---
mode: direct
---

# Config
`, 'utf8');
  fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator', 'state.md'), `---
last_updated: null
workspace:
---

# Project State
`, 'utf8');
  fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', 'templates', 'workspace-state-template.md'), `---
mode: direct
workspace: null
phase: null
active_agent: null
blocked: false
last_updated: null
---

# Workspace State
`, 'utf8');
  fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'patches', '.gitkeep'), '', 'utf8');
  fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'manifest.yaml'), `name: website
scope: named
default_artifact_root: website/
default_planning_root: .spec/workspaces/website/
`, 'utf8');
  fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'global', 'manifest.yaml'), `name: global
scope: global
default_artifact_root: null
default_planning_root: .spec/workspaces/global/
`, 'utf8');
  fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints', 'mini-workspace.md'), `---
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: content-writing-prep
    skill: write-content
    checkpoint: false
  - name: approval
    skill: manual
    checkpoint: true
    actor: user
---

# Mini Workspace Blueprint
`, 'utf8');
  fs.writeFileSync(path.join(tempRoot, '.claude', 'skills', 'write-content', 'SKILL.md'), `---
name: write-content
---

# Skill
`, 'utf8');

  invalidateCaches();
}

function rootStatePath(): string {
  return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
}

function workspaceStatePath(workspace = 'website'): string {
  return path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md');
}

function workspaceHookStatePath(workspace = 'website'): string {
  return path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', '.hook-state.json');
}

function writeRootState(frontmatter: string): void {
  const target = rootStatePath();
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
  invalidateCaches();
}

function writeWorkspaceState(frontmatter: string, workspace = 'website'): void {
  const target = workspaceStatePath(workspace);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Workspace State\n`, 'utf8');
  invalidateCaches();
}

function readFile(filePath: string): string {
  return fs.readFileSync(filePath, 'utf8');
}

function writeRepoFile(repoPath: string, content: string): void {
  const target = path.join(tempRoot, repoPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
}

function runPosttoolAgent(input: Record<string, unknown>): SpawnSyncReturns<string> {
  return spawnSync('bun', [posttoolAgentScript], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify(input),
    encoding: 'utf8'
  });
}

console.log('\nWorkspace State Scoping Tests');
console.log('='.repeat(50));

try {
  test('ensureSpecExists seeds root template first, then active workspace execution surfaces', () => {
    const rootOnly = ensureSpecExists();
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'config.md')), 'root config should exist');
    assertFalse(fs.existsSync(workspaceStatePath()), 'workspace state should not exist before activation');
    assertFalse(fs.existsSync(path.join(tempRoot, 'website')), 'workspace artifact root should not exist before activation');

    writeRootState(`last_updated: null
workspace: website`);
    const workspaceSeed = ensureSpecExists();
    assertTrue(workspaceSeed.created || rootOnly.created, 'scaffolding should report created work');
    assertTrue(fs.existsSync(workspaceStatePath()), 'workspace state should be seeded');
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs')), 'workspace handoffs dir should exist');
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables')), 'workspace deliverables dir should exist');
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs')), 'workspace logs dir should exist');
    assertTrue(fs.existsSync(path.join(tempRoot, 'website')), 'workspace artifact root should be created on activation');
    assertFalse(fs.existsSync(path.join(tempRoot, '.spec', 'templates', 'workspace-state-template.md')), 'workspace template should not leak into root .spec');
    assertFalse(fs.existsSync(path.join(tempRoot, 'website', '.spec')), 'legacy workspace-local .spec should stay absent');
  });

  test('hook-state persists under the active workspace .spec directory', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    ensureSpecExists();

    hookStateModule.setPendingLogRead('.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md');

    assertTrue(fs.existsSync(workspaceHookStatePath()), 'workspace hook-state file should exist');
    assertFalse(fs.existsSync(path.join(tempRoot, '.spec', 'orchestrator', '.hook-state.json')), 'root hook-state file should stay absent');
    const stored = JSON.parse(readFile(workspaceHookStatePath())) as { pending_log_reads?: Record<string, { path: string }> };
    assertEqual(
      stored.pending_log_reads?.['.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md']?.path,
      '.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md',
      'pending log read should be stored in workspace state'
    );
  });

  test('pending log set with a framework path matches the absolute path the Read tool sends', () => {
    ensureSpecExists();
    const frameworkPath = '/.spec/workspaces/website/logs/writing/write-content/2026-03-12-match.md';
    hookStateModule.setPendingLogRead(frameworkPath);
    const absolutePath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs', 'writing', 'write-content', '2026-03-12-match.md');
    assertEqual(
      hookStateModule.findMatchingPendingLogPath(absolutePath),
      frameworkPath,
      'absolute Read path should match the framework-style pending key'
    );
  });

  test('advancePhase updates workspace execution state without mutating the root sentinel', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: content-writing-prep
current_phase_index: 0
active_skill: write-content
blocked: false`);

    const beforeRoot = readFile(rootStatePath());
    const result = hookStateModule.advancePhase();
    const afterWorkspace = readFile(workspaceStatePath());

    assertEqual(result?.to, 'approval', 'workspace state should advance to next phase');
    assertContains(afterWorkspace, 'current_phase_index: 1', 'workspace phase index should advance');
    assertContains(afterWorkspace, 'phase: approval', 'workspace phase should advance');
    assertEqual(readFile(rootStatePath()), beforeRoot, 'root sentinel should remain unchanged');
  });

test('phase actor reads workspace-package blueprints while root state stays direct', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: approval
current_phase_index: 1
active_skill:
blocked: false`);

    const result = phaseActorModule.getCurrentPhaseActor().value;
    assertEqual(result?.actor, 'user', 'workspace phase actor should come from workspace blueprint');
    assertEqual(result?.phase, 'approval', 'workspace phase name should be read');
  });

  test('phase-sequence validator reads workspace-package blueprint instead of the root sentinel', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: content-writing-prep
current_phase_index: 0
active_skill: write-content
blocked: false`);

    const result = validatePhaseSequence({ phaseName: 'approval' });
    assertFalse(result.allowed, 'workspace validator should block skipped phases');
    assertContains(result.message, 'Skipped', 'block message should mention the skipped phase');
  });

  test('handoff schema accepts active-workspace output paths and global business_data_path', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    fs.mkdirSync(path.join(tempRoot, '.spec', 'shared', 'business'), { recursive: true });

    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      id: 'website-write-content-project',
      skill: 'write-content',
      mode: 'direct',
      outputs: {
        log_path: '.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md',
        deliverable_dir: '.spec/workspaces/website/deliverables/writing/pages/project/'
      },
      inputs: {
        business_data_path: '.spec/shared/business/'
      },
      user_confirmation: {
        proceed: true
      }
    }, 'write-content');

    assertTrue(result.valid, `handoff should validate, got errors: ${result.errors.join('; ')}`);
  });

  test('handoff schema rejects workspace-prefixed business_data_path', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      skill: 'write-content',
      mode: 'direct',
      outputs: {
        log_path: '.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md',
        deliverable_dir: '.spec/workspaces/website/deliverables/writing/pages/project/'
      },
      inputs: {
        business_data_path: 'website/business/'
      },
      user_confirmation: {
        proceed: true
      }
    }, 'write-content');

    assertFalse(result.valid, 'workspace-prefixed business root should fail validation');
    assertTrue(result.errors.some((error: string) => error.includes('Invalid business_data_path value')), 'Should reject workspace-prefixed business_data_path');
  });

  test('manifest enforcement accepts workspace-scoped manifest paths', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const manifestPath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', 'project', 'manifest.yaml');
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, `units:
  - unit_id: home
    status: pending
`, 'utf8');
    invalidateCaches();

    const result = manifestRule.run({
      tool: 'Skill',
      skillName: 'write-content',
      handoff: {
        inputs: {
          manifest_path: '.spec/workspaces/website/deliverables/writing/pages/project/manifest.yaml',
          unit_id: 'home'
        }
      }
    }, {});

    assertEqual(result.blocks.length, 0, `manifest enforcement should allow workspace manifest, got: ${JSON.stringify(result.blocks)}`);
  });

  test('workspace runtime paths pass spec-path validation and browser automation paths are task-owned', () => {
    ensureSpecExists();
    writeRootState(`workspace: website
blocked: false
last_updated: null`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: approval
current_phase_index: 1
active_skill:
blocked: false`);

    const specResult = validateSpecPath('.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md');
    assertTrue(specResult.allowed, `workspace log path should validate, got: ${specResult.message}`);

    const recipeResult = validateSpecPath('.spec/workspaces/website/browser-automation/recipes/landing-audit/recipe.yaml');
    assertTrue(recipeResult.allowed, `workspace recipe path should validate, got: ${recipeResult.message}`);

    const overrideResult = validateSpecPath('.spec/workspaces/website/browser-automation/overrides/homepage-audit.yaml');
    assertTrue(overrideResult.allowed, `workspace override path should validate, got: ${overrideResult.message}`);

    const runResult = validateSpecPath('.spec/workspaces/website/browser-automation/runs/run-1/manifest.json');
    assertTrue(runResult.allowed, `workspace run manifest path should validate, got: ${runResult.message}`);

    const recipesGitkeepResult = validateSpecPath('.spec/workspaces/website/browser-automation/recipes/.gitkeep');
    assertTrue(recipesGitkeepResult.allowed, `workspace recipes gitkeep should validate, got: ${recipesGitkeepResult.message}`);

    const overridesGitkeepResult = validateSpecPath('.spec/workspaces/website/browser-automation/overrides/.gitkeep');
    assertTrue(overridesGitkeepResult.allowed, `workspace overrides gitkeep should validate, got: ${overridesGitkeepResult.message}`);

    const runsGitkeepResult = validateSpecPath('.spec/workspaces/website/browser-automation/runs/.gitkeep');
    assertTrue(runsGitkeepResult.allowed, `workspace runs gitkeep should validate, got: ${runsGitkeepResult.message}`);

    const artifactResult = validateOrchestratorWork('Write', {
      file_path: '.spec/workspaces/website/deliverables/writing/pages/project/home-pages/index.md'
    });
    assertFalse(artifactResult.allowed, 'orchestrator should still be blocked from workspace deliverables');

    const browserAutomationResult = validateOrchestratorWork('Write', {
      file_path: '.spec/workspaces/website/browser-automation/runs/run-1/manifest.json'
    });
    assertFalse(browserAutomationResult.allowed, 'orchestrator should be blocked from workspace browser-automation outputs');

    const patchArchiveResult = validateOrchestratorWork('Write', {
      file_path: '.spec/patches/local.patch'
    });
    assertTrue(patchArchiveResult.allowed, 'orchestrator should own the root patch archive');

    const userResult = validateOrchestratorWork('Write', {
      file_path: '.spec/shared/business/business/info.md'
    });
    assertFalse(userResult.allowed, 'global business paths should still block during user phases');
    assertEqual(userResult.type, 'user-phase-write', 'global business path should use user-phase block type');
  });

  test('data-led PR prompt-intake runtime pack paths pass spec-path validation under seo workspace', () => {
    ensureSpecExists();
    writeRootState(`workspace: seo
blocked: false
last_updated: null`);
    writeWorkspaceState(`mode: blueprint
blueprint: data-led-pr-campaign
phase: pr-prompt-intake
current_phase_index: 1
active_skill: browser-core
blocked: false`, 'seo');

    const sourcePromptResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/source-prompt.md');
    assertTrue(sourcePromptResult.allowed, `source-prompt path should validate, got: ${sourcePromptResult.message}`);

    const businessContextResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/business-context.md');
    assertTrue(businessContextResult.allowed, `business-context path should validate, got: ${businessContextResult.message}`);

    const filledPromptResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/filled-prompt.md');
    assertTrue(filledPromptResult.allowed, `filled-prompt path should validate, got: ${filledPromptResult.message}`);

    const angleOptionsResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md');
    assertTrue(angleOptionsResult.allowed, `angle-options path should validate, got: ${angleOptionsResult.message}`);

    const selectedAngleResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md');
    assertTrue(selectedAngleResult.allowed, `selected-angle path should validate, got: ${selectedAngleResult.message}`);

    const browserRunResult = validateSpecPath('.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json');
    assertTrue(browserRunResult.allowed, `browser evidence path should validate, got: ${browserRunResult.message}`);
  });

  test('data-led PR prompt-intake angle-review handoff validates with filled prompt and evidence references', () => {
    ensureSpecExists();
    writeRootState(`workspace: seo
blocked: false
last_updated: null`);
    fs.mkdirSync(path.join(tempRoot, '.spec', 'shared', 'business'), { recursive: true });

    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      id: 'seo-pr-angle-review',
      skill: 'manual',
      mode: 'blueprint',
      blueprint: '.claude/workspaces/seo/blueprints/data-led-pr-campaign.md',
      phase: 'pr-angle-review',
      objective: 'Review prompt-intake outputs and select or revise the data-led PR angle.',
      outputs: {
        log_path: '.spec/workspaces/seo/logs/orchestrator/manual/2026-06-03-pr-angle-review.md',
        deliverable_dir: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/'
      },
      inputs: {
        business_data_path: '.spec/shared/business/',
        source_prompt_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/source-prompt.md',
        business_context_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/business-context.md',
        filled_prompt_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/filled-prompt.md',
        precondition_evidence_path: '.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json'
      },
      verified_inputs: [
        'business_data_path',
        'source_prompt_path',
        'business_context_path',
        'filled_prompt_path',
        'precondition_evidence_path'
      ],
      user_confirmation: {
        proceed: true
      }
    }, 'manual');

    assertTrue(result.valid, `prompt-intake handoff should validate, got errors: ${result.errors.join('; ')}`);
  });

  test('data-led PR angle-review research-build handoff validates with selected angle and checkpoint references', () => {
    ensureSpecExists();
    writeRootState(`workspace: seo
blocked: false
last_updated: null`);
    fs.mkdirSync(path.join(tempRoot, '.spec', 'shared', 'business'), { recursive: true });
    writeRepoFile('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md', '# Angle Options\n');
    writeRepoFile('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md', '# Selected Angle\n');
    writeRepoFile('.spec/orchestrator/checkpoints.md', '# Checkpoints\n');
    writeRepoFile('.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json', '{}\n');

    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      id: 'seo-pr-research-build',
      skill: 'browser-core',
      mode: 'blueprint',
      blueprint: '.claude/workspaces/seo/blueprints/data-led-pr-campaign.md',
      phase: 'pr-research-build',
      objective: 'Build source-backed research evidence for the operator-approved data-led PR angle.',
      outputs: {
        log_path: '.spec/workspaces/seo/logs/orchestrator/browser-core/2026-06-03-pr-research-build.md',
        deliverable_dir: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/'
      },
      inputs: {
        business_data_path: '.spec/shared/business/',
        angle_options_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md',
        selected_angle_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md',
        checkpoint_approval_log_path: '.spec/orchestrator/checkpoints.md',
        ideation_evidence_path: '.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json'
      },
      verified_inputs: [
        'business_data_path',
        'angle_options_path',
        'selected_angle_path',
        'checkpoint_approval_log_path',
        'ideation_evidence_path'
      ],
      user_confirmation: {
        proceed: true
      }
    }, 'browser-core');

    assertTrue(result.valid, `angle-review handoff should validate, got errors: ${result.errors.join('; ')}`);
  });

  test('data-led PR research-build handoff blocks without selected angle and approval inputs', () => {
    ensureSpecExists();
    writeRootState(`workspace: seo
blocked: false
last_updated: null`);
    fs.mkdirSync(path.join(tempRoot, '.spec', 'shared', 'business'), { recursive: true });
    writeRepoFile('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md', '# Angle Options\n');
    writeRepoFile('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md', '# Selected Angle\n');
    writeRepoFile('.spec/orchestrator/checkpoints.md', '# Checkpoints\n');
    writeRepoFile('.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json', '{}\n');

    const requiredInputs: Record<string, string> = {
      business_data_path: '.spec/shared/business/',
      angle_options_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md',
      selected_angle_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md',
      checkpoint_approval_log_path: '.spec/orchestrator/checkpoints.md',
      ideation_evidence_path: '.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json'
    };
    const baseHandoff: Record<string, unknown> = {
      $schema: 'handoff-v1',
      skill: 'browser-core',
      mode: 'blueprint',
      blueprint: '.claude/workspaces/seo/blueprints/data-led-pr-campaign.md',
      phase: 'pr-research-build',
      objective: 'Build source-backed research evidence for the operator-approved data-led PR angle.',
      outputs: {
        log_path: '.spec/workspaces/seo/logs/orchestrator/browser-core/2026-06-03-pr-research-build.md',
        deliverable_dir: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/'
      },
      user_confirmation: {
        proceed: true
      }
    };

    for (const missingInput of ['selected_angle_path', 'checkpoint_approval_log_path', 'ideation_evidence_path']) {
      const inputs = { ...requiredInputs };
      delete inputs[missingInput];
      const result = validateHandoffSchema({
        ...baseHandoff,
        inputs,
        verified_inputs: Object.keys(inputs)
      }, 'browser-core');

      assertFalse(result.valid, `${missingInput} omission should fail validation`);
      assertTrue(
        result.errors.some((error: string) => error.includes(`Missing required PCC-DLPR-003 input: ${missingInput}`)),
        `${missingInput} omission should report PCC-DLPR-003 missing input, got: ${result.errors.join('; ')}`
      );
    }

    const unverifiedResult = validateHandoffSchema({
      ...baseHandoff,
      inputs: requiredInputs,
      verified_inputs: ['business_data_path', 'angle_options_path', 'checkpoint_approval_log_path', 'ideation_evidence_path']
    }, 'browser-core');

    assertFalse(unverifiedResult.valid, 'unverified selected angle should fail validation');
    assertTrue(
      unverifiedResult.errors.some((error: string) => error.includes('PCC-DLPR-003 input "selected_angle_path" is not listed in verified_inputs')),
      `unverified selected angle should report missing verified_inputs entry, got: ${unverifiedResult.errors.join('; ')}`
    );
  });

  test('spec-path validation blocks traversal-like segments in deliverable paths', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const workspaceTraversal = validateSpecPath('.spec/workspaces/website/deliverables/writing/pages/project/../../orchestrator/state.md');
    assertFalse(workspaceTraversal.allowed, 'workspace deliverable traversal-like path should be blocked');
    assertContains(workspaceTraversal.message, 'Path traversal segment', 'workspace traversal block reason should be explicit');

    const rootTraversal = validateSpecPath('.spec/writing/deliverables/pages/project/../../orchestrator/state.md');
    assertFalse(rootTraversal.allowed, 'root deliverable traversal-like path should be blocked');
    assertContains(rootTraversal.message, 'Path traversal segment', 'root traversal block reason should be explicit');

    const browserAutomationTraversal = validateSpecPath('.spec/workspaces/website/browser-automation/runs/run-1/../../orchestrator/state.md');
    assertFalse(browserAutomationTraversal.allowed, 'browser automation traversal-like path should be blocked');
    assertContains(browserAutomationTraversal.message, 'Path traversal segment', 'browser automation traversal block reason should be explicit');
  });

  test('posttool-agent writes pending log state and phase advancement under workspace scope', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: content-writing-prep
current_phase_index: 0
active_skill: write-content
blocked: false`);
    const logPath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs', 'writing', 'write-content', '2026-03-12-project.md');
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.writeFileSync(logPath, '# Execution Log\n', 'utf8');

    const beforeRoot = readFile(rootStatePath());
    const result = runPosttoolAgent({
      tool_name: 'Agent',
      tool_input: {},
      tool_output: `skill: write-content
status: success
Log: .spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md`
    });

    assertEqual(result.status, 0, `posttool-agent should succeed: ${result.stderr || result.stdout}`);
    assertTrue(fs.existsSync(workspaceHookStatePath()), 'workspace hook-state should be created by posttool');
    assertContains(readFile(workspaceStatePath()), 'phase: approval', 'workspace state should auto-advance');
    assertEqual(readFile(rootStatePath()), beforeRoot, 'root sentinel should stay untouched after posttool completion');
  });
} finally {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
}

finish();
