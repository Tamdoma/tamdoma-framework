#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

function findRefreshRedirects(html) {
  return Array.from(html.matchAll(/<meta\b[^>]*>/gi))
    .map((match) => match[0])
    .filter((tag) => /http-equiv\s*=\s*["']?refresh["']?/i.test(tag));
}

function findForbiddenHeadTags(head) {
  const findings = [];

  if (head.querySelectorAll('link').some((node) => (node.getAttribute('rel') || '').toLowerCase() === 'canonical')) {
    findings.push('FOUR_OH_FOUR_TAGGED:canonical');
  }
  if (head.querySelectorAll('meta').some((node) => (node.getAttribute('property') || '').toLowerCase() === 'og:url')) {
    findings.push('FOUR_OH_FOUR_TAGGED:og:url');
  }
  if (head.querySelectorAll('meta').some((node) => (node.getAttribute('name') || '').toLowerCase() === 'twitter:url')) {
    findings.push('FOUR_OH_FOUR_TAGGED:twitter:url');
  }

  return findings;
}

function headHasNoindex(head) {
  const robotsNode = head.querySelectorAll('meta').find((node) => (
    (node.getAttribute('name') || '').toLowerCase() === 'robots'
  ));
  const content = robotsNode ? robotsNode.getAttribute('content') || '' : '';
  return content.split(',').some((token) => token.trim().toLowerCase() === 'noindex');
}

function verifyDist(distPath) {
  const htmlPath = path.join(distPath, '404.html');

  if (!fs.existsSync(htmlPath)) {
    console.error(`MISSING_404_HTML: ${htmlPath}`);
    return 1;
  }

  const html = fs.readFileSync(htmlPath, 'utf8');
  if (html.trim() === '') {
    console.error(`EMPTY_404_HTML: ${htmlPath}`);
    return 1;
  }

  const refreshRedirects = findRefreshRedirects(html);
  if (refreshRedirects.length > 0) {
    console.error(`REFRESH_REDIRECT_404_STUB: ${htmlPath}`);
    for (const tag of refreshRedirects) {
      console.error(tag);
    }
    return 1;
  }

  const head = parse(html).querySelector('head');
  if (!head || !headHasNoindex(head)) {
    console.error(`FOUR_OH_FOUR_NOINDEX_MISSING: ${htmlPath}`);
    return 1;
  }

  const taggedFindings = findForbiddenHeadTags(head);
  for (const finding of taggedFindings) {
    console.error(`${finding}: ${htmlPath}`);
  }
  if (taggedFindings.length > 0) {
    return 1;
  }

  console.log('verify-404: ok');
  return 0;
}

function expectStatus(name, projectPath, expectedStatus, expectedFinding) {
  const errors = [];
  const originalError = console.error;
  console.error = (message) => {
    errors.push(String(message));
    originalError(message);
  };

  const status = verifyDist(path.join(projectPath, 'dist'));
  console.error = originalError;

  if (status !== expectedStatus) {
    console.error(`${name} expected exit ${expectedStatus}, got ${status}`);
    return 1;
  }

  if (expectedFinding && !errors.some((message) => message.startsWith(expectedFinding))) {
    console.error(`${name} expected finding ${expectedFinding}`);
    return 1;
  }

  return 0;
}

function selfTest() {
  const fixtureRoot = process.env.VERIFY_404_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'verify-404');
  const cases = [
    ['pass', path.join(fixtureRoot, 'pass'), 0],
    ['missing-file', path.join(fixtureRoot, 'missing-file'), 1, 'MISSING_404_HTML'],
    ['refresh-stub', path.join(fixtureRoot, 'refresh-stub'), 1, 'REFRESH_REDIRECT_404_STUB'],
    ['no-robots', path.join(fixtureRoot, 'no-robots'), 1, 'FOUR_OH_FOUR_NOINDEX_MISSING'],
    ['substring-robots', path.join(fixtureRoot, 'substring-robots'), 1, 'FOUR_OH_FOUR_NOINDEX_MISSING'],
    ['comment-only-noindex', path.join(fixtureRoot, 'comment-only-noindex'), 1, 'FOUR_OH_FOUR_NOINDEX_MISSING'],
    ['body-only-noindex', path.join(fixtureRoot, 'body-only-noindex'), 1, 'FOUR_OH_FOUR_NOINDEX_MISSING'],
    ['tagged-canonical', path.join(fixtureRoot, 'tagged-canonical'), 1, 'FOUR_OH_FOUR_TAGGED:canonical'],
    ['tagged-og-url', path.join(fixtureRoot, 'tagged-og-url'), 1, 'FOUR_OH_FOUR_TAGGED:og:url'],
    ['tagged-twitter-url', path.join(fixtureRoot, 'tagged-twitter-url'), 1, 'FOUR_OH_FOUR_TAGGED:twitter:url'],
    ['mixed-case-pass', path.join(fixtureRoot, 'mixed-case-pass'), 0]
  ];

  let failures = 0;
  for (const [name, projectPath, expectedStatus, expectedFinding] of cases) {
    const status = expectStatus(name, projectPath, expectedStatus, expectedFinding);
    if (status !== 0) failures += 1;
  }
  if (failures > 0) return 1;

  console.log('[PASS] verify-404 fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

const projectPath = path.resolve(args[0] || '.');
const parsed = parseDistRoot(args);
if (parsed.error) {
  console.error(`${parsed.error.code}: ${parsed.error.message}`);
  process.exit(1);
}
const dist = assertDistRoot(projectPath, parsed.distRoot);
if (dist.error) {
  console.error(`${dist.error.code}: ${dist.error.message}`);
  process.exit(1);
}
process.exit(verifyDist(dist.distRoot));

module.exports = {
  findRefreshRedirects,
  verifyDist
};
