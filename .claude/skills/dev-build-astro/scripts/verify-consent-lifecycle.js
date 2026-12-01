#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
const yaml = require('js-yaml');
const { parse } = require('node-html-parser');
const babelParser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const { isExecutableInlineScript } = require('./lib/mockup-prefix/script-references');

const OPT_IN_REGIONS = new Set(['eu', 'uk', 'br']);
const LOADER_SOURCE_MARKERS = ['googletagmanager.com/gtm.js', 'googletagmanager.com/gtag/js'];
const DYNAMIC_LOADER_PATTERN = /googletagmanager\.com\/(?:gtm\.js|gtag\/js)[^'"<>\s]*\bid=/;
const CONSENT_UPDATE_PATTERN = /gtag\(\s*['"]consent['"]\s*,\s*['"]update['"]/;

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
    root: parse(fs.readFileSync(filePath, 'utf8'))
  }));
}

function scriptBodies(root) {
  return root.querySelectorAll('script')
    .filter((script) => isExecutableInlineScript(new Map(Object.entries(script.attributes))))
    .map((script) => script.rawText);
}

function hasLoaderScriptSrc(root) {
  return root.querySelectorAll('script').some((script) => (
    LOADER_SOURCE_MARKERS.some((marker) => (script.getAttribute('src') || '').includes(marker))
  ));
}

function hasAnalyticsOperations(body, filePath) {
  const ast = babelParser.parse(body, { sourceType: 'unambiguous', sourceFilename: filePath });
  let present = false;
  traverse(ast, {
    CallExpression({ node }) {
      const callee = node.callee;
      const callsGtag = callee.type === 'Identifier' && callee.name === 'gtag';
      const [operation, action] = node.arguments;
      if (callsGtag && operation?.type === 'StringLiteral' && operation.value === 'consent'
        && action?.type === 'StringLiteral' && ['default', 'update'].includes(action.value)) {
        present = true;
      }
    },
    StringLiteral(pathRef) {
      if (!DYNAMIC_LOADER_PATTERN.test(pathRef.node.value)) return;
      const assignment = pathRef.findParent(({ node }) => node.type === 'AssignmentExpression');
      if (assignment && assignment.node.left.type === 'MemberExpression'
        && !assignment.node.left.computed && assignment.node.left.property.name === 'src') {
        present = true;
      }
    },
  });
  return present;
}

function hasAnalyticsOutput(htmlFiles) {
  return htmlFiles.some(({ root, filePath }) => (
    hasLoaderScriptSrc(root)
    || scriptBodies(root).some((body) => hasAnalyticsOperations(body, filePath))
  ));
}

function readConfig(configPath) {
  const content = fs.readFileSync(configPath, 'utf8');
  return yaml.load(content);
}

function findConsentDefaultBlocks(htmlFiles) {
  const blockPattern = /gtag\(\s*['"]consent['"]\s*,\s*['"]default['"]\s*,\s*\{[\s\S]*?\}\s*\)/g;
  return htmlFiles.flatMap(({ filePath, root }) => (
    scriptBodies(root).flatMap((body) => (
      Array.from(body.matchAll(blockPattern)).map((match) => ({
        filePath,
        block: match[0]
      }))
    ))
  ));
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function blockHasSignal(block, signal, value) {
  const signalPattern = `(?:^|[\\s,{])['"]?${escapeRegex(signal)}['"]?`;
  const valuePattern = `['"]${escapeRegex(value)}['"]`;
  return new RegExp(`${signalPattern}\\s*:\\s*${valuePattern}`).test(block);
}

function findMatchingBrace(content, openBraceIndex) {
  let depth = 0;

  for (let index = openBraceIndex; index < content.length; index += 1) {
    if (content[index] === '{') depth += 1;
    if (content[index] === '}') depth -= 1;
    if (depth === 0) return index;
  }

  return -1;
}

function findMatchingParen(content, openParenIndex) {
  let depth = 0;

  for (let index = openParenIndex; index < content.length; index += 1) {
    if (content[index] === '(') depth += 1;
    if (content[index] === ')') depth -= 1;
    if (depth === 0) return index;
  }

  return -1;
}

function allScriptBodies(htmlFiles) {
  return htmlFiles.flatMap(({ root }) => scriptBodies(root));
}

function hasListenerBlock(scriptBodyList, listenerPattern, blockPredicate) {
  return scriptBodyList.some((content) => {
    let match;
    listenerPattern.lastIndex = 0;

    while ((match = listenerPattern.exec(content)) !== null) {
      const openParenIndex = content.indexOf('(', match.index);
      const closeParenIndex = findMatchingParen(content, openParenIndex);
      if (openParenIndex === -1 || closeParenIndex === -1) continue;

      const openBraceIndex = content.indexOf('{', listenerPattern.lastIndex);
      if (openBraceIndex === -1 || openBraceIndex > closeParenIndex) continue;

      const closeBraceIndex = findMatchingBrace(content, openBraceIndex);
      if (closeBraceIndex === -1) continue;

      const listenerBlock = content.slice(openBraceIndex, closeBraceIndex + 1);

      if (blockPredicate(listenerBlock)) return true;
    }

    return false;
  });
}

// The bridge receiver is resolved from the parsed call, never from the
// spelling: member access permits whitespace after the dot, so a
// line-broken `document.\n  addEventListener` is still a document
// listener while the identical text on window is the contract receiver.
// Accepted receivers: a bare call (the global object, window in a page
// script) and the window object itself, however spelled inline; document
// and element receivers are refused.
function isWindowReceiver(objectNode) {
  if (objectNode.type === 'Identifier' && objectNode.name === 'window') return true;
  if (objectNode.type === 'MemberExpression' && !objectNode.computed
    && objectNode.property.type === 'Identifier'
    && (objectNode.property.name === 'self' || objectNode.property.name === 'window')) {
    return isWindowReceiver(objectNode.object);
  }
  return false;
}

function isConsentUpdateCall(node) {
  return node.arguments.length > 0
    && node.arguments[0].type === 'StringLiteral'
    && node.arguments[0].value === 'consent_update';
}

function hasCmpBridgeInBody(body) {
  const ast = babelParser.parse(body, { sourceType: 'unambiguous' });
  let present = false;
  traverse(ast, {
    CallExpression({ node }) {
      if (!isConsentUpdateCall(node)) return;
      const listener = node.arguments[1];
      if (!listener || (listener.type !== 'FunctionExpression' && listener.type !== 'ArrowFunctionExpression')) return;
      const callee = node.callee;
      const bareCall = callee.type === 'Identifier' && callee.name === 'addEventListener';
      const windowMember = callee.type === 'MemberExpression' && !callee.computed
        && callee.property.type === 'Identifier' && callee.property.name === 'addEventListener'
        && isWindowReceiver(callee.object);
      const windowComputedMember = callee.type === 'MemberExpression' && callee.computed
        && callee.property.type === 'StringLiteral' && callee.property.value === 'addEventListener'
        && isWindowReceiver(callee.object);
      if (!bareCall && !windowMember && !windowComputedMember) return;
      const listenerSource = body.slice(listener.start, listener.end);
      if (CONSENT_UPDATE_PATTERN.test(listenerSource)) present = true;
    },
  });
  return present;
}

function hasCmpBridge(htmlFiles) {
  return allScriptBodies(htmlFiles).some((body) => hasCmpBridgeInBody(body));
}

function hasConsentAcceptMarker(htmlFiles) {
  return htmlFiles.some(({ root }) => root.querySelector('[data-consent-accept]') !== null);
}

function hasConsentUpdateCall(htmlFiles) {
  return allScriptBodies(htmlFiles).some((body) => {
    const ast = babelParser.parse(body, { sourceType: 'unambiguous' });
    let present = false;
    traverse(ast, {
      CallExpression({ node }) {
        const callee = node.callee;
        const [operation, action] = node.arguments;
        if (callee.type === 'Identifier' && callee.name === 'gtag'
          && operation?.type === 'StringLiteral' && operation.value === 'consent'
          && action?.type === 'StringLiteral' && action.value === 'update') {
          present = true;
        }
      },
    });
    return present;
  });
}

function referencesAnalyticsConsent(htmlFiles) {
  return allScriptBodies(htmlFiles).some((body) => {
    const ast = babelParser.parse(body, { sourceType: 'unambiguous' });
    let present = false;
    traverse(ast, {
      StringLiteral({ node }) {
        if (node.value === 'analytics_consent') present = true;
      },
    });
    return present;
  });
}

function consentRequired(regions) {
  return regions.length === 0 || regions.some((region) => OPT_IN_REGIONS.has(region));
}

// A granted default grants the offered scope: the three ad signals follow
// ad_signals (granted when true, denied otherwise).
function verifyDefaultBlocks(blocks, expectedDefault, adSignals) {
  const findings = [];

  if (blocks.length === 0) {
    return ['CONSENT_DEFAULT_MISSING: no gtag consent default block found in dist'];
  }

  for (const { filePath, block } of blocks) {
    if (expectedDefault === 'granted') {
      if (!blockHasSignal(block, 'analytics_storage', 'granted')) {
        findings.push(`CONSENT_ANALYTICS_GRANT_MISSING: ${filePath}`);
      }
      const expectedAdState = adSignals ? 'granted' : 'denied';
      for (const signal of ['ad_storage', 'ad_user_data', 'ad_personalization']) {
        if (!blockHasSignal(block, signal, expectedAdState)) {
          findings.push(`CONSENT_AD_DEFAULT_MISMATCH: ${filePath}: ${signal} must be ${expectedAdState} when ad_signals is ${adSignals}`);
        }
      }
    }

    if (expectedDefault === 'denied') {
      for (const signal of ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization']) {
        if (!blockHasSignal(block, signal, 'denied')) {
          findings.push(`CONSENT_DEFAULT_MISMATCH: ${filePath}: ${signal} must be denied`);
        }
      }
    }
  }

  return findings;
}

function verifyConsentLifecycle(analyticsConfigPath, distPath) {
  const htmlFiles = readDistHtml(distPath);
  const analyticsPresent = hasAnalyticsOutput(htmlFiles);
  const blockingFindings = [];
  const reviewFindings = [];

  if (!analyticsPresent && !analyticsConfigPath) {
    console.log('consent-lifecycle: ok (no analytics output)');
    return 0;
  }

  if (analyticsPresent && !analyticsConfigPath) {
    console.error('CONSENT_MISSING_CONFIG: analytics output exists but analytics_config_path was empty');
    return 1;
  }

  if (!fs.existsSync(analyticsConfigPath)) {
    console.error(`CONSENT_CONFIG_NOT_FOUND: ${analyticsConfigPath}`);
    return 1;
  }

  if (!analyticsPresent) {
    console.log('consent-lifecycle: ok (config present, no analytics output)');
    return 0;
  }

  const config = readConfig(analyticsConfigPath);
  const consent = config.privacy.consent;
  const mode = consent.mode;
  const defaultState = consent.default;
  const regions = consent.regions || [];
  const required = consentRequired(regions);
  const defaultBlocks = findConsentDefaultBlocks(htmlFiles);

  blockingFindings.push(...verifyDefaultBlocks(defaultBlocks, defaultState, consent.ad_signals === true));

  if (required && defaultState === 'granted') {
    blockingFindings.push(`CONSENT_DEFAULT_OVERGRANT: ${analyticsConfigPath}: consent-required regions require deny-first consent`);
  }

  if (mode === 'none' && defaultState === 'denied') {
    blockingFindings.push(`CONSENT_LIFECYCLE_OPEN: ${analyticsConfigPath}: mode none with default denied has no reachable grant path`);
  }

  if (mode === 'simple_banner') {
    if (defaultState !== 'denied') {
      blockingFindings.push(`CONSENT_DEFAULT_MISMATCH: ${analyticsConfigPath}: simple_banner must start denied`);
    }
    if (!hasConsentUpdateCall(htmlFiles) || !referencesAnalyticsConsent(htmlFiles)) {
      blockingFindings.push('CONSENT_LIFECYCLE_OPEN: simple_banner lacks consent update and persistence wiring');
    }
    if (!hasConsentAcceptMarker(htmlFiles)) {
      reviewFindings.push('CONSENT_ACCEPT_MARKER_MISSING: simple_banner accept control must carry data-consent-accept');
    }
  }

  if (mode === 'external_cmp') {
    if (defaultState !== 'denied') {
      blockingFindings.push(`CONSENT_DEFAULT_MISMATCH: ${analyticsConfigPath}: external_cmp must start denied`);
    }
    if (!hasCmpBridge(htmlFiles)) {
      blockingFindings.push('CONSENT_LIFECYCLE_OPEN: external_cmp lacks consent_update listener bridge');
    }
  }

  for (const finding of [...blockingFindings, ...reviewFindings]) {
    console.error(finding);
  }

  if (blockingFindings.length > 0) {
    console.log(`CONSENT_LIFECYCLE_FAILED: ${blockingFindings.length} findings`);
    return 1;
  }

  const reviewNote = reviewFindings.length > 0
    ? ` (${reviewFindings.length} review finding${reviewFindings.length === 1 ? '' : 's'})`
    : '';
  console.log(`consent-lifecycle: ok${reviewNote}`);
  return 0;
}

function expectStatus(name, actual, expected) {
  if (actual !== expected) {
    console.error(`fixture ${name} expected exit ${expected}, got ${actual}`);
    return 1;
  }
  return 0;
}

function consentLifecycleFixtureRoot() {
  return process.env.CONSENT_LIFECYCLE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'consent-lifecycle');
}

function runFixture(name, expected, expectedFinding) {
  const fixtureRoot = path.join(consentLifecycleFixtureRoot(), name);
  const configPath = path.join(fixtureRoot, 'analytics-config.yaml');
  const analyticsConfigPath = fs.existsSync(configPath) ? configPath : '';
  const findings = [];
  const originalError = console.error;
  console.error = (finding) => {
    findings.push(finding);
    originalError(finding);
  };
  try {
    const status = verifyConsentLifecycle(analyticsConfigPath, path.join(fixtureRoot, 'dist'));
    if (expectedFinding !== undefined && !findings.includes(expectedFinding)) {
      originalError(`fixture ${name} expected finding ${expectedFinding}`);
      return 1;
    }
    return expectStatus(name, status, expected);
  } finally {
    console.error = originalError;
  }
}

function selfTest() {
  const cases = [
    ['simple_banner-denied-pass', 0],
    ['simple_banner-marker-review-pass', 0],
    ['simple_banner-denied-fail', 1],
    ['simple_banner-shared-helper-pass', 0],
    ['simple_banner-no-storage-key-fail', 1],
    ['mode-none-ads-granted-pass', 0],
    ['mode-none-ads-denied-fail', 1],
    ['adsoff-granted-fail', 1],
    ['external_cmp-denied-pass', 0],
    ['external_cmp-denied-fail', 1],
    ['external_cmp-cosmetic-marker-fail', 1],
    // A consent_update listener on document never receives the gate's
    // window dispatch; the written contract binds the bridge to window,
    // so the lifecycle check refuses it like a missing bridge.
    ['external_cmp-document-listener-fail', 1, 'CONSENT_LIFECYCLE_OPEN: external_cmp lacks consent_update listener bridge'],
    // The same document receiver split across a line break is still a
    // document listener (member access permits whitespace after the dot):
    // the refusal follows the receiver, not the spelling.
    ['external_cmp-document-listener-linebreak-fail', 1, 'CONSENT_LIFECYCLE_OPEN: external_cmp lacks consent_update listener bridge'],
    ['none-granted-us-ca-pass', 0],
    ['none-granted-eu-fail', 1],
    ['none-granted-empty-regions-fail', 1],
    ['none-granted-missing-grant-fail', 1],
    ['none-denied-fail', 1],
    ['no-config-no-analytics-pass', 0],
    ['loader-mention-pass', 0],
    ['operation-mentions-pass', 0],
    ['analytics-missing-config-fail', 1]
  ];

  let failures = 0;
  for (const [name, expected, expectedFinding] of cases) {
    const result = runFixture(name, expected, expectedFinding);
    if (result !== 0) failures += 1;
  }
  if (failures > 0) return 1;

  console.log('[PASS] consent lifecycle fixtures verified');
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

process.exit(verifyConsentLifecycle(parsed.analyticsConfigPath || '', dist.distRoot));
