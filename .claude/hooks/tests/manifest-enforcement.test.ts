/**
 * Owner file for infrastructure/enforcement/rules/manifest-enforcement.ts.
 *
 * Cases folded from workspace-pathing-migration.test.ts (1) and
 * workspace-state-scoping.test.ts (1) — plan D3, brief-3.
 * Single temp root: repoRoot()/claudeDir() cache on first call, so both
 * describes share one CLAUDE_PROJECT_DIR; each describe writes the
 * fixtures its input file provided.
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
let manifestRule: {
  run: (invocation: Record<string, unknown>, ctx: Record<string, unknown>) => { blocks: Array<{ code: string; message: string }> };
};

beforeAll(() => {
  project = createTempProjectRoot('manifest-enforcement-');
  tempRoot = project.root;
  pathsModule = require('../infrastructure/paths') as typeof pathsModule;
  hookStateModule = require('../infrastructure/hook-state') as typeof hookStateModule;
  phaseActorModule = require('../infrastructure/phase-actor') as typeof phaseActorModule;
  skillRegistryModule = require('../infrastructure/skill-registry') as typeof skillRegistryModule;
  ensureSpecExists = (require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists')).ensureSpecExists;
  manifestRule = require('../infrastructure/enforcement/rules/manifest-enforcement').default as typeof manifestRule;
});

describe('workspace-pathing-migration', () => {
  function writeFile(target: string, content: string): void {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  }

  function writeRootState(frontmatter: string): void {
    writeFile(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), `${frontmatter}\n\n# Root State\n`);
  }

  function writeWorkspaceState(frontmatter: string): void {
    writeFile(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'), `${frontmatter}\n\n# Workspace State\n`);
  }

  function writeWorkspaceManifest(name: string, scope: 'named' | 'global', artifactRoot: string | null, planningRoot: string): void {
    writeFile(
      path.join(tempRoot, '.claude', 'workspaces', name, 'manifest.yaml'),
      `name: ${name}
scope: ${scope}
default_artifact_root: ${artifactRoot ?? 'null'}
default_planning_root: ${planningRoot}
`
    );
  }

  function writeWorkspaceBlueprint(name: string, content?: string, workspace = 'website'): void {
    writeFile(
      path.join(tempRoot, '.claude', 'workspaces', workspace, 'blueprints', `${name}.md`),
      content ?? `---
name: ${name}
version: "1.0.0"
workspace_package: ${workspace}
workspace_scope: named
artifact_root: ${workspace}/
planning_root: .spec/workspaces/${workspace}/
phases:
  - name: drafting
    skill: write-content
    checkpoint: false
  - name: user-review
    skill: manual
    checkpoint: true
---
`
    );
  }

  function writeSkill(): void {
    writeFile(
      path.join(tempRoot, '.claude', 'skills', 'writing', 'write-content', 'SKILL.md'),
      `---
name: write-content
routes:
  default: [prep/init-manifest]
  batch: [batch/write]
---
`
    );
  }

  function resetCaches(): void {
    pathsModule.resetWorkspaceCache();
    hookStateModule.invalidateCache();
    phaseActorModule.invalidatePhaseSkillCache();
  }

  beforeAll(() => {
    writeFile(
      path.join(tempRoot, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
      fs.readFileSync(path.join(__dirname, '..', '..', 'schemas', 'operator-invariant.schema.yaml'), 'utf8')
    );
    writeFile(path.join(tempRoot, '.claude', 'workflow', 'orchestrator.md'), '# Orchestrator\n');
    writeFile(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'config.md'), '# Config\n');
    writeFile(
      path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator', 'state.md'),
      `---
workspace: null
phase: null
last_updated: null
---

# Template State
`
    );
    writeFile(
      path.join(tempRoot, '.claude', 'workflow', 'templates', 'workspace-state-template.md'),
      `---
mode: direct
workspace: null
phase: null
active_agent: null
blocked: false
last_updated: null
---

# Workspace Template State
`
    );
    writeWorkspaceManifest('website', 'named', 'website/', '.spec/workspaces/website/');
    writeWorkspaceManifest('global', 'global', null, '.spec/workspaces/global/');
  });

  test('manifest enforcement accepts workspace-scoped batch assignment paths', () => {
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeSkill();
    writeWorkspaceBlueprint('batch-pathing', `---
name: batch-pathing
version: "1.0.0"
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: batch-run
    skill: write-content
    checkpoint: false
    route: batch
---
`);
    writeWorkspaceState(`---
mode: blueprint
blueprint: batch-pathing
phase: batch-run
---`);
    writeFile(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'writing', 'context', 'site', 'unit-specs', '_batch-assignments.yaml'),
      'batch_id: 1\n'
    );
    resetCaches();

    const result = manifestRule.run({
      tool: 'Skill',
      skillName: 'write-content',
      handoff: {
        skill: 'write-content',
        mode: 'blueprint',
        blueprint: 'batch-pathing',
        phase: 'batch-run',
        inputs: {
          batch_id: 1,
          batch_assignments_path: '.spec/workspaces/website/writing/context/site/unit-specs/_batch-assignments.yaml'
        }
      }
    }, {});

    expect(result.blocks.length, `Manifest enforcement should allow workspace path: ${result.blocks.map((b) => b.message).join('; ')}`).toBe(0);
  });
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
---

# Skill
`, 'utf8');

    invalidateCaches();
  }

  function rootStatePath(): string {
    return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  }

  function writeRootState(frontmatter: string): void {
    const target = rootStatePath();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
    invalidateCaches();
  }

  beforeEach(() => {
    resetRepo();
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
});

afterAll(() => {
  project.cleanup();
});
