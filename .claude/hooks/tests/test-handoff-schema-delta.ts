#!/usr/bin/env bun
/**
 * Handoff Schema Delta Validation Tests
 *
 * Tests the delta handoff extension to handoff-v1:
 * - Valid delta handoff passes validation
 * - Missing required delta fields fail
 * - mode: "delta" is rejected
 * - No delta field (backward compat) passes
 * - Invalid delta.reason values fail
 * - Empty items_in_scope fails
 * - Invalid generated_at fails
 */

import { test, finish } from './harness/test-harness';
import { assertEqual, assertTrue } from './harness/asserts';
import { resolvedEffectivePhases } from './harness/state-fixtures';
import type { EffectivePhasesResult, ParsedPhase } from '../infrastructure/phase-actor';
import type { OperatorInvariantDeclaration } from '../types/contracts';

interface FixtureValidationContext {
  invariantDeclarationsByWorkspace: Map<string, OperatorInvariantDeclaration[]>;
  resolveEffectivePhases: () => EffectivePhasesResult;
}

const handoffValidator = require('../validation/validate-handoff-schema') as {
  createHandoffValidationContext: (
    resolveEffectivePhases?: () => EffectivePhasesResult
  ) => FixtureValidationContext;
  validateHandoffSchema: (
    handoff: unknown,
    invokedSkill?: string,
    context?: FixtureValidationContext
  ) => { valid: boolean; errors: string[]; warnings: string[] };
};

const CONTENT_PHASE: ParsedPhase = {
  name: 'content-writing-execution',
  skill: 'test-delta-stub',
  checkpoint: false,
  actor: 'skill',
  scope: null,
  parallelizable: false,
  parallel_with: null
};
const VALIDATION_CONTEXT = handoffValidator.createHandoffValidationContext(() =>
  resolvedEffectivePhases('website/local-business-website', [CONTENT_PHASE])
);

function validateHandoffSchema(
  handoff: unknown,
  invokedSkill?: string
): ReturnType<typeof handoffValidator.validateHandoffSchema> {
  return handoffValidator.validateHandoffSchema(handoff, invokedSkill, VALIDATION_CONTEXT);
}

function assertContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected errors to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

// ============================================================================
// Fixtures
// ============================================================================

function makeValidHandoff(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'delta-validation-fixture',
    skill: 'test-delta-stub',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'content-writing-execution',
    objective: 'Validate delta handoff behavior.',
    inputs: {
      ia_path: '.spec/architecture/deliverables/local-business-ia/project.md'
    },
    outputs: {
      deliverable_dir: '.spec/writing/deliverables/local-business-content/',
      log_path: '.spec/writing/logs/write-content/2026-01-23-revision.md'
    },
    user_confirmation: { proceed: true },
    ...overrides
  };
}

function makeValidDelta(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    enabled: true,
    reason: 'revision',
    base_handoff_id: '2026-01-22T21-00-00Z__content-batch',
    revision_id: 'rev-001',
    items_in_scope: ['pricing', 'faq'],
    items_excluded: ['homepage', 'about'],
    apply_to: 'work.items',
    selection_reason: 'User requested pricing and FAQ updates only',
    generated_at: '2026-01-23T10:00:00Z',
    ...overrides
  };
}

// ============================================================================
// Tests
// ============================================================================

console.log('Handoff Schema Delta Validation Tests');
console.log('=====================================');
console.log('');

// --- Backward Compatibility ---

console.log('Backward Compatibility:');

test('no delta field passes (backward compat)', () => {
  const handoff = makeValidHandoff();
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, `Should be valid: ${JSON.stringify(result.errors)}`);
  assertEqual(result.errors.length, 0, 'Should have no errors');
});

// --- Valid Delta ---

console.log('');
console.log('Valid Delta:');

test('valid delta handoff passes', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta() });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
  assertEqual(result.errors.length, 0, 'Should have no errors');
});

test('blueprint mismatch remains a blocking runtime rule', () => {
  const handoff = makeValidHandoff({ blueprint: 'website/ecommerce-website' });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'handoff-blueprint-mismatch', 'Should preserve blueprint mismatch enforcement');
});

test('valid delta with reason=followup passes', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ reason: 'followup' }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('valid delta with reason=retry passes', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ reason: 'retry' }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('valid delta with null revision_id passes', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ revision_id: null }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('valid delta with empty items_excluded passes', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ items_excluded: [] }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('valid delta without items_excluded passes (optional field)', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).items_excluded;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('valid delta with context_sources passes', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ context_sources: ['/.spec/writing/logs/batch.md'] }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('valid delta without context_sources passes (optional field)', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).context_sources;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('valid delta with extra unknown fields passes (forward compat)', () => {
  const delta = makeValidDelta();
  (delta as Record<string, unknown>).custom_metadata = { foo: 'bar' };
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

// --- Invalid Delta Fields ---

console.log('');
console.log('Invalid Delta Fields:');

test('delta missing enabled fails', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).enabled;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.enabled', 'Should mention enabled');
});

test('delta.enabled=false fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ enabled: false }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.enabled', 'Should mention enabled');
});

test('delta missing reason fails', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).reason;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.reason', 'Should mention reason');
});

test('delta invalid reason fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ reason: 'patch' }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.reason', 'Should mention reason');
});

test('delta missing base_handoff_id fails', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).base_handoff_id;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.base_handoff_id', 'Should mention base_handoff_id');
});

test('delta empty base_handoff_id fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ base_handoff_id: '  ' }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.base_handoff_id', 'Should mention base_handoff_id');
});

test('delta missing items_in_scope fails', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).items_in_scope;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.items_in_scope', 'Should mention items_in_scope');
});

test('delta empty items_in_scope array fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ items_in_scope: [] }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.items_in_scope', 'Should mention items_in_scope');
});

test('delta items_in_scope with empty string fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ items_in_scope: ['pricing', ''] }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.items_in_scope[1]', 'Should mention index 1');
});

test('delta context_sources not array fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ context_sources: '/some/path' }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.context_sources', 'Should mention context_sources');
});

test('delta empty context_sources array fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ context_sources: [] }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.context_sources', 'Should mention context_sources');
});

test('delta context_sources with empty string fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ context_sources: ['/.spec/valid.md', ''] }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.context_sources[1]', 'Should mention index 1');
});

test('delta items_excluded not array fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ items_excluded: 'homepage' }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.items_excluded', 'Should mention items_excluded');
});

test('delta missing apply_to fails', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).apply_to;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.apply_to', 'Should mention apply_to');
});

test('delta missing selection_reason fails', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).selection_reason;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.selection_reason', 'Should mention selection_reason');
});

test('delta missing generated_at fails', () => {
  const delta = makeValidDelta();
  delete (delta as Record<string, unknown>).generated_at;
  const handoff = makeValidHandoff({ delta });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.generated_at', 'Should mention generated_at');
});

test('delta invalid generated_at fails', () => {
  const handoff = makeValidHandoff({ delta: makeValidDelta({ generated_at: 'not-a-date' }) });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'delta.generated_at', 'Should mention generated_at');
});

// --- Mode Rejection ---

console.log('');
console.log('Mode Rejection:');

test('mode: "delta" is rejected', () => {
  const handoff = makeValidHandoff({ mode: 'delta', blueprint: null, phase: null });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'Invalid mode', 'Should reject mode delta');
});

test('mode: "patch" is rejected', () => {
  const handoff = makeValidHandoff({ mode: 'patch', blueprint: null, phase: null });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'Invalid mode', 'Should reject mode patch');
});

test('mode: "blueprint" is accepted', () => {
  const handoff = makeValidHandoff({ mode: 'blueprint' });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('mode: "direct" is accepted', () => {
  const handoff = makeValidHandoff({ mode: 'direct', blueprint: null, phase: null });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

// --- Warnings Channel ---

console.log('');
console.log('Warnings Channel:');

test('valid handoff returns warnings array', () => {
  const handoff = makeValidHandoff();
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
  assertTrue(Array.isArray(result.warnings), 'Should have warnings array');
});

test('invalid handoff early-return includes warnings array', () => {
  const result = validateHandoffSchema(null, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertTrue(Array.isArray(result.warnings), 'Should have warnings array');
  assertEqual(result.warnings.length, 0, 'Should have no warnings');
});

// --- Objective Field ---

console.log('');
console.log('Objective Field:');

test('handoff without objective passes', () => {
  const handoff = makeValidHandoff({ mode: 'direct', blueprint: null, phase: null, objective: undefined });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('handoff with valid objective passes', () => {
  const handoff = makeValidHandoff({ objective: 'Maximize organic search capture for plumbing services' });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('handoff with empty objective produces warning', () => {
  const handoff = makeValidHandoff({ mode: 'direct', blueprint: null, phase: null, objective: '' });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should still be valid');
  assertTrue(result.warnings.some((w: string) => w.includes('objective')), 'Should warn about empty objective');
});

test('handoff with whitespace-only objective produces warning', () => {
  const handoff = makeValidHandoff({ mode: 'direct', blueprint: null, phase: null, objective: '   ' });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should still be valid');
  assertTrue(result.warnings.some((w: string) => w.includes('objective')), 'Should warn about empty objective');
});

// --- Subroutines Field ---

console.log('');
console.log('Subroutines Field:');

test('handoff without subroutines passes', () => {
  const handoff = makeValidHandoff();
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('handoff with valid subroutines passes', () => {
  const handoff = makeValidHandoff({
    mode: 'direct',
    blueprint: null,
    phase: null,
    subroutines: ['prep/extract-unit-specs']
  });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('handoff with invalid subroutine format fails', () => {
  const handoff = makeValidHandoff({ subroutines: ['no-slash-here'] });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'subroutine', 'Should mention subroutine');
});

test('handoff with empty subroutine fails', () => {
  const handoff = makeValidHandoff({ subroutines: [''] });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'subroutine', 'Should mention subroutine');
});

test('handoff with multi-segment subroutine fails', () => {
  const handoff = makeValidHandoff({ subroutines: ['a/b/c'] });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'subroutine', 'Should mention subroutine');
});

// --- Output Path Policy ---

console.log('');
console.log('Output Path Policy:');

test('output paths under .spec/ pass', () => {
  const handoff = makeValidHandoff({
    outputs: {
      deliverable_path: '.spec/writing/deliverables/test.md',
      log_path: '.spec/writing/logs/test.md'
    }
  });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('output paths under /.spec/ pass', () => {
  const handoff = makeValidHandoff({
    outputs: {
      deliverable_path: '/.spec/writing/deliverables/test.md',
      log_path: '/.spec/writing/logs/test.md'
    }
  });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('output paths under .temp/ pass', () => {
  const handoff = makeValidHandoff({
    outputs: {
      deliverable_path: '.temp/test-output/test.md',
      log_path: '.temp/test-output/log.md'
    }
  });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, true, 'Should be valid');
});

test('output paths under .claude/ are rejected', () => {
  const handoff = makeValidHandoff({
    outputs: {
      deliverable_path: '.claude/skills/test-output.md',
      log_path: '.spec/writing/logs/test.md'
    }
  });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'outputs must target', 'Should mention output policy');
});

test('output paths under /.claude/ are rejected', () => {
  const handoff = makeValidHandoff({
    outputs: {
      deliverable_path: '/.spec/writing/deliverables/test.md',
      log_path: '/.claude/hooks/test-log.md'
    }
  });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'outputs must target', 'Should mention output policy');
});

test('generic relative output paths are rejected', () => {
  const handoff = makeValidHandoff({
    outputs: {
      deliverable_path: 'scripts/out.md',
      log_path: '.spec/writing/logs/test.md'
    }
  });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'outputs must target', 'Should mention output policy');
});

test('output deliverable_dir under .claude/ is rejected', () => {
  const handoff = makeValidHandoff({
    outputs: {
      deliverable_dir: '.claude/workflow/',
      log_path: '.spec/writing/logs/test.md'
    }
  });
  const result = validateHandoffSchema(handoff, 'test-delta-stub');
  assertEqual(result.valid, false, 'Should be invalid');
  assertContains(result.errors, 'outputs must target', 'Should mention output policy');
});

// ============================================================================
// Summary
// ============================================================================

finish();
