#!/usr/bin/env bun
/**
 * approved-page-data — approved saved revision for extracted page data (agent-content-extraction D7).
 *
 *   approved-page-data.js save --root <data-root>
 *   approved-page-data.js diff --root <data-root>
 *
 * save copies each extraction-output file under <data-root> to the
 * <data-root>/_approved/ mirror, preserving relative paths, and prunes
 * mirror files with no current counterpart. diff compares current files
 * against the mirror and exits 1 with a unified drift report when anything
 * differs, printing the check-extracted-entries.js rerun line; drift is
 * reported, never auto-overwritten.
 *
 * Candidates: **\/*.json and **\/*.ts under the root, excluding shared/
 * (prepass-owned), _approved/ itself, and _* private files. Offer runs pass
 * the offer data root (src/offers/<slug>/data); the mirror lives under it.
 */

const fs = require('fs');
const path = require('path');

const MIRROR = '_approved';

function halt(code, detail) {
  console.error('HALT: ' + code + ': ' + detail);
  process.exit(1);
}

function walk(root) {
  const out = [];
  const visit = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name === 'shared' || entry.name === MIRROR || entry.name.startsWith('_')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile() && (full.endsWith('.json') || full.endsWith('.ts'))) {
        out.push(path.relative(root, full).replace(/\\/g, '/'));
      }
    }
  };
  visit(root);
  return out;
}

// Minimal LCS line diff for small text files.
function diffLines(oldLines, newLines) {
  const n = oldLines.length;
  const m = newLines.length;
  const table = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[i][j] = oldLines[i] === newLines[j]
        ? table[i + 1][j + 1] + 1
        : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (oldLines[i] === newLines[j]) {
      ops.push({ kind: 'same', line: oldLines[i], oldNo: i + 1, newNo: j + 1 });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      ops.push({ kind: 'del', line: oldLines[i], oldNo: i + 1 });
      i += 1;
    } else {
      ops.push({ kind: 'add', line: newLines[j], newNo: j + 1 });
      j += 1;
    }
  }
  while (i < n) {
    ops.push({ kind: 'del', line: oldLines[i], oldNo: i + 1 });
    i += 1;
  }
  while (j < m) {
    ops.push({ kind: 'add', line: newLines[j], newNo: j + 1 });
    j += 1;
  }
  return ops;
}

function save(root) {
  const mirror = path.join(root, MIRROR);
  const files = walk(root);
  for (const rel of files) {
    const dest = path.join(mirror, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(root, rel), dest);
  }
  let pruned = 0;
  if (fs.existsSync(mirror)) {
    const wanted = new Set(files);
    const visit = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          visit(full);
          if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
        } else if (!wanted.has(path.relative(mirror, full).replace(/\\/g, '/'))) {
          console.log('pruned: ' + path.relative(mirror, full).replace(/\\/g, '/'));
          fs.rmSync(full);
          pruned += 1;
        }
      }
    };
    visit(mirror);
  }
  console.log(`saved ${files.length} file(s) to ${MIRROR}/`);
  void pruned;
}

function diff(root) {
  const mirror = path.join(root, MIRROR);
  const current = new Set(walk(root));
  const approved = new Set(fs.existsSync(mirror) ? walk(mirror) : []);
  const drift = [];
  for (const rel of [...current].sort()) {
    if (!approved.has(rel)) {
      drift.push(`new: ${rel}`);
      continue;
    }
    const oldText = fs.readFileSync(path.join(mirror, rel), 'utf8').replace(/\r\n/g, '\n');
    const newText = fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
    if (oldText === newText) continue;
    const ops = diffLines(oldText.split('\n'), newText.split('\n'));
    const hunks = ops
      .filter((op) => op.kind !== 'same')
      .map((op) => (op.kind === 'del' ? `- ${op.line}` : `+ ${op.line}`));
    drift.push(`drift: ${rel}\n--- approved\n+++ current\n${hunks.join('\n')}`);
  }
  for (const rel of [...approved].sort()) {
    if (!current.has(rel)) drift.push(`removed: ${rel}`);
  }
  if (drift.length === 0) {
    console.log('clean: no drift from the approved revision');
    return;
  }
  console.log(drift.join('\n'));
  console.log(`recheck: rerun check-extracted-entries.js over ${root} after resolving drift`);
  process.exit(1);
}

function main() {
  const [command, flag, root] = process.argv.slice(2);
  if ((command !== 'save' && command !== 'diff') || flag !== '--root' || !root) {
    halt('INVALID_INPUT', 'usage: approved-page-data.js <save|diff> --root <data-root>');
  }
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    halt('INVALID_INPUT', '--root is not a directory: ' + root);
  }
  if (command === 'save') save(path.resolve(root));
  else diff(path.resolve(root));
}

main();
