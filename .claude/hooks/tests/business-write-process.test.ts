/**
 * Business Write Process Tests (U3, plan D11/C4)
 *
 * Proves both registered entries with temp project roots and real PreToolUse
 * stdin JSON:
 * - Write/Edit via .claude/hooks/index.ts
 * - cp / mkdir -p via .claude/hooks/pretool/pretool-bash-astro-init.ts
 *
 * Temp roots copy .claude/workspaces/website, landing-pages, extensions,
 * schemas like user-phase-gate.test.ts. One extra copy
 * (.claude/skills/dev-lens-connector) lets the Bash entry load its
 * enforcement rules: integration-write-non-canonical reads its handoff schema
 * via repoRoot() at import time, and without it every Bash spawn fails with
 * browser-enforcement-error instead of reaching the business gate.
 *
 * Block diagnostics: hook-logger exitBlock() + emit() write to stderr with
 * exit 2. AC2 says stdout; we assert on combined stdout+stderr so the block
 * code, phase name, and window message are proven regardless of stream.
 */
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('business-write-process-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['extensions'],
  ['schemas'],
  ['skills', 'dev-lens-connector'],
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
const { getCurrentPhaseActor } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');

const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
const SPEC_ROOT = path.join(tempRoot, '.spec');

function getResolvedPhase(): string | null {
  const r = getCurrentPhaseActor();
  if (r.status !== 'resolved') return null;
  if (r.value === null) return null;
  return r.value.phase;
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, '---\nworkspace: website\n---\n', 'utf8');
  resetWorkspaceCache();
}

function setPhase(blueprint: string, index: number, phase: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(
    WORKSPACE_STATE_PATH,
    '---\nmode: blueprint\nblueprint: ' + blueprint + '\ncurrent_phase_index: ' + index + '\nphase: ' + phase + '\n---\n',
    'utf8'
  );
  resetWorkspaceCache();
}

function businessAbs(rel: string): string {
  return path.join(tempRoot, '.spec', 'shared', 'business', rel);
}

function ensureBusinessFile(rel: string, content: string | Buffer): string {
  const abs = businessAbs(rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return abs;
}

function ensureBusinessDir(rel: string): string {
  const abs = businessAbs(rel);
  fs.mkdirSync(abs, { recursive: true });
  return abs;
}

function removeBusinessPath(rel: string): void {
  try {
    fs.rmSync(businessAbs(rel), { recursive: true, force: true });
  } catch {
    // missing is the desired state
  }
}

function hookEnv(): Record<string, string> {
  return { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: SPEC_ROOT };
}

function runWrite(filePath: string, content: string) {
  return runCliHook(
    'index.ts',
    { tool_name: 'Write', tool_input: { file_path: filePath, content }, cwd: tempRoot },
    { cwd: tempRoot, env: hookEnv() }
  );
}

function runEdit(filePath: string, oldString: string, newString: string) {
  return runCliHook(
    'index.ts',
    { tool_name: 'Edit', tool_input: { file_path: filePath, old_string: oldString, new_string: newString }, cwd: tempRoot },
    { cwd: tempRoot, env: hookEnv() }
  );
}

function runBash(command: string) {
  return runCliHook(
    'pretool/pretool-bash-astro-init.ts',
    { tool_name: 'Bash', tool_input: { command }, cwd: tempRoot },
    { cwd: tempRoot, env: hookEnv() }
  );
}

function expectAllow(result: { exitCode: number | null; stdout: string; stderr: string }, label: string): void {
  expect(result.exitCode, label + ' exit 0 got ' + result.exitCode + ' stderr=' + result.stderr.slice(0, 400)).toBe(0);
}

function expectBusinessDeny(
  result: { exitCode: number | null; stdout: string; stderr: string },
  phaseOrReason: string,
  label: string
): void {
  expect(result.exitCode, label + ' exits 2 got ' + result.exitCode).toBe(2);
  const combined = result.stdout + '\n' + result.stderr;
  expect(combined.includes('[tamdoma][BLOCK][user-phase-write]'), label + ' keeps block code in ' + combined.slice(0, 500)).toBe(true);
  expect(combined.includes(phaseOrReason), label + ' names ' + phaseOrReason).toBe(true);
  expect(combined.toLowerCase().includes('open only during info-gathering'), label + ' states window').toBe(true);
}

activateWebsiteWorkspace();
ensureBusinessDir('media/photos');

test('AC2 Write allows during info-gathering, denies in information-architecture', () => {
  setPhase('local-business-website', 1, 'info-gathering');
  expect(getResolvedPhase(), 'resolved info-gathering').toBe('info-gathering');
  expectAllow(runWrite('.spec/shared/business/brand/voice.md', '# hello'), 'Write info');

  setPhase('local-business-website', 2, 'information-architecture');
  expect(getResolvedPhase(), 'resolved information-architecture').toBe('information-architecture');
  expectBusinessDeny(
    runWrite('.spec/shared/business/brand/voice.md', '# hello'),
    'information-architecture',
    'Write later phase'
  );
});

test('AC2 Edit allows during info-gathering, denies in information-architecture', () => {
  setPhase('local-business-website', 1, 'info-gathering');
  expect(getResolvedPhase(), 'resolved info-gathering').toBe('info-gathering');
  ensureBusinessFile('brand/edit-probe.md', 'old content');
  expectAllow(runEdit('.spec/shared/business/brand/edit-probe.md', 'old', 'new'), 'Edit info');

  setPhase('local-business-website', 2, 'information-architecture');
  expect(getResolvedPhase(), 'resolved information-architecture').toBe('information-architecture');
  ensureBusinessFile('brand/edit-probe.md', 'old content');
  expectBusinessDeny(
    runEdit('.spec/shared/business/brand/edit-probe.md', 'old', 'new'),
    'information-architecture',
    'Edit later phase'
  );
});

test('AC3 cp from-client allows during info-gathering, denies in information-architecture', () => {
  ensureBusinessFile('from-client/logo.png', 'fakepng-bytes');
  ensureBusinessDir('media/photos');
  const cmd = 'cp .spec/shared/business/from-client/logo.png .spec/shared/business/media/photos/logo.png';

  setPhase('local-business-website', 1, 'info-gathering');
  expect(getResolvedPhase(), 'resolved info-gathering').toBe('info-gathering');
  expectAllow(runBash(cmd), 'cp info');

  setPhase('local-business-website', 2, 'information-architecture');
  expect(getResolvedPhase(), 'resolved information-architecture').toBe('information-architecture');
  expectBusinessDeny(runBash(cmd), 'information-architecture', 'cp later phase');
});

test('AC4 project-init blank Write to missing allows', () => {
  setPhase('local-business-website', 0, 'project-init');
  expect(getResolvedPhase(), 'resolved project-init').toBe('project-init');
  removeBusinessPath('brand/blank-allow.md');
  expectAllow(runWrite('.spec/shared/business/brand/blank-allow.md', ''), 'blank missing');
});

test('AC4 project-init populated, overwrite, Edit, and from-client deny', () => {
  setPhase('local-business-website', 0, 'project-init');
  expect(getResolvedPhase(), 'resolved project-init').toBe('project-init');

  removeBusinessPath('brand/populated-new.md');
  expectBusinessDeny(
    runWrite('.spec/shared/business/brand/populated-new.md', '# hello'),
    'project-init',
    'populated new'
  );

  ensureBusinessFile('brand/exists.md', 'prior');
  expectBusinessDeny(runWrite('.spec/shared/business/brand/exists.md', ''), 'project-init', 'overwrite blank');
  expectBusinessDeny(runWrite('.spec/shared/business/brand/exists.md', '# hi'), 'project-init', 'overwrite populated');

  ensureBusinessFile('brand/edit-init.md', 'prior content');
  expectBusinessDeny(
    runEdit('.spec/shared/business/brand/edit-init.md', 'prior', 'next'),
    'project-init',
    'Edit init'
  );

  removeBusinessPath('from-client/new-init.txt');
  expectBusinessDeny(
    runWrite('.spec/shared/business/from-client/new-init.txt', ''),
    'project-init',
    'from-client blank'
  );
});

test('AC4 project-init mkdir -p allows outside from-client, cp denies', () => {
  setPhase('local-business-website', 0, 'project-init');
  expect(getResolvedPhase(), 'resolved project-init').toBe('project-init');
  ensureBusinessFile('from-client/logo.png', 'fakepng-bytes');
  ensureBusinessDir('media/photos');

  expectAllow(runBash('mkdir -p .spec/shared/business/media/photos/newdir-init1'), 'mkdir init');
  expectBusinessDeny(
    runBash('cp .spec/shared/business/from-client/logo.png .spec/shared/business/media/photos/logo-init.png'),
    'project-init',
    'cp init'
  );
});

test('FIX1 AC7 truncate from-client denies in information-architecture via Bash entry', () => {
  setPhase('local-business-website', 2, 'information-architecture');
  expect(getResolvedPhase(), 'resolved information-architecture').toBe('information-architecture');
  ensureBusinessFile('from-client/truncate-original.txt', 'orig');
  expectBusinessDeny(
    runBash('truncate -s 0 .spec/shared/business/from-client/truncate-original.txt'),
    'information-architecture',
    'truncate later phase'
  );
});

afterAll(() => {
  resetWorkspaceCache();
  project.cleanup();
});
