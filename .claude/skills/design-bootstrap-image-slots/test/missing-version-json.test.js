import { strict as assert } from 'node:assert';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { readRequiredLibraryVersions } from './helpers/library-version.mjs';

test('missing shared library version json fails with a file error', async () => {
  const root = path.join(tmpdir(), `image-bootstrap-version-${Date.now()}`);
  await mkdir(path.join(root, '.claude', 'shared', 'logo-templates'), { recursive: true });
  await mkdir(path.join(root, '.claude', 'shared', 'background-patterns'), { recursive: true });
  await writeFile(path.join(root, '.claude', 'shared', 'logo-templates', 'version.json'), '{"version":"1.0.0"}\n');

  await assert.rejects(
    readRequiredLibraryVersions(root),
    {
      code: 'ENOENT'
    }
  );
});
