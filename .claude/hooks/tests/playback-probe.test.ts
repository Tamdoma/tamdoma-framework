import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { serveStatic } from '../../skills/_shared/libraries/static-http.mjs';
import { closeBrowser, launchIsolatedBrowser } from '../../skills/_shared/libraries/page-measure.mjs';
import { runPlaybackProbe } from '../../skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs';

const FIXTURES: string = path.join(import.meta.dir, 'fixtures/mockup-video');
const SELECTOR: string = 'video[data-use-id="bg-loop"]';

interface ProbeCase { source: string; artifact: string }

async function withProbeSite(
  cases: readonly ProbeCase[],
  run: (probe: (entry: ProbeCase) => Promise<Record<string, unknown>>) => Promise<void>,
): Promise<void> {
  const root: string = mkdtempSync(path.join(tmpdir(), 'playback-control-'));
  cpSync(path.join(FIXTURES, 'delivery/assets'), path.join(root, 'assets'), { recursive: true });
  for (const entry of cases) {
    writeFileSync(path.join(root, entry.artifact), readFileSync(path.join(FIXTURES, entry.source)));
  }
  const server = await serveStatic(root, null);
  const browser = await launchIsolatedBrowser();
  try {
    await run(async (entry: ProbeCase) => {
      const map = {
        schema: 'playback-probe-map-v1',
        artifact: { path: entry.artifact, sha256: createHash('sha256').update(readFileSync(path.join(root, entry.artifact))).digest('hex') },
        items: [{ id: 'bg-loop', use_id: 'bg-loop', role: 'background', selector: SELECTOR }]
      };
      return await runPlaybackProbe(browser, server.origin + '/' + entry.artifact, map, server.requests) as Record<string, unknown>;
    });
  } finally {
    await closeBrowser(browser);
    await server.close();
    rmSync(root, { recursive: true });
  }
}

// Every 'unknown' leaf in the record carries a sibling reason field, and the
// item records its elapsed bounded-wait time (probe-waits criterion 4).
function expectUnknownsReasoned(item: Record<string, unknown>, message: string): void {
  expect(typeof item.wait_ms === 'number' && (item.wait_ms as number) >= 0, message).toBe(true);
  const walk = (node: Record<string, unknown>): void => {
    for (const [key, value] of Object.entries(node)) {
      if (value === 'unknown') {
        const reasonKey = key === 'status' ? 'status_reason' : key + '_reason';
        expect(typeof node[reasonKey] === 'string' && (node[reasonKey] as string).length > 0,
          message + ' — ' + reasonKey + ' for unknown ' + key).toBe(true);
      } else if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        walk(value as Record<string, unknown>);
      }
    }
  };
  walk(item);
}

test('real recorded background controls must be reachable to prove visitor pause', async (): Promise<void> => {
  const cases: readonly (ProbeCase & { expected: boolean })[] = [
    { source: 'regressions/variant-01-hidden-toggle.html', artifact: 'variant-01-hidden.html', expected: false },
    { source: 'delivery/pages/variant-01-dock-ledger.html', artifact: 'variant-01-visible.html', expected: true }
  ];
  await withProbeSite(cases, async (probe) => {
    for (const entry of cases) {
      const record = await probe(entry);
      const item = (record.items as Record<string, unknown>[])[0];
      expect(item.paused_persists, JSON.stringify(record)).toBe(entry.expected);
      expectUnknownsReasoned(item, entry.source + ' ' + JSON.stringify(record));
    }
  });
}, { timeout: 120000 });

test('autoplay rejection records the reason instead of passing the toggle proof', async (): Promise<void> => {
  const entry: ProbeCase = { source: 'regressions/variant-01-autoplay-rejected.html', artifact: 'variant-01-rejected.html' };
  await withProbeSite([entry], async (probe) => {
    const record = await probe(entry);
    const item = (record.items as Record<string, unknown>[])[0];
    expect(item.autoplayed_on_screen, JSON.stringify(record)).toBe(false);
    expect(item.autoplayed_on_screen_reason, JSON.stringify(record)).toBe('play_rejected');
    expect(item.autoplay_denied, JSON.stringify(record)).toBe(true);
    expect(item.paused_persists, JSON.stringify(record)).toBe(false);
    expect(item.paused_persists_reason, JSON.stringify(record)).toBe('video_never_playing');
    expectUnknownsReasoned(item, JSON.stringify(record));
  });
}, { timeout: 120000 });

test('a page with no matching video records unknown with a reason and wait time', async (): Promise<void> => {
  const entry: ProbeCase = { source: 'regressions/variant-01-no-video.html', artifact: 'variant-01-novideo.html' };
  await withProbeSite([entry], async (probe) => {
    const record = await probe(entry);
    const item = (record.items as Record<string, unknown>[])[0];
    expect(item.status, JSON.stringify(record)).toBe('unknown');
    expect(item.status_reason, JSON.stringify(record)).toBe('no_video_element');
    expect(typeof item.reason === 'string' && (item.reason as string).length > 0, JSON.stringify(record)).toBe(true);
    expectUnknownsReasoned(item, JSON.stringify(record));
  });
}, { timeout: 120000 });
