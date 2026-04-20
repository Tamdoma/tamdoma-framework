#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

const WORKFLOW_ROOT = path.join(process.cwd(), '.claude', 'workflow');
const FORBIDDEN_PHRASES = [
  'Skip PROCEED Gate',
  'Skip waiting for PROCEED',
  'valid skip-gate case',
  'Spawn immediately with `Status: ALL VERIFIED`'
];

function walkMarkdownFiles(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) {
    return files;
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdownFiles(fullPath, files);
      continue;
    }

    if (entry.name.endsWith('.md')) {
      files.push(fullPath);
    }
  }

  return files;
}

const matches: Array<{ filePath: string; phrase: string }> = [];

for (const filePath of walkMarkdownFiles(WORKFLOW_ROOT)) {
  const content = fs.readFileSync(filePath, 'utf8');
  for (const phrase of FORBIDDEN_PHRASES) {
    if (content.includes(phrase)) {
      matches.push({
        filePath: path.relative(process.cwd(), filePath),
        phrase
      });
    }
  }
}

console.log('Workflow Forbidden Phrase Scan');
console.log('==============================');

if (matches.length === 0) {
  console.log('PASS: no forbidden workflow phrases found');
  process.exit(0);
}

for (const match of matches) {
  console.log(`FAIL ${match.filePath} -> ${match.phrase}`);
}

console.log(`\nFound ${matches.length} forbidden workflow phrase matches`);
process.exit(1);
