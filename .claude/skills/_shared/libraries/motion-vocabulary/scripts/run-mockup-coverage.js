#!/usr/bin/env node

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const {
  MotionVocabularyInputError,
  analyzeMockupHtml
} = require('../index.js');

function verifyFiles(filePaths, record) {
  let findingCount = 0;
  let failed = false;
  const report = { files: [] };
  for (const filePath of filePaths) {
    let findings;
    const normalizedPath = filePath.replace(/\\/g, '/');
    const content = fs.readFileSync(filePath, 'utf8');
    try {
      findings = analyzeMockupHtml([{
        path: normalizedPath,
        kind: 'html',
        content,
        baseLine: 1,
        baseColumn: 1
      }]);
    } catch (error) {
      if (error instanceof MotionVocabularyInputError) {
        console.error(error.message);
        if (record) {
          failed = true;
          report.files.push({ path: normalizedPath, sha256: crypto.createHash('sha256').update(content).digest('hex'), status: 'fail', findings: [] });
          continue;
        }
        return 1;
      }
      throw error;
    }
    findingCount += findings.length;
    if (record) {
      report.files.push({ path: normalizedPath, sha256: crypto.createHash('sha256').update(content).digest('hex'), status: findings.length > 0 ? 'fail' : 'pass', findings });
    }
    for (const finding of findings) {
      console.error(`${finding.code}:${finding.file}:${finding.line}:${finding.selector}`);
    }
  }
  if (record) {
    console.log(JSON.stringify(report, null, 2));
    return failed || findingCount > 0 ? 1 : 0;
  }
  if (findingCount > 0) {
    console.log(`mockup-motion-coverage: ${findingCount} findings`);
    return 1;
  }
  console.log(`mockup-motion-coverage: ok (${filePaths.length} variants)`);
  return 0;
}

const args = process.argv.slice(2);
const record = args.includes('--record');
const filePaths = args.filter((arg) => arg !== '--record').map((filePath) => path.resolve(filePath));
if (filePaths.length === 0) {
  console.error('usage: run-mockup-coverage.js [--record] <variant.html> [...]');
  process.exit(1);
}
process.exit(verifyFiles(filePaths, record));
