#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function findRefreshRedirects(html) {
  return Array.from(html.matchAll(/<meta\b[^>]*>/gi))
    .map((match) => match[0])
    .filter((tag) => /http-equiv\s*=\s*["']?refresh["']?/i.test(tag));
}

function verifyDist(projectPath) {
  const htmlPath = path.join(projectPath, 'dist', '404.html');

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

  console.log('verify-404: ok');
  return 0;
}

function expectStatus(name, projectPath, expectedStatus) {
  const status = verifyDist(projectPath);
  if (status !== expectedStatus) {
    console.error(`${name} expected exit ${expectedStatus}, got ${status}`);
    return 1;
  }
  return 0;
}

function selfTest() {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'verify-404');
  const cases = [
    ['pass', path.join(fixtureRoot, 'pass'), 0],
    ['missing-file', path.join(fixtureRoot, 'missing-file'), 1],
    ['refresh-stub', path.join(fixtureRoot, 'refresh-stub'), 1]
  ];

  for (const [name, projectPath, expectedStatus] of cases) {
    const status = expectStatus(name, projectPath, expectedStatus);
    if (status !== 0) return status;
  }

  console.log('[PASS] verify-404 fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

const projectPath = path.resolve(args[0] || '.');
process.exit(verifyDist(projectPath));

module.exports = {
  findRefreshRedirects,
  verifyDist
};
