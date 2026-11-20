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

async function runGate(siteDir, distRoot, extraEnv = {}, extraArgs = []) {
  const env = { FIRST_PAINT_TRACE_DIR: EFFECTIVE_TRACE_DIR, ...process.env, ...extraEnv };
  delete env.NODE_PATH;
  return run(process.execPath, [GATE, siteDir, '--dist-root', distRoot, ...extraArgs], { env });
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

    let oldBaseline = null;
    for (let i = 0; i < 3; i += 1) {
      writeObservers(oldBytes);
      const measured = freshMeasurement();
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

  // Missing @playwright/test: the gate plus its local deps mirrored outside
  // the repo, so require('@playwright/test') cannot resolve.
  {
    const mirror = fs.mkdtempSync(path.join(os.tmpdir(), 'first-paint-noplaywright-'));
    const pairs = [
      [GATE, 'dev-build-astro/scripts/verify-first-paint.js'],
      [path.join(skillDir, 'scripts', 'lib', 'dist-dir.js'), 'dev-build-astro/scripts/lib/dist-dir.js'],
      [path.join(skillDir, '..', '_shared', 'libraries', 'browser-owner', 'index.mjs'), '_shared/libraries/browser-owner/index.mjs'],
      [path.join(skillDir, '..', '_shared', 'libraries', 'browser-owner', 'reaper.mjs'), '_shared/libraries/browser-owner/reaper.mjs'],
      [path.join(skillDir, '..', '_shared', 'libraries', 'static-http.mjs'), '_shared/libraries/static-http.mjs'],
      [path.join(skillDir, '..', '..', '..', 'integrations', 'lens', 'mockup-types.ts'), 'integrations/lens/mockup-types.ts'],
    ];
    const mirrorRoot = path.join(mirror, 'skill');
    for (const [src, rel] of pairs) {
      const dest = path.join(mirrorRoot, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
    const env = { ...process.env };
    delete env.NODE_PATH;
    const res = await run(process.execPath, [path.join(mirrorRoot, 'dev-build-astro', 'scripts', 'verify-first-paint.js'), siteDir, '--dist-root', makeDist(siteDir, 'deps', new Set(['/']))], { env });
    const output = res.stdout + res.stderr;
    report(res.code !== 0 && output.includes('FIRST_PAINT_PLAYWRIGHT_MISSING') && output.includes('bun install'),
      'gate case playwright-missing', 'exit ' + res.code + ' :: ' + output.slice(-800));
    fs.rmSync(mirror, { recursive: true, force: true });
  }

  // Chromium launch failure: point the browser search at an empty dir.
  {
    const emptyBrowsers = fs.mkdtempSync(path.join(os.tmpdir(), 'first-paint-nobrowser-'));
    const res = await runGate(siteDir, makeDist(siteDir, 'browser', new Set(['/'])), { PLAYWRIGHT_BROWSERS_PATH: emptyBrowsers });
    const output = res.stdout + res.stderr;
    report(res.code !== 0 && output.includes('FIRST_PAINT_CHROMIUM_MISSING') && output.includes('npx playwright install chromium'),
      'gate case chromium-missing', 'exit ' + res.code + ' :: ' + output.slice(-800));
    fs.rmSync(emptyBrowsers, { recursive: true, force: true });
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
      && typeof gate.timeout_ms === 'number' && gate.timeout_ms > 0;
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
