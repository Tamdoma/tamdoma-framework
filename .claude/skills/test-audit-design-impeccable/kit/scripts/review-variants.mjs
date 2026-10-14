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
 * CHROME_PATH, then the Playwright-managed Chromium of the installed
 * @playwright/test.
 * No usable browser -> "BROWSER_UNAVAILABLE" on stderr, non-zero exit, and
 * nothing written to --out.
 *
 * Shared-browser contract: run(variantsDir, planPath, outDir, statePath, deps)
 * with deps.browser injects a launch the caller owns (never closed here); each
 * reviewed artifact still gets its own openCaseBrowser context on that launch.
 * deps.signal (AbortSignal, optional) aborts in-flight artifact work by
 * disposing the open case context, then run's own teardown completes.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dump as dumpYaml, load as loadYaml } from 'js-yaml';
import { readActiveSet, selectedArtifactDeps } from '../../../_shared/scripts/active-set.ts';
import { specPath } from '../../../../hooks/infrastructure/paths.ts';
import { serveStatic } from '../../../_shared/libraries/static-http.mjs';
import {
  BrowserUnavailableError, capturePage, closeBrowser, closeCaseBrowser,
  closePage, evalOnPage, launchIsolatedBrowser, launchStats, openCaseBrowser, openPage,
  probeTransform, setViewport, VIEWPORTS,
} from '../../../_shared/libraries/page-measure.mjs';
import { EXPR_CONVERSION_ACTIONS, EXPR_FIRST_SCREEN } from './lib/landing-measures.mjs';
import { disallowedFiles } from './lib/disallowed-assets.mjs';
import { assertMapBinding, runMotionProbe } from './lib/motion-probe.mjs';
import { runPlaybackProbe } from './lib/playback-probe.mjs';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '..', '..', '..', '..', '..');
const FIXTURES_DIR = join(REPO_ROOT, '.claude', 'skills', 'test-audit-design-impeccable', 'test', 'variant-review-fixtures');
const LANDING_PLAN = join(FIXTURES_DIR, '_variant-assignments-landing.yaml');
// A caller that sets REVIEW_VARIANTS_SELF_TEST_OUT owns that dir: the self-test
// writes there and leaves it for the caller to read and remove.
const CALLER_SELF_TEST_OUT = process.env.REVIEW_VARIANTS_SELF_TEST_OUT;
let selfTestOut = CALLER_SELF_TEST_OUT;
const SELF_TEST_OUT = () => {
  if (selfTestOut === undefined) {
    const owned = mkdtempSync(join(tmpdir(), 'rendered-variant-review-'));
    // Owned scratch goes on every exit path: success, fail() and a throw.
    process.on('exit', () => rmSync(owned, { recursive: true, force: true }));
    selfTestOut = owned;
  }
  return selfTestOut;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fail(message, code = 1) {
  process.stderr.write(message + '\n');
  process.exit(code);
}

// Thrown by run() for input-validation failures; the CLI maps code
// MISSING_INPUT/INVALID_INPUT to exit 2 and everything else to exit 1.
export class ReviewVariantsError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'ReviewVariantsError';
    this.code = code;
  }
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

function variantUrl(serverPort, file) {
  return 'http://127.0.0.1:' + serverPort + '/' + file.split('/').map(encodeURIComponent).join('/');
}

async function reviewVariant(browser, serverPort, requests, variantsDir, file, outDir, plan) {
  const stem = stemOf(file);
  const url = variantUrl(serverPort, file);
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

export async function run(variantsDir, planPath, outDir, statePath, deps = {}) {
  if (!existsSync(variantsDir)) throw new ReviewVariantsError('MISSING_INPUT: --variants-dir ' + variantsDir, 'MISSING_INPUT');
  if (!existsSync(planPath)) throw new ReviewVariantsError('MISSING_INPUT: --plan ' + planPath, 'MISSING_INPUT');
  const plan = loadYaml(readFileSync(planPath, 'utf8')) || {};

  const { artifacts } = readActiveSet({ variantsDir, assignmentsPath: planPath, statePath });
  if (artifacts.length === 0) {
    throw new ReviewVariantsError('MISSING_INPUT: --plan ' + planPath + ' declares no variants', 'MISSING_INPUT');
  }
  if (artifacts.length === 1) {
    const fields = planFields(plan, stemOf(artifacts[0].path), artifacts[0].path);
    if (fields.section_ids.length === 0 && fields.hard_requirements.length === 0) {
      throw new ReviewVariantsError('PLAN_REQUIREMENTS_MISSING: ' + artifacts[0].path
        + ' — single-artifact review requires section_ids or hard_requirements in the plan', 'PLAN_REQUIREMENTS_MISSING');
    }
  }

  // deps.browser injects a caller-owned launch (never closed here); otherwise
  // deps.launch (default launchIsolatedBrowser) supplies one this run closes.
  let browser = deps.browser ?? null;
  const own = browser === null;
  if (browser === null && artifacts.some((a) => !a.missing)) {
    browser = await (deps.launch ?? launchIsolatedBrowser)();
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
      // Each artifact gets an isolated CDP browser context on the shared
      // launch; the measure and any probes for the artifact run on it.
      const caseBrowser = await openCaseBrowser(browser);
      // deps.signal lets the caller cancel this case: disposing the context
      // makes in-flight blepsis/CDP ops error out, and the finally below
      // re-runs closeCaseBrowser (already-disposed is tolerated). The aborted
      // re-check covers an abort landing between open and registration.
      if (deps.signal) {
        const abortCase = () => { closeCaseBrowser(caseBrowser).catch(() => {}); };
        deps.signal.addEventListener('abort', abortCase, { once: true });
        if (deps.signal.aborted) abortCase();
      }
      try {
        const result = await reviewVariant(
          caseBrowser, started.port, started.requests, variantsDir, artifact.path, outDir, plan);
        // Probe stage: a probe-map-<stem>.json the reviewing agent wrote into
        // --out during the measure window drives the recorded motion probe.
        // Malformed map JSON or an artifact identity mismatch is fail-closed:
        // the error propagates and the run dies, leaving earlier evidence.
        const mapPath = join(outDir, 'probe-map-' + stem + '.json');
        if (existsSync(mapPath)) {
          const map = JSON.parse(readFileSync(mapPath, 'utf8'));
          assertMapBinding(map, artifact.path, join(variantsDir, artifact.path));
          const probe = await runMotionProbe(caseBrowser, variantUrl(started.port, artifact.path), map);
          const probeName = stem + '-probe.json';
          writeFileSync(join(outDir, probeName), JSON.stringify(probe, null, 2) + '\n');
          result.motion_probe = probeName;
        } else {
          result.motion_probe = null;
        }
        // Playback stage: playback-probe-map-<stem>.json drives the video
        // playback probe (separate map schema and record). The serving
        // server's request log is passed so reduced_motion request counts are
        // real traffic. Same fail-closed rule as the motion stage.
        const playbackMapPath = join(outDir, 'playback-probe-map-' + stem + '.json');
        if (existsSync(playbackMapPath)) {
          const map = JSON.parse(readFileSync(playbackMapPath, 'utf8'));
          assertMapBinding(map, artifact.path, join(variantsDir, artifact.path));
          const playback = await runPlaybackProbe(
            caseBrowser, variantUrl(started.port, artifact.path), map, started.requests);
          const playbackName = stem + '-playback.json';
          writeFileSync(join(outDir, playbackName), JSON.stringify(playback, null, 2) + '\n');
          result.playback_probe = playbackName;
        } else {
          result.playback_probe = null;
        }
        writeFileSync(join(outDir, stem + '.json'), JSON.stringify(result, null, 2) + '\n');
      } finally {
        await closeCaseBrowser(caseBrowser);
      }
    }
    process.stdout.write('reviewed ' + artifacts.length + ' variant(s) -> ' + outDir + '\n');
  } finally {
    if (server) await server.close();
    if (own && browser) await closeBrowser(browser);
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
      if (json.motion_probe !== null) errs.push('motion_probe must be null without a probe map');
      return errs;
    },
  },
  { name: 'overflow-360', check: (j) => (j.viewports['360'].overflow_x_px > 0 && j.viewports['1440'].overflow_x_px === 0 ? [] : ['overflow_x_px not tripped at 360']) },
  { name: 'js-off-hidden', check: (j) => (j.js_off_visibility.text_chars_delta > 100 ? [] : ['js_off_visibility.text_chars_delta=' + j.js_off_visibility.text_chars_delta]) },
  { name: 'reduced-motion-hidden', check: (j) => (j.reduced_motion_visibility.newly_hidden.some((d) => d.includes('motion-panel')) ? [] : ['newly_hidden missing motion-panel']) },
  { name: 'console-error', check: (j) => (j.console_errors.some((e) => e.includes('console-error-fixture')) ? [] : ['console_errors empty']) },
  { name: 'root-absolute', check: (j) => (j.root_absolute_refs.some((r) => r.value === '/missing-root.png') ? [] : ['root_absolute_refs missing /missing-root.png']) },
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
  // Probe cases: each fixture dir carries probe-map-variant-01.json beside
  // its variant page; seed copies it into --out before the run so the probe
  // stage picks it up exactly as an agent-authored map would be.
  {
    name: 'probe-pass',
    seed(outDir) {
      copyFileSync(
        join(FIXTURES_DIR, 'probe-pass', 'probe-map-variant-01.json'),
        join(outDir, 'probe-map-variant-01.json'));
    },
    check(json, outDir) {
      const errs = [];
      if (json.motion_probe !== 'variant-01-probe.json') errs.push('motion_probe=' + json.motion_probe);
      const probePath = join(outDir, 'variant-01-probe.json');
      if (json.motion_probe !== null && !existsSync(probePath)) { errs.push('probe record missing'); return errs; }
      if (errs.length > 0) return errs;
      const probe = JSON.parse(readFileSync(probePath, 'utf8'));
      if (probe.schema !== 'motion-probe-v1') errs.push('probe schema=' + probe.schema);
      if (probe.artifact.path !== 'variant-01-reveal.html') errs.push('probe artifact.path=' + probe.artifact.path);
      const item = probe.items.find((i) => i.id === 'reveal-section');
      if (!item) errs.push('reveal-section item missing');
      else {
        if (item.status !== 'visible') errs.push('status=' + item.status);
        if (item.checks?.before?.visible !== false) errs.push('before.visible not false');
        if (item.checks?.after?.visible !== true) errs.push('after.visible not true');
        if (item.loads?.js_off !== 'not_visible') errs.push('loads.js_off=' + item.loads?.js_off);
        if (item.loads?.reduced_motion !== 'visible') errs.push('loads.reduced_motion=' + item.loads?.reduced_motion);
      }
      return errs;
    },
  },
  {
    name: 'probe-no-effect',
    seed(outDir) {
      copyFileSync(
        join(FIXTURES_DIR, 'probe-no-effect', 'probe-map-variant-01.json'),
        join(outDir, 'probe-map-variant-01.json'));
    },
    check(json, outDir) {
      const errs = [];
      if (json.motion_probe !== 'variant-01-probe.json') errs.push('motion_probe=' + json.motion_probe);
      const probe = JSON.parse(readFileSync(join(outDir, 'variant-01-probe.json'), 'utf8'));
      const item = probe.items.find((i) => i.id === 'hidden-panel');
      if (!item) errs.push('hidden-panel item missing');
      else {
        if (item.status !== 'control_no_effect') errs.push('status=' + item.status);
        if (item.controls?.[0]?.effect !== false) errs.push('control effect not false');
        if (item.checks?.after?.visible !== false) errs.push('after.visible not false');
      }
      return errs;
    },
  },
  {
    name: 'probe-unmapped',
    seed(outDir) {
      copyFileSync(
        join(FIXTURES_DIR, 'probe-unmapped', 'probe-map-variant-01.json'),
        join(outDir, 'probe-map-variant-01.json'));
    },
    check(json, outDir) {
      const errs = [];
      const probe = JSON.parse(readFileSync(join(outDir, 'variant-01-probe.json'), 'utf8'));
      const mapped = probe.items.find((i) => i.id === 'acc-panel');
      const unmapped = probe.items.find((i) => i.id === 'promo-video');
      if (mapped?.status !== 'visible') errs.push('acc-panel status=' + mapped?.status);
      if (!unmapped) errs.push('promo-video item missing');
      else {
        if (unmapped.status !== 'unknown') errs.push('unmapped status=' + unmapped.status);
        if (unmapped.next_action !== 'no video element in markup; confirm requirement or add target selector') {
          errs.push('next_action=' + unmapped.next_action);
        }
      }
      return errs;
    },
  },
  // Playback-probe cases: same seed mechanism as the motion probe, but the
  // map file is playback-probe-map-<stem>.json and the record is
  // variant-NN-playback.json. Media fixtures are committed binaries.
  {
    name: 'playback-content',
    seed(outDir) {
      copyFileSync(
        join(FIXTURES_DIR, 'playback-content', 'playback-probe-map-variant-01.json'),
        join(outDir, 'playback-probe-map-variant-01.json'));
    },
    check(json, outDir) {
      const errs = [];
      if (json.playback_probe !== 'variant-01-playback.json') errs.push('playback_probe=' + json.playback_probe);
      const probePath = join(outDir, 'variant-01-playback.json');
      if (json.playback_probe !== null && !existsSync(probePath)) { errs.push('playback record missing'); return errs; }
      if (errs.length > 0) return errs;
      const probe = JSON.parse(readFileSync(probePath, 'utf8'));
      if (probe.schema !== 'playback-probe-v1') errs.push('probe schema=' + probe.schema);
      const item = probe.items.find((i) => i.id === 'demo-content');
      if (!item) errs.push('demo-content item missing');
      else {
        if (item.status !== 'measured') errs.push('status=' + item.status);
        if (item.no_autoplay !== true) errs.push('no_autoplay=' + item.no_autoplay);
        if (item.controls_present !== true) errs.push('controls_present=' + item.controls_present);
        if (item.plays !== true) errs.push('plays=' + item.plays);
        if (item.paused_after_start !== true) errs.push('paused_after_start=' + item.paused_after_start);
        if (item.muted_false !== true) errs.push('muted_false=' + item.muted_false);
        if (item.seeked !== true) errs.push('seeked=' + item.seeked);
        if (!(item.caption_cues?.cue_count > 0)) errs.push('cue_count=' + JSON.stringify(item.caption_cues));
        if (item.caption_cues?.active_cue_seen !== true) errs.push('active_cue_seen=' + item.caption_cues?.active_cue_seen);
      }
      return errs;
    },
  },
  {
    name: 'playback-background-reduced-motion',
    seed(outDir) {
      copyFileSync(
        join(FIXTURES_DIR, 'playback-background-reduced-motion', 'playback-probe-map-variant-01.json'),
        join(outDir, 'playback-probe-map-variant-01.json'));
    },
    check(json, outDir) {
      const errs = [];
      if (json.playback_probe !== 'variant-01-playback.json') errs.push('playback_probe=' + json.playback_probe);
      const probe = JSON.parse(readFileSync(join(outDir, 'variant-01-playback.json'), 'utf8'));
      const item = probe.items.find((i) => i.id === 'hero-loop');
      if (!item) errs.push('hero-loop item missing');
      else {
        if (item.autoplayed_on_screen !== true) errs.push('autoplayed_on_screen=' + item.autoplayed_on_screen);
        if (item.paused_persists !== true) errs.push('paused_persists=' + item.paused_persists);
        if (item.reduced_motion?.video_requests !== 0) errs.push('rm video_requests=' + item.reduced_motion?.video_requests);
        if (item.reduced_motion?.poster_visible !== true) errs.push('rm poster_visible=' + item.reduced_motion?.poster_visible);
      }
      return errs;
    },
  },
  {
    name: 'playback-corrupt',
    seed(outDir) {
      copyFileSync(
        join(FIXTURES_DIR, 'playback-corrupt', 'playback-probe-map-variant-01.json'),
        join(outDir, 'playback-probe-map-variant-01.json'));
    },
    check(json, outDir) {
      const errs = [];
      const probe = JSON.parse(readFileSync(join(outDir, 'variant-01-playback.json'), 'utf8'));
      const item = probe.items.find((i) => i.id === 'corrupt-loop');
      if (!item) errs.push('corrupt-loop item missing');
      else {
        if (item.decode_failure !== true) errs.push('decode_failure=' + item.decode_failure);
        if (item.autoplay_denied !== false) errs.push('autoplay_denied=' + item.autoplay_denied);
      }
      return errs;
    },
  },
  {
    name: 'playback-no-map',
    dir: join(FIXTURES_DIR, 'pass'),
    check: (j) => (j.playback_probe === null
      ? [] : ['playback_probe=' + j.playback_probe]),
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
  const planPath = join(SELF_TEST_OUT(), c.name + '.plan.yaml');
  writeFileSync(planPath, dumpYaml(plan));
  return planPath;
}

const SELF_TEST_CONCURRENCY = 4;
const SELF_TEST_TIMEOUT_MS = 120000;
// After a deadline abort, how long runSelfTestCase waits for the cancelled
// run's teardown (context dispose, server close, out writes) before reporting.
const TEARDOWN_GRACE_MS = 90000;

// Async child run with a per-case deadline. The child is spawned detached so a
// deadline kill takes the whole process group: the reviewed run launches its
// own Chrome grandchild through page-measure.mjs, and a killed child cannot
// run its own finally cleanup.
function runCaseChild(argv, opts, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, argv, { ...opts, detached: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { process.kill(-child.pid, 'SIGKILL'); }
      catch { try { child.kill('SIGKILL'); } catch {} }
    }, timeoutMs);
    child.on('error', (e) => { stderr += String(e) + '\n'; });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ status: code, signal, stdout, stderr, timedOut });
    });
  });
}

export async function runSelfTestCase(c, noState, sharedBrowser) {
  const started = Date.now();
  const caseDir = c.setup ? c.setup() : (c.dir ?? join(FIXTURES_DIR, c.name));
  const outDir = join(SELF_TEST_OUT(), c.name);
  rmSync(outDir, { recursive: true, force: true });
  if (c.seed) { mkdirSync(outDir, { recursive: true }); c.seed(outDir); }
  try {
    let r;
    let teardownTimedOut = false;
    if (c.kind === 'missing-browser') {
      // In-process proof: a bogus CDP_BROWSER_BINARY makes the launch throw
      // BrowserUnavailableError. This case runs serially before the shared
      // launch (see selfTest), so the env save/restore can never overlap
      // another case's browser use.
      const saved = process.env.CDP_BROWSER_BINARY;
      process.env.CDP_BROWSER_BINARY = '/nonexistent/browser/binary';
      try {
        const leaked = await launchIsolatedBrowser();
        await closeBrowser(leaked);
        r = { status: 0, stderr: '', browserUnavailable: false };
      } catch (err) {
        r = { status: 1, stderr: String(err.stack || err), browserUnavailable: err instanceof BrowserUnavailableError };
      } finally {
        if (saved === undefined) delete process.env.CDP_BROWSER_BINARY;
        else process.env.CDP_BROWSER_BINARY = saved;
      }
    } else if (c.name === 'pass') {
      // The one spawned-CLI integration case: argv/env/timeout unchanged.
      r = await runCaseChild([fileURLToPath(import.meta.url),
        '--variants-dir', caseDir, '--plan', casePlanPath(c, caseDir), '--state', noState, '--out', outDir],
        { env: c.env ?? process.env }, c.timeoutMs ?? SELF_TEST_TIMEOUT_MS);
    } else {
      // In-process on the shared launch under a per-case deadline (the
      // spawned case's runCaseChild timeout equivalent): a thrown error or
      // a timeout is the case's stderr-equivalent text for the report and
      // self-test.log. On deadline the run is aborted and joined under a
      // bounded grace so its teardown (context dispose, server close, out
      // writes) finishes before this case's finally deletes caseDir. running
      // keeps a no-op catch so a post-deadline settlement can never surface
      // as an unhandled rejection.
      const timeoutMs = c.timeoutMs ?? SELF_TEST_TIMEOUT_MS;
      const controller = new AbortController();
      let timer = null;
      const deadline = new Promise((resolve) => {
        timer = setTimeout(() => resolve({ status: 1, timedOut: true, stderr: '' }), timeoutMs);
      });
      const running = run(caseDir, casePlanPath(c, caseDir), outDir, noState,
        { browser: sharedBrowser, signal: controller.signal })
        .then(() => ({ status: 0, stderr: '' }))
        .catch((err) => ({ status: 1, stderr: String(err.stack || err) }));
      running.catch(() => {});
      try {
        r = await Promise.race([running, deadline]);
        if (r.timedOut) {
          controller.abort();
          let graceTimer = null;
          const grace = new Promise((resolve) => {
            graceTimer = setTimeout(() => resolve('grace'), TEARDOWN_GRACE_MS);
          });
          if ((await Promise.race([running.then(() => null), grace])) === 'grace') {
            teardownTimedOut = true;
          }
          clearTimeout(graceTimer);
        }
      } finally {
        clearTimeout(timer);
      }
    }
    const errs = [];
    if (c.name === 'pass' && !r.timedOut) {
      const launches = (r.stderr || '').split('\n').filter((l) => l.startsWith('page-measure: runtime /')).length;
      if (launches !== 1) errs.push('spawned CLI started ' + launches + ' browsers, expected 1');
    }
    if (r.timedOut) {
      errs.push('timed out after ' + ((c.timeoutMs ?? SELF_TEST_TIMEOUT_MS) / 1000) + 's');
      if (teardownTimedOut) errs.push('teardown did not finish within ' + (TEARDOWN_GRACE_MS / 1000) + 's');
    } else if (c.kind === 'missing-browser') {
      if (r.status === 0) errs.push('exit 0, expected non-zero');
      if (!(r.stderr || '').includes('BROWSER_UNAVAILABLE')) errs.push('stderr missing BROWSER_UNAVAILABLE');
      if (r.status !== 0 && r.browserUnavailable !== true) errs.push('error is not BrowserUnavailableError');
      if (existsSync(outDir) && readdirSync(outDir).length > 0) errs.push('files written to out dir');
    } else if (c.expectFail !== undefined) {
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
    return { name: c.name, errs, stderr: r.stderr || '', elapsed: (Date.now() - started) / 1000 };
  } finally {
    if (c.setup) rmSync(caseDir, { recursive: true, force: true });
  }
}

async function selfTest() {
  // A checkout write is drift for the checkout guard: scratch must sit outside.
  if (!relative(REPO_ROOT, SELF_TEST_OUT()).startsWith('..')) {
    fail('self-test scratch ' + SELF_TEST_OUT() + ' is inside the checkout ' + REPO_ROOT, 1);
  }
  // Pin --state to a nonexistent file so a live workspace selection record can
  // never contaminate the self-test.
  const noState = join(SELF_TEST_OUT(), 'no-state.md');
  const log = [];
  mkdirSync(SELF_TEST_OUT(), { recursive: true });

  // The missing-browser case mutates process.env.CDP_BROWSER_BINARY in-place;
  // run it serially and in-process before the shared launch so no pooled case
  // (spawned or in-process) can observe the poisoned env.
  const first = await runSelfTestCase({
    name: 'missing-browser',
    kind: 'missing-browser',
    dir: join(FIXTURES_DIR, 'pass'),
  }, noState, null);
  const results = new Array(SELF_TEST_CASES.length + 1);
  results[0] = first;
  log.push('=== ' + first.name + ' ===\n' + first.stderr.trim() + '\n' + first.errs.join('\n'));
  // One shared launch for every pooled in-process case; a launch failure
  // propagates once for the whole lane before any pooled case runs.
  const sharedBrowser = await launchIsolatedBrowser();
  let next = 0;
  let failed = 0;
  let slowest = null;
  try {
    async function worker() {
      while (next < SELF_TEST_CASES.length) {
        const i = next++;
        const done = await runSelfTestCase(SELF_TEST_CASES[i], noState, sharedBrowser);
        results[i + 1] = done;
        log.push('=== ' + done.name + ' ===\n' + done.stderr.trim() + '\n' + done.errs.join('\n'));
      }
    }
    await Promise.all(Array.from({ length: Math.min(SELF_TEST_CONCURRENCY, SELF_TEST_CASES.length) }, worker));
  } finally {
    await closeBrowser(sharedBrowser);
  }
  writeFileSync(join(SELF_TEST_OUT(), 'self-test.log'), log.join('\n') + '\n');
  slowest = results[0];
  for (const r of results) {
    if (r.elapsed > slowest.elapsed) slowest = r;
    if (r.errs.length === 0) process.stdout.write('PASS ' + r.name + ' (' + r.elapsed.toFixed(1) + 's)\n');
    else { failed += 1; process.stdout.write('FAIL ' + r.name + ' (' + r.elapsed.toFixed(1) + 's): ' + r.errs.join('; ') + '\n'); }
  }
  // Launch budget: the missing-browser proof never completes a launch and the
  // spawned CLI case launches in its own process, so only the shared launch
  // counts in this process.
  if (launchStats.launches !== 1) {
    failed += 1;
    process.stdout.write('FAIL launch-budget: ' + launchStats.launches + ' in-process browser launches, expected 1\n');
  }
  if (failed > 0) fail('self-test failures: ' + failed, 1);
  process.stdout.write('self-test ok: ' + results.length + ' cases, slowest ' + slowest.name
    + ' ' + slowest.elapsed.toFixed(1) + 's, artifacts in ' + SELF_TEST_OUT() + '\n');
}

// ---------------------------------------------------------------------------

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    await selfTest();
  } else {
    if (!args.variantsDir || !args.plan || !args.out) {
      fail('Usage: review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir> [--state <state.md>] | --self-test', 2);
    }
    try {
      await run(args.variantsDir, args.plan, args.out, args.state ?? specPath('orchestrator', 'state.md'));
    } catch (err) {
      if (err instanceof ReviewVariantsError && (err.code === 'MISSING_INPUT' || err.code === 'INVALID_INPUT')) {
        fail(err.message, 2);
      }
      fail(err instanceof Error ? (err.stack ?? err.message) : String(err), 1);
    }
  }
}
