/**
 * Owner file for infrastructure/checksum-utils.ts.
 *
 * Single temp root via createTempProjectRoot; require after env is set,
 * resetWorkspaceCache in beforeEach. Covers single-read verifyAll,
 * verifyChecksum cases, writer sharing, and CLI verify.
 */
import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let checksumUtils: typeof import('../infrastructure/checksum-utils');
let resetWorkspaceCache: () => void;

beforeAll(() => {
  project = createTempProjectRoot('checksum-utils-');
  tempRoot = project.root;
  checksumUtils = require('../infrastructure/checksum-utils') as typeof import('../infrastructure/checksum-utils');
  resetWorkspaceCache = (require('../infrastructure/paths') as typeof import('../infrastructure/paths')).resetWorkspaceCache;
});

beforeEach(() => {
  resetWorkspaceCache();
});

afterAll(() => {
  project.cleanup();
});

function specRegistryPath(): string {
  return path.join(tempRoot, '.spec', 'checksums.json');
}

function writeFile(target: string, content: string): void {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
}

function readRegistryRaw(): { files: Record<string, any>; updated: string } {
  return JSON.parse(fs.readFileSync(specRegistryPath(), 'utf8'));
}

function setupThreeFileFixture(): { matchPath: string; modifiedPath: string; missingPath: string; matchContent: string; modifiedOriginal: string; modifiedCurrent: string } {
  const matchPath = path.join(tempRoot, 'match.txt');
  const modifiedPath = path.join(tempRoot, 'modified.txt');
  const missingPath = path.join(tempRoot, 'deleted.txt');
  const matchContent = 'match-content';
  const modifiedOriginal = 'original-content';
  const modifiedCurrent = 'current-content';
  writeFile(matchPath, matchContent);
  writeFile(modifiedPath, modifiedCurrent);
  fs.rmSync(missingPath, { force: true });
  const now = new Date().toISOString();
  const registry = {
    files: {
      [matchPath]: { hash: checksumUtils.hash(matchContent), updated: now, size: matchContent.length },
      [modifiedPath]: { hash: checksumUtils.hash(modifiedOriginal), updated: now, size: modifiedOriginal.length },
      [missingPath]: { hash: checksumUtils.hash('gone'), updated: now, size: 4 }
    },
    updated: now
  };
  writeFile(specRegistryPath(), JSON.stringify(registry, null, 2));
  return { matchPath, modifiedPath, missingPath, matchContent, modifiedOriginal, modifiedCurrent };
}

function countRegistryReads(fn: () => void): number {
  let spy: { mock: { calls: unknown[][] }; mockRestore: () => void } | null = null;
  let manualCount = 0;
  let manualOriginal: typeof fs.readFileSync | null = null;
  try {
    spy = spyOn(fs as any, 'readFileSync') as unknown as { mock: { calls: unknown[][] }; mockRestore: () => void };
  } catch {
    manualOriginal = fs.readFileSync;
    const original = fs.readFileSync as (...args: any[]) => unknown;
    (fs as any).readFileSync = function (...args: any[]): unknown {
      if (String(args[0]).endsWith('checksums.json')) {
        manualCount++;
      }
      return (original as any).apply(this, args);
    };
  }
  let spyCount = 0;
  try {
    fn();
  } finally {
    if (spy) {
      spyCount = spy.mock.calls.filter((call) => String(call[0]).endsWith('checksums.json')).length;
      spy.mockRestore();
    } else {
      (fs as any).readFileSync = manualOriginal;
    }
  }
  return spy ? spyCount : manualCount;
}

describe('verifyAll single registry read', () => {
  test('reads checksums.json exactly once over three files', () => {
    setupThreeFileFixture();
    const reads = countRegistryReads(() => {
      checksumUtils.verifyAll();
    });
    expect(reads).toBe(1);
  });

  test('returns matched/modified/missing counts in insertion order', () => {
    const fixture = setupThreeFileFixture();
    const result = checksumUtils.verifyAll();
    expect(result.matched).toBe(1);
    expect(result.modified).toBe(1);
    expect(result.missing).toBe(1);
    expect(result.details.length).toBe(3);
    expect(result.details[0]).toEqual({ path: fixture.matchPath, status: 'MATCH' });
    expect(result.details[1]).toEqual({ path: fixture.modifiedPath, status: 'MODIFIED' });
    expect(result.details[2]).toEqual({ path: fixture.missingPath, status: 'MISSING/ERROR' });
  });
});

describe('verifyChecksum cases', () => {
  test('returns not_tracked for unknown paths', () => {
    setupThreeFileFixture();
    const result = checksumUtils.verifyChecksum(path.join(tempRoot, 'unknown.txt'));
    expect(result.verified).toBe(false);
    expect(result.reason).toBe('not_tracked');
  });

  test('returns read_error with error for unreadable files', () => {
    const fixture = setupThreeFileFixture();
    const result = checksumUtils.verifyChecksum(fixture.missingPath);
    expect(result.verified).toBe(false);
    expect(result.reason).toBe('read_error');
    expect(typeof result.error).toBe('string');
    expect((result.error as string).length > 0).toBe(true);
  });

  test('returns modified with 16-char truncated expected/actual', () => {
    const fixture = setupThreeFileFixture();
    const result = checksumUtils.verifyChecksum(fixture.modifiedPath);
    const expectedHash = checksumUtils.hash(fixture.modifiedOriginal);
    const actualHash = checksumUtils.hash(fixture.modifiedCurrent);
    expect(result.verified).toBe(false);
    expect(result.reason).toBe('modified');
    expect(result.expected).toBe(expectedHash.substring(0, 16) + '...');
    expect(result.actual).toBe(actualHash.substring(0, 16) + '...');
  });
});

describe('writer helpers', () => {
  test('updateContentChecksum stores content type and section metadata', () => {
    fs.rmSync(specRegistryPath(), { force: true });
    const content = '# Title\n\n## Alpha\n\n### Beta\n\n## Gamma\n';
    const result = checksumUtils.updateContentChecksum('content-doc.md', content);
    expect(typeof result.hash).toBe('string');
    expect(result.hash).toBe(checksumUtils.hash(content));
    expect(result.sections.h2_count).toBe(2);
    expect(result.sections.h3_count).toBe(1);
    const registry = readRegistryRaw();
    const entry = registry.files['content-doc.md'];
    expect(entry.type).toBe('content');
    expect(entry.sections).toEqual(result.sections);
    expect(entry.hash).toBe(result.hash);
    expect(entry.size).toBe(content.length);
  });

  test('updateChecksum overwrites content entry and drops type/sections', () => {
    fs.rmSync(specRegistryPath(), { force: true });
    const first = '# Doc\n\n## One\n';
    checksumUtils.updateContentChecksum('shared.md', first);
    const second = 'plain replacement';
    const hash = checksumUtils.updateChecksum('shared.md', second);
    expect(typeof hash).toBe('string');
    expect(hash).toBe(checksumUtils.hash(second));
    const registry = readRegistryRaw();
    const entry = registry.files['shared.md'];
    expect(entry.hash).toBe(hash);
    expect(entry.type).toBeUndefined();
    expect(entry.sections).toBeUndefined();
    expect(entry.size).toBe(second.length);
  });

  test('size uses string length for multibyte content', () => {
    fs.rmSync(specRegistryPath(), { force: true });
    const content = 'h\u00e9llo \u{1F30D} test \u2014 bytes';
    expect(Buffer.byteLength(content, 'utf8') !== content.length).toBe(true);
    checksumUtils.updateChecksum('multi.txt', content);
    checksumUtils.updateContentChecksum('multi-md.md', content);
    const registry = readRegistryRaw();
    expect(registry.files['multi.txt'].size).toBe(content.length);
    expect(registry.files['multi-md.md'].size).toBe(content.length);
  });

  test('backslash paths normalize to forward-slash keys', () => {
    fs.rmSync(specRegistryPath(), { force: true });
    checksumUtils.updateChecksum('subdir\\nested\\file.txt', 'data');
    checksumUtils.updateContentChecksum('other\\doc.md', '# T\n');
    const registry = readRegistryRaw();
    expect(registry.files['subdir/nested/file.txt']).toBeDefined();
    expect(registry.files['subdir\\nested\\file.txt']).toBeUndefined();
    expect(registry.files['other/doc.md']).toBeDefined();
    expect(registry.files['other\\doc.md']).toBeUndefined();
  });

  test('entry.updated precedes registry.updated', () => {
    fs.rmSync(specRegistryPath(), { force: true });
    checksumUtils.updateChecksum('time.txt', 'clock');
    const registry = readRegistryRaw();
    const entryTime = Date.parse(registry.files['time.txt'].updated);
    const registryTime = Date.parse(registry.updated);
    expect(entryTime <= registryTime).toBe(true);
  });
});

describe('signatures and CLI', () => {
  test('exported signatures unchanged', () => {
    expect(typeof checksumUtils.hash).toBe('function');
    expect(typeof checksumUtils.loadRegistry).toBe('function');
    expect(typeof checksumUtils.extractSectionMetadata).toBe('function');
    expect(typeof checksumUtils.updateChecksum).toBe('function');
    expect(typeof checksumUtils.updateContentChecksum).toBe('function');
    expect(typeof checksumUtils.verifyContentChecksum).toBe('function');
    expect(typeof checksumUtils.verifyChecksum).toBe('function');
    expect(typeof checksumUtils.verifyAll).toBe('function');
    expect(checksumUtils.hash.length).toBe(1);
    expect(checksumUtils.updateChecksum.length).toBe(2);
    expect(checksumUtils.updateContentChecksum.length).toBe(2);
    expect(checksumUtils.verifyChecksum.length).toBe(1);
    expect(checksumUtils.verifyAll.length).toBe(0);
  });

  test('CLI verify exits 0 and prints summary lines', () => {
    const matchContent = 'cli-ok';
    const modifiedOriginal = 'cli-original';
    const modifiedCurrent = 'cli-current';
    writeFile(path.join(tempRoot, 'cli-match.txt'), matchContent);
    writeFile(path.join(tempRoot, 'cli-modified.txt'), modifiedCurrent);
    fs.rmSync(path.join(tempRoot, 'cli-missing.txt'), { force: true });
    const now = new Date().toISOString();
    const registry = {
      files: {
        'cli-match.txt': { hash: checksumUtils.hash(matchContent), updated: now, size: matchContent.length },
        'cli-modified.txt': { hash: checksumUtils.hash(modifiedOriginal), updated: now, size: modifiedOriginal.length },
        'cli-missing.txt': { hash: checksumUtils.hash('gone'), updated: now, size: 4 }
      },
      updated: now
    };
    writeFile(specRegistryPath(), JSON.stringify(registry, null, 2));
    const checksumUtilsPath = path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'checksum-utils.ts');
    const result = spawnSync('bun', [checksumUtilsPath, 'verify'], {
      cwd: tempRoot,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec') },
      encoding: 'utf8'
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Matched:');
    expect(result.stdout).toContain('Modified:');
    expect(result.stdout).toContain('Missing:');
    expect(result.stdout).toContain('Matched: 1');
    expect(result.stdout).toContain('Modified: 1');
    expect(result.stdout).toContain('Missing: 1');
  });
});
