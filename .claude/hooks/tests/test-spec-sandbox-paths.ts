#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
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

test('preload installs an absolute spec sandbox root', () => {
  assertEqual(process.env[TEST_SPEC_ROOT_ENV], sandboxRoot, 'preload env and resolver must agree');
  assertTrue(path.isAbsolute(sandboxRoot), 'sandbox root must be absolute');
  assertTrue(fs.existsSync(sandboxRoot), 'sandbox root must exist');
});

test('unset override preserves production root and shared-business resolution', () => {
  resetTestSpecRoot();
  const productionRoot = path.join(repoRoot(), '.spec');
  assertEqual(rootSpecDir(), productionRoot, 'rootSpecDir production default drifted');
  assertEqual(businessDir(), path.join(productionRoot, 'shared', 'business'), 'businessDir production default drifted');
  assertEqual(resolveRepoPathField('.spec/example.md'), path.join(productionRoot, 'example.md'), 'relative .spec field production default drifted');
  assertEqual(resolveRepoPathField('/.spec/example.md'), path.join(productionRoot, 'example.md'), 'rooted .spec field production default drifted');
  setTestSpecRoot(sandboxRoot);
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
  assertEqual(rootSpecDir(), path.resolve(relativeRoot), 'setter must normalize to an absolute root');
  resetTestSpecRoot();
  assertTrue(process.env[TEST_SPEC_ROOT_ENV] === undefined, 'reset must delete the spec override');
  assertEqual(rootSpecDir(), path.join(repoRoot(), '.spec'), 'reset must restore production root resolution');
  setTestSpecRoot(sandboxRoot);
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
