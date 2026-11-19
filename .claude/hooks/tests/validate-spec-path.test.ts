/**
 * Owner file for validation/validate-spec-path.ts.
 *
 * Cases folded from workspace-state-scoping.test.ts (2) — plan D3,
 * brief-3.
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
let validateSpecPath: (filePath: string) => { allowed: boolean; message: string; advisory?: string };

beforeAll(() => {
  project = createTempProjectRoot('validate-spec-path-');
  tempRoot = project.root;
  pathsModule = require('../infrastructure/paths') as typeof pathsModule;
  hookStateModule = require('../infrastructure/hook-state') as typeof hookStateModule;
  phaseActorModule = require('../infrastructure/phase-actor') as typeof phaseActorModule;
  skillRegistryModule = require('../infrastructure/skill-registry') as typeof skillRegistryModule;
  ensureSpecExists = (require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists')).ensureSpecExists;
  validateSpecPath = (require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path')).validateSpecPath;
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

  test('data-led PR prompt-intake runtime pack paths pass spec-path validation under seo workspace', () => {
    ensureSpecExists();
    writeRootState(`workspace: seo
blocked: false
last_updated: null`);
    writeWorkspaceState(`mode: blueprint
blueprint: data-led-pr-campaign
phase: pr-prompt-intake
current_phase_index: 1
active_skill: blepsis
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

  test('mockups finalize underscore-named notes pass spec-path validation and traversal stays blocked', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const finalizeNames = ['_variant-notes.md', '_mockup-notes.md', '_photo-treatments.yaml', '_variant-review/summary.json'];
    const mockupDirs = ['.spec/workspaces/website/deliverables/design/mockups', '.spec/workspaces/website/deliverables/design/mockups/acme-dental'];
    for (const dir of mockupDirs) {
      for (const name of finalizeNames) {
        const result = validateSpecPath(`${dir}/${name}`);
        expect(result.allowed, `${dir}/${name} should validate, got: ${result.message}`).toBe(true);
        expect(result.message, `${dir}/${name} should match the workspace deliverable lane`).toBe('Valid workspace deliverable path');
      }
    }

    const underscoreTraversal = validateSpecPath('.spec/workspaces/website/deliverables/design/mockups/_variant-review/../../../orchestrator/state.md');
    expect(underscoreTraversal.allowed, 'underscore deliverable traversal path should be blocked').toBe(false);
    expect(underscoreTraversal.message, 'underscore traversal block reason should be explicit').toContain('Path traversal segment');
  });

  test('impeccable run-directory audit pair passes spec-path validation', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    const runDir = 'mockups-impeccable-audit-2026-09-18-1';
    const workspaceJson = `.spec/workspaces/website/deliverables/testing/test-audit-design-impeccable/${runDir}/impeccable-audit.json`;
    const workspaceMd = `.spec/workspaces/website/deliverables/testing/test-audit-design-impeccable/${runDir}/impeccable-audit.md`;
    const rootJson = `.spec/testing/deliverables/test-audit-design-impeccable/${runDir}/impeccable-audit.json`;
    const workspaceJsonResult = validateSpecPath(workspaceJson);
    expect(workspaceJsonResult.allowed, `workspace json should validate, got: ${workspaceJsonResult.message}`).toBe(true);
    const workspaceMdResult = validateSpecPath(workspaceMd);
    expect(workspaceMdResult.allowed, `workspace md should validate, got: ${workspaceMdResult.message}`).toBe(true);
    const rootJsonResult = validateSpecPath(rootJson);
    expect(rootJsonResult.allowed, `root json should validate, got: ${rootJsonResult.message}`).toBe(true);
    const runTraversal = validateSpecPath(`.spec/workspaces/website/deliverables/testing/test-audit-design-impeccable/${runDir}/../../orchestrator/state.md`);
    expect(runTraversal.allowed, 'run-directory traversal-like path should be blocked').toBe(false);
    expect(runTraversal.message, 'run-directory traversal block reason should be explicit').toContain('Path traversal segment');
  });

  test('workspace infrastructure deploy.yaml is a valid lane with no advisory', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const deployConfigResult = validateSpecPath(path.join(tempRoot, '.spec/workspaces/website/infrastructure/deploy.yaml'));
    expect(deployConfigResult.allowed, `workspace deploy.yaml should validate, got: ${deployConfigResult.message}`).toBe(true);
    expect(deployConfigResult.advisory, `workspace deploy.yaml should raise no advisory, got: ${deployConfigResult.advisory}`).toBeUndefined();
  });

  test('unknown workspace lane still returns allowed with unmatched-lane advisory', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const unmatchedResult = validateSpecPath('.spec/workspaces/website/unknown-lane/file.md');
    expect(unmatchedResult.allowed, `unknown lane should still be allowed, got: ${unmatchedResult.message}`).toBe(true);
    expect(unmatchedResult.advisory, 'unknown lane should carry an unmatched-lane advisory').toContain('Unmatched .spec/ path');
  });

  test('traversal segment in infrastructure workspace path is blocked', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const traversalResult = validateSpecPath('.spec/workspaces/website/infrastructure/../orchestrator/state.md');
    expect(traversalResult.allowed, 'infrastructure traversal-like path should be blocked').toBe(false);
    expect(traversalResult.message, 'traversal block reason should be explicit').toContain('Path traversal segment');
  });

  test('shared infrastructure paths keep allowlist protection', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const rogueResult = validateSpecPath('.spec/shared/infrastructure/rogue.yaml');
    expect(rogueResult.allowed, `non-allowlisted shared infrastructure write should be blocked, got: ${rogueResult.message}`).toBe(false);
    expect(rogueResult.message).toContain('BLOCKED');

    const malformedResult = validateSpecPath('.spec/shared/infrastructure/');
    expect(malformedResult.allowed, `malformed shared infrastructure path should be blocked, got: ${malformedResult.message}`).toBe(false);
    expect(malformedResult.message).toContain('BLOCKED');

    const allowlistedResult = validateSpecPath('.spec/shared/infrastructure/deploy-accounts.yaml');
    expect(allowlistedResult.allowed, `allowlisted shared infrastructure file should validate, got: ${allowlistedResult.message}`).toBe(true);
  });

  test('sibling category advisory names a close existing folder for new categories', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    for (const family of ['deliverables', 'qa', 'context']) {
      fs.mkdirSync(path.join(tempRoot, '.spec', 'design', family), { recursive: true });
      fs.mkdirSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'design'), { recursive: true });
      fs.mkdirSync(path.join(tempRoot, '.spec', 'shared', 'deliverables', 'design'), { recursive: true });
    }

    const rootResult = validateSpecPath('.spec/desing/deliverables/skill/name.md');
    expect(rootResult.allowed, `root desing path should be allowed, got: ${rootResult.message}`).toBe(true);
    expect(rootResult.advisory, 'expected advisory naming design sibling').toContain('design');

    const workspaceResult = validateSpecPath('.spec/workspaces/website/deliverables/desing/skill/name.md');
    expect(workspaceResult.allowed, `workspace desing path should be allowed, got: ${workspaceResult.message}`).toBe(true);
    expect(workspaceResult.advisory, 'expected advisory naming design sibling').toContain('design');

    const sharedResult = validateSpecPath('.spec/shared/deliverables/desing/skill/name.md');
    expect(sharedResult.allowed, `shared desing path should be allowed, got: ${sharedResult.message}`).toBe(true);
    expect(sharedResult.advisory, 'expected advisory naming design sibling').toContain('design');
  });

  test('sibling category advisory stays silent in the negative cases', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    fs.mkdirSync(path.join(tempRoot, '.spec', 'design', 'deliverables'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'design'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.spec', 'shared', 'deliverables', 'design'), { recursive: true });

    const existing = validateSpecPath('.spec/design/deliverables/skill/name.md');
    expect(existing.advisory, 'write into an existing category folder gives no advisory').toBeUndefined();

    const farName = validateSpecPath('.spec/zztop/deliverables/skill/name.md');
    expect(farName.advisory === undefined || !farName.advisory.includes('design'), 'no close sibling gives no design advisory').toBe(true);

    fs.rmSync(path.join(tempRoot, '.spec', 'shared', 'deliverables', 'design'), { recursive: true });
    const otherLayout = validateSpecPath('.spec/shared/deliverables/desig/skill/name.md');
    expect(otherLayout.advisory === undefined || !otherLayout.advisory.includes('design'), 'a close name only in another layout gives no advisory').toBe(true);

    fs.rmSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'design'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.spec', 'workspaces', 'seo', 'deliverables', 'design'), { recursive: true });
    const otherWorkspace = validateSpecPath('.spec/workspaces/website/deliverables/desig/skill/name.md');
    expect(otherWorkspace.advisory === undefined || !otherWorkspace.advisory.includes('design'), 'a close name only in another workspace gives no advisory').toBe(true);
  });

  test('registered log categories never receive sibling typo advisories', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    fs.mkdirSync(path.join(tempRoot, '.spec', 'writign', 'logs'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs', 'writign'), { recursive: true });
    for (const logPath of [
      '.spec/writing/logs/write-content/2026-01-01-task.md',
      '.spec/workspaces/website/logs/writing/write-content/2026-01-01-task.md'
    ]) {
      const result = validateSpecPath(logPath);
      expect(result.allowed).toBe(true);
      expect(result.advisory).toBeUndefined();
    }
  });

  test('missing category parent produces no advisory and never fails', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
    const result = validateSpecPath('.spec/workspaces/website/deliverables/desing/skill/name.md');
    expect(result.allowed, 'missing category parent still allows the write').toBe(true);
    expect(result.advisory, 'missing parent yields no advisory').toBeUndefined();
  });

  test('shared business research paths pass spec-path validation', () => {
    const { decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
    const { PREFIX_TO_CATEGORY } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
    const logCategories: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));
    for (const businessPath of ['.spec/shared/business/voc/research.md', '.spec/shared/business/facts/local.md']) {
      const result = decideSpecPath(businessPath, 'website', logCategories);
      expect(result.allowed, `business path should validate, got: ${result.message}`).toBe(true);
    }
  });
});

afterAll(() => {
  project.cleanup();
  for (const key of Object.keys(require.cache)) {
    if (key.includes('/.claude/hooks/') || key.includes('/.claude/skills/_shared/')) {
      delete require.cache[key];
    }
  }
});
