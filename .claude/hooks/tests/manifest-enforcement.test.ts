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
argument-kind: handoff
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
argument-kind: handoff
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

describe('manifest-enforcement-batch', () => {
const sourceRoot = path.resolve(__dirname, '../../..');
let rule: typeof import('../infrastructure/enforcement/rules/manifest-enforcement').default;
let ROOT_STATE_PATH = '';
const WORKSPACE_NAME = '__workspace-manifest-enforcement__';

beforeAll(() => {
  fs.cpSync(
    path.join(sourceRoot, '.claude', 'skills', 'write-content'),
    path.join(tempRoot, '.claude', 'skills', 'write-content'),
    { recursive: true }
  );
  rule = require('../infrastructure/enforcement/rules/manifest-enforcement').default;
  ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
});

function assertHasBlock(result: any, blockCode: string): void {
  const blocks = result.blocks || [];
  const found = blocks.some((b: any) => b.code === blockCode);
  if (!found) {
    const codes = blocks.map((b: any) => b.code).join(', ');
    throw new Error(`Expected block '${blockCode}', found: [${codes}]`);
  }
}

function assertNoBlocks(result: any): void {
  const blocks = result.blocks || [];
  if (blocks.length > 0) {
    const codes = blocks.map((b: any) => b.code).join(', ');
    throw new Error(`Expected no blocks, found: [${codes}]`);
  }
}

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function cleanupFixture(): void {
  resetWorkspaceCache();
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
}

function writeRootState(frontmatter: string): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---\n${frontmatter}\n---\n`, 'utf8');
  resetWorkspaceCache();
}

function clearRootState(): void {
  if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.unlinkSync(ROOT_STATE_PATH);
  }
  resetWorkspaceCache();
}

// Build a minimal NormalizedInvocation for a unit subroutine
function makeUnitInvocation(skillName: string, subroutine: string, inputs: Record<string, unknown>) {
  return {
    tool: 'Agent',
    skillName,
    subagentType: 'general-purpose',
    taskPrompt: `Execute ${subroutine}`,
    handoffPath: null,
    handoff: {
      '$schema': 'handoff-v1',
      skill: skillName,
      inputs: { ...inputs }
    },
    skillPath: `.claude/skills/${skillName}/SKILL.md`,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

const ctx = { phase: 'pre' as const };

console.log('\nManifest Enforcement Tests');
console.log('==================================================\n');

console.log('Section 1: unit manifest_path containment');
test('unit manifest_path outside .spec/ is rejected', () => {
  const outsidePath = path.join(tempRoot, '.temp', '_test-unit-manifest-outside.yaml');
  const outsideDir = path.dirname(outsidePath);
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.writeFileSync(outsidePath, 'units:\n  - unit_id: home\n    status: pending\n', 'utf-8');

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: '/.temp/_test-unit-manifest-outside.yaml'
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'manifest-path-outside-spec');
  } finally {
    if (fs.existsSync(outsidePath)) fs.unlinkSync(outsidePath);
  }
});

test('unit manifest_path symlink under .spec/ that resolves outside is rejected', () => {
  const outsideDir = path.join(tempRoot, '.temp', '_test-unit-manifest-link-outside');
  const outsideFile = path.join(outsideDir, 'manifest.yaml');
  fs.mkdirSync(outsideDir, { recursive: true });
  fs.writeFileSync(outsideFile, 'units:\n  - unit_id: home\n    status: pending\n', 'utf-8');

  const specDir = path.join(tempRoot, '.spec', 'writing', '_test-unit-manifest-link');
  fs.mkdirSync(specDir, { recursive: true });

  const fileLinkPath = path.join(specDir, 'manifest-link.yaml');
  const dirLinkPath = path.join(specDir, 'manifest-link-dir');
  let invocationPath = '/.spec/writing/_test-unit-manifest-link/manifest-link.yaml';

  try {
    try {
      fs.symlinkSync(outsideFile, fileLinkPath, 'file');
    } catch {
      try {
        fs.symlinkSync(outsideDir, dirLinkPath, 'junction');
        invocationPath = '/.spec/writing/_test-unit-manifest-link/manifest-link-dir/manifest.yaml';
      } catch {
        throw new Error('MISSING_PREREQ(unprivileged symlink creation): fs.symlinkSync under .spec/ manifest escape test. Provide it: run hooks tests on a host that permits unprivileged symlinks (Linux, or Windows developer mode)');
      }
    }

    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: invocationPath
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'manifest-path-outside-spec');
  } finally {
    for (const linkPath of [fileLinkPath, dirLinkPath]) {
      if (fs.existsSync(linkPath)) {
        const stat = fs.lstatSync(linkPath);
        if (stat.isSymbolicLink()) {
          fs.unlinkSync(linkPath);
        }
      }
    }
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
    if (fs.existsSync(outsideDir)) fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});

test('valid unit manifest_path under .spec/ with pending unit passes', () => {
  const specDir = path.join(tempRoot, '.spec', 'writing', '_test-unit-manifest');
  fs.mkdirSync(specDir, { recursive: true });
  const manifestFile = path.join(specDir, 'manifest.yaml');
  fs.writeFileSync(
    manifestFile,
    'units:\n  - unit_id: home\n    status: pending\n  - unit_id: about\n    status: complete\n',
    'utf-8'
  );

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: '/.spec/writing/_test-unit-manifest/manifest.yaml'
    });
    const result = rule.run(inv, ctx);
    assertNoBlocks(result);
  } finally {
    if (fs.existsSync(manifestFile)) fs.unlinkSync(manifestFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

test('malformed manifest YAML blocks instead of crashing', () => {
  const specDir = path.join(tempRoot, '.spec', 'writing', '_test-unit-manifest-malformed');
  fs.mkdirSync(specDir, { recursive: true });
  const manifestFile = path.join(specDir, 'manifest.yaml');
  fs.writeFileSync(manifestFile, 'units:\n  - unit_id: home\n    status: [\n', 'utf-8');

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: '/.spec/writing/_test-unit-manifest-malformed/manifest.yaml'
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'manifest-parse-error');
  } finally {
    if (fs.existsSync(manifestFile)) fs.unlinkSync(manifestFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

test('valid YAML without units array blocks instead of crashing', () => {
  const specDir = path.join(tempRoot, '.spec', 'writing', '_test-unit-manifest-missing-units');
  fs.mkdirSync(specDir, { recursive: true });
  const manifestFile = path.join(specDir, 'manifest.yaml');
  fs.writeFileSync(manifestFile, 'batch_id: 7\nsummary: no units here\n', 'utf-8');

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: '/.spec/writing/_test-unit-manifest-missing-units/manifest.yaml'
    });
    const result = rule.run(inv, ctx);
    assertHasBlock(result, 'manifest-parse-error');
  } finally {
    if (fs.existsSync(manifestFile)) fs.unlinkSync(manifestFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

test('workspace-scoped unit manifest_path under active workspace .spec with pending unit passes', () => {
  writeRootState(`workspace: ${WORKSPACE_NAME}`);
  const specDir = path.join(tempRoot, '.spec', 'workspaces', WORKSPACE_NAME, 'writing', '_test-unit-manifest-workspace');
  fs.mkdirSync(specDir, { recursive: true });
  const manifestFile = path.join(specDir, 'manifest.yaml');
  fs.writeFileSync(
    manifestFile,
    'units:\n  - unit_id: home\n    status: pending\n  - unit_id: about\n    status: complete\n',
    'utf-8'
  );

  try {
    const inv = makeUnitInvocation('write-content', 'units/service-page', {
      unit_id: 'home',
      manifest_path: `/.spec/workspaces/${WORKSPACE_NAME}/writing/_test-unit-manifest-workspace/manifest.yaml`
    });
    const result = rule.run(inv, ctx);
    assertNoBlocks(result);
  } finally {
    clearRootState();
    if (fs.existsSync(manifestFile)) fs.unlinkSync(manifestFile);
    if (fs.existsSync(specDir)) fs.rmSync(specDir, { recursive: true, force: true });
  }
});

afterAll(() => {
  cleanupFixture();
});
});

afterAll(() => {
  project.cleanup();
});
