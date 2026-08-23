#!/usr/bin/env bun

import * as path from 'path';
import { comparableAbsolutePath } from './config-state-codec';

// Every write a lifecycle pass makes is bounded by the worktree root that pass resolved. A target
// that leaves that root is refused before the write, not repaired after it: a wrong-root
// application contaminates the shared checkout silently, and the contamination only surfaces when
// an unrelated lane trips over it — a reload kill, a blocked merge, or a hand restore.
export class WriteRootEscapeError extends Error {
  readonly writeRoot: string;
  readonly targetPath: string;
  readonly purpose: string;

  constructor(request: { writeRoot: string; targetPath: string; purpose: string }) {
    super(
      `Refusing a ${request.purpose} write outside its resolved root ${JSON.stringify({
        writeRoot: request.writeRoot,
        targetPath: request.targetPath
      })}`
    );
    this.name = 'WriteRootEscapeError';
    this.writeRoot = request.writeRoot;
    this.targetPath = request.targetPath;
    this.purpose = request.purpose;
  }
}

// An absolute target resolves to itself, so a main-root path handed to a worktree-scoped pass fails
// containment exactly as a `..` escape does — one predicate covers both escape shapes.
export function withinWriteRoot(writeRoot: string, targetPath: string): boolean {
  const root = comparableAbsolutePath(path.resolve(writeRoot));
  const target = comparableAbsolutePath(path.resolve(writeRoot, targetPath));
  return target === root || target.startsWith(`${root}/`);
}

export function resolveWithinWriteRoot(writeRoot: string, targetPath: string, purpose: string): string {
  if (!withinWriteRoot(writeRoot, targetPath)) throw new WriteRootEscapeError({ writeRoot, targetPath, purpose });
  return path.resolve(writeRoot, targetPath);
}
