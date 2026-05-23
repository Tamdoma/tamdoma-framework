#!/usr/bin/env bun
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

function assertFalse(actual: unknown, message: string): void {
  if (actual) {
    throw new Error(`${message}: expected falsy value`);
  }
}

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-pathing-migration-'));

process.env.CLAUDE_PROJECT_DIR = tempRoot;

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
  getActivePhaseSkill: () => { skill: string; phase: string } | null;
  getCurrentPhaseActor: () => { actor: string; phase: string } | null;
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

try {
  test('ensureSpecExists seeds workspace execution surfaces without copying root-only files', () => {
    const first = ensureSpecModule.ensureSpecExists();
    assertTrue(first.created, 'Initial root .spec bootstrap');
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'config.md')), 'Root config created');

    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    resetCaches();

    const second = ensureSpecModule.ensureSpecExists();
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md')), 'Workspace state created');
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs')), 'Workspace handoffs dir created');
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables')), 'Workspace deliverables dir created');
    assertTrue(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs')), 'Workspace logs dir created');
    assertTrue(fs.existsSync(path.join(tempRoot, 'website')), 'Workspace artifact root created during activation');
    assertFalse(fs.existsSync(path.join(tempRoot, 'website', '.spec', 'config.md')), 'Root-only config not copied into workspace');
    assertTrue(second.created, 'Workspace scaffolding reported as created');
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
    assertEqual(local?.scope, 'workspace', 'Workspace-local blueprint should win');
    assertEqual(local?.workspace_package, 'website', 'Workspace package should be returned');
    assertTrue(local?.path.includes(path.join('.claude', 'workspaces', 'website', 'blueprints')), 'Workspace package path should be returned');

    const fallback = blueprintResolutionModule.resolveBlueprint('root-fallback');
    assertEqual(fallback?.scope, 'global', 'Global fallback should resolve with global scope');
    assertEqual(fallback?.workspace_package, 'global', 'Global package should own fallback blueprint');

    const template = blueprintResolutionModule.resolveBlueprint('_template');
    assertEqual(template?.scope, 'global', '_template should always resolve from global package');
    assertEqual(template?.workspace_package, 'global', '_template should stay global');
    assertTrue(Boolean(template?.path.endsWith(path.join('.claude', 'workspaces', 'global', 'blueprints', '_template.md'))), 'Template path should stay global-package scoped');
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
    assertEqual(named?.workspace_package, 'website', 'Qualified named package should resolve directly');
    assertEqual(named?.workspace_scope, 'named', 'Named package should preserve named scope metadata');
    assertEqual(named?.workspace, 'website', 'Backward-compatible workspace field should be preserved');
    assertEqual(named?.artifact_root, 'website/', 'Named package should expose artifact root metadata');
    assertEqual(named?.planning_root, '.spec/workspaces/website/', 'Named package should expose planning root metadata');
    assertEqual(named?.qualified_name, 'website/qualified-demo', 'Qualified name should be package-prefixed');

    const global = blueprintResolutionModule.resolveBlueprint('global/qualified-demo');
    assertEqual(global?.workspace_package, 'global', 'Qualified global package should resolve directly');
    assertEqual(global?.workspace_scope, 'global', 'Global package should preserve global scope metadata');
    assertEqual(global?.workspace, null, 'Global package should not expose a named workspace');
    assertEqual(global?.artifact_root, 'docs/', 'Global package should expose explicit artifact root metadata');
    assertEqual(global?.planning_root, '.spec/workspaces/global/', 'Global package should expose planning root metadata');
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

    assertEqual(blueprintResolutionModule.resolveBlueprint('bad-named'), null, 'Named package should reject a non-workspace artifact root');
    assertEqual(blueprintResolutionModule.resolveBlueprint('global/bad-global'), null, 'Global package should reject materializing a /global/ artifact root');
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
    assertTrue(Boolean(conflict?.conflict), 'Duplicate visible slugs should be flagged as conflicts');
    assertEqual(conflict?.display_name, 'website/conflict-demo', 'Conflict entry should surface package-qualified selection');
    assertEqual(conflict?.conflict_paths?.length, 2, 'Conflict entry should include both visible paths');

    const creationConflict = blueprintResolutionModule.getBlueprintCreationConflict('conflict-demo');
    assertEqual(creationConflict?.paths.length, 2, 'Creation conflict should include both scopes');

    const singleScopeConflict = blueprintResolutionModule.getBlueprintCreationConflict('workspace-only');
    assertEqual(singleScopeConflict?.paths.length, 1, 'Existing slug in one scope should still block creation');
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
    assertEqual(workspaceOnly, null, 'Workspace package blueprint should stay hidden without an active workspace');

    const rootOnly = blueprintResolutionModule.resolveBlueprint('root-visible');
    assertEqual(rootOnly?.scope, 'global', 'Global package blueprint should remain visible');

    const listed = blueprintResolutionModule.listAvailableBlueprints();
    assertTrue(listed.some((entry) => entry.scope === 'workspace'), 'Listing should include named workspace packages even without an active workspace');
    assertTrue(listed.some((entry) => entry.scope === 'global'), 'Listing should include global package entries');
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

    const activePhaseSkill = phaseActorModule.getActivePhaseSkill();
    assertEqual(activePhaseSkill?.skill, 'write-content', 'Active phase skill from workspace state');
    assertEqual(activePhaseSkill?.phase, 'drafting', 'Active phase name from workspace state');

    writeWorkspaceState(`---
mode: blueprint
blueprint: workspace-demo
phase: user-review
current_phase_index: 1
last_updated: null
---`);
    resetCaches();

    const actor = phaseActorModule.getCurrentPhaseActor();
    assertEqual(actor?.actor, 'user', 'User actor inferred from workspace state');
    assertEqual(actor?.phase, 'user-review', 'Current phase from workspace state');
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
    assertTrue(fs.existsSync(workspaceHookStatePath), 'Workspace hook-state written');
    assertFalse(fs.existsSync(rootHookStatePath), 'Root hook-state not mirrored');
    assertTrue(Boolean(hookStateModule.readHookState().notices), 'Hook-state read succeeds from workspace path');

    const result = hookStateModule.advancePhase();
    assertEqual(result?.to, 'user-review', 'Workspace phase advanced');

    const workspaceState = fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'), 'utf8');
    const rootState = fs.readFileSync(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), 'utf8');
    assertTrue(workspaceState.includes('phase: user-review'), 'Workspace state updated');
    assertTrue(workspaceState.includes('current_phase_index: 1'), 'Workspace phase index updated');
    assertTrue(rootState.includes('phase: root-sentinel'), 'Root sentinel state unchanged');
    assertFalse(fs.existsSync(path.join(tempRoot, 'website', '.spec')), 'Legacy workspace-local .spec should stay unused');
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
      skill: 'write-content',
      mode: 'direct',
      objective: 'Draft the home page',
      outputs: {
        log_path: '.spec/workspaces/website/writing/logs/write-content/2026-03-12-home.md',
        deliverable_path: '.spec/workspaces/website/writing/deliverables/pages/site/home-pages/home.md'
      },
      inputs: {
        business_data_path: '.spec/shared/business/'
      },
      user_confirmation: {
        proceed: true
      }
    }, 'write-content');

    assertTrue(result.valid, `Workspace handoff schema passed: ${result.errors.join('; ')}`);
  });

  test('manifest enforcement accepts workspace-scoped batch assignment paths', () => {
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeSkill();
    writeFile(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'writing', 'context', 'site', 'unit-specs', '_batch-assignments.yaml'),
      'batch_id: 1\n'
    );
    resetCaches();

    const result = manifestRule.run({
      tool: 'Skill',
      skillName: 'write-content',
      handoff: {
        subroutines: ['batch/write'],
        inputs: {
          batch_id: 1,
          batch_assignments_path: '.spec/workspaces/website/writing/context/site/unit-specs/_batch-assignments.yaml'
        }
      }
    }, {});

    assertEqual(result.blocks.length, 0, `Manifest enforcement should allow workspace path: ${result.blocks.map((b) => b.message).join('; ')}`);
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
console.log(`Workspace Pathing Migration Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
