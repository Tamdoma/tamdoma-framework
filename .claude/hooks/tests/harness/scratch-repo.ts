import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';

export interface ScratchRepo {
  readonly root: string;
  cleanup(): void;
}

/**
 * A git repo in a fresh os.tmpdir() root whose .claude is a symlink to the
 * real tree. Spawned CLIs run with cwd/CLAUDE_PROJECT_DIR = root, so their
 * repo-relative .temp/ writes land outside the checkout. cleanup() removes
 * the whole root; register it in afterAll.
 */
export function createScratchRepo(prefix: string): ScratchRepo {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const sourceRoot = path.resolve(__dirname, '..', '..', '..', '..');
  try {
    fs.symlinkSync(path.join(sourceRoot, '.claude'), path.join(root, '.claude'), 'dir');
    execFileSync('git', ['init', '-q'], { cwd: root });
  } catch (err) {
    fs.rmSync(root, { recursive: true, force: true });
    throw err;
  }
  let completed = false;
  return Object.freeze({
    root,
    cleanup(): void {
      if (completed) return;
      fs.rmSync(root, { recursive: true, force: true });
      completed = true;
    }
  });
}
