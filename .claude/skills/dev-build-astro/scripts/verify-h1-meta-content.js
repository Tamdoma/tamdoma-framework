#!/usr/bin/env node

const path = require('path');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
const {
  extractMetaSlice,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');

function verifyDist(distPath) {
  let records;
  try {
    records = extractMetaSlice(distPath);
  } catch (error) {
    if (error instanceof MetaSliceDistError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }

  const findings = [];
  for (const record of records) {
    if (record.robots_content.toLowerCase().includes('noindex')) continue;
    if (record.h1_count === 0 || record.h1_first_nonempty_text === '') {
      findings.push(`META_H1_EMPTY:${record.route}`);
    }
    if (record.h1_count > 1) {
      findings.push(`META_H1_DUPLICATE:${record.route}:${record.h1_count}`);
    }
  }

  for (const finding of findings) {
    console.error(finding);
  }
  if (findings.length > 0) {
    console.log(`h1-meta-content: ${findings.length} findings`);
    return 1;
  }
  console.log('h1-meta-content: ok');
  return 0;
}

function selfTest() {
  const fixtureRoot = process.env.H1_META_CONTENT_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'h1-meta-content');
  let failures = 0;
  const cases = [['pass', 0], ['fail', 1], ['missing', 1], ['empty', 1]];
  for (const [name, expected] of cases) {
    const status = verifyDist(path.join(fixtureRoot, name, 'dist'));
    if (status !== expected) {
      console.error(`[FAIL] fixture ${name}: expected exit ${expected}, got ${status}`);
      failures += 1;
    }
  }
  if (failures > 0) return 1;
  console.log('[PASS] h1 meta-content fixtures verified');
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
