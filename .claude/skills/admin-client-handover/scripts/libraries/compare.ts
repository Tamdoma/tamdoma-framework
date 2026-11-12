import * as fs from 'node:fs';
import * as path from 'node:path';
import { isProbablyText, run, walkFiles } from './util';
import { EVIDENCE_BASENAMES } from './archive';

export interface FileDiff {
  path: string;
  kind: 'changed' | 'only-in-work' | 'only-in-base';
  hunks: string[];
  changedLines: string[];
}

const diffHunks = (oldFile: string | null, newFile: string | null): { hunks: string[]; changedLines: string[] } => {
  const args = ['-u'];
  const a = oldFile ?? '/dev/null';
  const b = newFile ?? '/dev/null';
  args.push(a, b);
  const res = run('diff', args);
  const lines = res.stdout.split('\n');
  const firstHunk: number = lines.findIndex((line: string): boolean => line.startsWith('@@'));
  const hunks: string[] = firstHunk === -1 ? [] : lines.slice(firstHunk);
  const changedLines = lines.filter((line) => (line.startsWith('+') || line.startsWith('-')) && !line.startsWith('+++') && !line.startsWith('---'));
  return { hunks, changedLines };
};

export const diffTrees = (baseRoot: string, workRoot: string): FileDiff[] => {
  const baseFiles = new Set(walkFiles(baseRoot));
  const workFiles = new Set(walkFiles(workRoot));
  const diffs: FileDiff[] = [];
  const all = [...new Set([...baseFiles, ...workFiles])].sort();
  for (const rel of all) {
    const inBase = baseFiles.has(rel);
    const inWork = workFiles.has(rel);
    const baseFile = path.join(baseRoot, rel);
    const workFile = path.join(workRoot, rel);
    if (inBase && inWork) {
      const a = fs.readFileSync(baseFile);
      const b = fs.readFileSync(workFile);
      if (a.equals(b)) continue;
      if (!isProbablyText(a) || !isProbablyText(b)) {
        diffs.push({ path: rel, kind: 'changed', hunks: [], changedLines: [] });
        continue;
      }
      const { hunks, changedLines } = diffHunks(baseFile, workFile);
      diffs.push({ path: rel, kind: 'changed', hunks, changedLines });
    } else if (inWork) {
      const b = fs.readFileSync(workFile);
      const isText = isProbablyText(b);
      const { hunks, changedLines } = isText ? diffHunks(null, workFile) : { hunks: [], changedLines: [] };
      diffs.push({ path: rel, kind: 'only-in-work', hunks, changedLines });
    } else {
      const a = fs.readFileSync(baseFile);
      const isText = isProbablyText(a);
      const { hunks, changedLines } = isText ? diffHunks(baseFile, null) : { hunks: [], changedLines: [] };
      diffs.push({ path: rel, kind: 'only-in-base', hunks, changedLines });
    }
  }
  return diffs;
};

// ---------------------------------------------------------------------------
// Dist compare (plan D11/D12): exact-path pairs, then hash-stripped basename
// pairs, then identical-bytes pairs; leftovers are only-in-* differences.

const HASH_SEGMENT = /^(.*)\.([A-Za-z0-9_-]{6,12})(\.[^.]+)$/;

export const normalizedName = (rel: string): string => {
  const dir = path.posix.dirname(rel);
  const base = path.posix.basename(rel);
  const match = HASH_SEGMENT.exec(base);
  const stripped = match === null ? base : match[1] + match[3];
  return (dir === '.' ? '' : dir + '/') + stripped;
};

export interface DistDiff {
  path: string;
  kind: 'changed' | 'only-in-original' | 'only-in-clean';
  listed: boolean;
  reason: string;
}

const bytesOf = (root: string, rel: string): Buffer => fs.readFileSync(path.join(root, rel));

export const compareDists = (
  originalDist: string,
  cleanDist: string,
  isListedLine: (line: string) => boolean,
  mediaPaths: ReadonlySet<string>,
): DistDiff[] => {
  const original = walkFiles(originalDist).filter((rel) => !EVIDENCE_BASENAMES.has(path.posix.basename(rel)));
  const clean = walkFiles(cleanDist).filter((rel) => !EVIDENCE_BASENAMES.has(path.posix.basename(rel)));
  const diffs: DistDiff[] = [];

  const pairedOriginal = new Set<string>();
  const pairedClean = new Set<string>();
  const pairs: { a: string; b: string }[] = [];

  const cleanSet = new Set(clean);
  for (const rel of original) {
    if (cleanSet.has(rel)) {
      pairs.push({ a: rel, b: rel });
      pairedOriginal.add(rel);
      pairedClean.add(rel);
    }
  }
  const byNorm = new Map<string, string[]>();
  for (const rel of clean) {
    if (pairedClean.has(rel)) continue;
    const norm = normalizedName(rel);
    byNorm.set(norm, [...(byNorm.get(norm) ?? []), rel]);
  }
  for (const rel of original) {
    if (pairedOriginal.has(rel)) continue;
    const candidates = byNorm.get(normalizedName(rel)) ?? [];
    const match = candidates.find((candidate) => !pairedClean.has(candidate));
    if (match !== undefined) {
      pairs.push({ a: rel, b: match });
      pairedOriginal.add(rel);
      pairedClean.add(match);
    }
  }
  const remainingClean = clean.filter((rel) => !pairedClean.has(rel));
  for (const rel of original) {
    if (pairedOriginal.has(rel)) continue;
    const bytes = bytesOf(originalDist, rel);
    const twin = remainingClean.find((candidate) => !pairedClean.has(candidate) && bytesOf(cleanDist, candidate).equals(bytes));
    if (twin !== undefined) {
      pairs.push({ a: rel, b: twin });
      pairedOriginal.add(rel);
      pairedClean.add(twin);
    }
  }

  const linesContainListing = (a: string, b: string): boolean | null => {
    const aBytes = bytesOf(originalDist, a);
    const bBytes = bytesOf(cleanDist, b);
    if (!isProbablyText(aBytes) || !isProbablyText(bBytes)) {
      return mediaPaths.has(b) ? true : null;
    }
    const { changedLines } = diffHunks(path.join(originalDist, a), path.join(cleanDist, b));
    return changedLines.some((line) => isListedLine(line));
  };

  for (const { a, b } of pairs) {
    if (bytesOf(originalDist, a).equals(bytesOf(cleanDist, b))) continue;
    const listed = linesContainListing(a, b);
    const pathLabel = a === b ? a : a + ' -> ' + b;
    if (listed === true) {
      diffs.push({ path: pathLabel, kind: 'changed', listed: true, reason: 'change-list literal' });
    } else if (listed === null && mediaPaths.has(b)) {
      diffs.push({ path: pathLabel, kind: 'changed', listed: true, reason: 'media download' });
    } else {
      diffs.push({ path: pathLabel, kind: 'changed', listed: false, reason: 'unlisted' });
    }
  }
  for (const rel of original) {
    if (!pairedOriginal.has(rel)) {
      diffs.push({ path: rel, kind: 'only-in-original', listed: mediaPaths.has(rel), reason: mediaPaths.has(rel) ? 'media download' : 'unlisted' });
    }
  }
  for (const rel of clean) {
    if (!pairedClean.has(rel)) {
      const localMedia = mediaPaths.has(rel);
      diffs.push({ path: rel, kind: 'only-in-clean', listed: localMedia, reason: localMedia ? 'media download' : 'unlisted' });
    }
  }
  diffs.sort((a, b) => a.path.localeCompare(b.path));
  return diffs;
};
