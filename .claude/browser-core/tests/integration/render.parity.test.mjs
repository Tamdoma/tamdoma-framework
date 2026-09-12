import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { renderHtml, resolveChromeBinary } from '../../scripts/render.mjs';

let harness = null;
try {
  harness = await import('../helpers/render-harness.mjs');
} catch (err) {
  if (!(err instanceof Error && err.message.includes('Unable to locate parity fixtures'))) {
    throw err;
  }
  test('CDP parity fixtures stay within committed tolerances', (t) => {
    t.skip('parity fixtures not present in this checkout');
  });
}
const it = harness === null ? () => {} : test;
const {
  PARITY_ROOT,
  withParityServer,
  listParityFixtures,
  loadParityFixture,
  compareImageBuffers,
  readImageSize,
} = harness ?? {};

const TOLERANCES = new Map([
  ['html-basic', 0.10],
  ['google-fonts', 0.60],
  ['late-network', 0.15],
  ['css-animation', 0.80],
  ['url-static', 0.10],
  ['fullpage-short', 0.10],
  ['fullpage-long', 0.10],
  ['jpeg-square', 1.50],
  ['dpr3-badge', 0.15],
]);

it('CDP parity fixtures stay within committed tolerances', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  process.env.BROWSER_CORE_QUIET = '1';
  const summary = [];

  await withParityServer(async (baseUrl) => {
    for (const fixtureId of listParityFixtures()) {
      const fixture = loadParityFixture(fixtureId, baseUrl);
      const result = await renderHtml(fixture.source, {
        ...fixture.options,
        sourceKind: fixture.sourceKind,
      });
      const ext = fixture.options.format === 'jpeg' ? 'jpeg' : 'png';
      const actualPath = join(fixture.fixtureDir, `cdp.${ext}`);
      writeFileSync(actualPath, result.buffer);

      const oracleBuffer = readFileSync(join(fixture.fixtureDir, `oracle.${ext}`));
      const comparison = compareImageBuffers(oracleBuffer, result.buffer, fixture.options.format);
      writeFileSync(join(fixture.fixtureDir, 'diff.png'), comparison.diffBuffer);

      const tolerance = TOLERANCES.get(fixtureId);
      assert.notEqual(tolerance, undefined, `missing tolerance for fixture ${fixtureId}`);
      const passed = comparison.percent <= tolerance;
      writeFileSync(join(fixture.fixtureDir, 'result.json'), JSON.stringify({
        passed,
        diffPixels: comparison.diffPixels,
        totalPixels: comparison.totalPixels,
        percent: comparison.percent,
      }, null, 2) + '\n');

      const size = readImageSize(result.buffer, fixture.options.format);
      summary.push({
        fixtureId,
        format: fixture.options.format,
        tolerance,
        percent: comparison.percent,
        width: size.width,
        height: size.height,
        bytes: result.buffer.length,
        passed,
      });
      assert.ok(
        passed,
        `${fixtureId} exceeded tolerance: ${comparison.percent.toFixed(4)}% > ${tolerance}%`
      );
    }
  });

  const lines = [
    '# Render Parity Evidence',
    '',
    'Generated from committed Playwright oracles against the CDP render path on 2026-04-19.',
    '',
    '| Fixture | Format | Size | Bytes | Tolerance | Diff % | Passed |',
    '|---------|--------|------|-------|-----------|--------|--------|',
  ];
  for (const item of summary) {
    lines.push(
      `| ${item.fixtureId} | ${item.format} | ${item.width}x${item.height} | ${item.bytes} | ${item.tolerance.toFixed(2)}% | ${item.percent.toFixed(4)}% | ${item.passed ? 'yes' : 'no'} |`
    );
  }
  writeFileSync(
    join(PARITY_ROOT, '..', 'parity-evidence.md'),
    lines.join('\n') + '\n'
  );
});
