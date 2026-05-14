#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, SpawnSyncReturns } from 'child_process';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    resetRepo();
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

function assertContains(actual: string, expected: string, message: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`${message}: expected ${JSON.stringify(actual)} to include ${JSON.stringify(expected)}`);
  }
}

function assertFalse(actual: unknown, message: string): void {
  if (actual) {
    throw new Error(`${message}: expected falsy value`);
  }
}

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mode-drift-pretool-'));
const pretoolTaskPath = path.join(__dirname, '..', 'pretool', 'pretool-task.ts');

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function writeState(relativePath: string, frontmatter: string): void {
  writeFile(path.join(tempRoot, relativePath), `---\n${frontmatter}\n---\n\n# State\n`);
}

function writeConfig(mode: 'direct' | 'blueprint'): void {
  writeFile(path.join(tempRoot, '.spec', 'config.md'), `---\nmode: ${mode}\nstarted: null\n---\n\n# Config\n`);
}

function resetRepo(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
  fs.rmSync(path.join(tempRoot, '.claude'), { recursive: true, force: true });

  writeFile(path.join(tempRoot, '.claude', 'workflow', 'orchestrator.md'), '# Orchestrator\n');
  writeFile(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'config.md'), `---
mode: direct
started: null
---

# Config
`);
  writeFile(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator', 'state.md'), `---
last_updated: null
workspace:
---

# Root State
`);
  writeFile(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'learnings', 'corrections.md'), '# Corrections\n');
  writeFile(path.join(tempRoot, '.claude', 'workflow', 'templates', 'workspace-state-template.md'), `---
mode: direct
workspace: null
phase: null
active_agent: null
blocked: false
last_updated: null
---

# Workspace State
`);
  writeFile(path.join(tempRoot, '.claude', 'workspaces', 'website', 'manifest.yaml'), `name: website
scope: named
default_artifact_root: website/
default_planning_root: .spec/workspaces/website/
`);
  fs.mkdirSync(path.join(tempRoot, '.claude', 'skills'), { recursive: true });
}

function runPretool(extraEnv: Record<string, string> = {}): SpawnSyncReturns<string> {
  return spawnSync('bun', [pretoolTaskPath], {
    cwd: tempRoot,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: tempRoot,
      ...extraEnv
    },
    input: JSON.stringify({
      tool_name: 'Task',
      tool_input: {
        description: 'utility task',
        prompt: 'Do a utility task'
      }
    }),
    encoding: 'utf8'
  });
}

console.log('\nMode Drift PreTool Tests');
console.log('='.repeat(50));

try {
  test('Task prehook migrates legacy root mode before drift enforcement', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: null
active_agent: null
blocked: false
last_updated: null`);

    const result = runPretool();
    const rootState = fs.readFileSync(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), 'utf8');

    assertEqual(result.status, 0, result.stderr || result.stdout);
    assertFalse(rootState.includes('mode:'), 'migration should remove root mode before enforcement');
    assertContains(fs.readFileSync(path.join(tempRoot, '.spec', 'learnings', 'corrections.md'), 'utf8'), 'MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD |', 'migration should log correction');
  });

  test('Task prehook blocks reintroduced root mode after first migration', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: null
active_agent: null
blocked: false
last_updated: null`);

    const firstResult = runPretool();
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: website`);

    const secondResult = runPretool();
    const rootState = fs.readFileSync(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), 'utf8');

    assertEqual(firstResult.status, 0, firstResult.stderr || firstResult.stdout);
    assertEqual(secondResult.status, 1, 'reintroduced root mode should block on default Task path');
    assertContains(secondResult.stderr, 'MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD', 'stderr should include stable legacy code');
    assertContains(rootState, 'mode: direct', 'reintroduced root mode should not be auto-healed');
  });

  test('Task prehook blocks legacy root mode when migration is test-disabled', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: null
active_agent: null
blocked: false
last_updated: null`);

    const result = runPretool({ TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION: '1' });

    assertEqual(result.status, 1, 'legacy root mode should block when migration is disabled');
    assertContains(result.stderr, 'MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD', 'stderr should include stable legacy code');
  });

  test('Task prehook blocks workspace/config mode drift through loaded enforcement rule', () => {
    writeConfig('blueprint');
    writeState('.spec/orchestrator/state.md', `last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: null
active_agent: null
blocked: false
last_updated: null`);

    const result = runPretool();

    assertEqual(result.status, 1, 'workspace/config drift should block');
    assertContains(result.stderr, 'MODE_DRIFT_WORKSPACE_VS_CONFIG', 'stderr should include stable mismatch code');
  });
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}

console.log('\n' + '='.repeat(50));
console.log(`Mode Drift PreTool Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
