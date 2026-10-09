/**
 * PUBLISHED BUILD READER
 *
 * One reader for the dist-tree build record (`.build-published.json`) that
 * dev-build gates bind through `${dist_root}`. Backed by the builder's own
 * record module, so triage freshness and close coverage resolve the same
 * build the gate inspected.
 */

import { createRequire } from 'module';
import { resolveInRepo } from './paths';

export interface PublishedBuildRecord {
  built_root?: unknown;
  built_at?: unknown;
  build_id?: unknown;
}

export function readPublishedBuildRecord(projectPath: string): PublishedBuildRecord | null {
  const require = createRequire(import.meta.url);
  const distDir = require(resolveInRepo('.claude/skills/dev-build-astro/scripts/lib/dist-dir.js')) as {
    readPublishedBuild: (resolvedPath: string) => unknown;
  };
  const record = distDir.readPublishedBuild(projectPath);
  return record !== null && typeof record === 'object' ? (record as PublishedBuildRecord) : null;
}
