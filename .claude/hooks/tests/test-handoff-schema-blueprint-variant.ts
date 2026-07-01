#!/usr/bin/env bun
/**
 * Handoff Schema Blueprint-Variant Validation Tests
 *
 * Tests the blueprint-variant warning and error behavior:
 * - blueprint-mode handoff with blueprint matching variant â†’ variant-required inputs enforced
 * - blueprint-mode handoff without blueprint field â†’ warning when skill has blueprint variants
 * - blueprint-mode handoff with blueprint + all variant inputs â†’ passes
 */

const { validateHandoffSchema } = require('../validation/validate-handoff-schema');

import { test, finish } from './harness/test-harness';

function assertContains(arr: string[], needle: string, msg: string): void {
  const found = arr.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected to contain "${needle}", got: ${JSON.stringify(arr)}`);
  }
}

function assertNotContains(arr: string[], needle: string, msg: string): void {
  const found = arr.some((s: string) => s.includes(needle));
  if (found) {
    throw new Error(`${msg}: expected NOT to contain "${needle}", got: ${JSON.stringify(arr)}`);
  }
}

// ============================================================================
// Tests
// ============================================================================

console.log('Handoff Schema Blueprint-Variant Validation Tests');
console.log('==================================================');
console.log('');

console.log('Blueprint variant enforcement:');

test('blueprint-mode + local-business-website + missing composition_maps_path â†’ error', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'dev',
    objective: 'Build the website',
    inputs: {
      output_path: '.spec/dev/deliverables/',
      // Provide some required inputs but omit composition_maps_path
      component_library_path: '.spec/design/deliverables/component-library/',
      writer_content_path: '.spec/writing/deliverables/',
      analytics_config_path: '.spec/arch/deliverables/analytics-config.yaml'
    },
    outputs: {
      log_path: '.spec/dev/logs/dev-build-astro/test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertContains(result.errors, 'composition_maps_path', 'Should error on missing composition_maps_path');
});

test('blueprint-mode + local-business-website + all variant inputs â†’ no missing-required errors', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'dev',
    objective: 'Build the website',
    inputs: {
      output_path: '.spec/dev/deliverables/',
      component_library_path: '.spec/design/deliverables/component-library/',
      composition_maps_path: '.spec/design/deliverables/composition-maps/',
      writer_content_path: '.spec/writing/deliverables/',
      analytics_config_path: '.spec/arch/deliverables/analytics-config.yaml'
    },
    outputs: {
      log_path: '.spec/dev/logs/dev-build-astro/test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  // Path-not-found errors are expected (fake paths), but "Missing required input" errors should not appear
  assertNotContains(result.errors, 'Missing required input: composition_maps_path',
    'Should NOT have missing-required error when composition_maps_path provided');
});

console.log('');
console.log('Missing blueprint warning:');

test('blueprint-mode + no blueprint field + variant with blueprint condition â†’ warning', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'blueprint',
    // No blueprint field
    phase: 'dev',
    objective: 'Build the website',
    inputs: {
      output_path: '.spec/dev/deliverables/'
    },
    outputs: {
      log_path: '.spec/dev/logs/dev-build-astro/test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertContains(result.warnings, 'Blueprint field missing', 'Should warn about missing blueprint for variant evaluation');
});

test('direct-mode + no blueprint field â†’ no blueprint warning', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'direct',
    objective: 'Build something',
    inputs: {
      output_path: '.spec/dev/deliverables/'
    },
    outputs: {
      log_path: '.spec/dev/logs/dev-build-astro/test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertNotContains(result.warnings, 'Blueprint field missing', 'Direct mode should NOT trigger blueprint warning');
});

test('blueprint-mode + blueprint present â†’ no blueprint warning', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'dev',
    objective: 'Build the website',
    inputs: {
      output_path: '.spec/dev/deliverables/',
      component_library_path: '.spec/design/deliverables/component-library/',
      composition_maps_path: '.spec/design/deliverables/composition-maps/',
      writer_content_path: '.spec/writing/deliverables/',
      analytics_config_path: '.spec/arch/deliverables/analytics-config.yaml'
    },
    outputs: {
      log_path: '.spec/dev/logs/dev-build-astro/test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertNotContains(result.warnings, 'Blueprint field missing', 'Should NOT warn when blueprint is present');
});

finish();
