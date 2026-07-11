#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const {
  MotionVocabularyInputError,
  analyzeMockupHtml
} = require('../index.js');

function verifyFiles(filePaths) {
  let findingCount = 0;
  for (const filePath of filePaths) {
    let findings;
    try {
      findings = analyzeMockupHtml([{
        path: filePath.replace(/\\/g, '/'),
        kind: 'html',
        content: fs.readFileSync(filePath, 'utf8'),
        baseLine: 1,
        baseColumn: 1
      }]);
    } catch (error) {
      if (error instanceof MotionVocabularyInputError) {
        console.error(error.message);
        return 1;
      }
      throw error;
    }
    findingCount += findings.length;
    for (const finding of findings) {
      console.error(`${finding.code}:${finding.file}:${finding.line}:${finding.selector}`);
    }
  }
  if (findingCount > 0) {
    console.log(`mockup-motion-coverage: ${findingCount} findings`);
    return 1;
  }
  console.log(`mockup-motion-coverage: ok (${filePaths.length} variants)`);
  return 0;
}

const filePaths = process.argv.slice(2).map((filePath) => path.resolve(filePath));
if (filePaths.length === 0) {
  console.error('usage: run-mockup-coverage.js <variant.html> [...]');
  process.exit(1);
}
process.exit(verifyFiles(filePaths));
