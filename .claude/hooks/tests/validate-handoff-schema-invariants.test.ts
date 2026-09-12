
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import type { HandoffObject, OperatorInvariantDeclaration } from '../types/contracts';

import { afterAll, test, expect } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('handoff-schema-invariants-');
const tempRoot = project.root;
for (const subtree of [['skills'], ['schemas'], ['workflow']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const {
  createHandoffValidationContext,
  validateHandoffSchema
} = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { activeApplicableRefs } = require('../infrastructure/operator-invariants') as typeof import('../infrastructure/operator-invariants');
const { resetWorkspaceCache, rootSpecPath } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

function assertNoInvariantError(handoff: HandoffObject): void {
  const result = validateHandoffSchema(handoff, handoff.skill);
  const invariantErrors = result.errors.filter((error) => error.startsWith('INV_') || error.includes('operator_invariant_refs'));
  expect(invariantErrors.length === 0, `Expected no invariant errors, got ${JSON.stringify(result.errors)}`).toBe(true);
}

function assertInvariantError(handoff: HandoffObject, code: string): void {
  const result = validateHandoffSchema(handoff, handoff.skill);
  expect(result.errors.some((error) => error.includes(code)), `Expected ${code}, got ${JSON.stringify(result.errors)}`).toBe(true);
}

const STATE_PATH = rootSpecPath('orchestrator', 'state.md');
const WORKSPACE_ROOT = rootSpecPath('workspaces', 'invariant-fixture');
const OTHER_WORKSPACE_ROOT = rootSpecPath('workspaces', 'other-invariant-fixture');

function setWorkspace(workspace: string | null): void {
  fs.mkdirSync(rootSpecPath('orchestrator'), { recursive: true });
  fs.writeFileSync(STATE_PATH, [
    '---',
    `workspace: ${workspace || ''}`,
    '---',
    '',
    '# Project State'
  ].join('\n'), 'utf8');
  resetWorkspaceCache();
}

function resetFixtures(workspace: string | null = 'invariant-fixture'): void {
  fs.rmSync(WORKSPACE_ROOT, { recursive: true, force: true });
  fs.rmSync(OTHER_WORKSPACE_ROOT, { recursive: true, force: true });
  setWorkspace(workspace);
}

function writeInvariant(workspace: string, id: string, body: string): void {
  const dir = rootSpecPath('workspaces', workspace, 'orchestrator', 'invariants');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(rootSpecPath('workspaces', workspace, 'orchestrator', 'invariants', `${id}.md`), body, 'utf8');
}

function declaration(id: string, extra = ''): string {
  return [
    '---',
    `id: ${id}`,
    'declared_at:',
    '  phase: alpha',
    '  skill: admin-project-status',
    extra.trim(),
    'status: active',
    'verify_recipe:',
    '  kind: artifact-presence',
    '  path: .spec/shared/business/example.md',
    '---',
    '',
    `# ${id}`
  ].filter((line) => line !== '').join('\n');
}

function handoff(refs?: string[]): HandoffObject {
  return {
    $schema: 'handoff-v1',
    skill: 'admin-project-status',
    mode: 'direct',
    phase: 'beta',
    outputs: {
      log_path: '.spec/logs/admin-project-status/invariant-fixture.md',
      deliverable_path: '.spec/deliverables/admin-project-status/invariant-fixture.md'
    },
    ...(refs === undefined ? {} : { operator_invariant_refs: refs }),
    user_confirmation: { proceed: true }
  };
}

function deltaHandoff(refs?: string[]): HandoffObject {
  return {
    ...handoff(refs),
    delta: {
      enabled: true,
      reason: 'revision',
      base_handoff_id: 'base',
      items_in_scope: ['one'],
      apply_to: 'work.items',
      selection_reason: 'fixture delta',
      generated_at: '2026-05-23T00:00:00.000Z'
    }
  };
}

console.log('Handoff Schema Operator Invariant Tests');
console.log('========================================');
console.log('');

test('zero-invariant workspace keeps handoff unchanged', () => {
  resetFixtures();
  assertNoInvariantError(handoff());
});

test('declaration then propagation passes', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertNoInvariantError(handoff(['INV-1']));
});

test('canonical in-workspace path ref passes', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertNoInvariantError(handoff(['.spec/workspaces/invariant-fixture/orchestrator/invariants/INV-1.md']));
});

test('deliberate drop is blocked', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertInvariantError(handoff(), 'INV_MISSING_ACTIVE_REF');
});

test('supersession releases predecessor only with successor ref', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', [
    '---',
    'id: INV-1',
    'declared_at:',
    '  phase: alpha',
    'status: superseded',
    'superseded_by: INV-2',
    'verify_recipe:',
    '  kind: artifact-presence',
    '  path: .spec/shared/business/example.md',
    '---'
  ].join('\n'));
  writeInvariant('invariant-fixture', 'INV-2', declaration('INV-2'));
  assertNoInvariantError(handoff(['INV-2']));
});

test('applies_to.from_phase ignores pre-declaration artifacts', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1', [
    'applies_to:',
    '  from_phase: gamma'
  ].join('\n')));
  assertNoInvariantError(handoff());
});

test('applies_to.from_phase uses phase order instead of lexical string order', () => {
  const invariant: OperatorInvariantDeclaration = {
    id: 'INV-1',
    declared_at: { phase: 'wireframing' },
    status: 'active',
    verify_recipe: { kind: 'artifact-presence', path: '.spec/shared/business/example.md' },
    path: '.spec/workspaces/invariant-fixture/orchestrator/invariants/INV-1.md'
  };
  const refs = activeApplicableRefs('invariant-fixture', {
    phase: 'content-writing-prep',
    skill: 'write-content',
    phaseOrder: ['wireframing', 'content-writing-prep']
  }, [invariant]);
  expect(refs.includes('INV-1'), `Expected ordered phase comparison to carry INV-1, got ${JSON.stringify(refs)}`).toBe(true);
});

test('workspace A invariant is invisible to workspace B run', () => {
  resetFixtures('other-invariant-fixture');
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertNoInvariantError(handoff());
});

test('no-workspace handoff stays unchanged', () => {
  resetFixtures(null);
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertNoInvariantError(handoff());
});

test('out-of-workspace ref is blocked', () => {
  resetFixtures();
  writeInvariant('other-invariant-fixture', 'INV-1', declaration('INV-1'));
  assertInvariantError(handoff(['.spec/workspaces/other-invariant-fixture/orchestrator/invariants/INV-1.md']), 'INV_DECLARATION_OUT_OF_WORKSPACE');
});

test('traversal ref escaping invariant directory is blocked', () => {
  resetFixtures();
  assertInvariantError(handoff(['.spec/workspaces/invariant-fixture/orchestrator/invariants/../outside/INV-1.md']), 'INV_DECLARATION_OUT_OF_WORKSPACE');
});

test('non-existent declaration ref is blocked', () => {
  resetFixtures();
  assertInvariantError(handoff(['INV-404']), 'INV_DECLARATION_NOT_FOUND');
});

test('unsupported verify recipe kind is blocked at parse time', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', [
    '---',
    'id: INV-1',
    'declared_at:',
    '  phase: alpha',
    'status: active',
    'verify_recipe:',
    '  kind: custom-runner',
    '---'
  ].join('\n'));
  assertInvariantError(handoff(['INV-1']), 'INV_UNSUPPORTED_RECIPE_KIND');
});

test('fence-less invariant declaration is rejected as invalid', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', [
    'id: INV-1',
    'declared_at:',
    '  phase: alpha',
    'status: active',
    'verify_recipe:',
    '  kind: artifact-presence',
    '  path: .spec/shared/business/example.md'
  ].join('\n'));
  assertInvariantError(handoff(['INV-1']), 'INV_INVALID_DECLARATION');
});

test('malformed supersession is blocked', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', [
    '---',
    'id: INV-1',
    'declared_at:',
    '  phase: alpha',
    'status: superseded',
    'superseded_by: INV-404',
    'verify_recipe:',
    '  kind: artifact-presence',
    '  path: .spec/shared/business/example.md',
    '---'
  ].join('\n'));
  assertInvariantError(handoff(['INV-1']), 'INV_INVALID_SUPERSESSION');
});

test('delta handoff is not exempted from propagation', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertInvariantError(deltaHandoff(), 'INV_MISSING_ACTIVE_REF');
});

test('repeated validation in one hook invocation uses cached active declarations', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  const context = createHandoffValidationContext();
  const first = validateHandoffSchema(handoff(), 'admin-project-status', context);
  expect(first.errors.some((error) => error.includes('INV_MISSING_ACTIVE_REF')), `Expected first validation to see INV-1, got ${JSON.stringify(first.errors)}`).toBe(true);

  fs.rmSync(rootSpecPath('workspaces', 'invariant-fixture', 'orchestrator', 'invariants'), { recursive: true, force: true });
  const second = validateHandoffSchema(handoff(), 'admin-project-status', context);
  expect(second.errors.some((error) => error.includes('INV_MISSING_ACTIVE_REF')), `Expected second validation to use cached INV-1, got ${JSON.stringify(second.errors)}`).toBe(true);
});

afterAll(() => {
  resetWorkspaceCache();
  project.cleanup();
});

