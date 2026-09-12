/**
 * Phase Advancement Regression Tests
 *
 * Covers deterministic frontmatter advancement paths:
 * - advancePhase for non-checkpoint phases
 * - resolveCheckpointGate('approve') advancing checkpoint phases
 * - final phase transition to completed
 * - idempotency guard on phase/index mismatch
 */

import * as fs from 'fs';
import * as path from 'path';

import { createTempProjectRoot } from './harness/temp-project-root';
import { afterAll, beforeEach, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('phase-advancement-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['extensions'],
  ['schemas']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const HOOK_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', '.hook-state.json');
const HOOK_STATE_LOCK = HOOK_STATE_PATH + '.lock';
const WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');

let hookState: typeof import('../infrastructure/hook-state');

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function loadModule(): void {
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  hookState = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
}

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

function clearFiles(): void {
  if (fs.existsSync(HOOK_STATE_PATH)) {
    fs.unlinkSync(HOOK_STATE_PATH);
  }
  if (fs.existsSync(HOOK_STATE_LOCK)) {
    fs.unlinkSync(HOOK_STATE_LOCK);
  }
  if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.unlinkSync(ROOT_STATE_PATH);
  }
  if (fs.existsSync(WORKSPACE_STATE_PATH)) {
    fs.unlinkSync(WORKSPACE_STATE_PATH);
  }
  resetWorkspaceCache();
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(
    ROOT_STATE_PATH,
    `---
mode: direct
workspace: website
---

# Root State
`,
    'utf8'
  );
  resetWorkspaceCache();
}

function writeWorkspaceStateMd(frontmatter: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(
    WORKSPACE_STATE_PATH,
    `---\n${frontmatter}\n---\n\n# Workspace State\n`,
    'utf8'
  );
  resetWorkspaceCache();
}

function readFrontmatter(targetPath: string = WORKSPACE_STATE_PATH): string {
  const content = fs.readFileSync(targetPath, 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    throw new Error('Frontmatter not found in state.md');
  }
  return match[1];
}

function getIntField(frontmatter: string, key: string): number {
  const match = frontmatter.match(new RegExp(`${key}:\\s*(\\d+)`));
  if (!match) {
    throw new Error(`Missing numeric field: ${key}`);
  }
  return parseInt(match[1], 10);
}

function getStringField(frontmatter: string, key: string): string {
  const match = frontmatter.match(new RegExp(`^${key}:[ \\t]*([^\\r\\n]*)$`, 'm'));
  if (!match) {
    throw new Error(`Missing field: ${key}`);
  }
  return match[1].trim();
}

function assertNull(actual: unknown, msg: string): void {
  if (actual !== null) {
    throw new Error(`${msg}: expected null, got ${JSON.stringify(actual)}`);
  }
}

beforeEach(() => {
  clearFiles();
  activateWebsiteWorkspace();
  loadModule();
});

test('advancePhase moves non-checkpoint phase forward', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: 4
active_skill: test-audit-technical-seo
blocked: false`);
    fs.appendFileSync(WORKSPACE_STATE_PATH, '\n## Notes\n\nKeep this body.\n', 'utf8');

    const result = hookState.advancePhase();
    expect(result, 'advancePhase should return result').not.toBeNull();
    expect(result.from, 'from phase').toBe('seo-planning');
    expect(result.to, 'to phase').toBe('content-writing-prep');

    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'current_phase_index').toBe(5);
    expect(getStringField(fm, 'phase'), 'phase').toBe('content-writing-prep');
    expect(getStringField(fm, 'active_skill'), 'active_skill should be cleared').toBe('');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8').endsWith('\n## Notes\n\nKeep this body.\n'), 'state body should be preserved exactly').toBe(true);
  });

  test('advancePhase updates workspace-scoped execution state when root sentinel activates a workspace', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: 4
active_skill: test-audit-technical-seo
blocked: false`);

    const result = hookState.advancePhase();
    expect(result, 'advancePhase should return result').not.toBeNull();
    expect(result.from, 'workspace from phase').toBe('seo-planning');
    expect(result.to, 'workspace to phase').toBe('content-writing-prep');

    const workspaceFm = readFrontmatter(WORKSPACE_STATE_PATH);
    expect(getIntField(workspaceFm, 'current_phase_index'), 'workspace current_phase_index').toBe(5);
    expect(getStringField(workspaceFm, 'phase'), 'workspace phase').toBe('content-writing-prep');

    const rootFm = readFrontmatter(ROOT_STATE_PATH);
    expect(getStringField(rootFm, 'workspace'), 'root sentinel workspace').toBe('website');
  });

  test('resolveCheckpointGate approve advances and clears gate', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: content-writing-execution
current_phase_index: 6
active_skill: write-content
blocked: false`);

    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing-execution',
      phaseIndex: 6,
      skill: 'write-content'
    });

    hookState.resolveCheckpointGate({ action: 'approve' });
    const gate = hookState.getCheckpointGate();
    assertNull(gate, 'checkpoint gate should be cleared');

    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'current_phase_index').toBe(7);
    expect(getStringField(fm, 'phase'), 'phase').toBe('content-writing-verify');
    expect(getStringField(fm, 'active_skill'), 'active_skill should be cleared').toBe('');
  });

  test('checkpoint approval clears the gate without advancement when phase context is unavailable', () => {
    writeWorkspaceStateMd(`mode: direct
phase: direct
current_phase_index: 0
active_skill:
blocked: false`);
    fs.appendFileSync(WORKSPACE_STATE_PATH, '\n## Next Action\n\nWait for approval.\n', 'utf8');
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing-execution',
      phaseIndex: 6,
      skill: 'write-content'
    });

    const result = hookState.resolveCheckpointGate({ action: 'approve' });

    expect(result.status, 'unavailable approval should preserve fail-open resolution').toBe('resolved');
    assertNull(hookState.getCheckpointGate(), 'unavailable approval should clear the stale gate');
    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'unavailable approval must not advance the phase index').toBe(0);
    expect(getStringField(fm, 'phase'), 'unavailable approval must not change the phase').toBe('direct');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8').includes('None - checkpoint resolved.'), 'unavailable approval should clear pending checkpoint context').toBe(true);
  });

  test('advancePhase transitions final phase to completed', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: url-indexing
current_phase_index: 36
active_skill: dev-index-urls
blocked: false`);

    const result = hookState.advancePhase();
    expect(result, 'advancePhase should return result').not.toBeNull();
    expect(result.from, 'from phase').toBe('url-indexing');
    expect(result.to, 'to phase').toBe('completed');

    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'current_phase_index').toBe(37);
    expect(getStringField(fm, 'phase'), 'phase').toBe('completed');
  });

  test('final effective checkpoint approval enqueues merge exactly once', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: url-indexing
current_phase_index: 38
active_skill: dev-index-urls
blocked: false
selected_extension_ids: [journey-strategy-buildout]`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'url-indexing',
      phaseIndex: 38,
      skill: 'dev-index-urls'
    });

    const result = hookState.resolveCheckpointGate({ action: 'approve' });
    hookState.resolveCheckpointGate({ action: 'approve' });

    expect(result.status, 'final checkpoint approval status').toBe('resolved');
    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'effective completed index').toBe(39);
    expect(getStringField(fm, 'phase'), 'effective completed phase').toBe('completed');
    const persisted = JSON.parse(fs.readFileSync(HOOK_STATE_PATH, 'utf8')) as {
      git_queue?: Array<{ action: string }>;
    };
    const merges = (persisted.git_queue ?? []).filter((signal) => signal.action === 'merge');
    expect(merges.length, 'merge signal count after repeated approval').toBe(1);
  });

  test('advancePhase is no-op on phase/index mismatch', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: content-writing-prep
current_phase_index: 3
active_skill: write-content
blocked: false`);

    const before = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    const result = hookState.advancePhase();
    expect(result.status, 'advancePhase should return noop on mismatch').toBe('noop');
    const after = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    expect(after, 'state.md should be unchanged').toBe(before);
  });

  test('advancePhase blocks invalid extension selection without changing state', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: 4
active_skill: test-audit-technical-seo
blocked: false
selected_extension_ids: ["ext-alpha"]
extension_selection_log: [{action: add, extension_id: ext-alpha, recorded_at: "2026-06-13T10:00:00Z"}]`);

    const before = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    const result = hookState.advancePhase();
    expect(result.status, 'advancePhase should return invalid selection').toBe('invalid-selection');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), 'workspace state must remain unchanged').toBe(before);

    const fm = readFrontmatter();
    expect(getStringField(fm, 'selected_extension_ids'), 'selected_extension_ids').toBe('["ext-alpha"]');
    expect(getStringField(fm, 'extension_selection_log'), 'extension_selection_log').toBe('[{action: add, extension_id: ext-alpha, recorded_at: "2026-06-13T10:00:00Z"}]');
  });

  test('checkpoint approval with invalid selection preserves gate, workspace state, and Git signals', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: 4
active_skill: test-audit-technical-seo
blocked: false
selected_extension_ids: [ext-alpha]`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'seo-planning',
      phaseIndex: 4,
      skill: 'test-audit-technical-seo'
    });
    const workspaceBefore = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    const hookStateBefore = fs.readFileSync(HOOK_STATE_PATH, 'utf8');

    const result = hookState.resolveCheckpointGate({ action: 'approve' });

    expect(result.status, 'approval should return invalid selection').toBe('invalid-selection');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), 'workspace state and pending checkpoint must remain unchanged').toBe(workspaceBefore);
    expect(fs.readFileSync(HOOK_STATE_PATH, 'utf8'), 'gate state and Git signal queue must remain unchanged').toBe(hookStateBefore);
    expect(hookState.getCheckpointGate(), 'checkpoint gate must remain active').not.toBeNull();
  });

  test('checkpoint approval with stale snapshot index preserves gate, state, and Git signals', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: content-writing-execution
current_phase_index: 5
active_skill: write-content
blocked: false`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing-execution',
      phaseIndex: 6,
      skill: 'write-content'
    });
    const workspaceBefore = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    const hookStateBefore = fs.readFileSync(HOOK_STATE_PATH, 'utf8');

    const result = hookState.resolveCheckpointGate({ action: 'approve' });

    expect(result.status, 'approval should reject a stale snapshot index').toBe('invalid-gate');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), 'workspace state must remain unchanged').toBe(workspaceBefore);
    expect(fs.readFileSync(HOOK_STATE_PATH, 'utf8'), 'gate state and Git signal queue must remain unchanged').toBe(hookStateBefore);
    expect(hookState.getCheckpointGate(), 'checkpoint gate must remain active').not.toBeNull();
  });
afterAll(() => {
  cleanupFixture();
});
