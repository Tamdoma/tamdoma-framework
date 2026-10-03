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
  const fixtureRoot = process.env.MARKDOWN_LEAK_FIXTURE_ROOT || path.join(__dirname, 'fixtures', 'markdown-leak');
  let failures = 0;
  const cases = [['pass', 0], ['fail', 1], ['missing', 1], ['empty', 1]];
  for (const [name, expected] of cases) {
    const status = verifyDist(path.join(fixtureRoot, name));
    if (status !== expected) {
      console.error(`[FAIL] fixture ${name}: expected exit ${expected}, got ${status}`);
      failures += 1;
    }
  }
  if (failures > 0) return 1;
  console.log('[PASS] markdown leak fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

const projectPath = path.resolve(args[0] || '.');
process.exit(verifyDist(projectPath, parseDistDirName(args)));
