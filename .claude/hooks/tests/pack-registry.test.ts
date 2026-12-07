/**
 * Pack Registry Test
 *
 * Doubles as the framework:verify check "every pack.yaml validates":
 * - Unit-level: exercises validateManifest() against synthetic inputs to
 *   lock the pack contract shape (id, version, description, inputs, ops,
 *   outputs; flat ops enum; no extra op keys; output format enum).
 * - Production-level: enumerates every directory under
 *   .claude/browser-packs/ and calls validatePack(id); fails the run if
 *   any real pack is invalid.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import {
  validateManifest,
  validatePack,
  listPackDirectories,
  getPack,
  invalidateCache,
  checkConnectorDocMatchesAdapter,
  checkInvokeBrowserPackDocContract,
} from '../infrastructure/pack-registry';
import {
  CANONICAL_BROWSER_OPS,
  PACK_MANIFEST_BROWSER_OPS,
  RESERVED_INTERCEPTION_OPS,
  SECRET_ENV_NAME_PATTERN,
  isPackSecretEnvReference,
} from '../infrastructure/pack-manifest-shared';
import { expect, test } from 'bun:test';

interface BrowserPackSchemaFile {
  fields?: {
    ops?: {
      item_fields?: {
        op?: {
          values?: string[];
        };
      };
    };
  };
}

function minimalValid() {
  return {
    id: 'sample-pack',
    version: '1.0.0',
    description: 'Sample pack for schema unit tests',
    inputs: [],
    ops: [{ op: 'snapshot', with: { target: 'active' } }],
    outputs: [],
  };
}

// ============================================================================
// Unit-level: validateManifest shape rules
// ============================================================================

test('minimal valid manifest passes', () => {
  const result = validateManifest(minimalValid(), 'test:fixture');
  expect(result.valid, `expected valid; got errors: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('missing id fails', () => {
  const data = minimalValid();
  delete (data as Record<string, unknown>).id;
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.endsWith(':id')), 'expected id error').toBe(true);
});

test('invalid id pattern fails', () => {
  const data = { ...minimalValid(), id: 'Invalid_Id' };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.endsWith(':id')), 'expected id pattern error').toBe(true);
});

test('non-semver version fails', () => {
  const data = { ...minimalValid(), version: '1.0' };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.endsWith(':version')), 'expected version error').toBe(true);
});

test('description over 200 chars fails', () => {
  const data = { ...minimalValid(), description: 'a'.repeat(201) };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.endsWith(':description')), 'expected description length error').toBe(true);
});

test('each valid pack status passes', () => {
  for (const status of ['candidate', 'verified', 'deprecated']) {
    const data = { ...minimalValid(), status };
    const result = validateManifest(data, 'test:fixture');
    expect(result.valid, `status "${status}" should be valid; got ${JSON.stringify(result.errors)}`).toBe(true);
  }
});

test('invalid pack status fails', () => {
  const data = { ...minimalValid(), status: 'trusted' };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.endsWith(':status') && e.message.includes('candidate, verified, deprecated')), `expected status enum error; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('empty ops array fails (min_items 1)', () => {
  const data = { ...minimalValid(), ops: [] };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.endsWith(':ops')), 'expected ops min_items error').toBe(true);
});

test('unknown op name fails', () => {
  const data = { ...minimalValid(), ops: [{ op: 'teleport', with: {} }] };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.includes('ops[0].op')), 'expected op enum error').toBe(true);
});

test('op entry with if: conditional fails (DSL escape blocked)', () => {
  const data = { ...minimalValid(), ops: [{ op: 'snapshot', with: {}, if: 'x' }] };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.includes('ops[0].if')), 'expected extra-key error on `if`').toBe(true);
});

test('op without with: is allowed (with is optional)', () => {
  const data = { ...minimalValid(), ops: [{ op: 'list_tabs' }] };
  const result = validateManifest(data, 'test:fixture');
  expect(result.valid, `expected valid; got: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('output with unknown format fails', () => {
  const data = { ...minimalValid(), outputs: [{ name: 'result', format: 'xml' }] };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.includes('outputs[0].format')), 'expected format enum error').toBe(true);
});

test('output with optional description passes', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result', format: 'file', description: 'screenshot path' }],
  };
  const result = validateManifest(data, 'test:fixture');
  expect(result.valid, `expected valid; got: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('output with unknown key fails (template DSL escape blocked)', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result', format: 'file', path: '{{out_dir}}/r.png' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.includes('outputs[0].path')), `expected extra-key error on 'path'; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('output with non-string description fails', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result', format: 'file', description: 42 }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.includes('outputs[0].description')), `expected description-type error; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('output name with template syntax fails pattern check', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result_${variant}', format: 'file' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.includes('outputs[0].name')), `expected name-pattern error; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('input with unknown type fails', () => {
  const data = { ...minimalValid(), inputs: [{ name: 'x', type: 'float' }] };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.field.includes('inputs[0].type')), 'expected type enum error').toBe(true);
});

test('all canonical ops are accepted', () => {
  for (const op of CANONICAL_BROWSER_OPS) {
    const data = { ...minimalValid(), ops: [{ op, with: {} }] };
    const result = validateManifest(data, 'test:fixture');
    expect(result.valid, `op "${op}" should be valid; errors: ${JSON.stringify(result.errors)}`).toBe(true);
  }
});

test('declared input reference inside with passes', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'query', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { input: 'query' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  expect(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('undeclared input reference inside with fails', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'query', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { input: 'qeury' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.message === 'unknown input reference "qeury"'), `expected unknown-input-reference error; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('network_mutation contract declaration without reserved ops passes at candidate status', () => {
  const data = {
    ...minimalValid(),
    network_mutation: true,
    mutation_modes: ['block'],
    scope: [{ scheme: 'https', host: 'api.example.com', path_prefix: '/v1/' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(result.valid, `expected valid declaration-only interception contract; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('reserved interception ops reject while the allowlist is empty', () => {
  for (const op of RESERVED_INTERCEPTION_OPS) {
    const data = {
      ...minimalValid(),
      network_mutation: true,
      mutation_modes: ['intercept'],
      scope: [{ scheme: 'https', host: 'api.example.com', path_prefix: '/v1/' }],
      ops: [{ op, with: {} }],
    };
    const result = validateManifest(data as unknown, 'test:fixture');
    expect(!result.valid, `expected reserved op "${op}" to reject while allowlist is empty`).toBe(true);
    expect(result.errors.some((error) => error.message.includes(`reserved interception op "${op}" is not activated; allowlisted ops: none`)), `expected deterministic reserved-op rejection for "${op}"; got ${JSON.stringify(result.errors)}`).toBe(true);
  }
});

test('reserved interception ops require network_mutation literal true', () => {
  const data = {
    ...minimalValid(),
    mutation_modes: ['block'],
    scope: [{ scheme: 'https', host: 'api.example.com', path_prefix: '/v1/' }],
    ops: [{ op: 'block_request', with: {} }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':network_mutation')), `expected network_mutation error; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('network_mutation requires a non-empty mutation_modes list', () => {
  const data = {
    ...minimalValid(),
    network_mutation: true,
    mutation_modes: [],
    scope: [{ scheme: 'https', host: 'api.example.com', path_prefix: '/v1/' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':mutation_modes')), `expected mutation_modes error; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('network_mutation rejects wildcard hosts and path prefixes', () => {
  const data = {
    ...minimalValid(),
    network_mutation: true,
    mutation_modes: ['block'],
    scope: [{ scheme: 'https', host: '*.example.com', path_prefix: '/**' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith('.host') && error.message.includes('wildcard hosts')), `expected wildcard-host rejection; got ${JSON.stringify(result.errors)}`).toBe(true);
  expect(result.errors.some((error) => error.field.endsWith('.path_prefix') && error.message.includes('wildcard path prefixes')), `expected wildcard-path rejection; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('interception-capable packs cannot self-declare verified status', () => {
  const data = {
    ...minimalValid(),
    status: 'verified',
    network_mutation: true,
    mutation_modes: ['block'],
    scope: [{ scheme: 'https', host: 'api.example.com', path_prefix: '/v1/' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':status') && error.message.includes('must remain at status "candidate"')), `expected interception status guard; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('valid secret_env string form is recognized by the shared guard', () => {
  expect(isPackSecretEnvReference({ secret_env: 'SITE_PASSWORD' }), 'expected valid secret_env reference').toBe(true);
});

test('secret_env string binding is rejected on all ops while allowlist is empty', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'type', with: { text: { secret_env: 'SITE_PASSWORD' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.message.includes('{ secret_env } binding is not permitted on op field "type.text"; allowlisted fields: none')), `expected empty-allowlist rejection; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('secret_env string binding rejects lowercase env names', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'type', with: { text: { secret_env: 'site_password' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.message.includes('{ secret_env } binding must be { secret_env: "<UPPER_SNAKE>" }')), `expected invalid-shape rejection; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('secret_env string binding rejects extra keys instead of passing through as a literal', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'type', with: { text: { secret_env: 'SITE_PASSWORD', extra: true } } }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.message.includes('{ secret_env } binding must be { secret_env: "<UPPER_SNAKE>" }')), `expected invalid-shape rejection; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('secret_env input indirection is structurally valid but rejected while allowlist is empty', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'env_name', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { secret_env: { input: 'env_name' } } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.message.includes('{ secret_env } binding is not permitted on op field "type.text"; allowlisted fields: none')), `expected empty-allowlist rejection; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('secret_env input indirection still validates referenced input existence', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'env_name', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { secret_env: { input: 'missing_env_name' } } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  expect(!result.valid, 'expected invalid').toBe(true);
  expect(result.errors.some(e => e.message === 'unknown input reference "missing_env_name"'), `expected unknown-input-reference error; got ${JSON.stringify(result.errors)}`).toBe(true);
});

// ============================================================================
// Production-level: validate every real pack under .claude/browser-packs/
// ============================================================================

const entries = listPackDirectories();
for (const entry of entries) {
  test(`validatePack("${entry.id}")`, () => {
    const result = validatePack(entry.id);
    if (!result.valid) {
      const detail = result.errors.map(e => `\n      - ${e.field}: ${e.message}`).join('');
      throw new Error(`pack invalid:${detail}`);
    }
  });
}
