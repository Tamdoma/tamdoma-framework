#!/usr/bin/env bun
/**
 * Handoff Schema when_mode Enforcement Tests
 *
 * Tests the when_mode field on one_of groups:
 * - blueprint-mode handoff with only use_smart_defaults=true â†’ one_of skipped (when_mode: [direct])
 * - direct-mode handoff with use_smart_defaults â†’ accepted (when_mode: [direct])
 * - one_of group without when_mode â†’ applies in all modes (backward compat)
 * - Manifest structure validation rejects invalid when_mode values
 *
 * Uses exported validateOneOfGroups and validateManifestStructure directly
 * with synthetic fixtures (no registry mocking needed).
 */

const { validateOneOfGroups, validateManifestStructure } = require('../validation/validate-handoff-schema');

// ============================================================================
// Test Harness
// ============================================================================

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertTrue(actual: unknown, msg: string): void {
  if (!actual) {
    throw new Error(`${msg}: expected truthy value`);
  }
}

function assertContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

function assertNoOneOfErrors(errors: string[], msg: string): void {
  const found = errors.some((s: string) => s.includes('one_of'));
  if (found) {
    throw new Error(`${msg}: expected NO one_of errors, got: ${JSON.stringify(errors)}`);
  }
}

// ============================================================================
// Synthetic Manifests
// ============================================================================

// Manifest with when_mode: [direct] on the one_of group
const MANIFEST_SCOPED = {
  required: [
    { key: 'wireframe_path', type: 'path', description: 'Wireframe to convert' }
  ],
  optional: [
    { key: 'design_system_path', type: 'path', description: 'Design tokens path' },
    { key: 'use_smart_defaults', type: 'boolean', description: 'Use embedded defaults' }
  ],
  one_of: [
    {
      mode: 'any_of',
      keys: ['design_system_path', 'use_smart_defaults'],
      when_mode: ['direct'],
      description: 'Provide design system path OR set use_smart_defaults=true (Direct mode only)'
    }
  ]
};

// Manifest WITHOUT when_mode (backward compat â€” applies in all modes)
const MANIFEST_UNSCOPED = {
  required: [
    { key: 'wireframe_path', type: 'path', description: 'Wireframe to convert' }
  ],
  optional: [
    { key: 'design_system_path', type: 'path', description: 'Design tokens path' },
    { key: 'use_smart_defaults', type: 'boolean', description: 'Use embedded defaults' }
  ],
  one_of: [
    {
      mode: 'any_of',
      keys: ['design_system_path', 'use_smart_defaults'],
      description: 'Provide design system path OR set use_smart_defaults=true'
    }
  ]
};

// ============================================================================
// Tests: validateOneOfGroups with when_mode
// ============================================================================

console.log('Handoff Schema when_mode Enforcement Tests');
console.log('==========================================');
console.log('');

console.log('when_mode: [direct] scoped one_of (validateOneOfGroups):');

test('direct-mode with use_smart_defaults=true â†’ no errors', () => {
  const handoff = { mode: 'direct', inputs: { wireframe_path: 'w.md', use_smart_defaults: true } };
  const errors = validateOneOfGroups(handoff, MANIFEST_SCOPED);
  assertEqual(errors.length, 0, 'Should have no errors');
});

test('direct-mode with design_system_path â†’ no errors', () => {
  const handoff = { mode: 'direct', inputs: { wireframe_path: 'w.md', design_system_path: 'ds.yaml' } };
  const errors = validateOneOfGroups(handoff, MANIFEST_SCOPED);
  assertEqual(errors.length, 0, 'Should have no errors');
});

test('direct-mode with neither â†’ rejected by one_of', () => {
  const handoff = { mode: 'direct', inputs: { wireframe_path: 'w.md' } };
  const errors = validateOneOfGroups(handoff, MANIFEST_SCOPED);
  assertEqual(errors.length, 1, 'Should have 1 error');
  assertContains(errors, 'one_of', 'Should mention one_of');
});

test('blueprint-mode with neither â†’ accepted (when_mode skips group)', () => {
  const handoff = { mode: 'blueprint', inputs: { wireframe_path: 'w.md' } };
  const errors = validateOneOfGroups(handoff, MANIFEST_SCOPED);
  assertEqual(errors.length, 0, 'Should have no errors â€” group skipped for Blueprint mode');
});

test('blueprint-mode with only use_smart_defaults=true â†’ accepted (group skipped)', () => {
  const handoff = { mode: 'blueprint', inputs: { wireframe_path: 'w.md', use_smart_defaults: true } };
  const errors = validateOneOfGroups(handoff, MANIFEST_SCOPED);
  assertEqual(errors.length, 0, 'Should have no errors â€” group skipped for Blueprint mode');
});

// --- Backward compatibility: no when_mode ---

console.log('');
console.log('Backward compat (no when_mode):');

test('unscoped one_of enforced in Direct mode', () => {
  const handoff = { mode: 'direct', inputs: { wireframe_path: 'w.md' } };
  const errors = validateOneOfGroups(handoff, MANIFEST_UNSCOPED);
  assertEqual(errors.length, 1, 'Should have 1 error');
  assertContains(errors, 'one_of', 'Should enforce one_of in Direct mode');
});

test('unscoped one_of enforced in Blueprint mode', () => {
  const handoff = { mode: 'blueprint', inputs: { wireframe_path: 'w.md' } };
  const errors = validateOneOfGroups(handoff, MANIFEST_UNSCOPED);
  assertEqual(errors.length, 1, 'Should have 1 error');
  assertContains(errors, 'one_of', 'Should enforce one_of in Blueprint mode');
});

test('unscoped one_of satisfied in Blueprint mode â†’ accepted', () => {
  const handoff = { mode: 'blueprint', inputs: { wireframe_path: 'w.md', design_system_path: 'ds.yaml' } };
  const errors = validateOneOfGroups(handoff, MANIFEST_UNSCOPED);
  assertEqual(errors.length, 0, 'Should have no errors when one_of satisfied');
});

// --- Edge: handoff without mode field ---

console.log('');
console.log('Edge: handoff without mode field:');

test('no mode on handoff + when_mode:[direct] â†’ group skipped', () => {
  const handoff = { inputs: { wireframe_path: 'w.md' } };
  const errors = validateOneOfGroups(handoff, MANIFEST_SCOPED);
  assertEqual(errors.length, 0, 'Should skip one_of when mode is absent');
});

test('no mode on handoff + unscoped â†’ enforced', () => {
  const handoff = { inputs: { wireframe_path: 'w.md' } };
  const errors = validateOneOfGroups(handoff, MANIFEST_UNSCOPED);
  assertEqual(errors.length, 1, 'Should enforce unscoped one_of even without mode');
});

// ============================================================================
// Tests: validateManifestStructure with when_mode
// ============================================================================

console.log('');
console.log('Manifest structure validation for when_mode:');

test('valid when_mode: [direct] passes structure validation', () => {
  const errors = validateManifestStructure(MANIFEST_SCOPED, 'test-skill');
  assertEqual(errors.length, 0, 'Should have no structure errors');
});

test('valid when_mode: [blueprint] passes structure validation', () => {
  const manifest = {
    ...MANIFEST_SCOPED,
    one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: ['blueprint'] }]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertEqual(errors.length, 0, 'Should have no structure errors');
});

test('valid when_mode: [blueprint, direct] passes structure validation', () => {
  const manifest = {
    ...MANIFEST_SCOPED,
    one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: ['blueprint', 'direct'] }]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertEqual(errors.length, 0, 'Should have no structure errors');
});

test('no when_mode passes structure validation (backward compat)', () => {
  const errors = validateManifestStructure(MANIFEST_UNSCOPED, 'test-skill');
  assertEqual(errors.length, 0, 'Should have no structure errors');
});

test('when_mode: [] (empty array) fails structure validation', () => {
  const manifest = {
    ...MANIFEST_SCOPED,
    one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: [] }]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertTrue(errors.length > 0, 'Should have structure errors');
  assertContains(errors, 'when_mode', 'Should mention when_mode');
});

test('when_mode: "direct" (string, not array) fails structure validation', () => {
  const manifest = {
    ...MANIFEST_SCOPED,
    one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: 'direct' }]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertTrue(errors.length > 0, 'Should have structure errors');
  assertContains(errors, 'when_mode', 'Should mention when_mode');
});

test('when_mode: ["invalid"] fails structure validation', () => {
  const manifest = {
    ...MANIFEST_SCOPED,
    one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: ['invalid'] }]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertTrue(errors.length > 0, 'Should have structure errors');
  assertContains(errors, 'when_mode', 'Should mention when_mode');
});

test('when_mode: ["direct", ""] fails structure validation (empty string)', () => {
  const manifest = {
    ...MANIFEST_SCOPED,
    one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: ['direct', ''] }]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertTrue(errors.length > 0, 'Should have structure errors');
  assertContains(errors, 'when_mode', 'Should mention when_mode');
});

// ============================================================================
// Summary
// ============================================================================

console.log('');
console.log(`Results: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
