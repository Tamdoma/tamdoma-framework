#!/usr/bin/env node

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const yaml = require('js-yaml');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

const REPORT_NAME = '.script-execution-report.json';
const POLL_INTERVAL_MS = 500;
const POLL_DEADLINE_MS = 10000;
const OPEN_TAB_MAX_ATTEMPTS = 3;
const BLEPSIS_INSTALL = 'Install blepsis: \`git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install\` (Node 22+, Chrome-family browser).';

// Prepended to PATH for adapter spawns: '' normally, the fixture bin dir
// during --self-test so the stub blepsis shadows any real install.
let adapterPathPrefix = '';

// Real time normally, a virtual clock during --self-test: the stub adapter
// answers at once, so retry and poll waits advance now() without sleeping.
let clock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms))
};

function virtualClock() {
  let skippedMs = 0;
  return {
    now: () => Date.now() + skippedMs,
    sleep: (ms) => {
      skippedMs += ms;
      return Promise.resolve();
    }
  };
}

const PROVIDERS = {
  gtm: {
    globalExpression: (id) => `Object.prototype.hasOwnProperty.call(window.google_tag_manager || {}, ${JSON.stringify(id)})`,
    loaderMatch: (line, id) => line.includes('gtm.js') && line.includes(`id=${id}`)
  },
  'ga4-direct': {
    globalExpression: () => "typeof window.gtag === 'function'",
    loaderMatch: (line, id) => line.includes('gtag/js') && line.includes(`id=${id}`)
  }
};

// Consent Mode v2 signal keys (consent-lifecycle.md). The folded runtime
// state always reports all four; a key absent from every payload is denied.
const CONSENT_SIGNALS = ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization'];
const DENIED_MERGED = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
const GRANTED_MERGED = { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' };
const ANALYTICS_MERGED = { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };

// Evaluated in page context through `blepsis eval`. Reads the stored choice
// from localStorage ('granted'/'denied' are the legacy analytics-scope
// values), folds every array-like window.dataLayer entry whose [0] is
// 'consent' and [1] is 'default' or 'update' by merging [2] payloads in
// order, and prints JSON.stringify({choice, merged}) for the gate to parse.
const CONSENT_STATE_EXPRESSION = "(function(){var v=localStorage.getItem('analytics_consent');var c=null;if(v==='granted'||v==='denied'){c=v==='granted'?'accept':'reject'}else if(v!==null){try{var p=JSON.parse(v);c=(p&&p.choice)||null}catch(e){c=null}}var ks=['analytics_storage','ad_storage','ad_user_data','ad_personalization'];var m={};for(var i=0;i<ks.length;i++){m[ks[i]]='denied'}var dl=window.dataLayer||[];for(var j=0;j<dl.length;j++){var e=dl[j];if(e&&typeof e.length==='number'&&e[0]==='consent'&&(e[1]==='default'||e[1]==='update')&&e[2]&&typeof e[2]==='object'){for(var k=0;k<ks.length;k++){if(e[2][ks[k]]!==undefined){m[ks[k]]=e[2][ks[k]]}}}}return JSON.stringify({choice:c,merged:m})})()";

const BANNER_VISIBLE_EXPRESSION = "(()=>{const b=document.querySelector('[data-consent-accept]'); return (b && b.getClientRects().length > 0) ? 'visible' : 'hidden'})()";
const consentAcceptExpression = (expected) => `(()=>{const b=document.querySelector('[data-consent-accept]');if(!b)return 'missing';const start=window.dataLayer.length;b.click();const expected=${JSON.stringify(expected)};return window.dataLayer.slice(start).some(e=>e&&e[0]==='consent'&&e[1]==='update'&&e[2]&&Object.entries(expected).every(([key,value])=>e[2][key]===value||(value==='denied'&&e[2][key]===undefined)))?'clicked':'no_update'})()`;
// The external_cmp grant: dispatches the CMP decision the consent-lifecycle
// contract names, then scans the dataLayer tail appended since the dispatch
// for the consent update the bridge must forward. A bridge that never
// applies it (or never receives it, e.g. a document listener) answers
// 'no_update' and the gate refuses it.
const consentDispatchExpression = (expected) => {
  const payload = JSON.stringify(expected);
  return `(()=>{const start=(window.dataLayer||[]).length;window.dispatchEvent(new CustomEvent('consent_update',{detail:${payload}}));const expected=${payload};return (window.dataLayer||[]).slice(start).some(e=>e&&e[0]==='consent'&&e[1]==='update'&&e[2]&&Object.entries(expected).every(([key,value])=>e[2][key]===value||(value==='denied'&&e[2][key]===undefined)))?'dispatched':'no_update'})()`;
};
const CONSENT_REJECT_EXPRESSION = "(()=>{const b=document.querySelector('[data-consent-reject]'); if(!b) return 'missing'; b.click(); return 'clicked'})()";
const CONSENT_CLEAR_EXPRESSION = "(localStorage.removeItem('analytics_consent'), 'cleared')";
const consentSeedExpression = (value) => `(localStorage.setItem('analytics_consent', ${JSON.stringify(value)}), 'seeded')`;

function parseArgs(args) {
  const parsed = {
    projectPath: null,
    analyticsConfigPath: null,
    baseUrl: null,
    distRoot: null,
    selfTest: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--analytics-config-path') {
      parsed.analyticsConfigPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--base-url') {
      parsed.baseUrl = args[index + 1] || '';
      index += 1;
    } else if (arg === '--dist-root') {
      parsed.distRoot = args[index + 1] || '';
      index += 1;
    } else if (!arg.startsWith('--') && parsed.projectPath === null) {
      parsed.projectPath = arg;
    }
  }

  return parsed;
}

let lastAdapterInvocation = null;

function runAdapter(args) {
  lastAdapterInvocation = { file: 'blepsis', args };
  return new Promise((resolve) => {
    const child = spawn('blepsis', args, {
      env: { ...process.env, BLEPSIS_QUIET: '1', PATH: adapterPathPrefix + process.env.PATH },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const stdout = [];
    const stderr = [];
    child.stdout.on('data', (chunk) => stdout.push(chunk));
    child.stderr.on('data', (chunk) => stderr.push(chunk));
    child.on('error', (error) => {
      resolve({
        status: 1,
        stdout: '',
        stderr: `${String(error && error.message ? error.message : error)} ${BLEPSIS_INSTALL}`
      });
    });
    child.on('close', (code) => {
      resolve({
        status: typeof code === 'number' ? code : 1,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8')
      });
    });
  });
}

function adapterErrorEnvelope(stderr) {
  let envelope = null;
  for (const line of stderr.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed.code === 'string' && parsed.code) envelope = parsed;
    } catch (error) {
      void error;
    }
  }
  return envelope;
}

function adapterErrorCode(stderr) {
  const envelope = adapterErrorEnvelope(stderr);
  return envelope ? envelope.code : null;
}

function adapterRetryable(stderr) {
  const envelope = adapterErrorEnvelope(stderr);
  return envelope !== null && envelope.retryable === true;
}

function writeReport(projectPath, report) {
  const reportPath = path.join(projectPath, REPORT_NAME);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
}

function baseReport(overrides) {
  return {
    gate: 'script-execution',
    ts: new Date().toISOString(),
    provider: null,
    id: null,
    url: null,
    checks: { containerGlobal: null, loaderRequest: null },
    verdict: 'fail',
    ...overrides
  };
}

function listHtmlFiles(root) {
  if (!fs.existsSync(root)) return [];

  const entries = fs.readdirSync(root, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(root, entry.name);
    if (entry.isDirectory()) return listHtmlFiles(entryPath);
    if (entry.isFile() && entry.name.endsWith('.html')) return [entryPath];
    return [];
  });
}

function readConfig(configPath) {
  const content = fs.readFileSync(configPath, 'utf8');
  return yaml.load(content);
}

function mergedMatches(merged, expected) {
  return typeof merged === 'object' && merged !== null
    && CONSENT_SIGNALS.every((signal) => merged[signal] === expected[signal]);
}

function resolvePublicId(projectPath, container) {
  const sink = container && container.public_id_sink;
  if (!sink || typeof sink.path !== 'string' || typeof sink.key !== 'string') return null;
  const sinkPath = path.join(projectPath, sink.path);
  if (!fs.existsSync(sinkPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(sinkPath, 'utf8'));
    const value = parsed ? parsed[sink.key] : null;
    return typeof value === 'string' && value ? value : null;
  } catch (error) {
    void error;
    return null;
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function serveDist(distPath) {
  const server = http.createServer((request, response) => {
    const requestUrl = new URL(request.url, 'http://127.0.0.1');
    let pathname;
    try {
      pathname = decodeURIComponent(requestUrl.pathname);
    } catch (error) {
      void error;
      response.writeHead(400).end('Bad request');
      return;
    }
    const normalized = path.posix.normalize(pathname);
    if (normalized === '..' || normalized.startsWith('../') || normalized.startsWith('..\\')) {
      response.writeHead(404).end('Not found');
      return;
    }
    const relative = normalized.replace(/^\/+/, '') || 'index.html';
    const filePath = path.join(distPath, ...relative.split('/'));
    if (!filePath.startsWith(distPath + path.sep) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      response.writeHead(404).end('Not found');
      return;
    }
    const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': contentType }).end(fs.readFileSync(filePath));
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function pollContainerGlobal(target, expression, deadline) {
  for (;;) {
    const result = await runAdapter(['eval', target, expression]);
    if (result.status !== 0) {
      return { ok: false, error: result.stderr.trim() || `eval exited ${result.status}` };
    }
    if (result.stdout.trim() === 'true') return { ok: true };
    if (clock.now() >= deadline) return { ok: false };
    await clock.sleep(POLL_INTERVAL_MS);
  }
}

async function pollLoaderRequest(target, loaderMatch, deadline) {
  for (;;) {
    const result = await runAdapter(['network', target]);
    if (result.status !== 0) {
      return { ok: false, error: result.stderr.trim() || `network exited ${result.status}` };
    }
    if (result.stdout.split('\n').some((line) => loaderMatch(line))) return { ok: true };
    if (clock.now() >= deadline) return { ok: false };
    await clock.sleep(POLL_INTERVAL_MS);
  }
}

async function verifyScriptExecution(projectPath, analyticsConfigPath, baseUrl = '', distRoot = '') {
  const finish = (report, exitCode, stderrLine, stdoutLine) => {
    writeReport(projectPath, report);
    if (stderrLine) console.error(stderrLine);
    if (stdoutLine) console.log(stdoutLine);
    return exitCode;
  };

  // Populated once the config's privacy.consent block is read; every report
  // written afterwards carries it.
  let consentReport = null;
  const report = (overrides) => baseReport({ consent: consentReport, ...overrides });

  const asserted = assertDistRoot(projectPath, distRoot);
  if (asserted.error) {
    return finish(
      baseReport({ verdict: 'fail', reason: asserted.error.code }),
      1,
      `${asserted.error.code}: ${asserted.error.message}`
    );
  }
  const distPath = asserted.distRoot;

  if (!analyticsConfigPath) {
    return finish(
      baseReport({ verdict: 'noop', reason: 'no analytics_config_path provided' }),
      0,
      null,
      'script-execution: noop (no analytics config)'
    );
  }

  if (!fs.existsSync(analyticsConfigPath)) {
    return finish(
      baseReport({ verdict: 'noop', reason: `analytics config not found: ${analyticsConfigPath}` }),
      0,
      null,
      'script-execution: noop (analytics config not found)'
    );
  }

  const config = readConfig(analyticsConfigPath);
  const container = config && config.container;
  if (!container || !container.type) {
    return finish(
      baseReport({ verdict: 'noop', reason: 'analytics config declares no container' }),
      0,
      null,
      'script-execution: noop (no container declared)'
    );
  }

  const provider = PROVIDERS[container.type];
  if (!provider) {
    return finish(
      baseReport({ provider: String(container.type), verdict: 'fail', reason: 'SCRIPT_EXECUTION_PROVIDER_UNSUPPORTED' }),
      1,
      `SCRIPT_EXECUTION_PROVIDER_UNSUPPORTED: container.type ${container.type}`
    );
  }

  // Consent is required the same way verify-consent-lifecycle reads it: a
  // container config without privacy.consent is a named fail, never a throw
  // and never an implicit default.
  const consent = config.privacy && config.privacy.consent;
  if (!consent || typeof consent.mode !== 'string') {
    return finish(
      report({ provider: container.type, verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_MISSING' }),
      1,
      `SCRIPT_EXECUTION_CONSENT_MISSING: ${analyticsConfigPath}: privacy.consent is required when a container is declared`
    );
  }

  consentReport = { mode: consent.mode, default: consent.default };
  // Deny-first sites need a grant before the provider polls; mode none or a
  // granted default needs none. The framework's own provider instructions
  // load the loader on first paint with denied defaults, so the grant is
  // unconditional for deny-first rather than gated on a pre-grant check.
  const denyFirst =
    (consent.mode === 'simple_banner' || consent.mode === 'external_cmp')
    && consent.default === 'denied';
  // ad_signals true runs the ordered simple_banner consent cases from
  // consent-lifecycle.md (accept through legacy_granted) instead of the
  // single analytics-only grant; external_cmp forwarding is unchanged.
  const adsOnConsent = denyFirst && consent.mode === 'simple_banner' && consent.ad_signals === true;
  // mode none with a granted default: the default command alone must grant
  // the offered scope (all four signals with ad_signals true, analytics only
  // otherwise), checked as the folded consent state after load.
  const grantedDefault = consent.mode === 'none' && consent.default === 'granted';
  const grantedDefaultMerged = consent.ad_signals === true ? GRANTED_MERGED : ANALYTICS_MERGED;
  const grantStep = adsOnConsent
    ? 'consent cases'
    : consent.mode === 'simple_banner'
      ? 'click [data-consent-accept]'
      : 'consent_update dispatch';
  const id = resolvePublicId(projectPath, container);
  if (!id) {
    return finish(
      report({ provider: container.type, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ID_UNRESOLVED' }),
      1,
      `SCRIPT_EXECUTION_ID_UNRESOLVED: ${analyticsConfigPath}: public id not resolvable from declared sink`
    );
  }

  let baseOrigin = null;
  let htmlFiles;
  if (baseUrl) {
    try {
      const parsedBase = new URL(baseUrl);
      if (parsedBase.protocol !== 'http:' && parsedBase.protocol !== 'https:') throw new Error('unsupported protocol');
      baseOrigin = parsedBase.origin;
    } catch {
      return finish(
        report({ provider: container.type, id, verdict: 'fail', reason: 'SCRIPT_EXECUTION_BASE_URL_INVALID' }),
        1,
        `SCRIPT_EXECUTION_BASE_URL_INVALID: ${baseUrl}`
      );
    }
  } else {

    htmlFiles = listHtmlFiles(distPath).sort();
    if (htmlFiles.length === 0) {
      return finish(
        report({ provider: container.type, id, verdict: 'fail', reason: 'SCRIPT_EXECUTION_NO_HTML' }),
        1,
        `SCRIPT_EXECUTION_NO_HTML: ${distPath}`
      );
    }

  }

  let entryPathname;
  let origin;
  let server = null;
  if (baseOrigin !== null) {
    entryPathname = '/';
    origin = baseOrigin;
  } else {
    const rootIndex = path.join(distPath, 'index.html');
    const entryFile = fs.existsSync(rootIndex) ? rootIndex : htmlFiles[0];
    entryPathname = '/' + path.relative(distPath, entryFile).split(path.sep).join('/');
    server = await serveDist(distPath);
    origin = `http://127.0.0.1:${server.address().port}`;
  }
  let target = null;
  try {
    const url = new URL(entryPathname, origin).href;

    // open_tab spawns the daemon and browser: blepsis marks its whole
    // transient class retryable (launch, daemon-start, port_unreachable),
    // and under parallel lanes two consecutive starts can die, so a
    // bounded three-attempt run with a short settle absorbs the burst.
    let opened = null;
    for (let attempt = 1; attempt <= OPEN_TAB_MAX_ATTEMPTS; attempt += 1) {
      opened = await runAdapter(['open_tab']);
      if (opened.status === 0) break;
      const code = adapterErrorCode(opened.stderr) || 'adapter_failed';
      if (attempt >= OPEN_TAB_MAX_ATTEMPTS || !adapterRetryable(opened.stderr)) {
        return finish(
          report({ provider: container.type, id, url, verdict: 'fail', reason: code }),
          1,
          `SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab: ${code} (attempt ${attempt}/${OPEN_TAB_MAX_ATTEMPTS}): ${opened.stderr.trim().slice(0, 500)}`
        );
      }
      console.error(`SCRIPT_EXECUTION_ADAPTER_RETRY: open_tab: ${code}: retrying launch (attempt ${attempt}/${OPEN_TAB_MAX_ATTEMPTS})`);
      await clock.sleep(2000);
    }
    const targetMatch = opened.stdout.match(/Opened new tab:\s+(\S+)/);
    if (!targetMatch) {
      return finish(
        report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ADAPTER_FAILED' }),
        1,
        `SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab output missing target id: ${opened.stdout.trim().slice(0, 200)}`
      );
    }
    target = targetMatch[1];

    // navigate rides the same daemon as open_tab: a retryable envelope
    // (daemon_start_failed after a respawn, port_unreachable) gets the
    // same bounded retry instead of killing the gate. The consent cases
    // reload through the same helper for their fresh-navigation reads.
    const navigateWithRetry = async () => {
      for (let attempt = 1; attempt <= OPEN_TAB_MAX_ATTEMPTS; attempt += 1) {
        const navigated = await runAdapter(['navigate', target, url]);
        if (navigated.status === 0) return null;
        const code = adapterErrorCode(navigated.stderr) || 'adapter_failed';
        if (attempt >= OPEN_TAB_MAX_ATTEMPTS || !adapterRetryable(navigated.stderr)) {
          return finish(
            report({ provider: container.type, id, url, verdict: 'fail', reason: code }),
            1,
            `SCRIPT_EXECUTION_ADAPTER_FAILED: navigate: ${code} (attempt ${attempt}/${OPEN_TAB_MAX_ATTEMPTS}): ${navigated.stderr.trim().slice(0, 500)}`
          );
        }
        console.error(`SCRIPT_EXECUTION_ADAPTER_RETRY: navigate: ${code}: retrying (attempt ${attempt}/${OPEN_TAB_MAX_ATTEMPTS})`);
        await clock.sleep(2000);
      }
      return null;
    };

    const consentEvalFail = (stderr) => finish(
      report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_EVAL_FAIL' }),
      1,
      `SCRIPT_EXECUTION_CONSENT_EVAL_FAIL: ${analyticsConfigPath}: ${stderr.trim().slice(0, 500)}`
    );

    const consentAcceptUpdateFail = () => finish(
      report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_CASE_FAIL: accept' }),
      1,
      `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: accept: ${analyticsConfigPath}: accept did not queue a consent update granting the offered scope`
    );

    const runConsentEval = async (expression) => {
      const result = await runAdapter(['eval', target, expression]);
      if (result.status !== 0) return { error: consentEvalFail(result.stderr || `eval exited ${result.status}`) };
      return { output: result.stdout.trim() };
    };

    // blepsis prints the JSON.stringify result as one line; anything else
    // (empty output, an error string) is a parse failure, not a case fail.
    const readConsentState = async () => {
      const stateEval = await runConsentEval(CONSENT_STATE_EXPRESSION);
      if (stateEval.error !== undefined) return { error: stateEval.error };
      try {
        return { state: JSON.parse(stateEval.output) };
      } catch (error) {
        void error;
        return {
          error: finish(
            report({ provider: container.type, id, url, verdict: 'fail', reason: 'CONSENT_CHOICE_PARSE_FAIL' }),
            1,
            `CONSENT_CHOICE_PARSE_FAIL: ${analyticsConfigPath}: consent eval did not return JSON: ${stateEval.output.slice(0, 300)}`
          )
        };
      }
    };

    // One consent case assertion: the folded dataLayer state must match
    // the case's expected signal map; the stored choice and the banner's
    // DOM visibility are asserted when the case declares them. A saved
    // case proves persistence through the stored choice — the folded
    // restore alone cannot tell a re-shown banner from a hidden one.
    const assertConsentCase = async (caseName, expected) => {
      const read = await readConsentState();
      if (read.error !== undefined) return read.error;
      const state = read.state;
      const merged = state && state.merged;
      if (!mergedMatches(merged, expected.merged)) {
        return finish(
          report({ provider: container.type, id, url, verdict: 'fail', reason: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}` }),
          1,
          `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}: ${analyticsConfigPath}: merged ${JSON.stringify(merged)} expected ${JSON.stringify(expected.merged)}`
        );
      }
      if (expected.choice !== undefined) {
        const choice = state && typeof state.choice === 'string' ? state.choice : null;
        if (choice !== expected.choice) {
          return finish(
            report({ provider: container.type, id, url, verdict: 'fail', reason: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}` }),
            1,
            `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}: ${analyticsConfigPath}: stored choice ${JSON.stringify(choice)} expected ${JSON.stringify(expected.choice)}`
          );
        }
      }
      if (expected.banner !== undefined) {
        const banner = await runConsentEval(BANNER_VISIBLE_EXPRESSION);
        if (banner.error !== undefined) return banner.error;
        if (banner.output !== expected.banner) {
          return finish(
            report({ provider: container.type, id, url, verdict: 'fail', reason: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}` }),
            1,
            `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}: ${analyticsConfigPath}: banner ${banner.output || 'unreadable'} expected ${expected.banner}`
          );
        }
      }
      (consentReport.cases = consentReport.cases || []).push(caseName);
      return null;
    };

    const navigateFailed = await navigateWithRetry();
    if (navigateFailed !== null) return navigateFailed;

    // Deny-first grant: the declared path runs once, right after navigate
    // (which waits for load) and before the poll deadline is set, so both
    // first-paint and deferred loaders pass. ad_signals: true instead runs
    // the ordered consent cases; the provider polls still follow the
    // accepted state.
    if (denyFirst && !adsOnConsent) {
      const grantExpression = consent.mode === 'simple_banner'
        ? consentAcceptExpression(ANALYTICS_MERGED)
        : consentDispatchExpression(ANALYTICS_MERGED);
      const grantResult = await runAdapter(['eval', target, grantExpression]);
      if (grantResult.status !== 0) {
        return finish(
          report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ADAPTER_FAILED' }),
          1,
          `SCRIPT_EXECUTION_ADAPTER_FAILED: grant ${grantStep}: ${grantResult.stderr.trim().slice(0, 500) || `eval exited ${grantResult.status}`}`
        );
      }
      if (consent.mode === 'simple_banner') {
        const grantOutcome = grantResult.stdout.trim();
        consentReport.grant = { step: grantStep, result: grantOutcome };
        if (grantOutcome === 'missing') {
          return finish(
            report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING' }),
            1,
            `SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING: ${analyticsConfigPath}: no [data-consent-accept] control`
          );
        }
        if (grantOutcome === 'no_update') return consentAcceptUpdateFail();
        if (grantOutcome !== 'clicked') {
          return finish(
            report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ADAPTER_FAILED' }),
            1,
            `SCRIPT_EXECUTION_ADAPTER_FAILED: grant ${grantStep}: unexpected eval result: ${grantOutcome.slice(0, 200)}`
          );
        }
        // ads-off: the accept click must queue analytics_storage granted
        // with every ad signal denied and hide the banner.
        const acceptCase = await assertConsentCase('accept', { merged: ANALYTICS_MERGED, banner: 'hidden' });
        if (acceptCase !== null) return acceptCase;
      } else {
        const grantOutcome = grantResult.stdout.trim();
        consentReport.grant = { step: grantStep, result: grantOutcome };
        if (grantOutcome === 'no_update') {
          return finish(
            report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge' }),
            1,
            `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge: ${analyticsConfigPath}: consent_update dispatch did not queue a consent update granting the offered scope`
          );
        }
        if (grantOutcome !== 'dispatched') {
          return finish(
            report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ADAPTER_FAILED' }),
            1,
            `SCRIPT_EXECUTION_ADAPTER_FAILED: grant ${grantStep}: unexpected eval result: ${grantOutcome.slice(0, 200)}`
          );
        }
        consentReport.coverage = 'bridge';
      }
    } else if (grantedDefault) {
      const defaultCase = await assertConsentCase('default', { merged: grantedDefaultMerged });
      if (defaultCase !== null) return defaultCase;
    } else if (adsOnConsent) {
      // accept: nothing stored shows the banner over an all-denied fold;
      // the click grants the offered scope (all four signals) and hides it.
      const cleared = await runConsentEval(CONSENT_CLEAR_EXPRESSION);
      if (cleared.error !== undefined) return cleared.error;
      const acceptReload = await navigateWithRetry();
      if (acceptReload !== null) return acceptReload;
      const acceptFresh = await assertConsentCase('accept', { merged: DENIED_MERGED, choice: null, banner: 'visible' });
      if (acceptFresh !== null) return acceptFresh;
      const acceptResult = await runConsentEval(consentAcceptExpression(GRANTED_MERGED));
      if (acceptResult.error !== undefined) return acceptResult.error;
      if (acceptResult.output === 'missing') {
        return finish(
          report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING' }),
          1,
          `SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING: ${analyticsConfigPath}: no [data-consent-accept] control`
        );
      }
      if (acceptResult.output === 'no_update') return consentAcceptUpdateFail();
      if (acceptResult.output !== 'clicked') {
        return finish(
          report({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ADAPTER_FAILED' }),
          1,
          `SCRIPT_EXECUTION_ADAPTER_FAILED: grant ${grantStep}: unexpected eval result: ${acceptResult.output.slice(0, 200)}`
        );
      }
      consentReport.grant = { step: grantStep, result: 'clicked' };
      const acceptCase = await assertConsentCase('accept', { merged: GRANTED_MERGED, banner: 'hidden' });
      if (acceptCase !== null) return acceptCase;

      // accept_saved: a fresh navigation must restore the stored accept and
      // keep the banner hidden — a restored choice is not a fresh prompt.
      const acceptSavedReload = await navigateWithRetry();
      if (acceptSavedReload !== null) return acceptSavedReload;
      const acceptSavedCase = await assertConsentCase('accept_saved', { merged: GRANTED_MERGED, choice: 'accept', banner: 'hidden' });
      if (acceptSavedCase !== null) return acceptSavedCase;
    }

    const deadline = clock.now() + POLL_DEADLINE_MS;
    const globalResult = await pollContainerGlobal(target, provider.globalExpression(id), deadline);
    const loaderResult = await pollLoaderRequest(target, (line) => provider.loaderMatch(line, id), deadline);

    const checks = { containerGlobal: globalResult.ok, loaderRequest: loaderResult.ok };
    const pollError = globalResult.error || loaderResult.error || null;

    if (adsOnConsent) {
      // reject: nothing stored again, the reject control denies every
      // signal and hides the banner; reject_saved restores it on reload.
      const rejectClear = await runConsentEval(CONSENT_CLEAR_EXPRESSION);
      if (rejectClear.error !== undefined) return rejectClear.error;
      const rejectReload = await navigateWithRetry();
      if (rejectReload !== null) return rejectReload;
      const rejectResult = await runConsentEval(CONSENT_REJECT_EXPRESSION);
      if (rejectResult.error !== undefined) return rejectResult.error;
      if (rejectResult.output === 'missing') {
        return finish(
          report({ provider: container.type, id, url, checks, verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_REJECT_MISSING' }),
          1,
          `SCRIPT_EXECUTION_CONSENT_REJECT_MISSING: ${analyticsConfigPath}: no [data-consent-reject] control`
        );
      }
      if (rejectResult.output !== 'clicked') {
        return finish(
          report({ provider: container.type, id, url, checks, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ADAPTER_FAILED' }),
          1,
          `SCRIPT_EXECUTION_ADAPTER_FAILED: grant ${grantStep}: unexpected eval result: ${rejectResult.output.slice(0, 200)}`
        );
      }
      const rejectCase = await assertConsentCase('reject', { merged: DENIED_MERGED, banner: 'hidden' });
      if (rejectCase !== null) return rejectCase;
      const rejectSavedReload = await navigateWithRetry();
      if (rejectSavedReload !== null) return rejectSavedReload;
      const rejectSavedCase = await assertConsentCase('reject_saved', { merged: DENIED_MERGED, choice: 'reject', banner: 'hidden' });
      if (rejectSavedCase !== null) return rejectSavedCase;

      // Seeded stored choices assert the contract's restore rules on a
      // fresh navigation: a stored reject never promotes on scope expand,
      // a stored accept keeps only still-offered grants, and a legacy
      // bare 'granted' reads as an analytics-scope accept.
      for (const [caseName, seedValue, expectedMerged, expectedChoice] of [
        ['reject_scope_expand', JSON.stringify({ scope: ['analytics_storage'], choice: 'reject' }), DENIED_MERGED, 'reject'],
        ['accept_scope_change', JSON.stringify({ scope: ['analytics_storage'], choice: 'accept' }), ANALYTICS_MERGED, 'accept'],
        ['legacy_granted', 'granted', ANALYTICS_MERGED, 'accept']
      ]) {
        const seeded = await runConsentEval(consentSeedExpression(seedValue));
        if (seeded.error !== undefined) return seeded.error;
        const seededReload = await navigateWithRetry();
        if (seededReload !== null) return seededReload;
        const seededCase = await assertConsentCase(caseName, { merged: expectedMerged, choice: expectedChoice, banner: 'visible' });
        if (seededCase !== null) return seededCase;
      }
    }

    const consentSuffix = denyFirst ? ` (consent step: ${grantStep})` : '';
    if (globalResult.ok && loaderResult.ok) {
      return finish(
        report({ provider: container.type, id, url, checks, verdict: 'pass' }),
        0,
        null,
        'script-execution: ok'
      );
    }
    return finish(
      report({ provider: container.type, id, url, checks, verdict: 'fail', reason: `${pollError || 'checks did not hold within deadline'}${consentSuffix}` }),
      1,
      `SCRIPT_EXECUTION_FAILED: ${analyticsConfigPath}: containerGlobal=${checks.containerGlobal} loaderRequest=${checks.loaderRequest}${pollError ? ` (${pollError.slice(0, 300)})` : ''}${consentSuffix}`
    );
  } finally {
    if (target) {
      await runAdapter(['stop', target]);
    }
    if (server !== null) {
      await new Promise((resolve) => server.close(() => resolve()));
    }
  }
}

function readArtifact(fixtureRoot) {
  const reportPath = path.join(fixtureRoot, REPORT_NAME);
  if (!fs.existsSync(reportPath)) return null;
  return JSON.parse(fs.readFileSync(reportPath, 'utf8'));
}

function assertArtifact(name, fixtureRoot, expectations) {
  const artifact = readArtifact(fixtureRoot);
  if (!artifact) {
    console.error(`fixture ${name}: missing ${REPORT_NAME}`);
    return 1;
  }
  if (artifact.gate !== 'script-execution') {
    console.error(`fixture ${name}: artifact gate is ${artifact.gate}`);
    return 1;
  }
  if (artifact.verdict !== expectations.verdict) {
    console.error(`fixture ${name}: expected verdict ${expectations.verdict}, got ${artifact.verdict}`);
    return 1;
  }
  if (expectations.containerGlobal !== undefined && artifact.checks.containerGlobal !== expectations.containerGlobal) {
    console.error(`fixture ${name}: expected containerGlobal ${expectations.containerGlobal}, got ${artifact.checks.containerGlobal}`);
    return 1;
  }
  if (expectations.loaderRequest !== undefined && artifact.checks.loaderRequest !== expectations.loaderRequest) {
    console.error(`fixture ${name}: expected loaderRequest ${expectations.loaderRequest}, got ${artifact.checks.loaderRequest}`);
    return 1;
  }
  if (expectations.reason === true && typeof artifact.reason !== 'string') {
    console.error(`fixture ${name}: expected a recorded reason`);
    return 1;
  }
  if (typeof expectations.reason === 'string' && artifact.reason !== expectations.reason) {
    console.error(`fixture ${name}: expected reason ${expectations.reason}, got ${artifact.reason}`);
    return 1;
  }
  if (expectations.consent !== undefined) {
    const consent = artifact.consent;
    if (!consent || consent.mode !== expectations.consent.mode) {
      console.error(`fixture ${name}: expected consent.mode ${expectations.consent.mode}, got ${consent && consent.mode}`);
      return 1;
    }
    if (expectations.consent.grant !== undefined) {
      const grant = consent.grant;
      if (!grant || grant.step !== expectations.consent.grant.step || grant.result !== expectations.consent.grant.result) {
        console.error(`fixture ${name}: expected grant ${JSON.stringify(expectations.consent.grant)}, got ${JSON.stringify(grant)}`);
        return 1;
      }
    } else if (consent.grant !== undefined && consent.grant !== null) {
      console.error(`fixture ${name}: expected no recorded grant, got ${JSON.stringify(consent.grant)}`);
      return 1;
    }
    if (expectations.consent.coverage === null && consent.coverage !== undefined && consent.coverage !== null) {
      console.error(`fixture ${name}: expected no recorded coverage, got ${consent.coverage}`);
      return 1;
    }
    if (typeof expectations.consent.coverage === 'string' && consent.coverage !== expectations.consent.coverage) {
      console.error(`fixture ${name}: expected coverage ${expectations.consent.coverage}, got ${consent.coverage}`);
      return 1;
    }
  }
  return 0;
}

function scriptExecutionGateFixtureRoot() {
  return process.env.SCRIPT_EXECUTION_GATE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'script-execution-gate');
}

async function runFixture(name, options) {
  const fixtureRoot = path.join(scriptExecutionGateFixtureRoot(), options.fixture || name);
  const configPath = options.configPath !== undefined
    ? options.configPath
    : path.join(fixtureRoot, 'analytics-config.yaml');
  const stubStatePath = process.env.SCRIPT_EXECUTION_STUB_STATE;
  if (stubStatePath && fs.existsSync(stubStatePath)) fs.rmSync(stubStatePath, { force: true });
  const stubOpsPath = process.env.SCRIPT_EXECUTION_STUB_OPS;
  if (stubOpsPath && fs.existsSync(stubOpsPath)) fs.rmSync(stubOpsPath, { force: true });
  try {
    if (options.stubOpenTabFailures !== undefined) {
      process.env.SCRIPT_EXECUTION_STUB_OPEN_TAB_FAILURES = String(options.stubOpenTabFailures);
      process.env.SCRIPT_EXECUTION_STUB_OPEN_TAB_RETRYABLE = options.stubOpenTabRetryable === false ? 'false' : 'true';
    }
    const exitCode = await verifyScriptExecution(fixtureRoot, configPath, '', path.join(fixtureRoot, 'dist'));
    if (exitCode !== options.exit) {
      console.error(`fixture ${name}: expected exit ${options.exit}, got ${exitCode}`);
      return 1;
    }
    const artifactResult = assertArtifact(name, fixtureRoot, options.artifact);
    if (artifactResult !== 0) return artifactResult;
    if (options.ops !== undefined) {
      const ops = stubOpsPath && fs.existsSync(stubOpsPath)
        ? fs.readFileSync(stubOpsPath, 'utf8').split('\n').filter((line) => line !== '')
        : [];
      if (JSON.stringify(ops) !== JSON.stringify(options.ops)) {
        console.error(`fixture ${name}: expected ops ${JSON.stringify(options.ops)}, got ${JSON.stringify(ops)}`);
        return 1;
      }
    }
    console.log(`[PASS] ${name}`);
    return 0;
  } finally {
    delete process.env.SCRIPT_EXECUTION_STUB_OPEN_TAB_FAILURES;
    delete process.env.SCRIPT_EXECUTION_STUB_OPEN_TAB_RETRYABLE;
  }
}

async function selfTest() {
  // selftest-in-core: run fixtures against a temp copy. The self-test writes
  // .script-execution-report.json into each fixture root; under core's
  // parallel set that write lands inside the checkout while selftest's
  // checkout guard and member tests snapshot git state.
  const fixtureTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'script-execution-gate-'));
  fs.cpSync(path.join(__dirname, 'fixtures', 'script-execution-gate'), fixtureTmp, { recursive: true });
  process.env.SCRIPT_EXECUTION_GATE_FIXTURE_ROOT = fixtureTmp;
  const stubPath = path.join(scriptExecutionGateFixtureRoot(), 'bin', 'blepsis');
  if (!fs.existsSync(stubPath)) {
    console.error(`self-test stub adapter missing: ${stubPath}`);
    return 1;
  }
  adapterPathPrefix = path.join(scriptExecutionGateFixtureRoot(), 'bin') + ':';
  clock = virtualClock();
  process.env.SCRIPT_EXECUTION_STUB_STATE = path.join(os.tmpdir(), `script-execution-stub-${process.pid}.json`);
  process.env.SCRIPT_EXECUTION_STUB_OPS = path.join(os.tmpdir(), `script-execution-ops-${process.pid}.txt`);

  const cases = [
    ['gtm-pass', { exit: 0, artifact: { verdict: 'pass', containerGlobal: true, loaderRequest: true, consent: { mode: 'none' } } }],
    // One retryable launch failure: the single retry must recover the pass.
    ['open-tab-retry-pass', { exit: 0, fixture: 'gtm-pass', stubOpenTabFailures: 2, artifact: { verdict: 'pass' } }],
    // Two retryable launch failures: exactly one retry, so the run must fail.
    ['open-tab-retry-exhausted', { exit: 1, fixture: 'gtm-pass', stubOpenTabFailures: 3, artifact: { verdict: 'fail' } }],
    // A non-retryable open_tab failure: never retried, still fails.
    ['open-tab-nonretryable-fail', { exit: 1, fixture: 'gtm-pass', stubOpenTabFailures: 1, stubOpenTabRetryable: false, artifact: { verdict: 'fail' } }],
    ['gtm-missing-fail', { exit: 1, artifact: { verdict: 'fail' } }],
    ['no-config-noop', { exit: 0, artifact: { verdict: 'noop', reason: true } }],
    ['ga4-pass', { exit: 0, artifact: { verdict: 'pass', containerGlobal: true, loaderRequest: true, consent: { mode: 'none' } } }],
    // mode none + default granted: the emitted default must grant the
    // offered scope, all four signals with ad_signals true, analytics only
    // with ad_signals false; a mismatch either way fails before any poll.
    ['mode-none-ads-granted-pass', {
      exit: 0,
      artifact: { verdict: 'pass', containerGlobal: true, loaderRequest: true, consent: { mode: 'none' } },
      ops: ['navigate', 'consent_eval', 'poll_eval', 'poll_net', 'stop']
    }],
    ['mode-none-ads-denied-fail', {
      exit: 1,
      artifact: { verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_CASE_FAIL: default', consent: { mode: 'none' } },
      ops: ['navigate', 'consent_eval', 'stop']
    }],
    ['adsoff-granted-fail', {
      exit: 1,
      artifact: { verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_CASE_FAIL: default', consent: { mode: 'none' } },
      ops: ['navigate', 'consent_eval', 'stop']
    }],
    // #485: deny-first site whose loader only fires after the accept click.
    // The grant click must precede the polls; the report records the step.
    ['banner-deferred-pass', {
      exit: 0,
      artifact: {
        verdict: 'pass',
        containerGlobal: true,
        loaderRequest: true,
        consent: { mode: 'simple_banner', grant: { step: 'click [data-consent-accept]', result: 'clicked' } }
      },
      ops: ['navigate', 'grant_click', 'consent_eval', 'banner_eval', 'poll_eval', 'poll_net', 'stop']
    }],
    // Deny-first site that loads the provider on first paint: the grant
    // click is harmless and the pass is unchanged.
    ['banner-firstpaint-pass', {
      exit: 0,
      artifact: {
        verdict: 'pass',
        containerGlobal: true,
        loaderRequest: true,
        consent: { mode: 'simple_banner', grant: { step: 'click [data-consent-accept]', result: 'clicked' } }
      },
      ops: ['navigate', 'grant_click', 'consent_eval', 'banner_eval', 'poll_eval', 'poll_net', 'stop']
    }],
    // Deny-first site with no accept control: named fail before any poll.
    ['banner-accept-missing-fail', {
      exit: 1,
      artifact: {
        verdict: 'fail',
        reason: 'SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING',
        consent: { mode: 'simple_banner', grant: { step: 'click [data-consent-accept]', result: 'missing' } }
      },
      ops: ['navigate', 'grant_click', 'stop']
    }],
    // external_cmp: the window consent_update dispatch drives the bridge,
    // which loads the provider; the report records bridge coverage.
    ['external-cmp-pass', {
      exit: 0,
      artifact: {
        verdict: 'pass',
        containerGlobal: true,
        loaderRequest: true,
        consent: { mode: 'external_cmp', grant: { step: 'consent_update dispatch', result: 'dispatched' }, coverage: 'bridge' }
      },
      ops: ['navigate', 'grant_dispatch', 'poll_eval', 'poll_net', 'stop']
    }],
    // A bridge that does not load the provider fails naming the bridge:
    // the self-verifying dispatch sees no consent update queued.
    ['external-cmp-bridge-fail', {
      exit: 1,
      artifact: {
        verdict: 'fail',
        reason: 'SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge',
        consent: { mode: 'external_cmp', grant: { step: 'consent_update dispatch', result: 'no_update' }, coverage: null }
      },
      ops: ['navigate', 'grant_dispatch', 'stop']
    }],
    // A bridge listening on document never receives the window dispatch:
    // the gate refuses it even when an unconditional first-paint loader
    // passes the provider polls (the EmDash fixture false-pass shape).
    ['external-cmp-document-listener-fail', {
      exit: 1,
      artifact: {
        verdict: 'fail',
        reason: 'SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge',
        consent: { mode: 'external_cmp', grant: { step: 'consent_update dispatch', result: 'no_update' }, coverage: null }
      },
      ops: ['navigate', 'grant_dispatch', 'stop']
    }],
    // A container config without privacy.consent is a named fail, not a throw,
    // and the gate never reaches the browser.
    ['consent-missing-fail', {
      exit: 1,
      artifact: { verdict: 'fail', reason: 'SCRIPT_EXECUTION_CONSENT_MISSING' },
      ops: []
    }],
    ['missing-config-path', {
      exit: 0,
      configPath: path.join(scriptExecutionGateFixtureRoot(), 'missing-config-path', 'absent.yaml'),
      artifact: { verdict: 'noop', reason: true }
    }]
  ];

  try {
    let failures = 0;
    for (const [name, options] of cases) {
      const result = await runFixture(name, options);
      if (result !== 0) failures += 1;
    }

    if (!lastAdapterInvocation) {
      console.error('self-test: no adapter invocation recorded');
      failures += 1;
    } else {
      if (lastAdapterInvocation.file !== 'blepsis') {
        console.error(`self-test: adapter spawn file is ${lastAdapterInvocation.file}, expected blepsis`);
        failures += 1;
      }
      const adapterArg = lastAdapterInvocation.args[0] || '';
      if (!['open_tab', 'navigate', 'eval', 'network', 'stop'].includes(adapterArg)) {
        console.error(`self-test: adapter argv[0] ${adapterArg} is not a blepsis op name`);
        failures += 1;
      }
    }

    if (failures > 0) return 1;
    console.log('[PASS] script-execution fixtures verified');
    return 0;
  } finally {
    fs.rmSync(fixtureTmp, { recursive: true, force: true });
    const statePath = process.env.SCRIPT_EXECUTION_STUB_STATE;
    if (statePath && fs.existsSync(statePath)) fs.unlinkSync(statePath);
    delete process.env.SCRIPT_EXECUTION_STUB_STATE;
    const opsPath = process.env.SCRIPT_EXECUTION_STUB_OPS;
    if (opsPath && fs.existsSync(opsPath)) fs.unlinkSync(opsPath);
    delete process.env.SCRIPT_EXECUTION_STUB_OPS;
  }
}

const parsed = parseArgs(process.argv.slice(2));
const parsedDistRoot = parseDistRoot(process.argv.slice(2));
if (parsed.selfTest) {
  selfTest()
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack || error.message : String(error));
      process.exit(1);
    });
} else {
  const distRootError = parsedDistRoot.error;
  if (distRootError) {
    console.error(`${distRootError.code}: ${distRootError.message}`);
    process.exit(1);
  }
  verifyScriptExecution(
    path.resolve(parsed.projectPath || '.'),
    parsed.analyticsConfigPath || '',
    parsed.baseUrl || '',
    parsedDistRoot.distRoot || ''
  )
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack || error.message : String(error));
      process.exit(1);
    });
}
