import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { serveStatic } from '../../../../_shared/libraries/static-http.mjs';
import {
  activateTab, bcOk, closeBrowser, closePage, evalOnPage, launchIsolatedBrowser,
  navigateTab, openBlankTab, preferRealChrome, setViewport,
  type IsolatedBrowser,
} from '../../../../_shared/libraries/page-measure.mjs';
import { PAUSE_AWAY_EXPR, TOGGLE_POINT_EXPR, measurePausePersist, runPlaybackProbe } from './playback-probe.mjs';

const FIXTURES: string = path.join(import.meta.dir, '../../../../../hooks/tests/fixtures/mockup-video');
const SELECTOR: string = 'video[data-use-id="bg-loop"]';

// This is the one real-Chrome lane (codec cases): the browser must be a real
// google-chrome, never the Playwright-managed Chromium other lanes use. When
// no override is preset and no Chrome exists on PATH, CDP_BROWSER_BINARY is
// pointed at a name that cannot exist so the run fails BROWSER_UNAVAILABLE
// naming the binary instead of silently riding the managed Chromium.
if (preferRealChrome() === null && !process.env.CHROME_PATH?.trim()) {
  process.env.CDP_BROWSER_BINARY = 'google-chrome-stable';
}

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
  let browser: IsolatedBrowser | undefined;
  try {
    browser = await launchIsolatedBrowser();
    expect(path.basename(browser.binaryPath), 'codec lane must launch real Chrome').toMatch(/^google-chrome(-stable)?$/);
    expect(browser.binaryPath).toBe((process.env.CDP_BROWSER_BINARY ?? '').trim() || (process.env.CHROME_PATH ?? '').trim());
    await run(async (entry: ProbeCase) => {
      const map = {
        schema: 'playback-probe-map-v1',
        artifact: { path: entry.artifact, sha256: createHash('sha256').update(readFileSync(path.join(root, entry.artifact))).digest('hex') },
        items: [{ id: 'bg-loop', use_id: 'bg-loop', role: 'background', selector: SELECTOR }]
      };
      return await runPlaybackProbe(browser, server.origin + '/' + entry.artifact, map, server.requests) as Record<string, unknown>;
    });
  } finally {
    if (browser) await closeBrowser(browser);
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
}, { timeout: 600000 });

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
  let browser: IsolatedBrowser | undefined;
  try {
    browser = await launchIsolatedBrowser();
    expect(path.basename(browser.binaryPath), 'codec lane must launch real Chrome').toMatch(/^google-chrome(-stable)?$/);
    const target: string = await openBlankTab(browser);
    await setViewport(browser, target, 360);
    await navigateTab(browser, target, server.origin + '/page.html');
    // Headless re-hides the tab between ops and a hidden document gets no
    // IntersectionObserver delivery (same note as the probe's scrolled
    // pass). Poll Node-side: activate, then one instant-condition eval per
    // round with a Node sleep between, under a wall-clock deadline — the
    // probe's waitForState pattern. An in-page wait loop parks inside one
    // Runtime.evaluate while hidden-tab timer throttling starves its
    // setTimeout ticks, blowing the 15 s CDP timeout.
    // tsc does not keep `let` narrowing inside closures; a const captured
    // after launch keeps the poll helpers typed without touching behavior.
    const b: IsolatedBrowser = browser;
    const pagePoll = async (cond: string, scroll = true): Promise<Record<string, unknown>> => {
      const expr = '(() => {'
        + ' const v = document.querySelector(' + JSON.stringify(SELECTOR) + ');'
        + ' if (!v) return JSON.stringify({ hit: false, found: false });'
        + (scroll ? ' v.scrollIntoView({ block: "center" });' : '')
        + ' return JSON.stringify(' + cond + ' ? { hit: true } : { hit: false });'
        + '})()';
      // 15s starved under load ~95 (rep evidence: video never reached
      // playing inside the window); 60s bounds without masking a real stall.
      const deadline: number = Date.now() + 60000;
      while (Date.now() < deadline) {
        await activateTab(b.port, target);
        const r = await evalOnPage(b, target, expr) as Record<string, unknown>;
        if (r.hit === true) return r;
        await new Promise((r2) => setTimeout(r2, 200));
      }
      return { hit: false };
    };
    // Self-synchronize on the page's IO: a tab hidden at load may never
    // get initial intersection entries (rep evidence: 60s poll starved
    // with paused:true), and scrollIntoView on an already-intersecting
    // element emits no event. Scroll out first so the poll's scroll-back
    // produces the entry that calls play().
    await evalOnPage(browser, target, PAUSE_AWAY_EXPR(SELECTOR));
    await activateTab(browser.port, target);
    const playing = await pagePoll('v.paused === false && v.currentTime > 0');
    expect(playing.hit === true, 'video did not start playing').toBe(true);
    // Same reachable-toggle-point logic the probe uses: scroll, viewport
    // clamp, and elementFromPoint containment so the real click lands on
    // the button even when a label span covers its center.
    let point = await evalOnPage(browser, target, TOGGLE_POINT_EXPR('[data-video-toggle="bg-loop"]')) as Record<string, unknown>;
    expect(point.state, JSON.stringify(point)).toBe('reachable');
    await bcOk(browser.runtimeDir, ['click_xy', target, String(Math.round(point.x as number)), String(Math.round(point.y as number))]);
    // No scroll here: bringing the video back into view lets the page's
    // IO re-entry play() immediately erase the pause before the poll sees
    // it — the same re-entry behavior the persist step measures.
    let paused = await pagePoll('v.paused === true', false);
    // One click does not prove a pause: a missed or mis-targeted click
    // leaves the video playing. Verify the outcome and re-click a freshly
    // resolved point, bounded at two retries; an observed pause ends it.
    for (let retry = 0; retry < 2 && paused.hit !== true; retry++) {
      point = await evalOnPage(browser, target, TOGGLE_POINT_EXPR('[data-video-toggle="bg-loop"]')) as Record<string, unknown>;
      if (point.state !== 'reachable') break;
      await bcOk(browser.runtimeDir, ['click_xy', target, String(Math.round(point.x as number)), String(Math.round(point.y as number))]);
      paused = await pagePoll('v.paused === true', false);
    }
    expect(paused.hit === true, 'click did not pause the video').toBe(true);
    await activateTab(browser.port, target);
    // The measured window brackets the whole persist measurement
    // Node-side (the same boundary the probe now uses): away scroll,
    // re-activated re-entry, observation window. Index, not time, marks
    // which IO callbacks belong to the window — delivery lags scrolls on
    // a hidden tab, which is exactly what the measurement must contain.
    // Index, not time, marks the window start: callbacks queued while the
    // tab is hidden carry their delivery timestamp once delivered.
    const baseIdx = await evalOnPage(browser, target,
      'JSON.stringify(Array.isArray(window.__ioCalls) ? window.__ioCalls.length : 0)') as number;
    const out = await measurePausePersist(browser, target, SELECTOR) as Record<string, unknown>;
    // IO delivery can lag the measurement's last round on a hidden tab;
    // poll the callback array until it holds both exit and entry evidence.
    let calls: { t: number; on: boolean }[] = [];
    const readDeadline = Date.now() + 3000;
    while (Date.now() < readDeadline) {
      calls = await evalOnPage(browser, target,
        'JSON.stringify(Array.isArray(window.__ioCalls) ? window.__ioCalls : [])') as { t: number; on: boolean }[];
      calls = calls.slice(baseIdx);
      if (calls.some((c) => c.on === false) && calls.some((c) => c.on === true)) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    out.calls = calls;
    await closePage(browser, target);
    expect(out.ran, JSON.stringify(out)).toBe(true);
    expect(out.paused, JSON.stringify(out)).toBe(true);
    // The measured window must contain the page's own scroll-exit and
    // re-entry callbacks: a geometry-only read returns before delivery.
    expect(calls.some((c) => c.on === false), JSON.stringify(out)).toBe(true);
    expect(calls.some((c) => c.on === true), JSON.stringify(out)).toBe(true);
  } finally {
    if (browser) await closeBrowser(browser);
    await server.close();
    rmSync(root, { recursive: true });
  }
}, { timeout: 600000 });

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
}, { timeout: 600000 });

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
}, { timeout: 600000 });
