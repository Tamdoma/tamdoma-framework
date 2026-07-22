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
  </style></head><body><p id="sample">Scheme sample</p><p style="display:none">Hidden</p><div style="opacity:0"><p id="ancestor-hidden">Ancestor hidden</p></div></body></html>`;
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
  assert.equal(result.records.some((record) => record.selector === '#ancestor-hidden'), false);
});

test('semantic surface utilities bind role colors by surface and scheme', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  process.env.BROWSER_CORE_QUIET = '1';
  const source = `<!doctype html><html><head><style>
    :root {
      --surface-base: #fff; --surface-card: #f5f5f5;
      --surface-base-body: #111; --surface-card-body: #333;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --surface-base: #111; --surface-card: #222;
        --surface-base-body: #fff; --surface-card-body: #ddd;
      }
    }
    @layer utilities {
      .bg-surface-base { background-color: var(--surface-base); --role-body: var(--surface-base-body); }
      .bg-surface-card { background-color: var(--surface-card); --role-body: var(--surface-card-body); }
      .text-role-body { color: var(--role-body); }
    }
  </style></head><body><section class="bg-surface-base"><p id="base" class="text-role-body">Base</p></section><section class="bg-surface-card"><p id="card" class="text-role-body">Card</p></section></body></html>`;
  const options = { waitForFonts: false, waitForNetworkIdle: false };
  const light = await extractTextStyleEvidence(source, { ...options, colorScheme: 'light' });
  const dark = await extractTextStyleEvidence(source, { ...options, colorScheme: 'dark' });
  assert.equal(light.records.find((record) => record.selector === '#base')?.foreground, 'rgb(17, 17, 17)');
  assert.equal(light.records.find((record) => record.selector === '#card')?.foreground, 'rgb(51, 51, 51)');
  assert.equal(dark.records.find((record) => record.selector === '#base')?.foreground, 'rgb(255, 255, 255)');
  assert.equal(dark.records.find((record) => record.selector === '#card')?.foreground, 'rgb(221, 221, 221)');
});

test('extractTextStyleEvidence reports unsupported compositing', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  process.env.BROWSER_CORE_QUIET = '1';
  const source = '<!doctype html><html><body style="background:#000"><p id="blended" style="color:#fff;mix-blend-mode:multiply">Blended</p></body></html>';
  const result = await extractTextStyleEvidence(source, {
    waitForFonts: false,
    waitForNetworkIdle: false,
  });
  assert.equal(
    result.records.find((record) => record.selector === '#blended')?.unresolvedReason,
    'unsupported compositing mix-blend-mode: multiply at #blended'
  );
});
