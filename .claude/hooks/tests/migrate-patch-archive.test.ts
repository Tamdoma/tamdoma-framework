
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test as runTest, expect } from 'bun:test';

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

test('copies nested patch content before removing the legacy tree', () => {
    writeFile(legacyPath('corrections.md'), '# Corrections\n');
    writeFile(legacyPath('patches', 'root.patch'), 'root bytes\n');
    writeFile(legacyPath('patches', 'nested', 'extra.bin'), 'nested bytes\n');

    const result = migrationModule.migratePatchArchive();

    expect(result.migrated, 'legacy archive should migrate').toBe(true);
    expect(result.archivedFiles, 'every archive file should be counted').toBe(2);
    expect(fs.readFileSync(archivePath('root.patch'), 'utf8'), 'root patch bytes should survive').toBe('root bytes\n');
    expect(fs.readFileSync(archivePath('nested', 'extra.bin'), 'utf8'), 'nested archive bytes should survive').toBe('nested bytes\n');
    expect(fs.existsSync(legacyPath()), 'legacy tree should be removed after verification').toBe(false);
  });

  test('removes an empty legacy archive', () => {
    fs.mkdirSync(legacyPath('patches'), { recursive: true });
    writeFile(legacyPath('corrections.md'), '# Corrections\n');

    const result = migrationModule.migratePatchArchive();

    expect(result.migrated, 'empty legacy archive should migrate').toBe(true);
    expect(result.archivedFiles, 'empty archive should copy no files').toBe(0);
    expect(fs.existsSync(legacyPath()), 'empty legacy tree should be removed').toBe(false);
  });

  test('is a silent no-op when the legacy tree is absent', () => {
    const result = migrationModule.migratePatchArchive();

    expect(result.migrated, 'absent legacy tree should not migrate').toBe(false);
    expect(result.archivedFiles, 'absent legacy tree should report no files').toBe(0);
  });

  test('is idempotent after a completed migration', () => {
    writeFile(legacyPath('patches', 'saved.patch'), 'saved bytes\n');

    const firstResult = migrationModule.migratePatchArchive();
    const secondResult = migrationModule.migratePatchArchive();

    expect(firstResult.migrated, 'first migration should run').toBe(true);
    expect(secondResult.migrated, 'completed migration should not rerun').toBe(false);
    expect(fs.readFileSync(archivePath('saved.patch'), 'utf8'), 'archived bytes should remain').toBe('saved bytes\n');
  });

  test('deduplicates a byte-identical destination', () => {
    const legacyMarkerPath = legacyPath('patches', '.gitkeep');
    const destinationMarkerPath = archivePath('.gitkeep');
    writeFile(legacyMarkerPath, '');
    fs.mkdirSync(path.dirname(destinationMarkerPath), { recursive: true });
    fs.copyFileSync(shippedTemplateMarkerPath, destinationMarkerPath);

    expect(fs.readFileSync(shippedTemplateMarkerPath).length, 'shipped template marker should be empty').toBe(0);

    migrationModule.migratePatchArchive();

    expect(fs.readFileSync(destinationMarkerPath).length, 'identical scaffolded marker should remain empty').toBe(0);
    expect(fs.existsSync(legacyPath()), 'duplicate source should be removed after verification').toBe(false);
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

    expect(thrown instanceof migrationModule.PatchArchiveCollisionError, 'collision should use the specific error type').toBe(true);
    expect(thrown?.message ?? '', 'collision should name the source path').toContain(sourcePath);
    expect(thrown?.message ?? '', 'collision should name the destination path').toContain(destinationPath);
    expect(fs.readFileSync(sourcePath, 'utf8'), 'collision should preserve source bytes').toBe('source bytes\n');
    expect(fs.readFileSync(destinationPath, 'utf8'), 'collision should preserve destination bytes').toBe('destination bytes\n');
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

    expect(thrown instanceof migrationModule.PatchArchiveResidueError, 'residue should use the specific error type').toBe(true);
    expect(thrown?.message ?? '', 'residue error should name the absolute path').toContain(residuePath);
    expect(fs.existsSync(archivePath('saved.patch')), 'residue preflight should prevent copies').toBe(false);
    expect(fs.readFileSync(legacyPath('patches', 'saved.patch'), 'utf8'), 'residue preflight should preserve source').toBe('saved bytes\n');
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

    expect(thrown !== null, 'copy-stage filesystem failure should propagate').toBe(true);
    expect(fs.readFileSync(legacyPath('patches', 'a.patch'), 'utf8'), 'first source should remain').toBe('a bytes\n');
    expect(fs.readFileSync(legacyPath('patches', 'nested', 'b.patch'), 'utf8'), 'nested source should remain').toBe('b bytes\n');
    expect(fs.readFileSync(archivePath('a.patch'), 'utf8'), 'completed copy should remain as a duplicate').toBe('a bytes\n');

    fs.rmSync(archivePath('nested'));
    const rerunResult = migrationModule.migratePatchArchive();

    expect(rerunResult.migrated, 'rerun should converge after the filesystem blocker is removed').toBe(true);
    expect(fs.readFileSync(archivePath('a.patch'), 'utf8'), 'identical duplicate should converge').toBe('a bytes\n');
    expect(fs.readFileSync(archivePath('nested', 'b.patch'), 'utf8'), 'remaining file should migrate').toBe('b bytes\n');
    expect(fs.existsSync(legacyPath()), 'rerun should remove the verified legacy tree').toBe(false);
  });
afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

