import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { serveStatic } from '../../skills/_shared/libraries/static-http.mjs';
import { closeBrowser, launchIsolatedBrowser } from '../../skills/_shared/libraries/page-measure.mjs';
import { runPlaybackProbe } from '../../skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs';

test('real recorded background controls must be reachable to prove visitor pause', async (): Promise<void> => {
  const fixtures: string = path.join(import.meta.dir, 'fixtures/mockup-video');
  const root: string = mkdtempSync(path.join(tmpdir(), 'playback-control-'));
  cpSync(path.join(fixtures, 'delivery/assets'), path.join(root, 'assets'), { recursive: true });
  const cases: readonly { source: string; artifact: string; expected: boolean }[] = [
    { source: 'regressions/variant-01-hidden-toggle.html', artifact: 'variant-01-hidden.html', expected: false },
    { source: 'delivery/pages/variant-01-dock-ledger.html', artifact: 'variant-01-visible.html', expected: true }
  ];
  for (const entry of cases) writeFileSync(path.join(root, entry.artifact), readFileSync(path.join(fixtures, entry.source)));
  const server = await serveStatic(root, null);
  const browser = await launchIsolatedBrowser();
  try {
    for (const entry of cases) {
      const map = {
        schema: 'playback-probe-map-v1',
        artifact: { path: entry.artifact, sha256: createHash('sha256').update(readFileSync(path.join(root, entry.artifact))).digest('hex') },
        items: [{ id: 'bg-loop', use_id: 'bg-loop', role: 'background', selector: 'video[data-use-id="bg-loop"]' }]
      };
      const record = await runPlaybackProbe(browser, server.origin + '/' + entry.artifact, map, server.requests);
      expect(record.items[0].paused_persists, entry.source).toBe(entry.expected);
    }
  } finally {
    await closeBrowser(browser);
    await server.close();
    rmSync(root, { recursive: true });
  }
}, { timeout: 120000 });
