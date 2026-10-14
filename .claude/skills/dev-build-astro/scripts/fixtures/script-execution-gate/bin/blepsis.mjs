#!/usr/bin/env node
// Stub adapter for the script-execution gate self-test. Simulates the
// blepsis control surface: navigate fetches the page over HTTP from the
// gate's own server, discovers loader script srcs, fetches them, and records
// container state that eval/network answer from.

import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const STATE_PATH = process.env.SCRIPT_EXECUTION_STUB_STATE || join(tmpdir(), 'script-execution-stub-state.json');

function readState() {
  if (!existsSync(STATE_PATH)) {
    return { gtmReady: false, gtmId: null, gtagReady: false, resources: [] };
  }
  return JSON.parse(readFileSync(STATE_PATH, 'utf8'));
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

async function navigate(url) {
  const state = { gtmReady: false, gtmId: null, gtagReady: false, resources: [] };
  const html = await fetchText(url);
  state.resources.push({ name: url, type: 'document', duration: 12, size: html.length });

  for (const src of loaderSrcs(html)) {
    const loaderUrl = new URL(src, url).href;
    try {
      const body = await fetchText(loaderUrl);
      state.resources.push({ name: loaderUrl, type: 'script', duration: 8, size: body.length });
      const idParam = new URL(loaderUrl).searchParams.get('id') || '';
      // Simulate execution: the container global only holds when the served
      // script actually installs it, like a real browser running the file.
      if (loaderUrl.includes('gtm.js') && body.includes('google_tag_manager')) {
        state.gtmReady = true;
        state.gtmId = idParam;
      }
      if (loaderUrl.includes('gtag/js') && body.includes('window.gtag')) {
        state.gtagReady = true;
      }
    } catch (error) {
      state.resources.push({ name: loaderUrl, type: 'script', duration: 3, size: 0 });
    }
  }

  writeState(state);
  console.log(`Navigated to ${url}`);
}

function evaluate(expression) {
  const state = readState();
  const gtmExpr = expression.match(/hasOwnProperty\.call\(window\.google_tag_manager \|\| \{\}, "([^"]+)"\)/);
  if (gtmExpr) {
    console.log(state.gtmReady && state.gtmId === gtmExpr[1] ? 'true' : 'false');
    return;
  }
  if (expression === "typeof window.gtag === 'function'") {
    console.log(state.gtagReady ? 'true' : 'false');
    return;
  }
  console.log('false');
}

function network() {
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
  await navigate(args[1]);
} else if (command === 'eval') {
  evaluate(args.slice(1).join(' '));
} else if (command === 'network') {
  network();
} else if (command === 'stop') {
  if (existsSync(STATE_PATH)) unlinkSync(STATE_PATH);
} else {
  console.error(`unknown stub command: ${command}`);
  process.exit(2);
}
