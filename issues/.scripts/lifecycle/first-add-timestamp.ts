#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { readCreatedFor } from './run-status-effects';
import { normalizeRepoPath } from './run-status-protocol';

// The current incarnation's first add, not the repository's: a path deleted and re-created (a
// reset re-running the same issues) carries add events from both incarnations, and only the
// current one belongs to the artifact the state file describes. A file's own add events occur only
// at (re-)creation, so its newest add is that incarnation directly. A directory accumulates one
// add event per file ever added under it, so it is dated by its oldest still-present file's own
// newest add: deleted paths' events cannot date it, and a file added later cannot re-date it.
export function firstAddTimestamp(repoPath: string, root: string): string | undefined {
  const normalizedPath = normalizeRepoPath(repoPath);
  if (!fs.statSync(path.join(root, normalizedPath)).isDirectory()) {
    const output = readCreatedFor(root, [
      'log',
      '--diff-filter=A',
      '--follow',
      '--format=%aI',
      '--',
      normalizedPath
    ]).trim();
    const entries = output.split(/\r?\n/).filter((line) => line.length > 0);
    return entries.length === 0 ? undefined : entries[0];
  }
  const output = readCreatedFor(root, [
    'log',
    '--diff-filter=A',
    '--format=%aI',
    '--name-only',
    '--',
    `${normalizedPath}/`
  ]).trim();
  // Newest-first commit blocks: a timestamp line, then the paths that commit added. A path's first
  // sighting is its newest add; the last still-present first sighting is the oldest of those.
  const seen = new Set<string>();
  let commitTimestamp: string | undefined;
  let created: string | undefined;
  for (const line of output.split(/\r?\n/).filter((entry) => entry.length > 0)) {
    if (/^\d{4}-\d{2}-\d{2}T/.test(line)) {
      commitTimestamp = line;
      continue;
    }
    if (commitTimestamp === undefined || seen.has(line)) continue;
    seen.add(line);
    if (fs.existsSync(path.join(root, line))) created = commitTimestamp;
  }
  return created;
}

export function createdFor(repoPath: string, root: string): string {
  const created = firstAddTimestamp(repoPath, root);
  if (created === undefined) {
    throw new Error(`Unable to derive created timestamp for ${repoPath}`);
  }
  return created;
}
