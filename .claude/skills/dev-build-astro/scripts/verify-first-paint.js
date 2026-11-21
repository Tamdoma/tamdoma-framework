#!/usr/bin/env node

// Hero first-paint gate: proves every built HTML route renders its first-
// viewport content visibly at first paint. Pass A freezes animations (CDP
// playback rate 0) and stubs IntersectionObserver before navigation to model
// the first painted frame; pass B loads untouched, settles, reads, scrolls a
// quarter viewport, settles, reads again. A candidate hidden in pass A and
// shown in either pass B read is a finding. A route whose <img> shows a
// candidate-bearing site-media photo while offering none of that photo's
// smaller candidate urls is a FIRST_PAINT_CANDIDATE_MISSING finding; the
// check reads authored src/srcset and never judges currentSrc or sizes.
// Sanctioned exception: .claude/docs/browser-default.md#documented-exceptions
//
// Coverage: CSS start states (rules, keyframes, transitions, ancestors) and
// IntersectionObserver-driven arming. Out of scope: timer-driven script hides
// and clip, mask, or off-screen-transform hides.

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir.js');
const { openRouteVerdicts } = require('../../_shared/libraries/route-verdicts/index.cjs');

const BROWSER_OWNER = pathToFileURL(
  path.resolve(__dirname, '..', '..', '_shared', 'libraries', 'browser-owner', 'index.mjs')
).href;

const STATIC_HTTP = pathToFileURL(
  path.resolve(__dirname, '..', '..', '_shared', 'libraries', 'static-http.mjs')
).href;

const VIEWPORTS = [
  { name: '412x823', options: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true } },
  { name: '1440x900', options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false } }
];

const PASS_A_INIT = () => {
  window.__firstPaintStub = true;
  window.IntersectionObserver = class {
    constructor(callback, options) {
      window.__firstPaintIORecords = window.__firstPaintIORecords || [];
      window.__firstPaintIORecords.push({ callback, options });
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  };
};

// In-page candidate read. Returns every element intersecting the viewport
// with a non-zero rect that carries direct text, is media, has a url()
// background-image, or carries data-lcp. For each: a DOM-path selector,
// whether it is hidden (opacity product 0 or a non-visible visibility on the
// element/ancestor chain), and what hides it. Also returns every <img> with
// its authored src plus the urls offered through its srcset and through any
// enclosing <picture>'s <source> srcsets, for the site-media candidate check.
const READ_CANDIDATES = () => {
  const escapeClass = (name) => name.replace(/([^\w-])/g, (m) => '\\' + m);

  const selectorFor = (el) => {
    const segment = (node) => {
      let text = node.tagName.toUpperCase();
      for (const cls of node.classList) text += '.' + escapeClass(cls);
      return text;
    };
    const withNth = (node) => {
      const sameTag = Array.from(node.parentElement.children)
        .filter((sib) => sib.tagName === node.tagName);
      if (sameTag.length <= 1) return segment(node);
      return segment(node) + ':nth-of-type(' + (sameTag.indexOf(node) + 1) + ')';
    };
    const chain = [];
    for (let node = el; node && node.tagName !== 'HTML'; node = node.parentElement) {
      chain.unshift(node);
    }
    for (let keep = 0; keep <= chain.length; keep += 1) {
      const parts = chain.slice(keep).map((node, index) =>
        index === chain.length - 1 - keep ? withNth(node) : segment(node));
      const selector = parts.join(' > ');
      try {
        if (document.querySelectorAll(selector).length === 1) return selector;
      } catch {
        return selector;
      }
    }
    return chain.map(segment).join(' > ');
  };

  // Positional path (no classes): stable across passes where reveal code
  // mutates class names, unlike the display selector above.
  const pathFor = (el) => {
    const parts = [];
    for (let node = el; node; node = node.parentElement) {
      const sameTag = Array.from(node.parentElement
        ? node.parentElement.children
        : []).filter((sib) => sib.tagName === node.tagName);
      parts.unshift(sameTag.length <= 1
        ? node.tagName.toUpperCase()
        : node.tagName.toUpperCase() + ':nth-of-type(' + (sameTag.indexOf(node) + 1) + ')');
    }
    return parts.join(' > ');
  };

  const animationNameOn = (node) => {
    for (const animation of node.getAnimations()) {
      if (animation.playState !== 'finished' && animation.animationName) {
        return animation.animationName;
      }
    }
    return null;
  };

  const hiddenInfo = (el) => {
    let opacityProduct = 1;
    let zeroNode = null;
    let visibilityNode = null;
    let visibilityValue = '';
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      opacityProduct *= parseFloat(style.opacity);
      if (zeroNode === null && parseFloat(style.opacity) === 0) zeroNode = node;
      if (visibilityNode === null && style.visibility !== 'visible') {
        visibilityNode = node;
        visibilityValue = style.visibility;
      }
    }
    if (opacityProduct === 0 && zeroNode !== null) {
      const name = animationNameOn(zeroNode);
      const hiding = name === null
        ? 'opacity:0 rule on ' + selectorFor(zeroNode)
        : 'animation:' + name + ' on ' + selectorFor(zeroNode);
      return { hidden: true, hiding };
    }
    if (visibilityNode !== null) {
      return { hidden: true, hiding: 'visibility:' + visibilityValue + ' on ' + selectorFor(visibilityNode) };
    }
    return { hidden: false, hiding: '' };
  };

  const hasDirectText = (el) =>
    Array.from(el.childNodes).some((node) =>
      node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '');

  const candidates = [];
  for (const el of document.querySelectorAll('body, body *')) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (rect.right <= 0 || rect.bottom <= 0) continue;
    if (rect.left >= window.innerWidth || rect.top >= window.innerHeight) continue;
    const tag = el.tagName;
    const isCandidate = hasDirectText(el)
      || /^(IMG|VIDEO|PICTURE|SVG)$/.test(tag)
      || el.hasAttribute('data-lcp')
      || /url\(/.test(getComputedStyle(el).backgroundImage);
    if (!isCandidate) continue;
    const info = hiddenInfo(el);
    candidates.push({
      selector: selectorFor(el),
      path: pathFor(el),
      hidden: info.hidden,
      hiding: info.hiding
    });
  }
  const srcsetUrls = (el) =>
    (el.getAttribute('srcset') || '').split(',')
      .map((part) => part.trim().split(/\s+/)[0])
      .filter((url) => url !== '');

  const pathnameOf = (url) => {
    try {
      return new URL(url, location.href).pathname;
    } catch {
      return url;
    }
  };

  const imgs = [];
  for (const img of document.querySelectorAll('img')) {
    const picture = img.closest('picture');
    const sourceUrls = picture === null ? [] : Array.from(picture.querySelectorAll('source'))
      .flatMap((source) => srcsetUrls(source));
    const authored = img.getAttribute('src');
    imgs.push({
      selector: selectorFor(img),
      src: authored,
      srcPath: authored === null ? '' : pathnameOf(authored),
      urls: [authored, ...srcsetUrls(img), ...sourceUrls]
        .filter((url) => url !== null && url !== '')
        .map(pathnameOf)
    });
  }
  return {
    sentinel: '__firstPaintStub' in window,
    candidates,
    imgs
  };
};

const SETTLE = () => Promise.race([
  Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))),
  new Promise((resolve) => setTimeout(resolve, 2000))
]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PARALLEL_PAIRS = 4;

function listHtmlFiles(root) {
  const entries = fs.readdirSync(root, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(root, entry.name);
    if (entry.isDirectory()) return listHtmlFiles(entryPath);
    if (entry.isFile() && entry.name.endsWith('.html')) return [entryPath];
    return [];
  });
}

function routeFor(distRoot, htmlPath) {
  const rel = path.relative(distRoot, htmlPath).split(path.sep).join('/');
  return '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '');
}

function listSiteMediaMaps(root) {
  const entries = fs.readdirSync(root, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(root, entry.name);
    if (entry.isDirectory()) return listSiteMediaMaps(entryPath);
    if (entry.isFile() && entry.name === 'site-media-map.json') return [entryPath];
    return [];
  });
}

// Site media inventory: every site-media-map.json under dist (site root and
// offer-scoped maps alike), reduced to its candidate-bearing photo entries.
// An unreadable or unparseable map is skipped.
function readMediaPhotos(distRoot) {
  const photos = [];
  for (const mapPath of listSiteMediaMaps(distRoot)) {
    let map;
    try {
      map = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
    } catch {
      continue;
    }
    for (const entry of Object.values(map.entries || {})) {
      if (entry && entry.kind === 'photo' && Array.isArray(entry.candidates) && entry.candidates.length > 0) {
        photos.push({ url: entry.url, candidates: entry.candidates });
      }
    }
  }
  return photos;
}

async function loadRoute(page, url) {
  const response = await page.goto(url, { waitUntil: 'load' });
  if (!response.ok()) {
    throw new Error('FIRST_PAINT_ROUTE_FAILED: ' + url + ' HTTP ' + response.status());
  }
}

// Fonts are held until DOMContentLoaded, so page scripts always run before
// the font swap (the cold-cache order), and the read waits for the swap.
async function passA(context, url) {
  await context.addInitScript(PASS_A_INIT);
  const page = await context.newPage();
  const domReady = new Promise((resolve) => page.once('domcontentloaded', resolve));
  await page.route('**/*', async (routeHandler) => {
    if (routeHandler.request().resourceType() === 'font') await domReady;
    await routeHandler.fallback();
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 });
  await loadRoute(page, url);
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(READ_CANDIDATES);
}

async function passB(context, url) {
  const page = await context.newPage();
  await loadRoute(page, url);
  await page.evaluate(SETTLE);
  await sleep(700);
  const first = await page.evaluate(READ_CANDIDATES);
  const delta = await page.evaluate(() => window.innerHeight / 4);
  await page.mouse.wheel(0, delta);
  await page.evaluate(SETTLE);
  await sleep(700);
  const second = await page.evaluate(READ_CANDIDATES);
  return {
    sentinel: first.sentinel || second.sentinel,
    reads: [first.candidates, second.candidates],
    imgs: first.imgs
  };
}

function fail(code, detail) {
  console.error(detail === undefined ? code : code + ': ' + detail);
}

async function main() {
  const argv = process.argv.slice(2);
  const parsed = parseDistRoot(argv);
  if (parsed.error) {
    fail(parsed.error.code, parsed.error.message);
    return 1;
  }
  const projectArg = argv.find((arg) => !arg.startsWith('--') && arg !== parsed.distRoot);
  const projectPath = path.resolve(projectArg || '.');
  const asserted = assertDistRoot(projectPath, parsed.distRoot);
  if (asserted.error) {
    fail(asserted.error.code, asserted.error.message);
    return 1;
  }
  const distRoot = asserted.distRoot;

  const htmlFiles = listHtmlFiles(distRoot).sort();
  const routes = htmlFiles.map((file) => routeFor(distRoot, file));
  if (routes.length === 0) {
    fail('FIRST_PAINT_NO_ROUTES', distRoot + ' contains no .html routes');
    return 1;
  }
  const relFor = new Map(htmlFiles.map((file, index) => [routes[index], path.relative(distRoot, file).split(path.sep).join('/')]));

  let chromium;
  let playwrightVersion;
  try {
    ({ chromium } = await import('@playwright/test'));
    playwrightVersion = require('@playwright/test/package.json').version;
  } catch {
    fail('FIRST_PAINT_PLAYWRIGHT_MISSING',
      'cannot resolve @playwright/test; run bun install at the workspace root');
    return 1;
  }

  // A route keeps its stored pass while its HTML, the shared dist outputs,
  // this checker's files and its settings are unchanged.
  const verdicts = openRouteVerdicts({
    checker: 'first-paint',
    projectPath,
    distRoot,
    dependsOn: [
      __filename,
      require.resolve('./lib/dist-dir.js'),
      fileURLToPath(BROWSER_OWNER),
      fileURLToPath(new URL('./reaper.mjs', BROWSER_OWNER)),
      fileURLToPath(STATIC_HTTP),
      path.resolve(__dirname, '..', '..', '..', '..', 'integrations', 'lens', 'mockup-types.ts')
    ],
    settings: { viewports: VIEWPORTS, playwright: playwrightVersion }
  });
  const toRun = routes.filter((route) => verdicts.reused(relFor.get(route)) === undefined);
  const summary = () => routes.length + ' routes x ' + VIEWPORTS.length + ' viewports; ran ' + toRun.length + ', reused ' + (routes.length - toRun.length);
  if (toRun.length === 0) {
    verdicts.save();
    console.log('first-paint: ok (' + summary() + ')');
    return 0;
  }

  const { launchTestBrowser } = await import(BROWSER_OWNER);

  // static-http.mjs imports integrations/lens/mockup-types.ts; under plain
  // node that .ts file is in "type": "commonjs" scope and cannot be imported,
  // so register a strip-types load hook. Bun resolves .ts natively and does
  // not export registerHooks, so the hook applies under node only.
  const { registerHooks, stripTypeScriptTypes } = require('node:module');
  if (typeof registerHooks === 'function' && typeof stripTypeScriptTypes === 'function') {
    registerHooks({
      load(url, context, nextLoad) {
        if (url.endsWith('.ts')) {
          return {
            format: 'module',
            source: stripTypeScriptTypes(fs.readFileSync(new URL(url), 'utf8')),
            shortCircuit: true
          };
        }
        return nextLoad(url, context);
      }
    });
  }
  const { serveStatic } = await import(STATIC_HTTP);
  const server = await serveStatic(distRoot, null);
  const serverHost = '127.0.0.1:' + server.port;
  const baseUrl = 'http://' + serverHost;
  const mediaPhotos = readMediaPhotos(distRoot);
  const reportedMissing = new Set();
  const failedRoutes = new Set();
  const reportMissing = (route, viewport, imgs) => {
    for (const img of imgs) {
      const photo = mediaPhotos.find((entry) => entry.url === img.srcPath);
      if (photo === undefined) continue;
      const offered = new Set(img.urls);
      // The candidate list ends with the published file itself (its url is
      // this photo's own url, already shown by the img) — the refusal is
      // satisfied only by a strictly smaller candidate url.
      if (photo.candidates.some((candidate) => candidate.url !== photo.url && offered.has(candidate.url))) continue;
      const key = route + '|' + img.selector + '|' + img.src;
      if (reportedMissing.has(key)) continue;
      reportedMissing.add(key);
      failedRoutes.add(route);
      const line = 'FIRST_PAINT_CANDIDATE_MISSING:' + route + ':' + viewport + ':' + img.selector + ':' + img.src;
      findings.push(line);
      console.log(line);
    }
  };
  let blocked = 0;

  let browser;
  try {
    browser = await launchTestBrowser(chromium, { channel: 'chromium', headless: true });
  } catch (error) {
    await server.close();
    fail('FIRST_PAINT_CHROMIUM_MISSING',
      'Chromium launch failed (' + (error && error.message ? String(error.message).split('\n')[0] : String(error))
      + '); run npx playwright install chromium');
    return 1;
  }

  // Abort every request whose URL host is not the local server host.
  const guard = async (context) => context.route('**/*', async (routeHandler) => {
    let host;
    try {
      host = new URL(routeHandler.request().url()).host;
    } catch {
      host = '';
    }
    if (host !== serverHost) {
      blocked += 1;
      await routeHandler.abort();
    } else {
      await routeHandler.continue();
    }
  });

  const findings = [];
  let sentinelFailure = null;
  const recordSentinelFailure = (index, code) => {
    if (sentinelFailure === null || index < sentinelFailure.index) {
      sentinelFailure = { index, code };
    }
  };
  const traceDir = process.env.FIRST_PAINT_TRACE_DIR || '';
  const tracePath = (route, viewport, passName) => traceDir === '' ? '' : path.join(
    traceDir,
    (route === '/' ? 'index' : route.replace(/^\/+|\/+$/g, '').replace(/[^\w-]/g, '-'))
      + '-' + viewport + '-' + passName + '.zip'
  );
  // Each route x viewport pair runs in its own isolated contexts, so pairs
  // run PARALLEL_PAIRS at a time in the one browser; serial reads took
  // about 2.3 s per pair and outgrew the gate timeout on 134-route sites.
  const checkPair = async (route, vp, index) => {
    const url = baseUrl + route;

    const contextA = await browser.newContext(vp.options);
    const traceA = tracePath(route, vp.name, 'passA');
    let readA;
    try {
      if (traceA !== '') await contextA.tracing.start({ screenshots: true, snapshots: true });
      await guard(contextA);
      readA = await passA(contextA, url);
    } finally {
      if (traceA !== '') await contextA.tracing.stop({ path: traceA });
      await contextA.close();
    }
    if (!readA.sentinel) return recordSentinelFailure(index, 'FIRST_PAINT_PASS_A_SENTINEL_MISSING');

    const contextB = await browser.newContext(vp.options);
    const traceB = tracePath(route, vp.name, 'passB');
    let resultB;
    try {
      if (traceB !== '') await contextB.tracing.start({ screenshots: true, snapshots: true });
      await guard(contextB);
      resultB = await passB(contextB, url);
    } finally {
      if (traceB !== '') await contextB.tracing.stop({ path: traceB });
      await contextB.close();
    }
    if (resultB.sentinel) return recordSentinelFailure(index, 'FIRST_PAINT_PASS_B_SENTINEL_PRESENT');
    const shown = new Set();
    for (const list of resultB.reads) {
      for (const candidate of list) {
        if (!candidate.hidden) shown.add(candidate.path);
      }
    }
    const hidden = [];
    for (const candidate of readA.candidates) {
      if (candidate.hidden && shown.has(candidate.path)) {
        hidden.push('FIRST_PAINT_HIDDEN:' + route + ':' + vp.name + ':' + candidate.selector + ':' + candidate.hiding);
      }
    }
    return { imgs: resultB.imgs, hidden };
  };
  const pairs = toRun.flatMap((route) => VIEWPORTS.map((vp) => ({ route, vp })));
  const finished = new Map();
  let nextPair = 0;
  let nextReport = 0;
  const worker = async () => {
    while (sentinelFailure === null && nextPair < pairs.length) {
      const index = nextPair;
      const { route, vp } = pairs[index];
      nextPair += 1;
      const result = await checkPair(route, vp, index);
      // Leave a gap at the failed pair so only its predecessors can report.
      if (result === undefined) return;
      finished.set(index, result);

      // Publish completed pairs in serial order so image deduplication picks
      // the same viewport even when the second viewport finishes first.
      while (finished.has(nextReport)) {
        const pair = pairs[nextReport];
        const completed = finished.get(nextReport);
        finished.delete(nextReport);
        nextReport += 1;

        reportMissing(pair.route, pair.vp.name, completed.imgs);
        if (completed.hidden.length > 0) failedRoutes.add(pair.route);
        for (const line of completed.hidden) {
          findings.push(line);
          console.log(line);
        }
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(PARALLEL_PAIRS, pairs.length) }, worker));
  } finally {
    await browser.close();
    await server.close();
  }

  if (blocked > 0) {
    console.log('first-paint: blocked ' + blocked + ' off-host request(s)');
  }
  if (sentinelFailure !== null) {
    fail(sentinelFailure.code);
    return 1;
  }
  for (const route of toRun) {
    if (!failedRoutes.has(route)) verdicts.pass(relFor.get(route));
  }
  verdicts.save();
  if (findings.length > 0) {
    const siteObserver = path.join(projectPath, 'src', 'scripts', 'motion-observer.js');
    const kitObserver = path.join(__dirname, '..', 'kit', 'pattern-motion-observer.js');
    if (findings.some((line) => line.startsWith('FIRST_PAINT_HIDDEN'))
      && fs.existsSync(siteObserver)
      && fs.existsSync(kitObserver)
      && !fs.readFileSync(siteObserver).equals(fs.readFileSync(kitObserver))) {
      console.log('first-paint: src/scripts/motion-observer.js differs from kit/pattern-motion-observer.js. Re-copy the kit file when the site copy is an unmodified older kit copy (libraries/motion-mount-guide.md)');
    }
    return 1;
  }
  console.log('first-paint: ok (' + summary() + ')');
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(error instanceof Error ? error.stack || error.message : String(error));
    process.exit(1);
  });
