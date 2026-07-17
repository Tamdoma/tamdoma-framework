#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { parseHandoffFile } from '../infrastructure/handoff';
import {
  businessDir,
  repoRoot,
  resetTestSpecRoot,
  resolveRepoPathField,
  rootSpecDir,
  setTestSpecRoot,
  TEST_SPEC_ROOT_ENV,
  workspaceSpecDir
} from '../infrastructure/paths';
import { assertEqual, assertTrue } from './harness/asserts';
import { runCliHook } from './harness/run-hook';
import { seedWorkspaceState } from './harness/state-fixtures';
import { finish, test } from './harness/test-harness';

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
  assertEqual(process.env[TEST_SPEC_ROOT_ENV], sandboxRoot, 'preload env and resolver must agree');
  assertTrue(path.isAbsolute(sandboxRoot), 'sandbox root must be absolute');
  assertTrue(fs.existsSync(sandboxRoot), 'sandbox root must exist');
});

test('unset override preserves production root and shared-business resolution', () => {
  const productionRoot = path.join(repoRoot(), '.spec');
  const result = runProductionDefaultProbe(productionRoot);
  assertEqual(result.exitCode, 0, `production-default probe failed: ${result.stderr}`);
  assertEqual(result.stdout.trim(), productionRoot, 'rootSpecDir production default drifted');
  assertEqual(process.env[TEST_SPEC_ROOT_ENV], sandboxRoot, 'production probe must not unset the parent sandbox');
});

test('failed production-default assertion cannot expose following state seeding to live spec', () => {
  const workspace = `failure-isolation-${process.pid}`;
  const result = runProductionDefaultProbe(path.join(repoRoot(), '.wrong-spec-root'));
  assertTrue(result.exitCode !== 0, 'intentionally wrong production-default expectation must fail in the child');
  assertEqual(process.env[TEST_SPEC_ROOT_ENV], sandboxRoot, 'failed child probe must leave the parent sandbox installed');

  seedWorkspaceState({
    workspace,
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'research',
    currentPhaseIndex: 0,
    selectedExtensionIds: []
  });
  const relativeStatePath = path.join('workspaces', workspace, 'orchestrator', 'state.md');
  assertTrue(fs.existsSync(path.join(sandboxRoot, relativeStatePath)), 'following state seed must land in the sandbox');
  assertTrue(!fs.existsSync(path.join(repoRoot(), '.spec', relativeStatePath)), 'following state seed must not touch live spec');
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
  assertEqual(rootSpecDir(), sandboxRoot, 'root spec path must use sandbox');
  assertEqual(businessDir(), path.join(sandboxRoot, 'shared', 'business'), 'business path must use sandbox');
  assertEqual(workspaceSpecDir(), path.join(sandboxRoot, 'workspaces', 'path-fixture'), 'workspace path must use sandbox');
  assertEqual(resolveRepoPathField('.spec/example.md'), path.join(sandboxRoot, 'example.md'), 'relative path field must use sandbox');
  assertEqual(resolveRepoPathField('/.spec/example.md'), path.join(sandboxRoot, 'example.md'), 'rooted path field must use sandbox');
});

test('setter normalizes and reset removes only the spec override', () => {
  const relativeRoot = path.relative(process.cwd(), fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-spec-setter-')));
  setTestSpecRoot(relativeRoot);
  try {
    assertEqual(rootSpecDir(), path.resolve(relativeRoot), 'setter must normalize to an absolute root');
    resetTestSpecRoot();
    assertTrue(process.env[TEST_SPEC_ROOT_ENV] === undefined, 'reset must delete the spec override');
    assertEqual(rootSpecDir(), path.join(repoRoot(), '.spec'), 'reset must restore production root resolution');
  } finally {
    setTestSpecRoot(sandboxRoot);
  }
});

test('runCliHook child inherits the parent spec sandbox', () => {
  const result = runCliHook('tests/fixtures/spec-root-probe.ts', {});
  assertEqual(result.exitCode, 0, `probe failed: ${result.stderr}`);
  assertEqual(result.stdout.trim(), sandboxRoot, 'child hook must resolve the parent sandbox root');
});

test('logical handoff paths resolve inside the spec sandbox', () => {
  const handoffPath = path.join(sandboxRoot, 'orchestrator', 'handoffs', 'path-fixture.json');
  fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
  fs.writeFileSync(handoffPath, '{"id":"path-fixture"}', 'utf8');
  assertEqual(
    parseHandoffFile('/.spec/orchestrator/handoffs/path-fixture.json')?.fullPath,
    handoffPath,
    'logical handoff paths must use the active spec root'
  );
});

finish();
