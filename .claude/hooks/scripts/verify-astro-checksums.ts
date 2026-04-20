#!/usr/bin/env bun
/**
 * ASTRO PROJECT CHECKSUM VERIFICATION
 *
 * I2: Verifies integrity of critical Astro configuration files
 * Source: 2024-12-18-astro-development-audit.md
 *
 * Tracked files (from SKILL.md):
 * - astro.config.mjs - Project configuration
 * - tailwind.config.mjs - Tailwind configuration
 * - src/layouts/BaseLayout.astro - Primary layout
 *
 * Usage:
 *   bun .claude/hooks/scripts/verify-astro-checksums.ts [project-path]
 *   bun .claude/hooks/scripts/verify-astro-checksums.ts --update [project-path]
 *   bun .claude/hooks/scripts/verify-astro-checksums.ts --init [project-path]
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

interface AstroEntry {
  hash: string;
  updated: string;
}

interface ChecksumRegistry {
  files: Record<string, any>;
  astro: Record<string, AstroEntry>;
  created: string;
  updated: string;
}

interface UpdateResult {
  file: string;
  hash: string;
  status: string;
}

interface VerifyDetail {
  file: string;
  status: string;
  expected?: string;
  actual?: string;
  hint?: string;
}

interface VerifyResults {
  matched: number;
  modified: number;
  missing: number;
  untracked: number;
  details: VerifyDetail[];
}

interface InitResult {
  success: boolean;
  message: string;
  files?: UpdateResult[];
}

// Critical Astro configuration files to track
const TRACKED_FILES: string[] = [
  'astro.config.mjs',
  'astro.config.ts',
  'tailwind.config.mjs',
  'tailwind.config.cjs',
  'tailwind.config.js',
  'src/layouts/BaseLayout.astro',
  'src/layouts/Layout.astro'
];

// Checksum registry location (project-relative)
const CHECKSUM_FILE: string = '.spec/checksums.json';

/**
 * Calculate SHA-256 hash of file content
 */
function hashFile(filePath: string): string | null {
  try {
    const content: string = fs.readFileSync(filePath, 'utf8');
    return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
  } catch (e) {
    return null;
  }
}

/**
 * Load or create checksum registry
 */
function loadRegistry(projectPath: string): ChecksumRegistry {
  const registryPath: string = path.join(projectPath, CHECKSUM_FILE);
  try {
    return JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  } catch (e) {
    return {
      files: {},
      astro: {},
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    };
  }
}

/**
 * Save checksum registry
 */
function saveRegistry(projectPath: string, registry: ChecksumRegistry): void {
  const registryPath: string = path.join(projectPath, CHECKSUM_FILE);
  const dir: string = path.dirname(registryPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  registry.updated = new Date().toISOString();
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2));
}

/**
 * Find existing configuration files in project
 */
function findConfigFiles(projectPath: string): string[] {
  const found: string[] = [];

  for (const file of TRACKED_FILES) {
    const filePath: string = path.join(projectPath, file);
    if (fs.existsSync(filePath)) {
      found.push(file);
    }
  }

  return found;
}

/**
 * Update checksums for all tracked files
 */
function updateChecksums(projectPath: string): UpdateResult[] {
  const registry: ChecksumRegistry = loadRegistry(projectPath);
  const foundFiles: string[] = findConfigFiles(projectPath);
  const results: UpdateResult[] = [];

  // Initialize astro section if needed
  if (!registry.astro) {
    registry.astro = {};
  }

  for (const file of foundFiles) {
    const filePath: string = path.join(projectPath, file);
    const hash: string | null = hashFile(filePath);

    if (hash) {
      const previousHash: string | undefined = registry.astro[file]?.hash;
      registry.astro[file] = {
        hash: hash,
        updated: new Date().toISOString()
      };

      results.push({
        file,
        hash: hash.substring(0, 16) + '...',
        status: previousHash ? (previousHash === hash ? 'UNCHANGED' : 'UPDATED') : 'ADDED'
      });
    }
  }

  saveRegistry(projectPath, registry);
  return results;
}

/**
 * Verify checksums for all tracked files
 */
function verifyChecksums(projectPath: string): VerifyResults {
  const registry: ChecksumRegistry = loadRegistry(projectPath);
  const foundFiles: string[] = findConfigFiles(projectPath);
  const results: VerifyResults = {
    matched: 0,
    modified: 0,
    missing: 0,
    untracked: 0,
    details: []
  };

  // Check tracked files against registry
  if (registry.astro) {
    for (const [file, data] of Object.entries(registry.astro)) {
      const filePath: string = path.join(projectPath, file);

      if (!fs.existsSync(filePath)) {
        results.missing++;
        results.details.push({
          file,
          status: 'MISSING',
          expected: data.hash.substring(0, 16) + '...'
        });
        continue;
      }

      const currentHash: string | null = hashFile(filePath);

      if (currentHash === data.hash) {
        results.matched++;
        results.details.push({ file, status: 'MATCH' });
      } else {
        results.modified++;
        results.details.push({
          file,
          status: 'MODIFIED',
          expected: data.hash.substring(0, 16) + '...',
          actual: currentHash!.substring(0, 16) + '...'
        });
      }
    }
  }

  // Check for untracked files
  for (const file of foundFiles) {
    if (!registry.astro || !registry.astro[file]) {
      results.untracked++;
      results.details.push({
        file,
        status: 'UNTRACKED',
        hint: 'Run with --update to track this file'
      });
    }
  }

  return results;
}

/**
 * Initialize checksums for a new project
 */
function initializeChecksums(projectPath: string): InitResult {
  const foundFiles: string[] = findConfigFiles(projectPath);

  if (foundFiles.length === 0) {
    return {
      success: false,
      message: 'No Astro configuration files found. Is this an Astro project?'
    };
  }

  const results: UpdateResult[] = updateChecksums(projectPath);
  return {
    success: true,
    message: `Initialized checksums for ${results.length} files`,
    files: results
  };
}

/**
 * Format verification report
 */
function formatReport(results: VerifyResults): string {
  let report: string = '\nAstro Checksum Verification Report\n';
  report += '===================================\n\n';

  report += `Matched:   ${results.matched}\n`;
  report += `Modified:  ${results.modified}\n`;
  report += `Missing:   ${results.missing}\n`;
  report += `Untracked: ${results.untracked}\n\n`;

  report += 'Details:\n';
  for (const detail of results.details) {
    let icon: string;
    switch (detail.status) {
      case 'MATCH': icon = '\u2713'; break;
      case 'MODIFIED': icon = '\u2717'; break;
      case 'MISSING': icon = '?'; break;
      case 'UNTRACKED': icon = '\u25CB'; break;
      default: icon = '-';
    }

    report += `  ${icon} ${detail.file} - ${detail.status}`;
    if (detail.expected && detail.actual) {
      report += `\n      Expected: ${detail.expected}`;
      report += `\n      Actual:   ${detail.actual}`;
    }
    if (detail.hint) {
      report += ` (${detail.hint})`;
    }
    report += '\n';
  }

  return report;
}

/**
 * CLI entry point
 */
function main(): void {
  const args: string[] = process.argv.slice(2);
  let command: string = 'verify';
  let projectPath: string = process.cwd();

  // Parse arguments
  for (let i: number = 0; i < args.length; i++) {
    if (args[i] === '--update') {
      command = 'update';
    } else if (args[i] === '--init') {
      command = 'init';
    } else if (args[i] === '--help' || args[i] === '-h') {
      command = 'help';
    } else if (!args[i].startsWith('-')) {
      projectPath = path.resolve(args[i]);
    }
  }

  switch (command) {
    case 'help':
      console.log('Astro Checksum Verification Script');
      console.log('');
      console.log('Usage:');
      console.log('  bun verify-astro-checksums.ts [options] [project-path]');
      console.log('');
      console.log('Options:');
      console.log('  --verify   Verify checksums (default)');
      console.log('  --update   Update checksums for tracked files');
      console.log('  --init     Initialize checksums for new project');
      console.log('  --help     Show this help message');
      console.log('');
      console.log('Tracked files:');
      for (const file of TRACKED_FILES) {
        console.log(`  - ${file}`);
      }
      break;

    case 'init':
      console.log(`Initializing checksums for: ${projectPath}`);
      const initResult: InitResult = initializeChecksums(projectPath);
      console.log(initResult.message);
      if (initResult.files) {
        for (const file of initResult.files) {
          console.log(`  ${file.status}: ${file.file} (${file.hash})`);
        }
      }
      process.exit(initResult.success ? 0 : 1);
      break;

    case 'update':
      console.log(`Updating checksums for: ${projectPath}`);
      const updateResults: UpdateResult[] = updateChecksums(projectPath);
      console.log(`Updated ${updateResults.length} files:`);
      for (const file of updateResults) {
        console.log(`  ${file.status}: ${file.file} (${file.hash})`);
      }
      break;

    case 'verify':
    default:
      console.log(`Verifying checksums for: ${projectPath}`);
      const verifyResults: VerifyResults = verifyChecksums(projectPath);
      console.log(formatReport(verifyResults));

      // Exit with error if any files modified or missing
      if (verifyResults.modified > 0 || verifyResults.missing > 0) {
        console.log('WARNING: Configuration files have been modified or are missing!');
        process.exit(1);
      }
      break;
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export {
  verifyChecksums,
  updateChecksums,
  initializeChecksums,
  findConfigFiles,
  TRACKED_FILES
};
