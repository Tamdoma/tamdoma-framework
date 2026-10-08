#!/usr/bin/env node
/**
 * review-variants.mjs — measure rendered HTML variants through blepsis.
 *
 * Usage:
 *   review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir>
 *   review-variants.mjs --self-test
 *
 * Per top-level variant-*.html in --variants-dir (assets/ skipped) writes
 * variant-NN.json plus variant-NN-360.png and variant-NN-1440.png into --out.
 * JSON holds measured fields only; no verdicts.
 *
 * Pages are served over loopback HTTP (blepsis navigate is http-only);
 * the server injects a first-party probe script into served HTML so console
 * errors and failed subresource loads are observable without a CDP event op.
 * On-disk files are never modified; files[] sha256 hashes the on-disk bytes.
 *
 * Browser: one headless Chrome-family launch per run via page-measure.mjs,
 * pinned into an isolated BLEPSIS_RUNTIME_DIR via blepsis --port,
 * one tab per capture. Binary resolution: CDP_BROWSER_BINARY, then
 * CHROME_PATH, then PATH probe.
 * No usable browser -> "BROWSER_UNAVAILABLE" on stderr, non-zero exit, and
 * nothing written to --out.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dump as dumpYaml, load as loadYaml } from 'js-yaml';
import { readActiveSet, selectedArtifactDeps } from '../../../_shared/scripts/active-set.ts';
import { specPath } from '../../../../hooks/infrastructure/paths.ts';
import { serveStatic } from '../../../_shared/libraries/static-http.mjs';
import {
  capturePage, closeBrowser, closePage, evalOnPage, launchIsolatedBrowser,
  openPage, probeTransform, setViewport, VIEWPORTS,
} from '../../../_shared/libraries/page-measure.mjs';
import { EXPR_CONVERSION_ACTIONS, EXPR_FIRST_SCREEN } from './lib/landing-measures.mjs';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '..', '..', '..', '..', '..');
const FIXTURES_DIR = join(REPO_ROOT, '.claude', 'skills', 'test-audit-design-impeccable', 'test', 'variant-review-fixtures');
const LANDING_PLAN = join(FIXTURES_DIR, '_variant-assignments-landing.yaml');
const SELF_TEST_OUT = join(REPO_ROOT, '.temp', 'homepage-variant-process', 'rendered-variant-review');
const DISALLOWED_ASSET_EXT = new Set(['.otf', '.ttf', '.eot']);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fail(message, code = 1) {
  process.stderr.write(message + '\n');
  process.exit(code);
}

function parseArgs(argv) {
  const args = { selfTest: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--self-test') args.selfTest = true;
    else if (a === '--variants-dir') args.variantsDir = argv[++i];
    else if (a === '--plan') args.plan = argv[++i];
    else if (a === '--state') args.state = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else fail('Unknown argument: ' + a, 2);
  }
  return args;
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}



function disallowedFiles(variantsDir) {
  const assetsDir = join(variantsDir, 'assets');
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (DISALLOWED_ASSET_EXT.has(extname(entry.name).toLowerCase())) {
        out.push(p.slice(resolve(variantsDir).length + 1));
      }
    }
  };
  if (existsSync(assetsDir)) walk(assetsDir);
  return out.sort();
}

function planFields(plan, stem, file) {
  const variants = Array.isArray(plan?.variants) ? plan.variants : [];
  const num = stem.match(/^variant-(\d+)$/) ? Number(stem.slice(8)) : null;
  const nn = num === null ? null : String(num).padStart(2, '0');
  const entry = variants.find((v) => v && (
    (num !== null && (v.variant_number === num || v.unit_id === 'variant-' + nn || v.id === 'variant-' + nn))
    || v.id === stem || v.path === file));
  return {
    section_ids: entry?.section_ids ?? plan?.section_ids ?? [],
    hard_requirements: plan?.hard_requirements ?? [],
    industry_frame: plan?.industry_frame ?? null,
  };
}

function stemOf(file) {
  const m = basename(file).match(/^variant-(\d+)/);
  return m ? m[0] : basename(file).replace(/\.html$/i, '');
}

async function reviewVariant(browser, serverPort, requests, variantsDir, file, outDir, plan) {
  const stem = stemOf(file);
  const url = 'http://127.0.0.1:' + serverPort + '/' + file.split('/').map(encodeURIComponent).join('/');
  const requestBase = requests.length;
  const captures = {};
  for (const width of VIEWPORTS) {
    captures[width] = await capturePage(browser, url, width, join(outDir, stem + '-' + width + '.png'));
  }
  const measured = captures[VIEWPORTS[VIEWPORTS.length - 1]];
  const landing = plan?.meta?.landing === true;
  let firstScreen = null;
  let conversionActions = null;
  if (landing) {
    const target = await openPage(browser, url);
    try {
      firstScreen = {};
      for (const width of VIEWPORTS) {
        await setViewport(browser, target, width);
        firstScreen[String(width)] = await evalOnPage(browser, target, EXPR_FIRST_SCREEN);
      }
      conversionActions = await evalOnPage(browser, target, EXPR_CONVERSION_ACTIONS);
    } finally {
      await closePage(browser, target);
    }
  }

  const serverFailed = requests
    .slice(requestBase)
    .filter((r) => r.status >= 400 && r.path !== '/')
    .map((r) => 'http://127.0.0.1:' + serverPort + r.path);
  const failedRequests = [...new Set([...measured.failed_requests, ...serverFailed])];

  const htmlPath = join(variantsDir, file);
  const files = [{ path: file, sha256: sha256(htmlPath) }, ...selectedArtifactDeps(variantsDir, file)];

  const viewports = {};
  for (const width of VIEWPORTS) {
    viewports[String(width)] = {
      overflow_x_px: captures[width].overflow_x_px,
      screenshot: stem + '-' + width + '.png',
    };
  }

  return {
    file,
    files,
    browser: basename(browser.binaryPath),
    viewports,
    console_errors: measured.console_errors,
    request_hosts: measured.request_hosts,
    failed_requests: failedRequests,
    fonts_rendered: measured.fonts_rendered,
    focus_order: measured.focus_order,
    contrast_pairs: measured.contrast_pairs,
    reduced_motion_visibility: measured.reduced_motion_visibility,
    js_off_visibility: measured.js_off_visibility,
    motion_observed: measured.motion_observed,
    root_absolute_refs: measured.root_absolute_refs,
    disallowed_files: disallowedFiles(variantsDir),
    structure_signature: measured.structure_signature,
    ...(landing ? { first_screen: firstScreen, conversion_actions: conversionActions } : {}),
    ...planFields(plan, stem, file),
  };
}

async function run(variantsDir, planPath, outDir, statePath) {
  if (!existsSync(variantsDir)) fail('MISSING_INPUT: --variants-dir ' + variantsDir, 2);
  if (!existsSync(planPath)) fail('MISSING_INPUT: --plan ' + planPath, 2);
  const plan = loadYaml(readFileSync(planPath, 'utf8')) || {};

  const { artifacts } = readActiveSet({ variantsDir, assignmentsPath: planPath, statePath });
  if (artifacts.length === 0) {
    fail('MISSING_INPUT: --plan ' + planPath + ' declares no variants', 2);
  }
  if (artifacts.length === 1) {
    const fields = planFields(plan, stemOf(artifacts[0].path), artifacts[0].path);
    if (fields.section_ids.length === 0 && fields.hard_requirements.length === 0) {
      fail('PLAN_REQUIREMENTS_MISSING: ' + artifacts[0].path
        + ' — single-artifact review requires section_ids or hard_requirements in the plan', 1);
    }
  }

  let browser = null;
  if (artifacts.some((a) => !a.missing)) {
    browser = await launchIsolatedBrowser();
  }
  let server = null;
  try {
    mkdirSync(outDir, { recursive: true });
    const started = await serveStatic(variantsDir, probeTransform);
    server = started;

    for (const artifact of artifacts) {
      const stem = stemOf(artifact.path);
      if (artifact.missing) {
        writeFileSync(join(outDir, stem + '.json'),
          JSON.stringify({ file: artifact.path, missing_output: true, files: [] }, null, 2) + '\n');
        continue;
      }
      const result = await reviewVariant(
        browser, started.port, started.requests, variantsDir, artifact.path, outDir, plan);
      writeFileSync(join(outDir, stem + '.json'), JSON.stringify(result, null, 2) + '\n');
    }
    process.stdout.write('reviewed ' + artifacts.length + ' variant(s) -> ' + outDir + '\n');
  } finally {
    if (server) await server.close();
    if (browser) await closeBrowser(browser);
  }
}

// ---------------------------------------------------------------------------
// Self-test
// ---------------------------------------------------------------------------

const SELF_TEST_CASES = [
  {
    name: 'pass',
    check(json, outDir) {
      const errs = [];
      if (!existsSync(join(outDir, 'variant-01-360.png'))) errs.push('missing 360 png');
      if (!existsSync(join(outDir, 'variant-01-1440.png'))) errs.push('missing 1440 png');
      if (existsSync(join(outDir, 'variant-02.json'))) errs.push('assets/ decoy was reviewed');
      if (json.viewports['360'].overflow_x_px !== 0) errs.push('unexpected 360 overflow');
      if (json.viewports['1440'].overflow_x_px !== 0) errs.push('unexpected 1440 overflow');
      if (json.console_errors.length !== 0) errs.push('unexpected console errors');
      if (!json.files.some((f) => f.path === 'variant-01-pass.html' && f.sha256.length === 64)) errs.push('html missing from files[]');
      if (!json.files.some((f) => f.path === 'assets/icon.svg')) errs.push('asset missing from files[]');
      if (JSON.stringify(json.section_ids) !== JSON.stringify(['hero', 'services', 'contact'])) errs.push('section_ids not copied');
      if (JSON.stringify(json.hard_requirements) !== JSON.stringify(['hero section present', 'contact info visible'])) errs.push('hard_requirements not copied');
      if (json.industry_frame !== 'local-business') errs.push('industry_frame not copied');
      if (JSON.stringify(json.structure_signature.section_order) !== JSON.stringify(['hero', 'services', 'contact'])) errs.push('section_order wrong');
      if (json.focus_order.length < 2) errs.push('focus_order too short');
      return errs;
    },
  },
  { name: 'overflow-360', check: (j) => (j.viewports['360'].overflow_x_px > 0 && j.viewports['1440'].overflow_x_px === 0 ? [] : ['overflow_x_px not tripped at 360']) },
  { name: 'js-off-hidden', check: (j) => (j.js_off_visibility.text_chars_delta > 100 ? [] : ['js_off_visibility.text_chars_delta=' + j.js_off_visibility.text_chars_delta]) },
  { name: 'reduced-motion-hidden', check: (j) => (j.reduced_motion_visibility.newly_hidden.some((d) => d.includes('motion-panel')) ? [] : ['newly_hidden missing motion-panel']) },
  { name: 'console-error', check: (j) => (j.console_errors.some((e) => e.includes('console-error-fixture')) ? [] : ['console_errors empty']) },
  { name: 'root-absolute', check: (j) => (j.root_absolute_refs.some((r) => r.value === '/missing-root.png') ? [] : ['root_absolute_refs missing /missing-root.png']) },
  { name: 'otf-asset', check: (j) => (j.disallowed_files.some((f) => f.endsWith('font.otf')) ? [] : ['disallowed_files missing font.otf']) },
  { name: 'low-contrast', check: (j) => (j.contrast_pairs.some((p) => typeof p.ratio === 'number' && p.ratio < 3) ? [] : ['no low-ratio contrast pair']) },
  { name: 'no-motion', check: (j) => (Array.isArray(j.motion_observed) && j.motion_observed.length === 0 ? [] : ['motion_observed not empty']) },
  {
    name: 'approved-nav',
    plan: LANDING_PLAN,
    check(json) {
      const errs = [];
      if (!Array.isArray(json.conversion_actions) || json.conversion_actions.length !== 1) {
        errs.push('conversion_actions length=' + (json.conversion_actions ? json.conversion_actions.length : 'missing'));
      } else if (json.conversion_actions[0].destination !== '#signup') {
        errs.push('destination=' + json.conversion_actions[0].destination);
      }
      if (!json.first_screen || !json.first_screen['360'] || !json.first_screen['1440']) errs.push('first_screen missing a viewport');
      return errs;
    },
  },
  {
    name: 'two-actions',
    plan: LANDING_PLAN,
    check: (j) => (Array.isArray(j.conversion_actions) && j.conversion_actions.length === 2
      ? [] : ['conversion_actions length=' + (j.conversion_actions ? j.conversion_actions.length : 'missing')]),
  },
  {
    name: 'two-variants',
    setup() {
      const dir = mkdtempSync(join(tmpdir(), 'rv-two-variants-'));
      writeFileSync(join(dir, 'variant-01.html'),
        '<!doctype html><html><head><title>v1</title></head><body><img src="missing-asset.png"><p>variant one</p></body></html>');
      writeFileSync(join(dir, 'variant-02.html'),
        '<!doctype html><html><head><title>v2</title></head><body><p>variant two clean</p></body></html>');
      return dir;
    },
    check(json, outDir) {
      const errs = [];
      if (!json.failed_requests.some((u) => u.endsWith('/missing-asset.png'))) errs.push('variant-01 failed_requests missing the 404');
      const second = JSON.parse(readFileSync(join(outDir, 'variant-02.json'), 'utf8'));
      if (second.failed_requests.length !== 0) errs.push('variant-02 failed_requests not empty: ' + JSON.stringify(second.failed_requests));
      return errs;
    },
  },
  {
    name: 'stray-html-skipped',
    setup() {
      const dir = mkdtempSync(join(tmpdir(), 'rv-stray-'));
      writeFileSync(join(dir, 'variant-01-keep.html'),
        '<!doctype html><html><head><title>v1</title></head><body><p>kept variant</p></body></html>');
      writeFileSync(join(dir, 'extra-scratch.html'),
        '<!doctype html><html><head><title>stray</title></head><body><p>stray page</p></body></html>');
      return dir;
    },
    check(json, outDir) {
      const errs = [];
      if (!existsSync(join(outDir, 'variant-01-360.png'))) errs.push('missing 360 png');
      if (readdirSync(outDir).some((f) => f.startsWith('extra-scratch'))) errs.push('stray html was reviewed');
      return errs;
    },
  },
  {
    name: 'missing-output',
    setup() {
      const dir = mkdtempSync(join(tmpdir(), 'rv-missing-'));
      writeFileSync(join(dir, 'extra-scratch.html'),
        '<!doctype html><html><head><title>stray</title></head><body><p>stray</p></body></html>');
      return dir;
    },
    extraVariants: [{ id: 'variant-02', path: 'variant-02-gone.html', section_ids: ['hero'] }],
    json: 'variant-02',
    check(json, outDir) {
      const errs = [];
      if (json.missing_output !== true) errs.push('missing_output not set');
      if (json.file !== 'variant-02-gone.html') errs.push('file=' + json.file);
      if (!Array.isArray(json.files) || json.files.length !== 0) errs.push('files not empty');
      if (readdirSync(outDir).some((f) => f.startsWith('extra-scratch'))) errs.push('stray html was reviewed');
      return errs;
    },
  },
  {
    name: 'single-no-requirements',
    setup() {
      const dir = mkdtempSync(join(tmpdir(), 'rv-noreq-'));
      writeFileSync(join(dir, 'variant-01.html'),
        '<!doctype html><html><head><title>v1</title></head><body><p>lone variant</p></body></html>');
      return dir;
    },
    dropRequirements: true,
    expectFail: 'PLAN_REQUIREMENTS_MISSING',
  },
];

// The fixture plans declare variants without a path key; each case resolves the
// declared entry against the variant-*.html files in its own dir and stamps the
// concrete path, then writes the merged plan to SELF_TEST_OUT.
function casePlanPath(c, caseDir) {
  const base = loadYaml(readFileSync(c.plan ?? join(FIXTURES_DIR, '_variant-assignments.yaml'), 'utf8')) || {};
  const variants = readdirSync(caseDir)
    .filter((f) => /^variant-\d+.*\.html$/i.test(f))
    .sort()
    .map((file) => {
      const stem = file.match(/^variant-\d+/)[0];
      const num = Number(stem.slice('variant-'.length));
      const declared = (Array.isArray(base.variants) ? base.variants : [])
        .find((v) => v && (v.variant_number === num || v.unit_id === stem || v.id === stem || v.path === file));
      return { ...(declared ?? { variant_number: num, unit_id: stem }), path: file };
    });
  for (const extra of c.extraVariants ?? []) variants.push(extra);
  const plan = { ...base, variants };
  if (c.dropRequirements) {
    delete plan.hard_requirements;
    delete plan.section_ids;
    for (const v of variants) delete v.section_ids;
  }
  const planPath = join(SELF_TEST_OUT, c.name + '.plan.yaml');
  writeFileSync(planPath, dumpYaml(plan));
  return planPath;
}

async function selfTest() {
  // Pin --state to a nonexistent file so a live workspace selection record can
  // never contaminate the self-test.
  const noState = join(SELF_TEST_OUT, 'no-state.md');
  const log = [];
  const results = [];
  mkdirSync(SELF_TEST_OUT, { recursive: true });

  for (const c of SELF_TEST_CASES) {
    const caseDir = c.setup ? c.setup() : join(FIXTURES_DIR, c.name);
    const outDir = join(SELF_TEST_OUT, c.name);
    rmSync(outDir, { recursive: true, force: true });
    try {
      const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url),
        '--variants-dir', caseDir, '--plan', casePlanPath(c, caseDir), '--state', noState, '--out', outDir],
        { encoding: 'utf8', timeout: 120000 });
      const errs = [];
      if (c.expectFail !== undefined) {
        if (r.status === 0) errs.push('exit 0, expected non-zero');
        else if (!(r.stderr || '').includes(c.expectFail)) {
          errs.push('stderr missing ' + c.expectFail + ': ' + (r.stderr || '').trim().slice(0, 200));
        }
      } else {
        if (r.status !== 0) errs.push('exit ' + r.status + ': ' + (r.stderr || '').trim().slice(0, 200));
        const stem = c.json ?? 'variant-01';
        const jsonPath = join(outDir, stem + '.json');
        if (errs.length === 0 && !existsSync(jsonPath)) errs.push(stem + '.json missing');
        if (errs.length === 0) {
          const json = JSON.parse(readFileSync(jsonPath, 'utf8'));
          errs.push(...c.check(json, outDir));
        }
      }
      results.push({ name: c.name, errs });
      log.push('=== ' + c.name + ' ===\n' + (r.stderr || '').trim() + '\n' + errs.join('\n'));
    } finally {
      if (c.setup) rmSync(caseDir, { recursive: true, force: true });
    }
  }

  // Missing-browser case: explicit nonexistent binary must yield BROWSER_UNAVAILABLE and no files.
  const mbOut = join(SELF_TEST_OUT, 'missing-browser');
  rmSync(mbOut, { recursive: true, force: true });
  const mb = spawnSync(process.execPath, [fileURLToPath(import.meta.url),
    '--variants-dir', join(FIXTURES_DIR, 'pass'),
    '--plan', casePlanPath({ name: 'missing-browser' }, join(FIXTURES_DIR, 'pass')),
    '--state', noState, '--out', mbOut], {
    encoding: 'utf8', timeout: 60000,
    env: { ...process.env, CDP_BROWSER_BINARY: '/nonexistent/browser/binary' },
  });
  const mbErrs = [];
  if (mb.status === 0) mbErrs.push('exit 0, expected non-zero');
  if (!(mb.stderr || '').includes('BROWSER_UNAVAILABLE')) mbErrs.push('stderr missing BROWSER_UNAVAILABLE');
  if (existsSync(mbOut) && readdirSync(mbOut).length > 0) mbErrs.push('files written to out dir');
  results.push({ name: 'missing-browser', errs: mbErrs });
  log.push('=== missing-browser ===\n' + (mb.stderr || '').trim() + '\n' + mbErrs.join('\n'));

  writeFileSync(join(SELF_TEST_OUT, 'self-test.log'), log.join('\n') + '\n');
  let failed = 0;
  for (const r of results) {
    if (r.errs.length === 0) process.stdout.write('PASS ' + r.name + '\n');
    else { failed += 1; process.stdout.write('FAIL ' + r.name + ': ' + r.errs.join('; ') + '\n'); }
  }
  if (failed > 0) fail('self-test failures: ' + failed, 1);
  process.stdout.write('self-test ok: ' + results.length + ' cases, artifacts in ' + SELF_TEST_OUT + '\n');
}

// ---------------------------------------------------------------------------

const args = parseArgs(process.argv.slice(2));
if (args.selfTest) {
  await selfTest();
} else {
  if (!args.variantsDir || !args.plan || !args.out) {
    fail('Usage: review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir> [--state <state.md>] | --self-test', 2);
  }
  await run(args.variantsDir, args.plan, args.out, args.state ?? specPath('orchestrator', 'state.md'));
}
