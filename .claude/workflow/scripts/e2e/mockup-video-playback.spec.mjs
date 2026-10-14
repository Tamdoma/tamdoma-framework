// Mockup-video playback proof (mockup-video-delivery leaf, worker U6, plan D8).
//
// Serves the recorded delivery/ tree over loopback and asserts the D4
// video-playback contract for every recorded page that carries
// data-video-role markup, in headless Chromium:
//   background — deferred data-src (no eager src), binds + autoplays muted
//     once on screen under default motion prefs, a pause through the real
//     always-visible [data-video-toggle] control persists across scroll
//     re-entry, a reduced-motion fresh load keeps the poster and fires zero
//     video requests, and an autoplay-denied context keeps the poster, adds
//     native controls, and leaves the toggle visible.
//   content/uncertain — controls + preload="metadata", never autoplays,
//     plays unmuted after a user start, a mid-seek sticks (real 206 range),
//     and textTracks[0] yields cues plus one active cue while playing.
//   text alternative — a recorded group carrying text_alternative must
//     render the alternative text inline (the element named by the video's
//     aria-describedby, or visible copy in the same section) or as a visible
//     link. The recorded fixture carries silent-tour with an alternative on
//     every page, so the assertion runs for real; a page with none skips.
//
// The page files live under delivery/pages/ while their asset references are
// relative to a sibling assets/ tree, so the serve transform root-prefixes
// "assets/ attribute values before the page sees them. External origins
// (CDN/fonts) are aborted: the spec serves the committed delivery only.
//
// Env contract:
//   MOCKUP_VIDEO_PROOF_DIR   - evidence dir for request logs and the
//     denial-context trace (default: $TMPDIR/mockup-video-e2e; never
//     inside the committed fixtures). Per-test trace artifacts land under
//     the playwright --output dir the runner passes.
//   MOCKUP_VIDEO_WALK_JSON   - path to the walk contract (default: the
//     committed evidence/mockup-video/walk.json beside this delivery). Its
//     dir_abs entries are .temp paths from capture time and are ignored;
//     pages are matched by file name under <walk>/../../delivery/pages/.
// Run via:
//   npx playwright test .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts \
//     --trace=on --output=<evidence>/e2e

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect, test } from '@playwright/test';
import { launchTestBrowser } from '../../../skills/_shared/libraries/browser-owner/index.mjs';
import { serveStatic } from '../../../skills/_shared/libraries/static-http.mjs';

const specDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(specDir, '..', '..', '..', '..');
const walkJsonPath = process.env.MOCKUP_VIDEO_WALK_JSON
  ?? path.join(repoRoot, '.claude/hooks/tests/fixtures/mockup-video/evidence/mockup-video/walk.json');
const proofDir = process.env.MOCKUP_VIDEO_PROOF_DIR
  ?? path.join(process.env.TMPDIR ?? os.tmpdir(), 'mockup-video-e2e');

if (!existsSync(walkJsonPath)) {
  throw new Error('walk JSON not found: ' + walkJsonPath);
}
const walk = JSON.parse(readFileSync(walkJsonPath, 'utf8'));
if (!Array.isArray(walk.folders) || walk.folders.length === 0) {
  throw new Error('MOCKUP_VIDEO_WALK_JSON must carry a non-empty folders[]');
}
if (!Array.isArray(walk.video_uses)) {
  throw new Error('MOCKUP_VIDEO_WALK_JSON must carry video_uses[]');
}
const walkRoles = new Map(walk.video_uses.map((u) => [u.use_id, u.role]));

// The committed fixture keeps delivery/ two levels above evidence/<name>/;
// a live walk sits next to its delivery the same way by capture convention.
const deliveryRoot = path.resolve(path.dirname(walkJsonPath), '..', '..', 'delivery');
const pagesDir = path.join(deliveryRoot, 'pages');
if (!existsSync(pagesDir) || !existsSync(path.join(deliveryRoot, 'assets'))) {
  throw new Error('delivery tree not found under ' + deliveryRoot + ' (needs pages/ and assets/)');
}
const provenancePath = ['provenance.json', 'provenance.recorded.json']
  .map((name) => path.join(deliveryRoot, 'assets', name))
  .find(existsSync);
const videoGroups = new Map(
  (provenancePath ? JSON.parse(readFileSync(provenancePath, 'utf8')).video_groups ?? [] : [])
    .map((g) => [g.use_id, g]),
);

const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv)([?#]|$)/i;
const VIDEO_TAG = /<video\b[^>]*>/gi;
const attr = (tag, name) => {
  const m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag);
  return m ? m[1] : null;
};
const has = (tag, name) => new RegExp('\\s' + name + '(?=[\\s>/])').test(tag);

// The delivery layout puts pages under pages/ and their assets under assets/;
// prefixing asset references makes them resolve at the mount root.
const rootPrefixAssets = (html) => html
  .replace(/="assets\//g, '="/assets/')
  .replace(/\(assets\//g, '(/assets/');

function collectRequests(page, origin) {
  const seen = [];
  page.on('response', (res) => {
    const url = res.url();
    if (url.startsWith(origin)) seen.push({ path: new URL(url).pathname, status: res.status() });
  });
  return seen;
}

function writeLog(name, data) {
  const dir = path.join(proofDir, 'request-logs');
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, name + '.json'), JSON.stringify(data, null, 2) + '\n');
}

async function openPage(page, origin, urlPath) {
  await page.route('**/*', (route) => {
    if (route.request().url().startsWith(origin)) return route.continue();
    return route.abort();
  });
  const response = await page.goto(origin + urlPath, { waitUntil: 'load' });
  expect(response, 'page load ' + urlPath).not.toBeNull();
  expect(response.status(), 'page status ' + urlPath).toBe(200);
}

const vsel = (useId) => 'video[data-use-id="' + useId + '"]';

// Resolve each walk folder to its committed page file and video inventory.
// Static markup checks run here so a malformed recording fails loudly.
const pages = walk.folders.map((folder) => {
  const candidates = [folder.page, folder.name + '.html'].filter(Boolean);
  const onDisk = new Set(readdirSync(pagesDir));
  const file = candidates.find((name) => onDisk.has(name));
  if (file === undefined) {
    throw new Error(folder.name + ': no matching page under ' + pagesDir + ' for ' + JSON.stringify(candidates));
  }
  const html = readFileSync(path.join(pagesDir, file), 'utf8');
  for (const ref of new Set([...html.matchAll(/="(assets\/[^"]+)"/g)].map((m) => m[1]))) {
    if (!existsSync(path.join(deliveryRoot, ref))) {
      throw new Error(folder.name + ': asset reference ' + ref + ' missing under delivery/');
    }
  }
  const videos = [...html.matchAll(VIDEO_TAG)].map((m) => {
    const tag = m[0];
    const useId = attr(tag, 'data-use-id');
    const role = attr(tag, 'data-video-role');
    if (!useId || !role) throw new Error(folder.name + ': video tag missing data-use-id/data-video-role: ' + tag);
    if (!walkRoles.has(useId)) throw new Error(folder.name + ': data-use-id ' + useId + ' not in walk video_uses[]');
    // Static markup checks (the emitted contract). Deferral is provable only
    // here: an on-screen hero binds src before any post-load DOM read.
    const bad = (msg) => { throw new Error(folder.name + ' ' + useId + ': ' + msg + ' — ' + tag); };
    if (has(tag, 'autoplay')) bad('autoplay attribute is never allowed');
    if (attr(tag, 'poster') === null || !attr(tag, 'poster').startsWith('assets/videos/')) bad('poster must be a staged assets/videos/ path');
    if (role === 'background') {
      if (!has(tag, 'muted')) bad('background video must carry muted');
      if (!has(tag, 'playsinline')) bad('background video must carry playsinline');
      if (!has(tag, 'loop')) bad('background video must carry loop');
      if (attr(tag, 'preload') !== 'none') bad('background video must carry preload="none"');
      if (attr(tag, 'src') !== null) bad('background video must defer its source to data-src, never an eager src');
      if (attr(tag, 'data-src') === null || !attr(tag, 'data-src').startsWith('assets/videos/')) {
        bad('background data-src must be a staged assets/videos/ path');
      }
      // Contract markup: the visitor pause/play control is emitted with the
      // video and stays visible — never hidden until a denial.
      const toggle = new RegExp('<button\\b[^>]*data-video-toggle=["\']' + useId + '["\'][^>]*>', 'i').exec(html);
      if (toggle === null) bad('no <button data-video-toggle="' + useId + '"> pause control emitted');
      if (/[\s>]hidden(?=[\s>/=])/i.test(toggle[0])) bad('the data-video-toggle control is emitted hidden; it must stay visible');
    } else {
      if (!has(tag, 'controls')) bad('content video must carry controls');
      if (attr(tag, 'preload') !== 'metadata') bad('content video must carry preload="metadata"');
      if (has(tag, 'muted')) bad('content video must not be muted');
      if (attr(tag, 'src') === null || !attr(tag, 'src').startsWith('assets/videos/')) {
        bad('content src must be a staged assets/videos/ path');
      }
    }
    const rawRef = role === 'background' ? attr(tag, 'data-src') : attr(tag, 'src');
    return {
      useId,
      role: role === 'background' ? 'background' : 'content', // 'uncertain' asserts as content
      videoPath: '/' + rawRef, // post-transform absolute request path
    };
  });
  return { name: folder.name, file, videos };
});

// Criterion-4 fixture invariant: if no recorded video carries
// text_alternative, every 'text alternatives render' test below skips and the
// case is unproven — fail at collection instead of passing vacuously.
if (!pages.some((p) => p.videos.some((v) => {
  const g = videoGroups.get(v.useId);
  return g && typeof g.text_alternative === 'string' && g.text_alternative.length > 0;
}))) {
  throw new Error('recorded delivery carries no text_alternative on any page; the alternative case is unproven');
}

test.use({ trace: 'on', video: 'off' });

for (const recorded of pages) {
  const pagePath = '/pages/' + recorded.file;

  for (const video of recorded.videos) {
    if (video.role === 'background') {
      test(recorded.name + ' background ' + video.useId + ' autoplay muted, pause persists', async ({ page }) => {
        const server = await serveStatic(deliveryRoot, rootPrefixAssets);
        const requests = collectRequests(page, server.origin);
        try {
          await openPage(page, server.origin, pagePath);
          const sel = vsel(video.useId);
          const before = await page.evaluate((s) => {
            const v = document.querySelector(s);
            return {
              muted: v.muted, playsinline: v.hasAttribute('playsinline'), loop: v.loop,
              preload: v.preload, data_src: v.getAttribute('data-src'),
              poster: v.getAttribute('poster'),
            };
          }, sel);
          expect(before.muted).toBe(true);
          expect(before.playsinline).toBe(true);
          expect(before.loop).toBe(true);
          expect(before.preload).toBe('none');

          // Scroll into view (variant-02's hero can start below the fold and
          // its observer disconnects on the first off-screen entry), then the
          // source binds and playback starts muted.
          await page.evaluate((s) => {
            const v = document.querySelector(s);
            v.scrollIntoView({ block: 'center', behavior: 'instant' });
          }, sel);
          await page.waitForFunction((s) => {
            const v = document.querySelector(s);
            return !v.paused && v.currentTime > 0;
          }, sel, { timeout: 15000 });
          const playing = await page.evaluate((s) => {
            const v = document.querySelector(s);
            return { muted: v.muted, src: v.getAttribute('src'), current_time: v.currentTime };
          }, sel);
          expect(playing.muted).toBe(true);
          expect(playing.src, 'bound src is the deferred data-src path').toBe(before.data_src);
          expect(server.requests.filter((r) => r.path === video.videoPath).length, 'video request fired').toBeGreaterThan(0);

          // The visitor pause control is visible during successful autoplay
          // (never gated on denial) and a real click pauses playback.
          const toggleSel = '[data-video-toggle="' + video.useId + '"]';
          const toggleState = await page.evaluate((ts) => {
            const t = document.querySelector(ts);
            if (!t) return { found: false };
            const r = t.getBoundingClientRect();
            return {
              found: true,
              hidden_attr: t.hasAttribute('hidden'),
              visible: t.checkVisibility({ checkVisibilityCSS: true }) && r.width > 0 && r.height > 0,
            };
          }, toggleSel);
          expect(toggleState.found, 'toggle control present during autoplay').toBe(true);
          expect(toggleState.hidden_attr, 'toggle is never hidden').toBe(false);
          expect(toggleState.visible, 'toggle is visible during successful autoplay').toBe(true);

          // The controller's own off-screen pause is sanctioned and
          // compensated: scroll away, the video pauses, and scrolling back
          // resumes it without counting as a visitor pause.
          await page.evaluate(() => {
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
          });
          await page.waitForFunction((s) => {
            const v = document.querySelector(s);
            return v.paused;
          }, sel, { timeout: 5000 });
          await page.evaluate((s) => {
            document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' });
          }, sel);
          await page.waitForFunction((s) => {
            const v = document.querySelector(s);
            return !v.paused && v.currentTime > 0;
          }, sel, { timeout: 10000 });

          // Now a real click on the toggle pauses the video.
          await page.click(toggleSel);
          await page.waitForFunction((s) => {
            const v = document.querySelector(s);
            return v.paused;
          }, sel, { timeout: 5000 });

          // That visitor pause persists across scroll away and back.
          await page.evaluate(() => {
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
          });
          await page.waitForTimeout(700);
          await page.evaluate((s) => {
            const v = document.querySelector(s);
            v.scrollIntoView({ block: 'center', behavior: 'instant' });
          }, sel);
          await page.waitForTimeout(1500);
          const after = await page.evaluate((s) => {
            const v = document.querySelector(s);
            return { paused: v.paused, current_time: v.currentTime };
          }, sel);
          expect(after.paused, 'visitor toggle pause must survive scroll re-entry').toBe(true);
          writeLog(recorded.name + '-background-' + video.useId, {
            page: pagePath, case: 'background-autoplay-pause-persist', page_requests: requests, server_requests: server.requests,
          });
        } finally {
          await server.close();
        }
      });

      test(recorded.name + ' background ' + video.useId + ' reduced motion: poster, zero video requests', async ({ page }) => {
        const server = await serveStatic(deliveryRoot, rootPrefixAssets);
        const requests = collectRequests(page, server.origin);
        try {
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await openPage(page, server.origin, pagePath);
          const sel = vsel(video.useId);
          await page.evaluate((s) => {
            const v = document.querySelector(s);
            v.scrollIntoView({ block: 'center', behavior: 'instant' });
          }, sel);
          await page.waitForTimeout(1500);
          const state = await page.evaluate(async (s) => {
            const v = document.querySelector(s);
            const poster = v.getAttribute('poster');
            let decoded = null;
            if (poster) {
              const img = new Image();
              img.src = poster;
              try { await Promise.race([img.decode(), new Promise((r) => setTimeout(r, 2000))]); decoded = img.naturalWidth > 0; }
              catch { decoded = false; }
            }
            return {
              reduced_matches: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
              src: v.getAttribute('src'), current_src: v.currentSrc, paused: v.paused,
              poster, poster_decoded: decoded,
              visible: v.checkVisibility({ checkVisibilityCSS: true })
                && v.getBoundingClientRect().width > 0 && v.getBoundingClientRect().height > 0,
            };
          }, sel);
          expect(state.reduced_matches).toBe(true);
          expect(state.visible, 'video element must render under reduced motion').toBe(true);
          expect(state.poster, 'poster attribute present').toBeTruthy();
          expect(state.poster_decoded, 'poster image decodes').toBe(true);
          expect(state.src, 'source must stay unbound under reduced motion').toBeNull();
          expect(state.current_src).toBe('');
          expect(state.paused).toBe(true);
          // Item-scoped like the probe: the background use must fire zero
          // video requests; a sibling content use legitimately preloads
          // metadata and is recorded, not asserted.
          const videoHits = [...requests, ...server.requests].filter((r) => r.path === video.videoPath);
          const pageVideoHits = [...requests, ...server.requests].filter((r) => VIDEO_EXT.test(r.path));
          expect(videoHits, 'zero requests for the background video under reduced motion').toEqual([]);

          // The toggle handler is wired before the reduced-motion gate: a
          // deliberate visitor click under reduce still binds and plays.
          const toggleSel = '[data-video-toggle="' + video.useId + '"]';
          await page.click(toggleSel);
          await page.waitForFunction((s) => {
            const v = document.querySelector(s);
            return v.getAttribute('src') !== null && !v.paused;
          }, sel, { timeout: 10000 });
          writeLog(recorded.name + '-reduced-' + video.useId, {
            page: pagePath, case: 'background-reduced-motion',
            video_requests: videoHits, page_video_requests: pageVideoHits,
            page_requests: requests, server_requests: server.requests,
          });
        } finally {
          await server.close();
        }
      });

      test(recorded.name + ' background ' + video.useId + ' autoplay denied: poster + play affordance', async () => {
        // Denial context. Chromium exempts muted play() from
        // --autoplay-policy=user-gesture-required and from
        // document-user-activation-required (verified on chromium 153:
        // muted resolves, unmuted rejects NotAllowedError), so no launch
        // flag can deny the muted background video headless. The flag is
        // still set for unmuted parity, and an init script makes the page's
        // own play() call reject with DOMException NotAllowedError — the
        // exact rejection a denied user agent produces — so the page's
        // contract-mandated .catch path (poster + play affordance) runs for
        // real. Scrolling through evaluate is safe here because the init
        // script denies regardless of user activation (verified: page-level
        // play() ran and rejected on both recorded pages).
        const server = await serveStatic(deliveryRoot, rootPrefixAssets);
        const browser = await launchTestBrowser(chromium, { args: ['--autoplay-policy=user-gesture-required'] });
        try {
          const context = await browser.newContext({ viewport: { width: 480, height: 480 } });
          await context.addInitScript(() => {
            const realPlay = window.HTMLMediaElement.prototype.play;
            window.HTMLMediaElement.prototype.play = function () {
              if (this instanceof HTMLVideoElement
                  && this.getAttribute('data-video-role') === 'background') {
                return Promise.reject(new DOMException(
                  'play() failed because the user agent denied autoplay', 'NotAllowedError'));
              }
              return realPlay.call(this);
            };
          });
          const page = await context.newPage();
          const requests = collectRequests(page, server.origin);
          await openPage(page, server.origin, pagePath);
          const sel = vsel(video.useId);
          await page.evaluate((s) => {
            document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' });
          }, sel);
          await page.waitForTimeout(2500);
          const state = await page.evaluate(({ s, useId }) => {
            const v = document.querySelector(s);
            const toggle = document.querySelector('[data-video-toggle="' + useId + '"]');
            const toggleVisible = toggle
              ? toggle.checkVisibility({ checkVisibilityCSS: true }) && toggle.getBoundingClientRect().width > 0
              : false;
            return {
              paused: v.paused, controls: v.controls, toggle_visible: toggleVisible,
              poster: v.getAttribute('poster'),
              visible: v.checkVisibility({ checkVisibilityCSS: true }) && v.getBoundingClientRect().width > 0,
            };
          }, { s: sel, useId: video.useId });
          expect(state.paused, 'autoplay must be refused under user-gesture-required').toBe(true);
          expect(state.poster, 'poster attribute present').toBeTruthy();
          expect(state.visible, 'video element (poster) still renders').toBe(true);
          expect(state.controls, 'denied play() adds the native controls attribute').toBe(true);
          expect(state.toggle_visible, 'the always-visible toggle remains a manual start').toBe(true);
          writeLog(recorded.name + '-denied-' + video.useId, {
            page: pagePath, case: 'background-autoplay-denied',
            launch: 'chromium.launch({args:["--autoplay-policy=user-gesture-required"]}) + addInitScript NotAllowedError',
            page_requests: requests, server_requests: server.requests,
          });
        } finally {
          await browser.close();
          await server.close();
        }
      });
    } else {
      test(recorded.name + ' content ' + video.useId + ' no autoplay, unmuted play, seek, cues', async ({ page }) => {
        const server = await serveStatic(deliveryRoot, rootPrefixAssets);
        const requests = collectRequests(page, server.origin);
        try {
          await openPage(page, server.origin, pagePath);
          const sel = vsel(video.useId);
          const before = await page.evaluate((s) => {
            const v = document.querySelector(s);
            return {
              controls: v.controls, preload: v.preload, paused: v.paused,
              autoplay: v.hasAttribute('autoplay'), muted_attr: v.hasAttribute('muted'),
              src: v.getAttribute('src'), poster: v.getAttribute('poster'),
            };
          }, sel);
          expect(before.controls).toBe(true);
          expect(before.preload).toBe('metadata');
          expect(before.autoplay).toBe(false);
          expect(before.muted_attr, 'content video must not be muted').toBe(false);
          expect(before.src, 'content video carries eager src').toContain('/assets/videos/');
          expect(before.paused, 'content video must not autoplay').toBe(true);
          await page.waitForTimeout(1200);
          expect(await page.evaluate((s) => document.querySelector(s).paused, sel), 'still paused after settle').toBe(true);

          // User start: play() resolves, time advances, sound is allowed.
          const play = await page.evaluate(async (s) => {
            const v = document.querySelector(s);
            const t0 = v.currentTime;
            const res = await Promise.race([
              v.play().then(() => 'resolved').catch((e) => 'rejected:' + (e && e.name ? e.name : 'unknown')),
              new Promise((r) => setTimeout(() => r('pending'), 4000)),
            ]);
            await new Promise((r) => setTimeout(r, 1200));
            return { result: res, paused: v.paused, muted: v.muted, advanced: v.currentTime > t0 };
          }, sel);
          expect(play.result, 'user-started play() must resolve').toBe('resolved');
          expect(play.paused).toBe(false);
          expect(play.muted, 'content playback keeps sound allowed').toBe(false);
          expect(play.advanced, 'currentTime advances while playing').toBe(true);

          // Mid-seek sticks; serveStatic honors a single range with 206.
          const seek = await page.evaluate(async (s) => {
            const v = document.querySelector(s);
            const mid = v.duration / 2;
            const done = new Promise((res) => {
              const h = () => { v.removeEventListener('seeked', h); res(true); };
              v.addEventListener('seeked', h);
              setTimeout(() => res(false), 3000);
            });
            v.currentTime = mid;
            const evt = await done;
            await new Promise((r) => setTimeout(r, 300));
            return { target: mid, now: v.currentTime, seeked_event: evt, seeking: v.seeking };
          }, sel);
          expect(seek.seeked_event, 'seeked event fired').toBe(true);
          expect(seek.seeking).toBe(false);
          expect(Math.abs(seek.now - seek.target), 'currentTime sticks near mid').toBeLessThanOrEqual(0.75);
          const mp4Hits = server.requests.filter((r) => r.path === video.videoPath);
          expect(mp4Hits.some((r) => r.status === 206), 'seekable range honored (206)').toBe(true);

          // Captions: textTracks[0] shows cues and one goes active while playing.
          const cues = await page.evaluate(async (s) => {
            const v = document.querySelector(s);
            const trackEls = [...v.querySelectorAll('track')].map((t) => ({
              kind: t.getAttribute('kind'), src: t.getAttribute('src'), srclang: t.getAttribute('srclang'), label: t.getAttribute('label'),
            }));
            const tr = v.textTracks[0];
            if (!tr) return { track_els: trackEls, tracks: 0, cue_count: 0, active_cue_seen: false };
            tr.mode = 'showing';
            await new Promise((r) => setTimeout(r, 700));
            const cueCount = tr.cues ? tr.cues.length : 0;
            let active = false;
            if (cueCount > 0) {
              try { v.currentTime = tr.cues[0].startTime + 0.05; } catch {}
              if (v.paused) await v.play().catch(() => {});
              const t0 = Date.now();
              while (Date.now() - t0 < 3000) {
                if (tr.activeCues && tr.activeCues.length > 0) { active = true; break; }
                await new Promise((r) => setTimeout(r, 150));
              }
            }
            return { track_els: trackEls, tracks: v.textTracks.length, cue_count: cueCount, active_cue_seen: active };
          }, sel);
          const group = videoGroups.get(video.useId);
          const expected = group ? group.captions ?? [] : [];
          expect(cues.tracks, 'textTracks present').toBe(expected.length);
          expect(cues.track_els.length).toBe(expected.length);
          for (const [i, cap] of expected.entries()) {
            expect(cues.track_els[i].kind).toBe('captions');
            expect(cues.track_els[i].src).toBe('/' + cap.delivered_path);
            expect(cues.track_els[i].srclang).toBe(cap.srclang);
            expect(cues.track_els[i].label).toBe(cap.label);
          }
          // Cue assertions apply only when the group declares captions; a
          // captionless use (silent-tour) still gets its track absence
          // asserted by the expected.length checks above.
          if (expected.length > 0) {
            expect(cues.cue_count, 'captions track exposes cues').toBeGreaterThan(0);
            expect(cues.active_cue_seen, 'an active cue is observed while playing').toBe(true);
          }
          writeLog(recorded.name + '-content-' + video.useId, {
            page: pagePath, case: 'content-play-seek-cues', page_requests: requests, server_requests: server.requests,
          });
        } finally {
          await server.close();
        }
      });
    }
  }

  const altUses = recorded.videos.filter((video) => {
    const group = videoGroups.get(video.useId);
    return group && typeof group.text_alternative === 'string' && group.text_alternative.length > 0;
  });

  test(recorded.name + ' text alternatives render', async ({ page }) => {
    test.skip(altUses.length === 0, 'recorded page carries no text_alternative; case not fabricated');
    const server = await serveStatic(deliveryRoot, rootPrefixAssets);
    const requests = collectRequests(page, server.origin);
    try {
      await openPage(page, server.origin, pagePath);
      for (const video of altUses) {
        const needle = videoGroups.get(video.useId).text_alternative;
        // Bring the section on screen so reveal observers have fired; an
        // alternative hidden from the visitor does not satisfy the contract.
        await page.evaluate((s) => {
          document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' });
        }, vsel(video.useId));
        await page.waitForTimeout(400);
        const rendered = await page.evaluate(({ sel, needle: n }) => {
          const v = document.querySelector(sel);
          const scope = v.closest('section') ?? v.parentElement ?? document.body;
          const visible = (el) => el && el.checkVisibility({ checkVisibilityCSS: true })
            && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
          // First the a11y hook: the element the video's aria-describedby
          // names must be the rendered alternative.
          const described = v.getAttribute('aria-describedby');
          if (described) {
            for (const id of described.split(/\s+/)) {
              const el = scope.querySelector('#' + CSS.escape(id)) ?? document.getElementById(id);
              if (visible(el) && el.textContent.trim().includes(n)) return { describedby: id };
            }
          }
          const link = [...scope.querySelectorAll('a[href]')].find((a) => visible(a)
            && (a.textContent.trim().length > 0 && (a.textContent.includes(n) || decodeURIComponent(a.href).includes(n))));
          if (link) return { link: true };
          const visibleText = [...scope.querySelectorAll('p, figcaption, details, aside, span')]
            .some((el) => visible(el) && el.textContent.includes(n));
          return { link: false, inline: visibleText };
        }, { sel: vsel(video.useId), needle });
        expect(rendered.describedby || rendered.link || rendered.inline,
          'text_alternative renders inline or as a visible link').toBeTruthy();
      }
      writeLog(recorded.name + '-text-alternatives', {
        page: pagePath, case: 'text-alternative', page_requests: requests, server_requests: server.requests,
      });
    } finally {
      await server.close();
    }
  });
}
