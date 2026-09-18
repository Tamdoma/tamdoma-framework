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
import { afterAll, beforeAll, beforeEach, describe, expect, test, test as runTest } from 'bun:test';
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

describe('ensure-spec-exists-migrations', () => {
function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetRepo();
    fn();
  });
}

const migrationModule = require(path.join(__dirname, '..', 'infrastructure', 'ensure-spec-exists.ts')) as {
  migrateLegacyRootMode: () => { migrated: boolean; mode: string | null };
  migratePatchArchive: () => { migrated: boolean; archivedFiles: number };
  PatchArchiveCollisionError: new (sourcePath: string, destinationPath: string) => Error;
  PatchArchiveResidueError: new (residuePath: string) => Error;
};

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function resetRepo(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
}

describe('migrate-mode-source', () => {
function rootStatePath(): string {
  return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
}

function correctionsPath(): string {
  return path.join(tempRoot, '.spec', 'learnings', 'corrections.md');
}

function resetRepo(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
}

console.log('\nMode Source Migration Tests');
console.log('='.repeat(50));

test('strips legacy root mode without creating a corrections file', () => {
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const result = migrationModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    expect(result.migrated, 'migration should run').toBe(true);
    expect(result.mode, 'original mode should be returned').toBe('direct');
    expect(state.includes('mode:'), 'root state mode line should be removed').toBeFalsy();
    expect(state, 'workspace field should be preserved').toContain('workspace: website');
    expect(fs.existsSync(correctionsPath()), 'migration should not create a corrections file').toBe(false);
  });

  test('is idempotent on a clean root sentinel', () => {
    writeFile(rootStatePath(), `---
last_updated: null
workspace: website
---

# Root State
`);

    const result = migrationModule.migrateLegacyRootMode();

    expect(result.migrated, 'clean root should not migrate').toBe(false);
    expect(fs.existsSync(correctionsPath()), 'clean root should not create corrections log').toBe(false);
  });

  test('handles CRLF without leaving stray carriage returns', () => {
    writeFile(rootStatePath(), "---\r\nmode: blueprint\r\nlast_updated: null\r\nworkspace: website\r\n---\r\n\r\n# Root State\r\n");

    const result = migrationModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    expect(result.migrated, 'CRLF migration should run').toBe(true);
    expect(state.includes('\rmode:'), 'mode line should not leave a stray carriage return').toBeFalsy();
    expect(state.includes('mode:'), 'mode line should be removed').toBeFalsy();
    expect(state, 'following field should be preserved').toContain('last_updated: null');
    expect(state, 'migration should preserve the normalized body exactly').toBe('---\nlast_updated: null\nworkspace: website\n---\n\n# Root State\n');
  });

  test('strips root mode again when it reappears', () => {
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const firstResult = migrationModule.migrateLegacyRootMode();
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const secondResult = migrationModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    expect(firstResult.migrated, 'first legacy encounter should migrate').toBe(true);
    expect(secondResult.migrated, 'second legacy encounter should migrate again').toBe(true);
    expect(secondResult.mode, 'second encounter should report observed mode').toBe('direct');
    expect(state.includes('mode:'), 'reintroduced root mode should be stripped again').toBeFalsy();
    expect(fs.existsSync(correctionsPath()), 'repeated migration should not create a corrections file').toBe(false);
  });
});

describe('migrate-patch-archive', () => {
const shippedTemplateMarkerPath = path.join(__dirname, '..', '..', 'workflow', '.spec-template', 'patches', '.gitkeep');

function legacyPath(...segments: string[]): string {
  return path.join(tempRoot, '.spec', 'learnings', ...segments);
}

function archivePath(...segments: string[]): string {
  return path.join(tempRoot, '.spec', 'patches', ...segments);
}

console.log('\nPatch Archive Migration Tests');
console.log('='.repeat(50));

test('copies nested patch content before removing the legacy tree', () => {
    writeFile(legacyPath('corrections.md'), '# Corrections\n');
    writeFile(legacyPath('patches', 'root.patch'), 'root bytes\n');
    writeFile(legacyPath('patches', 'nested', 'extra.bin'), 'nested bytes\n');

    const result = migrationModule.migratePatchArchive();

    expect(result.migrated, 'legacy archive should migrate').toBe(true);
    expect(result.archivedFiles, 'every archive file should be counted').toBe(2);
    expect(fs.readFileSync(archivePath('root.patch'), 'utf8'), 'root patch bytes should survive').toBe('root bytes\n');
    expect(fs.readFileSync(archivePath('nested', 'extra.bin'), 'utf8'), 'nested archive bytes should survive').toBe('nested bytes\n');
    expect(fs.existsSync(legacyPath()), 'legacy tree should be removed after verification').toBe(false);
  });

  test('removes an empty legacy archive', () => {
    fs.mkdirSync(legacyPath('patches'), { recursive: true });
    writeFile(legacyPath('corrections.md'), '# Corrections\n');

    const result = migrationModule.migratePatchArchive();

    expect(result.migrated, 'empty legacy archive should migrate').toBe(true);
    expect(result.archivedFiles, 'empty archive should copy no files').toBe(0);
    expect(fs.existsSync(legacyPath()), 'empty legacy tree should be removed').toBe(false);
  });

  test('is a silent no-op when the legacy tree is absent', () => {
    const result = migrationModule.migratePatchArchive();

    expect(result.migrated, 'absent legacy tree should not migrate').toBe(false);
    expect(result.archivedFiles, 'absent legacy tree should report no files').toBe(0);
  });

  test('is idempotent after a completed migration', () => {
    writeFile(legacyPath('patches', 'saved.patch'), 'saved bytes\n');

    const firstResult = migrationModule.migratePatchArchive();
    const secondResult = migrationModule.migratePatchArchive();

    expect(firstResult.migrated, 'first migration should run').toBe(true);
    expect(secondResult.migrated, 'completed migration should not rerun').toBe(false);
    expect(fs.readFileSync(archivePath('saved.patch'), 'utf8'), 'archived bytes should remain').toBe('saved bytes\n');
  });

  test('deduplicates a byte-identical destination', () => {
    const legacyMarkerPath = legacyPath('patches', '.gitkeep');
    const destinationMarkerPath = archivePath('.gitkeep');
    writeFile(legacyMarkerPath, '');
    fs.mkdirSync(path.dirname(destinationMarkerPath), { recursive: true });
    fs.copyFileSync(shippedTemplateMarkerPath, destinationMarkerPath);

    expect(fs.readFileSync(shippedTemplateMarkerPath).length, 'shipped template marker should be empty').toBe(0);

    migrationModule.migratePatchArchive();

    expect(fs.readFileSync(destinationMarkerPath).length, 'identical scaffolded marker should remain empty').toBe(0);
    expect(fs.existsSync(legacyPath()), 'duplicate source should be removed after verification').toBe(false);
  });

  test('rejects a conflicting destination with both absolute paths', () => {
    const sourcePath = legacyPath('patches', 'conflict.patch');
    const destinationPath = archivePath('conflict.patch');
    writeFile(sourcePath, 'source bytes\n');
    writeFile(destinationPath, 'destination bytes\n');

    let thrown: Error | null = null;
    try {
      migrationModule.migratePatchArchive();
    } catch (error) {
      thrown = error as Error;
    }

    expect(thrown instanceof migrationModule.PatchArchiveCollisionError, 'collision should use the specific error type').toBe(true);
    expect(thrown?.message ?? '', 'collision should name the source path').toContain(sourcePath);
    expect(thrown?.message ?? '', 'collision should name the destination path').toContain(destinationPath);
    expect(fs.readFileSync(sourcePath, 'utf8'), 'collision should preserve source bytes').toBe('source bytes\n');
    expect(fs.readFileSync(destinationPath, 'utf8'), 'collision should preserve destination bytes').toBe('destination bytes\n');
  });

  test('rejects unexpected legacy residue before mutation', () => {
    const residuePath = legacyPath('notes.md');
    writeFile(legacyPath('patches', 'saved.patch'), 'saved bytes\n');
    writeFile(residuePath, 'unexpected\n');

    let thrown: Error | null = null;
    try {
      migrationModule.migratePatchArchive();
    } catch (error) {
      thrown = error as Error;
    }

    expect(thrown instanceof migrationModule.PatchArchiveResidueError, 'residue should use the specific error type').toBe(true);
    expect(thrown?.message ?? '', 'residue error should name the absolute path').toContain(residuePath);
    expect(fs.existsSync(archivePath('saved.patch')), 'residue preflight should prevent copies').toBe(false);
    expect(fs.readFileSync(legacyPath('patches', 'saved.patch'), 'utf8'), 'residue preflight should preserve source').toBe('saved bytes\n');
  });

  test('copy-stage failure preserves the complete source and rerun converges duplicates', () => {
    writeFile(legacyPath('patches', 'a.patch'), 'a bytes\n');
    writeFile(legacyPath('patches', 'nested', 'b.patch'), 'b bytes\n');
    writeFile(archivePath('nested'), 'blocking file\n');

    let thrown: Error | null = null;
    try {
      migrationModule.migratePatchArchive();
    } catch (error) {
      thrown = error as Error;
    }

    expect(thrown !== null, 'copy-stage filesystem failure should propagate').toBe(true);
    expect(fs.readFileSync(legacyPath('patches', 'a.patch'), 'utf8'), 'first source should remain').toBe('a bytes\n');
    expect(fs.readFileSync(legacyPath('patches', 'nested', 'b.patch'), 'utf8'), 'nested source should remain').toBe('b bytes\n');
    expect(fs.readFileSync(archivePath('a.patch'), 'utf8'), 'completed copy should remain as a duplicate').toBe('a bytes\n');

    fs.rmSync(archivePath('nested'));
    const rerunResult = migrationModule.migratePatchArchive();

    expect(rerunResult.migrated, 'rerun should converge after the filesystem blocker is removed').toBe(true);
    expect(fs.readFileSync(archivePath('a.patch'), 'utf8'), 'identical duplicate should converge').toBe('a bytes\n');
    expect(fs.readFileSync(archivePath('nested', 'b.patch'), 'utf8'), 'remaining file should migrate').toBe('b bytes\n');
    expect(fs.existsSync(legacyPath()), 'rerun should remove the verified legacy tree').toBe(false);
  });
});
});

afterAll(() => {
  project.cleanup();
});
