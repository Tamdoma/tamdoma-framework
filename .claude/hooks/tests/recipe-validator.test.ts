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
import { test, expect } from 'bun:test';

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

test('valid recipe fixture passes shape validation and fork rule', () => {
  const recipe = loadFixture();
  const shapeResult = validateRecipeManifest(recipe, 'fixtures/recipes/valid-recipe.yaml');
  expect(shapeResult.valid, `expected valid recipe; got ${JSON.stringify(shapeResult.errors)}`).toBe(true);
  const manifest = coerceRecipeForValidation(recipe);
  expect(manifest !== null, 'expected recipe coercion to succeed').toBe(true);
  const forkResult = validateForkedFromRule(manifest!, [makePack('fixture-pack')]);
  expect(forkResult.valid, `expected valid fork rule; got ${JSON.stringify(forkResult.errors)}`).toBe(true);
  expect((forkResult.warnings ?? []).length === 0, `expected no warnings; got ${JSON.stringify(forkResult.warnings)}`).toBe(true);
});

test('recipe with forbidden id fails', () => {
  const recipe = { ...loadFixture(), id: 'fixture-pack' };
  const result = validateRecipeManifest(recipe, 'fixture');
  expect(!result.valid, 'expected invalid recipe').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':id')), 'expected forbidden id error').toBe(true);
});

test('recipe with forbidden version fails', () => {
  const recipe = { ...loadFixture(), version: '1.2.3' };
  const result = validateRecipeManifest(recipe, 'fixture');
  expect(!result.valid, 'expected invalid recipe').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':version')), 'expected forbidden version error').toBe(true);
});

test('recipe with invalid forked_from shape fails', () => {
  const recipe = { ...loadFixture(), forked_from: 'fixture-pack:1.2.3' };
  const result = validateRecipeManifest(recipe, 'fixture');
  expect(!result.valid, 'expected invalid recipe').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':forked_from')), 'expected forked_from shape error').toBe(true);
});

test('recipe with unknown fork target fails reference validation', () => {
  const recipe = { ...loadFixture(), forked_from: 'missing-pack@1.2.3' };
  const manifest = coerceRecipeForValidation(recipe);
  expect(manifest !== null, 'expected recipe coercion to succeed').toBe(true);
  const result = validateForkedFromRule(manifest!, [makePack('fixture-pack')]);
  expect(!result.valid, 'expected unknown pack id to fail').toBe(true);
  expect(result.errors.some((error) => error.message.includes('recipe-forked-from-target-missing')), 'expected missing-target error code').toBe(true);
});

test('recipe missing ops fails', () => {
  const recipe = loadFixture();
  delete recipe.ops;
  const result = validateRecipeManifest(recipe, 'fixture');
  expect(!result.valid, 'expected invalid recipe').toBe(true);
  expect(result.errors.some((error) => error.field.endsWith(':ops')), 'expected missing ops error').toBe(true);
});

test('recipe with DSL key in ops fails', () => {
  const recipe = loadFixture();
  const ops = (recipe.ops as Array<Record<string, unknown>>).map((entry) => ({ ...entry }));
  ops[0] = { ...ops[0], if: 'always' };
  recipe.ops = ops;
  const result = validateRecipeManifest(recipe, 'fixture');
  expect(!result.valid, 'expected invalid recipe').toBe(true);
  expect(result.errors.some((error) => error.field.includes('ops[0].if')), 'expected DSL-key error').toBe(true);
});

test('unannotated fork emits a warning when ops match a registered pack', () => {
  const recipe = loadFixture();
  delete recipe.forked_from;
  const manifest = coerceRecipeForValidation(recipe);
  expect(manifest !== null, 'expected recipe coercion to succeed').toBe(true);
  const result = validateForkedFromRule(manifest!, [makePack('fixture-pack')]);
  expect(result.valid, `expected warning-only result; got ${JSON.stringify(result.errors)}`).toBe(true);
  expect((result.warnings ?? []).some((warning) => warning.message.includes('recipe-unannotated-fork')), 'expected unannotated-fork warning').toBe(true);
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
  expect(promoted === expected, 'expected promotion shape to remain byte-equivalent').toBe(true);
});

test('collision helper fails when recipe id matches a registered pack id', () => {
  const result = checkRecipePackIdCollision('fixture-pack', [makePack('fixture-pack')]);
  expect(!result.valid, 'expected collision to fail').toBe(true);
  expect(result.errors.some((error) => error.message.includes('recipe-pack-id-collision')), 'expected collision-specific error code').toBe(true);
});

test('duplicate recipe pack id fails with the stable error code', () => {
  const result = checkRecipePackIdCollision('foo-bar', [makePack('foo-bar')]);

  expect(!result.valid, 'expected collision to fail').toBeTruthy();
  expect(result.errors.some((error) => error.message.includes('recipe-pack-id-collision')), 'expected collision-specific error code').toBeTruthy();
});
