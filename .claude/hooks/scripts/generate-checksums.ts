#!/usr/bin/env bun
/**
 * Generate checksums for all hook files
 * H7: Creates checksums.json for integrity verification
 * Source: 2025-12-18-hook-robustness-audit.md (lines 627-651)
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
const HOOKS_ROOT: string = path.join(__dirname, '..');
const OUTPUT_FILE: string = path.join(HOOKS_ROOT, 'checksums.json');

interface ChecksumData {
  _generated: string;
  _version: string;
  files: Record<string, string>;
}

/**
 * Recursively get all .ts files in a directory
 */
function getTsFiles(dir: string, fileList: string[] = []): string[] {
  const files: string[] = fs.readdirSync(dir);

  for (const file of files) {
    const filePath: string = path.join(dir, file);
    const stat: fs.Stats = fs.statSync(filePath);

    if (stat.isDirectory()) {
      // Skip node_modules and scripts (generator/utility scripts, not runtime hooks)
      if (file !== 'node_modules' && file !== 'scripts') {
        getTsFiles(filePath, fileList);
      }
    } else if (file.endsWith('.ts')) {
      fileList.push(filePath);
    }
  }

  return fileList;
}

/**
 * Generate SHA-256 checksum for a file
 */
function generateChecksum(filePath: string): string {
  const content: Buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Main function
 */
function main(): void {
  console.log('Generating checksums for hook files...\n');

  const files: string[] = getTsFiles(HOOKS_ROOT);
  const checksums: ChecksumData = {
    _generated: new Date().toISOString(),
    _version: '1.0.0',
    files: {}
  };

  for (const file of files) {
    // Use relative path from hooks root
    const relativePath: string = path.relative(HOOKS_ROOT, file).replace(/\\/g, '/');
    const checksum: string = generateChecksum(file);
    checksums.files[relativePath] = checksum;
    console.log(`  ${relativePath}: ${checksum.substring(0, 12)}...`);
  }

  // Write checksums file
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(checksums, null, 2));
  console.log(`\nWrote ${Object.keys(checksums.files).length} checksums to checksums.json`);
}

if (require.main === module) {
  main();
}

export { generateChecksum, getTsFiles };
