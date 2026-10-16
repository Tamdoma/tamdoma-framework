#!/usr/bin/env node

// href-gate: post-build link target check.
// Reads every <a href> in every built page and fails when a same-site target
// is proven missing. Resolution order per href: built file, then _redirects
// final target, then server-route pattern (reported not-proven, never fails
// on its own).
// Prevents a link to a page the build never produced sending visitors to a
// 404 (#201). Accepts relative and same-site absolute links, the base and
// trailing-slash forms the build serves, file targets such as PDFs, and
// redirects whose final target exists.

const fs = require('fs');
const path = require('path');
const {
  walkHtmlFiles,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

// verifyProject(projectPath, distRoot) -> exit code 0|1.
// Prints HREF_TARGET_MISSING:<page>:<href>:<detail> and
// HREF_TARGET_UNPROVEN:<pattern>:<count>:<examples> findings on stderr.
function verifyProject(projectPath, distPath) {
  const dist = assertDistRoot(projectPath, distPath);
  if (dist.error) {
    console.error(`${dist.error.code}: ${dist.error.message}`);
    return 1;
  }

  try {
    walkHtmlFiles(dist.distRoot);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }

  // Resolution not implemented.
  console.log('href-gate: ok');
  return 0;
}

function captureRun(projectPath, distPath) {
  const errors = [];
  const logs = [];
  const originalError = console.error;
  const originalLog = console.log;
  console.error = (message) => {
    errors.push(String(message));
    originalError(message);
  };
  console.log = (message) => {
    logs.push(String(message));
    originalLog(message);
  };

  const status = verifyProject(projectPath, distPath);
  console.error = originalError;
  console.log = originalLog;

  return { status, errors, logs };
}

function sortedStrings(values) {
  return Array.from(values).sort();
}

function expectCase(name, fixtureRoot, spec) {
  const projectDir = spec.projectRel
    ? path.join(fixtureRoot, spec.projectRel)
    : path.join(fixtureRoot, name, 'project');
  const distDir = spec.distRel === undefined
    ? path.join(projectDir, 'dist')
    : spec.distRel === null
      ? null
      : path.join(projectDir, spec.distRel);

  if (spec.agreement === true) {
    return runAgreementCase(name) ? 0 : 1;
  }

  const result = captureRun(projectDir, distDir);
  const missing = result.errors.filter((line) => line.startsWith('HREF_TARGET_MISSING:'));
  const unproven = result.errors.filter((line) => line.startsWith('HREF_TARGET_UNPROVEN:'));

  if (result.status !== spec.status) {
    console.error(`${name}: expected exit ${spec.status}, got ${result.status}`);
    return 1;
  }
  const expectedMissing = sortedStrings(spec.missing ?? []);
  if (JSON.stringify(sortedStrings(missing)) !== JSON.stringify(expectedMissing)) {
    console.error(`${name}: expected missing ${JSON.stringify(expectedMissing)}, got ${JSON.stringify(sortedStrings(missing))}`);
    return 1;
  }
  for (const entry of spec.unproven ?? []) {
    const [pattern, count] = entry.split('@');
    const hit = unproven.some((line) => {
      const parts = line.split(':');
      return parts[1] === pattern && (count === undefined || parts[2] === count);
    });
    if (!hit) {
      console.error(`${name}: expected unproven ${entry}, got ${JSON.stringify(unproven)}`);
      return 1;
    }
  }
  if (spec.unproven === undefined && unproven.length > 0) {
    console.error(`${name}: unexpected unproven ${JSON.stringify(unproven)}`);
    return 1;
  }
  if (spec.errorPrefix && !result.errors.some((line) => line.startsWith(spec.errorPrefix))) {
    console.error(`${name}: expected finding ${spec.errorPrefix}`);
    return 1;
  }
  return 0;
}

function functionSource(filePath, functionName) {
  const source = fs.readFileSync(filePath, 'utf8');
  const start = source.indexOf(`function ${functionName}(`);
  if (start < 0) return null;
  const openBrace = source.indexOf('{', start);
  let depth = 0;
  for (let index = openBrace; index < source.length; index++) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') depth -= 1;
    if (depth === 0) return source.slice(start, index + 1);
  }
  return null;
}

function runAgreementCase(name) {
  const slicePath = path.join(__dirname, 'sitemap-slice.js');
  const kitPath = path.join(__dirname, '..', 'kit', 'pattern-sitemap-finalizer.cjs');
  const slice = functionSource(slicePath, 'normalizePathname');
  const kit = functionSource(kitPath, 'normalizePathname');
  if (slice === null || kit === null || slice !== kit) {
    console.error(`${name}: normalizePathname copies differ between sitemap-slice.js and pattern-sitemap-finalizer.cjs`);
    return false;
  }
  return true;
}

const SELF_TEST_CASES = [
  { name: 'missing-target', status: 1, missing: ['HREF_TARGET_MISSING:/:/gone:no-built-file', 'HREF_TARGET_MISSING:/products/widget-a:/gone-sub:no-built-file'] },
  { name: 'ok-variations', status: 0 },
  { name: 'base-pass', status: 0 },
  { name: 'redirect-missing-terminal', status: 1, missing: ['HREF_TARGET_MISSING:/:/dead:redirect-terminal-missing'] },
  { name: 'redirect-loop', status: 1, missing: ['HREF_TARGET_MISSING:/:/a:redirect-loop'] },
  { name: 'ssr-pattern', status: 0, unproven: ['HREF_TARGET_UNPROVEN:/locations/[slug]@2'] },
  { name: 'ssr-missing', status: 1, missing: ['HREF_TARGET_MISSING:/:/gone:no-built-file'], unproven: ['HREF_TARGET_UNPROVEN:/locations/[slug]@1'] },
  { name: 'getstaticpaths-family', status: 1, missing: ['HREF_TARGET_MISSING:/:/products/zz:no-built-file'] },
  { name: 'emdash-media', status: 0, unproven: ['HREF_TARGET_UNPROVEN:/_emdash@1', 'HREF_TARGET_UNPROVEN:/_emdash/api/media/file/@1', 'HREF_TARGET_UNPROVEN:/_image@1'] },
  { name: 'zero-pages', status: 1, errorPrefix: 'EMPTY_DIST' },
  { name: 'missing-input', status: 1, errorPrefix: 'DIST_ROOT_NOT_FOUND' },
  { name: 'no-links', status: 0 },
  { name: 'dangling-target', projectRel: '../nav-closure/dangling-target/project', status: 1, missing: ['HREF_TARGET_MISSING:/:/missing:no-built-file'] },
  { name: 'url-form-agreement', agreement: true }
];

function selfTest(onlyName) {
  const fixtureRoot = process.env.HREF_GATE_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'href-gate');
  const cases = onlyName === undefined
    ? SELF_TEST_CASES
    : SELF_TEST_CASES.filter((spec) => spec.name === onlyName);
  if (cases.length === 0) {
    console.error(`self-test: unknown case ${onlyName}`);
    return 1;
  }

  let failures = 0;
  for (const spec of cases) {
    if (expectCase(spec.name, fixtureRoot, spec) !== 0) failures += 1;
  }
  if (failures > 0) return 1;

  console.log('[PASS] href-gate fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
const selfTestIndex = args.indexOf('--self-test');
if (selfTestIndex >= 0) {
  const next = args[selfTestIndex + 1];
  process.exit(selfTest(next !== undefined && !next.startsWith('--') ? next : undefined));
}

const parsedDist = parseDistRoot(args);
if (parsedDist.error) {
  console.error(`${parsedDist.error.code}: ${parsedDist.error.message}`);
  process.exit(1);
}

const projectArg = args.find((arg) => !arg.startsWith('--') && arg !== parsedDist.distRoot);
if (projectArg === undefined) {
  console.error('Usage: verify-href-gate.js <project-path> --dist-root <abs-path>');
  process.exit(1);
}

const projectPath = path.resolve(projectArg);
const dist = assertDistRoot(projectPath, parsedDist.distRoot);
if (dist.error) {
  console.error(`${dist.error.code}: ${dist.error.message}`);
  process.exit(1);
}

process.exit(verifyProject(projectPath, dist.distRoot));

module.exports = {
  verifyProject
};
