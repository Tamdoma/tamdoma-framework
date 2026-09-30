#!/usr/bin/env node

const path = require('path');
const { parseDistDirName, resolveDistDir } = require('./lib/dist-dir');
const {
  scanDist,
  formatFinding,
  shouldStripBlock,
  MarkdownLeakDistError
} = require('../../_shared/libraries/markdown-leak-walker');

const skillRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(skillRoot, '..', '..', '..');
const writerContentAttributesPath = path.join(repoRoot, '.claude', 'skills', '_shared', 'constants', 'writer-content-attributes.json');

function verifyDist(projectPath, distDir = 'dist') {
  const distPath = resolveDistDir(distDir, projectPath);
  let findings;
  try {
    findings = scanDist(distPath, { writerContentAttributesPath, shouldStripBlock });
  } catch (error) {
    if (error instanceof MarkdownLeakDistError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }
  for (const finding of findings) {
    console.error(formatFinding(finding));
  }
  if (findings.length > 0) {
    console.log(`MARKDOWN_LEAK_DETECTED: ${findings.length} findings`);
    return 1;
  }
  console.log('markdown-leak-dist: ok');
  return 0;
}

function selfTest() {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'markdown-leak');
  const passStatus = verifyDist(path.join(fixtureRoot, 'pass'));
  if (passStatus !== 0) return passStatus;
  const failStatus = verifyDist(path.join(fixtureRoot, 'fail'));
  if (failStatus === 0) {
    console.error('negative markdown-leak fixture should fail');
    return 1;
  }
  const missingStatus = verifyDist(path.join(fixtureRoot, 'missing'));
  if (missingStatus === 0) {
    console.error('missing dist markdown-leak fixture should fail');
    return 1;
  }
  const emptyStatus = verifyDist(path.join(fixtureRoot, 'empty'));
  if (emptyStatus === 0) {
    console.error('empty dist markdown-leak fixture should fail');
    return 1;
  }
  console.log('[PASS] markdown leak fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

const projectPath = path.resolve(args[0] || '.');
process.exit(verifyDist(projectPath, parseDistDirName(args)));
