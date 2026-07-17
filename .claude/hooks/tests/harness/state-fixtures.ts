/**
 * Shared state-fixture helpers for hook test files.
 *
 * All helpers are pure functions taking explicit paths: they resolve
 * nothing at module scope (no cwd/env capture), so import order can
 * never redirect which files a fixture touches.
 */

import * as fs from 'fs';
import * as path from 'path';

const restoreHandle = Symbol('restoreHandle');

type PendingBackup =
  | { kind: 'original-present'; source: string; backup: string }
  | { kind: 'original-absent'; source: string; backup: string };

type BackupLifecycle = PendingBackup | { kind: 'completed' };

export interface BackupHandle {
  readonly [restoreHandle]: () => void;
}

function runFileOperation(
  operation: string,
  paths: { source: string; backup: string },
  action: () => void
): void {
  try {
    action();
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(
        `${operation} failed for source "${paths.source}" and backup "${paths.backup}": ${error.message}`
      );
    }
    throw error;
  }
}

function backupEntryExists(paths: { source: string; backup: string }): boolean {
  try {
    fs.lstatSync(paths.backup);
    return true;
  } catch (error) {
    if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
      return false;
    }
    if (error instanceof Error) {
      throw new Error(
        `Backup artifact check failed for source "${paths.source}" and backup "${paths.backup}": ${error.message}`
      );
    }
    throw error;
  }
}

function createHandle(initialState: PendingBackup): BackupHandle {
  let state: BackupLifecycle = initialState;

  return Object.freeze({
    [restoreHandle]: (): void => {
      if (state.kind === 'completed') {
        return;
      }

      const { source, backup } = state;
      if (state.kind === 'original-present') {
        if (!fs.existsSync(backup)) {
          throw new Error(
            `Cannot restore source "${source}": recorded backup "${backup}" is missing`
          );
        }
        runFileOperation('Restore copy', { source, backup }, () => {
          fs.mkdirSync(path.dirname(source), { recursive: true });
          fs.copyFileSync(backup, source);
        });
        runFileOperation('Backup removal', { source, backup }, () => fs.unlinkSync(backup));
      } else {
        runFileOperation('Fixture source removal', { source, backup }, () => {
          fs.rmSync(source, { force: true });
        });
      }

      state = { kind: 'completed' };
    }
  });
}

export function backupFile(source: string, backup: string): BackupHandle {
  if (backupEntryExists({ source, backup })) {
    throw new Error(
      `Cannot back up source "${source}": backup artifact "${backup}" already exists`
    );
  }

  if (!fs.existsSync(source)) {
    return createHandle({ kind: 'original-absent', source, backup });
  }

  runFileOperation('Backup copy', { source, backup }, () => {
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.copyFileSync(source, backup);
  });
  return createHandle({ kind: 'original-present', source, backup });
}

export function restoreFile(handle: BackupHandle): void {
  handle[restoreHandle]();
}

export function resetWorkspaceCache(): void {
  // Required at call time so cache-reset always reaches the same module
  // instance the test just exercised, even after require-cache surgery.
  const pathsModule = require('../../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}
