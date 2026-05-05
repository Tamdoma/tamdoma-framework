import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { validateManifestShape } from './helpers/manifest-validator.mjs';
import { loadJsonFixture } from './helpers/fixture-loader.mjs';

const fixtureRoot = '.claude/skills/design-bootstrap-image-slots/test/golden-fixtures';

test('manifest validator accepts the sample golden manifest', async () => {
  const manifest = await loadJsonFixture(fixtureRoot, 'sample-manifest.json');
  assert.deepEqual(validateManifestShape(manifest), []);
});

test('manifest validator rejects malformed manifests with named errors', () => {
  const errors = validateManifestShape({
    _schema_version: '1.0.0',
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
  });

  assert.deepEqual(errors, [
    'MISSING_REQUIRED_FIELD:_library_version',
    'MISSING_REQUIRED_FIELD:site_id',
    'MISSING_REQUIRED_FIELD:persona_id',
    'MISSING_REQUIRED_FIELD:design_system_slug',
    'MISSING_REQUIRED_FIELD:aspect_tolerance_pct',
    'MISSING_REQUIRED_FIELD:dimensions_tolerance_pct',
    'INVALID_PAGE_SLUG:0',
    'INVALID_SLOT_ID:0.0',
    'INVALID_EXIF_REQUIRED:0.0',
    'INVALID_DROP_PATH:0.0',
    'MISSING_TEXT_SAFE_AREA:0.1',
    'INVALID_DROP_PATH:0.1'
  ]);
});
