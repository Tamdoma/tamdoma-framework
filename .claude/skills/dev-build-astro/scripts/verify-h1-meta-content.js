#!/usr/bin/env node

const path = require('path');
const { parseDistDirName, resolveDistDir } = require('./lib/dist-dir');
const {
  extractMetaSlice,
  MetaSliceDistError
} = require('../../_shared/libraries/meta-slice');

function verifyDist(projectPath, distDir = 'dist') {
  const distPath = resolveDistDir(distDir, projectPath);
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
  const fixtureRoot = path.join(__dirname, 'fixtures', 'h1-meta-content');
  const passStatus = verifyDist(path.join(fixtureRoot, 'pass'));
  if (passStatus !== 0) return passStatus;
  const failStatus = verifyDist(path.join(fixtureRoot, 'fail'));
  if (failStatus === 0) {
    console.error('negative h1-meta-content fixture should fail');
    return 1;
  }
  const missingStatus = verifyDist(path.join(fixtureRoot, 'missing'));
  if (missingStatus === 0) {
    console.error('missing dist h1-meta-content fixture should fail');
    return 1;
  }
  const emptyStatus = verifyDist(path.join(fixtureRoot, 'empty'));
  if (emptyStatus === 0) {
    console.error('empty dist h1-meta-content fixture should fail');
    return 1;
  }
  console.log('[PASS] h1 meta-content fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

const projectPath = path.resolve(args[0] || '.');
process.exit(verifyDist(projectPath, parseDistDirName(args)));
