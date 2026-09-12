/**
 * Owner file for infrastructure/ensure-spec-exists.ts.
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

const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let ensureSpecExists: () => { created: boolean; warning?: string };
let resetWorkspaceCache: () => void;

beforeAll(() => {
  project = createTempProjectRoot('ensure-spec-exists-');
  tempRoot = project.root;
  ensureSpecExists = (require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists')).ensureSpecExists;
  resetWorkspaceCache = (require('../infrastructure/paths') as typeof import('../infrastructure/paths')).resetWorkspaceCache;
});

describe('workspace-pathing-migration', () => {
  function writeFile(target: string, content: string): void {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  }

  function writeRootState(frontmatter: string): void {
    writeFile(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), `${frontmatter}\n\n# Root State\n`);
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

  test('ensureSpecExists seeds workspace execution surfaces without copying root-only files', () => {
    const first = ensureSpecExists();
    expect(first.created, 'Initial root .spec bootstrap').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'config.md')), 'Root config created').toBe(true);

    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    resetWorkspaceCache();

    const second = ensureSpecExists();
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md')), 'Workspace state created').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs')), 'Workspace handoffs dir created').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables')), 'Workspace deliverables dir created').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs')), 'Workspace logs dir created').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, 'website')), 'Workspace artifact root created during activation').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, 'website', '.spec', 'config.md')), 'Root-only config not copied into workspace').toBe(false);
    expect(second.created, 'Workspace scaffolding reported as created').toBe(true);
  });
});

describe('workspace-state-scoping', () => {
  function invalidateCaches(): void {
    resetWorkspaceCache();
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

  function writeRootState(frontmatter: string): void {
    const target = rootStatePath();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
    invalidateCaches();
  }

  beforeEach(() => {
    resetRepo();
  });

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
});

afterAll(() => {
  project.cleanup();
});
