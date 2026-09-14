/**
 * CHECKSUM UTILITIES
 *
 * Track file integrity with SHA-256 hashes.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { specPath, ensureDirExists } from './paths';

function registryPath(): string {
  return specPath('checksums.json');
}

interface ChecksumEntry {
  hash: string;
  updated: string;
  size: number;
  type?: string;
  sections?: SectionMetadata;
}

interface ChecksumRegistry {
  files: Record<string, ChecksumEntry>;
  updated: string;
}

interface SectionMetadata {
  h2_count: number;
  h3_count: number;
  total_sections: number;
  h2_sections: string[];
  h3_sections: string[];
}

interface VerifyResult {
  verified: boolean;
  reason?: 'not_tracked' | 'modified' | 'read_error';
  expected?: string;
  actual?: string;
  error?: string;
  hash_match?: boolean;
  sections_match?: boolean;
  stored_sections?: SectionMetadata;
  current_sections?: SectionMetadata;
  section_diff?: { h2_diff: number; h3_diff: number };
}

interface VerifyAllResult {
  matched: number;
  modified: number;
  missing: number;
  details: Array<{ path: string; status: 'MATCH' | 'MODIFIED' | 'MISSING/ERROR' }>;
}

/**
 * Calculate SHA-256 hash.
 */
export function hash(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * Load checksum registry.
 */
export function loadRegistry(): ChecksumRegistry {
  try {
    return JSON.parse(fs.readFileSync(registryPath(), 'utf8')) as ChecksumRegistry;
  } catch {
    return { files: {}, updated: new Date().toISOString() };
  }
}

function saveRegistry(registry: ChecksumRegistry): void {
  registry.updated = new Date().toISOString();
  const target = registryPath();
  ensureDirExists(path.dirname(target));
  fs.writeFileSync(target, JSON.stringify(registry, null, 2));
}

/**
 * Extract section metadata from markdown content.
 */
export function extractSectionMetadata(content: string): SectionMetadata {
  const h2Sections: string[] = [];
  const h3Sections: string[] = [];

  const h2Matches = content.matchAll(/^##\s+(.+)$/gm);
  for (const match of h2Matches) {
    h2Sections.push(match[1].trim());
  }

  const h3Matches = content.matchAll(/^###\s+(.+)$/gm);
  for (const match of h3Matches) {
    h3Sections.push(match[1].trim());
  }

  return {
    h2_count: h2Sections.length,
    h3_count: h3Sections.length,
    total_sections: h2Sections.length + h3Sections.length,
    h2_sections: h2Sections,
    h3_sections: h3Sections
  };
}

function storeEntry(filePath: string, content: string, extra?: Partial<ChecksumEntry>): ChecksumEntry {
  const registry = loadRegistry();
  const relativePath = filePath.replace(/\\/g, '/');

  registry.files[relativePath] = {
    hash: hash(content),
    updated: new Date().toISOString(),
    size: content.length,
    ...extra
  };

  saveRegistry(registry);
  return registry.files[relativePath];
}

/**
 * Update checksum for a file.
 */
export function updateChecksum(filePath: string, content: string): string {
  return storeEntry(filePath, content).hash;
}

/**
 * Update checksum with section metadata (for content files).
 */
export function updateContentChecksum(filePath: string, content: string): { hash: string; sections: SectionMetadata } {
  const entry = storeEntry(filePath, content, { type: 'content', sections: extractSectionMetadata(content) });
  return {
    hash: entry.hash,
    sections: entry.sections!
  };
}

/**
 * Verify content file with section comparison.
 */
export function verifyContentChecksum(filePath: string): VerifyResult {
  const registry = loadRegistry();
  const relativePath = filePath.replace(/\\/g, '/');
  const stored = registry.files[relativePath];

  if (!stored) {
    return { verified: false, reason: 'not_tracked' };
  }

  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const currentHash = hash(content);
    const currentSections = extractSectionMetadata(content);

    const result: VerifyResult = {
      verified: currentHash === stored.hash,
      hash_match: currentHash === stored.hash
    };

    if (stored.sections) {
      result.sections_match = (
        currentSections.h2_count === stored.sections.h2_count &&
        currentSections.h3_count === stored.sections.h3_count
      );
      result.stored_sections = stored.sections;
      result.current_sections = currentSections;

      if (!result.sections_match) {
        result.section_diff = {
          h2_diff: currentSections.h2_count - stored.sections.h2_count,
          h3_diff: currentSections.h3_count - stored.sections.h3_count
        };
      }
    }

    if (!result.verified) {
      result.reason = 'modified';
      result.expected = stored.hash.substring(0, 16) + '...';
      result.actual = currentHash.substring(0, 16) + '...';
    }

    return result;
  } catch (e) {
    return { verified: false, reason: 'read_error', error: (e as Error).message };
  }
}

function verifyAgainstEntry(filePath: string, stored: ChecksumEntry): VerifyResult {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const currentHash = hash(content);

    if (currentHash === stored.hash) {
      return { verified: true };
    }

    return {
      verified: false,
      reason: 'modified',
      expected: stored.hash.substring(0, 16) + '...',
      actual: currentHash.substring(0, 16) + '...'
    };
  } catch (e) {
    return { verified: false, reason: 'read_error', error: (e as Error).message };
  }
}

/**
 * Verify file hasn't changed unexpectedly.
 */
export function verifyChecksum(filePath: string): VerifyResult {
  const registry = loadRegistry();
  const relativePath = filePath.replace(/\\/g, '/');
  const stored = registry.files[relativePath];

  if (!stored) {
    return { verified: false, reason: 'not_tracked' };
  }

  return verifyAgainstEntry(filePath, stored);
}

/**
 * Verify all tracked files.
 */
export function verifyAll(): VerifyAllResult {
  const registry = loadRegistry();
  const results: VerifyAllResult = { matched: 0, modified: 0, missing: 0, details: [] };

  for (const filePath of Object.keys(registry.files)) {
    const stored = registry.files[filePath.replace(/\\/g, '/')];
    const result: VerifyResult = stored ? verifyAgainstEntry(filePath, stored) : { verified: false, reason: 'not_tracked' };

    if (result.verified) {
      results.matched++;
      results.details.push({ path: filePath, status: 'MATCH' });
    } else if (result.reason === 'modified') {
      results.modified++;
      results.details.push({ path: filePath, status: 'MODIFIED' });
    } else {
      results.missing++;
      results.details.push({ path: filePath, status: 'MISSING/ERROR' });
    }
  }

  return results;
}

// CLI entry point
if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];

  if (command === 'verify') {
    const results = verifyAll();
    console.log('Checksum Verification Report');
    console.log('============================');
    console.log(`Tracked: ${Object.keys(loadRegistry().files).length} files`);
    console.log(`Matched: ${results.matched}`);
    console.log(`Modified: ${results.modified}`);
    console.log(`Missing: ${results.missing}`);
    console.log('');
    console.log('Details:');
    for (const detail of results.details) {
      const icon = detail.status === 'MATCH' ? '\u2713' : detail.status === 'MODIFIED' ? '\u2717' : '?';
      console.log(`${icon} ${detail.path} - ${detail.status}`);
    }
  } else if (command === 'update' && args[1]) {
    const filePath = args[1];
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const checksum = updateChecksum(filePath, content);
      console.log(`Updated checksum for ${filePath}: ${checksum.substring(0, 16)}...`);
    } catch (e) {
      console.error(`Error: ${(e as Error).message}`);
      process.exit(1);
    }
  } else {
    console.log('Usage:');
    console.log('  bun checksum-utils.ts verify        - Verify all tracked files');
    console.log('  bun checksum-utils.ts update <path> - Update checksum for a file');
  }
}
