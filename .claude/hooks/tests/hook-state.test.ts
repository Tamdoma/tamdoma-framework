/**
 * Owner file for infrastructure/hook-state.ts.
 *
 * Cases folded from effective-phases.test.ts (1),
 * workspace-pathing-migration.test.ts (1), and
 * workspace-state-scoping.test.ts (4) — plan D3, brief-3.
 * Single temp root: repoRoot()/claudeDir() cache on first call, so all
 * describes share one CLAUDE_PROJECT_DIR; each describe writes the
 * fixtures its input file provided.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let pathsModule: { resetWorkspaceCache: () => void };
let hookStateModule: {
  writeHookState: (state: Record<string, unknown>) => void;
  readHookState: () => Record<string, unknown>;
  advancePhase: () => { advanced: boolean; from: string; to: string } | null;
  invalidateCache: () => void;
  setPendingLogRead: (logPath: string) => void;
  findMatchingPendingLogPath: (filePath: string) => string | null;
  setCheckpointGate: (gate: { blueprint: string; phase: string; phaseIndex: number; skill: string }) => void;
  resolveCheckpointGate: (input: { action: string }) => { status: string };
  getCheckpointGate: () => unknown;
};
let phaseActorModule: {
  getActivePhaseSkill: () => { status: string; value?: { skill: string; phase: string } | null };
  getCurrentPhaseActor: () => { status: string; value?: { actor: string; phase: string } | null };
  invalidatePhaseSkillCache: () => void;
  parseWorkspaceStateSnapshot: typeof import('../infrastructure/phase-actor').parseWorkspaceStateSnapshot;
};
let skillRegistryModule: { invalidateCache: () => void };
let ensureSpecExists: () => { created: boolean; warning?: string };

beforeAll(() => {
  project = createTempProjectRoot('hook-state-');
  tempRoot = project.root;
  pathsModule = require('../infrastructure/paths') as typeof pathsModule;
  hookStateModule = require('../infrastructure/hook-state') as typeof hookStateModule;
  phaseActorModule = require('../infrastructure/phase-actor') as typeof phaseActorModule;
  skillRegistryModule = require('../infrastructure/skill-registry') as typeof skillRegistryModule;
  ensureSpecExists = (require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists')).ensureSpecExists;
});

describe('effective-phases', () => {
  const ROOT_STATE_PATH = (): string => path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  const WORKSPACE_STATE_PATH = (): string => path.join(tempRoot, '.spec', 'workspaces', 'global', 'orchestrator', 'state.md');
  const HOOK_STATE_PATH = (): string => path.join(tempRoot, '.spec', 'workspaces', 'global', 'orchestrator', '.hook-state.json');

  function resetCaches(): void {
    pathsModule.resetWorkspaceCache();
    phaseActorModule.invalidatePhaseSkillCache();
  }

  function activateFixtureState(phase: string, phaseIndex: number, selectedExtensionIds: string[]): void {
    fs.mkdirSync(path.dirname(ROOT_STATE_PATH()), { recursive: true });
    fs.writeFileSync(ROOT_STATE_PATH(), `---
workspace: global
---
`, 'utf8');
    fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH()), { recursive: true });
    fs.writeFileSync(WORKSPACE_STATE_PATH(), `---
mode: blueprint
blueprint: global/fixture-extension-proof
phase: ${phase}
current_phase_index: ${phaseIndex}
selected_extension_ids: [${selectedExtensionIds.join(', ')}]
---
`, 'utf8');
    resetCaches();
  }

  beforeAll(() => {
    for (const subtree of [
      ['workspaces', 'global'],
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
  });

  test('checkpoint approval advances through inserted effective phase before clearing gate', () => {
    activateFixtureState('fixture-evidence-review', 2, ['fixture-extension-proof']);
    fs.rmSync(HOOK_STATE_PATH(), { force: true });
    hookStateModule.setCheckpointGate({
      blueprint: 'global/fixture-extension-proof',
      phase: 'fixture-evidence-review',
      phaseIndex: 2,
      skill: 'test-verify'
    });
    const resolution = hookStateModule.resolveCheckpointGate({ action: 'approve' });
    const state = phaseActorModule.parseWorkspaceStateSnapshot(fs.readFileSync(WORKSPACE_STATE_PATH(), 'utf8'), WORKSPACE_STATE_PATH());
    expect(resolution.status === 'resolved', `checkpoint approval should resolve: ${JSON.stringify(resolution)}`).toBe(true);
    expect(state?.phase === 'fixture-final-check' && state.currentPhaseIndex === 3, `unexpected advanced state: ${JSON.stringify(state)}`).toBe(true);
    expect(hookStateModule.getCheckpointGate() === null, 'checkpoint gate must clear after successful advance').toBe(true);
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
});

describe('workspace-state-scoping', () => {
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

  function runPosttoolAgent(input: Record<string, unknown>): SpawnSyncReturns<string> {
    return spawnSync('bun', [posttoolAgentScript], {
      cwd: tempRoot,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
      input: JSON.stringify(input),
      encoding: 'utf8'
    });
  }

  beforeEach(() => {
    resetRepo();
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
});

afterAll(() => {
  project.cleanup();
});
