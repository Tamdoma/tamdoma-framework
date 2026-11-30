import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createFixtureRoot } from '../../../_shared/libraries/fixture-install/index.mjs';
import { mintBrowserRuntime, removeBrowserRuntime, stopBrowsersByProfile, browserEnvTags } from '../../../_shared/libraries/browser-owner/index.mjs';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const fx = createFixtureRoot(sourceDir, { installs: ['.', 'projects/distinct-ga4', 'projects/owned-none', 'projects/shared-gtm', 'projects/formspark-wired'] });
process.on('exit', () => fx.dispose());
const here = fx.fixtureDir;
const generatorPath = path.join(sourceDir, '..', '..', 'scripts', 'generate-status-pages.mjs');
const gtmDocPath = path.join(sourceDir, '..', '..', 'subroutines', 'analytics', 'gtm.md');
const consentDocPath = path.join(sourceDir, '..', '..', 'subroutines', 'analytics', 'consent-lifecycle.md');
const scriptsDir = path.join(sourceDir, '..', '..', 'scripts');
const CONSENT_PLACEHOLDER = '// Insert analytics/consent-lifecycle output here before GTM loads.';

// The component under test is the exact astro block from gtm.md
// "### 1. Create Analytics Component", never a hand-written copy; the consent
// placeholder is filled from consent-lifecycle.md "### 2. Map Consent
// Defaults" (the granted block matches the fixture's mode:none default).
function sectionBlock(doc, headingRe, lang) {
  const section = doc.slice(doc.search(headingRe));
  const match = new RegExp('```' + lang + '\\s*\\n([\\s\\S]*?)```').exec(section);
  if (!match) throw new Error('extraction: no ' + lang + ' fenced block under ' + headingRe);
  return match[1];
}

function extractedComponent() {
  const gtm = fs.readFileSync(gtmDocPath, 'utf-8');
  const consent = fs.readFileSync(consentDocPath, 'utf-8');
  const component = sectionBlock(gtm, /### 1\. Create Analytics Component/, 'astro');
  const defaults = sectionBlock(consent, /### 2\. Map Consent Defaults/, 'javascript');
  if (!defaults.includes("'analytics_storage': 'granted'")) {
    throw new Error('extraction: consent default block is not the granted form');
  }
  if (!component.includes(CONSENT_PLACEHOLDER)) {
    throw new Error('extraction: gtm.md component lacks the consent placeholder line');
  }
  return component.replace(CONSENT_PLACEHOLDER, defaults.trim());
}
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

// Playwright specs in execution order, including rebuilds of shared fixtures.
// 'generated' lists the generator's emission targets: run.js deletes them
// before each run so the generator writes them fresh every time.
const PROJECTS = [
  {
    name: 'shared-gtm',
    spec: 'e2e/shared-gtm.spec.ts',
    generated: ['src/pages/404.astro', 'src/pages/thank-you.astro', 'src/pages/form-error.astro'],
    expectReport(report) {
      assertSorted(report.written, ['src/pages/404.astro', 'src/pages/form-error.astro', 'src/pages/thank-you.astro'], 'written');
      check(report.transport === 'gtm', 'transport=gtm, got ' + report.transport);
      check(report.main_landmark === 'content', 'main_landmark=content, got ' + report.main_landmark);
      check(report.findings.length === 0, 'no findings, got ' + JSON.stringify(report.findings));
    },
  },
  {
    name: 'distinct-ga4',
    spec: 'e2e/distinct-ga4.spec.ts',
    generated: ['src/pages/404.astro', 'src/pages/merci/contact.astro', 'src/pages/merci/devis.astro', 'src/pages/form-error.astro'],
    expectReport(report) {
      assertSorted(report.written, [
        'src/pages/404.astro',
        'src/pages/form-error.astro',
        'src/pages/merci/contact.astro',
        'src/pages/merci/devis.astro',
      ], 'written');
      check(report.transport === 'ga4-direct', 'transport=ga4-direct, got ' + report.transport);
      check(report.lang === 'fr', 'lang=fr, got ' + report.lang);
      check(report.findings.length === 0, 'no findings, got ' + JSON.stringify(report.findings));
    },
  },
  {
    name: 'owned-none',
    spec: 'e2e/owned-none.spec.ts',
    generated: ['src/pages/404.astro', 'src/pages/info-thanks.astro', 'src/pages/form-error.astro'],
    authoredTarget: 'src/pages/thank-you.astro',
    expectReport(report) {
      assertSorted(report.written, ['src/pages/404.astro', 'src/pages/form-error.astro', 'src/pages/info-thanks.astro'], 'written');
      check(report.transport === 'none', 'transport=none, got ' + report.transport);
      check(
        report.preserved.length === 1 && report.preserved[0].path === 'src/pages/thank-you.astro',
        'preserved=[src/pages/thank-you.astro], got ' + JSON.stringify(report.preserved)
      );
      check(
        report.findings.some((f) => f.startsWith('STATUS_PAGE_REPAIR:src/pages/thank-you.astro:initStatusLead:')),
        'STATUS_PAGE_REPAIR finding for thank-you initStatusLead, got ' + JSON.stringify(report.findings)
      );
    },
  },
  {
    name: 'formspark-wired',
    spec: 'e2e/formspark-wired.spec.ts',
    generated: ['src/pages/404.astro', 'src/pages/contact-thanks.astro', 'src/pages/quote-thanks.astro', 'src/pages/form-error.astro'],
    expectReport(report) {
      assertSorted(
        report.written,
        ['src/pages/404.astro', 'src/pages/contact-thanks.astro', 'src/pages/form-error.astro', 'src/pages/quote-thanks.astro'],
        'written'
      );
      check(report.transport === 'none', 'transport=none, got ' + report.transport);
      check(report.main_landmark === 'content', 'main_landmark=content, got ' + report.main_landmark);
      check(report.findings.length === 0, 'no findings, got ' + JSON.stringify(report.findings));
    },
  },
  {
    name: 'shared-gtm[defer_gtm]',
    fixture: 'shared-gtm',
    spec: 'e2e/shared-gtm-deferred.spec.ts',
    run: runDeferredGtm,
  },
  {
    name: 'shared-gtm[extracted]',
    fixture: 'shared-gtm',
    spec: 'e2e/extracted-gtm.spec.ts',
    run: runExtractedGtm,
  },
];

function check(cond, what) {
  if (!cond) throw new Error('generator report check failed: ' + what);
}

function assertSorted(actual, expected, label) {
  check(
    JSON.stringify([...actual].sort()) === JSON.stringify([...expected].sort()),
    label + '=' + JSON.stringify(actual)
  );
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

async function generate(projectDir, name) {
  const gen = await run('node', [generatorPath, '--project', projectDir, '--forms', path.join(projectDir, 'forms.json')], { cwd: projectDir });
  process.stderr.write(gen.stderr);
  if (gen.code !== 0) { console.error('lead-trigger: ' + name + ' generator failed'); process.exit(1); }
  process.stdout.write(gen.stdout);
  return JSON.parse(gen.stdout);
}

async function build(projectDir, name) {
  // Stale generated types from a previous astro version poison config load.
  fs.rmSync(path.join(projectDir, '.astro'), { recursive: true, force: true });
  console.log('lead-trigger: ' + name + ' astro build...');
  const b = await run('bunx', ['astro', 'build'], { cwd: projectDir });
  process.stdout.write(b.stdout);
  process.stderr.write(b.stderr);
  if (b.code !== 0) { console.error('lead-trigger: ' + name + ' astro build failed'); process.exit(1); }
}

function createServer(distDir) {
  return http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (req.method === 'POST' && pathname === '/formspark-stub') {
      let body = '';
      req.on('data', (c) => { body += c.toString(); if (body.length > 1024 * 1024) req.destroy(); });
      req.on('end', () => {
        const params = new URLSearchParams(body);
        const redirect = params.get('_redirect');
        if (!redirect || !redirect.startsWith('/')) {
          res.writeHead(400, { 'Content-Type': 'text/plain' }).end('Missing _redirect');
          return;
        }
        res.writeHead(302, { Location: redirect }).end();
      });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    const rel = pathname.replace(/^\/+/, '');
    const candidates = [];
    if (rel === '') candidates.push('index.html');
    else if (pathname.endsWith('/')) candidates.push(rel + 'index.html');
    else if (!path.extname(rel)) candidates.push(rel + '/index.html', rel + '.html');
    else candidates.push(rel);
    const file = candidates
      .map((c) => path.join(distDir, c))
      .find((f) => f.startsWith(distDir + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=60',
    }).end(fs.readFileSync(file));
  });
}

async function serveSpec(distDir, spec, name, outputRoot) {
  // playwright empties the output dir per invocation; per-phase dirs keep every trace.
  const outputDir = path.join(outputRoot, name.replace(/[^a-z0-9_-]+/gi, '-'));
  const server = createServer(distDir);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  console.log('lead-trigger: ' + name + ' serving ' + distDir + ' on ' + baseUrl);
  try {
    const spec_ = await run('bunx', ['playwright', 'test', spec, '--project=chromium', '--output=' + outputDir], {
      cwd: here,
      env: { ...process.env, LEAD_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), },
    });
    process.stdout.write(spec_.stdout);
    process.stderr.write(spec_.stderr);
    return spec_.code === 0;
  } finally {
    await new Promise((resolve) => server.close(() => resolve()));
  }
}

function findTraces(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...findTraces(full));
    else if (ent.isFile() && ent.name === 'trace.zip') out.push(full);
  }
  return out;
}

async function main() {
  let failed = false;
  console.log('lead-trigger: fixture ' + here);
  const outputRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lead-e2e-'));

  for (const p of PROJECTS) {
    const projectDir = path.join(here, 'projects', p.fixture ?? p.name);
    if (p.run) {
      if (!await p.run(projectDir, p, outputRoot)) failed = true;
      continue;
    }

    for (const rel of p.generated) fs.rmSync(path.join(projectDir, rel), { force: true });

    let authoredBefore = null;
    if (p.authoredTarget) {
      authoredBefore = fs.readFileSync(path.join(projectDir, p.authoredTarget), 'utf-8');
    }

    console.log('lead-trigger: ' + p.name + ' generating status pages...');
    const report = await generate(projectDir, p.name);
    try {
      p.expectReport(report);
    } catch (e) {
      console.error('lead-trigger: ' + p.name + ' ' + e.message);
      failed = true;
    }
    if (report.skipped.length > 0) {
      console.error('lead-trigger: ' + p.name + ' generator skipped ' + JSON.stringify(report.skipped));
      failed = true;
    }

    if (p.authoredTarget) {
      const after = fs.readFileSync(path.join(projectDir, p.authoredTarget), 'utf-8');
      if (after !== authoredBefore) {
        console.error('lead-trigger: ' + p.name + ' authored target changed: ' + p.authoredTarget);
        failed = true;
      }
    }

    await build(projectDir, p.name);
    const ok = await serveSpec(path.join(projectDir, 'dist'), p.spec, p.name, outputRoot);
    if (!ok) { console.error('lead-trigger: ' + p.name + ' spec failed'); failed = true; }
  }

  const traces = findTraces(outputRoot);
  console.log('lead-trigger: trace artifacts:');
  if (traces.length === 0) console.log('  (none found under ' + outputRoot + ')');
  for (const t of traces) console.log('  ' + t);

  if (failed) { console.error('lead-trigger: FAILED'); process.exit(1); }
  console.log('lead-trigger: ok');
}

async function runDeferredGtm(gtmProjectDir, { name, spec }, outputRoot) {
  // Deferred consent: the same project rebuilt with defer_gtm:true. Cheaper than
  // cloning shared-gtm into a fourth project; the sink file is restored after.
  const sinkPath = path.join(gtmProjectDir, 'src', 'data', 'analytics.public.json');
  const sinkBefore = fs.readFileSync(sinkPath, 'utf-8');
  try {
    const sink = JSON.parse(sinkBefore);
    sink.defer_gtm = true;
    fs.writeFileSync(sinkPath, JSON.stringify(sink, null, 2) + '\n');
    await build(gtmProjectDir, name);
    const ok = await serveSpec(path.join(gtmProjectDir, 'dist'), spec, name, outputRoot);
    if (!ok) console.error('lead-trigger: shared-gtm deferred spec failed');
    return ok;
  } finally {
    fs.writeFileSync(sinkPath, sinkBefore);
  }
}

async function runExtractedGtm(gtmProjectDir, { name, spec }, outputRoot) {
  // Extracted component: the same project rebuilt with Analytics.astro written
  // from gtm.md's fenced block (consent filled), then the immediate-start cases
  // and the three dist gates. Runs after defer_gtm, which needs the project's
  // own consent-gated Analytics.astro. The component file is restored after.
  const componentPath = path.join(gtmProjectDir, 'src', 'components', 'Analytics.astro');
  const componentBefore = fs.readFileSync(componentPath, 'utf-8');
  let failed = false;
  try {
    fs.writeFileSync(componentPath, extractedComponent());
    await build(gtmProjectDir, name);
    const ok = await serveSpec(path.join(gtmProjectDir, 'dist'), spec, name, outputRoot);
    if (!ok) { console.error('lead-trigger: extracted spec failed'); failed = true; }

    const distDir = path.join(gtmProjectDir, 'dist');
    const analyticsConfig = path.join(gtmProjectDir, 'analytics-config.yaml');
    const browserRuntime = mintBrowserRuntime('lead-gate-');
    const profileDir = path.join(browserRuntime.dir, 'browser-profile');
    const gateEnv = {
      ...process.env,
      BLEPSIS_RUNTIME_DIR: browserRuntime.link,
      CDP_PROFILE_DIR: profileDir,
      ...browserEnvTags(browserRuntime.dir),
    };
    try {
      const launch = await run('blepsis', ['launch'], { env: gateEnv });
      if (launch.code !== 0) {
        throw new Error('lead-trigger: blepsis launch failed (' + launch.code + '): ' + launch.stderr);
      }
      const [port] = fs.readFileSync(path.join(profileDir, 'DevToolsActivePort'), 'utf8').split('\n');
      const { chromium } = createRequire(path.join(here, 'package.json'))('@playwright/test');
      const browser = await chromium.connectOverCDP('http://127.0.0.1:' + port);
      try {
        // Route at context scope before the gate opens its tab. The gate sees
        // the original loader URL and the global set by its fixture response.
        const [context] = browser.contexts();
        await context.route((url) => url.origin === 'https://www.googletagmanager.com', (route) => {
          if (new URL(route.request().url()).pathname !== '/gtm.js') return route.abort();
          return route.fulfill({ path: path.join(distDir, 'gtm.js') });
        });
        for (const gate of ['verify-consent-lifecycle.js', 'verify-analytics-id.js', 'verify-script-execution.js']) {
          console.log('lead-trigger: gate ' + gate + '...');
          const g = await run('node', [path.join(scriptsDir, gate), gtmProjectDir, '--analytics-config-path', analyticsConfig, '--dist-root', distDir], { cwd: gtmProjectDir, env: gateEnv });
          process.stdout.write(g.stdout);
          process.stderr.write(g.stderr);
          if (g.code !== 0) { console.error('lead-trigger: gate failed: ' + gate); failed = true; }
        }
      } finally {
        await browser.close();
      }
    } finally {
      stopBrowsersByProfile(profileDir);
      removeBrowserRuntime(browserRuntime);
    }
  } finally {
    fs.writeFileSync(componentPath, componentBefore);
  }
  return !failed;
}

main().catch((e) => { console.error(e); process.exit(1); });
