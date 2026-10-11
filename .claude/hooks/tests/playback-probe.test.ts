import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { serveStatic } from '../../skills/_shared/libraries/static-http.mjs';
import {
  activateTab, bcOk, closeBrowser, closePage, evalOnPage, launchIsolatedBrowser,
  navigateTab, openBlankTab, setViewport,
} from '../../skills/_shared/libraries/page-measure.mjs';
import { PAUSE_PERSIST_EXPR, runPlaybackProbe } from '../../skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs';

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

// Pause persistence must observe the page's re-entry response, not just
// viewport geometry: the dock-ledger page's IntersectionObserver fires its
// re-entry callback after scrollIntoView, so the measured window has to
// contain that callback (probe-waits review-B F2; live trace in
// implementation/review-B-persist.log). The wrapper only timestamps VIDEO
// callbacks and forwards them unchanged; the page otherwise runs verbatim.
test('pause persistence observes the page re-entry callback inside the window', async (): Promise<void> => {
  const html: string = readFileSync(path.join(FIXTURES, 'delivery/pages/variant-01-dock-ledger.html'), 'utf8')
    .replace('<head>', '<head><script>(function () {'
      + ' var NativeIO = window.IntersectionObserver;'
      + ' window.__ioCalls = [];'
      + ' window.IntersectionObserver = function (cb, opts) {'
      + '   return new NativeIO(function (entries, o) {'
      + '     entries.forEach(function (e) {'
      + '       if (e.target instanceof HTMLVideoElement) {'
      + '         window.__ioCalls.push({ t: Date.now(), on: e.isIntersecting === true });'
      + '       }'
      + '     });'
      + '     cb.call(this, entries, o);'
      + '   }, opts);'
      + ' };'
      + '})();</script>');
  const root: string = mkdtempSync(path.join(tmpdir(), 'playback-persist-'));
  cpSync(path.join(FIXTURES, 'delivery/assets'), path.join(root, 'assets'), { recursive: true });
  writeFileSync(path.join(root, 'page.html'), html);
  const server = await serveStatic(root, null);
  const browser = await launchIsolatedBrowser();
  try {
    const target: string = await openBlankTab(browser);
    await setViewport(browser, target, 360);
    await navigateTab(browser, target, server.origin + '/page.html');
    // Headless re-hides the tab and a hidden document gets no
    // IntersectionObserver delivery; activate so the page's autoplay
    // handler can run (same note as the probe's scrolled pass).
    await activateTab(browser.port, target);
    // Same Node-side bounded-wait shape as waitForState: short snap evals
    // because one in-page await poll would outrun the eval timeout.
    const snapExpr = '(function () { const v = document.querySelector(' + JSON.stringify(SELECTOR) + ');'
      + ' return JSON.stringify(v ? { found: true, paused: v.paused, t: v.currentTime } : { found: false }); })()';
    const waitFor = async (cond: (s: Record<string, unknown>) => boolean): Promise<Record<string, unknown>> => {
      const t0: number = Date.now();
      let snap: Record<string, unknown> = await evalOnPage(browser, target, snapExpr);
      while (!cond(snap) && Date.now() - t0 < 15000) {
        await new Promise((r) => setTimeout(r, 100));
        snap = await evalOnPage(browser, target, snapExpr);
      }
      return snap;
    };
    const playing = await waitFor((s) => s.paused === false && (s.t as number) > 0);
    expect(playing.paused === false, 'video did not start playing').toBe(true);
    await activateTab(browser.port, target);
    const box = await evalOnPage(browser, target,
      '(function () { var t = document.querySelector("[data-video-toggle=bg-loop]");'
      + ' var r = t.getBoundingClientRect();'
      + ' return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); })()');
    await bcOk(browser.runtimeDir, ['click_xy', target, String(Math.round(box.x)), String(Math.round(box.y))]);
    const paused = await waitFor((s) => s.paused === true);
    expect(paused.paused === true, 'click did not pause the video').toBe(true);
    await activateTab(browser.port, target);
    const out = await evalOnPage(browser, target,
      '(async () => {'
      + ' const t0 = Date.now();'
      + ' const r = await (' + PAUSE_PERSIST_EXPR(SELECTOR) + ');'
      + ' const o = JSON.parse(r);'
      + ' o.exprStart = t0; o.exprEnd = Date.now(); o.calls = window.__ioCalls;'
      + ' return JSON.stringify(o);'
      + '})()');
    await closePage(browser, target);
    expect(out.ran, JSON.stringify(out)).toBe(true);
    expect(out.paused, JSON.stringify(out)).toBe(true);
    // The measured window must contain the page's own scroll-exit and
    // re-entry callbacks: a geometry-only read returns before delivery.
    const calls = out.calls as { t: number; on: boolean }[];
    const inWindow = (c: { t: number; on: boolean }): boolean =>
      c.t >= (out.exprStart as number) && c.t <= (out.exprEnd as number);
    expect(calls.some((c) => c.on === false && inWindow(c)), JSON.stringify(out)).toBe(true);
    expect(calls.some((c) => c.on === true && inWindow(c)), JSON.stringify(out)).toBe(true);
  } finally {
    await closeBrowser(browser);
    await server.close();
    rmSync(root, { recursive: true });
  }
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
