import * as fs from 'fs';
import * as path from 'path';

/**
 * Copies the framework tree that run-effort-guard-live.ts needs into
 * targetRoot, without any folder named test or tests. The script copies the
 * .claude and integrations trees of the root it lives in once per run, four
 * runs per call, and removes them again. Test folders are most of those trees
 * and a run with a stub claude reads none of them, so a test that runs the
 * script from this copy writes and removes about a third of the files.
 */
export function copyEffortGuardRoot(sourceRoot: string, targetRoot: string): void {
  const withoutTestFolders = (entryPath: string): boolean => {
    const name: string = path.basename(entryPath);
    return name !== 'test' && name !== 'tests';
  };
  for (const tree of ['.claude', 'integrations']) {
    fs.cpSync(path.join(sourceRoot, tree), path.join(targetRoot, tree), { recursive: true, filter: withoutTestFolders });
  }
}
