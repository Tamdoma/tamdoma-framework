#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const {
  GTM_ID_PATTERN,
  GA4_ID_PATTERN,
  DENYLIST
} = require('./analytics-id-rules.js');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

function parseArgs(args) {
  const parsed = {
    projectPath: null,
    analyticsConfigPath: null,
    selfTest: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--analytics-config-path') {
      parsed.analyticsConfigPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--dist-root') {
      index += 1; // value read by parseDistRoot at the call site
    } else if (!arg.startsWith('--') && parsed.projectPath === null) {
      parsed.projectPath = arg;
    }
  }

  return parsed;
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

function readDistHtml(distPath) {
  return listHtmlFiles(distPath).map((filePath) => ({
    filePath,
    content: fs.readFileSync(filePath, 'utf8')
  }));
}

function readConfig(configPath) {
  const content = fs.readFileSync(configPath, 'utf8');
  return yaml.load(content);
}

function extractLoaderIds(htmlFiles) {
  const patterns = [
    { provider: 'gtm', regex: /googletagmanager\.com\/gtm\.js\?[^"'<>\s]*\bid=([^&"'<>\s]+)/g },
    { provider: 'gtm', regex: /googletagmanager\.com\/ns\.html\?[^"'<>\s]*\bid=([^&"'<>\s]+)/g },
    { provider: 'ga4-direct', regex: /googletagmanager\.com\/gtag\/js\?[^"'<>\s]*\bid=([^&"'<>\s]+)/g }
  ];

  return htmlFiles.flatMap(({ filePath, content }) => (
    patterns.flatMap(({ provider, regex }) => {
      regex.lastIndex = 0;
      return Array.from(content.matchAll(regex)).map((match) => ({
        filePath,
        provider,
        id: decodeURIComponent(match[1])
      }));
    })
  ));
}

function hasAnalyticsOutput(loaderIds) {
  return loaderIds.length > 0;
}

function expectedProvider(config) {
  return config.container.type === 'ga4-direct' ? 'ga4-direct' : 'gtm';
}

function validateId(provider, id, filePath) {
  if (DENYLIST.has(id)) {
    return `ANALYTICS_ID_PLACEHOLDER: ${filePath}: ${id}`;
  }

  const pattern = provider === 'gtm' ? GTM_ID_PATTERN : GA4_ID_PATTERN;
  if (!pattern.test(id)) {
    return `ANALYTICS_ID_INVALID: ${filePath}: ${id} does not match ${provider}`;
  }

  return null;
}

function verifyAnalyticsId(analyticsConfigPath, distPath) {
  const htmlFiles = readDistHtml(distPath);
  const loaderIds = extractLoaderIds(htmlFiles);
  const analyticsPresent = hasAnalyticsOutput(loaderIds);
  const findings = [];

  if (!analyticsPresent && !analyticsConfigPath) {
    console.log('analytics-id-presence: ok (no analytics output)');
    return 0;
  }

  if (analyticsPresent && !analyticsConfigPath) {
    console.error('ANALYTICS_ID_MISSING_CONFIG: analytics output exists but analytics_config_path was empty');
    return 1;
  }

  if (!fs.existsSync(analyticsConfigPath)) {
    console.error(`ANALYTICS_ID_CONFIG_NOT_FOUND: ${analyticsConfigPath}`);
    return 1;
  }

  const config = readConfig(analyticsConfigPath);
  const provider = expectedProvider(config);

  if (!analyticsPresent) {
    console.error(`ANALYTICS_ID_MISSING_OUTPUT: ${analyticsConfigPath}: config declares ${provider} but dist has no analytics loader id`);
    return 1;
  }

  for (const loaderId of loaderIds) {
    if (loaderId.provider !== provider) {
      findings.push(`ANALYTICS_ID_WRONG_PROVIDER: ${loaderId.filePath}: found ${loaderId.provider} loader for ${provider} config`);
    }

    const finding = validateId(provider, loaderId.id, loaderId.filePath);
    if (finding) findings.push(finding);
  }

  for (const finding of findings) {
    console.error(finding);
  }

  if (findings.length > 0) {
    console.log(`ANALYTICS_ID_FAILED: ${findings.length} findings`);
    return 1;
  }

  console.log('analytics-id-presence: ok');
  return 0;
}

function expectStatus(name, actual, expected) {
  if (actual !== expected) {
    console.error(`fixture ${name} expected exit ${expected}, got ${actual}`);
    return 1;
  }
  return 0;
}

function analyticsIdFixtureRoot() {
  return process.env.ANALYTICS_ID_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'analytics-id');
}

function runFixture(name, expected) {
  const fixtureRoot = path.join(analyticsIdFixtureRoot(), name);
  const configPath = path.join(fixtureRoot, 'analytics-config.yaml');
  const analyticsConfigPath = fs.existsSync(configPath) ? configPath : '';
  return expectStatus(name, verifyAnalyticsId(analyticsConfigPath, path.join(fixtureRoot, 'dist')), expected);
}

function assertRulesSourceParity() {
  const applyConfigPath = path.join(__dirname, '..', 'subroutines', 'analytics', 'apply-config.md');
  const applyConfig = fs.readFileSync(applyConfigPath, 'utf8');
  if (!applyConfig.includes('scripts/analytics-id-rules.js')) {
    console.error('ANALYTICS_ID_RULES_SOURCE_DRIFT: apply-config.md must cite scripts/analytics-id-rules.js');
    return 1;
  }
  return 0;
}

function selfTest() {
  const cases = [
    ['real-id-pass', 0],
    ['placeholder-fail', 1],
    ['empty-undefined-fail', 1],
    ['wrong-provider-fail', 1],
    ['no-analytics-pass', 0]
  ];

  let failures = 0;
  for (const [name, expected] of cases) {
    const result = runFixture(name, expected);
    if (result !== 0) failures += 1;
  }

  const parityResult = assertRulesSourceParity();
  if (parityResult !== 0) failures += 1;
  if (failures > 0) return 1;

  console.log('[PASS] analytics id fixtures verified');
  return 0;
}

const parsed = parseArgs(process.argv.slice(2));
if (parsed.selfTest) {
  process.exit(selfTest());
}

const flag = parseDistRoot(process.argv.slice(2));
if (flag.error) {
  console.error(`${flag.error.code}: ${flag.error.message}`);
  process.exit(1);
}

const dist = assertDistRoot(path.resolve(parsed.projectPath || '.'), flag.distRoot);
if (dist.error) {
  console.error(`${dist.error.code}: ${dist.error.message}`);
  process.exit(1);
}

process.exit(verifyAnalyticsId(parsed.analyticsConfigPath || '', dist.distRoot));
