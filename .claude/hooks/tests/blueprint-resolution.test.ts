/**
 * Owner file for infrastructure/blueprint-resolution.ts.
 *
 * Cases folded from blueprint-output-declarations.test.ts (2) and
 * workspace-pathing-migration.test.ts (5) — plan D3, brief-3.
 * Single temp root: repoRoot()/claudeDir() cache on first call, so both
 * describes share one CLAUDE_PROJECT_DIR with the real .claude subtrees
 * copied in; the pathing describe writes its fixtures over the copy.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { writeActiveWorkspaceState } from './harness/state-fixtures';
import type { ResolvedBlueprint } from '../infrastructure/blueprint-resolution';
import type { HandoffObject } from '../types/contracts';

const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let resolveBlueprint: typeof import('../infrastructure/blueprint-resolution').resolveBlueprint;
let listAvailableBlueprints: typeof import('../infrastructure/blueprint-resolution').listAvailableBlueprints;
let getBlueprintCreationConflict: typeof import('../infrastructure/blueprint-resolution').getBlueprintCreationConflict;
let resetWorkspaceCache: () => void;

beforeAll(() => {
  project = createTempProjectRoot('blueprint-resolution-');
  tempRoot = project.root;
  for (const subtree of [
    ['workspaces'],
    ['extensions'],
    ['schemas'],
    ['skills'],
    ['workflow']
  ]) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', ...subtree),
      path.join(tempRoot, '.claude', ...subtree),
      { recursive: true }
    );
  }
  const module = require('../infrastructure/blueprint-resolution') as typeof import('../infrastructure/blueprint-resolution');
  resolveBlueprint = module.resolveBlueprint;
  listAvailableBlueprints = module.listAvailableBlueprints;
  getBlueprintCreationConflict = module.getBlueprintCreationConflict;
  resetWorkspaceCache = (require('../infrastructure/paths') as typeof import('../infrastructure/paths')).resetWorkspaceCache;
});

describe('blueprint-output-declarations', () => {
  const EXPECTED_NAMED_BLUEPRINTS: string[] = [
    'landing-pages/advertising-landing-page',
    'pitch/client-pitch-presentation',
    'seo/backlink-portfolio-audit',
    'seo/data-led-pr-campaign',
    'seo/satellite-network',
    'seo/satellite-network-v2',
    'seo/technical-seo-audit',
    'strategy/journey-strategy-audit',
    'website/ecommerce-website',
    'website/local-business-website',
    'website/national-brand-website',
    'website/technical-seo-fix'
  ];
  const EXPECTED_GLOBAL_BLUEPRINTS: string[] = [
    'global/_template',
    'global/fixture-extension-proof'
  ];
  let ROOT_STATE_PATH: string;
  let isActiveNamedWorkspaceArtifactPath: typeof import('../infrastructure/path-security').isActiveNamedWorkspaceArtifactPath;
  let validateHandoffSchema: typeof import('../validation/validate-handoff-schema').validateHandoffSchema;

  beforeAll(() => {
    ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
    isActiveNamedWorkspaceArtifactPath = (require('../infrastructure/path-security') as typeof import('../infrastructure/path-security')).isActiveNamedWorkspaceArtifactPath;
    validateHandoffSchema = (require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema')).validateHandoffSchema;
  });

  function shippedBlueprints(): ResolvedBlueprint[] {
    const template = resolveBlueprint('_template');
    expect(template !== null, 'global/_template must resolve through the public resolver').toBe(true);
    return [...listAvailableBlueprints(), template];
  }

  function outputPolicyHandoff(key: 'deliverable_dir', value: string): HandoffObject {
    return {
      $schema: 'handoff-v1',
      id: `blueprint-output-${key}`,
      skill: 'blueprint-output-declaration-stub',
      mode: 'direct',
      inputs: {},
      outputs: {
        log_path: '.spec/testing/logs/blueprint-output-declarations.md',
        [key]: value
      },
      user_confirmation: { proceed: true }
    };
  }

  test('shipped blueprint scope partitions remain explicit', () => {
    const blueprints = shippedBlueprints();
    expect(blueprints.filter((entry) => entry.workspace_scope === 'named').map((entry) => entry.qualified_name).sort(), 'named-scope blueprint population changed').toEqual(EXPECTED_NAMED_BLUEPRINTS);
    expect(blueprints.filter((entry) => entry.workspace_scope === 'global').map((entry) => entry.qualified_name).sort(), 'FU-GLOBAL-ARTIFACT-ROOT exclusion population changed').toEqual(EXPECTED_GLOBAL_BLUEPRINTS);
  });

  test('every named blueprint root agrees across public placement, sentinel policy, and deliverable validation', () => {
    for (const blueprint of shippedBlueprints().filter((entry) => entry.workspace_scope === 'named')) {
      writeActiveWorkspaceState(ROOT_STATE_PATH, blueprint.workspace_package);
      const expectedRoot = `${blueprint.workspace_package}/`;
      expect(blueprint.artifact_root, `${blueprint.qualified_name} placement-forced root drifted`).toBe(expectedRoot);
      expect(isActiveNamedWorkspaceArtifactPath(expectedRoot), `${blueprint.qualified_name} sentinel root should be legal`).toBe(true);
      for (const key of ['deliverable_dir'] as const) {
        const result = validateHandoffSchema(outputPolicyHandoff(key, blueprint.artifact_root as string));
        expect(result.valid, `${blueprint.qualified_name} ${key} should accept ${blueprint.artifact_root}: ${JSON.stringify(result.errors)}`).toBe(true);
      }
    }
  });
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

  beforeAll(() => {
    writeWorkspaceManifest('website', 'named', 'website/', '.spec/workspaces/website/');
    writeWorkspaceManifest('global', 'global', null, '.spec/workspaces/global/');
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
    resetWorkspaceCache();

    const local = resolveBlueprint('workspace-demo');
    expect(local?.scope, 'Workspace-local blueprint should win').toBe('workspace');
    expect(local?.workspace_package, 'Workspace package should be returned').toBe('website');
    expect(local?.path.includes(path.join('.claude', 'workspaces', 'website', 'blueprints')), 'Workspace package path should be returned').toBe(true);

    const fallback = resolveBlueprint('root-fallback');
    expect(fallback?.scope, 'Global fallback should resolve with global scope').toBe('global');
    expect(fallback?.workspace_package, 'Global package should own fallback blueprint').toBe('global');

    const template = resolveBlueprint('_template');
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
    resetWorkspaceCache();

    const named = resolveBlueprint('website/qualified-demo');
    expect(named?.workspace_package, 'Qualified named package should resolve directly').toBe('website');
    expect(named?.workspace_scope, 'Named package should preserve named scope metadata').toBe('named');
    expect(named?.workspace, 'Backward-compatible workspace field should be preserved').toBe('website');
    expect(named?.artifact_root, 'Named package should expose artifact root metadata').toBe('website/');
    expect(named?.planning_root, 'Named package should expose planning root metadata').toBe('.spec/workspaces/website/');
    expect(named?.qualified_name, 'Qualified name should be package-prefixed').toBe('website/qualified-demo');

    const global = resolveBlueprint('global/qualified-demo');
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
    resetWorkspaceCache();

    expect(resolveBlueprint('bad-named'), 'Named package should reject a non-workspace artifact root').toBe(null);
    expect(resolveBlueprint('global/bad-global'), 'Global package should reject materializing a /global/ artifact root').toBe(null);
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
    resetWorkspaceCache();

    const listed = listAvailableBlueprints();
    const conflict = listed.find((entry) => entry.qualified_name === 'website/conflict-demo');
    expect(Boolean(conflict?.conflict), 'Duplicate visible slugs should be flagged as conflicts').toBe(true);
    expect(conflict?.display_name, 'Conflict entry should surface package-qualified selection').toBe('website/conflict-demo');
    expect(conflict?.conflict_paths?.length, 'Conflict entry should include both visible paths').toBe(2);

    const creationConflict = getBlueprintCreationConflict('conflict-demo');
    expect(creationConflict?.paths.length, 'Creation conflict should include both scopes').toBe(2);

    const singleScopeConflict = getBlueprintCreationConflict('workspace-only');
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
    resetWorkspaceCache();

    const workspaceOnly = resolveBlueprint('workspace-hidden');
    expect(workspaceOnly, 'Workspace package blueprint should stay hidden without an active workspace').toBe(null);

    const rootOnly = resolveBlueprint('root-visible');
    expect(rootOnly?.scope, 'Global package blueprint should remain visible').toBe('global');

    const listed = listAvailableBlueprints();
    expect(listed.some((entry) => entry.scope === 'workspace'), 'Listing should include named workspace packages even without an active workspace').toBe(true);
    expect(listed.some((entry) => entry.scope === 'global'), 'Listing should include global package entries').toBe(true);
  });

  test('bare-name resolution scans the packages directory once and reads each manifest once', () => {
    writeWorkspaceManifest('snap-a', 'named', 'snap-a/', '.spec/workspaces/snap-a/');
    writeWorkspaceManifest('snap-b', 'named', 'snap-b/', '.spec/workspaces/snap-b/');
    writeWorkspaceManifest('snap-c', 'named', 'snap-c/', '.spec/workspaces/snap-c/');
    writeWorkspaceBlueprint('snap-only', undefined, 'snap-b');
    writeRootState(`---\nworkspace: website\nphase: null\nlast_updated: null\n---`);
    resetWorkspaceCache();
    const workspacesRoot: string = path.join(tempRoot, '.claude', 'workspaces');
    const readdirSpy = spyOn(fs, 'readdirSync');
    const readFileSpy = spyOn(fs, 'readFileSync');
    try {
      const resolved = resolveBlueprint('snap-only');
      expect(resolved?.workspace_package, 'Cross-package bare name should resolve to snap-b').toBe('snap-b');
      const rootScans = readdirSpy.mock.calls.filter((call) => String(call[0]) === workspacesRoot);
      expect(rootScans.length, 'One resolveBlueprint call should scan the packages directory once').toBe(1);
      const manifestReads = new Map<string, number>();
      for (const call of readFileSpy.mock.calls) {
        const first = String(call[0]);
        if (first.endsWith('manifest.yaml')) {
          manifestReads.set(first, (manifestReads.get(first) ?? 0) + 1);
        }
      }
      for (const [manifestPath, count] of manifestReads) {
        expect(count, `${manifestPath} should be read at most once`).toBeLessThanOrEqual(1);
      }
    } finally {
      readdirSpy.mockRestore();
      readFileSpy.mockRestore();
    }
  });

  test('invalid blueprint reference performs no directory scan', () => {
    writeRootState(`---\nworkspace: website\nphase: null\nlast_updated: null\n---`);
    resetWorkspaceCache();
    const workspacesRoot: string = path.join(tempRoot, '.claude', 'workspaces');
    const readdirSpy = spyOn(fs, 'readdirSync');
    const readFileSpy = spyOn(fs, 'readFileSync');
    try {
      expect(resolveBlueprint('a/b/c'), 'Invalid reference should return null').toBe(null);
      const rootScans = readdirSpy.mock.calls.filter((call) => String(call[0]) === workspacesRoot);
      expect(rootScans.length, 'Invalid reference should perform no directory scan').toBe(0);
    } finally {
      readdirSpy.mockRestore();
      readFileSpy.mockRestore();
    }
  });
});

afterAll(() => {
  project.cleanup();
});
