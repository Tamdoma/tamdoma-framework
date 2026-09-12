/**
 * Workspace pathing migration tests.
 *
 * Covers the higher-risk integration surfaces moved from root .spec access
 * to workspace-aware execution-state resolution, plus root-owned workspace
 * package blueprint ownership.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { setTestSpecRoot } from '../infrastructure/paths';

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-pathing-migration-'));

process.env.CLAUDE_PROJECT_DIR = tempRoot;
setTestSpecRoot(path.join(tempRoot, '.spec'));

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

function writeGlobalBlueprint(name: string, content?: string): void {
  writeFile(
    path.join(tempRoot, '.claude', 'workspaces', 'global', 'blueprints', `${name}.md`),
    content ?? `---
name: ${name}
version: "1.0.0"
workspace_package: global
workspace_scope: global
artifact_root: docs/
planning_root: .spec/workspaces/global/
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

const pathsModule = require(path.join(__dirname, '..', 'infrastructure', 'paths.ts')) as {
  resetWorkspaceCache: () => void;
};
const hookStateModule = require(path.join(__dirname, '..', 'infrastructure', 'hook-state.ts')) as {
  writeHookState: (state: Record<string, unknown>) => void;
  readHookState: () => Record<string, unknown>;
  advancePhase: () => { advanced: boolean; from: string; to: string } | null;
  invalidateCache: () => void;
};
const phaseActorModule = require(path.join(__dirname, '..', 'infrastructure', 'phase-actor.ts')) as {
  getActivePhaseSkill: () => { status: string; value?: { skill: string; phase: string } | null };
  getCurrentPhaseActor: () => { status: string; value?: { actor: string; phase: string } | null };
  invalidatePhaseSkillCache: () => void;
};
const blueprintResolutionModule = require(path.join(__dirname, '..', 'infrastructure', 'blueprint-resolution.ts')) as {
  resolveBlueprint: (name: string) => {
    path: string;
    scope: string;
    workspace: string | null;
    artifact_root: string | null;
    planning_root: string | null;
    workspace_package: string;
    workspace_scope: string;
    qualified_name: string;
  } | null;
  listAvailableBlueprints: () => Array<{ name: string; scope: string; conflict: boolean; conflict_paths?: string[]; qualified_name: string; display_name: string }>;
  getBlueprintCreationConflict: (name: string) => { name: string; paths: string[] } | null;
};
const ensureSpecModule = require(path.join(__dirname, '..', 'infrastructure', 'ensure-spec-exists.ts')) as {
  ensureSpecExists: () => { created: boolean; warning?: string };
};
const handoffModule = require(path.join(__dirname, '..', 'validation', 'validate-handoff-schema.ts')) as {
  validateHandoffSchema: (handoff: unknown, invokedSkill?: string) => { valid: boolean; errors: string[]; warnings: string[] };
};
const manifestRule = require(path.join(__dirname, '..', 'infrastructure', 'enforcement', 'rules', 'manifest-enforcement.ts')).default as {
  run: (invocation: Record<string, unknown>, ctx: Record<string, unknown>) => { blocks: Array<{ code: string; message: string }> };
};

function resetCaches(): void {
  pathsModule.resetWorkspaceCache();
  hookStateModule.invalidateCache();
  phaseActorModule.invalidatePhaseSkillCache();
}

console.log('\nWorkspace Pathing Migration Tests');
console.log('='.repeat(50));

  test('ensureSpecExists seeds workspace execution surfaces without copying root-only files', () => {
    const first = ensureSpecModule.ensureSpecExists();
    expect(first.created, 'Initial root .spec bootstrap').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'config.md')), 'Root config created').toBe(true);

    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    resetCaches();

    const second = ensureSpecModule.ensureSpecExists();
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md')), 'Workspace state created').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs')), 'Workspace handoffs dir created').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables')), 'Workspace deliverables dir created').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs')), 'Workspace logs dir created').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, 'website')), 'Workspace artifact root created during activation').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, 'website', '.spec', 'config.md')), 'Root-only config not copied into workspace').toBe(false);
    expect(second.created, 'Workspace scaffolding reported as created').toBe(true);
  });

  test('blueprint resolver prefers workspace package, falls back to global package, and keeps _template global-only', () => {
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeWorkspaceBlueprint('workspace-demo');
    writeGlobalBlueprint('workspace-demo', `---
name: workspace-demo
version: "0.9.0"
workspace_package: global
workspace_scope: global
artifact_root: docs/
planning_root: .spec/workspaces/global/
phases:
  - name: root-only
    skill: manual
    checkpoint: false
---
`);
    writeGlobalBlueprint('root-fallback');
    writeGlobalBlueprint('_template', `---
name: _template
version: "1.0.0"
type: blueprint
workspace_package: global
workspace_scope: global
artifact_root: docs/
planning_root: .spec/workspaces/global/
phases:
  - name: drafting
    skill: write-content
    checkpoint: false
---

# Root Template
`);
    writeWorkspaceBlueprint('_template', `---
name: _template
version: "1.0.0"
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: drafting
    skill: write-content
    checkpoint: false
---

# Workspace Template
`);
    resetCaches();

    const local = blueprintResolutionModule.resolveBlueprint('workspace-demo');
    expect(local?.scope, 'Workspace-local blueprint should win').toBe('workspace');
    expect(local?.workspace_package, 'Workspace package should be returned').toBe('website');
    expect(local?.path.includes(path.join('.claude', 'workspaces', 'website', 'blueprints')), 'Workspace package path should be returned').toBe(true);

    const fallback = blueprintResolutionModule.resolveBlueprint('root-fallback');
    expect(fallback?.scope, 'Global fallback should resolve with global scope').toBe('global');
    expect(fallback?.workspace_package, 'Global package should own fallback blueprint').toBe('global');

    const template = blueprintResolutionModule.resolveBlueprint('_template');
    expect(template?.scope, '_template should always resolve from global package').toBe('global');
    expect(template?.workspace_package, '_template should stay global').toBe('global');
    expect(Boolean(template?.path.endsWith(path.join('.claude', 'workspaces', 'global', 'blueprints', '_template.md'))), 'Template path should stay global-package scoped').toBe(true);
  });

  test('package-qualified resolution returns placement metadata even without an active workspace', () => {
    writeRootState(`---
workspace: null
phase: null
last_updated: null
---`);
    writeWorkspaceBlueprint('qualified-demo');
    writeGlobalBlueprint('qualified-demo');
    resetCaches();

    const named = blueprintResolutionModule.resolveBlueprint('website/qualified-demo');
    expect(named?.workspace_package, 'Qualified named package should resolve directly').toBe('website');
    expect(named?.workspace_scope, 'Named package should preserve named scope metadata').toBe('named');
    expect(named?.workspace, 'Backward-compatible workspace field should be preserved').toBe('website');
    expect(named?.artifact_root, 'Named package should expose artifact root metadata').toBe('website/');
    expect(named?.planning_root, 'Named package should expose planning root metadata').toBe('.spec/workspaces/website/');
    expect(named?.qualified_name, 'Qualified name should be package-prefixed').toBe('website/qualified-demo');

    const global = blueprintResolutionModule.resolveBlueprint('global/qualified-demo');
    expect(global?.workspace_package, 'Qualified global package should resolve directly').toBe('global');
    expect(global?.workspace_scope, 'Global package should preserve global scope metadata').toBe('global');
    expect(global?.workspace, 'Global package should not expose a named workspace').toBe(null);
    expect(global?.artifact_root, 'Global package should expose explicit artifact root metadata').toBe('docs/');
    expect(global?.planning_root, 'Global package should expose planning root metadata').toBe('.spec/workspaces/global/');
  });

  test('resolution rejects invalid placement metadata for named and global packages', () => {
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeWorkspaceBlueprint('bad-named', `---
name: bad-named
version: "1.0.0"
workspace_package: website
workspace_scope: named
artifact_root: docs/
planning_root: .spec/workspaces/website/
phases:
  - name: drafting
    skill: write-content
    checkpoint: false
---
`);
    writeGlobalBlueprint('bad-global', `---
name: bad-global
version: "1.0.0"
workspace_package: global
workspace_scope: global
artifact_root: global/
planning_root: .spec/workspaces/global/
phases:
  - name: drafting
    skill: write-content
    checkpoint: false
---
`);
    resetCaches();

    expect(blueprintResolutionModule.resolveBlueprint('bad-named'), 'Named package should reject a non-workspace artifact root').toBe(null);
    expect(blueprintResolutionModule.resolveBlueprint('global/bad-global'), 'Global package should reject materializing a /global/ artifact root').toBe(null);
  });

  test('listAvailableBlueprints flags duplicate visible names and surfaces qualified names', () => {
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeWorkspaceBlueprint('conflict-demo');
    writeGlobalBlueprint('conflict-demo');
    writeWorkspaceBlueprint('workspace-only');
    writeGlobalBlueprint('root-only');
    resetCaches();

    const listed = blueprintResolutionModule.listAvailableBlueprints();
    const conflict = listed.find((entry) => entry.qualified_name === 'website/conflict-demo');
    expect(Boolean(conflict?.conflict), 'Duplicate visible slugs should be flagged as conflicts').toBe(true);
    expect(conflict?.display_name, 'Conflict entry should surface package-qualified selection').toBe('website/conflict-demo');
    expect(conflict?.conflict_paths?.length, 'Conflict entry should include both visible paths').toBe(2);

    const creationConflict = blueprintResolutionModule.getBlueprintCreationConflict('conflict-demo');
    expect(creationConflict?.paths.length, 'Creation conflict should include both scopes').toBe(2);

    const singleScopeConflict = blueprintResolutionModule.getBlueprintCreationConflict('workspace-only');
    expect(singleScopeConflict?.paths.length, 'Existing slug in one scope should still block creation').toBe(1);
  });

  test('no active workspace resolves only global package blueprints for bare lookup', () => {
    writeRootState(`---
workspace: null
phase: null
last_updated: null
---`);
    writeWorkspaceBlueprint('workspace-hidden');
    writeGlobalBlueprint('root-visible');
    resetCaches();

    const workspaceOnly = blueprintResolutionModule.resolveBlueprint('workspace-hidden');
    expect(workspaceOnly, 'Workspace package blueprint should stay hidden without an active workspace').toBe(null);

    const rootOnly = blueprintResolutionModule.resolveBlueprint('root-visible');
    expect(rootOnly?.scope, 'Global package blueprint should remain visible').toBe('global');

    const listed = blueprintResolutionModule.listAvailableBlueprints();
    expect(listed.some((entry) => entry.scope === 'workspace'), 'Listing should include named workspace packages even without an active workspace').toBe(true);
    expect(listed.some((entry) => entry.scope === 'global'), 'Listing should include global package entries').toBe(true);
  });

  test('phase actor helpers read workspace execution state instead of the root sentinel', () => {
    writeWorkspaceBlueprint('workspace-demo');
    writeSkill();
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeWorkspaceState(`---
mode: blueprint
blueprint: workspace-demo
phase: drafting
current_phase_index: 0
last_updated: null
---`);
    resetCaches();

    const activePhaseSkill = phaseActorModule.getActivePhaseSkill().value;
    expect(activePhaseSkill?.skill, 'Active phase skill from workspace state').toBe('write-content');
    expect(activePhaseSkill?.phase, 'Active phase name from workspace state').toBe('drafting');

    writeWorkspaceState(`---
mode: blueprint
blueprint: workspace-demo
phase: user-review
current_phase_index: 1
last_updated: null
---`);
    resetCaches();

    const actor = phaseActorModule.getCurrentPhaseActor().value;
    expect(actor?.actor, 'User actor inferred from workspace state').toBe('user');
    expect(actor?.phase, 'Current phase from workspace state').toBe('user-review');
  });

  test('hook-state persistence and phase advancement stay workspace-local', () => {
    writeWorkspaceBlueprint('workspace-demo');
    writeRootState(`---
workspace: website
phase: root-sentinel
last_updated: null
---`);
    writeWorkspaceState(`---
mode: blueprint
blueprint: workspace-demo
phase: drafting
current_phase_index: 0
last_updated: null
---`);
    resetCaches();

    hookStateModule.writeHookState({ notices: { smoke: { last: 1, count: 1 } } });

    const workspaceHookStatePath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', '.hook-state.json');
    const rootHookStatePath = path.join(tempRoot, '.spec', 'orchestrator', '.hook-state.json');
    expect(fs.existsSync(workspaceHookStatePath), 'Workspace hook-state written').toBe(true);
    expect(fs.existsSync(rootHookStatePath), 'Root hook-state not mirrored').toBe(false);
    expect(Boolean(hookStateModule.readHookState().notices), 'Hook-state read succeeds from workspace path').toBe(true);

    const result = hookStateModule.advancePhase();
    expect(result?.to, 'Workspace phase advanced').toBe('user-review');

    const workspaceState = fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'), 'utf8');
    const rootState = fs.readFileSync(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), 'utf8');
    expect(workspaceState.includes('phase: user-review'), 'Workspace state updated').toBe(true);
    expect(workspaceState.includes('current_phase_index: 1'), 'Workspace phase index updated').toBe(true);
    expect(rootState.includes('phase: root-sentinel'), 'Root sentinel state unchanged').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, 'website', '.spec')), 'Legacy workspace-local .spec should stay unused').toBe(false);
  });

  test('handoff schema accepts workspace-scoped .spec outputs and global business data paths', () => {
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeFile(path.join(tempRoot, '.spec', 'workspaces', 'website', 'writing', 'logs', 'write-content', '.gitkeep'), '');
    writeFile(path.join(tempRoot, '.spec', 'workspaces', 'website', 'writing', 'deliverables', 'pages', 'site', 'home-pages', '.gitkeep'), '');
    writeFile(path.join(tempRoot, '.spec', 'shared', 'business', 'persona.md'), '# Business\n');
    resetCaches();

    const result = handoffModule.validateHandoffSchema({
      $schema: 'handoff-v1',
      id: 'workspace-write-content-home',
      skill: 'write-content',
      mode: 'direct',
      objective: 'Draft the home page',
      outputs: {
        log_path: '.spec/workspaces/website/writing/logs/write-content/2026-03-12-home.md',
        deliverable_dir: '.spec/workspaces/website/writing/deliverables/pages/site/home-pages/'
      },
      inputs: {
        business_data_path: '.spec/shared/business/'
      },
      user_confirmation: {
        proceed: true
      }
    }, 'write-content');

    expect(result.valid, `Workspace handoff schema passed: ${result.errors.join('; ')}`).toBe(true);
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
afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

