#!/usr/bin/env node

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const yaml = require('js-yaml');

const REPORT_NAME = '.script-execution-report.json';
const POLL_INTERVAL_MS = 500;
const POLL_DEADLINE_MS = 10000;
const NODE_BIN = 'node';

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

function parseArgs(args) {
  const parsed = {
    projectPath: null,
    analyticsConfigPath: null,
    browserCorePath: null,
    baseUrl: null,
    selfTest: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--analytics-config-path') {
      parsed.analyticsConfigPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--browser-core-path') {
      parsed.browserCorePath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--base-url') {
      parsed.baseUrl = args[index + 1] || '';
      index += 1;
    } else if (!arg.startsWith('--') && parsed.projectPath === null) {
      parsed.projectPath = arg;
    }
  }

  return parsed;
}

function adapterCandidates(flagPath) {
  if (flagPath) return [flagPath];
  const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
  return [
    path.join(repoRoot, '.claude', 'browser-core', 'scripts', 'browser-core.mjs')
  ];
}

function resolveAdapter(flagPath) {
  const candidates = adapterCandidates(flagPath);
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return null;
}

let lastAdapterInvocation = null;

function runAdapter(adapterPath, args) {
  const spawnArgs = [adapterPath, ...args];
  lastAdapterInvocation = { file: NODE_BIN, args: spawnArgs };
  return new Promise((resolve) => {
    const child = spawn(NODE_BIN, spawnArgs, {
      env: { ...process.env, BROWSER_CORE_QUIET: '1' },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const stdout = [];
    const stderr = [];
    child.stdout.on('data', (chunk) => stdout.push(chunk));
    child.stderr.on('data', (chunk) => stderr.push(chunk));
    child.on('error', (error) => {
      resolve({ status: 1, stdout: '', stderr: String(error && error.message ? error.message : error) });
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

function adapterErrorCode(stderr) {
  for (const line of stderr.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed.code === 'string' && parsed.code) return parsed.code;
    } catch (error) {
      void error;
    }
  }
  return null;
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pollContainerGlobal(adapterPath, target, expression, deadline) {
  for (;;) {
    const result = await runAdapter(adapterPath, ['eval', target, expression]);
    if (result.status !== 0) {
      return { ok: false, error: result.stderr.trim() || `eval exited ${result.status}` };
    }
    if (result.stdout.trim() === 'true') return { ok: true };
    if (Date.now() >= deadline) return { ok: false };
    await sleep(POLL_INTERVAL_MS);
  }
}

async function pollLoaderRequest(adapterPath, target, loaderMatch, deadline) {
  for (;;) {
    const result = await runAdapter(adapterPath, ['network', target]);
    if (result.status !== 0) {
      return { ok: false, error: result.stderr.trim() || `network exited ${result.status}` };
    }
    if (result.stdout.split('\n').some((line) => loaderMatch(line))) return { ok: true };
    if (Date.now() >= deadline) return { ok: false };
    await sleep(POLL_INTERVAL_MS);
  }
}

async function verifyScriptExecution(projectPath, analyticsConfigPath, browserCorePath, baseUrl = '') {
  const finish = (report, exitCode, stderrLine, stdoutLine) => {
    writeReport(projectPath, report);
    if (stderrLine) console.error(stderrLine);
    if (stdoutLine) console.log(stdoutLine);
    return exitCode;
  };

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

  const id = resolvePublicId(projectPath, container);
  if (!id) {
    return finish(
      baseReport({ provider: container.type, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ID_UNRESOLVED' }),
      1,
      `SCRIPT_EXECUTION_ID_UNRESOLVED: ${analyticsConfigPath}: public id not resolvable from declared sink`
    );
  }

  const distPath = path.join(projectPath, 'dist');
  let baseOrigin = null;
  let htmlFiles;
  if (baseUrl) {
    try {
      const parsedBase = new URL(baseUrl);
      if (parsedBase.protocol !== 'http:' && parsedBase.protocol !== 'https:') throw new Error('unsupported protocol');
      baseOrigin = parsedBase.origin;
    } catch {
      return finish(
        baseReport({ provider: container.type, id, verdict: 'fail', reason: 'SCRIPT_EXECUTION_BASE_URL_INVALID' }),
        1,
        `SCRIPT_EXECUTION_BASE_URL_INVALID: ${baseUrl}`
      );
    }
  } else {
    if (!fs.existsSync(distPath)) {
      return finish(
        baseReport({ provider: container.type, id, verdict: 'fail', reason: 'SCRIPT_EXECUTION_DIST_MISSING' }),
        1,
        `SCRIPT_EXECUTION_DIST_MISSING: ${distPath}`
      );
    }

    htmlFiles = listHtmlFiles(distPath).sort();
    if (htmlFiles.length === 0) {
      return finish(
        baseReport({ provider: container.type, id, verdict: 'fail', reason: 'SCRIPT_EXECUTION_NO_HTML' }),
        1,
        `SCRIPT_EXECUTION_NO_HTML: ${distPath}`
      );
    }
  }

  const adapterPath = resolveAdapter(browserCorePath);
  if (!adapterPath) {
    return finish(
      baseReport({ provider: container.type, id, verdict: 'fail', reason: 'SCRIPT_EXECUTION_BROWSER_CORE_MISSING' }),
      1,
      'SCRIPT_EXECUTION_BROWSER_CORE_MISSING: browser-core adapter not found in resolution ladder'
    );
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

    const opened = await runAdapter(adapterPath, ['open_tab']);
    if (opened.status !== 0) {
      const code = adapterErrorCode(opened.stderr) || 'adapter_failed';
      return finish(
        baseReport({ provider: container.type, id, url, verdict: 'fail', reason: code }),
        1,
        `SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab: ${code}: ${opened.stderr.trim().slice(0, 500)}`
      );
    }
    const targetMatch = opened.stdout.match(/Opened new tab:\s+(\S+)/);
    if (!targetMatch) {
      return finish(
        baseReport({ provider: container.type, id, url, verdict: 'fail', reason: 'SCRIPT_EXECUTION_ADAPTER_FAILED' }),
        1,
        `SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab output missing target id: ${opened.stdout.trim().slice(0, 200)}`
      );
    }
    target = targetMatch[1];

    const navigated = await runAdapter(adapterPath, ['navigate', target, url]);
    if (navigated.status !== 0) {
      const code = adapterErrorCode(navigated.stderr) || 'adapter_failed';
      return finish(
        baseReport({ provider: container.type, id, url, verdict: 'fail', reason: code }),
        1,
        `SCRIPT_EXECUTION_ADAPTER_FAILED: navigate: ${code}: ${navigated.stderr.trim().slice(0, 500)}`
      );
    }

    const deadline = Date.now() + POLL_DEADLINE_MS;
    const globalResult = await pollContainerGlobal(adapterPath, target, provider.globalExpression(id), deadline);
    const loaderResult = await pollLoaderRequest(adapterPath, target, (line) => provider.loaderMatch(line, id), deadline);

    const checks = { containerGlobal: globalResult.ok, loaderRequest: loaderResult.ok };
    const pollError = globalResult.error || loaderResult.error || null;
    if (globalResult.ok && loaderResult.ok) {
      return finish(
        baseReport({ provider: container.type, id, url, checks, verdict: 'pass' }),
        0,
        null,
        'script-execution: ok'
      );
    }
    return finish(
      baseReport({ provider: container.type, id, url, checks, verdict: 'fail', reason: pollError || 'checks did not hold within deadline' }),
      1,
      `SCRIPT_EXECUTION_FAILED: ${analyticsConfigPath}: containerGlobal=${checks.containerGlobal} loaderRequest=${checks.loaderRequest}${pollError ? ` (${pollError.slice(0, 300)})` : ''}`
    );
  } finally {
    if (target) {
      await runAdapter(adapterPath, ['stop', target]);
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
  if (expectations.reason && typeof artifact.reason !== 'string') {
    console.error(`fixture ${name}: expected a recorded reason`);
    return 1;
  }
  return 0;
}

function scriptExecutionGateFixtureRoot() {
  return process.env.SCRIPT_EXECUTION_GATE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'script-execution-gate');
}

async function runFixture(name, options) {
  const fixtureRoot = path.join(scriptExecutionGateFixtureRoot(), name);
  const stubPath = path.join(scriptExecutionGateFixtureRoot(), 'browser-core', 'scripts', 'browser-core.mjs');
  const configPath = options.configPath !== undefined
    ? options.configPath
    : path.join(fixtureRoot, 'analytics-config.yaml');
  const exitCode = await verifyScriptExecution(fixtureRoot, configPath, stubPath);
  if (exitCode !== options.exit) {
    console.error(`fixture ${name}: expected exit ${options.exit}, got ${exitCode}`);
    return 1;
  }
  const artifactResult = assertArtifact(name, fixtureRoot, options.artifact);
  if (artifactResult !== 0) return artifactResult;
  console.log(`[PASS] ${name}`);
  return 0;
}

async function selfTest() {
  const stubPath = path.join(scriptExecutionGateFixtureRoot(), 'browser-core', 'scripts', 'browser-core.mjs');
  if (!fs.existsSync(stubPath)) {
    console.error(`self-test stub adapter missing: ${stubPath}`);
    return 1;
  }
  process.env.SCRIPT_EXECUTION_STUB_STATE = path.join(os.tmpdir(), `script-execution-stub-${process.pid}.json`);

  const cases = [
    ['gtm-pass', { exit: 0, artifact: { verdict: 'pass', containerGlobal: true, loaderRequest: true } }],
    ['gtm-missing-fail', { exit: 1, artifact: { verdict: 'fail' } }],
    ['no-config-noop', { exit: 0, artifact: { verdict: 'noop', reason: true } }],
    ['ga4-pass', { exit: 0, artifact: { verdict: 'pass', containerGlobal: true, loaderRequest: true } }],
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
      if (lastAdapterInvocation.file !== NODE_BIN) {
        console.error(`self-test: adapter spawn file is ${lastAdapterInvocation.file}, expected node`);
        failures += 1;
      }
      const adapterArg = lastAdapterInvocation.args[0] || '';
      if (!/browser-core[\\/]scripts[\\/]browser-core\.mjs$/.test(adapterArg)) {
        console.error(`self-test: adapter path ${adapterArg} does not match browser-core scripts entrypoint`);
        failures += 1;
      }
    }

    if (failures > 0) return 1;
    console.log('[PASS] script-execution fixtures verified');
    return 0;
  } finally {
    const statePath = process.env.SCRIPT_EXECUTION_STUB_STATE;
    if (statePath && fs.existsSync(statePath)) fs.unlinkSync(statePath);
    delete process.env.SCRIPT_EXECUTION_STUB_STATE;
  }
}

const parsed = parseArgs(process.argv.slice(2));
if (parsed.selfTest) {
  selfTest()
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack || error.message : String(error));
      process.exit(1);
    });
} else {
  verifyScriptExecution(
    path.resolve(parsed.projectPath || '.'),
    parsed.analyticsConfigPath || '',
    parsed.browserCorePath || '',
    parsed.baseUrl || ''
  )
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack || error.message : String(error));
      process.exit(1);
    });
}
