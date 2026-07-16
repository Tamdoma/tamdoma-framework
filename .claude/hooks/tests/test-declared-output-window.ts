#!/usr/bin/env bun

import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import type { ChildProcess } from 'child_process';
import type { HandoffObject, InputManifest } from '../types/contracts';
import type { ParsedHandoff } from '../types';
import { test, finish } from './harness/test-harness';
import { assert, assertDeepEqual, assertEqual } from './harness/asserts';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'declared-output-window-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const BACKUP_PATH = `${STATE_PATH}.bak`;
const TEMP_PATH = `${STATE_PATH}.tmp`;
const LOCK_PATH = `${STATE_PATH}.lock`;
const HANDOFF_PATH = '/.spec/orchestrator/handoffs/window.json';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', 'test-audit-journey-strategy', 'SKILL.md'),
  `---
name: test-audit-journey-strategy
output-type: log
inputs:
  required:
    - key: scope
      type: string
  optional:
    - key: run_path
      type: path
---
# Fixture
`
);
writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', 'test-variant-run', 'SKILL.md'),
  `---
name: test-variant-run
inputs:
  variants:
    - when:
        mode: blueprint
      required:
        - key: run_path
          type: path
---
# Fixture
`
);
writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', 'test-no-run', 'SKILL.md'),
  `---
name: test-no-run
inputs:
  required:
    - key: scope
      type: string
---
# Fixture
`
);
fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
fs.copyFileSync(
  path.join(SOURCE_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
  path.join(TEMP_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml')
);

const {
  invalidateCache,
  readHookState,
  writeHookState
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  DECLARED_OUTPUT_WINDOW_TTL_MS,
  closeDeclaredOutputWindow,
  matchDeclaredOutputWindow,
  openDeclaredOutputWindow,
  pruneExpiredDeclaredOutputWindows
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const {
  activeManifestEntries
} = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const {
  normalizePath,
  validateOrchestratorWork
} = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const {
  buildDeclaredOutputAuthority
} = require('../pretool/declared-output-window') as typeof import('../pretool/declared-output-window');

function clearStateArtifacts(): void {
  for (const filePath of [LOCK_PATH, TEMP_PATH, STATE_PATH, BACKUP_PATH]) {
    fs.rmSync(filePath, { recursive: true, force: true });
  }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  invalidateCache();
}

function readState(): import('../infrastructure/hook-state-core').HookStateData {
  invalidateCache();
  return readHookState(true);
}

function authority(label: string): {
  handoff_path: string;
  exact_paths: string[];
  directory_roots: string[];
} {
  return {
    handoff_path: `${HANDOFF_PATH}.${label}`,
    exact_paths: [`.spec/testing/deliverables/${label}.md`, `.spec/testing/logs/${label}.md`],
    directory_roots: [`.spec/testing/deliverables/${label}`]
  };
}

type WindowHandoff = ParsedHandoff & { verified_inputs?: string[] };

function handoff(overrides: Partial<WindowHandoff> = {}): WindowHandoff {
  return {
    skill: 'test-audit-journey-strategy',
    mode: 'direct',
    inputs: {
      scope: 'fixture',
      run_path: '/.spec/testing/deliverables/run/'
    },
    outputs: {
      log_path: '/.spec/testing/logs/test-audit-journey-strategy/window.md',
      deliverable_path: '/.spec/testing/deliverables/run/final.md'
    },
    verified_inputs: ['run_path'],
    ...overrides
  };
}

function runPosttool(toolName: 'Task' | 'Agent', toolOutput: string): ReturnType<typeof spawnSync> {
  const hookPath = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-task.ts');
  return spawnSync('bun', [hookPath], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      toolName,
      toolInput: { prompt: `Handoff ($ARGUMENTS): ${HANDOFF_PATH}` },
      toolOutput
    }),
    encoding: 'utf8',
    timeout: 10000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

function waitForChild(child: ChildProcess): Promise<void> {
  return new Promise((resolve, reject) => {
    let stderr = '';
    child.stderr?.on('data', (chunk: Buffer) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`child exited ${code}: ${stderr}`));
    });
  });
}

console.log('Declared Output Window Tests');
console.log('==================================================\n');

test('authority builder normalizes exact paths, directory roots, and qualified run root', () => {
  const built = buildDeclaredOutputAuthority(HANDOFF_PATH, handoff());
  assertDeepEqual(built.exact_paths, [
    '.spec/testing/logs/test-audit-journey-strategy/window.md',
    '.spec/testing/deliverables/run/final.md'
  ], 'exact authority');
  assertDeepEqual(built.directory_roots, ['.spec/testing/deliverables/run'], 'run-root authority');

  const directoryBuilt = buildDeclaredOutputAuthority(HANDOFF_PATH, handoff({
    outputs: {
      log_path: '/.spec/testing/logs/test-audit-journey-strategy/window.md',
      deliverable_dir: '/.spec/testing/deliverables/batch/'
    }
  }));
  assertDeepEqual(directoryBuilt.directory_roots, ['.spec/testing/deliverables/batch'], 'deliverable-dir authority');
});

test('run-root authority requires every qualifier', () => {
  const cases: Array<{ label: string; value: WindowHandoff }> = [
    { label: 'manifest undeclared', value: handoff({ skill: 'test-no-run' }) },
    { label: 'unverified', value: handoff({ verified_inputs: [] }) },
    { label: 'broader ancestor', value: handoff({ inputs: { scope: 'fixture', run_path: '/.spec/testing/deliverables/' } }) },
    { label: 'outside root', value: handoff({ outputs: { log_path: '/.spec/testing/logs/window.md', deliverable_path: '/.spec/testing/other/final.md' } }) },
    { label: 'non-run verified input', value: handoff({ verified_inputs: ['scope'] }) },
    { label: 'deliverable-dir handoff', value: handoff({ outputs: { log_path: '/.spec/testing/logs/window.md', deliverable_dir: '/.spec/testing/deliverables/batch/' } }) },
    { label: 'inactive variant', value: handoff({ skill: 'test-variant-run', mode: 'direct' }) }
  ];

  for (const fixture of cases) {
    const built = buildDeclaredOutputAuthority(HANDOFF_PATH, fixture.value);
    assert(!built.directory_roots.includes('.spec/testing/deliverables/run'), `${fixture.label} must not grant run root`);
  }

  const arbitraryInput = buildDeclaredOutputAuthority(HANDOFF_PATH, handoff({
    inputs: {
      scope: 'fixture',
      run_path: '/.spec/testing/deliverables/run/',
      arbitrary_path: '/.spec/testing/undeclared/'
    }
  }));
  assert(!arbitraryInput.directory_roots.includes('.spec/testing/undeclared'), 'arbitrary path-valued input must not grant authority');
});

test('active variant declarations are the only variant declarations with authority', () => {
  const manifest: InputManifest = {
    variants: [
      { when: { mode: 'blueprint' }, required: [{ key: 'run_path', type: 'path' }] },
      { when: { mode: 'direct' }, required: [{ key: 'other_path', type: 'path' }] }
    ]
  };
  const entries = activeManifestEntries(handoff() as unknown as HandoffObject, manifest);
  assertEqual(entries.some((entry) => entry.key === 'run_path'), false, 'inactive run_path declaration');
  assertEqual(entries.some((entry) => entry.key === 'other_path'), true, 'active variant declaration');
});

test('exact, recursive, run-root, normalization, and case matching stay path-scoped', () => {
  clearStateArtifacts();
  const built = buildDeclaredOutputAuthority(HANDOFF_PATH, handoff());
  openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), built);

  assertEqual(validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/run/final.md' }).allowed, true, 'exact deliverable');
  assertEqual(validateOrchestratorWork('Write', { file_path: '.spec\\testing\\deliverables\\run\\stage.json' }).allowed, true, 'Windows descendant');
  assertEqual(validateOrchestratorWork('Write', { file_path: path.join(TEMP_ROOT, '.spec', 'testing', 'deliverables', 'run', 'sibling.md') }).allowed, true, 'repo-absolute descendant');
  assertEqual(validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/run-ab/no.md' }).allowed, false, 'sibling prefix');
  assertEqual(validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/no.md' }).allowed, false, 'parent');
  openDeclaredOutputWindow('case', {
    handoff_path: HANDOFF_PATH,
    exact_paths: ['.spec/testing/deliverables/CaseExact.md'],
    directory_roots: []
  });
  assertEqual(validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/caseexact.md' }).allowed, false, 'case variant');
});

test('no-window block message and canonical-log carve-out are unchanged', () => {
  clearStateArtifacts();
  const blocked = validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/no-window.md' });
  assertEqual(blocked.message, '[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Task tool path=/.spec/testing/deliverables/no-window.md type=artifact', 'baseline block message');
  assertEqual(validateOrchestratorWork('Write', {
    file_path: '/.spec/testing/logs/test-audit-journey-strategy/canonical.md'
  }).allowed, true, 'canonical log carve-out');
  assertEqual(validateOrchestratorWork('Write', { file_path: '/.spec/testing/qa/no-window.md' }).allowed, false, 'QA baseline');
});

test('user-phase business denial and workspace browser-automation denial precede windows', () => {
  clearStateArtifacts();
  const { resetWorkspaceCache } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  try {
    writeFile(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), `---
mode: direct
workspace: website
---
`);
    writeFile(path.join(TEMP_ROOT, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'), `---
mode: blueprint
blueprint: local-business-website
current_phase_index: 0
phase: info-gathering
---
`);
    writeFile(path.join(TEMP_ROOT, '.claude', 'workspaces', 'website', 'manifest.yaml'), `name: website
scope: named
default_artifact_root: website/
default_planning_root: .spec/workspaces/website/
`);
    writeFile(path.join(TEMP_ROOT, '.claude', 'workspaces', 'website', 'blueprints', 'local-business-website.md'), `---
name: local-business-website
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: info-gathering
    skill: manual
    checkpoint: true
    actor: user
---
# Fixture
`);
    resetWorkspaceCache();
    openDeclaredOutputWindow('business', {
      handoff_path: HANDOFF_PATH,
      exact_paths: ['.spec/shared/business/business/info.md'],
      directory_roots: []
    });
    assertEqual(validateOrchestratorWork('Write', {
      file_path: '/.spec/shared/business/business/info.md'
    }).type, 'user-phase-write', 'business denial');
    assertEqual(validateOrchestratorWork('Write', {
      file_path: '/.spec/workspaces/website/browser-automation/run.json'
    }).allowed, false, 'browser-automation baseline');
  } finally {
    fs.rmSync(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), { force: true });
    fs.rmSync(path.join(TEMP_ROOT, '.spec', 'workspaces'), { recursive: true, force: true });
    resetWorkspaceCache();
    invalidateCache();
  }
});

test('Edit remains routed through the unchanged Write validation lane', () => {
  const source = fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'hooks', 'index.ts'), 'utf8');
  assert(source.includes("validateOrchestratorWork('Write', { file_path: filePath })"), 'Write/Edit guard coercion');
});

test('TTL is absolute, expiry prunes, and matching does not refresh it', () => {
  clearStateArtifacts();
  openDeclaredOutputWindow('ttl', authority('ttl'), 5000);
  const expiresAt = readState().active_declared_output_windows?.ttl.expires_at;
  assertEqual(expiresAt, 5000 + DECLARED_OUTPUT_WINDOW_TTL_MS, 'absolute expiry');
  assertEqual(matchDeclaredOutputWindow('.spec/testing/deliverables/ttl.md', 6000), true, 'pre-expiry match');
  assertEqual(readState().active_declared_output_windows?.ttl.expires_at, expiresAt, 'write match does not refresh expiry');
  assertEqual(matchDeclaredOutputWindow('.spec/testing/deliverables/ttl.md', expiresAt!), false, 'expired match');
  assertEqual(readState().active_declared_output_windows?.ttl, undefined, 'expired entry pruned');
});

test('stale prune observation cannot delete a re-dispatched live window', () => {
  clearStateArtifacts();
  openDeclaredOutputWindow('race', authority('old'), 0);
  const observedExpiry = DECLARED_OUTPUT_WINDOW_TTL_MS;
  openDeclaredOutputWindow('race', authority('fresh'), observedExpiry + 10);
  pruneExpiredDeclaredOutputWindows(['race'], observedExpiry);
  assertEqual(readState().active_declared_output_windows?.race.handoff_path, `${HANDOFF_PATH}.fresh`, 'fresh replacement survives stale prune');
});

test('same-key re-dispatch replaces only its own entry', () => {
  clearStateArtifacts();
  openDeclaredOutputWindow('a', authority('a'), 1);
  openDeclaredOutputWindow('b', authority('b'), 2);
  openDeclaredOutputWindow('a', authority('a-new'), 3);
  const windows = readState().active_declared_output_windows || {};
  assertDeepEqual(Object.keys(windows).sort(), ['a', 'b'], 'window keys');
  assertEqual(windows.a.handoff_path, `${HANDOFF_PATH}.a-new`, 'same key replaced');
  assertEqual(windows.b.handoff_path, `${HANDOFF_PATH}.b`, 'other key preserved');
});

test('strict open then close in one process does not self-deadlock', () => {
  clearStateArtifacts();
  const started = Date.now();
  openDeclaredOutputWindow('same-process', authority('same-process'));
  closeDeclaredOutputWindow('same-process');
  assert(Date.now() - started < 1000, 'open/close should not wait for lock timeout');
  assertEqual(readState().active_declared_output_windows, undefined, 'window closed');
});

test('strict corrupted-primary recovery honors backup without lock recursion or state wipe', () => {
  clearStateArtifacts();
  fs.writeFileSync(STATE_PATH, '{corrupt', 'utf8');
  fs.writeFileSync(BACKUP_PATH, JSON.stringify({ notices: { kept: { last: 1, count: 2 } } }), 'utf8');
  const started = Date.now();
  openDeclaredOutputWindow('recovery', authority('recovery'));
  const state = readState();
  assert(Date.now() - started < 1000, 'recovery should not wait for nested lock timeout');
  assertEqual(state.notices?.kept.count, 2, 'backup state preserved');
  assertEqual(state.active_declared_output_windows?.recovery.handoff_path, `${HANDOFF_PATH}.recovery`, 'window persisted');
});

test('deterministic stale-snapshot write loses an entry while strict mutations preserve both', () => {
  clearStateArtifacts();
  const first = readHookState(true);
  const second = readHookState(true);
  first.active_declared_output_windows = { first: { ...authority('first'), opened_at: 1, expires_at: 2 } };
  second.active_declared_output_windows = { second: { ...authority('second'), opened_at: 1, expires_at: 2 } };
  writeHookState(first);
  writeHookState(second);
  assertDeepEqual(Object.keys(readState().active_declared_output_windows || {}), ['second'], 'stale snapshot loss');

  clearStateArtifacts();
  openDeclaredOutputWindow('first', authority('first'));
  openDeclaredOutputWindow('second', authority('second'));
  assertDeepEqual(Object.keys(readState().active_declared_output_windows || {}).sort(), ['first', 'second'], 'strict preservation');
});

await test('two child processes contend on one state file and preserve both keys', async () => {
  clearStateArtifacts();
  const coreUrl = pathToFileURL(path.join(SOURCE_ROOT, '.claude', 'hooks', 'infrastructure', 'hook-state-core.ts')).href;
  const workerPath = path.join(TEMP_ROOT, 'strict-window-worker.ts');
  writeFile(workerPath, `
import { mutateHookStateStrict } from ${JSON.stringify(coreUrl)};
const key = process.argv[2];
mutateHookStateStrict((state) => {
  const until = Date.now() + 150;
  while (Date.now() < until) {}
  state.active_declared_output_windows = state.active_declared_output_windows || {};
  state.active_declared_output_windows[key] = {
    handoff_path: key,
    exact_paths: [key],
    directory_roots: [],
    opened_at: 1,
    expires_at: 2
  };
});
`);
  const options = {
    cwd: TEMP_ROOT,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT },
    stdio: ['ignore', 'pipe', 'pipe'] as const
  };
  const first = spawn('bun', [workerPath, 'child-a'], options);
  const second = spawn('bun', [workerPath, 'child-b'], options);
  await Promise.all([waitForChild(first), waitForChild(second)]);
  assertDeepEqual(Object.keys(readState().active_declared_output_windows || {}).sort(), ['child-a', 'child-b'], 'child-process keys');
});

test('strict persistence failure propagates and the dispatch boundary blocks with a specific diagnostic', () => {
  clearStateArtifacts();
  fs.mkdirSync(TEMP_PATH, { recursive: true });
  let directFailure: Error | null = null;
  try {
    openDeclaredOutputWindow('failure', authority('failure'));
  } catch (error) {
    directFailure = error as Error;
  }
  assert(directFailure !== null, 'strict persistence failure must propagate');

  fs.rmSync(TEMP_PATH, { recursive: true, force: true });
  fs.mkdirSync(TEMP_PATH, { recursive: true });
  const pretoolUrl = pathToFileURL(path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'declared-output-window.ts')).href;
  const workerPath = path.join(TEMP_ROOT, 'dispatch-failure-worker.ts');
  writeFile(workerPath, `
import { openDeclaredOutputAuthority } from ${JSON.stringify(pretoolUrl)};
try {
  openDeclaredOutputAuthority(${JSON.stringify(HANDOFF_PATH)}, ${JSON.stringify(handoff())});
} catch {
  process.exit(2);
}
`);
  const result = spawnSync('bun', [workerPath], {
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
  assertEqual(result.status, 2, 'dispatch failure exit');
  assert(`${result.stdout || ''}${result.stderr || ''}`.includes('[declared-output-window]'), 'specific dispatch diagnostic');
});

test('Task and Agent completion close success, failure, HALT, and empty-output windows', () => {
  const outputs = ['DONE', 'status: failed', 'HALT: MISSING_INPUT: [fixture]', ''];
  for (const toolName of ['Task', 'Agent'] as const) {
    for (const toolOutput of outputs) {
      clearStateArtifacts();
      openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), authority(`${toolName}-${toolOutput || 'empty'}`));
      const result = runPosttool(toolName, toolOutput);
      assertEqual(result.status, 0, `${toolName} ${toolOutput || 'empty'} close status`);
      assertEqual(readState().active_declared_output_windows?.[normalizePath(HANDOFF_PATH)], undefined, `${toolName} ${toolOutput || 'empty'} closed`);
    }
  }
});

clearStateArtifacts();
fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
finish();
