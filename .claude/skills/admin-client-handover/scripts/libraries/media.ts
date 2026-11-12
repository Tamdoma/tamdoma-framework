import * as fs from 'node:fs';
import * as path from 'node:path';
import { fail, mkdirp, walkFiles } from './util';
import type { MediaSeed } from './inventory';

const FETCH_TIMEOUT_MS = 6000;
export const OVERSIZE_BYTES = 25 * 1024 * 1024;

export const isUploadsUrl = (url: string, uploadsBase: string | null): boolean =>
  uploadsBase !== null && url.startsWith(uploadsBase);

// HEAD content-length with GET fallback; -1 when unreachable.
export const remoteSize = async (url: string): Promise<number> => {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      const length = res.headers.get('content-length');
      await res.arrayBuffer().catch(() => new ArrayBuffer(0));
      if (length !== null) return Number(length);
    } catch {
      // try next method
    }
  }
  return -1;
};

// Download one media URL into <root>/public<pathname>, following redirects.
export const downloadOne = async (root: string, url: string, strict: boolean): Promise<string | null> => {
  const pathname = new URL(url).pathname;
  const target = path.join(root, 'public', ...pathname.split('/').filter(Boolean));
  if (fs.existsSync(target)) return pathname;
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30000) });
    if (!res.ok) {
      if (strict) fail('media download failed ' + res.status + ' ' + url);
      return null;
    }
    const bytes = Buffer.from(await res.arrayBuffer());
    mkdirp(path.dirname(target));
    fs.writeFileSync(target, bytes);
    return pathname;
  } catch (error) {
    if (strict) fail('media download failed ' + url + ': ' + (error as Error).message);
    return null;
  }
};

const STRING_LITERAL = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g;

// File-like relative strings (a.jpg, dir/b.png) found next to a prefix
// literal inside the same src/data file; joined onto the prefix to expand
// it into concrete URLs (plan D8 / Q7 correction).
const relativeFileStrings = (text: string): string[] => {
  const found: string[] = [];
  for (const match of text.matchAll(STRING_LITERAL)) {
    const value = match[0].slice(1, -1);
    if (value === '' || value.includes('://') || value.startsWith('/') || value.startsWith('.')) continue;
    if (!/[a-z0-9-_]+\.[a-z0-9]+$/i.test(value)) continue;
    found.push(value);
  }
  return found;
};

export interface MediaDownload {
  url: string;
  pathname: string;
  record: string;
  strict: boolean;
}

export interface MediaPlan {
  downloads: MediaDownload[];
  rewrites: { literal: string; replacement: string }[];
  origins: string[];
  uploadsSkipped: string[];
}

// Build the download+rewrite plan from answers. Prefix entries expand via
// filename-like string literals in the src/data files that name the prefix.
export const planMedia = (
  workRoot: string,
  include: string[],
  prefixes: Record<string, string>,
  uploadsBase: string | null,
  seedRecords: MediaSeed[],
): MediaPlan => {
  const downloads = new Map<string, MediaDownload>();
  const rewrites: { literal: string; replacement: string }[] = [];
  const uploadsSkipped: string[] = [];
  const recordOf = (url: string): string => seedRecords.find((seed) => seed.url === url)?.record ?? 'media.include';

  const addDownload = (url: string, strict: boolean): void => {
    if (isUploadsUrl(url, uploadsBase)) {
      if (!uploadsSkipped.includes(url)) uploadsSkipped.push(url);
      return;
    }
    const pathname = new URL(url).pathname;
    const existing = downloads.get(pathname);
    if (existing !== undefined && existing.url !== url) {
      fail('media collision: ' + existing.url + ' and ' + url + ' map to public' + pathname);
    }
    if (existing === undefined) {
      downloads.set(pathname, { url, pathname, record: strict ? recordOf(url) : 'prefix expansion', strict });
    }
  };

  for (const url of include) addDownload(url, true);

  const dataFiles = walkFiles(workRoot).filter((rel) => rel.startsWith('src/data/'));
  for (const [prefix, local] of Object.entries(prefixes)) {
    for (const rel of dataFiles) {
      const text = fs.readFileSync(path.join(workRoot, rel), 'utf8');
      if (!text.includes(prefix)) continue;
      for (const relative of relativeFileStrings(text)) {
        addDownload(prefix + relative, false);
      }
    }
    rewrites.push({ literal: prefix, replacement: local });
  }

  for (const { url, pathname } of downloads.values()) {
    rewrites.push({ literal: url, replacement: pathname });
  }

  const origins = new Set<string>();
  for (const url of include) origins.add(new URL(url).origin);
  for (const prefix of Object.keys(prefixes)) origins.add(new URL(prefix).origin);

  return {
    downloads: [...downloads.values()].sort((a, b) => a.url.localeCompare(b.url)),
    rewrites,
    origins: [...origins].sort(),
    uploadsSkipped,
  };
};

// Literal rewrites in kept files; public/_headers is excluded (CSP tokens are
// handled by csp-edit). Returns files rewritten.
export const applyRewrites = (root: string, rewrites: { literal: string; replacement: string }[]): string[] => {
  const changed: string[] = [];
  if (rewrites.length === 0) return changed;
  for (const rel of walkFiles(root)) {
    if (rel === 'public/_headers') continue;
    const full = path.join(root, rel);
    const text = fs.readFileSync(full, 'utf8');
    let next = text;
    for (const { literal, replacement } of rewrites) {
      if (literal !== replacement) next = next.split(literal).join(replacement);
    }
    if (next !== text) {
      fs.writeFileSync(full, next);
      changed.push(rel);
    }
  }
  return changed;
};
