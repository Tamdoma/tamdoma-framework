// Remote image pattern test: builds a fixture page using the kit
// OptimizedImage template with Shopify CDN, non-CDN remote and local
// sources, then asserts the emitted dist HTML.
//
// The build runs with HTTP(S)_PROXY pointed at a local recording proxy so
// any request attempt to the image host (or anywhere) is captured: zero
// CONNECT entries proves the build downloads nothing.
//
// REMOTE_IMAGE_LIVE=1 additionally performs one real anonymous request to
// a candidate URL the built srcset emitted and records URL, status,
// content type and measured dimensions.
//
// Run: node run.js   (live step: REMOTE_IMAGE_LIVE=1 node run.js)

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createRecorder } from './recorder.js';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const helper =
  process.env.FIXTURE_INSTALL_HELPER ??
  path.resolve(sourceDir, '../../../_shared/libraries/fixture-install/index.mjs');
const { createFixtureRoot } = await import(helper);

// The fresh root is the whole dev-build-astro skill so the fixture page
// imports the real kit template at the same depth consumers get it.
const fx = createFixtureRoot(path.resolve(sourceDir, '..', '..'), {
  installs: ['test/remote-image/site'],
});
process.on('exit', () => fx.dispose());
const siteDir = path.join(fx.fixtureDir, 'test', 'remote-image', 'site');
const distDir = path.join(siteDir, 'dist');

const failures = [];
function check(name, cond, detail) {
  if (cond) console.log(`[PASS] ${name}`);
  else {
    failures.push(name);
    console.error(`[FAIL] ${name}${detail ? ': ' + detail : ''}`);
  }
}

// --- build under a recording proxy -----------------------------------------
const { server: proxy, log: proxyLog } = createRecorder({
  report: (line) => console.log(`remote-image: ${line}`),
});
await new Promise((resolve, reject) => {
  proxy.once('error', reject);
  proxy.listen(0, '127.0.0.1', resolve);
});
const proxyAddr = `http://127.0.0.1:${proxy.address().port}`;
const buildEnv = {
  ...process.env,
  http_proxy: proxyAddr,
  https_proxy: proxyAddr,
  HTTP_PROXY: proxyAddr,
  HTTPS_PROXY: proxyAddr,
  NO_PROXY: '',
  no_proxy: '',
  NODE_USE_ENV_PROXY: '1',
  ASTRO_TELEMETRY_DISABLED: '1',
};

console.log('remote-image: astro build (proxied, recording)...');
fs.rmSync(path.join(siteDir, '.astro'), { recursive: true, force: true });
const buildStatus = await new Promise((resolve, reject) => {
  const build = spawn('bunx', ['astro', 'build'], {
    cwd: siteDir,
    env: buildEnv,
    stdio: 'inherit',
    timeout: 300_000,
  });
  build.once('error', reject);
  build.once('close', resolve);
});
await new Promise((resolve) => proxy.close(() => resolve()));
if (buildStatus !== 0) {
  console.error('remote-image: astro build failed');
  process.exit(1);
}
check(
  'no network attempts during build',
  proxyLog.length === 0,
  proxyLog.join('; ') || 'clean',
);

// --- dist HTML assertions ---------------------------------------------------
const html = fs
  .readFileSync(path.join(distDir, 'index.html'), 'utf8')
  .replace(/&amp;/g, '&');

function imgTag(alt) {
  const m = html.match(new RegExp(`<img[^>]*alt="${alt}"[^>]*>`));
  return m ? m[0] : null;
}
function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : null;
}
function srcsetEntries(tag) {
  const ss = attr(tag, 'srcset');
  if (!ss) return [];
  return ss.split(',').map((part) => {
    const [url, descriptor] = part.trim().split(/\s+/);
    return { url, descriptor };
  });
}

const SHOPIFY_HOST = 'cdn.shopify.com';

function checkShopify(alt, expectedWidth, expectedHeight, expectedSizes, expectLcp) {
  const tag = imgTag(alt);
  check(`${alt}: img tag present`, !!tag);
  if (!tag) return;
  const entries = srcsetEntries(tag);
  check(`${alt}: srcset emitted`, entries.length >= 2, attr(tag, 'srcset'));
  for (const e of entries) {
    let u = null;
    try {
      u = new URL(e.url);
    } catch {
      /* reported below */
    }
    check(`${alt}: candidate ${e.url} parses`, !!u);
    if (!u) continue;
    check(`${alt}: candidate host is ${SHOPIFY_HOST}`, u.hostname === SHOPIFY_HOST, u.hostname);
    const widths = u.searchParams.getAll('width');
    check(`${alt}: exactly one width param in ${e.url}`, widths.length === 1, widths.join(','));
    const wNum = Number.parseInt(e.descriptor);
    check(
      `${alt}: width param ${widths[0]} matches ${e.descriptor}`,
      widths[0] === String(wNum) && e.descriptor === `${wNum}w`,
      `${widths[0]} vs ${e.descriptor}`,
    );
  }
  const src = new URL(attr(tag, 'src'));
  const srcWidths = src.searchParams.getAll('width');
  check(`${alt}: src carries exactly one width param`, srcWidths.length === 1, srcWidths.join(','));
  check(
    `${alt}: src width equals rendered width ${expectedWidth}`,
    srcWidths[0] === String(expectedWidth),
    srcWidths[0],
  );
  check(`${alt}: sizes`, attr(tag, 'sizes') === expectedSizes, attr(tag, 'sizes'));
  check(`${alt}: width attr`, attr(tag, 'width') === String(expectedWidth), attr(tag, 'width'));
  check(`${alt}: height attr`, attr(tag, 'height') === String(expectedHeight), attr(tag, 'height'));
  check(
    `${alt}: loading`,
    attr(tag, 'loading') === (expectLcp ? 'eager' : 'lazy'),
    attr(tag, 'loading'),
  );
  if (expectLcp) {
    check(`${alt}: fetchpriority high`, attr(tag, 'fetchpriority') === 'high', attr(tag, 'fetchpriority'));
  } else {
    check(`${alt}: no fetchpriority`, attr(tag, 'fetchpriority') === null, tag);
  }
}

// Criterion 1: Shopify URL, plain and carrying other params.
checkShopify('Shopify', 800, 800, '(max-width: 768px) 100vw, 50vw', false);

const withParams = imgTag('ShopifyWithParams');
check('ShopifyWithParams: img tag present', !!withParams);
if (withParams) {
  for (const e of srcsetEntries(withParams)) {
    const u = new URL(e.url);
    check(
      `ShopifyWithParams: v + format params kept in ${e.url}`,
      u.searchParams.get('v') === '1690000000' && u.searchParams.get('format') === 'pjpg',
      e.url,
    );
  }
  checkShopify('ShopifyWithParams', 600, 600, '50vw', false);
}

// Shopify URL already carrying width: each candidate replaces it, none
// carry a second width parameter (asserted inside checkShopify).
checkShopify('ShopifyPreWidth', 500, 500, '50vw', false);
const preSrc = new URL(attr(imgTag('ShopifyPreWidth'), 'src'));
check(
  'ShopifyPreWidth: v param kept beside replaced width',
  preSrc.searchParams.get('v') === '1690000000',
  preSrc.toString(),
);

checkShopify('ShopifyLcp', 1200, 1200, '100vw', true);

// Criterion 2: non-Shopify host keeps a bare src, no added parameter.
const unsplash = imgTag('Unsplash');
check('Unsplash: img tag present', !!unsplash);
if (unsplash) {
  const u = new URL(attr(unsplash, 'src'));
  check('Unsplash: src is the original URL', u.toString() === 'https://images.unsplash.com/photo-1', u.toString());
  check('Unsplash: no srcset', attr(unsplash, 'srcset') === null, attr(unsplash, 'srcset'));
  check('Unsplash: width attr', attr(unsplash, 'width') === '800', attr(unsplash, 'width'));
  check('Unsplash: height attr', attr(unsplash, 'height') === '600', attr(unsplash, 'height'));
  check('Unsplash: lazy', attr(unsplash, 'loading') === 'lazy', attr(unsplash, 'loading'));
}

// Criterion 4: local image ships width candidates after the change
// (baseline build at 38985e4 emitted one 1600px rendition, no srcset).
const local = imgTag('Local');
check('Local: img tag present', !!local);
if (local) {
  const entries = srcsetEntries(local);
  check('Local: srcset with >=2 w descriptors', entries.length >= 2, attr(local, 'srcset'));
  for (const e of entries) {
    check(`Local: descriptor ${e.descriptor} is a width`, /^\d+w$/.test(e.descriptor ?? ''), e.descriptor);
    const rel = e.url.startsWith('/') ? e.url : '/' + e.url;
    check(`Local: candidate ${rel} exists in dist`, fs.existsSync(path.join(distDir, rel)), rel);
  }
  const srcAttr = attr(local, 'src');
  const relSrc = srcAttr.startsWith('/') ? srcAttr : '/' + srcAttr;
  check('Local: src exists in dist', fs.existsSync(path.join(distDir, relSrc)), srcAttr);
  check('Local: sizes', attr(local, 'sizes') === '100vw', attr(local, 'sizes'));
  check('Local: width attr', attr(local, 'width') === '800', attr(local, 'width'));
}

// Criterion 5: a local image wired with width below half its source still
// offers a candidate at the source's own width (the object-fit: cover
// fetch), while the existing candidates stay.
const coverLocal = imgTag('CoverLocal');
check('CoverLocal: img tag present', !!coverLocal);
if (coverLocal) {
  const coverRequire = createRequire(path.join(siteDir, 'package.json'));
  const sharp = coverRequire('sharp');
  const sourceMeta = await sharp(
    fs.readFileSync(path.join(siteDir, 'src', 'assets', 'hero.jpg')),
  ).metadata();
  const sourceWidth = sourceMeta.width;
  check('CoverLocal: fixture source width readable', Number.isFinite(sourceWidth), String(sourceWidth));
  const coverWidths = srcsetEntries(coverLocal)
    .map((e) => Number.parseInt(e.descriptor))
    .filter((n) => Number.isFinite(n));
  check(
    'CoverLocal: srcset offers a candidate at the source width',
    coverWidths.includes(sourceWidth),
    `${attr(coverLocal, 'srcset')} vs source ${sourceWidth}`,
  );
  check(
    'CoverLocal: painted-width candidate kept',
    coverWidths.includes(640),
    attr(coverLocal, 'srcset'),
  );
  check(
    'CoverLocal: small candidate kept',
    coverWidths.includes(400),
    attr(coverLocal, 'srcset'),
  );
  for (const w of coverWidths) {
    check(`CoverLocal: candidate ${w}w does not exceed the source`, w <= sourceWidth, String(w));
  }
  const coverSrc = attr(coverLocal, 'src');
  const relCoverSrc = coverSrc.startsWith('/') ? coverSrc : '/' + coverSrc;
  check('CoverLocal: src exists in dist', fs.existsSync(path.join(distDir, relCoverSrc)), coverSrc);
  check('CoverLocal: width attr', attr(coverLocal, 'width') === '640', attr(coverLocal, 'width'));
}

// photo-width-candidates criterion 3: a local /media string src with the
// publisher's candidate list emits a plain <img> carrying every candidate in
// srcset with the caller's sizes; phoneSrc wraps it in a <picture> whose
// (max-width: 767px) source offers that one candidate.
const media = imgTag('Media');
check('Media: img tag present', !!media);
if (media) {
  check('Media: src', attr(media, 'src') === '/media/photos/hero.webp', attr(media, 'src'));
  check(
    'Media: srcset lists every candidate, largest last',
    attr(media, 'srcset') === '/media/photos/hero-640w.webp 640w, /media/photos/hero-1024w.webp 1024w, /media/photos/hero.webp 1600w',
    attr(media, 'srcset'),
  );
  check('Media: sizes', attr(media, 'sizes') === '50vw', attr(media, 'sizes'));
  check('Media: width attr', attr(media, 'width') === '1600', attr(media, 'width'));
  check('Media: height attr', attr(media, 'height') === '900', attr(media, 'height'));
  check('Media: lazy', attr(media, 'loading') === 'lazy', attr(media, 'loading'));
}

const mediaPhone = imgTag('MediaPhone');
check('MediaPhone: img tag present', !!mediaPhone);
const mediaPhonePicture = html.match(/<picture>[\s\S]*?<\/picture>/);
check('MediaPhone: picture emitted', !!mediaPhonePicture);
if (mediaPhonePicture) {
  const srcMedia = mediaPhonePicture[0].match(/<source[^>]*media="([^"]*)"/);
  check('MediaPhone: source media (max-width: 767px)', srcMedia !== null && srcMedia[1] === '(max-width: 767px)', mediaPhonePicture[0].slice(0, 300));
  const srcSrcset = mediaPhonePicture[0].match(/<source[^>]*srcset="([^"]*)"/);
  check('MediaPhone: source srcset is the phone candidate', srcSrcset !== null && srcSrcset[1] === '/media/photos/hero-640w.webp', mediaPhonePicture[0].slice(0, 300));
}
if (mediaPhone) {
  check('MediaPhone: img src', attr(mediaPhone, 'src') === '/media/photos/hero.webp', attr(mediaPhone, 'src'));
  check('MediaPhone: img srcset', attr(mediaPhone, 'srcset') === '/media/photos/hero-640w.webp 640w, /media/photos/hero-1024w.webp 1024w, /media/photos/hero.webp 1600w', attr(mediaPhone, 'srcset'));
  check('MediaPhone: img sizes', attr(mediaPhone, 'sizes') === '100vw', attr(mediaPhone, 'sizes'));
  check('MediaPhone: width attr', attr(mediaPhone, 'width') === '1600', attr(mediaPhone, 'width'));
  check('MediaPhone: height attr', attr(mediaPhone, 'height') === '900', attr(mediaPhone, 'height'));
  check('MediaPhone: eager + fetchpriority', attr(mediaPhone, 'loading') === 'eager' && attr(mediaPhone, 'fetchpriority') === 'high', mediaPhone);
}

// #764: the kit template's usage notes are an Astro comment, so no copy of
// the block reaches built HTML, and the real markdown-leak CLI accepts this
// build and reports no comment-marker leak.
check(
  'dist: no USAGE NOTES',
  !html.includes('USAGE NOTES'),
  `${(html.match(/USAGE NOTES/g) ?? []).length} occurrence(s)`,
);
const templateSource = fs.readFileSync(
  path.join(fx.fixtureDir, 'kit', 'pattern-optimized-image-template.astro'),
  'utf8',
);
check(
  'template: notes are an Astro comment',
  /\/\*[\s\S]*USAGE[\s\S]*?NOTES[\s\S]*?\*\//.test(templateSource) &&
    !/USAGE[\s\S]*?NOTES[\s\S]*?-->[\s\S]*?$/.test(templateSource),
  'delimiters drifted from {/* ... */}',
);
const leakGate = spawnSync(
  'node',
  [
    // The checkout script, not the fixture copy: createFixtureRoot copies only
    // dev-build-astro, so the copy cannot resolve _shared/markdown-leak-walker.
    path.resolve(sourceDir, '..', '..', 'scripts', 'verify-markdown-leak.js'),
    siteDir,
    '--dist-root',
    distDir,
  ],
  { encoding: 'utf8' },
);
check(
  'markdown-leak-dist: exit 0',
  leakGate.status === 0,
  `exit ${leakGate.status}: ${(leakGate.stderr ?? '').trim().slice(0, 300)}`,
);
check(
  'markdown-leak-dist: no html-comment-leak',
  !/html-comment-leak/.test(`${leakGate.stdout ?? ''}${leakGate.stderr ?? ''}`),
  'comment markers leaked',
);

// Criterion 6: the checklist's remote example uses the pattern, not a raw
// <img>. Section: performance-checklist.md "For remote images".
const checklist = fs.readFileSync(
  path.join(fx.fixtureDir, 'libraries', 'performance-checklist.md'),
  'utf8',
);
const remoteIdx = checklist.indexOf('For remote images');
check('checklist: remote images guidance present', remoteIdx !== -1);
if (remoteIdx !== -1) {
  const section = checklist.slice(remoteIdx, remoteIdx + 1200);
  check(
    'checklist: remote example uses OptimizedImage',
    /<OptimizedImage[^>]*src=["{][^"'}]*http/.test(section.replace(/\n/g, ' ')) ||
      /OptimizedImage\s+src=/.test(section),
    section.slice(0, 200),
  );
  check(
    'checklist: no raw remote <img> example remains',
    !/<img[^>]*src="https?:\/\//.test(section),
    section.slice(0, 200),
  );
}

if (failures.length > 0) {
  console.error(`remote-image: ${failures.length} assertion(s) failed`);
  process.exit(1);
}

// --- optional live Shopify rendition request --------------------------------
if (process.env.REMOTE_IMAGE_LIVE === '1') {
  const tag = imgTag('Shopify');
  const candidate = srcsetEntries(tag).find((e) => e.descriptor === '400w');
  if (!candidate) {
    console.error('remote-image live: no 400w candidate emitted, cannot request');
    process.exit(1);
  }
  const require = createRequire(path.join(siteDir, 'package.json'));
  const sharp = require('sharp');
  const res = await fetch(candidate.url);
  const body = Buffer.from(await res.arrayBuffer());
  const meta = await sharp(body).metadata();
  const record = {
    url: candidate.url,
    status: res.status,
    contentType: res.headers.get('content-type'),
    measured: `${meta.width}x${meta.height}`,
  };
  console.log('remote-image live: ' + JSON.stringify(record));
  check('live: status 200', res.status === 200, String(res.status));
  check('live: image content type', (record.contentType ?? '').startsWith('image/'), record.contentType);
  check('live: measured width is the requested 400', meta.width === 400, String(meta.width));
  if (failures.length > 0) process.exit(1);
}

console.log('remote-image: all assertions passed');
