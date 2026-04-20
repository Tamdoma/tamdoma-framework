#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { validateRunManifest } from '../infrastructure/run-manifest-validator';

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
  const fixturePath = path.join(__dirname, 'fixtures', 'runs', 'valid-run-manifest.json');
  const parsed = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('run fixture must be a JSON object');
  }
  return parsed as Record<string, unknown>;
}

function loadRunManifest(manifestPath: string): Record<string, unknown> {
  const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`run manifest must be a JSON object: ${manifestPath}`);
  }
  return parsed as Record<string, unknown>;
}

console.log('\nBrowser Run Manifest Schema Tests');
console.log('='.repeat(50));

test('valid run manifest passes', () => {
  const result = validateRunManifest(loadFixture(), 'fixtures/runs/valid-run-manifest.json');
  assert(result.valid, `expected valid run manifest; got ${JSON.stringify(result.errors)}`);
});

test('missing workspace fails', () => {
  const manifest = loadFixture();
  delete manifest.workspace;
  const result = validateRunManifest(manifest, 'fixture');
  assert(!result.valid, 'expected invalid manifest');
  assert(result.errors.some((error) => error.field.endsWith(':workspace')), 'expected workspace error');
});

test('missing phase fails', () => {
  const manifest = loadFixture();
  delete manifest.phase;
  const result = validateRunManifest(manifest, 'fixture');
  assert(!result.valid, 'expected invalid manifest');
  assert(result.errors.some((error) => error.field.endsWith(':phase')), 'expected phase error');
});

test('both pack_id and recipe_id set fails', () => {
  const manifest = { ...loadFixture(), recipe_id: 'fixture-recipe' };
  const result = validateRunManifest(manifest, 'fixture');
  assert(!result.valid, 'expected invalid manifest');
  assert(result.errors.some((error) => error.field.endsWith(':pack_id')), 'expected pack_id exclusivity error');
  assert(result.errors.some((error) => error.field.endsWith(':recipe_id')), 'expected recipe_id exclusivity error');
});

test('malformed timestamp fails', () => {
  const manifest = { ...loadFixture(), started_at: '2026-04-18 10:00:00' };
  const result = validateRunManifest(manifest, 'fixture');
  assert(!result.valid, 'expected invalid manifest');
  assert(result.errors.some((error) => error.field.endsWith(':started_at')), 'expected timestamp error');
});

test('DSL key in ops fails', () => {
  const manifest = loadFixture();
  manifest.ops = [{ op: 'snapshot', if: 'always' }];
  const result = validateRunManifest(manifest, 'fixture');
  assert(!result.valid, 'expected invalid manifest');
  assert(result.errors.some((error) => error.field.includes('ops[0].if')), 'expected DSL-key error');
});

test('committed proving run manifest passes', () => {
  const manifestPath = path.join(
    process.cwd(),
    '.spec',
    'workspaces',
    'pack-promotion-proving',
    'browser-automation',
    'runs',
    '2026-04-19-google-zagreb-serp-01',
    'manifest.json'
  );
  const result = validateRunManifest(
    loadRunManifest(manifestPath),
    '.spec/workspaces/pack-promotion-proving/browser-automation/runs/2026-04-19-google-zagreb-serp-01/manifest.json'
  );
  assert(result.valid, `expected committed proving manifest to validate; got ${JSON.stringify(result.errors)}`);
});

console.log('\n' + '='.repeat(50));
console.log(`Browser Run Manifest Schema Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
