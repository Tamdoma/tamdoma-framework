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
import { afterAll, test as runTest, expect } from 'bun:test';
import { setTestSpecRoot } from '../infrastructure/paths';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetRepo();
    fn();
  });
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

  test('ensureSpecExists seeds root template first, then active workspace execution surfaces', () => {
    const rootOnly = ensureSpecExists();
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'config.md')), 'root config should exist').toBe(true);
    expect(fs.existsSync(workspaceStatePath()), 'workspace state should not exist before activation').toBe(false);
    expect(fs.existsSync(path.join(tempRoot, 'website')), 'workspace artifact root should not exist before activation').toBe(false);

    writeRootState(`last_updated: null
workspace: website`);
    const workspaceSeed = ensureSpecExists();
    expect(workspaceSeed.created || rootOnly.created, 'scaffolding should report created work').toBe(true);
    expect(fs.existsSync(workspaceStatePath()), 'workspace state should be seeded').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs')), 'workspace handoffs dir should exist').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables')), 'workspace deliverables dir should exist').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs')), 'workspace logs dir should exist').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, 'website')), 'workspace artifact root should be created on activation').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'templates', 'workspace-state-template.md')), 'workspace template should not leak into root .spec').toBe(false);
    expect(fs.existsSync(path.join(tempRoot, 'website', '.spec')), 'legacy workspace-local .spec should stay absent').toBe(false);
  });

  test('hook-state persists under the active workspace .spec directory', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    ensureSpecExists();

    hookStateModule.setPendingLogRead('.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md');

    expect(fs.existsSync(workspaceHookStatePath()), 'workspace hook-state file should exist').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'orchestrator', '.hook-state.json')), 'root hook-state file should stay absent').toBe(false);
    const stored = JSON.parse(readFile(workspaceHookStatePath())) as { pending_log_reads?: Record<string, { path: string }> };
    expect(stored.pending_log_reads?.['.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md']?.path, 'pending log read should be stored in workspace state').toBe('.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md');
  });

  test('pending log set with a framework path matches the absolute path the Read tool sends', () => {
    ensureSpecExists();
    const frameworkPath = '/.spec/workspaces/website/logs/writing/write-content/2026-03-12-match.md';
    hookStateModule.setPendingLogRead(frameworkPath);
    const absolutePath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs', 'writing', 'write-content', '2026-03-12-match.md');
    expect(hookStateModule.findMatchingPendingLogPath(absolutePath), 'absolute Read path should match the framework-style pending key').toBe(frameworkPath);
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

    expect(result?.to, 'workspace state should advance to next phase').toBe('approval');
    expect(afterWorkspace, 'workspace phase index should advance').toContain('current_phase_index: 1');
    expect(afterWorkspace, 'workspace phase should advance').toContain('phase: approval');
    expect(readFile(rootStatePath()), 'root sentinel should remain unchanged').toBe(beforeRoot);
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
    expect(result?.actor, 'workspace phase actor should come from workspace blueprint').toBe('user');
    expect(result?.phase, 'workspace phase name should be read').toBe('approval');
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
    expect(result.allowed, 'workspace validator should block skipped phases').toBe(false);
    expect(result.message, 'block message should mention the skipped phase').toContain('Skipped');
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

    expect(result.valid, `handoff should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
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

    expect(result.valid, 'workspace-prefixed business root should fail validation').toBe(false);
    expect(result.errors.some((error: string) => error.includes('Invalid business_data_path value')), 'Should reject workspace-prefixed business_data_path').toBe(true);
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

    expect(result.blocks.length, `manifest enforcement should allow workspace manifest, got: ${JSON.stringify(result.blocks)}`).toBe(0);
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
    expect(specResult.allowed, `workspace log path should validate, got: ${specResult.message}`).toBe(true);

    const recipeResult = validateSpecPath('.spec/workspaces/website/browser-automation/recipes/landing-audit/recipe.yaml');
    expect(recipeResult.allowed, `workspace recipe path should validate, got: ${recipeResult.message}`).toBe(true);

    const overrideResult = validateSpecPath('.spec/workspaces/website/browser-automation/overrides/homepage-audit.yaml');
    expect(overrideResult.allowed, `workspace override path should validate, got: ${overrideResult.message}`).toBe(true);

    const runResult = validateSpecPath('.spec/workspaces/website/browser-automation/runs/run-1/manifest.json');
    expect(runResult.allowed, `workspace run manifest path should validate, got: ${runResult.message}`).toBe(true);

    const recipesGitkeepResult = validateSpecPath('.spec/workspaces/website/browser-automation/recipes/.gitkeep');
    expect(recipesGitkeepResult.allowed, `workspace recipes gitkeep should validate, got: ${recipesGitkeepResult.message}`).toBe(true);

    const overridesGitkeepResult = validateSpecPath('.spec/workspaces/website/browser-automation/overrides/.gitkeep');
    expect(overridesGitkeepResult.allowed, `workspace overrides gitkeep should validate, got: ${overridesGitkeepResult.message}`).toBe(true);

    const runsGitkeepResult = validateSpecPath('.spec/workspaces/website/browser-automation/runs/.gitkeep');
    expect(runsGitkeepResult.allowed, `workspace runs gitkeep should validate, got: ${runsGitkeepResult.message}`).toBe(true);

    const artifactResult = validateOrchestratorWork('Write', {
      file_path: '.spec/workspaces/website/deliverables/writing/pages/project/home-pages/index.md'
    });
    expect(artifactResult.allowed, 'orchestrator should still be blocked from workspace deliverables').toBe(false);

    const browserAutomationResult = validateOrchestratorWork('Write', {
      file_path: '.spec/workspaces/website/browser-automation/runs/run-1/manifest.json'
    });
    expect(browserAutomationResult.allowed, 'orchestrator should be blocked from workspace browser-automation outputs').toBe(false);

    const patchArchiveResult = validateOrchestratorWork('Write', {
      file_path: '.spec/patches/local.patch'
    });
    expect(patchArchiveResult.allowed, 'orchestrator should own the root patch archive').toBe(true);

    const userResult = validateOrchestratorWork('Write', {
      file_path: '.spec/shared/business/business/info.md'
    });
    expect(userResult.allowed, 'global business paths should still block during user phases').toBe(false);
    expect(userResult.type, 'global business path should use user-phase block type').toBe('user-phase-write');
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
    expect(sourcePromptResult.allowed, `source-prompt path should validate, got: ${sourcePromptResult.message}`).toBe(true);

    const businessContextResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/business-context.md');
    expect(businessContextResult.allowed, `business-context path should validate, got: ${businessContextResult.message}`).toBe(true);

    const filledPromptResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/filled-prompt.md');
    expect(filledPromptResult.allowed, `filled-prompt path should validate, got: ${filledPromptResult.message}`).toBe(true);

    const angleOptionsResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md');
    expect(angleOptionsResult.allowed, `angle-options path should validate, got: ${angleOptionsResult.message}`).toBe(true);

    const selectedAngleResult = validateSpecPath('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md');
    expect(selectedAngleResult.allowed, `selected-angle path should validate, got: ${selectedAngleResult.message}`).toBe(true);

    const browserRunResult = validateSpecPath('.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json');
    expect(browserRunResult.allowed, `browser evidence path should validate, got: ${browserRunResult.message}`).toBe(true);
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

    expect(result.valid, `prompt-intake handoff should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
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

    expect(result.valid, `angle-review handoff should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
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

      expect(result.valid, `${missingInput} omission should fail validation`).toBe(false);
      expect(result.errors.some((error: string) => error.includes(`Missing required PCC-DLPR-003 input: ${missingInput}`)), `${missingInput} omission should report PCC-DLPR-003 missing input, got: ${result.errors.join('; ')}`).toBe(true);
    }

    const unverifiedResult = validateHandoffSchema({
      ...baseHandoff,
      inputs: requiredInputs,
      verified_inputs: ['business_data_path', 'angle_options_path', 'checkpoint_approval_log_path', 'ideation_evidence_path']
    }, 'browser-core');

    expect(unverifiedResult.valid, 'unverified selected angle should fail validation').toBe(false);
    expect(unverifiedResult.errors.some((error: string) => error.includes('PCC-DLPR-003 input "selected_angle_path" is not listed in verified_inputs')), `unverified selected angle should report missing verified_inputs entry, got: ${unverifiedResult.errors.join('; ')}`).toBe(true);
  });

  test('spec-path validation blocks traversal-like segments in deliverable paths', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const workspaceTraversal = validateSpecPath('.spec/workspaces/website/deliverables/writing/pages/project/../../orchestrator/state.md');
    expect(workspaceTraversal.allowed, 'workspace deliverable traversal-like path should be blocked').toBe(false);
    expect(workspaceTraversal.message, 'workspace traversal block reason should be explicit').toContain('Path traversal segment');

    const rootTraversal = validateSpecPath('.spec/writing/deliverables/pages/project/../../orchestrator/state.md');
    expect(rootTraversal.allowed, 'root deliverable traversal-like path should be blocked').toBe(false);
    expect(rootTraversal.message, 'root traversal block reason should be explicit').toContain('Path traversal segment');

    const browserAutomationTraversal = validateSpecPath('.spec/workspaces/website/browser-automation/runs/run-1/../../orchestrator/state.md');
    expect(browserAutomationTraversal.allowed, 'browser automation traversal-like path should be blocked').toBe(false);
    expect(browserAutomationTraversal.message, 'browser automation traversal block reason should be explicit').toContain('Path traversal segment');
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

    expect(result.status, `posttool-agent should succeed: ${result.stderr || result.stdout}`).toBe(0);
    expect(fs.existsSync(workspaceHookStatePath()), 'workspace hook-state should be created by posttool').toBe(true);
    expect(readFile(workspaceStatePath()), 'workspace state should auto-advance').toContain('phase: approval');
    expect(readFile(rootStatePath()), 'root sentinel should stay untouched after posttool completion').toBe(beforeRoot);
  });
afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

