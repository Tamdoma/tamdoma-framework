import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { backgroundPatterns } from '../../../shared/background-patterns/index.mjs';

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

test('shared library version files are present and pinned', async () => {
  const logo = await readJson('.claude/shared/logo-templates/version.json');
  const background = await readJson('.claude/shared/background-patterns/version.json');
  assert.deepEqual(logo, { version: '1.0.0' });
  assert.deepEqual(background, { version: '1.0.0' });
});

test('manifest schema pins strict top-level contract and defaults', async () => {
  const schema = await readJson('.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json');
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.aspect_tolerance_pct.const, 2);
  assert.equal(schema.properties.dimensions_tolerance_pct.const, 5);
  assert.deepEqual(schema.$defs.slot.properties.slot_id.enum, ['hero', 'inline_1', 'inline_2', 'og_card']);
  assert.ok(schema.$defs.slot.required.includes('drop_path'));
});

test('axis vocabulary preserves planned cardinality floor', async () => {
  const axis = await readJson('.claude/skills/design-bootstrap-image-slots/data/parameter-axis-vocabulary.json');
  assert.equal(Object.keys(axis.logo).length, 5);
  assert.equal(Object.keys(axis.background).length, 4);
  assert.equal(axis.logo.typography_weight.cardinality, 4);
  assert.equal(axis.logo.letterspacing.cardinality, 3);
  assert.equal(axis.background.accent_angle.cardinality, 8);
  assert.deepEqual(axis.composition_variants, [
    'wordmark-stacked',
    'wordmark-inline',
    'roundel-with-monogram',
    'roundel-icon-only'
  ]);
});

test('background weights resolve against the pattern registry and keep the solid band underrepresented', async () => {
  const { weights } = await readJson('.claude/skills/design-bootstrap-image-slots/data/background-pattern-weights.json');
  assert.deepEqual(Object.keys(weights).sort(), Object.keys(backgroundPatterns).sort());
  for (const [family, weight] of Object.entries(weights)) {
    assert.ok(Number.isInteger(weight) && weight > 0, `weight for ${family} must be a positive integer`);
  }
  const values = Object.values(weights);
  assert.equal(weights['solid-with-accent-band'], Math.min(...values), 'solid band must stay the rarest family');
});
