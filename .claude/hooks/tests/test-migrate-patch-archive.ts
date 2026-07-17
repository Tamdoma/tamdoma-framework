#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test as runTest, finish } from './harness/test-harness';
import { assertContains, assertEqual } from './harness/asserts';
import { setTestSpecRoot } from '../infrastructure/paths';

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'migrate-patch-archive-'));
const shippedTemplateMarkerPath = path.join(__dirname, '..', '..', 'workflow', '.spec-template', 'patches', '.gitkeep');
process.env.CLAUDE_PROJECT_DIR = tempRoot;
setTestSpecRoot(path.join(tempRoot, '.spec'));

const migrationModule = require(path.join(__dirname, '..', 'infrastructure', 'ensure-spec-exists.ts')) as {
  migratePatchArchive: () => { migrated: boolean; archivedFiles: number };
  PatchArchiveCollisionError: new (sourcePath: string, destinationPath: string) => Error;
  PatchArchiveResidueError: new (residuePath: string) => Error;
};

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function legacyPath(...segments: string[]): string {
  return path.join(tempRoot, '.spec', 'learnings', ...segments);
}

function archivePath(...segments: string[]): string {
  return path.join(tempRoot, '.spec', 'patches', ...segments);
}

function resetRepo(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
}

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetRepo();
    fn();
  });
}

console.log('\nPatch Archive Migration Tests');
console.log('='.repeat(50));

try {
  test('copies nested patch content before removing the legacy tree', () => {
    writeFile(legacyPath('corrections.md'), '# Corrections\n');
    writeFile(legacyPath('patches', 'root.patch'), 'root bytes\n');
    writeFile(legacyPath('patches', 'nested', 'extra.bin'), 'nested bytes\n');

    const result = migrationModule.migratePatchArchive();

    assertEqual(result.migrated, true, 'legacy archive should migrate');
    assertEqual(result.archivedFiles, 2, 'every archive file should be counted');
    assertEqual(fs.readFileSync(archivePath('root.patch'), 'utf8'), 'root bytes\n', 'root patch bytes should survive');
    assertEqual(fs.readFileSync(archivePath('nested', 'extra.bin'), 'utf8'), 'nested bytes\n', 'nested archive bytes should survive');
    assertEqual(fs.existsSync(legacyPath()), false, 'legacy tree should be removed after verification');
  });

  test('removes an empty legacy archive', () => {
    fs.mkdirSync(legacyPath('patches'), { recursive: true });
    writeFile(legacyPath('corrections.md'), '# Corrections\n');

    const result = migrationModule.migratePatchArchive();

    assertEqual(result.migrated, true, 'empty legacy archive should migrate');
    assertEqual(result.archivedFiles, 0, 'empty archive should copy no files');
    assertEqual(fs.existsSync(legacyPath()), false, 'empty legacy tree should be removed');
  });

  test('is a silent no-op when the legacy tree is absent', () => {
    const result = migrationModule.migratePatchArchive();

    assertEqual(result.migrated, false, 'absent legacy tree should not migrate');
    assertEqual(result.archivedFiles, 0, 'absent legacy tree should report no files');
  });

  test('is idempotent after a completed migration', () => {
    writeFile(legacyPath('patches', 'saved.patch'), 'saved bytes\n');

    const firstResult = migrationModule.migratePatchArchive();
    const secondResult = migrationModule.migratePatchArchive();

    assertEqual(firstResult.migrated, true, 'first migration should run');
    assertEqual(secondResult.migrated, false, 'completed migration should not rerun');
    assertEqual(fs.readFileSync(archivePath('saved.patch'), 'utf8'), 'saved bytes\n', 'archived bytes should remain');
  });

  test('deduplicates a byte-identical destination', () => {
    const legacyMarkerPath = legacyPath('patches', '.gitkeep');
    const destinationMarkerPath = archivePath('.gitkeep');
    writeFile(legacyMarkerPath, '');
    fs.mkdirSync(path.dirname(destinationMarkerPath), { recursive: true });
    fs.copyFileSync(shippedTemplateMarkerPath, destinationMarkerPath);

    assertEqual(fs.readFileSync(shippedTemplateMarkerPath).length, 0, 'shipped template marker should be empty');

    migrationModule.migratePatchArchive();

    assertEqual(fs.readFileSync(destinationMarkerPath).length, 0, 'identical scaffolded marker should remain empty');
    assertEqual(fs.existsSync(legacyPath()), false, 'duplicate source should be removed after verification');
  });

  test('rejects a conflicting destination with both absolute paths', () => {
    const sourcePath = legacyPath('patches', 'conflict.patch');
    const destinationPath = archivePath('conflict.patch');
    writeFile(sourcePath, 'source bytes\n');
    writeFile(destinationPath, 'destination bytes\n');

    let thrown: Error | null = null;
    try {
      migrationModule.migratePatchArchive();
    } catch (error) {
      thrown = error as Error;
    }

    assertEqual(thrown instanceof migrationModule.PatchArchiveCollisionError, true, 'collision should use the specific error type');
    assertContains(thrown?.message ?? '', sourcePath, 'collision should name the source path');
    assertContains(thrown?.message ?? '', destinationPath, 'collision should name the destination path');
    assertEqual(fs.readFileSync(sourcePath, 'utf8'), 'source bytes\n', 'collision should preserve source bytes');
    assertEqual(fs.readFileSync(destinationPath, 'utf8'), 'destination bytes\n', 'collision should preserve destination bytes');
  });

  test('rejects unexpected legacy residue before mutation', () => {
    const residuePath = legacyPath('notes.md');
    writeFile(legacyPath('patches', 'saved.patch'), 'saved bytes\n');
    writeFile(residuePath, 'unexpected\n');

    let thrown: Error | null = null;
    try {
      migrationModule.migratePatchArchive();
    } catch (error) {
      thrown = error as Error;
    }

    assertEqual(thrown instanceof migrationModule.PatchArchiveResidueError, true, 'residue should use the specific error type');
    assertContains(thrown?.message ?? '', residuePath, 'residue error should name the absolute path');
    assertEqual(fs.existsSync(archivePath('saved.patch')), false, 'residue preflight should prevent copies');
    assertEqual(fs.readFileSync(legacyPath('patches', 'saved.patch'), 'utf8'), 'saved bytes\n', 'residue preflight should preserve source');
  });

  test('copy-stage failure preserves the complete source and rerun converges duplicates', () => {
    writeFile(legacyPath('patches', 'a.patch'), 'a bytes\n');
    writeFile(legacyPath('patches', 'nested', 'b.patch'), 'b bytes\n');
    writeFile(archivePath('nested'), 'blocking file\n');

    let thrown: Error | null = null;
    try {
      migrationModule.migratePatchArchive();
    } catch (error) {
      thrown = error as Error;
    }

    assertEqual(thrown !== null, true, 'copy-stage filesystem failure should propagate');
    assertEqual(fs.readFileSync(legacyPath('patches', 'a.patch'), 'utf8'), 'a bytes\n', 'first source should remain');
    assertEqual(fs.readFileSync(legacyPath('patches', 'nested', 'b.patch'), 'utf8'), 'b bytes\n', 'nested source should remain');
    assertEqual(fs.readFileSync(archivePath('a.patch'), 'utf8'), 'a bytes\n', 'completed copy should remain as a duplicate');

    fs.rmSync(archivePath('nested'));
    const rerunResult = migrationModule.migratePatchArchive();

    assertEqual(rerunResult.migrated, true, 'rerun should converge after the filesystem blocker is removed');
    assertEqual(fs.readFileSync(archivePath('a.patch'), 'utf8'), 'a bytes\n', 'identical duplicate should converge');
    assertEqual(fs.readFileSync(archivePath('nested', 'b.patch'), 'utf8'), 'b bytes\n', 'remaining file should migrate');
    assertEqual(fs.existsSync(legacyPath()), false, 'rerun should remove the verified legacy tree');
  });
} finally {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
}

finish();
