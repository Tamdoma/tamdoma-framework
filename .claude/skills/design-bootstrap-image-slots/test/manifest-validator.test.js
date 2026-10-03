import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import Ajv2020 from 'ajv/dist/2020';

import { loadJsonFixture } from './helpers/fixture-loader.mjs';

const fixtureRoot = '.claude/skills/design-bootstrap-image-slots/test/golden-fixtures';
const schemaPath = '.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json';

const validator = async () => {
  const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
  return new Ajv2020({ allErrors: true, strict: false }).compile(schema);
};

test('image manifest schema accepts the sample golden manifest', async () => {
  const validate = await validator();
  const manifest = await loadJsonFixture(fixtureRoot, 'sample-manifest.json');
  assert.equal(validate(manifest), true, JSON.stringify(validate.errors));
});

test('image manifest schema rejects malformed manifests with named missing fields', async () => {
  const validate = await validator();
  const manifest = {
    _schema_version: '1.0.0',
    stray_field: 'rejected',
    pages: [
      {
        slug: '',
        slots: [
          {
            slot_id: 'bad_slot',
            exif_required: 'kept'
          },
          {
            slot_id: 'og_card',
            exif_required: 'stripped'
          }
        ]
      }
    ]
  };
  assert.equal(validate(manifest), false);
  const missing = validate.errors
    .filter((error) => error.keyword === 'required')
    .map((error) => error.params.missingProperty);
  const fields = ['_library_version', 'site_id', 'persona_id', 'design_system_slug', 'aspect_tolerance_pct', 'dimensions_tolerance_pct', 'drop_path'];
  for (const field of fields) assert.ok(missing.includes(field), `missing required field ${field}`);
  assert.ok(validate.errors.some((error) => error.keyword === 'enum' && error.instancePath.endsWith('/slot_id')));
  assert.ok(validate.errors.some((error) => error.keyword === 'enum' && error.instancePath.endsWith('/exif_required')));
  assert.ok(validate.errors.some((error) => error.keyword === 'additionalProperties' && error.params.additionalProperty === 'stray_field'));
});

test('image manifest schema accepts every advertised slot id', async () => {
  const validate = await validator();
  const manifest = await loadJsonFixture(fixtureRoot, 'sample-manifest.json');
  for (const slotId of ['hero', 'inline_1', 'inline_2', 'og_card']) {
    manifest.pages[0].slots = [{ ...manifest.pages[0].slots[0], slot_id: slotId }];
    assert.equal(validate(manifest), true, `slot ${slotId}: ${JSON.stringify(validate.errors)}`);
  }
});
