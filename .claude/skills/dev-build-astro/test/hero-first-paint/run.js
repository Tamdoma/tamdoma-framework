// Fixture suite for the hero-first-paint gate (criteria 2-6). Builds the
// committed Astro fixture site for real, derives per-case dist subsets, and
// spawns the gate script the way runVerificationGates does.

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const sourceDir = __dirname;
const skillDir = path.resolve(sourceDir, '..', '..');
const GATE = path.join(skillDir, 'scripts', 'verify-first-paint.js');
// Trace artifacts for the browser acceptance proof (standing design: tracing
// on, video off). Defaults to a per-run dir under os.tmpdir(); callers keep
// artifacts by passing FIRST_PAINT_TRACE_DIR, whose value is printed for the
// report.
const TRACE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'first-paint-traces-'));
const EFFECTIVE_TRACE_DIR = process.env.FIRST_PAINT_TRACE_DIR || TRACE_DIR;
const GATES_JSON = path.join(skillDir, 'verification-gates.json');
const KIT_DIR = path.join(skillDir, 'kit');
const PRE_LEAF_OBSERVER = path.join(sourceDir, 'motion-observer-pre-leaf.js');

let failures = 0;
function report(ok, name, detail) {
  if (ok) console.log('[PASS] ' + name);
  else {
    failures += 1;
    console.error('[FAIL] ' + name + (detail ? ': ' + detail : ''));
  }
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
    child.on('error', (e) => resolve({ code: 1, stdout, stderr: stderr + String(e) }));
  });
}

function copyKitMotion(destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const file of ['pattern-motion-observer.js', 'pattern-motion-styles.css']) {
    fs.copyFileSync(path.join(KIT_DIR, file), path.join(destDir, file));
  }
}

function listHtmlFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listHtmlFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

// Copy the built dist into a per-case root that keeps only the named routes
// plus every non-HTML asset. The project's .build-published.json and the
// copied .build-origin.json still match on build_id, so assertDistRoot passes.
function makeDist(siteDir, caseName, keepRoutes) {
  const target = path.join(siteDir, 'dist-' + caseName);
  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(path.join(siteDir, 'dist'), target, { recursive: true });
  for (const html of listHtmlFiles(target)) {
    const rel = path.relative(target, html).split(path.sep).join('/');
    const route = '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '');
    if (!keepRoutes.has(route)) fs.rmSync(html);
  }
  return target;
}

async function runGate(siteDir, distRoot, extraEnv = {}, extraArgs = [], projectDir = siteDir) {
  const env = { FIRST_PAINT_TRACE_DIR: EFFECTIVE_TRACE_DIR, ...process.env, ...extraEnv };
  delete env.NODE_PATH;
  return run(process.execPath, [GATE, projectDir, '--dist-root', distRoot, ...extraArgs], { env });
}

// The checker's verdict store lives under <project>/node_modules/.cache.
// A project for reuse cases needs the published build record assertDistRoot
// reads; everything else about it may differ.
function reuseProject(siteDir, name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'first-paint-' + name + '-'));
  fs.copyFileSync(path.join(siteDir, '.build-published.json'), path.join(dir, '.build-published.json'));
  return dir;
}

function ranReused(output) {
  const match = /ran (\d+), reused (\d+)/.exec(output);
  return match === null ? null : { ran: Number(match[1]), reused: Number(match[2]) };
}

function expectFinding(output, route, viewport, marker) {
  const needle = 'FIRST_PAINT_HIDDEN:' + route + ':' + viewport + ':';
  const lines = output.split('\n').filter((l) => l.includes(needle));
  return lines.length > 0 && lines.some((l) => l.includes(marker));
}

async function main() {
  const { createFixtureRoot } = await import(
    path.join(sourceDir, '..', '..', '..', '_shared', 'libraries', 'fixture-install', 'index.mjs')
  );
  const fx = createFixtureRoot(sourceDir, { installs: ['site'] });
  process.on('exit', () => fx.dispose());
  const siteDir = path.join(fx.fixtureDir, 'site');
  copyKitMotion(path.join(siteDir, 'public', 'motion'));

  console.log('hero-first-paint: astro build...');
  const build = await run('bunx', ['astro', 'build'], { cwd: siteDir });
  report(build.code === 0, 'fixture astro build', build.stderr.slice(-2000));
  if (build.code !== 0) return 1;

  {
    const distRoot = makeDist(siteDir, 'hidden-index', new Set(['/', '/hidden-reveal']));
    fs.renameSync(path.join(distRoot, 'hidden-reveal.html'), path.join(distRoot, 'index.html'));
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    const ok = res.code !== 0
      && expectFinding(output, '/', '412x823', 'reveal')
      && expectFinding(output, '/', '1440x900', 'reveal');
    report(ok, 'gate case hidden-index', 'exit ' + res.code + ' :: ' + output.slice(-1200));
  }

  const cases = [
    { name: 'pass', routes: ['/', '/pass'], code: 0, noHidden: true },
    { name: 'hidden-reveal', routes: ['/hidden-reveal'], code: 1, findings: [
      ['/hidden-reveal', '412x823', 'reveal'], ['/hidden-reveal', '1440x900', 'reveal']] },
    { name: 'hidden-keyframe-delay', routes: ['/hidden-keyframe-delay'], code: 1, findings: [
      ['/hidden-keyframe-delay', '412x823', 'heroFade'], ['/hidden-keyframe-delay', '1440x900', 'heroFade']] },
    { name: 'hidden-keyframe-nofill', routes: ['/hidden-keyframe-nofill'], code: 1, findings: [
      ['/hidden-keyframe-nofill', '412x823', 'blinkIn'], ['/hidden-keyframe-nofill', '1440x900', 'blinkIn']] },
    { name: 'hidden-bg', routes: ['/hidden-bg'], code: 1, findings: [
      ['/hidden-bg', '412x823', 'bgFade'], ['/hidden-bg', '1440x900', 'bgFade']] },
    { name: 'hidden-scroll-io', routes: ['/hidden-scroll-io'], code: 1, findings: [
      ['/hidden-scroll-io', '412x823', 'reveal'], ['/hidden-scroll-io', '1440x900', 'reveal']] },
  ];
  for (const c of cases) {
    const distRoot = makeDist(siteDir, c.name, new Set(c.routes));
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    let ok = c.code === 0 ? res.code === 0 : res.code !== 0;
    let detail = 'exit ' + res.code + ' :: ' + output.slice(-1200);
    if (ok && c.noHidden) {
      ok = !output.includes('FIRST_PAINT_HIDDEN:');
    }
    if (ok && c.findings) {
      for (const [route, viewport, marker] of c.findings) {
        if (!expectFinding(output, route, viewport, marker)) {
          ok = false;
          detail = 'missing finding ' + route + ' ' + viewport + ' ' + marker + ' :: ' + output.slice(-1200);
          break;
        }
      }
    }
    report(ok, 'gate case ' + c.name, ok ? '' : detail);
  }

  // Font-shift case (#776): the page carries a real woff2 held by the gate
  // until DOMContentLoaded; the swap compresses the lead text and pulls the
  // [data-animate] item up across the fold. The observer that measures before
  // fonts settle (the frozen pre-leaf copy) records the taller fallback
  // layout and arms the item while it is out of view: FIRST_PAINT_HIDDEN
  // every run. The kit observer measures after document.fonts.ready and
  // reveals it. Three cold runs per observer copy (no route-verdicts store
  // exists, so every run measures), plus the re-copy line: it prints once
  // after findings only when the site copy differs from the kit bytes, and
  // the finding lines are byte-identical with or without it.
  {
    const fontDist = makeDist(siteDir, 'font-shift', new Set(['/font-shift']));
    const srcScripts = path.join(siteDir, 'src', 'scripts');
    const distObserver = path.join(fontDist, 'motion', 'pattern-motion-observer.js');
    const writeObservers = (observerBytes) => {
      fs.writeFileSync(distObserver, observerBytes);
      fs.mkdirSync(srcScripts, { recursive: true });
      fs.writeFileSync(path.join(srcScripts, 'motion-observer.js'), observerBytes);
    };
    const kitBytes = fs.readFileSync(path.join(KIT_DIR, 'pattern-motion-observer.js'));
    const oldBytes = fs.readFileSync(PRE_LEAF_OBSERVER);
    const hiddenLinesOf = (output) => output.split('\n').filter((l) => l.startsWith('FIRST_PAINT_'));
    const recopyLinesOf = (output) => output.split('\n')
      .filter((l) => l.startsWith('first-paint: src/scripts/motion-observer.js differs'));
    // Proof the target route was actually measured at 1440x900 on this run:
    // the gate writes a pass-A trace per measured route x viewport, so a
    // stored-verdict skip (or a route drop) shows up as a missing file.
    const passATrace = path.join(EFFECTIVE_TRACE_DIR, 'font-shift-1440x900-passA.zip');
    const freshMeasurement = () => {
      fs.rmSync(passATrace, { force: true });
      return () => fs.existsSync(passATrace);
    };

    // Every repetition is a cold run: a fresh route-verdicts store per
    // launch so a stored pass can never stand in for the required browser
    // observation (correction C1). The store lives under the project's
    // node_modules/.cache.
    const coldStore = () => fs.rmSync(path.join(siteDir, 'node_modules', '.cache', 'route-verdicts'), { recursive: true, force: true });
    let oldBaseline = null;
    for (let i = 0; i < 3; i += 1) {
      writeObservers(oldBytes);
      const measured = freshMeasurement();
      coldStore();
      const res = await runGate(siteDir, fontDist);
      const output = res.stdout + res.stderr;
      const lines = output.split('\n');
      const lastHiddenIdx = lines.reduce((acc, l, idx) => l.startsWith('FIRST_PAINT_') ? idx : acc, -1);
      const recopy = recopyLinesOf(output);
      const recopyIdx = lines.findIndex((l) => l.startsWith('first-paint: src/scripts/motion-observer.js differs'));
      const ok = res.code !== 0
        && expectFinding(output, '/font-shift', '1440x900', 'font-shift-item')
        && recopy.length === 1
        && recopyIdx > lastHiddenIdx
        && measured();
      report(ok, 'gate case font-shift-old run ' + (i + 1),
        ok ? '' : 'exit ' + res.code + ' :: ' + output.slice(-1200));
      oldBaseline = output;
    }
    for (let i = 0; i < 3; i += 1) {
      writeObservers(kitBytes);
      const measured = freshMeasurement();
      coldStore();
      const res = await runGate(siteDir, fontDist);
      const output = res.stdout + res.stderr;
      const ok = res.code === 0
        && output.includes('first-paint: ok')
        && !output.includes('FIRST_PAINT_HIDDEN')
        && recopyLinesOf(output).length === 0
        && measured();
      report(ok, 'gate case font-shift-kit run ' + (i + 1),
        ok ? '' : 'exit ' + res.code + ' :: ' + output.slice(-1200));
    }
    {
      // Same hidden run, but src copy equals the kit: no re-copy line, and
      // its finding lines are byte-identical to the run that prints it.
      fs.writeFileSync(distObserver, oldBytes);
      fs.writeFileSync(path.join(srcScripts, 'motion-observer.js'), kitBytes);
      coldStore();
      const res = await runGate(siteDir, fontDist);
      const output = res.stdout + res.stderr;
      const ok = res.code !== 0
        && expectFinding(output, '/font-shift', '1440x900', 'font-shift-item')
        && recopyLinesOf(output).length === 0
        && oldBaseline !== null
        && JSON.stringify(hiddenLinesOf(output)) === JSON.stringify(hiddenLinesOf(oldBaseline));
      report(ok, 'gate case font-shift-no-recopy-line',
        ok ? '' : 'exit ' + res.code + ' :: ' + output.slice(-1200));
    }
    fs.rmSync(srcScripts, { recursive: true, force: true });
  }

  // Simultaneous findings on several routes (first-paint-parallel-pairs
  // criterion 2): the pooled gate reports the same finding set and exit as
  // the serial gate — exactly 8 FIRST_PAINT_HIDDEN lines, one per
  // route x viewport, order free.
  {
    const routes = ['/hidden-reveal', '/hidden-keyframe-delay', '/hidden-scroll-io', '/hidden-bg'];
    const distRoot = makeDist(siteDir, 'simultaneous', new Set(routes));
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    const hidden = output.split('\n').filter((l) => l.startsWith('FIRST_PAINT_HIDDEN:'));
    let ok = res.code !== 0 && hidden.length === 8;
    for (const r of routes) {
      for (const vp of ['412x823', '1440x900']) {
        if (!output.includes('FIRST_PAINT_HIDDEN:' + r + ':' + vp + ':')) ok = false;
      }
    }
    report(ok, 'gate case simultaneous-findings',
      'exit ' + res.code + ' hidden=' + hidden.length + ' :: ' + output.slice(-1200));
  }

  // Sentinel stop bound (first-paint-parallel-pairs criterion 2): /aaa fails
  // the pass-A sentinel and no more than half of the 80 pairs may be
  // measured. The pair-pool claims while the sentinel read is in flight, so
  // the bound is not exact; <= 40 of 80 proves new pairs stopped starting.
  {
    const distRoot = makeDist(siteDir, 'sentinel-pool', new Set(['/sentinel-kill', '/pass']));
    fs.renameSync(path.join(distRoot, 'sentinel-kill.html'), path.join(distRoot, 'aaa.html'));
    for (let i = 1; i <= 39; i += 1) {
      fs.copyFileSync(path.join(distRoot, 'pass.html'), path.join(distRoot, 'r' + String(i).padStart(3, '0') + '.html'));
    }
    fs.rmSync(path.join(distRoot, 'pass.html'));
    const casePrefix = (l) => l.startsWith('aaa-') || /^r\d{3}-/.test(l);
    for (const l of fs.readdirSync(EFFECTIVE_TRACE_DIR)) {
      if (casePrefix(l)) fs.rmSync(path.join(EFFECTIVE_TRACE_DIR, l), { force: true });
    }
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    const measured = fs.readdirSync(EFFECTIVE_TRACE_DIR)
      .filter((l) => casePrefix(l) && l.endsWith('-passA.zip')).length;
    const ok = res.code !== 0
      && output.includes('FIRST_PAINT_PASS_A_SENTINEL_MISSING')
      && measured <= 40;
    report(ok, 'gate case sentinel-stops-pairs',
      'exit ' + res.code + ' measured=' + measured + '/80 :: ' + output.slice(-800));
  }

  // The first route has a mobile finding and fails the desktop sentinel.
  // The second route also has findings, but sits after the failed pair.
  {
    const distRoot = makeDist(siteDir, 'sentinel-finding-boundary', new Set(['/hidden-reveal']));
    const html = fs.readFileSync(path.join(distRoot, 'hidden-reveal.html'), 'utf8');
    const head = [
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<script>if (matchMedia("(min-width: 1000px)").matches) delete window.__firstPaintStub;</script>',
      '</head>'
    ].join('\n');
    fs.writeFileSync(path.join(distRoot, 'aaa.html'), html.replace('</head>', head));
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    const findings = output.split('\n').filter((line) => line.startsWith('FIRST_PAINT_'));
    const ok = res.code === 1 && findings.length === 2
      && expectFinding(output, '/aaa', '412x823', 'reveal')
      && findings.includes('FIRST_PAINT_PASS_A_SENTINEL_MISSING');
    report(ok, 'gate case sentinel-finding-boundary', 'exit ' + res.code + ' :: ' + output.slice(-800));
  }

  // External request containment.
  {
    const distRoot = makeDist(siteDir, 'external', new Set(['/external']));
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    const blocked = /blocked (\d+) off-host/.exec(output);
    report(blocked !== null && Number(blocked[1]) >= 1, 'gate case external',
      'no blocked-request count :: ' + output.slice(-800));
  }

  // Sentinel fail-closed cases.
  {
    const res = await runGate(siteDir, makeDist(siteDir, 'sentinel-kill', new Set(['/sentinel-kill'])));
    const output = res.stdout + res.stderr;
    report(res.code !== 0 && output.includes('FIRST_PAINT_PASS_A_SENTINEL_MISSING'), 'gate case sentinel-kill',
      'exit ' + res.code + ' :: ' + output.slice(-800));
  }
  {
    const res = await runGate(siteDir, makeDist(siteDir, 'sentinel-fake', new Set(['/sentinel-fake'])));
    const output = res.stdout + res.stderr;
    report(res.code !== 0 && output.includes('FIRST_PAINT_PASS_B_SENTINEL_PRESENT'), 'gate case sentinel-fake',
      'exit ' + res.code + ' :: ' + output.slice(-800));
  }

  // photo-width-candidates criterion 4: a route whose <img> shows the
  // largest file of a candidate-bearing photo without offering any smaller
  // candidate is refused with FIRST_PAINT_CANDIDATE_MISSING naming route and
  // selector; rendering the same photo with the candidate srcset (plain or
  // phone-source picture) passes. Offer-scoped maps are read the same way.
  for (const c of [
    { name: 'media-plain', routes: ['/media-plain'], code: 1, markers: ['FIRST_PAINT_CANDIDATE_MISSING:/media-plain', '/media/photos/hero.webp'] },
    { name: 'media-offer-plain', routes: ['/offers/promo'], code: 1, markers: ['FIRST_PAINT_CANDIDATE_MISSING:/offers/promo', '/offers/promo/media/photos/hero.webp'] },
    { name: 'media-wired', routes: ['/media-wired'], code: 0 },
    { name: 'media-picture', routes: ['/media-picture'], code: 0 },
  ]) {
    const distRoot = makeDist(siteDir, c.name, new Set(c.routes));
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    let ok = c.code === 0 ? res.code === 0 : res.code !== 0;
    if (ok && c.markers) {
      for (const m of c.markers) {
        if (!output.includes(m)) {
          ok = false;
          break;
        }
      }
    }
    if (ok && c.code === 0) ok = !output.includes('FIRST_PAINT_CANDIDATE_MISSING');
    report(ok, 'gate case ' + c.name, 'exit ' + res.code + ' :: ' + output.slice(-1200));
  }

  // The mobile animation makes the desktop pair finish first. The missing
  // candidate still belongs to the first viewport in the serial scan.
  {
    const distRoot = makeDist(siteDir, 'media-viewport-order', new Set(['/media-plain']));
    const page = path.join(distRoot, 'media-plain.html');
    const head = [
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<style>',
      '@keyframes mobile-enter { from { transform: translateX(-8px); } to { transform: translateX(0); } }',
      '@media (max-width: 767px) { h1 { animation: mobile-enter 1s ease-out; } }',
      '</style>',
      '</head>'
    ].join('\n');
    fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('</head>', head));
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    const missing = output.split('\n').filter((line) => line.startsWith('FIRST_PAINT_CANDIDATE_MISSING:'));
    const ok = res.code === 1 && missing.length === 1
      && missing[0].startsWith('FIRST_PAINT_CANDIDATE_MISSING:/media-plain:412x823:');
    report(ok, 'gate case media-viewport-order', 'exit ' + res.code + ' :: ' + output.slice(-800));
  }

  // A dist without any site media map carries no candidate-bearing photos
  // and passes as before.
  {
    const distRoot = makeDist(siteDir, 'media-no-map', new Set(['/media-plain', '/media-wired', '/media-picture']));
    fs.rmSync(path.join(distRoot, 'site-media-map.json'), { force: true });
    fs.rmSync(path.join(distRoot, 'offers', 'promo', 'site-media-map.json'), { force: true });
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    report(res.code === 0 && !output.includes('FIRST_PAINT_CANDIDATE_MISSING'), 'gate case media-no-map',
      'exit ' + res.code + ' :: ' + output.slice(-800));
  }

  // The gate serves dist through the shared serveStatic helper; its private
  // MIME table, file resolver and HTTP server are deleted.
  {
    const src = fs.readFileSync(GATE, 'utf8');
    const ok = !src.includes('node:http')
      && !src.includes('MIME_TYPES')
      && src.includes('static-http.mjs');
    report(ok, 'gate serves through static-http serveStatic', 'verify-first-paint.js still owns a server or MIME table');
  }

  // Zero routes probed.
  {
    const distRoot = makeDist(siteDir, 'zero', new Set());
    const res = await runGate(siteDir, distRoot);
    const output = res.stdout + res.stderr;
    report(res.code !== 0 && output.includes('FIRST_PAINT_NO_ROUTES'), 'gate case zero-routes',
      'exit ' + res.code + ' :: ' + output.slice(-800));
  }

  // Invalid dist roots.
  {
    const res = await runGate(siteDir, path.join(siteDir, 'no-such-dist'));
    const output = res.stdout + res.stderr;
    report(res.code !== 0 && output.includes('DIST_ROOT_NOT_FOUND'), 'gate case dist-root-missing',
      'exit ' + res.code + ' :: ' + output.slice(-800));
  }
  {
    const child = await run(process.execPath, [GATE, siteDir]);
    const output = child.stdout + child.stderr;
    report(child.code !== 0 && output.includes('DIST_ROOT_MISSING'), 'gate case dist-root-flag-missing',
      'exit ' + child.code + ' :: ' + output.slice(-800));
  }

  // Mirror the gate and its dependencies outside the repo so changes to
  // checker inputs can be tested without touching the checkout.
  {
    const repoRoot = path.resolve(skillDir, '..', '..', '..');
    const libraries = path.join(skillDir, '..', '_shared', 'libraries');
    const reaper = path.join(libraries, 'browser-owner', 'reaper.mjs');
    const mirror = path.join(fx.root, 'checker');
    const files = [
      GATE,
      path.join(skillDir, 'scripts', 'lib', 'dist-dir.js'),
      path.join(libraries, 'browser-owner', 'index.mjs'),
      reaper,
      path.join(libraries, 'static-http.mjs'),
      path.join(libraries, 'route-verdicts', 'index.cjs'),
      path.join(repoRoot, 'integrations', 'lens', 'mockup-types.ts'),
    ];
    const mirrored = (src) => path.join(mirror, path.relative(repoRoot, src));
    for (const src of files) {
      const dest = mirrored(src);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
    const env = { ...process.env };
    delete env.NODE_PATH;
    const dist = makeDist(siteDir, 'deps', new Set(['/', '/pass']));
    const runMirror = () => run(process.execPath, [mirrored(GATE), siteDir, '--dist-root', dist], { env });
    const res = await runMirror();
    const output = res.stdout + res.stderr;
    report(res.code !== 0 && output.includes('FIRST_PAINT_PLAYWRIGHT_MISSING') && output.includes('bun install'),
      'gate case playwright-missing', 'exit ' + res.code + ' :: ' + output.slice(-800));

    fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(mirror, 'node_modules'), 'dir');
    const cold = await runMirror();
    const warm = await runMirror();
    fs.appendFileSync(mirrored(reaper), '\n// Browser cleanup code changed.\n');
    const edited = await runMirror();
    const matchesCounts = (result, ran, reused) => {
      const counts = ranReused(result.stdout);
      return result.code === 0 && counts !== null && counts.ran === ran && counts.reused === reused;
    };
    report(matchesCounts(cold, 2, 0) && matchesCounts(warm, 0, 2) && matchesCounts(edited, 2, 0),
      'gate reuse invalidates all routes when the browser reaper changes',
      JSON.stringify({ cold, warm, edited }));

    // The shared helper, the MIME map static-http imports and the checker
    // script itself each invalidate every stored route.
    fs.appendFileSync(mirrored(path.join(libraries, 'route-verdicts', 'index.cjs')), '\n// Helper code changed.\n');
    const helperEdit = await runMirror();
    fs.appendFileSync(mirrored(path.join(repoRoot, 'integrations', 'lens', 'mockup-types.ts')), '\n// MIME map changed.\n');
    const mimeEdit = await runMirror();
    fs.appendFileSync(mirrored(GATE), '\n// Checker code changed.\n');
    const gateEdit = await runMirror();
    report(matchesCounts(helperEdit, 2, 0) && matchesCounts(mimeEdit, 2, 0) && matchesCounts(gateEdit, 2, 0),
      'gate reuse invalidates all routes when helper, mime map or checker code changes',
      JSON.stringify({ helperEdit, mimeEdit, gateEdit }));
  }

  // Chromium launch failure: point the browser search at an empty dir. A
  // stored pass would skip the browser entirely, so this case runs on a
  // project with a cold store.
  {
    const emptyBrowsers = fs.mkdtempSync(path.join(os.tmpdir(), 'first-paint-nobrowser-'));
    const res = await runGate(siteDir, makeDist(siteDir, 'browser', new Set(['/'])), { PLAYWRIGHT_BROWSERS_PATH: emptyBrowsers }, [], reuseProject(siteDir, 'nobrowser'));
    const output = res.stdout + res.stderr;
    report(res.code !== 0 && output.includes('FIRST_PAINT_CHROMIUM_MISSING') && output.includes('npx playwright install chromium'),
      'gate case chromium-missing', 'exit ' + res.code + ' :: ' + output.slice(-800));
    fs.rmSync(emptyBrowsers, { recursive: true, force: true });
  }

  // Reuse: an unchanged rebuild runs 0 routes (a .build-origin.json-only
  // change included), one page's HTML reruns only that page, a shared
  // non-HTML file reruns every route, a failed route is absent from the
  // saved store and is measured next run, and a deleted route is dropped
  // and measured when it returns.
  {
    const project = reuseProject(siteDir, 'reuse');
    const distReuse = makeDist(siteDir, 'reuse', new Set(['/', '/pass']));
    const storeFile = path.join(project, 'node_modules', '.cache', 'route-verdicts', 'v1', 'first-paint.json');
    const savedRoutes = () => Object.keys(JSON.parse(fs.readFileSync(storeFile, 'utf8')).routes).sort();
    const okLine = async (env = {}) => {
      const res = await runGate(siteDir, distReuse, env, [], project);
      return { res, counts: ranReused(res.stdout + res.stderr) };
    };
    const traceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'first-paint-reuse-traces-'));
    const traces = () => fs.readdirSync(traceDir);

    const cold = await okLine();
    report(cold.res.code === 0 && cold.counts !== null && cold.counts.ran === 2 && cold.counts.reused === 0,
      'gate reuse cold run measures every route', 'exit ' + cold.res.code + ' :: ' + (cold.res.stdout + cold.res.stderr).slice(-800));

    // A rebuilt dist identical except .build-origin.built_at visits no page.
    const origin = JSON.parse(fs.readFileSync(path.join(distReuse, '.build-origin.json'), 'utf8'));
    fs.writeFileSync(path.join(distReuse, '.build-origin.json'), JSON.stringify({ ...origin, built_at: 'rebuilt' }));
    const warm = await okLine({ FIRST_PAINT_TRACE_DIR: traceDir });
    report(warm.res.code === 0 && warm.counts !== null && warm.counts.ran === 0 && warm.counts.reused === 2
      && traces().length === 0,
      'gate reuse unchanged rebuild runs 0 routes and visits no page',
      'exit ' + warm.res.code + ' :: traces ' + JSON.stringify(traces()) + ' :: ' + (warm.res.stdout + warm.res.stderr).slice(-800));

    // One page's HTML alone reruns only that page and visits only it.
    const passHtml = fs.readFileSync(path.join(distReuse, 'pass.html'), 'utf8');
    fs.writeFileSync(path.join(distReuse, 'pass.html'), passHtml + '<!-- one page changed -->');
    const onePage = await okLine({ FIRST_PAINT_TRACE_DIR: traceDir });
    const visited = traces();
    report(onePage.res.code === 0 && onePage.counts !== null && onePage.counts.ran === 1 && onePage.counts.reused === 1
      && visited.length === 4 && visited.every((f) => f.startsWith('pass-')),
      'gate reuse one-page change runs and visits only that page',
      'exit ' + onePage.res.code + ' :: traces ' + JSON.stringify(visited) + ' :: ' + (onePage.res.stdout + onePage.res.stderr).slice(-800));

    // A non-HTML dist file (never .build-origin.json) reruns every route.
    const sharedFile = fs.readdirSync(distReuse, { recursive: true })
      .map((entry) => String(entry).split(path.sep).join('/'))
      .find((rel) => !rel.endsWith('.html') && rel !== '.build-origin.json' && fs.statSync(path.join(distReuse, rel)).isFile());
    fs.writeFileSync(path.join(distReuse, sharedFile), fs.readFileSync(path.join(distReuse, sharedFile)) + '/* shared asset changed */');
    const shared = await okLine();
    report(shared.res.code === 0 && shared.counts !== null && shared.counts.ran === 2 && shared.counts.reused === 0,
      'gate reuse shared-asset change runs every route', 'exit ' + shared.res.code + ' :: ' + (shared.res.stdout + shared.res.stderr).slice(-800));

    // A failed route is absent from the saved store and the next run
    // measures it again (unchanged bytes fail again); once its content is
    // repaired it passes while the untouched routes reuse.
    fs.writeFileSync(path.join(distReuse, 'hidden-reveal.html'), fs.readFileSync(path.join(siteDir, 'dist', 'hidden-reveal.html'), 'utf8'));
    const failRun = await okLine();
    const failOut = failRun.res.stdout + failRun.res.stderr;
    report(failRun.res.code !== 0 && failOut.includes('FIRST_PAINT_HIDDEN:/hidden-reveal:')
      && fs.existsSync(storeFile) && !savedRoutes().includes('hidden-reveal.html'),
      'gate reuse failed route leaves the store', 'exit ' + failRun.res.code + ' :: ' + failOut.slice(-800));
    fs.writeFileSync(path.join(distReuse, 'pass.html'), passHtml);
    const retry = await okLine();
    const retryOut = retry.res.stdout + retry.res.stderr;
    report(retry.res.code !== 0 && retryOut.includes('FIRST_PAINT_HIDDEN:/hidden-reveal:412x823:')
      && retryOut.includes('FIRST_PAINT_HIDDEN:/hidden-reveal:1440x900:'),
      'gate reuse failed route is measured again next run', 'exit ' + retry.res.code + ' :: ' + retryOut.slice(-800));
    fs.writeFileSync(path.join(distReuse, 'hidden-reveal.html'), passHtml);
    const healed = await okLine();
    report(healed.res.code === 0 && healed.counts !== null && healed.counts.ran === 1 && healed.counts.reused === 2,
      'gate reuse repaired route is measured', 'exit ' + healed.res.code + ' :: ' + (healed.res.stdout + healed.res.stderr).slice(-800));

    // A deleted route leaves the store; restored bytes are measured again.
    fs.rmSync(path.join(distReuse, 'pass.html'));
    const gone = await okLine();
    report(gone.res.code === 0 && gone.counts !== null && gone.counts.ran === 0 && gone.counts.reused === 2
      && !savedRoutes().includes('pass.html'),
      'gate reuse deleted route leaves the store', 'exit ' + gone.res.code + ' :: ' + (gone.res.stdout + gone.res.stderr).slice(-800));
    fs.writeFileSync(path.join(distReuse, 'pass.html'), passHtml);
    const back = await okLine();
    report(back.res.code === 0 && back.counts !== null && back.counts.ran === 1 && back.counts.reused === 2,
      'gate reuse returned route is measured', 'exit ' + back.res.code + ' :: ' + (back.res.stdout + back.res.stderr).slice(-800));
    fs.rmSync(project, { recursive: true, force: true });
  }

  // The checker's dependency list names the checker itself and the dist
  // server chain, including integrations/lens/mockup-types.ts which
  // static-http.mjs imports.
  {
    const src = fs.readFileSync(GATE, 'utf8');
    report(src.includes('mockup-types.ts') && src.includes('dependsOn'),
      'gate reuse dependsOn names the checker and mockup-types', 'verify-first-paint.js does not list its real inputs');
  }

  // Registry entry.
  {
    const registry = JSON.parse(fs.readFileSync(GATES_JSON, 'utf8'));
    const gate = (registry.gates || []).find((g) => g.id === 'first-paint');
    const routes = gate && Array.isArray(gate.routes) ? gate.routes.slice().sort().join(',') : '';
    const ok = gate !== undefined
      && gate.blocking === true
      && routes === 'build-verify,default,page-assembly-finalize'
      && Array.isArray(gate.args) && gate.args.join(' ').includes('${project_path}')
      && gate.args.join(' ').includes('--dist-root ${dist_root}')
      && gate.timeout_ms === 600000;
    report(ok, 'verification-gates.json first-paint entry',
      ok ? '' : JSON.stringify(gate || null).slice(0, 800));
  }

  console.log('first-paint traces: ' + EFFECTIVE_TRACE_DIR);
  return failures === 0 ? 0 : 1;
}

main().then((code) => process.exit(code)).catch((error) => {
  console.error(error);
  process.exit(1);
});
