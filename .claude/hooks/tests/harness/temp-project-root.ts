import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { resetWorkspaceCache } from '../../infrastructure/paths';

const TEST_SPEC_ROOT_ENV = 'TAMDOMA_TEST_SPEC_ROOT';

export interface TempProjectRoot {
  readonly root: string;
  cleanup(): void;
}

export type SavedVariable = { kind: 'present'; value: string } | { kind: 'absent' };

export function saveVariable(name: string): SavedVariable {
  return Object.prototype.hasOwnProperty.call(process.env, name)
    ? { kind: 'present', value: process.env[name]! }
    : { kind: 'absent' };
}

export function restoreVariable(name: string, saved: SavedVariable): void {
  if (saved.kind === 'present') {
    process.env[name] = saved.value;
  } else {
    delete process.env[name];
  }
}

export function createTempProjectRoot(prefix: string): TempProjectRoot {
  const previousProjectDir = saveVariable('CLAUDE_PROJECT_DIR');
  const previousSpecRoot = saveVariable(TEST_SPEC_ROOT_ENV);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  process.env.CLAUDE_PROJECT_DIR = root;
  // The per-command sandbox preload points this at its own throwaway .spec;
  // rebind it so hooks resolve .spec inside this owned root instead.
  process.env[TEST_SPEC_ROOT_ENV] = path.join(root, '.spec');
  resetWorkspaceCache();
  let completed = false;

  return Object.freeze({
    root,
    cleanup(): void {
      if (completed) return;

      // Restore only while this root is still bound, so a late cleanup leaves a newer root alone.
      if (process.env.CLAUDE_PROJECT_DIR === root && process.env[TEST_SPEC_ROOT_ENV] === path.join(root, '.spec')) {
        restoreVariable('CLAUDE_PROJECT_DIR', previousProjectDir);
        restoreVariable(TEST_SPEC_ROOT_ENV, previousSpecRoot);
        resetWorkspaceCache();
      }
      fs.rmSync(root, { recursive: true, force: true });
      completed = true;
    }
  });
}
