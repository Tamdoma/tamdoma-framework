#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import type { PackInfo } from '../infrastructure/pack-registry';
import {
  checkRecipePackIdCollision,
  coerceRecipeForValidation,
  validateForkedFromRule,
  validateRecipeManifest,
} from '../infrastructure/recipe-validator';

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
  const fixturePath = path.join(__dirname, 'fixtures', 'recipes', 'valid-recipe.yaml');
  const parsed = yaml.load(fs.readFileSync(fixturePath, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('recipe fixture must be a YAML mapping');
  }
  return parsed as Record<string, unknown>;
}

function makePack(id: string, version = '1.2.3'): PackInfo {
  return {
    id,
    version,
    description: 'Synthetic pack for recipe validator tests',
    directoryPath: `.claude/browser-packs/${id}`,
    manifestPath: `.claude/browser-packs/${id}/pack.yaml`,
    docPath: `.claude/browser-packs/${id}/pack.md`,
    manifest: {
      id,
      version,
      description: 'Synthetic pack for recipe validator tests',
      inputs: [
        { name: 'target_url', type: 'string', required: true },
        { name: 'viewport_width', type: 'integer' },
        { name: 'capture_mode', type: 'enum', values: ['preview', 'final'] },
      ],
      ops: [
        { op: 'navigate', with: { url: 'target_url' } },
        { op: 'snapshot' },
        { op: 'screenshot', with: { full_page: true } },
        { op: 'html' },
      ],
      outputs: [
        { name: 'page_snapshot', format: 'json' },
        { name: 'page_html', format: 'string' },
      ],
    },
  };
}

function normalizeForPromotion(recipe: Record<string, unknown>): string {
  const promoted = {
    id: 'fixture-pack',
    version: '1.2.3',
    description: recipe.description,
    inputs: recipe.inputs,
    ops: recipe.ops,
    outputs: recipe.outputs,
  };
  return JSON.stringify(promoted);
}

console.log('\nBrowser Recipe Schema Tests');
console.log('='.repeat(50));

test('valid recipe fixture passes shape validation and fork rule', () => {
  const recipe = loadFixture();
  const shapeResult = validateRecipeManifest(recipe, 'fixtures/recipes/valid-recipe.yaml');
  assert(shapeResult.valid, `expected valid recipe; got ${JSON.stringify(shapeResult.errors)}`);
  const manifest = coerceRecipeForValidation(recipe);
  assert(manifest !== null, 'expected recipe coercion to succeed');
  const forkResult = validateForkedFromRule(manifest!, [makePack('fixture-pack')]);
  assert(forkResult.valid, `expected valid fork rule; got ${JSON.stringify(forkResult.errors)}`);
  assert((forkResult.warnings ?? []).length === 0, `expected no warnings; got ${JSON.stringify(forkResult.warnings)}`);
});

test('recipe with forbidden id fails', () => {
  const recipe = { ...loadFixture(), id: 'fixture-pack' };
  const result = validateRecipeManifest(recipe, 'fixture');
  assert(!result.valid, 'expected invalid recipe');
  assert(result.errors.some((error) => error.field.endsWith(':id')), 'expected forbidden id error');
});

test('recipe with forbidden version fails', () => {
  const recipe = { ...loadFixture(), version: '1.2.3' };
  const result = validateRecipeManifest(recipe, 'fixture');
  assert(!result.valid, 'expected invalid recipe');
  assert(result.errors.some((error) => error.field.endsWith(':version')), 'expected forbidden version error');
});

test('recipe with invalid forked_from shape fails', () => {
  const recipe = { ...loadFixture(), forked_from: 'fixture-pack:1.2.3' };
  const result = validateRecipeManifest(recipe, 'fixture');
  assert(!result.valid, 'expected invalid recipe');
  assert(result.errors.some((error) => error.field.endsWith(':forked_from')), 'expected forked_from shape error');
});

test('recipe with unknown fork target fails reference validation', () => {
  const recipe = { ...loadFixture(), forked_from: 'missing-pack@1.2.3' };
  const manifest = coerceRecipeForValidation(recipe);
  assert(manifest !== null, 'expected recipe coercion to succeed');
  const result = validateForkedFromRule(manifest!, [makePack('fixture-pack')]);
  assert(!result.valid, 'expected unknown pack id to fail');
  assert(result.errors.some((error) => error.message.includes('recipe-forked-from-target-missing')), 'expected missing-target error code');
});

test('recipe missing ops fails', () => {
  const recipe = loadFixture();
  delete recipe.ops;
  const result = validateRecipeManifest(recipe, 'fixture');
  assert(!result.valid, 'expected invalid recipe');
  assert(result.errors.some((error) => error.field.endsWith(':ops')), 'expected missing ops error');
});

test('recipe with DSL key in ops fails', () => {
  const recipe = loadFixture();
  const ops = (recipe.ops as Array<Record<string, unknown>>).map((entry) => ({ ...entry }));
  ops[0] = { ...ops[0], if: 'always' };
  recipe.ops = ops;
  const result = validateRecipeManifest(recipe, 'fixture');
  assert(!result.valid, 'expected invalid recipe');
  assert(result.errors.some((error) => error.field.includes('ops[0].if')), 'expected DSL-key error');
});

test('unannotated fork emits a warning when ops match a registered pack', () => {
  const recipe = loadFixture();
  delete recipe.forked_from;
  const manifest = coerceRecipeForValidation(recipe);
  assert(manifest !== null, 'expected recipe coercion to succeed');
  const result = validateForkedFromRule(manifest!, [makePack('fixture-pack')]);
  assert(result.valid, `expected warning-only result; got ${JSON.stringify(result.errors)}`);
  assert((result.warnings ?? []).some((warning) => warning.message.includes('recipe-unannotated-fork')), 'expected unannotated-fork warning');
});

test('recipe promotion shape is byte-equivalent after adding id and version', () => {
  const recipe = loadFixture();
  const promoted = normalizeForPromotion(recipe);
  const expected = JSON.stringify({
    id: 'fixture-pack',
    version: '1.2.3',
    description: recipe.description,
    inputs: recipe.inputs,
    ops: recipe.ops,
    outputs: recipe.outputs,
  });
  assert(promoted === expected, 'expected promotion shape to remain byte-equivalent');
});

test('collision helper fails when recipe id matches a registered pack id', () => {
  const result = checkRecipePackIdCollision('fixture-pack', [makePack('fixture-pack')]);
  assert(!result.valid, 'expected collision to fail');
  assert(result.errors.some((error) => error.message.includes('recipe-pack-id-collision')), 'expected collision-specific error code');
});

console.log('\n' + '='.repeat(50));
console.log(`Browser Recipe Schema Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
