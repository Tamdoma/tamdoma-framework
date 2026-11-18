
import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import type { ChildProcess } from 'child_process';
import type { HandoffObject, InputManifest } from '../types/contracts';
import type { ParsedHandoff } from '../types';
import { setTestSpecRoot } from '../infrastructure/paths';
import { afterAll, expect, test } from 'bun:test';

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
context: fork
argument-kind: handoff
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
context: fork
argument-kind: handoff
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
context: fork
argument-kind: handoff
inputs:
  required:
    - key: scope
      type: string
---
# Fixture
`
);
writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', 'test-inline-writer', 'SKILL.md'),
  `---
name: test-inline-writer
argument-kind: handoff
---
# Fixture
`
);
writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', 'test-business-research', 'SKILL.md'),
  `---
name: test-business-research
context: fork
argument-kind: handoff
output-type: log
produces:
  - key: voc_research
    output_path_pattern: "/.spec/shared/business/voc/research.md"
    format: markdown
  - key: local_facts
    output_path_pattern: "/.spec/shared/business/facts/local.md"
    format: markdown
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
  matchDeclaredBusinessOutput,
  matchDeclaredOutputWindow,
  openDeclaredOutputWindow,
  pruneExpiredDeclaredOutputWindows
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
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
    exact_paths: [`.spec/testing/deliverables/${label}.md`, `.spec/testing/logs/test-window-authority/2026-11-12-${label}.md`],
    directory_roots: [`.spec/testing/deliverables/${label}`]
  };
}

type WindowHandoff = ParsedHandoff & { verified_inputs?: string[] };

function handoff(overrides: Partial<WindowHandoff> = {}): WindowHandoff {
  return {
    id: 'window-test',
    skill: 'test-audit-journey-strategy',
    mode: 'direct',
    inputs: {
      scope: 'fixture',
      run_path: '/.spec/testing/deliverables/run/'
    },
    outputs: {
      log_path: '/.spec/testing/logs/test-audit-journey-strategy/2026-11-12-window.md',
      deliverable_dir: '/.spec/testing/deliverables/run/'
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
      deliverable_dir: '/.spec/testing/deliverables/test-audit-journey-strategy/'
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

function runPretool(skillName: string, args?: string): ReturnType<typeof spawnSync> {
  const toolInput: Record<string, unknown> = { skill: skillName };
  if (args !== undefined) toolInput.args = args;
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: toolInput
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

function runWriteLane(toolName: 'Write' | 'Edit', filePath: string, agentId?: string): ReturnType<typeof spawnSync> {
  const toolInput = toolName === 'Write'
    ? { file_path: filePath, content: '# Fixture\n' }
    : { file_path: filePath, old_string: 'before', new_string: 'after' };
  const stdinPayload: Record<string, unknown> = { tool_name: toolName, tool_input: toolInput };
  if (agentId !== undefined) stdinPayload.agent_id = agentId;
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'index.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify(stdinPayload),
    encoding: 'utf8',
    timeout: 10000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

function runPosttool(toolOutput: string): ReturnType<typeof spawnSync> {
  const hookPath = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts');
  return spawnSync('bun', [hookPath], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: 'test-audit-journey-strategy', args: HANDOFF_PATH },
      tool_output: toolOutput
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

test('authority builder normalizes exact paths and directory roots', () => {
  const built = buildDeclaredOutputAuthority(HANDOFF_PATH, handoff());
  expect(built.exact_paths, 'exact authority').toEqual([
    '.spec/testing/logs/test-audit-journey-strategy/2026-11-12-window.md'
  ]);
  expect(built.directory_roots, 'deliverable-dir authority').toEqual(['.spec/testing/deliverables/run']);

  const directoryBuilt = buildDeclaredOutputAuthority(HANDOFF_PATH, handoff({
    outputs: {
      log_path: '/.spec/testing/logs/test-audit-journey-strategy/2026-11-12-window.md',
      deliverable_dir: '/.spec/testing/deliverables/batch/'
    }
  }));
  expect(directoryBuilt.directory_roots, 'deliverable-dir authority').toEqual(['.spec/testing/deliverables/batch']);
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
  expect(durableWriteTargets.every((target) => built.directory_roots.some((root) => target.startsWith(`${root}/`))), `Expected every Lens durable write to be inside ${JSON.stringify(built.directory_roots)}`).toBe(true);
});

test('directory authority comes only from outputs.deliverable_dir', () => {
  const cases: Array<{ label: string; value: WindowHandoff }> = [
    { label: 'path-valued input', value: handoff({ inputs: { scope: 'fixture', run_path: '/.spec/testing/deliverables/other/' }, outputs: { log_path: '/.spec/testing/logs/test-window-authority/2026-11-12-window.md' } }) },
    { label: 'deliverable-dir handoff', value: handoff({ outputs: { log_path: '/.spec/testing/logs/test-window-authority/2026-11-12-window.md', deliverable_dir: '/.spec/testing/deliverables/batch/' } }) }
  ];

  for (const fixture of cases) {
    const built = buildDeclaredOutputAuthority(HANDOFF_PATH, fixture.value);
    expect(!built.directory_roots.includes('.spec/testing/deliverables/run'), `${fixture.label} must not grant run root`).toBe(true);
  }

  const arbitraryInput = buildDeclaredOutputAuthority(HANDOFF_PATH, handoff({
    inputs: {
      scope: 'fixture',
      run_path: '/.spec/testing/deliverables/run/',
      arbitrary_path: '/.spec/testing/undeclared/'
    }
  }));
  expect(!arbitraryInput.directory_roots.includes('.spec/testing/undeclared'), 'arbitrary path-valued input must not grant authority').toBe(true);
});

test('active variant declarations are the only variant declarations with authority', () => {
  const manifest: InputManifest = {
    variants: [
      { when: { mode: 'blueprint' }, required: [{ key: 'run_path', type: 'path' }] },
      { when: { mode: 'direct' }, required: [{ key: 'other_path', type: 'path' }] }
    ]
  };
  const entries = activeManifestEntries(handoff() as unknown as HandoffObject, manifest);
  expect(entries.some((entry) => entry.key === 'run_path'), 'inactive run_path declaration').toBe(false);
  expect(entries.some((entry) => entry.key === 'other_path'), 'active variant declaration').toBe(true);
});

test('Skill PreToolUse opens a window only after validated enforcement allows', () => {
  writeAdapterHandoff();
  clearStateArtifacts();
  const result = runPretool('test-audit-journey-strategy', ADAPTER_HANDOFF_PATH);
  expect(result.status, `Skill validated dispatch status: ${result.stderr}`).toBe(0);
  expect(readState().active_declared_output_windows?.[normalizePath(ADAPTER_HANDOFF_PATH)].handoff_path, 'Skill opened window').toBe(ADAPTER_HANDOFF_PATH);
}, { timeout: 120000 });

test('non-framework, no-handoff, schema-blocked, malformed, and persistence-failure dispatches open no window', () => {
  clearStateArtifacts();
  const nonFramework = runPretool('some-other-skill');
  expect(nonFramework.status, `non-framework dispatch status: ${nonFramework.stderr}`).toBe(0);
  expect(readState().active_declared_output_windows, 'non-framework window').toBe(undefined);

  clearStateArtifacts();
  const noHandoff = runPretool('test-audit-journey-strategy');
  expect(noHandoff.status, 'framework no-handoff dispatch status').toBe(2);
  expect(readState().active_declared_output_windows, 'no-handoff window').toBe(undefined);

  clearStateArtifacts();
  writeAdapterHandoff(adapterHandoff({ inputs: {} }));
  const blocked = runPretool('test-audit-journey-strategy', ADAPTER_HANDOFF_PATH);
  expect(blocked.status, 'schema-blocked dispatch status').toBe(2);
  expect(readState().active_declared_output_windows, 'blocked window').toBe(undefined);

  clearStateArtifacts();
  writeFile(path.join(TEMP_ROOT, ADAPTER_HANDOFF_PATH.replace(/^\/+/, '')), '{');
  const malformed = runPretool('test-audit-journey-strategy', ADAPTER_HANDOFF_PATH);
  expect(malformed.status, 'malformed dispatch status').toBe(2);
  expect(readState().active_declared_output_windows, 'malformed window').toBe(undefined);

  clearStateArtifacts();
  writeAdapterHandoff();
  fs.mkdirSync(TEMP_PATH, { recursive: true });
  const persistenceFailure = runPretool('test-audit-journey-strategy', ADAPTER_HANDOFF_PATH);
  expect(persistenceFailure.status, 'persistence-failure dispatch status').toBe(2);
  expect(`${persistenceFailure.stdout || ''}${persistenceFailure.stderr || ''}`.includes('[pretool-skill]'), `persistence-failure diagnostic: ${persistenceFailure.stdout || ''}${persistenceFailure.stderr || ''}`).toBe(true);
  expect(readState().active_declared_output_windows, 'persistence-failure window').toBe(undefined);
  fs.rmSync(TEMP_PATH, { recursive: true, force: true });
}, { timeout: 120000 });

test('real Write and Edit lanes allow declared files and non-canonical logs only in-window', () => {
  clearStateArtifacts();
  expect(runWriteLane('Write', ADAPTER_DELIVERABLE_PATH).status, 'no-window Write block').toBe(2);
  expect(runWriteLane('Edit', ADAPTER_LOG_PATH).status, 'no-window Edit block').toBe(2);

  writeAdapterHandoff();
  const dispatch = runPretool('test-audit-journey-strategy', ADAPTER_HANDOFF_PATH);
  expect(dispatch.status, `Write-lane dispatch status: ${dispatch.stderr}`).toBe(0);
  expect(runWriteLane('Write', ADAPTER_DELIVERABLE_PATH, 'test-agent-1').status, 'in-window Write allow').toBe(0);
  expect(runWriteLane('Edit', ADAPTER_LOG_PATH, 'test-agent-1').status, 'in-window Edit allow').toBe(0);

  closeDeclaredOutputWindow(normalizePath(ADAPTER_HANDOFF_PATH));
  expect(runWriteLane('Write', ADAPTER_DELIVERABLE_PATH).status, 'post-close Write block').toBe(2);
  expect(runWriteLane('Edit', ADAPTER_LOG_PATH).status, 'post-close Edit block').toBe(2);
}, { timeout: 120000 });

test('exact, recursive, run-root, normalization, and case matching stay path-scoped', () => {
  clearStateArtifacts();
  const built = buildDeclaredOutputAuthority(HANDOFF_PATH, handoff());
  openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), built);

  expect(validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/run/final.md' }, { agentId: 'test-agent-1' }).allowed, 'exact deliverable').toBe(true);
  expect(validateOrchestratorWork('Write', { file_path: '.spec\\testing\\deliverables\\run\\stage.json' }, { agentId: 'test-agent-1' }).allowed, 'Windows descendant').toBe(true);
  expect(validateOrchestratorWork('Write', { file_path: path.join(TEMP_ROOT, '.spec', 'testing', 'deliverables', 'run', 'sibling.md') }, { agentId: 'test-agent-1' }).allowed, 'repo-absolute descendant').toBe(true);
  expect(validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/run-ab/no.md' }).allowed, 'sibling prefix').toBe(false);
  expect(validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/no.md' }).allowed, 'parent').toBe(false);
  openDeclaredOutputWindow('case', {
    handoff_path: HANDOFF_PATH,
    exact_paths: ['.spec/testing/deliverables/CaseExact.md'],
    directory_roots: []
  });
  expect(validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/caseexact.md' }).allowed, 'case variant').toBe(false);
});

test('no-window block message and canonical-log carve-out are unchanged', () => {
  clearStateArtifacts();
  const blocked = validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/no-window.md' });
  for (const token of ['[orchestrator-write]', 'path=/.spec/testing/deliverables/no-window.md', 'type=artifact', 'windows=none', 'caller=main', 'owning_route=none']) {
    expect(blocked.message?.includes(token), `baseline block message carries ${token}`).toBe(true);
  }
  expect(validateOrchestratorWork('Write', {
    file_path: '/.spec/testing/logs/test-audit-journey-strategy/2026-11-12-canonical.md'
  }).allowed, 'canonical log carve-out').toBe(true);
  expect(validateOrchestratorWork('Write', {
    file_path: '/.spec/testing/logs/test-variant-run/2026-11-12-canonical.md'
  }).allowed, 'artifact-typed canonical log carve-out').toBe(true);
  expect(validateOrchestratorWork('Write', {
    file_path: ADAPTER_LOG_PATH
  }).allowed, 'non-canonical log baseline').toBe(false);
  openDeclaredOutputWindow('artifact-log-window', {
    handoff_path: HANDOFF_PATH,
    exact_paths: ['.spec/testing/logs/wrong-category/test-variant-run/window.md'],
    directory_roots: []
  });
  expect(validateOrchestratorWork('Write', {
    file_path: '/.spec/testing/logs/wrong-category/test-variant-run/window.md'
  }, { agentId: 'test-agent-1' }).allowed, 'artifact-typed handoff outputs.log_path window').toBe(true);
  closeDeclaredOutputWindow('artifact-log-window');
  expect(validateOrchestratorWork('Write', { file_path: '/.spec/testing/qa/no-window.md' }).allowed, 'QA baseline').toBe(false);
});

test('block message lists active windows with owning_route=none', () => {
  clearStateArtifacts();
  openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), authority('listed'));
  const blocked = validateOrchestratorWork('Write', { file_path: '/.spec/testing/deliverables/other.md' });
  expect(blocked.allowed, 'off-window path still blocked').toBe(false);
  expect(blocked.message?.includes(`${HANDOFF_PATH}.listed`), 'message lists open handoff path').toBe(true);
  expect(blocked.message?.includes('owning_route=none'), 'message asserts no owning route').toBe(true);
});

test('caller identity gates window admission with caller= in the block message', () => {
  clearStateArtifacts();
  const inside = '/.spec/testing/deliverables/caller-matrix.md';
  const outside = '/.spec/testing/deliverables/caller-matrix-other.md';
  const mainNoWindow = validateOrchestratorWork('Write', { file_path: outside });
  expect(mainNoWindow.allowed, 'main no-window blocked').toBe(false);
  expect(mainNoWindow.message?.includes('caller=main'), 'main no-window caller').toBe(true);
  openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), authority('caller-matrix'));
  expect(validateOrchestratorWork('Write', { file_path: inside }, { agentId: 'worker-1' }).allowed, 'worker inside admitted').toBe(true);
  const mainInside = validateOrchestratorWork('Write', { file_path: inside });
  expect(mainInside.allowed, 'main inside blocked').toBe(false);
  expect(mainInside.message?.includes('caller=main'), 'main inside caller').toBe(true);
  const workerOutside = validateOrchestratorWork('Write', { file_path: outside }, { agentId: 'worker-1' });
  expect(workerOutside.allowed, 'worker outside blocked').toBe(false);
  expect(workerOutside.message?.includes('caller=worker-1'), 'worker outside caller').toBe(true);
  expect(validateOrchestratorWork('Write', { file_path: '.spec/orchestrator/state.md' }).allowed, 'orchestrator-owned allowed').toBe(true);
});

test('main caller is admitted only inside a live window whose dispatch skill is inline', () => {
  clearStateArtifacts();
  const inside = '/.spec/testing/deliverables/inline-window.md';
  const forked = '/.spec/testing/deliverables/forked-window.md';
  const unrecorded = '/.spec/testing/deliverables/unrecorded-window.md';
  const authorityFor = (label: string): { handoff_path: string; exact_paths: string[]; directory_roots: string[] } => ({
    handoff_path: `${HANDOFF_PATH}.${label}`,
    exact_paths: [`.spec/testing/deliverables/${label}-window.md`],
    directory_roots: []
  });
  const dispatchFor = (skill: string): { session_id: string; skill: string; log_path: string } => ({
    session_id: 'session-main-window',
    skill,
    log_path: `/.spec/testing/logs/${skill}/run.md`
  });
  openDeclaredOutputWindow(normalizePath(`${HANDOFF_PATH}.inline`), authorityFor('inline'), Date.now(), dispatchFor('test-inline-writer'));
  openDeclaredOutputWindow(normalizePath(`${HANDOFF_PATH}.forked`), authorityFor('forked'), Date.now(), dispatchFor('test-audit-journey-strategy'));
  openDeclaredOutputWindow(normalizePath(`${HANDOFF_PATH}.unrecorded`), authorityFor('unrecorded'));
  expect(validateOrchestratorWork('Write', { file_path: inside }).allowed, 'main inside inline-skill window admitted').toBe(true);
  expect(validateOrchestratorWork('Write', { file_path: inside }, { agentId: 'worker-1' }).allowed, 'worker inside inline-skill window admitted').toBe(true);
  for (const [label, filePath] of [['forked', forked], ['unrecorded', unrecorded]] as const) {
    const denied = validateOrchestratorWork('Write', { file_path: filePath });
    expect(denied.allowed, `main inside ${label} window refused`).toBe(false);
    expect(denied.message?.includes('caller=main'), `${label} window names main caller`).toBe(true);
    expect(validateOrchestratorWork('Write', { file_path: filePath }, { agentId: 'worker-1' }).allowed, `worker inside ${label} window still admitted`).toBe(true);
  }
  openDeclaredOutputWindow(normalizePath(`${HANDOFF_PATH}.covering`), {
    handoff_path: `${HANDOFF_PATH}.covering`,
    exact_paths: ['.spec/testing/deliverables/inline-window.md'],
    directory_roots: []
  }, Date.now(), dispatchFor('test-audit-journey-strategy'));
  expect(validateOrchestratorWork('Write', { file_path: inside }).allowed, 'main refused when a covering window is forked').toBe(false);
});

test('hook stdin parses agent_id and agent_type with main degrading to null', () => {
  const loggerUrl = pathToFileURL(path.join(SOURCE_ROOT, '.claude', 'hooks', 'infrastructure', 'hook-logger.ts')).href;
  const script = `import { readHookStdinJson } from ${JSON.stringify(loggerUrl)}; readHookStdinJson().then((data) => { console.log(JSON.stringify({ agentId: data?.agentId ?? null, agentType: data?.agentType ?? null, sessionId: data?.sessionId ?? null })); });`;
  const workerInput = fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'window-caller-identity', 'worker-print.json'), 'utf8');
  const workerResult = spawnSync('bun', ['-e', script], { input: workerInput, encoding: 'utf8', timeout: 10000 });
  expect(workerResult.status, `worker fixture status: ${workerResult.stderr}`).toBe(0);
  const workerParsed = JSON.parse((workerResult.stdout || '').trim().split('\n').pop() || '{}');
  expect(workerParsed.agentId, 'worker agentId').toBe('aca62a587d02e3675');
  expect(workerParsed.agentType, 'worker agentType').toBe('general-purpose');
  expect(workerParsed.sessionId, 'worker sessionId').toBe('1995ead5-0dec-4c67-9356-316e676e035a');
  const mainInput = fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'window-caller-identity', 'main-print.json'), 'utf8');
  const mainResult = spawnSync('bun', ['-e', script], { input: mainInput, encoding: 'utf8', timeout: 10000 });
  expect(mainResult.status, `main fixture status: ${mainResult.stderr}`).toBe(0);
  const mainParsed = JSON.parse((mainResult.stdout || '').trim().split('\n').pop() || '{}');
  expect(mainParsed.agentId, 'main agentId').toBe(null);
});

test('guard blocks immediately after an allowed window is closed', () => {
  clearStateArtifacts();
  const filePath = '/.spec/testing/deliverables/immediate-close.md';
  openDeclaredOutputWindow('immediate-close', {
    handoff_path: HANDOFF_PATH,
    exact_paths: [normalizePath(filePath)],
    directory_roots: []
  });
  expect(validateOrchestratorWork('Write', { file_path: filePath }, { agentId: 'test-agent-1' }).allowed, 'pre-close allow').toBe(true);
  closeDeclaredOutputWindow('immediate-close');
  expect(validateOrchestratorWork('Write', { file_path: filePath }).allowed, 'immediate post-close block').toBe(false);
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
phase: deployment-intake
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
  - name: deployment-intake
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
    expect(validateOrchestratorWork('Write', {
      file_path: '/.spec/shared/business/business/info.md'
    }).type, 'business denial').toBe('user-phase-write');
    expect(validateOrchestratorWork('Write', {
      file_path: '/.spec/workspaces/website/browser-automation/run.json'
    }).allowed, 'browser-automation baseline').toBe(false);
  } finally {
    fs.rmSync(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), { force: true });
    fs.rmSync(path.join(TEMP_ROOT, '.spec', 'workspaces'), { recursive: true, force: true });
    resetWorkspaceCache();
    invalidateCache();
  }
});

test('TTL is absolute, expiry prunes, and matching does not refresh it', () => {
  clearStateArtifacts();
  openDeclaredOutputWindow('ttl', authority('ttl'), 5000);
  const expiresAt = readState().active_declared_output_windows?.ttl.expires_at;
  expect(expiresAt, 'absolute expiry').toBe(5000 + DECLARED_OUTPUT_WINDOW_TTL_MS);
  expect(matchDeclaredOutputWindow('.spec/testing/deliverables/ttl.md', 6000), 'pre-expiry match').toBe(true);
  expect(readState().active_declared_output_windows?.ttl.expires_at, 'write match does not refresh expiry').toBe(expiresAt);
  expect(matchDeclaredOutputWindow('.spec/testing/deliverables/ttl.md', expiresAt!), 'expired match').toBe(false);
  expect(readState().active_declared_output_windows?.ttl, 'expired entry pruned').toBe(undefined);
});

test('stale prune observation cannot delete a re-dispatched live window', () => {
  clearStateArtifacts();
  openDeclaredOutputWindow('race', authority('old'), 0);
  const observedExpiry = DECLARED_OUTPUT_WINDOW_TTL_MS;
  openDeclaredOutputWindow('race', authority('fresh'), observedExpiry + 10);
  pruneExpiredDeclaredOutputWindows(['race'], observedExpiry);
  expect(readState().active_declared_output_windows?.race.handoff_path, 'fresh replacement survives stale prune').toBe(`${HANDOFF_PATH}.fresh`);
});

test('same-key re-dispatch replaces only its own entry', () => {
  clearStateArtifacts();
  openDeclaredOutputWindow('a', authority('a'), 1);
  openDeclaredOutputWindow('b', authority('b'), 2);
  openDeclaredOutputWindow('a', authority('a-new'), 3);
  const windows = readState().active_declared_output_windows || {};
  expect(Object.keys(windows).sort(), 'window keys').toEqual(['a', 'b']);
  expect(windows.a.handoff_path, 'same key replaced').toBe(`${HANDOFF_PATH}.a-new`);
  expect(windows.b.handoff_path, 'other key preserved').toBe(`${HANDOFF_PATH}.b`);
});

test('strict open then close in one process does not self-deadlock', () => {
  clearStateArtifacts();
  const started = Date.now();
  openDeclaredOutputWindow('same-process', authority('same-process'));
  closeDeclaredOutputWindow('same-process');
  expect(Date.now() - started < 1000, 'open/close should not wait for lock timeout').toBe(true);
  expect(readState().active_declared_output_windows, 'window closed').toBe(undefined);
});

test('strict corrupted-primary recovery honors backup without lock recursion or state wipe', () => {
  clearStateArtifacts();
  fs.writeFileSync(STATE_PATH, '{corrupt', 'utf8');
  fs.writeFileSync(BACKUP_PATH, JSON.stringify({ notices: { kept: { last: 1, count: 2 } } }), 'utf8');
  const started = Date.now();
  openDeclaredOutputWindow('recovery', authority('recovery'));
  const state = readState();
  expect(Date.now() - started < 1000, 'recovery should not wait for nested lock timeout').toBe(true);
  expect(state.notices?.kept.count, 'backup state preserved').toBe(2);
  expect(state.active_declared_output_windows?.recovery.handoff_path, 'window persisted').toBe(`${HANDOFF_PATH}.recovery`);
});

test('legacy backup recovery keeps its fail-open empty-state posture when restoration cannot lock', () => {
  clearStateArtifacts();
  fs.writeFileSync(STATE_PATH, '{corrupt', 'utf8');
  fs.writeFileSync(BACKUP_PATH, JSON.stringify({ notices: { recovered: { last: 1, count: 1 } } }), 'utf8');
  fs.writeFileSync(LOCK_PATH, 'other-process', 'utf8');
  const state = readHookState(true);
  fs.rmSync(LOCK_PATH, { force: true });
  expect(state.notices, 'failed legacy restoration returns empty state').toBe(undefined);
}, { timeout: 30000 });

test('stale legacy writers cannot erase a strict open or resurrect a strict close', () => {
  clearStateArtifacts();
  const staleBeforeOpen = readHookState(true);
  openDeclaredOutputWindow('strict-open', authority('strict-open'));
  staleBeforeOpen.notices = { legacy: { last: 1, count: 1 } };
  writeHookState(staleBeforeOpen);
  expect(readState().active_declared_output_windows?.['strict-open'].handoff_path, 'strict open survives stale legacy write').toBe(`${HANDOFF_PATH}.strict-open`);

  openDeclaredOutputWindow('strict-close', authority('strict-close'));
  const staleBeforeClose = readHookState(true);
  closeDeclaredOutputWindow('strict-close');
  staleBeforeClose.notices = { legacy: { last: 2, count: 2 } };
  writeHookState(staleBeforeClose);
  const state = readState();
  expect(state.active_declared_output_windows?.['strict-close'], 'strict close survives stale legacy write').toBe(undefined);
  expect(state.notices?.legacy.count, 'legacy mutation persists').toBe(2);
});

test('two child processes contend on one state file and preserve both keys', async () => {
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
  const first = spawn('bun', [workerPath, 'child-a'], { ...options, stdio: [...options.stdio] });
  const second = spawn('bun', [workerPath, 'child-b'], { ...options, stdio: [...options.stdio] });
  await Promise.all([waitForChild(first), waitForChild(second)]);
  expect(Object.keys(readState().active_declared_output_windows || {}).sort(), 'child-process keys').toEqual(['child-a', 'child-b']);
}, { timeout: 120000 });

test('strict and stale legacy child processes contend without losing either mutation', async () => {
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
  const legacy = spawn('bun', [workerPath, 'legacy'], { ...options, stdio: [...options.stdio] });
  await waitForPath(readyPath);
  const strict = spawn('bun', [workerPath, 'strict'], { ...options, stdio: [...options.stdio] });
  await waitForPath(lockHeldPath);
  fs.writeFileSync(continuePath, 'continue', 'utf8');
  await Promise.all([waitForChild(legacy), waitForChild(strict)]);
  const state = readState();
  expect(state.active_declared_output_windows?.mixed.handoff_path, 'strict child mutation').toBe('mixed');
  expect(state.notices?.legacy.count, 'legacy child mutation').toBe(1);
}, { timeout: 120000 });

test('strict persistence failure propagates and the dispatch boundary blocks with a specific diagnostic', () => {
  clearStateArtifacts();
  fs.mkdirSync(TEMP_PATH, { recursive: true });
  let directFailure: Error | null = null;
  try {
    openDeclaredOutputWindow('failure', authority('failure'));
  } catch (error) {
    directFailure = error as Error;
  }
  expect(directFailure !== null, 'strict persistence failure must propagate').toBe(true);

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
  expect(result.status, 'dispatch failure exit').toBe(2);
  expect(`${result.stdout || ''}${result.stderr || ''}`.includes('[declared-output-window]'), 'specific dispatch diagnostic').toBe(true);
}, { timeout: 120000 });

test('Skill completion closes success, failure, HALT, and empty-output windows', () => {
  const outputs = ['DONE', 'status: failed', 'HALT: MISSING_INPUT: [fixture]', ''];
  for (const toolOutput of outputs) {
    clearStateArtifacts();
    openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), authority(toolOutput || 'empty'));
    const result = runPosttool(toolOutput);
    expect(result.status, `${toolOutput || 'empty'} close status`).toBe(0);
    expect(readState().active_declared_output_windows?.[normalizePath(HANDOFF_PATH)], `${toolOutput || 'empty'} closed`).toBe(undefined);
  }
}, { timeout: 120000 });

test('Skill async launch receipt is processed as a terminal return', () => {
  clearStateArtifacts();
  writeAdapterHandoff(adapterHandoff(), HANDOFF_PATH);
  openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), authority('async-launch'));
  const hookPath = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts');
  const result = spawnSync('bun', [hookPath], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: 'test-audit-journey-strategy', args: HANDOFF_PATH },
      tool_response: { isAsync: true, status: 'async_launched', agentId: 'fixture' }
    }),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
  expect(result.status, 'async launch status').toBe(0);
  expect(readState().active_declared_output_windows?.[normalizePath(HANDOFF_PATH)], 'async launch window closed').toBe(undefined);
}, { timeout: 120000 });

test('impeccable run-directory pair stays inside the declared deliverable_dir window', () => {
  clearStateArtifacts();
  const { resetWorkspaceCache } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  const runDir = 'mockups-impeccable-audit-2026-09-18-1';
  const parent = '.spec/workspaces/website/deliverables/testing/test-audit-design-impeccable';
  const jsonPath = '/.spec/workspaces/website/deliverables/testing/test-audit-design-impeccable/' + runDir + '/impeccable-audit.json';
  const mdPath = '/.spec/workspaces/website/deliverables/testing/test-audit-design-impeccable/' + runDir + '/impeccable-audit.md';
  try {
    fs.rmSync(path.join(TEMP_ROOT, '.spec', 'workspaces'), { recursive: true, force: true });
    writeFile(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), '---\nmode: direct\nworkspace: website\n---\n');
    resetWorkspaceCache();
    invalidateCache();
    openDeclaredOutputWindow('impeccable-run', {
      handoff_path: HANDOFF_PATH,
      exact_paths: [],
      directory_roots: [parent]
    });
    expect(validateOrchestratorWork('Write', { file_path: jsonPath }, { agentId: 'test-agent-1' }).allowed, 'run-dir json allowed').toBe(true);
    expect(validateOrchestratorWork('Write', { file_path: mdPath }, { agentId: 'test-agent-1' }).allowed, 'run-dir md allowed').toBe(true);
    expect(validateOrchestratorWork('Write', { file_path: '/.spec/workspaces/website/deliverables/testing/other-skill/' + runDir + '/impeccable-audit.json' }).allowed, 'sibling skill blocked').toBe(false);
    closeDeclaredOutputWindow('impeccable-run');
    expect(validateOrchestratorWork('Write', { file_path: jsonPath }).allowed, 'no-window blocked').toBe(false);
    writeFile(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), '---\nmode: direct\nworkspace: other\n---\n');
    resetWorkspaceCache();
    invalidateCache();
    openDeclaredOutputWindow('impeccable-run', {
      handoff_path: HANDOFF_PATH,
      exact_paths: [],
      directory_roots: [parent]
    });
    expect(validateOrchestratorWork('Write', { file_path: '/.spec/workspaces/other/deliverables/testing/test-audit-design-impeccable/' + runDir + '/impeccable-audit.json' }).allowed, 'cross-workspace blocked').toBe(false);
  } finally {
    fs.rmSync(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), { force: true });
    fs.rmSync(path.join(TEMP_ROOT, '.spec', 'workspaces'), { recursive: true, force: true });
    resetWorkspaceCache();
    invalidateCache();
    clearStateArtifacts();
  }
});

test('media manifest relocation admits declared subagent at workspace path', () => {
  clearStateArtifacts();
  const { resetWorkspaceCache } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  const { writeActiveWorkspaceState } = require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');
  const newPath = '.spec/workspaces/acme/deliverables/development/media/media-manifest.json';
  const siblingPath = '.spec/workspaces/acme/deliverables/development/other/media-manifest.json';
  const oldPath = '.spec/shared/business/media/' + 'media-manifest.json';
  try {
    writeActiveWorkspaceState(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), 'acme');
    openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), {
      handoff_path: HANDOFF_PATH,
      exact_paths: [],
      directory_roots: ['.spec/workspaces/acme/deliverables/development/media']
    });
    expect(validateOrchestratorWork('Write', { file_path: newPath }, { agentId: 'worker-1' }).allowed, 'worker inside admitted').toBe(true);
    const mainNoId = validateOrchestratorWork('Write', { file_path: newPath });
    expect(mainNoId.allowed, 'main no-id blocked').toBe(false);
    expect(mainNoId.message?.includes('caller=main'), 'main no-id caller').toBe(true);
    const mainEmptyId = validateOrchestratorWork('Write', { file_path: newPath }, { agentId: '' });
    expect(mainEmptyId.allowed, 'main empty-id blocked').toBe(false);
    expect(mainEmptyId.message?.includes('caller=main'), 'main empty-id caller').toBe(true);
    expect(validateOrchestratorWork('Write', { file_path: siblingPath }, { agentId: 'worker-1' }).allowed, 'worker outside blocked').toBe(false);
    expect(matchDeclaredOutputWindow(oldPath), 'old path has no window').toBe(false);
  } finally {
    writeActiveWorkspaceState(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), null);
    resetWorkspaceCache();
    invalidateCache();
    clearStateArtifacts();
  }
});

test('media manifest relocation leaves no declared window for the old path', () => {
  const { getSkillContract, getSkillRegistry, invalidateCache: invalidateSkillCache } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
  const { loadSkillDependencies } = require('../infrastructure/handoff-resolver') as typeof import('../infrastructure/handoff-resolver');
  const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths') as typeof import('../../skills/_shared/libraries/repo-paths');
  const oldNormalized = '.spec/shared/business/media/' + 'media-manifest.json';
  const stripLeading = (value: string): string => value.replace(/^\/+/, '');
  const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
  try {
    process.env.CLAUDE_PROJECT_DIR = SOURCE_ROOT;
    resetRepoRootCache();
    invalidateSkillCache();
    const skillHits: string[] = [];
    for (const skill of getSkillRegistry().skills) {
      for (const declaration of skill.produces ?? []) {
        if (typeof declaration.output_path_pattern === 'string' && stripLeading(declaration.output_path_pattern) === oldNormalized) {
          skillHits.push(`${skill.name}:${declaration.key}=${declaration.output_path_pattern}`);
        }
      }
    }
    for (const declaration of getSkillContract('dev-build-astro')?.produces ?? []) {
      if (typeof declaration.output_path_pattern === 'string' && stripLeading(declaration.output_path_pattern) === oldNormalized && !skillHits.some((hit) => hit.startsWith('dev-build-astro:'))) {
        skillHits.push(`dev-build-astro:${declaration.key}=${declaration.output_path_pattern}`);
      }
    }
    expect(skillHits.length === 0, `Expected no produces entry for old path, got ${JSON.stringify(skillHits)}`).toBe(true);
  } finally {
    if (originalProjectDir === undefined) {
      delete process.env.CLAUDE_PROJECT_DIR;
    } else {
      process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
    }
    resetRepoRootCache();
    invalidateSkillCache();
  }
  const dependencies = loadSkillDependencies(path.join(SOURCE_ROOT, '.claude', 'workflow', 'skill-dependencies.yaml'));
  const yamlHits: string[] = [];
  for (const [key, entry] of Object.entries(dependencies.input_producers ?? {})) {
    if (typeof entry.output_path_pattern === 'string' && stripLeading(entry.output_path_pattern) === oldNormalized) {
      yamlHits.push(`${key}:output_path_pattern=${entry.output_path_pattern}`);
    }
    for (const canonical of entry.canonical_paths ?? []) {
      if (stripLeading(canonical) === oldNormalized) {
        yamlHits.push(`${key}:canonical=${canonical}`);
      }
    }
  }
  expect(yamlHits.length === 0, `Expected no yaml entry for old path, got ${JSON.stringify(yamlHits)}`).toBe(true);
});

test('Skill dispatch opens business_paths separately from exact_paths and directory_roots', () => {
  const businessLogPath = '/.spec/testing/logs/test-business-research/2026-10-08-window.md';
  const businessHandoff = (businessPaths: string[]): HandoffObject => adapterHandoff({
    skill: 'test-business-research',
    outputs: { log_path: businessLogPath, business_paths: businessPaths }
  });
  const windowKey = normalizePath(ADAPTER_HANDOFF_PATH);

  writeAdapterHandoff(businessHandoff(['/.spec/shared/business/voc/research.md']));
  clearStateArtifacts();
  const single = runPretool('test-business-research', ADAPTER_HANDOFF_PATH);
  expect(single.status, `single business path dispatch: ${single.stderr}`).toBe(0);
  const singleWindow = readState().active_declared_output_windows?.[windowKey];
  expect(singleWindow?.business_paths).toEqual(['.spec/shared/business/voc/research.md']);
  expect(singleWindow?.exact_paths).toEqual([normalizePath(businessLogPath)]);
  expect(singleWindow?.directory_roots).not.toContain('.spec/shared/business');

  writeAdapterHandoff(businessHandoff(['/.spec/shared/business/voc/research.md', '/.spec/shared/business/facts/local.md']));
  clearStateArtifacts();
  const pair = runPretool('test-business-research', ADAPTER_HANDOFF_PATH);
  expect(pair.status, `two business paths dispatch: ${pair.stderr}`).toBe(0);
  const pairWindow = readState().active_declared_output_windows?.[windowKey];
  expect(pairWindow?.business_paths).toEqual(['.spec/shared/business/voc/research.md', '.spec/shared/business/facts/local.md']);
  expect(pairWindow?.business_paths).not.toContain('.spec/shared/business');
  expect(pairWindow?.directory_roots).not.toContain('.spec/shared/business');
}, { timeout: 120000 });

test('business_paths defaults to empty and matchDeclaredBusinessOutput holds only live business paths', () => {
  expect(buildDeclaredOutputAuthority(ADAPTER_HANDOFF_PATH, handoff()).business_paths).toEqual([]);

  clearStateArtifacts();
  const businessPath = '.spec/shared/business/voc/research.md';
  const now = Date.now();
  openDeclaredOutputWindow('business-live', {
    ...authority('business-live'),
    exact_paths: ['.spec/shared/business/exact-only.md'],
    directory_roots: ['.spec/shared/business/root-only'],
    business_paths: [businessPath]
  }, now);
  expect(matchDeclaredBusinessOutput(businessPath, now), 'listed business path').toBe(true);
  expect(matchDeclaredBusinessOutput('.spec/shared/business/exact-only.md', now), 'exact_paths only').toBe(false);
  expect(matchDeclaredBusinessOutput('.spec/shared/business/root-only/file.md', now), 'directory_roots only').toBe(false);

  const state = readState();
  writeHookState({
    ...state,
    active_declared_output_windows: {
      ...state.active_declared_output_windows,
      'business-legacy': {
        handoff_path: `${HANDOFF_PATH}.business-legacy`,
        exact_paths: ['.spec/shared/business/legacy.md'],
        directory_roots: [],
        opened_at: now,
        expires_at: now + DECLARED_OUTPUT_WINDOW_TTL_MS
      }
    }
  });
  expect(matchDeclaredBusinessOutput('.spec/shared/business/legacy.md', now), 'window persisted without the field').toBe(false);

  const afterExpiry = now + DECLARED_OUTPUT_WINDOW_TTL_MS + 1;
  expect(matchDeclaredBusinessOutput(businessPath, afterExpiry), 'expired window').toBe(false);
  expect(Object.keys(readState().active_declared_output_windows ?? {}), 'expired windows pruned').toEqual([]);
});

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
