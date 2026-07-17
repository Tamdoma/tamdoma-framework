import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

export interface TempProjectRoot {
  readonly root: string;
  cleanup(): void;
}

export function createTempProjectRoot(prefix: string): TempProjectRoot {
  const previousProjectDir = Object.prototype.hasOwnProperty.call(process.env, 'CLAUDE_PROJECT_DIR')
    ? { kind: 'present' as const, value: process.env.CLAUDE_PROJECT_DIR! }
    : { kind: 'absent' as const };
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  process.env.CLAUDE_PROJECT_DIR = root;
  let completed = false;

  return Object.freeze({
    root,
    cleanup(): void {
      if (completed) return;

      if (previousProjectDir.kind === 'present') {
        process.env.CLAUDE_PROJECT_DIR = previousProjectDir.value;
      } else {
        delete process.env.CLAUDE_PROJECT_DIR;
      }
      fs.rmSync(root, { recursive: true, force: true });
      completed = true;
    }
  });
}
