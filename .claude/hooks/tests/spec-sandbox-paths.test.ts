
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import * as paths from '../infrastructure/paths';
import { parseHandoffFile } from '../infrastructure/handoff';
import {
  businessDir,
  repoRoot,
  resolveRepoPathField,
  rootSpecDir,
  setTestSpecRoot,
  TEST_SPEC_ROOT_ENV,
  workspaceSpecDir
} from '../infrastructure/paths';
import { runCliHook } from './harness/run-hook';
import { seedWorkspaceState } from './harness/state-fixtures';
import { test, expect } from 'bun:test';

const sandboxRoot = rootSpecDir();

interface ProductionDefaultProbeResult {
  exitCode: number | null;
  stderr: string;
  stdout: string;
}

function runProductionDefaultProbe(expectedRoot: string): ProductionDefaultProbeResult {
  const environment = { ...process.env };
  delete environment[TEST_SPEC_ROOT_ENV];
  const result = spawnSync(
    'bun',
    [path.join(process.cwd(), '.claude', 'hooks', 'tests', 'fixtures', 'spec-root-probe.ts'), expectedRoot],
    { cwd: process.cwd(), encoding: 'utf8', env: environment }
  );
  return {
    exitCode: result.status,
    stderr: result.stderr || '',
    stdout: result.stdout || ''
  };
}

test('preload installs an absolute spec sandbox root', () => {
  expect(process.env[TEST_SPEC_ROOT_ENV], 'preload env and resolver must agree').toBe(sandboxRoot);
  expect(path.isAbsolute(sandboxRoot), 'sandbox root must be absolute').toBe(true);
  expect(fs.existsSync(sandboxRoot), 'sandbox root must exist').toBe(true);
});

test('paths exports no API that removes the spec override', () => {
  expect(('reset' + 'TestSpecRoot') in paths, 'framework code must export no TAMDOMA_TEST_SPEC_ROOT remover').toBe(false);
});

test('unset override preserves production root and shared-business resolution', () => {
  const productionRoot = path.join(repoRoot(), '.spec');
  const result = runProductionDefaultProbe(productionRoot);
  expect(result.exitCode, `production-default probe failed: ${result.stderr}`).toBe(0);
  expect(result.stdout.trim(), 'rootSpecDir production default drifted').toBe(productionRoot);
  expect(process.env[TEST_SPEC_ROOT_ENV], 'production probe must not unset the parent sandbox').toBe(sandboxRoot);
});

test('failed production-default assertion cannot expose following state seeding to live spec', () => {
  const workspace = `failure-isolation-${process.pid}`;
  const result = runProductionDefaultProbe(path.join(repoRoot(), '.wrong-spec-root'));
  expect(result.exitCode !== 0, 'intentionally wrong production-default expectation must fail in the child').toBe(true);
  expect(process.env[TEST_SPEC_ROOT_ENV], 'failed child probe must leave the parent sandbox installed').toBe(sandboxRoot);

  seedWorkspaceState({
    workspace,
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'research',
    currentPhaseIndex: 0,
    selectedExtensionIds: []
  });
  const relativeStatePath = path.join('workspaces', workspace, 'orchestrator', 'state.md');
  expect(fs.existsSync(path.join(sandboxRoot, relativeStatePath)), 'following state seed must land in the sandbox').toBe(true);
  expect(!fs.existsSync(path.join(repoRoot(), '.spec', relativeStatePath)), 'following state seed must not touch live spec').toBe(true);
});

test('override redirects root, workspace, business, and handoff path-field resolution', () => {
  seedWorkspaceState({
    workspace: 'path-fixture',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'research',
    currentPhaseIndex: 0,
    selectedExtensionIds: []
  });
  expect(rootSpecDir(), 'root spec path must use sandbox').toBe(sandboxRoot);
  expect(businessDir(), 'business path must use sandbox').toBe(path.join(sandboxRoot, 'shared', 'business'));
  expect(workspaceSpecDir(), 'workspace path must use sandbox').toBe(path.join(sandboxRoot, 'workspaces', 'path-fixture'));
  expect(resolveRepoPathField('.spec/example.md'), 'relative path field must use sandbox').toBe(path.join(sandboxRoot, 'example.md'));
  expect(resolveRepoPathField('/.spec/example.md'), 'rooted path field must use sandbox').toBe(path.join(sandboxRoot, 'example.md'));
});

test('setter normalizes and restore restores the prior spec override', () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-spec-setter-'));
  const relativeRoot = path.relative(process.cwd(), tempRoot);
  const restoreSpecRoot = setTestSpecRoot(relativeRoot);
  try {
    expect(rootSpecDir(), 'setter must normalize to an absolute root').toBe(path.resolve(relativeRoot));
    restoreSpecRoot();
    expect(process.env[TEST_SPEC_ROOT_ENV], 'reset must restore the preload spec root').toBe(sandboxRoot);
    expect(rootSpecDir(), 'reset must restore the prior spec root resolution').toBe(sandboxRoot);
  } finally {
    setTestSpecRoot(sandboxRoot);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('restore removes the spec override when no prior override existed', () => {
  const saved = process.env[TEST_SPEC_ROOT_ENV];
  delete process.env[TEST_SPEC_ROOT_ENV];
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-spec-setter-'));
  const relativeRoot = path.relative(process.cwd(), tempRoot);
  try {
    const restoreSpecRoot = setTestSpecRoot(relativeRoot);
    restoreSpecRoot();
    expect(process.env[TEST_SPEC_ROOT_ENV] === undefined, 'reset must delete the override it introduced').toBe(true);
  } finally {
    if (saved === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
    else process.env[TEST_SPEC_ROOT_ENV] = saved;
    setTestSpecRoot(sandboxRoot);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('restore returns the previous spec root when one was set', () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-spec-restore-'));
  const restore = setTestSpecRoot(tempRoot);
  try {
    expect(process.env[TEST_SPEC_ROOT_ENV], 'setter must install the temp root').toBe(path.resolve(tempRoot));
    restore();
    expect(process.env[TEST_SPEC_ROOT_ENV], 'restore must bring back the preload root').toBe(sandboxRoot);
    expect(rootSpecDir(), 'resolver must follow the restored root').toBe(sandboxRoot);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('restore removes the spec root only when it was absent', () => {
  delete process.env[TEST_SPEC_ROOT_ENV];
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-spec-absent-'));
  try {
    const restore = setTestSpecRoot(tempRoot);
    restore();
    expect(process.env[TEST_SPEC_ROOT_ENV] === undefined, 'restore must delete a root that was absent').toBe(true);
    expect(rootSpecDir(), 'absent root restores production resolution').toBe(path.join(repoRoot(), '.spec'));
  } finally {
    setTestSpecRoot(sandboxRoot);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('runCliHook child inherits the parent spec sandbox', () => {
  const result = runCliHook('tests/fixtures/spec-root-probe.ts', {});
  expect(result.exitCode, `probe failed: ${result.stderr}`).toBe(0);
  expect(result.stdout.trim(), 'child hook must resolve the parent sandbox root').toBe(sandboxRoot);
});

test('logical handoff paths resolve inside the spec sandbox', () => {
  const handoffPath = path.join(sandboxRoot, 'orchestrator', 'handoffs', 'path-fixture.json');
  fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
  fs.writeFileSync(handoffPath, '{"id":"path-fixture"}', 'utf8');
  expect(parseHandoffFile('/.spec/orchestrator/handoffs/path-fixture.json')?.fullPath, 'logical handoff paths must use the active spec root').toBe(handoffPath);
});

