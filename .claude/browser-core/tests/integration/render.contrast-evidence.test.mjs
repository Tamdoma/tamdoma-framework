import { test } from 'node:test';
import assert from 'node:assert/strict';

import { extractTextStyleEvidence, resolveChromeBinary } from '../../scripts/render.mjs';

test('extractTextStyleEvidence applies color-scheme emulation before navigation', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  process.env.BROWSER_CORE_QUIET = '1';
  const source = `<!doctype html><html><head><style>
    body { background: rgb(255, 255, 255); color: rgb(0, 0, 0); }
    @media (prefers-color-scheme: dark) { body { background: rgb(0, 0, 0); color: rgb(255, 255, 255); } }
  </style></head><body><p id="sample">Scheme sample</p><p style="display:none">Hidden</p></body></html>`;
  const result = await extractTextStyleEvidence(source, {
    colorScheme: 'dark',
    waitForFonts: false,
    waitForNetworkIdle: false,
  });
  const sample = result.records.find((record) => record.selector === '#sample');
  assert.ok(sample);
  assert.equal(sample.foreground, 'rgb(255, 255, 255)');
  assert.equal(sample.backgrounds.at(-2)?.color, 'rgb(0, 0, 0)');
  assert.equal(result.records.some((record) => record.excerpt === 'Hidden'), false);
});
