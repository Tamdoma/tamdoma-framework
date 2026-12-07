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

// The consent verification decision boundary: shape selection, ordered
// cases, expressions and outcome interpretation live in
// lib/consent-verification.js. The gate supplies browser IO through blepsis;
// the consent-ad-signals test drives the same boundary against an in-process
// page double. No decision content lives in this file.
const {
  consentVerificationShape,
  runConsentWalk
} = require('./lib/consent-verification');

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
  // The shape decision is the production boundary in
  // lib/consent-verification.js: deny-first sites need a grant before the
  // provider polls (unconditional, since the framework's own provider
  // instructions load the loader on first paint with denied defaults);
  // ad_signals true runs the ordered simple_banner consent cases instead of
  // the single analytics-only grant; mode none with a granted default checks
  // the default command's folded state after load.
  const shape = consentVerificationShape(consent);
  const denyFirst = shape.denyFirst;
  const adsOnConsent = shape.adsOnConsent;
  const grantStep = shape.grantStep;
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

    // The browser host for the production consent walk: evaluate through
    // blepsis eval, navigate through the retry helper, compute the provider
    // polls when the walk reaches them. Every decision — shape, case order,
    // expectations, outcome interpretation — is the lib boundary's.
    const host = {
      evaluate: async (expression) => runAdapter(['eval', target, expression]),
      navigate: async () => {
        const navFailed = await navigateWithRetry();
        if (navFailed !== null) return { hostExit: navFailed };
        return null;
      },
      computePolls: async () => {
        const deadline = clock.now() + POLL_DEADLINE_MS;
        const globalResult = await pollContainerGlobal(target, provider.globalExpression(id), deadline);
        const loaderResult = await pollLoaderRequest(target, (line) => provider.loaderMatch(line, id), deadline);
        return {
          checks: { containerGlobal: globalResult.ok, loaderRequest: loaderResult.ok },
          pollError: globalResult.error || loaderResult.error || null
        };
      }
    };

    // Deny-first grant: the declared path runs once, right after navigate
    // (which waits for load) and before the poll deadline is set, so both
    // first-paint and deferred loaders pass. ad_signals true instead runs
    // the ordered consent cases; the provider polls follow at the walk's
    // boundary inside runConsentWalk.
    const navigateFailed = await navigateWithRetry();
    if (navigateFailed !== null) return navigateFailed;

    const walk = await runConsentWalk(consent, shape, host, analyticsConfigPath);
    if (walk.hostExit !== undefined) return walk.hostExit;
    if (!walk.ok) {
      if (walk.report !== undefined) {
        if (walk.report.grant !== undefined) consentReport.grant = walk.report.grant;
        if (walk.report.cases !== undefined) consentReport.cases = walk.report.cases;
        if (walk.report.coverage !== undefined) consentReport.coverage = walk.report.coverage;
      }
      const failureReport = { provider: container.type, id, url, verdict: 'fail', reason: walk.reason };
      if (walk.checks !== undefined) failureReport.checks = walk.checks;
      return finish(report(failureReport), 1, walk.message);
    }
    if (walk.report.grant !== undefined) consentReport.grant = walk.report.grant;
    if (walk.report.cases !== undefined) consentReport.cases = walk.report.cases;
    if (walk.report.coverage !== undefined) consentReport.coverage = walk.report.coverage;
    const checks = walk.checks;
    const pollError = walk.pollError;

    const consentSuffix = denyFirst ? ` (consent step: ${grantStep})` : '';
    if (checks.containerGlobal && checks.loaderRequest) {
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
