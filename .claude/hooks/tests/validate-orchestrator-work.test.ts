/**
 * Owner file for validation/validate-orchestrator-work.ts.
 *
 * Case folded from workspace-state-scoping.test.ts (1) — plan D3,
 * brief-3. The case asserts both validateSpecPath and
 * validateOrchestratorWork; it lands here because the distinguishing
 * contract is the orchestrator write policy ("browser automation paths
 * are task-owned"), recorded in the brief-3 mapping.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

let project: TempProjectRoot;
let tempRoot: string;
let pathsModule: { resetWorkspaceCache: () => void };
let hookStateModule: { invalidateCache: () => void };
let phaseActorModule: { invalidatePhaseSkillCache: () => void };
let skillRegistryModule: { invalidateCache: () => void };
let ensureSpecExists: () => { created: boolean; warning?: string };
let validateSpecPath: (filePath: string) => { allowed: boolean; message: string };
let validateOrchestratorWork: (toolName: string, toolInput: Record<string, unknown>) => { allowed: boolean; type?: string };

beforeAll(() => {
  project = createTempProjectRoot('validate-orchestrator-work-');
  tempRoot = project.root;
  pathsModule = require('../infrastructure/paths') as typeof pathsModule;
  hookStateModule = require('../infrastructure/hook-state') as typeof hookStateModule;
  phaseActorModule = require('../infrastructure/phase-actor') as typeof phaseActorModule;
  skillRegistryModule = require('../infrastructure/skill-registry') as typeof skillRegistryModule;
  ensureSpecExists = (require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists')).ensureSpecExists;
  validateSpecPath = (require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path')).validateSpecPath;
  validateOrchestratorWork = (require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work')).validateOrchestratorWork;
});

describe('workspace-state-scoping', () => {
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
argument-kind: handoff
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

  beforeEach(() => {
    resetRepo();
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
});

afterAll(() => {
  project.cleanup();
});
