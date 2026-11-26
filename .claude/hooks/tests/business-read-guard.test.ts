/**
 * Business Read Guard Tests (plan D10)
 *
 * Runs the real pretool-read.ts process against real hook state in a temp
 * project root. A live declared-output window opened from a handoff whose
 * work.items carry source_paths limits subagent business-folder Reads to
 * those paths.
 */
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, afterEach, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import type { ParsedHandoff } from '../types';

const project = createTempProjectRoot('business-read-guard-');
const tempRoot: string = project.root;

const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
const { buildDeclaredOutputAuthority, closeDeclaredOutputWindow, openDeclaredOutputWindow } = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

const DECLARED: string = '.spec/shared/business/brand/voice.md';
const DECLARED_SECOND: string = '.spec/shared/business/voc/research.md';
const UNDECLARED: string = '.spec/shared/business/facts/pricing.md';
const DECLARED_DEEP: string = '.spec/shared/business/locations/summit/info.md';
const UNDECLARED_SIBLING: string = '.spec/shared/business/locations/summit/geo-areas.md';
const SOURCE_HANDOFF: string = '/.spec/orchestrator/handoffs/write-batch-1.json';
const PLAIN_HANDOFF: string = '/.spec/orchestrator/handoffs/plain-skill.json';

for (const rel of [DECLARED, DECLARED_SECOND, UNDECLARED, DECLARED_DEEP, UNDECLARED_SIBLING]) {
  const abs: string = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, '# fixture\n', 'utf8');
}

function handoff(id: string, work: ParsedHandoff['work']): ParsedHandoff {
  return {
    id,
    skill: 'write-batch',
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/write-batch/' + id + '.md', deliverable_dir: '/.spec/website/deliverables/content/' },
    ...(work === undefined ? {} : { work })
  };
}

function openWindow(handoffPath: string, parsed: ParsedHandoff): void {
  openDeclaredOutputWindow(normalizeRepoRelative(handoffPath), buildDeclaredOutputAuthority(handoffPath, parsed));
}

function openSourceWindow(): void {
  openWindow(SOURCE_HANDOFF, handoff('write-batch-1', {
    items: [
      { source_paths: ['/' + DECLARED] },
      { source_paths: [path.join(tempRoot, DECLARED_SECOND)] },
      {}
    ]
  }));
}

function runRead(filePath: string, agentId: string | null | undefined) {
  return runCliHook(
    'pretool/pretool-read.ts',
    { tool_name: 'Read', tool_input: { file_path: filePath }, cwd: tempRoot, ...(agentId === undefined ? {} : { agent_id: agentId }) },
    { cwd: tempRoot, env: { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec') } }
  );
}

function expectAllowed(result: { exitCode: number | null; stderr: string }, label: string): void {
  expect(result.exitCode, label + ' stderr=' + result.stderr.slice(0, 400)).toBe(0);
}

afterEach(() => {
  closeDeclaredOutputWindow(normalizeRepoRelative(SOURCE_HANDOFF));
  closeDeclaredOutputWindow(normalizeRepoRelative(PLAIN_HANDOFF));
});

test('criterion 1: subagent Read of an undeclared business file is blocked', () => {
  openSourceWindow();
  for (const filePath of [UNDECLARED, '/' + UNDECLARED, path.join(tempRoot, UNDECLARED)]) {
    const result = runRead(filePath, 'agent-1');
    const combined: string = result.stdout + '\n' + result.stderr;
    expect(result.exitCode, filePath + ' exit').toBe(2);
    expect(combined, filePath + ' block code').toContain('[tamdoma][BLOCK][business-read-undeclared]');
    expect(combined, filePath + ' path').toContain(filePath);
  }
});

test('criterion 2: subagent Read of a listed source_paths file is allowed', () => {
  openSourceWindow();
  for (const filePath of [DECLARED, '/' + DECLARED, path.join(tempRoot, DECLARED), DECLARED_SECOND, path.join(tempRoot, DECLARED_SECOND)]) {
    expectAllowed(runRead(filePath, 'agent-1'), filePath);
  }
});

test('criterion 3: main-session Read of any business file is allowed', () => {
  openSourceWindow();
  expectAllowed(runRead(UNDECLARED, undefined), 'missing agent_id');
  expectAllowed(runRead(UNDECLARED, ''), 'empty agent_id');
  expectAllowed(runRead(UNDECLARED, null), 'null agent_id');
});

// specs-hold-no-copies criterion 3: a record file deep in the business tree
// (locations/summit/info.md) is admitted when source_paths declares it, and
// geo-areas.md — which never enters record_paths per D2 — stays blocked
// beside it.
test('criterion 5: a declared deep record is admitted and its geo-areas sibling stays blocked', () => {
  openWindow(SOURCE_HANDOFF, handoff('write-batch-1', {
    items: [
      { source_paths: ['/' + DECLARED, '/' + DECLARED_SECOND, '/' + DECLARED_DEEP] }
    ]
  }));
  expectAllowed(runRead(DECLARED_DEEP, 'agent-1'), 'deep record');
  expectAllowed(runRead(path.join(tempRoot, DECLARED_DEEP), 'agent-1'), 'deep record abs');
  const blocked = runRead(UNDECLARED_SIBLING, 'agent-1');
  expect(blocked.exitCode, 'geo-areas exit').toBe(2);
  expect(blocked.stdout + '\n' + blocked.stderr, 'geo-areas block code').toContain('[tamdoma][BLOCK][business-read-undeclared]');
});

test('criterion 4: subagent Read is allowed when no live window declares read_business_paths', () => {
  openWindow(PLAIN_HANDOFF, handoff('plain-skill', undefined));
  expectAllowed(runRead(UNDECLARED, 'agent-1'), 'window without work');
  closeDeclaredOutputWindow(normalizeRepoRelative(PLAIN_HANDOFF));
  openWindow(PLAIN_HANDOFF, handoff('plain-skill', { items: [{}] }));
  expectAllowed(runRead(UNDECLARED, 'agent-1'), 'work items without source_paths');
  closeDeclaredOutputWindow(normalizeRepoRelative(PLAIN_HANDOFF));
  expectAllowed(runRead(UNDECLARED, 'agent-1'), 'no window');
});

afterAll(() => {
  project.cleanup();
});
