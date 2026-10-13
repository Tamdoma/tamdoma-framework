import { readdirSync, readFileSync, realpathSync, statSync, type Dirent } from 'node:fs';
import { join } from 'node:path';

function isEnoent(error: unknown): boolean {
  return (error as { code?: string }).code === 'ENOENT';
}

/**
 * readdirSync that treats a concurrently-deleted directory as empty.
 * Only ENOENT is swallowed; anything else still throws.
 */
export function readdirTolerant(root: string): string[] {
  try {
    return readdirSync(root);
  } catch (error) {
    if (isEnoent(error)) return [];
    throw error;
  }
}

/**
 * Read a file enumerated from a live tree. Returns null when the file
 * vanished between enumeration and read (concurrent test fixture cleanup);
 * anything deleted mid-scan is definitionally transient, never a committed
 * surface. Only ENOENT is swallowed; anything else still throws.
 */
export function readFileTolerant(path: string): string | null {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (isEnoent(error)) return null;
    throw error;
  }
}

/**
 * Recursive file walk that skips entries deleted during the walk.
 * A dangling symlink or concurrently-removed file/directory is skipped;
 * only ENOENT is swallowed, anything else still throws.
 * Directory symlinks are followed once per realpath target so scratch trees
 * built from per-entry links (run-fixtures' .claude) traverse like real dirs
 * without looping on cycles.
 */
export function walkFiles(root: string, seenDirs: Set<string> = new Set()): string[] {
  const out: string[] = [];
  let entries: Dirent[];
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch (error) {
    if (isEnoent(error)) return [];
    throw error;
  }
  for (const entry of entries) {
    const fullPath = join(root, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(fullPath, seenDirs));
      continue;
    }
    try {
      const stat = statSync(fullPath);
      if (stat.isFile()) {
        out.push(fullPath);
      } else if (stat.isDirectory()) {
        const realPath = realpathSync(fullPath);
        if (!seenDirs.has(realPath)) {
          seenDirs.add(realPath);
          out.push(...walkFiles(fullPath, seenDirs));
        }
      }
    } catch (error) {
      if (!isEnoent(error)) throw error;
    }
  }
  return out;
}
