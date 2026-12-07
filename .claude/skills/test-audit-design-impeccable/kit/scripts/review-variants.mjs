#!/usr/bin/env node
/**
 * review-variants.mjs — measure rendered HTML variants through blepsis.
 *
 * Usage:
 *   review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir>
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
import { createHash } from 'node:crypto';
import {
  existsSync, mkdirSync, readFileSync, writeFileSync,
} from 'node:fs';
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
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--variants-dir') args.variantsDir = argv[++i];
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

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.variantsDir || !args.plan || !args.out) {
    fail('Usage: review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir> [--state <state.md>]', 2);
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
