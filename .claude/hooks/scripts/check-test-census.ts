#!/usr/bin/env bun

// check-test-census.ts — the K3 growth check. Compares each area's tracked
// *.test.* file count and summed line count at HEAD with the merge base
// (merge-base of HEAD and $AKROGON_BASE; door decision W4). A rise in either
// count fails cheap unless the same diff (merge-base..HEAD, plus the working
// tree) carries a non-empty reason file under .claude/test-growth/ naming
// that area. A fall needs nothing. Unset base or a failed diff skips with a
// printed line and exit 0. *.spec.* files are excluded: production spec
// modules are not tests. Runs no tests.

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';

function git(args: string[]): { ok: boolean; stdout: string } {
  const out = spawnSync('git', args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
  return { ok: out.status === 0, stdout: out.stdout ?? '' };
}

const base = process.env.AKROGON_BASE;
if (base === undefined || base === '') {
  console.log('test-census: AKROGON_BASE unset or empty; skipping the rise check');
  process.exit(0);
}
const mergeBaseOut = git(['merge-base', 'HEAD', base]);
if (!mergeBaseOut.ok || mergeBaseOut.stdout.trim() === '') {
  console.log(`test-census: merge-base against ${base} failed; skipping the rise check`);
  process.exit(0);
}
const mergeBase = mergeBaseOut.stdout.trim();

function areaOf(filePath: string): string {
  const parts = filePath.split('/');
  if (filePath.startsWith('.claude/skills/')) return `.claude/skills/${parts[2]}`;
  if (filePath.startsWith('.claude/hooks/')) return '.claude/hooks';
  if (filePath.startsWith('.claude/workflow/')) return '.claude/workflow';
  if (filePath.startsWith('.claude/scoreboard/')) return '.claude/scoreboard';
  if (filePath.startsWith('integrations/')) return 'integrations';
  if (filePath.startsWith('.claude/workspaces/')) return `.claude/workspaces/${parts[2]}/${parts[3]}`;
  if (filePath.startsWith('packages/')) return `packages/${parts[1]}`;
  return '.';
}

function isTestFile(filePath: string): boolean {
  return /\.test\.[^.]+$/.test(filePath) && !filePath.startsWith('issues/');
}

function censusAtHead(): Map<string, { files: number; lines: number }> {
  const census = new Map<string, { files: number; lines: number }>();
  const files = git(['ls-files']).stdout.split('\n').filter((line) => line !== '' && isTestFile(line));
  for (const file of files) {
    let lineCount = 0;
    try {
      lineCount = fs.readFileSync(file, 'utf8').split('\n').length - 1;
    } catch {
      continue;
    }
    const area = areaOf(file);
    const bucket = census.get(area) ?? { files: 0, lines: 0 };
    bucket.files += 1;
    bucket.lines += lineCount;
    census.set(area, bucket);
  }
  return census;
}

function censusAtRef(ref: string): Map<string, { files: number; lines: number }> {
  const census = new Map<string, { files: number; lines: number }>();
  const tree = git(['ls-tree', '-r', ref]);
  if (!tree.ok) return census;
  const entries: Array<{ sha: string; path: string }> = [];
  for (const line of tree.stdout.split('\n')) {
    const match = line.match(/^\d+ blob ([0-9a-f]{40})\t(.+)$/);
    if (match && isTestFile(match[2])) entries.push({ sha: match[1], path: match[2] });
  }
  if (entries.length === 0) return census;
  // One batch process for every blob: output is repeated blocks of
  // `<sha> blob <size>\n<bytes>\n`. Lines are counted by newline count.
  const batch = spawnSync('git', ['cat-file', '--batch'], {
    input: entries.map((entry) => entry.sha).join('\n') + '\n',
    maxBuffer: 512 * 1024 * 1024,
  });
  if (batch.status !== 0 || batch.stdout === null) return census;
  const buffer: Buffer = batch.stdout;
  let offset = 0;
  for (const entry of entries) {
    const headerEnd = buffer.indexOf(10, offset);
    if (headerEnd === -1) break;
    const header = buffer.subarray(offset, headerEnd).toString('utf8');
    const sizeMatch = header.match(/^[0-9a-f]{40} blob (\d+)$/);
    if (!sizeMatch) break;
    const size = Number(sizeMatch[1]);
    const contentStart = headerEnd + 1;
    let newlines = 0;
    for (let index = contentStart; index < contentStart + size; index += 1) {
      if (buffer[index] === 10) newlines += 1;
    }
    offset = contentStart + size + 1; // trailing newline after each object
    const area = areaOf(entry.path);
    const bucket = census.get(area) ?? { files: 0, lines: 0 };
    bucket.files += 1;
    bucket.lines += newlines;
    census.set(area, bucket);
  }
  return census;
}

// Reason files in the diff: added or modified .claude/test-growth/*.md at
// HEAD vs the merge base, or present in the working tree as untracked. A
// file covers the areas its text names (the area path appears verbatim).
function reasonFilesInDiff(): Array<{ path: string; content: string }> {
  const diff = git(['diff', '--name-only', '--diff-filter=AM', mergeBase, 'HEAD', '--', '.claude/test-growth/']);
  const files: Array<{ path: string; content: string }> = [];
  for (const line of diff.stdout.split('\n')) {
    if (line.trim() === '') continue;
    try {
      const content = fs.readFileSync(line.trim(), 'utf8');
      if (content.trim() !== '') files.push({ path: line.trim(), content });
    } catch { /* deleted again in the working tree: no cover */ }
  }
  const untracked = git(['ls-files', '--others', '--exclude-standard', '.claude/test-growth/']);
  for (const line of untracked.stdout.split('\n')) {
    if (line.trim() === '') continue;
    try {
      const content = fs.readFileSync(line.trim(), 'utf8');
      if (content.trim() !== '') files.push({ path: line.trim(), content });
    } catch { /* unreadable: no cover */ }
  }
  return files;
}

const head = censusAtHead();
const baseCensus = censusAtRef(mergeBase);
const reasons = reasonFilesInDiff();

const areas = new Set<string>([...head.keys(), ...baseCensus.keys()]);
const violations: string[] = [];
for (const area of [...areas].sort()) {
  const now = head.get(area) ?? { files: 0, lines: 0 };
  const then = baseCensus.get(area) ?? { files: 0, lines: 0 };
  const fileRise = now.files - then.files;
  const lineRise = now.lines - then.lines;
  if (fileRise <= 0 && lineRise <= 0) continue;
  const covered = reasons.some((reason) => reason.content.includes(area));
  if (covered) continue;
  const parts: string[] = [];
  if (fileRise > 0) parts.push(`+${fileRise} file(s)`);
  if (lineRise > 0) parts.push(`+${lineRise} line(s)`);
  violations.push(`${area}: test census rose ${parts.join(' and ')} since ${mergeBase.slice(0, 10)} with no reason file under .claude/test-growth/ in this diff`);
}

if (violations.length > 0) {
  for (const violation of violations) console.error(`test-census: ${violation}`);
  console.error(`test-census: ${violations.length} violation(s)`);
  process.exit(1);
}
console.log('test-census: ok');
process.exit(0);
