// Shared classification for the restyle route (D1/D4). Reviewed paths are
// every .html entry in publish.json files[] except index.html, plus the
// transitive local dependency closure of each (readMockupDependencies,
// present-only; missing/outside are refusal offenders). Every closure path
// must be recorded in files[] with an equal sha256. Gallery-only is every
// files[] path outside reviewed, excluding index.html.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { readMockupDependencies } from '../../../_shared/scripts/mockup-dependencies';

export interface PublishFileEntry {
  path: string;
  sha256: string;
}

export interface PublishJson {
  files: PublishFileEntry[];
  [key: string]: unknown;
}

export interface RoundClassification {
  reviewed: Map<string, string>;
  indexEntry: PublishFileEntry;
  galleryOnly: string[];
}

export function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

export function parsePublishJson(rawText: string): PublishJson {
  const parsed: unknown = JSON.parse(rawText) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('publish.json is invalid: expected object');
  }
  const files = (parsed as Record<string, unknown>).files;
  if (!Array.isArray(files) || !files.every((file) => file && typeof file === 'object'
    && typeof (file as PublishFileEntry).path === 'string'
    && typeof (file as PublishFileEntry).sha256 === 'string')) {
    throw new Error('publish.json is invalid: expected files[] of {path, sha256}');
  }
  return parsed as PublishJson;
}

/**
 * Re-derives the D1 reviewed/gallery-only sets from publish.json + disk.
 * Reviewed verification is hash-bound; gallery-only paths are not (restyle
 * rewrites them, so a later refusal there would break rerun convergence).
 */
export function classifyRoundFiles(publish: PublishJson, publishDir: string): {
  classification: RoundClassification | null;
  offenders: string[];
} {
  const recorded = new Map<string, string>(publish.files.map((file) => [file.path, file.sha256]));
  const reviewed = new Map<string, string>();
  const offenders = new Set<string>();
  const indexEntry = publish.files.find((file) => file.path === 'index.html');
  if (indexEntry === undefined) offenders.add('index.html (not recorded in publish.json files[])');
  for (const file of publish.files) {
    const rel = file.path;
    if (rel === 'index.html' || !rel.toLowerCase().endsWith('.html')) continue;
    const abs = join(publishDir, rel);
    if (!existsSync(abs)) {
      offenders.add(rel);
      continue;
    }
    if (sha256File(abs) !== file.sha256) offenders.add(rel);
    reviewed.set(rel, file.sha256);
    for (const dependency of readMockupDependencies(abs, publishDir)) {
      const depRel = relative(publishDir, dependency.path);
      const name = depRel.startsWith('..') ? dependency.path : depRel;
      if (dependency.status !== 'present') {
        offenders.add(name);
        continue;
      }
      if (name === rel || reviewed.has(name)) continue;
      const recordedHash = recorded.get(name);
      if (recordedHash === undefined) {
        offenders.add(`${name} (not recorded in publish.json files[])`);
        continue;
      }
      if (sha256File(dependency.path) !== recordedHash) offenders.add(name);
      reviewed.set(name, recordedHash);
    }
  }
  if (indexEntry === undefined) {
    return { classification: null, offenders: [...offenders].sort() };
  }
  const galleryOnly = publish.files
    .filter((file) => file.path !== 'index.html' && !reviewed.has(file.path))
    .map((file) => file.path);
  return { classification: { reviewed, indexEntry, galleryOnly }, offenders: [...offenders].sort() };
}

const NON_LOCAL_REF: RegExp = /^(https?:|data:|mailto:|tel:|#|\/\/)/i;

/**
 * Every local asset the given HTML references, resolved under root. Mirrors
 * stage-publish-set.ts localAssetRefs but keeps missing and outside refs so
 * the caller can refuse naming them.
 */
export function collectLocalRefs(html: string, htmlDir: string, root: string): { present: string[]; missing: string[]; outside: string[] } {
  const refs = new Set<string>();
  for (const match of html.matchAll(/(?:src|href|poster|action)\s*=\s*["']([^"']+)["']/gi)) refs.add(match[1]);
  for (const match of html.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
    for (const part of match[1].split(',')) refs.add(part.trim().split(/\s+/)[0]);
  }
  for (const match of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.add(match[1]);
  const present: string[] = [];
  const missing: string[] = [];
  const outside: string[] = [];
  const seen = new Set<string>();
  for (const ref of refs) {
    if (!ref || NON_LOCAL_REF.test(ref)) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    const abs = resolve(htmlDir, clean);
    if (!(abs === root || abs.startsWith(root + sep))) {
      outside.push(ref);
      continue;
    }
    const rel = abs.slice(root.length + 1);
    if (existsSync(abs) && statSync(abs).isFile()) present.push(rel);
    else missing.push(rel);
  }
  return { present: present.sort(), missing: missing.sort(), outside: outside.sort() };
}

/** Relative file paths under a publish round directory, forward-slash joined. */
export function scanPublishFiles(publishDir: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) out.push(abs.slice(publishDir.length + 1));
    }
  };
  walk(publishDir);
  return out.sort();
}

/** round-NNN folder names under dir whose round exceeds activeRound. */
export function newerRoundFolders(dir: string, activeRound: number): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => {
      if (!entry.isDirectory()) return false;
      const match = /^round-(\d+)$/.exec(entry.name);
      return match !== null && Number.parseInt(match[1], 10) > activeRound;
    })
    .map((entry) => entry.name)
    .sort();
}
