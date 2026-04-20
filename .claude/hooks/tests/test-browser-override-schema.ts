#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import type { PackInfo } from '../infrastructure/pack-registry';
import { checkOverrideRefIntegrity, validateOverrideManifest } from '../infrastructure/override-validator';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (error) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(error as Error).message}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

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

console.log('\nBrowser Override Schema Tests');
console.log('='.repeat(50));

test('valid inputs-only override passes', () => {
  const override = loadFixture();
  const pack = makePack();
  const result = validateOverrideManifest(override, 'fixtures/overrides/valid-override.yaml', pack);
  assert(result.valid, `expected valid override; got ${JSON.stringify(result.errors)}`);
});

test('override with forbidden ops fails', () => {
  const override = { ...loadFixture(), ops: [{ op: 'snapshot' }] };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  assert(!result.valid, 'expected invalid override');
  assert(result.errors.some((error) => error.field.endsWith(':ops')), 'expected forbidden ops error');
});

test('override with forbidden selectors fails', () => {
  const override = { ...loadFixture(), selectors: { hero: '#hero' } };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  assert(!result.valid, 'expected invalid override');
  assert(result.errors.some((error) => error.field.endsWith(':selectors')), 'expected forbidden selectors error');
});

test('override with forbidden outputs fails', () => {
  const override = { ...loadFixture(), outputs: { page_snapshot: 'x' } };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  assert(!result.valid, 'expected invalid override');
  assert(result.errors.some((error) => error.field.endsWith(':outputs')), 'expected forbidden outputs error');
});

test('override referencing unregistered pack id fails integrity check', () => {
  const result = checkOverrideRefIntegrity({ pack_id: 'missing-pack' }, [makePack()]);
  assert(!result.valid, 'expected unresolved target to fail');
  assert(result.errors.some((error) => error.message.includes('override-unresolved-target')), 'expected unresolved-target error code');
});

test('override with unknown input key fails', () => {
  const override = loadFixture();
  override.inputs = { ...(override.inputs as Record<string, unknown>), missing_input: 'x' };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  assert(!result.valid, 'expected invalid override');
  assert(result.errors.some((error) => error.field.endsWith(':inputs.missing_input')), 'expected unknown-input error');
});

test('override with type-mismatched input value fails', () => {
  const override = loadFixture();
  override.inputs = { ...(override.inputs as Record<string, unknown>), viewport_width: '1440' };
  const result = validateOverrideManifest(override, 'fixture', makePack());
  assert(!result.valid, 'expected invalid override');
  assert(result.errors.some((error) => error.field.endsWith(':inputs.viewport_width')), 'expected type mismatch error');
});

console.log('\n' + '='.repeat(50));
console.log(`Browser Override Schema Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
