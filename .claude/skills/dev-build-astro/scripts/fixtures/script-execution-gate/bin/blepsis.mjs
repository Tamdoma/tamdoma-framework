#!/usr/bin/env node
// Stub adapter for the script-execution gate self-test. Simulates the
// blepsis control surface: navigate fetches the page over HTTP from the
// gate's own server, discovers loader script srcs, fetches them, and records
// container state that eval/network answer from. Consent state is derived
// from the served HTML: a [data-consent-accept] marker models the banner
// accept control (data-consent-loader marks a deferred loader the click
// injects), and a consent_update listener in the HTML models the CMP bridge
// (data-bridge-loader marks the loader the bridge injects on dispatch).
// Every op appends a line to SCRIPT_EXECUTION_STUB_OPS so the self-test can
// assert grant-before-polls order. The fold eval answers the stored-choice
// shape {choice, merged}: merged starts from the page's emitted
// gtag('consent', 'default', {...}) payload (all denied when the page emits
// none), and after an accept click models the ads-off grant (analytics
// granted). The banner eval answers 'visible' until a choice lands, 'hidden'
// after.

import { appendFileSync, existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const STATE_PATH = process.env.SCRIPT_EXECUTION_STUB_STATE || join(tmpdir(), 'script-execution-stub-state.json');
const OPS_PATH = process.env.SCRIPT_EXECUTION_STUB_OPS || '';

function logOp(name) {
  if (OPS_PATH) appendFileSync(OPS_PATH, `${name}\n`);
}

function readState() {
  if (!existsSync(STATE_PATH)) {
    return {
      gtmReady: false,
      gtmId: null,
      gtagReady: false,
      resources: [],
      origin: null,
      accept: false,
      choice: null,
      bannerLoader: null,
      bridge: false,
      bridgeLoader: null
    };
  }
  return JSON.parse(readFileSync(STATE_PATH, 'utf8'));
}

const CONSENT_SIGNALS = ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization'];

// The page's consent default: the first gtag('consent', 'default', {...})
// payload in the served HTML, read as Consent Mode signal: state pairs.
function consentDefaults(html) {
  const block = html.match(/gtag\(\s*['"]consent['"]\s*,\s*['"]default['"]\s*,\s*\{([^}]*)\}/);
  const pairs = block ? Array.from(block[1].matchAll(/['"]?(\w+)['"]?\s*:\s*['"](granted|denied)['"]/g)) : [];
  return Object.fromEntries(pairs
    .filter(([, signal]) => CONSENT_SIGNALS.includes(signal))
    .map(([, signal, value]) => [signal, value]));
}

function writeState(state) {
  writeFileSync(STATE_PATH, JSON.stringify(state));
}

function loaderSrcs(html) {
  const srcs = [];
  const pattern = /<script[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    srcs.push(match[1]);
  }
  return srcs;
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`fetch ${url}: ${response.status}`);
  return response.text();
}

// Simulate execution of a fetched loader: the container global only holds
// when the served script actually installs it, like a real browser.
function markLoader(state, loaderUrl, body) {
  state.resources.push({ name: loaderUrl, type: 'script', duration: 8, size: body.length });
  const idParam = new URL(loaderUrl).searchParams.get('id') || '';
  if (loaderUrl.includes('gtm.js') && body.includes('google_tag_manager')) {
    state.gtmReady = true;
    state.gtmId = idParam;
  }
  if (loaderUrl.includes('gtag/js') && body.includes('window.gtag')) {
    state.gtagReady = true;
  }
}

async function injectLoader(state, relativeUrl) {
  const loaderUrl = new URL(relativeUrl, state.origin).href;
  try {
    const body = await fetchText(loaderUrl);
    markLoader(state, loaderUrl, body);
  } catch (error) {
    state.resources.push({ name: loaderUrl, type: 'script', duration: 3, size: 0 });
  }
}

async function navigate(url) {
  const state = {
    gtmReady: false,
    gtmId: null,
    gtagReady: false,
    resources: [],
    origin: new URL(url).origin,
    accept: false,
    choice: null,
    bannerLoader: null,
    bridge: false,
    bridgeLoader: null
  };
  const html = await fetchText(url);
  state.resources.push({ name: url, type: 'document', duration: 12, size: html.length });

  // Derive consent state the way a browser would expose it: the accept
  // control is a DOM query away, a consent_update listener in the page is
  // the CMP bridge, and a data-* loader attribute is the deferred script
  // that the click/dispatch would inject.
  state.accept = html.includes('data-consent-accept');
  const bannerMatch = html.match(/data-consent-loader=["']([^"']+)["']/);
  state.bannerLoader = bannerMatch ? bannerMatch[1] : null;
  // The bridge models a real browser's dispatch: window.dispatchEvent does
  // not propagate to document, so only a listener registered on window
  // (spelled window.addEventListener or bare) receives the event. A listener
  // on document or an element is a bridge that never fires.
  state.bridge = /(?:^|[^\w$.])(?:window\.)?addEventListener\(\s*['"]consent_update['"]\s*,/.test(html);
  const bridgeMatch = html.match(/data-bridge-loader=["']([^"']+)["']/);
  state.bridgeLoader = bridgeMatch ? bridgeMatch[1] : null;
  state.defaults = consentDefaults(html);

  for (const src of loaderSrcs(html)) {
    const loaderUrl = new URL(src, url).href;
    try {
      const body = await fetchText(loaderUrl);
      markLoader(state, loaderUrl, body);
    } catch (error) {
      state.resources.push({ name: loaderUrl, type: 'script', duration: 3, size: 0 });
    }
  }

  writeState(state);
  console.log(`Navigated to ${url}`);
}

async function evaluate(expression) {
  const state = readState();
  const gtmExpr = expression.match(/hasOwnProperty\.call\(window\.google_tag_manager \|\| \{\}, "([^"]+)"\)/);
  if (gtmExpr) {
    logOp('poll_eval');
    console.log(state.gtmReady && state.gtmId === gtmExpr[1] ? 'true' : 'false');
    return;
  }
  if (expression === "typeof window.gtag === 'function'") {
    logOp('poll_eval');
    console.log(state.gtagReady ? 'true' : 'false');
    return;
  }
  // Consent-state fold: the gate's dataLayer eval. The stub keeps no
  // dataLayer, so the fold starts from the page's emitted default and the
  // accepted choice maps to the ads-off grant shape.
  if (expression.includes('window.dataLayer') && expression.includes('analytics_consent')) {
    logOp('consent_eval');
    const denied = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    const base = { ...denied, ...(state.defaults || {}) };
    const merged = state.choice === 'accept' ? { ...base, analytics_storage: 'granted' } : base;
    console.log(JSON.stringify({ choice: state.choice, merged }));
    return;
  }
  // Banner visibility: the gate's getClientRects probe. The stub models
  // the contract: the banner shows until a stored choice exists.
  if (expression.includes('getClientRects')) {
    logOp('banner_eval');
    console.log(state.choice === null ? 'visible' : 'hidden');
    return;
  }
  if (expression.includes('[data-consent-reject]')) {
    logOp('reject_click');
    state.choice = 'reject';
    writeState(state);
    console.log('clicked');
    return;
  }
  if (expression.includes('[data-consent-accept]')) {
    logOp('grant_click');
    if (!state.accept) {
      console.log('missing');
      return;
    }
    if (state.bannerLoader) await injectLoader(state, state.bannerLoader);
    state.choice = 'accept';
    writeState(state);
    console.log('clicked');
    return;
  }
  if (expression.includes('consent_update') && expression.includes('dispatchEvent')) {
    logOp('grant_dispatch');
    if (state.bridge && state.bridgeLoader) {
      await injectLoader(state, state.bridgeLoader);
      writeState(state);
    }
    // The self-checking dispatch reads the dataLayer tail for the consent
    // update its event would queue: only a window-registered bridge fires,
    // so a document listener answers no_update exactly as a real browser's
    // unchanged dataLayer would. The legacy expression returns true
    // regardless of listener presence; a bridge-less page fails the polls,
    // not the dispatch.
    if (expression.includes('dataLayer')) {
      console.log(state.bridge ? 'dispatched' : 'no_update');
      return;
    }
    console.log('true');
    return;
  }
  console.log('false');
}

function network() {
  logOp('poll_net');
  const state = readState();
  for (const entry of state.resources) {
    console.log(
      `${String(entry.duration).padStart(5)}ms  ${String(entry.size || '?').padStart(8)}B  ${entry.type.padEnd(8)}  ${entry.name}`
    );
  }
}

const [command, ...args] = process.argv.slice(2);

if (command === 'open_tab') {
  // Self-test hook: fail the first N open_tab calls with a real-shaped
  // blepsis launch envelope so the gate's launch retry can be exercised.
  const state = readState();
  const failBudget = parseInt(process.env.SCRIPT_EXECUTION_STUB_OPEN_TAB_FAILURES || '0', 10);
  const failures = typeof state.openTabFailures === 'number' ? state.openTabFailures : 0;
  if (failures < failBudget) {
    state.openTabFailures = failures + 1;
    writeState(state);
    const retryable = process.env.SCRIPT_EXECUTION_STUB_OPEN_TAB_RETRYABLE !== 'false';
    console.error(JSON.stringify({
      name: 'BrowserCoreError',
      code: 'browser_launch_failed',
      retryable,
      message: 'Browser launch failed: process exited before announcing DevTools (code=1, signal=null)'
    }));
    process.exit(1);
  }
  console.log('Opened new tab: stubtab1  about:blank');
} else if (command === 'navigate') {
  logOp('navigate');
  await navigate(args[1]);
} else if (command === 'eval') {
  await evaluate(args.slice(1).join(' '));
} else if (command === 'network') {
  network();
} else if (command === 'stop') {
  logOp('stop');
  if (existsSync(STATE_PATH)) unlinkSync(STATE_PATH);
} else {
  console.error(`unknown stub command: ${command}`);
  process.exit(2);
}
