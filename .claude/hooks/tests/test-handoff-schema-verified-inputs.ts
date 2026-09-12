#!/usr/bin/env bun
/**
 * Handoff Schema verified_inputs Enforcement Tests
 *
 * Tests the verified_inputs field enforcement for path and deliverable-sourced inputs:
 * - Backward compat: missing verified_inputs â†’ no enforcement
 * - Path enforcement: required path inputs must be listed
 * - Deliverable enforcement: source: deliverable inputs must be listed
 * - Optional deliverable: only enforced when present in inputs
 * - Warnings: verified key not in inputs
 * - Structural: not array, empty string
 * - Manifest structure: source: deliverable valid, source: invalid rejected
 * - Null manifest: only structural checks
 *
 * Uses exported validateVerifiedInputs and validateManifestStructure directly
 * with synthetic manifests (no registry mocking needed).
 */

import * as fs from 'fs';
import * as path from 'path';
import { repoRoot, rootSpecPath } from '../infrastructure/paths';
import type { HandoffObject } from '../types/contracts';

const { validateHandoffSchema, validateVerifiedInputs, validateManifestStructure } = require('../validation/validate-handoff-schema');

import { test, finish } from './harness/test-harness';
import { assertEqual, assertTrue } from './harness/asserts';

function assertContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

function assertNotContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (found) {
    throw new Error(`${msg}: expected NOT to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

// ============================================================================
// Synthetic Manifests
// ============================================================================

// Manifest with path + deliverable entries (mimics design-create-mockup)
const MANIFEST_MIXED = {
  required: [
    { key: 'output_path', type: 'path', description: 'Output directory' },
    { key: 'design_system_path', type: 'path', description: 'Design tokens' },
    { key: 'content', type: 'object', source: 'deliverable', description: 'Content object' },
    { key: 'pages', type: 'array', description: 'Page types' }
  ],
  optional: [
    { key: 'wireframes_path', type: 'path', description: 'Wireframes' },
    { key: 'navigation', type: 'object', source: 'deliverable', description: 'Nav structure' },
    { key: 'asset_map', type: 'object', description: 'Asset metadata (not deliverable-sourced)' }
  ]
};

// Manifest with only path entries (no deliverable sources)
const MANIFEST_PATHS_ONLY = {
  required: [
    { key: 'output_path', type: 'path', description: 'Output' },
    { key: 'ia_path', type: 'path', description: 'IA file' }
  ],
  optional: [
    { key: 'brand_assets_path', type: 'path', description: 'Brand assets' }
  ]
};

// Manifest with no verifiable entries
const MANIFEST_NO_PATHS = {
  required: [
    { key: 'target_url', type: 'string', description: 'Target URL' },
    { key: 'enabled', type: 'boolean', description: 'Enabled flag' }
  ]
};

// Manifest with variant entries containing deliverable source
const MANIFEST_WITH_VARIANTS = {
  required: [
    { key: 'output_path', type: 'path', description: 'Output' }
  ],
  optional: [],
  variants: [
    {
      when: { mode: 'blueprint' },
      required: [
        { key: 'variant_content', type: 'object', source: 'deliverable', description: 'Variant content' }
      ]
    }
  ]
};

// ============================================================================
// Tests: Mandatory verified_inputs
// ============================================================================

console.log('Handoff Schema verified_inputs Enforcement Tests');
console.log('=================================================');
console.log('');

console.log('Mandatory verified_inputs:');

test('missing verified_inputs + manifest with verifiable entries â†’ error', () => {
  const h = { skill: 'test-skill', inputs: { output_path: '.spec/out' } } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_MIXED, errors, warnings);
  assertEqual(errors.length, 1, 'Should have 1 error');
  assertContains(errors, 'verified_inputs is required', 'Should require verified_inputs');
});

test('missing verified_inputs + manifest with NO verifiable entries â†’ no enforcement', () => {
  const h = { skill: 'test-skill', inputs: { target_url: 'https://example.com' } } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_NO_PATHS, errors, warnings);
  assertEqual(errors.length, 0, 'Should have no errors â€” no verifiable entries');
  assertEqual(warnings.length, 0, 'Should have no warnings');
});

test('missing verified_inputs + null manifest â†’ no enforcement (backward compat)', () => {
  const h = { skill: 'test-skill', inputs: { output_path: '.spec/out' } } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, null, errors, warnings);
  assertEqual(errors.length, 0, 'Should have no errors with null manifest');
});

test('in-phase produced path must still be listed in verified_inputs', () => {
  // Route resolution needs a blueprint phase carrying route: analysis. Stage a
  // temporary workspace package in the real repo and point the sandbox state at it.
  const workspace = '__verified-inputs-test__';
  const packageDir = path.join(repoRoot(), '.claude', 'workspaces', workspace);
  fs.mkdirSync(path.join(packageDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(packageDir, 'manifest.yaml'),
    `name: ${workspace}\nscope: named\ndefault_artifact_root: ${workspace}/\ndefault_planning_root: .spec/workspaces/${workspace}/\n`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(packageDir, 'blueprints', 'provenance-fixture.md'),
    [
      '---',
      'name: provenance-fixture',
      'version: "1.0.0"',
      'type: blueprint',
      `workspace_package: ${workspace}`,
      'workspace_scope: named',
      `artifact_root: ${workspace}/`,
      `planning_root: .spec/workspaces/${workspace}/`,
      'phases:',
      '  - name: analysis-run',
      '    skill: test-audit-technical-seo',
      '    checkpoint: false',
      '    route: analysis',
      '---',
      ''
    ].join('\n'),
    'utf8'
  );
  const rootStateDir = rootSpecPath('orchestrator');
  fs.mkdirSync(rootStateDir, { recursive: true });
  fs.writeFileSync(path.join(rootStateDir, 'state.md'), `---\nworkspace: ${workspace}\n---\n`, 'utf8');
  const workspaceStateDir = rootSpecPath('workspaces', workspace, 'orchestrator');
  fs.mkdirSync(workspaceStateDir, { recursive: true });
  fs.writeFileSync(
    path.join(workspaceStateDir, 'state.md'),
    '---\nmode: blueprint\nblueprint: provenance-fixture\nphase: analysis-run\n---\n',
    'utf8'
  );

  try {
    const deliverableDir = rootSpecPath('_test-verified-inputs/provenance');
    const manifestPath = rootSpecPath('_test-verified-inputs/manifest.json');
    fs.mkdirSync(deliverableDir, { recursive: true });
    fs.writeFileSync(manifestPath, '{}', 'utf8');
    const h: HandoffObject = {
      $schema: 'handoff-v1',
      id: 'verified-in-phase-provenance',
      skill: 'test-audit-technical-seo',
      mode: 'blueprint',
      blueprint: 'provenance-fixture',
      phase: 'analysis-run',
      inputs: {
        manifest_path: manifestPath,
        site_slug: 'fixture-site',
        deliverable_dir: deliverableDir,
        findings_path: `${deliverableDir}/findings.json`
      },
      outputs: {
        log_path: '.spec/_test-verified-inputs/provenance.log',
        deliverable_dir: deliverableDir
      },
      verified_inputs: ['manifest_path', 'deliverable_dir'],
      user_confirmation: { proceed: true }
    };
    const result = validateHandoffSchema(h, 'test-audit-technical-seo');
    assertContains(result.errors, 'findings_path" is not listed in verified_inputs', 'Matched provenance must not bypass verified-input listing');
    assertNotContains(result.errors, 'findings_path" references non-existent file', 'Fixture must prove the omitted key is a matched in-phase output');
  } finally {
    fs.rmSync(packageDir, { recursive: true, force: true });
  }
});

// ============================================================================
// Tests: Path Enforcement
// ============================================================================

console.log('');
console.log('Path enforcement:');

test('all paths listed â†’ pass', () => {
  const h = {
    skill: 'test-skill',
    inputs: { output_path: '.spec/out', ia_path: '.spec/ia.md' },
    verified_inputs: ['output_path', 'ia_path']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_PATHS_ONLY, errors, warnings);
  assertEqual(errors.length, 0, 'Should have no errors');
});

test('missing required path â†’ error', () => {
  const h = {
    skill: 'test-skill',
    inputs: { output_path: '.spec/out', ia_path: '.spec/ia.md' },
    verified_inputs: ['output_path']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_PATHS_ONLY, errors, warnings);
  assertEqual(errors.length, 1, 'Should have 1 error');
  assertContains(errors, 'ia_path', 'Should mention missing key');
  assertContains(errors, 'Required path', 'Should use "Required path" label');
});

test('non-path types not enforced', () => {
  const h = {
    skill: 'test-skill',
    inputs: { target_url: 'https://example.com', enabled: true },
    verified_inputs: []
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_NO_PATHS, errors, warnings);
  assertEqual(errors.length, 0, 'Should have no errors for non-path types');
});

// ============================================================================
// Tests: Deliverable Enforcement
// ============================================================================

console.log('');
console.log('Deliverable enforcement:');

test('required deliverable listed â†’ pass', () => {
  const h = {
    skill: 'test-skill',
    inputs: {
      output_path: '.spec/out',
      design_system_path: '.spec/ds/tokens.yaml',
      content: { headline: 'Test' },
      pages: ['homepage']
    },
    verified_inputs: ['output_path', 'design_system_path', 'content']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_MIXED, errors, warnings);
  assertEqual(errors.length, 0, 'Should have no errors');
});

test('missing required deliverable â†’ error with "Deliverable-sourced" message', () => {
  const h = {
    skill: 'test-skill',
    inputs: {
      output_path: '.spec/out',
      design_system_path: '.spec/ds/tokens.yaml',
      content: { headline: 'Test' },
      pages: ['homepage']
    },
    verified_inputs: ['output_path', 'design_system_path']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_MIXED, errors, warnings);
  assertEqual(errors.length, 1, 'Should have 1 error');
  assertContains(errors, 'content', 'Should mention content key');
  assertContains(errors, 'Deliverable-sourced', 'Should use "Deliverable-sourced" label');
});

test('non-deliverable object not enforced', () => {
  const h = {
    skill: 'test-skill',
    inputs: {
      output_path: '.spec/out',
      design_system_path: '.spec/ds/tokens.yaml',
      content: { headline: 'Test' },
      pages: ['homepage'],
      asset_map: { hero: { width: 1200 } }
    },
    verified_inputs: ['output_path', 'design_system_path', 'content']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_MIXED, errors, warnings);
  assertEqual(errors.length, 0, 'Should not enforce non-deliverable object (asset_map)');
});

// ============================================================================
// Tests: Optional Deliverable
// ============================================================================

console.log('');
console.log('Optional deliverable:');

test('optional deliverable present but not verified â†’ error', () => {
  const h = {
    skill: 'test-skill',
    inputs: {
      output_path: '.spec/out',
      design_system_path: '.spec/ds/tokens.yaml',
      content: { headline: 'Test' },
      pages: ['homepage'],
      navigation: { items: [{ label: 'Home' }] }
    },
    verified_inputs: ['output_path', 'design_system_path', 'content']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_MIXED, errors, warnings);
  assertEqual(errors.length, 1, 'Should have 1 error for unverified navigation');
  assertContains(errors, 'navigation', 'Should mention navigation');
  assertContains(errors, 'Deliverable-sourced', 'Should use deliverable label');
});

test('optional deliverable absent from inputs â†’ no enforcement', () => {
  const h = {
    skill: 'test-skill',
    inputs: {
      output_path: '.spec/out',
      design_system_path: '.spec/ds/tokens.yaml',
      content: { headline: 'Test' },
      pages: ['homepage']
    },
    verified_inputs: ['output_path', 'design_system_path', 'content']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_MIXED, errors, warnings);
  assertEqual(errors.length, 0, 'Should have no errors when optional deliverable absent');
});

test('optional deliverable present + verified â†’ pass', () => {
  const h = {
    skill: 'test-skill',
    inputs: {
      output_path: '.spec/out',
      design_system_path: '.spec/ds/tokens.yaml',
      content: { headline: 'Test' },
      pages: ['homepage'],
      navigation: { items: [{ label: 'Home' }] }
    },
    verified_inputs: ['output_path', 'design_system_path', 'content', 'navigation']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_MIXED, errors, warnings);
  assertEqual(errors.length, 0, 'Should have no errors when all verified');
});

test('optional path present but not verified â†’ error', () => {
  const h = {
    skill: 'test-skill',
    inputs: {
      output_path: '.spec/out',
      ia_path: '.spec/ia.md',
      brand_assets_path: '.spec/brand/'
    },
    verified_inputs: ['output_path', 'ia_path']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_PATHS_ONLY, errors, warnings);
  assertEqual(errors.length, 1, 'Should have 1 error for unverified optional path');
  assertContains(errors, 'brand_assets_path', 'Should mention brand_assets_path');
});

// ============================================================================
// Tests: Variant Entries
// ============================================================================

console.log('');
console.log('Variant entries:');

test('variant deliverable present but not verified â†’ error', () => {
  const h = {
    skill: 'test-skill',
    inputs: {
      output_path: '.spec/out',
      variant_content: { data: 'test' }
    },
    verified_inputs: ['output_path']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_WITH_VARIANTS, errors, warnings);
  assertEqual(errors.length, 1, 'Should have 1 error for unverified variant deliverable');
  assertContains(errors, 'variant_content', 'Should mention variant_content');
});

test('variant deliverable absent â†’ no enforcement', () => {
  const h = {
    skill: 'test-skill',
    inputs: { output_path: '.spec/out' },
    verified_inputs: ['output_path']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_WITH_VARIANTS, errors, warnings);
  assertEqual(errors.length, 0, 'Should not enforce absent variant entry');
});

// ============================================================================
// Tests: Warnings
// ============================================================================

console.log('');
console.log('Warnings:');

test('verified key not in inputs â†’ warning', () => {
  const h = {
    skill: 'test-skill',
    inputs: { output_path: '.spec/out' },
    verified_inputs: ['output_path', 'nonexistent_key']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_NO_PATHS, errors, warnings);
  assertEqual(warnings.length, 1, 'Should have 1 warning');
  assertContains(warnings, 'nonexistent_key', 'Should mention the unknown key');
});

// ============================================================================
// Tests: Structural Validation
// ============================================================================

console.log('');
console.log('Structural:');

test('verified_inputs not array â†’ error', () => {
  const h = {
    skill: 'test-skill',
    inputs: {},
    verified_inputs: 'not_an_array'
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_NO_PATHS, errors, warnings);
  assertEqual(errors.length, 1, 'Should have 1 error');
  assertContains(errors, 'array', 'Should mention array');
});

test('verified_inputs with empty string â†’ error', () => {
  const h = {
    skill: 'test-skill',
    inputs: {},
    verified_inputs: ['valid_key', '']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, MANIFEST_NO_PATHS, errors, warnings);
  assertEqual(errors.length, 1, 'Should have 1 error');
  assertContains(errors, 'non-empty string', 'Should mention non-empty string');
});

// ============================================================================
// Tests: Manifest Structure (source field)
// ============================================================================

console.log('');
console.log('Manifest structure (source field):');

test('source: deliverable valid in manifest structure', () => {
  const manifest = {
    required: [
      { key: 'content', type: 'object', source: 'deliverable', description: 'Content' }
    ]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertEqual(errors.length, 0, 'Should have no structure errors');
});

test('source: invalid rejected in manifest structure', () => {
  const manifest = {
    required: [
      { key: 'content', type: 'object', source: 'invalid', description: 'Content' }
    ]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertTrue(errors.length > 0, 'Should have structure errors');
  assertContains(errors, 'source', 'Should mention source');
});

test('no source field passes manifest structure (backward compat)', () => {
  const manifest = {
    required: [
      { key: 'content', type: 'object', description: 'Content' }
    ]
  };
  const errors = validateManifestStructure(manifest, 'test-skill');
  assertEqual(errors.length, 0, 'Should have no structure errors');
});

// ============================================================================
// Tests: Null Manifest
// ============================================================================

console.log('');
console.log('Null manifest:');

test('null manifest â†’ only structural checks, no enforcement', () => {
  const h = {
    skill: 'test-skill',
    inputs: { output_path: '.spec/out' },
    verified_inputs: ['output_path']
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, null, errors, warnings);
  assertEqual(errors.length, 0, 'Should have no errors with null manifest');
});

test('null manifest with structural issue â†’ still caught', () => {
  const h = {
    skill: 'test-skill',
    inputs: {},
    verified_inputs: 'bad'
  } as any;
  const errors: string[] = [];
  const warnings: string[] = [];
  validateVerifiedInputs(h, null, errors, warnings);
  assertEqual(errors.length, 1, 'Should catch structural issue even with null manifest');
  assertContains(errors, 'array', 'Should mention array');
});

finish();
