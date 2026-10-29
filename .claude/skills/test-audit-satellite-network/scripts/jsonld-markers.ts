#!/usr/bin/env bun

// Purpose: fail-closed scan for unresolved content-weaver slot markers in a
// package site's built HTML (jsonld-slot-fill plan D5; brief done-criterion
// 5). Any literal "content-weaver:" left in dist means the renderer left a
// slot unfilled, so the audit refuses the site and names the repin target.
// Pooled sites are not scanned.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { AuditHalt } from './audit-core';
import { hasSitePackage } from '../../_shared/libraries/site-design';
import { buildRecordPath } from '../../_shared/libraries/build-record';
import { repoRoot } from '../../_shared/libraries/repo-paths';

const RENDERERS_DIR = join('.claude', 'skills', 'dev-render-satellite', 'renderers');
const CONTENT_MARKER = 'content-weaver:';
const VERSION_NAME = /^\d+\.\d+\.\d+$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const compareVersions = (left: string, right: string): number => {
  const l = left.split('.').map(Number);
  const r = right.split('.').map(Number);
  return l[0] - r[0] || l[1] - r[1] || l[2] - r[2];
};

// Semver-max frozen renderer directory is the repin target; the site's own
// build record names the pin it was rendered by.
export function rendererPin(siteRoot: string): string {
  const names = readdirSync(join(repoRoot(), RENDERERS_DIR), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && VERSION_NAME.test(entry.name))
    .map((entry) => entry.name)
    .sort(compareVersions);
  const newest = names[names.length - 1];
  if (newest === undefined) throw new Error(join(repoRoot(), RENDERERS_DIR) + ': no renderer versions found');
  const recordPath = buildRecordPath(siteRoot);
  if (!existsSync(recordPath)) return 'repin to renderer ' + newest;
  const record: unknown = JSON.parse(readFileSync(recordPath, 'utf8'));
  const current = isRecord(record) && typeof record.renderer_version === 'string' ? record.renderer_version : undefined;
  return current === undefined ? 'repin to renderer ' + newest : 'rendered by ' + current + ', repin to ' + newest;
}

// audit-core keeps its own private copies; the pattern is copied per the
// brief rather than exported.
function walkFiles(rootPath: string): string[] {
  if (!existsSync(rootPath)) return [];
  return readdirSync(rootPath, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(rootPath, entry.name);
    if (entry.isDirectory()) return walkFiles(fullPath);
    return statSync(fullPath).isFile() ? [fullPath] : [];
  });
}

export function checkJsonLdMarkers(siteRoot: string, siteId: string): void {
  if (!hasSitePackage(siteRoot)) return;
  const dist = join(siteRoot, '07-build', 'dist');
  for (const filePath of walkFiles(dist).filter((path) => path.endsWith('.html')).sort()) {
    if (!readFileSync(filePath, 'utf8').includes(CONTENT_MARKER)) continue;
    throw new AuditHalt('JSON_LD_MARKER_UNRESOLVED',
      siteId + ': ' + relative(dist, filePath) + ' still carries a content-weaver marker; ' + rendererPin(siteRoot));
  }
}
