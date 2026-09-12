import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import type { PackInfo } from '../infrastructure/pack-registry';
import { checkOverrideRefIntegrity, validateOverrideManifest } from '../infrastructure/override-validator';
import { test, expect } from 'bun:test';

function loadFixture(): Record<string, unknown> {
  const fixturePath = path.join(__dirname, 'fixtures', 'overrides', 'valid-override.yaml');
  const parsed = yaml.load(fs.readFileSync(fixturePath, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('override fixture must be a YAML mapping');
  }
  return parsed as Record<string, unknown>;
}

function makePack(): PackInfo {
  return {
    id: 'fixture-pack',
    version: '1.2.3',
    description: 'Synthetic pack for override validator tests',
    directoryPath: '.claude/browser-packs/fixture-pack',
    manifestPath: '.claude/browser-packs/fixture-pack/pack.yaml',
    docPath: '.claude/browser-packs/fixture-pack/pack.md',
    manifest: {
      id: 'fixture-pack',
      version: '1.2.3',
      description: 'Synthetic pack for override validator tests',
      inputs: [
        { name: 'target_url', type: 'string', required: true },
        { name: 'viewport_width', type: 'integer' },
        { name: 'full_page', type: 'boolean' },
        { name: 'capture_mode', type: 'enum', values: ['preview', 'final'] },
      ],
      ops: [{ op: 'snapshot' }],
      outputs: [{ name: 'page_snapshot', format: 'json' }],
    },
  };
}

const pack: PackInfo = {
  id: 'fixture-pack',
  version: '1.0.0',
  description: 'Synthetic override integrity fixture',
  directoryPath: '.claude/browser-packs/fixture-pack',
  manifestPath: '.claude/browser-packs/fixture-pack/pack.yaml',
  docPath: '.claude/browser-packs/fixture-pack/pack.md',
  manifest: {
    id: 'fixture-pack',
    version: '1.0.0',
    description: 'Synthetic override integrity fixture',
    inputs: [],
    ops: [{ op: 'snapshot' }],
    outputs: [],
  },
};

test('valid inputs-only override passes', () => {
  const override = loadFixture();
  const pack = makePack();
  const result = validateOverrideManifest(override, 'fixtures/overrides/valid-override.yaml', pack);
  expect(result.valid, `expected valid override; got ${JSON.stringify(result.errors)}`).toBe(true);
});

test('override with forbidden ops fails', () => {
  const override = { ...loadFixture(), ops: [{ op: 'snapshot' }] };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  expect(!result.valid, 'expected invalid override').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':ops')), 'expected forbidden ops error').toBe(true);
});

test('override with forbidden selectors fails', () => {
  const override = { ...loadFixture(), selectors: { hero: '#hero' } };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  expect(!result.valid, 'expected invalid override').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':selectors')), 'expected forbidden selectors error').toBe(true);
});

test('override with forbidden outputs fails', () => {
  const override = { ...loadFixture(), outputs: { page_snapshot: 'x' } };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  expect(!result.valid, 'expected invalid override').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':outputs')), 'expected forbidden outputs error').toBe(true);
});

test('override referencing unregistered pack id fails integrity check', () => {
  const result = checkOverrideRefIntegrity({ pack_id: 'missing-pack' }, [makePack()]);
  expect(!result.valid, 'expected unresolved target to fail').toBe(true);
  expect(result.errors.some((error) => error.message.includes('override-unresolved-target')), 'expected unresolved-target error code').toBe(true);
});

test('override with unknown input key fails', () => {
  const override = loadFixture();
  override.inputs = { ...(override.inputs as Record<string, unknown>), missing_input: 'x' };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  expect(!result.valid, 'expected invalid override').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':inputs.missing_input')), 'expected unknown-input error').toBe(true);
});

test('override with type-mismatched input value fails', () => {
  const override = loadFixture();
  override.inputs = { ...(override.inputs as Record<string, unknown>), viewport_width: '1440' };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  expect(!result.valid, 'expected invalid override').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':inputs.viewport_width')), 'expected type mismatch error').toBe(true);
});

test('unresolved override target fails with the stable error code', () => {
  const result = checkOverrideRefIntegrity({ pack_id: 'missing-pack' }, [pack]);

  expect(!result.valid, 'expected unresolved target to fail').toBeTruthy();
  expect(result.errors.some((error) => error.message.includes('override-unresolved-target')), 'expected unresolved-target error code').toBeTruthy();
});
