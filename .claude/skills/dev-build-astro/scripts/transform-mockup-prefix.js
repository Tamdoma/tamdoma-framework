#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { transformDist } = require('./lib/mockup-prefix/index.js');

function resolveDistPath(argument) {
  const inputPath = path.resolve(argument);
  const nestedDist = path.join(inputPath, 'dist');
  const distPath = path.basename(inputPath) === 'dist' || !fs.existsSync(nestedDist)
    ? inputPath
    : nestedDist;
  if (!fs.statSync(distPath).isDirectory()) {
    throw new Error(`Mockup dist path is not a directory: ${distPath}`);
  }
  return distPath;
}

async function main() {
  if (process.argv.length !== 3) {
    throw new Error('Usage: node transform-mockup-prefix.js <dist-or-project-path>');
  }
  const distPath = resolveDistPath(process.argv[2]);
  const changedFiles = await transformDist(distPath);
  console.log(`Mockup prefix transform complete: ${changedFiles} file(s) changed.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
