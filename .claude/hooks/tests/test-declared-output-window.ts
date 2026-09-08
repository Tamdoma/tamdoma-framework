#!/usr/bin/env bun

import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import type { ChildProcess } from 'child_process';
import type { HandoffObject, InputManifest } from '../types/contracts';
import type { ParsedHandoff } from '../types';
import { setTestSpecRoot } from '../infrastructure/paths';
import { test, finish } from './harness/test-harness';
import { assert, assertDeepEqual, assertEqual } from './harness/asserts';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'declared-output-window-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const BACKUP_PATH = `${STATE_PATH}.bak`;
const TEMP_PATH = `${STATE_PATH}.tmp`;
const LOCK_PATH = `${STATE_PATH}.lock`;
const HANDOFF_PATH = '/.spec/orchestrator/handoffs/window.json';
const ADAPTER_HANDOFF_PATH = '/.spec/orchestrator/handoffs/adapter-window.json';
const ADAPTER_DELIVERABLE_PATH = '/.spec/testing/deliverables/test-audit-journey-strategy/adapter-window.md';
const ADAPTER_LOG_PATH = '/.spec/testing/logs/unregistered-skill/2026-07-16-adapter-window.md';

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
output-type: artifact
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
fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data'), { recursive: true });
fs.copyFileSync(
  path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
  path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json')
);
writeFile(
  path.join(TEMP_ROOT, '.spec', 'config.md'),
  fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template', 'config.md'), 'utf8')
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
  confirmIntentGate,
  issueIntentGate
} = require('../infrastructure/hook-state-gates') as typeof import('../infrastructure/hook-state-gates');
const {
  activeManifestEntries
} = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const {
  validateOrchestratorWork
} = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const {
  normalizeRepoRelative: normalizePath
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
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

function adapterHandoff(overrides: Partial<HandoffObject> = {}): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: 'adapter-window',
    mode: 'direct',
    skill: 'test-audit-journey-strategy',
    objective: 'Exercise the declared-output adapter boundary',
    inputs: { scope: 'fixture' },
    verified_inputs: [],
    outputs: {
      log_path: ADAPTER_LOG_PATH,
      deliverable_path: ADAPTER_DELIVERABLE_PATH
    },
    user_confirmation: { proceed: true },
    ...overrides
  };
}

function writeAdapterHandoff(
  value: HandoffObject = adapterHandoff(),
  handoffPath: string = ADAPTER_HANDOFF_PATH
): void {
  writeFile(path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')), `${JSON.stringify(value, null, 2)}\n`);
}

function authorizeAdapterDispatch(): void {
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'test-audit-journey-strategy', handoffId: 'adapter-window' },
    consumeLimit: 1
  });
  const confirmation = confirmIntentGate({ id: gate.id });
  assertEqual(confirmation.ok, true, 'adapter intent-gate confirmation');
}

function runPretool(toolName: 'Agent' | 'Agent', prompt: string): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-agent.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: toolName,
      tool_input: { prompt, subagent_type: 'general-purpose' }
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

function runWriteLane(toolName: 'Write' | 'Edit', filePath: string): ReturnType<typeof spawnSync> {
  const toolInput = toolName === 'Write'
    ? { file_path: filePath, content: '# Fixture\n' }
    : { file_path: filePath, old_string: 'before', new_string: 'after' };
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'index.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }),
    encoding: 'utf8',
    timeout: 10000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

function runPosttool(toolName: 'Agent' | 'Agent', toolOutput: string): ReturnType<typeof spawnSync> {
  const hookPath = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-agent.ts');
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

async function waitForPath(filePath: string): Promise<void> {
  const deadline = Date.now() + 5000;
  while (!fs.existsSync(filePath)) {
    if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${filePath}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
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

test('Lens durable review-state writes stay inside the client-review output window', () => {
  const fixture = JSON.parse(fs.readFileSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-lens-connector', 'fixtures', 'handoffs', 'client-review.json'),
    'utf8'
  )) as WindowHandoff;
  const built = buildDeclaredOutputAuthority(HANDOFF_PATH, fixture);
  const deliverableDir = normalizePath(String(fixture.inputs.deliverable_dir)).replace(/\/+$/, '');
  const durableWriteTargets = [
    `${deliverableDir}/_lens-review/session.json`,
    `${deliverableDir}/_lens-review/gallery-presentation.json`,
    `${deliverableDir}/_lens-review/round-001/publish.json`,
    `${deliverableDir}/_lens-review/review-link.latest.json`
  ];
  assert(
    durableWriteTargets.every((target) => built.directory_roots.some((root) => target.startsWith(`${root}/`))),
    `Expected every Lens durable write to be inside ${JSON.stringify(built.directory_roots)}`
  );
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

test('Agent and Agent PreToolUse open a window only after validated enforcement allows', () => {
  writeAdapterHandoff();
  for (const toolName of ['Agent', 'Agent'] as const) {
    clearStateArtifacts();
    authorizeAdapterDispatch();
    const result = runPretool(toolName, `Handoff ($ARGUMENTS): ${ADAPTER_HANDOFF_PATH}`);
    assertEqual(result.status, 0, `${toolName} validated dispatch status: ${result.stderr}`);
    assertEqual(
      readState().active_declared_output_windows?.[normalizePath(ADAPTER_HANDOFF_PATH)].handoff_path,
      ADAPTER_HANDOFF_PATH,
      `${toolName} opened window`
    );
  }
});

test('utility, no-handoff, blocked, malformed, and admission-persistence-failure dispatches open no window', () => {
  clearStateArtifacts();
  const utility = runPretool('Agent', 'Summarize the fixture without invoking a framework skill.');
  assertEqual(utility.status, 0, `utility dispatch status: ${utility.stderr}`);
  assertEqual(readState().active_declared_output_windows, undefined, 'utility window');

  clearStateArtifacts();
  const noHandoff = runPretool('Agent', 'Run test-audit-journey-strategy now.');
  assertEqual(noHandoff.status, 2, 'framework no-handoff dispatch status');
  assertEqual(readState().active_declared_output_windows, undefined, 'no-handoff window');

  clearStateArtifacts();
  writeAdapterHandoff(adapterHandoff({ user_confirmation: { proceed: false } }));
  const blocked = runPretool('Agent', `Handoff ($ARGUMENTS): ${ADAPTER_HANDOFF_PATH}`);
  assertEqual(blocked.status, 2, 'blocked dispatch status');
  assertEqual(readState().active_declared_output_windows, undefined, 'blocked window');

  clearStateArtifacts();
  writeFile(path.join(TEMP_ROOT, ADAPTER_HANDOFF_PATH.replace(/^\/+/, '')), '{');
  const malformed = runPretool('Agent', `Handoff ($ARGUMENTS): ${ADAPTER_HANDOFF_PATH}`);
  assertEqual(malformed.status, 2, 'malformed dispatch status');
  assertEqual(readState().active_declared_output_windows, undefined, 'malformed window');

  clearStateArtifacts();
  writeAdapterHandoff();
  authorizeAdapterDispatch();
  fs.mkdirSync(TEMP_PATH, { recursive: true });
  const persistenceFailure = runPretool('Agent', `Handoff ($ARGUMENTS): ${ADAPTER_HANDOFF_PATH}`);
  assertEqual(persistenceFailure.status, 2, 'persistence-failure dispatch status');
  assert(
    `${persistenceFailure.stdout || ''}${persistenceFailure.stderr || ''}`.includes('[enforcement-rule-error]'),
    `persistence-failure diagnostic: ${persistenceFailure.stdout || ''}${persistenceFailure.stderr || ''}`
  );
  assertEqual(readState().active_declared_output_windows, undefined, 'persistence-failure window');
  fs.rmSync(TEMP_PATH, { recursive: true, force: true });
});

test('real Write and Edit lanes allow declared files and non-canonical logs only in-window', () => {
  clearStateArtifacts();
  assertEqual(runWriteLane('Write', ADAPTER_DELIVERABLE_PATH).status, 2, 'no-window Write block');
  assertEqual(runWriteLane('Edit', ADAPTER_LOG_PATH).status, 2, 'no-window Edit block');

  writeAdapterHandoff();
  authorizeAdapterDispatch();
  const dispatch = runPretool('Agent', `Handoff ($ARGUMENTS): ${ADAPTER_HANDOFF_PATH}`);
  assertEqual(dispatch.status, 0, `Write-lane dispatch status: ${dispatch.stderr}`);
  assertEqual(runWriteLane('Write', ADAPTER_DELIVERABLE_PATH).status, 0, 'in-window Write allow');
  assertEqual(runWriteLane('Edit', ADAPTER_LOG_PATH).status, 0, 'in-window Edit allow');

  closeDeclaredOutputWindow(normalizePath(ADAPTER_HANDOFF_PATH));
  assertEqual(runWriteLane('Write', ADAPTER_DELIVERABLE_PATH).status, 2, 'post-close Write block');
  assertEqual(runWriteLane('Edit', ADAPTER_LOG_PATH).status, 2, 'post-close Edit block');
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
  assertEqual(blocked.message, '[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Agent tool path=/.spec/testing/deliverables/no-window.md type=artifact', 'baseline block message');
  assertEqual(validateOrchestratorWork('Write', {
    file_path: '/.spec/testing/logs/test-audit-journey-strategy/canonical.md'
  }).allowed, true, 'canonical log carve-out');
  assertEqual(validateOrchestratorWork('Write', {
    file_path: '/.spec/testing/logs/test-variant-run/canonical.md'
  }).allowed, true, 'artifact-typed canonical log carve-out');
  assertEqual(validateOrchestratorWork('Write', {
    file_path: ADAPTER_LOG_PATH
  }).allowed, false, 'non-canonical log baseline');
  openDeclaredOutputWindow('artifact-log-window', {
    handoff_path: HANDOFF_PATH,
    exact_paths: ['.spec/testing/logs/wrong-category/test-variant-run/window.md'],
    directory_roots: []
  });
  assertEqual(validateOrchestratorWork('Write', {
    file_path: '/.spec/testing/logs/wrong-category/test-variant-run/window.md'
  }).allowed, true, 'artifact-typed handoff outputs.log_path window');
  closeDeclaredOutputWindow('artifact-log-window');
  assertEqual(validateOrchestratorWork('Write', { file_path: '/.spec/testing/qa/no-window.md' }).allowed, false, 'QA baseline');
});

test('guard blocks immediately after an allowed window is closed', () => {
  clearStateArtifacts();
  const filePath = '/.spec/testing/deliverables/immediate-close.md';
  openDeclaredOutputWindow('immediate-close', {
    handoff_path: HANDOFF_PATH,
    exact_paths: [normalizePath(filePath)],
    directory_roots: []
  });
  assertEqual(validateOrchestratorWork('Write', { file_path: filePath }).allowed, true, 'pre-close allow');
  closeDeclaredOutputWindow('immediate-close');
  assertEqual(validateOrchestratorWork('Write', { file_path: filePath }).allowed, false, 'immediate post-close block');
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

test('legacy backup recovery keeps its fail-open empty-state posture when restoration cannot lock', () => {
  clearStateArtifacts();
  fs.writeFileSync(STATE_PATH, '{corrupt', 'utf8');
  fs.writeFileSync(BACKUP_PATH, JSON.stringify({ notices: { recovered: { last: 1, count: 1 } } }), 'utf8');
  fs.writeFileSync(LOCK_PATH, 'other-process', 'utf8');
  const state = readHookState(true);
  fs.rmSync(LOCK_PATH, { force: true });
  assertEqual(state.notices, undefined, 'failed legacy restoration returns empty state');
});

test('stale legacy writers cannot erase a strict open or resurrect a strict close', () => {
  clearStateArtifacts();
  const staleBeforeOpen = readHookState(true);
  openDeclaredOutputWindow('strict-open', authority('strict-open'));
  staleBeforeOpen.notices = { legacy: { last: 1, count: 1 } };
  writeHookState(staleBeforeOpen);
  assertEqual(
    readState().active_declared_output_windows?.['strict-open'].handoff_path,
    `${HANDOFF_PATH}.strict-open`,
    'strict open survives stale legacy write'
  );

  openDeclaredOutputWindow('strict-close', authority('strict-close'));
  const staleBeforeClose = readHookState(true);
  closeDeclaredOutputWindow('strict-close');
  staleBeforeClose.notices = { legacy: { last: 2, count: 2 } };
  writeHookState(staleBeforeClose);
  const state = readState();
  assertEqual(state.active_declared_output_windows?.['strict-close'], undefined, 'strict close survives stale legacy write');
  assertEqual(state.notices?.legacy.count, 2, 'legacy mutation persists');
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

await test('strict and stale legacy child processes contend without losing either mutation', async () => {
  clearStateArtifacts();
  const coreUrl = pathToFileURL(path.join(SOURCE_ROOT, '.claude', 'hooks', 'infrastructure', 'hook-state-core.ts')).href;
  const workerPath = path.join(TEMP_ROOT, 'mixed-state-worker.ts');
  const readyPath = path.join(TEMP_ROOT, 'legacy-ready');
  const lockHeldPath = path.join(TEMP_ROOT, 'strict-lock-held');
  const continuePath = path.join(TEMP_ROOT, 'legacy-continue');
  writeFile(workerPath, `
import * as fs from 'fs';
import { mutateHookStateStrict, readHookState, writeHookState } from ${JSON.stringify(coreUrl)};
const mode = process.argv[2];
const readyPath = ${JSON.stringify(readyPath)};
const lockHeldPath = ${JSON.stringify(lockHeldPath)};
const continuePath = ${JSON.stringify(continuePath)};
if (mode === 'legacy') {
  const state = readHookState(true);
  fs.writeFileSync(readyPath, 'ready');
  while (!fs.existsSync(continuePath)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
  state.notices = { legacy: { last: 1, count: 1 } };
  writeHookState(state);
} else {
  mutateHookStateStrict((state) => {
    fs.writeFileSync(lockHeldPath, 'held');
    const until = Date.now() + 250;
    while (Date.now() < until) {}
    state.active_declared_output_windows = {
      mixed: {
        handoff_path: 'mixed',
        exact_paths: ['mixed'],
        directory_roots: [],
        opened_at: 1,
        expires_at: 2
      }
    };
  });
}
`);
  const options = {
    cwd: TEMP_ROOT,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT },
    stdio: ['ignore', 'pipe', 'pipe'] as const
  };
  const legacy = spawn('bun', [workerPath, 'legacy'], options);
  await waitForPath(readyPath);
  const strict = spawn('bun', [workerPath, 'strict'], options);
  await waitForPath(lockHeldPath);
  fs.writeFileSync(continuePath, 'continue', 'utf8');
  await Promise.all([waitForChild(legacy), waitForChild(strict)]);
  const state = readState();
  assertEqual(state.active_declared_output_windows?.mixed.handoff_path, 'mixed', 'strict child mutation');
  assertEqual(state.notices?.legacy.count, 1, 'legacy child mutation');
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

test('Agent and Agent completion close success, failure, HALT, and empty-output windows', () => {
  const outputs = ['DONE', 'status: failed', 'HALT: MISSING_INPUT: [fixture]', ''];
  for (const toolName of ['Agent', 'Agent'] as const) {
    for (const toolOutput of outputs) {
      clearStateArtifacts();
      openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), authority(`${toolName}-${toolOutput || 'empty'}`));
      const result = runPosttool(toolName, toolOutput);
      assertEqual(result.status, 0, `${toolName} ${toolOutput || 'empty'} close status`);
      assertEqual(readState().active_declared_output_windows?.[normalizePath(HANDOFF_PATH)], undefined, `${toolName} ${toolOutput || 'empty'} closed`);
    }
  }
});

test('Agent async launch leaves the declared-output window open', () => {
  clearStateArtifacts();
  openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), authority('async-launch'));
  const hookPath = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-agent.ts');
  const result = spawnSync('bun', [hookPath], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Agent',
      tool_input: { prompt: `Handoff ($ARGUMENTS): ${HANDOFF_PATH}` },
      tool_response: { isAsync: true, status: 'async_launched', agentId: 'fixture' }
    }),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
  assertEqual(result.status, 0, 'async launch status');
  assertEqual(readState().active_declared_output_windows?.[normalizePath(HANDOFF_PATH)] !== undefined, true, 'async launch window kept');
});

clearStateArtifacts();
fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
finish();
