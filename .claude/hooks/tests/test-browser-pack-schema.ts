#!/usr/bin/env bun
/**
 * Browser Pack Schema Validation Test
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

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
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

console.log('\nBrowser Pack Schema Tests');
console.log('='.repeat(50));

// ============================================================================
// Unit-level: validateManifest shape rules
// ============================================================================

console.log('\nvalidateManifest (unit):');

test('minimal valid manifest passes', () => {
  const result = validateManifest(minimalValid(), 'test:fixture');
  assert(result.valid, `expected valid; got errors: ${JSON.stringify(result.errors)}`);
});

test('missing id fails', () => {
  const data = minimalValid();
  delete (data as Record<string, unknown>).id;
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.endsWith(':id')), 'expected id error');
});

test('invalid id pattern fails', () => {
  const data = { ...minimalValid(), id: 'Invalid_Id' };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.endsWith(':id')), 'expected id pattern error');
});

test('non-semver version fails', () => {
  const data = { ...minimalValid(), version: '1.0' };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.endsWith(':version')), 'expected version error');
});

test('description over 200 chars fails', () => {
  const data = { ...minimalValid(), description: 'a'.repeat(201) };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.endsWith(':description')), 'expected description length error');
});

test('omitted status defaults to candidate during pack round-trip coercion', () => {
  const result = validateManifest(minimalValid(), 'test:fixture');
  assert(result.valid, `expected valid; got errors: ${JSON.stringify(result.errors)}`);
});

test('each valid pack status passes', () => {
  for (const status of ['candidate', 'verified', 'deprecated']) {
    const data = { ...minimalValid(), status };
    const result = validateManifest(data, 'test:fixture');
    assert(result.valid, `status "${status}" should be valid; got ${JSON.stringify(result.errors)}`);
  }
});

test('invalid pack status fails', () => {
  const data = { ...minimalValid(), status: 'trusted' };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.field.endsWith(':status') && e.message.includes('candidate, verified, deprecated')),
    `expected status enum error; got ${JSON.stringify(result.errors)}`
  );
});

test('empty ops array fails (min_items 1)', () => {
  const data = { ...minimalValid(), ops: [] };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.endsWith(':ops')), 'expected ops min_items error');
});

test('unknown op name fails', () => {
  const data = { ...minimalValid(), ops: [{ op: 'teleport', with: {} }] };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.includes('ops[0].op')), 'expected op enum error');
});

test('op entry with if: conditional fails (DSL escape blocked)', () => {
  const data = { ...minimalValid(), ops: [{ op: 'snapshot', with: {}, if: 'x' }] };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.includes('ops[0].if')), 'expected extra-key error on `if`');
});

test('op entry with loop: fails (DSL escape blocked)', () => {
  const data = { ...minimalValid(), ops: [{ op: 'snapshot', with: {}, loop: 3 }] };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.includes('ops[0].loop')), 'expected extra-key error on `loop`');
});

test('op entry with retry: fails', () => {
  const data = { ...minimalValid(), ops: [{ op: 'snapshot', with: {}, retry: true }] };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.includes('ops[0].retry')), 'expected extra-key error on `retry`');
});

test('op entry with wait: fails', () => {
  const data = { ...minimalValid(), ops: [{ op: 'snapshot', with: {}, wait: 1000 }] };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
});

test('op entry with assert: fails', () => {
  const data = { ...minimalValid(), ops: [{ op: 'snapshot', with: {}, assert: 'ok' }] };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
});

test('op without with: is allowed (with is optional)', () => {
  const data = { ...minimalValid(), ops: [{ op: 'list_tabs' }] };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got: ${JSON.stringify(result.errors)}`);
});

test('output with unknown format fails', () => {
  const data = { ...minimalValid(), outputs: [{ name: 'result', format: 'xml' }] };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.includes('outputs[0].format')), 'expected format enum error');
});

test('output with valid format passes', () => {
  const data = { ...minimalValid(), outputs: [{ name: 'result', format: 'file' }] };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got: ${JSON.stringify(result.errors)}`);
});

test('output with optional description passes', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result', format: 'file', description: 'screenshot path' }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got: ${JSON.stringify(result.errors)}`);
});

test('output with unknown key fails (template DSL escape blocked)', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result', format: 'file', path: '{{out_dir}}/r.png' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.field.includes('outputs[0].path')),
    `expected extra-key error on 'path'; got ${JSON.stringify(result.errors)}`
  );
});

test('output with template: key fails', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result', format: 'file', template: '{{x}}' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.field.includes('outputs[0].template')),
    `expected extra-key error on 'template'; got ${JSON.stringify(result.errors)}`
  );
});

test('output with resolver: key fails', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result', format: 'file', resolver: 'jq' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.field.includes('outputs[0].resolver')),
    `expected extra-key error on 'resolver'; got ${JSON.stringify(result.errors)}`
  );
});

test('output with non-string description fails', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result', format: 'file', description: 42 }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.field.includes('outputs[0].description')),
    `expected description-type error; got ${JSON.stringify(result.errors)}`
  );
});

test('output name with template syntax fails pattern check', () => {
  const data = {
    ...minimalValid(),
    outputs: [{ name: 'result_${variant}', format: 'file' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.field.includes('outputs[0].name')),
    `expected name-pattern error; got ${JSON.stringify(result.errors)}`
  );
});

test('input with unknown type fails', () => {
  const data = { ...minimalValid(), inputs: [{ name: 'x', type: 'float' }] };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.includes('inputs[0].type')), 'expected type enum error');
});

test('all canonical ops are accepted', () => {
  for (const op of CANONICAL_BROWSER_OPS) {
    const data = { ...minimalValid(), ops: [{ op, with: {} }] };
    const result = validateManifest(data, 'test:fixture');
    assert(result.valid, `op "${op}" should be valid; errors: ${JSON.stringify(result.errors)}`);
  }
});

test('declared input reference inside with passes', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'query', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { input: 'query' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('undeclared input reference inside with fails', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'query', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { input: 'qeury' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.message === 'unknown input reference "qeury"'),
    `expected unknown-input-reference error; got ${JSON.stringify(result.errors)}`
  );
});

test('network_mutation contract declaration without reserved ops passes at candidate status', () => {
  const data = {
    ...minimalValid(),
    network_mutation: true,
    mutation_modes: ['block'],
    scope: [{ scheme: 'https', host: 'api.example.com', path_prefix: '/v1/' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(result.valid, `expected valid declaration-only interception contract; got ${JSON.stringify(result.errors)}`);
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
    assert(!result.valid, `expected reserved op "${op}" to reject while allowlist is empty`);
    assert(
      result.errors.some((error) => error.message.includes(`reserved interception op "${op}" is not activated; allowlisted ops: none`)),
      `expected deterministic reserved-op rejection for "${op}"; got ${JSON.stringify(result.errors)}`
    );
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
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some((error) => error.field.endsWith(':network_mutation')),
    `expected network_mutation error; got ${JSON.stringify(result.errors)}`
  );
});

test('network_mutation requires a non-empty mutation_modes list', () => {
  const data = {
    ...minimalValid(),
    network_mutation: true,
    mutation_modes: [],
    scope: [{ scheme: 'https', host: 'api.example.com', path_prefix: '/v1/' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some((error) => error.field.endsWith(':mutation_modes')),
    `expected mutation_modes error; got ${JSON.stringify(result.errors)}`
  );
});

test('network_mutation rejects wildcard hosts and path prefixes', () => {
  const data = {
    ...minimalValid(),
    network_mutation: true,
    mutation_modes: ['block'],
    scope: [{ scheme: 'https', host: '*.example.com', path_prefix: '/**' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some((error) => error.field.endsWith('.host') && error.message.includes('wildcard hosts')),
    `expected wildcard-host rejection; got ${JSON.stringify(result.errors)}`
  );
  assert(
    result.errors.some((error) => error.field.endsWith('.path_prefix') && error.message.includes('wildcard path prefixes')),
    `expected wildcard-path rejection; got ${JSON.stringify(result.errors)}`
  );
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
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some((error) => error.field.endsWith(':status') && error.message.includes('must remain at status "candidate"')),
    `expected interception status guard; got ${JSON.stringify(result.errors)}`
  );
});

test('interception-capable packs cannot self-declare deprecated status either', () => {
  const data = {
    ...minimalValid(),
    status: 'deprecated',
    network_mutation: true,
    mutation_modes: ['block'],
    scope: [{ scheme: 'https', host: 'api.example.com', path_prefix: '/v1/' }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some((error) => error.field.endsWith(':status') && error.message.includes('must remain at status "candidate"')),
    `expected interception candidate-only status guard; got ${JSON.stringify(result.errors)}`
  );
});

test('valid secret_env string form is recognized by the shared guard', () => {
  assert(isPackSecretEnvReference({ secret_env: 'SITE_PASSWORD' }), 'expected valid secret_env reference');
});

test('invalid secret_env string form fails the shared guard pattern check', () => {
  assert(!isPackSecretEnvReference({ secret_env: 'site_password' }), 'expected lowercase secret_env name to fail');
  assert(SECRET_ENV_NAME_PATTERN.test('SITE_PASSWORD'), 'expected control pattern to accept uppercase fixture');
});

test('secret_env string binding is rejected on all ops while allowlist is empty', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'type', with: { text: { secret_env: 'SITE_PASSWORD' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.message.includes('{ secret_env } binding is not permitted on op field "type.text"; allowlisted fields: none')),
    `expected empty-allowlist rejection; got ${JSON.stringify(result.errors)}`
  );
});

test('secret_env string binding rejects lowercase env names', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'type', with: { text: { secret_env: 'site_password' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.message.includes('{ secret_env } binding must be { secret_env: "<UPPER_SNAKE>" }')),
    `expected invalid-shape rejection; got ${JSON.stringify(result.errors)}`
  );
});

test('secret_env string binding rejects extra keys instead of passing through as a literal', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'type', with: { text: { secret_env: 'SITE_PASSWORD', extra: true } } }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.message.includes('{ secret_env } binding must be { secret_env: "<UPPER_SNAKE>" }')),
    `expected invalid-shape rejection; got ${JSON.stringify(result.errors)}`
  );
});

test('{ input: "x" } binding remains accepted for non-secret fields', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'x', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { input: 'x' } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('secret_env input indirection is structurally valid but rejected while allowlist is empty', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'env_name', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { secret_env: { input: 'env_name' } } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.message.includes('{ secret_env } binding is not permitted on op field "type.text"; allowlisted fields: none')),
    `expected empty-allowlist rejection; got ${JSON.stringify(result.errors)}`
  );
});

test('secret_env input indirection rejects extra keys instead of passing through as a literal', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'env_name', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { secret_env: { input: 'env_name' }, extra: true } } }],
  };
  const result = validateManifest(data as unknown, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.message.includes('{ secret_env } binding must be { secret_env: "<UPPER_SNAKE>" }')),
    `expected invalid-shape rejection; got ${JSON.stringify(result.errors)}`
  );
});

test('secret_env input indirection still validates referenced input existence', () => {
  const data = {
    ...minimalValid(),
    inputs: [{ name: 'env_name', type: 'string', required: true }],
    ops: [{ op: 'type', with: { text: { secret_env: { input: 'missing_env_name' } } } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(
    result.errors.some(e => e.message === 'unknown input reference "missing_env_name"'),
    `expected unknown-input-reference error; got ${JSON.stringify(result.errors)}`
  );
});

test('set_geolocation is accepted as a canonical op', () => {
  const data = {
    ...minimalValid(),
    inputs: [
      { name: 'latitude', type: 'string', required: true },
      { name: 'longitude', type: 'string', required: true },
    ],
    ops: [{
      op: 'set_geolocation',
      with: {
        latitude: { input: 'latitude' },
        longitude: { input: 'longitude' },
        accuracy: 100,
      },
    }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('press_key is accepted as a canonical op', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'press_key', with: { key: 'Enter', modifiers: ['ctrl', 'shift'] } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('scroll is accepted as a canonical op', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'scroll', with: { selector: '#results' } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('select_option is accepted as a canonical op', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'select_option', with: { selector: 'select[name="city"]', value: 'zagreb' } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('wait_for_selector is accepted as a canonical op', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'wait_for_selector', with: { selector: '#results', state: 'present', timeout_ms: 5000 } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('upload_file is accepted as a canonical op', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'upload_file', with: { selector: 'input[type="file"]', path: 'fixtures/report.pdf' } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('back is accepted as a canonical op', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'back', with: { steps: 2 } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('reload is accepted as a canonical op', () => {
  const data = {
    ...minimalValid(),
    ops: [{ op: 'reload', with: { ignore_cache: true } }],
  };
  const result = validateManifest(data, 'test:fixture');
  assert(result.valid, `expected valid; got ${JSON.stringify(result.errors)}`);
});

test('schema enum contains every declared browser-pack op', () => {
  const yamlPath = path.join(process.cwd(), '.claude', 'schemas', 'browser-pack.schema.yaml');
  const parsed = yaml.load(fs.readFileSync(yamlPath, 'utf8')) as BrowserPackSchemaFile;
  const yamlOps = parsed.fields?.ops?.item_fields?.op?.values;
  const tupleOps = [...PACK_MANIFEST_BROWSER_OPS];
  assert(Array.isArray(yamlOps), `expected fields.ops.item_fields.op.values array in ${yamlPath}`);
  for (const op of tupleOps) {
    assert(
      yamlOps.includes(op),
      `yaml enum is missing declared manifest op ${op}; got ${JSON.stringify(yamlOps)}`
    );
  }
});

test('future non-canonical ops still fail', () => {
  const data = { ...minimalValid(), ops: [{ op: 'set_viewport', with: {} }] };
  const result = validateManifest(data, 'test:fixture');
  assert(!result.valid, 'expected invalid');
  assert(result.errors.some(e => e.field.includes('ops[0].op')), 'expected unknown-op error');
});

test('observe-only network implementation still reads performance resource entries', () => {
  const cdpCorePath = path.join(process.cwd(), '.claude', 'browser-core', 'scripts', 'cdp-core.mjs');
  const content = fs.readFileSync(cdpCorePath, 'utf8');
  assert(
    content.includes("performance.getEntriesByType('resource')"),
    'expected network op to keep using performance resource entries'
  );
});

test('request interception runtime is still absent from cdp-core', () => {
  const cdpCorePath = path.join(process.cwd(), '.claude', 'browser-core', 'scripts', 'cdp-core.mjs');
  const content = fs.readFileSync(cdpCorePath, 'utf8');
  assert(!content.includes('Fetch.enable'), 'did not expect Fetch.enable in contract-only issue');
  assert(!content.includes('Fetch.requestPaused'), 'did not expect Fetch.requestPaused in contract-only issue');
});

console.log('\ndoc parity:');

test('connector doc canonical operations match CANONICAL_BROWSER_OPS', () => {
  const errors = checkConnectorDocMatchesAdapter(process.cwd());
  assert(errors.length === 0, `expected connector doc parity; got ${JSON.stringify(errors)}`);
});

test('invoke/browser-pack doc exists and references pack-registry.ts', () => {
  const errors = checkInvokeBrowserPackDocContract(process.cwd());
  assert(errors.length === 0, `expected invoke/browser-pack contract doc to be valid; got ${JSON.stringify(errors)}`);
});

// ============================================================================
// Fixture round-trip: on-disk pack discovery + lookup + validation
// ============================================================================

const FIXTURE_PACK_ID = 'fixture-round-trip-pack';
const FIXTURE_PACK_DIR = path.join(process.cwd(), '.claude', 'browser-packs', FIXTURE_PACK_ID);
const FIXTURE_PACK_YAML = `id: ${FIXTURE_PACK_ID}
version: "1.0.0"
description: Test-only fixture pack for framework round-trip verification.
inputs:
  - name: target_url
    type: string
    required: true
    description: URL to navigate to before snapshotting.
ops:
  - op: navigate
    with:
      url: target_url
  - op: snapshot
outputs:
  - name: page_snapshot
    format: json
    description: Captured DOM snapshot from the target URL.
`;
const FIXTURE_PACK_MD = `# Fixture Round-Trip Pack\n\nTest-only fixture used by framework verification. Not a production pack.\n`;

function setupFixturePack(): void {
  fs.mkdirSync(FIXTURE_PACK_DIR, { recursive: true });
  fs.writeFileSync(path.join(FIXTURE_PACK_DIR, 'pack.yaml'), FIXTURE_PACK_YAML, 'utf8');
  fs.writeFileSync(path.join(FIXTURE_PACK_DIR, 'pack.md'), FIXTURE_PACK_MD, 'utf8');
  invalidateCache();
}

function teardownFixturePack(): void {
  fs.rmSync(FIXTURE_PACK_DIR, { recursive: true, force: true });
  invalidateCache();
}

console.log('\nfixture pack round-trip (on-disk):');

// Defensive: clear any leaked fixture from a prior aborted run.
teardownFixturePack();

try {
  setupFixturePack();

  test('fixture pack is discovered via listPackDirectories()', () => {
    const entries = listPackDirectories();
    const found = entries.find(e => e.id === FIXTURE_PACK_ID);
    assert(found !== undefined, 'expected fixture pack in listPackDirectories output');
    assert(found!.manifestExists, 'expected pack.yaml to be present');
    assert(found!.docExists, 'expected pack.md to be present');
  });

  test('fixture pack validates via validatePack()', () => {
    const result = validatePack(FIXTURE_PACK_ID);
    if (!result.valid) {
      const detail = result.errors.map(e => `\n      - ${e.field}: ${e.message}`).join('');
      throw new Error(`expected fixture to validate:${detail}`);
    }
  });

  test('fixture pack is retrievable via getPack()', () => {
    const info = getPack(FIXTURE_PACK_ID);
    assert(info !== undefined, 'expected getPack() to return fixture pack info');
    assert(info!.id === FIXTURE_PACK_ID, `id mismatch; got ${info!.id}`);
    assert(info!.version === '1.0.0', `version mismatch; got ${info!.version}`);
    assert(info!.status === 'candidate', `expected default candidate status; got ${info!.status}`);
    assert(info!.manifest.ops.length === 2, `expected 2 ops; got ${info!.manifest.ops.length}`);
    assert(info!.manifest.outputs.length === 1, `expected 1 output; got ${info!.manifest.outputs.length}`);
    assert(info!.manifest.outputs[0].format === 'json', `expected json format; got ${info!.manifest.outputs[0].format}`);
  });
} finally {
  teardownFixturePack();
}

// ============================================================================
// Production-level: validate every real pack under .claude/browser-packs/
// ============================================================================

console.log('\nreal pack directories under .claude/browser-packs/:');

const entries = listPackDirectories();
if (entries.length === 0) {
  console.log('  (no packs authored — nothing to validate; this is expected in a fresh framework)');
} else {
  for (const entry of entries) {
    test(`validatePack("${entry.id}")`, () => {
      const result = validatePack(entry.id);
      if (!result.valid) {
        const detail = result.errors.map(e => `\n      - ${e.field}: ${e.message}`).join('');
        throw new Error(`pack invalid:${detail}`);
      }
    });
  }
}

// ============================================================================
// Summary
// ============================================================================

console.log('\n' + '='.repeat(50));
console.log(`Browser Pack Schema Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
