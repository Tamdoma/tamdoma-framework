/**
 * Shared state-fixture helpers for hook test files.
 *
 * All helpers are pure functions taking explicit paths: they resolve
 * nothing at module scope (no cwd/env capture), so import order can
 * never redirect which files a fixture touches.
 */

import * as fs from 'fs';
import * as path from 'path';

export function backupFile(source: string, backup: string): void {
  if (!fs.existsSync(source)) {
    return;
  }
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  fs.copyFileSync(source, backup);
}

export function restoreFile(source: string, backup: string): void {
  if (fs.existsSync(backup)) {
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.copyFileSync(backup, source);
    fs.unlinkSync(backup);
    return;
  }
  if (fs.existsSync(source)) {
    fs.rmSync(source, { force: true });
  }
}

export function resetWorkspaceCache(): void {
  // Required at call time so cache-reset always reaches the same module
  // instance the test just exercised, even after require-cache surgery.
  const pathsModule = require('../../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}
