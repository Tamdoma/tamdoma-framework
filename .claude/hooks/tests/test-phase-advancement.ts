#!/usr/bin/env bun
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
import { assertEqual, assertNotNull } from './harness/asserts';
import { rootSpecDir } from '../infrastructure/paths';

const SPEC_ROOT = rootSpecDir();
const ROOT_STATE_PATH = path.join(SPEC_ROOT, 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.phase-advancement-backup';
const HOOK_STATE_PATH = path.join(SPEC_ROOT, 'workspaces', 'website', 'orchestrator', '.hook-state.json');
const HOOK_STATE_LOCK = HOOK_STATE_PATH + '.lock';
const WORKSPACE_STATE_PATH = path.join(SPEC_ROOT, 'workspaces', 'website', 'orchestrator', 'state.md');
const WORKSPACE_STATE_BACKUP = WORKSPACE_STATE_PATH + '.phase-advancement-backup';

let hookState: any;

let passed = 0;
let failed = 0;

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function loadModule(): void {
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  hookState = require('../infrastructure/hook-state');
}

function backupFile(source: string, backup: string): void {
  if (!fs.existsSync(source)) {
    return;
  }
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  fs.copyFileSync(source, backup);
}

function restoreFile(source: string, backup: string): void {
  if (fs.existsSync(backup)) {
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.copyFileSync(backup, source);
    fs.unlinkSync(backup);
    return;
  }
  if (fs.existsSync(source)) {
    fs.rmSync(source, { force: true });
  }
}

function backupFiles(): void {
  backupFile(HOOK_STATE_PATH, HOOK_STATE_PATH + '.phase-advancement-backup');
  backupFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  backupFile(WORKSPACE_STATE_PATH, WORKSPACE_STATE_BACKUP);
}

function restoreFiles(): void {
  restoreFile(HOOK_STATE_PATH, HOOK_STATE_PATH + '.phase-advancement-backup');
  restoreFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  restoreFile(WORKSPACE_STATE_PATH, WORKSPACE_STATE_BACKUP);

  if (fs.existsSync(HOOK_STATE_LOCK)) {
    fs.unlinkSync(HOOK_STATE_LOCK);
  }
  resetWorkspaceCache();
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

function test(name: string, fn: () => void): void {
  try {
    clearFiles();
    activateWebsiteWorkspace();
    loadModule();
    fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (e) {
    failed++;
    console.log(`  FAIL ${name}`);
    console.log(`    ${(e as Error).message}`);
  }
}

console.log('\nPhase Advancement Regression Tests\n');

backupFiles();

try {
  test('advancePhase moves non-checkpoint phase forward', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: 4
active_skill: test-audit-technical-seo
blocked: false`);

    const result = hookState.advancePhase();
    assertNotNull(result, 'advancePhase should return result');
    assertEqual(result.from, 'seo-planning', 'from phase');
    assertEqual(result.to, 'content-writing-prep', 'to phase');

    const fm = readFrontmatter();
    assertEqual(getIntField(fm, 'current_phase_index'), 5, 'current_phase_index');
    assertEqual(getStringField(fm, 'phase'), 'content-writing-prep', 'phase');
    assertEqual(getStringField(fm, 'active_skill'), '', 'active_skill should be cleared');
  });

  test('advancePhase updates workspace-scoped execution state when root sentinel activates a workspace', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: 4
active_skill: test-audit-technical-seo
blocked: false`);

    const result = hookState.advancePhase();
    assertNotNull(result, 'advancePhase should return result');
    assertEqual(result.from, 'seo-planning', 'workspace from phase');
    assertEqual(result.to, 'content-writing-prep', 'workspace to phase');

    const workspaceFm = readFrontmatter(WORKSPACE_STATE_PATH);
    assertEqual(getIntField(workspaceFm, 'current_phase_index'), 5, 'workspace current_phase_index');
    assertEqual(getStringField(workspaceFm, 'phase'), 'content-writing-prep', 'workspace phase');

    const rootFm = readFrontmatter(ROOT_STATE_PATH);
    assertEqual(getStringField(rootFm, 'workspace'), 'website', 'root sentinel workspace');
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
    assertEqual(getIntField(fm, 'current_phase_index'), 7, 'current_phase_index');
    assertEqual(getStringField(fm, 'phase'), 'content-writing-verify', 'phase');
    assertEqual(getStringField(fm, 'active_skill'), '', 'active_skill should be cleared');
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

    assertEqual(result.status, 'resolved', 'unavailable approval should preserve fail-open resolution');
    assertNull(hookState.getCheckpointGate(), 'unavailable approval should clear the stale gate');
    const fm = readFrontmatter();
    assertEqual(getIntField(fm, 'current_phase_index'), 0, 'unavailable approval must not advance the phase index');
    assertEqual(getStringField(fm, 'phase'), 'direct', 'unavailable approval must not change the phase');
    assertEqual(
      fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8').includes('None - checkpoint resolved.'),
      true,
      'unavailable approval should clear pending checkpoint context'
    );
  });

  test('advancePhase transitions final phase to completed', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: url-indexing
current_phase_index: 35
active_skill: dev-index-urls
blocked: false`);

    const result = hookState.advancePhase();
    assertNotNull(result, 'advancePhase should return result');
    assertEqual(result.from, 'url-indexing', 'from phase');
    assertEqual(result.to, 'completed', 'to phase');

    const fm = readFrontmatter();
    assertEqual(getIntField(fm, 'current_phase_index'), 36, 'current_phase_index');
    assertEqual(getStringField(fm, 'phase'), 'completed', 'phase');
  });

  test('final effective checkpoint approval enqueues merge exactly once', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: url-indexing
current_phase_index: 37
active_skill: dev-index-urls
blocked: false
selected_extension_ids: [journey-strategy-buildout]`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'url-indexing',
      phaseIndex: 37,
      skill: 'dev-index-urls'
    });

    const result = hookState.resolveCheckpointGate({ action: 'approve' });
    hookState.resolveCheckpointGate({ action: 'approve' });

    assertEqual(result.status, 'resolved', 'final checkpoint approval status');
    const fm = readFrontmatter();
    assertEqual(getIntField(fm, 'current_phase_index'), 38, 'effective completed index');
    assertEqual(getStringField(fm, 'phase'), 'completed', 'effective completed phase');
    const persisted = JSON.parse(fs.readFileSync(HOOK_STATE_PATH, 'utf8')) as {
      git_queue?: Array<{ action: string }>;
    };
    const merges = (persisted.git_queue ?? []).filter((signal) => signal.action === 'merge');
    assertEqual(merges.length, 1, 'merge signal count after repeated approval');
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
    assertEqual(result.status, 'noop', 'advancePhase should return noop on mismatch');
    const after = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    assertEqual(after, before, 'state.md should be unchanged');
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
    assertEqual(result.status, 'invalid-selection', 'advancePhase should return invalid selection');
    assertEqual(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), before, 'workspace state must remain unchanged');

    const fm = readFrontmatter();
    assertEqual(getStringField(fm, 'selected_extension_ids'), '["ext-alpha"]', 'selected_extension_ids');
    assertEqual(
      getStringField(fm, 'extension_selection_log'),
      '[{action: add, extension_id: ext-alpha, recorded_at: "2026-06-13T10:00:00Z"}]',
      'extension_selection_log'
    );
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

    assertEqual(result.status, 'invalid-selection', 'approval should return invalid selection');
    assertEqual(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), workspaceBefore, 'workspace state and pending checkpoint must remain unchanged');
    assertEqual(fs.readFileSync(HOOK_STATE_PATH, 'utf8'), hookStateBefore, 'gate state and Git signal queue must remain unchanged');
    assertNotNull(hookState.getCheckpointGate(), 'checkpoint gate must remain active');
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

    assertEqual(result.status, 'invalid-gate', 'approval should reject a stale snapshot index');
    assertEqual(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), workspaceBefore, 'workspace state must remain unchanged');
    assertEqual(fs.readFileSync(HOOK_STATE_PATH, 'utf8'), hookStateBefore, 'gate state and Git signal queue must remain unchanged');
    assertNotNull(hookState.getCheckpointGate(), 'checkpoint gate must remain active');
  });
} finally {
  restoreFiles();
}

console.log(`\nResults: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
  process.exit(1);
}
