import { expect, test } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// leftover-pairs-reach-gate criterion 5: the blocked-row machinery is
// deleted end to end — no script, doc, fixture or test under .claude may
// write or read 00-network/homepage-design-blocked.json or carry the
// design-blocked judgment. This test is the load-bearing regression: the
// scan pins the absence, since any surviving writer or reader necessarily
// names one of the two literals. Recorded dispatch transcripts of the
// retired machinery under the fixture-network recordings directory are
// historical data, not live surface.
//
// Red at planning: writers, readers, docs and fixtures all carry the
// literals today.

const repoRoot = join(import.meta.dir, '..', '..', '..');
const scanRoot = join(repoRoot, '.claude');
const recordingsExclusion = join(
  '.claude',
  'workspaces',
  'seo',
  'satellite-network',
  'test',
  'fixture-network',
  'homepage-chain',
  'recordings',
);
const selfPath = join('hooks', 'tests', 'no-design-blocked-surface.test.ts');

const NEEDLES = ['homepage-design-blocked', 'design-blocked'];
const SKIP_EXTENSIONS = new Set(['.png', '.webp', '.jpg', '.jpeg', '.woff2', '.ttf', '.mp4']);
const MAX_BYTES = 4 * 1024 * 1024;

const walk = (dir: string): string[] => {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
};

test('no script, doc, fixture or test under .claude references the deleted blocked surface', () => {
  const offenders: string[] = [];
  for (const file of walk(scanRoot)) {
    const rel = file.slice(scanRoot.length + 1);
    if (join('.claude', rel).startsWith(recordingsExclusion)) continue;
    if (rel === selfPath) continue;
    const extension = file.includes('.') ? '.' + file.split('.').pop()!.toLowerCase() : '';
    if (SKIP_EXTENSIONS.has(extension)) continue;
    const stat = statSync(file);
    if (stat.size > MAX_BYTES || stat.size === 0) continue;
    const bytes = readFileSync(file);
    if (bytes.includes(0)) continue; // binary
    const text = bytes.toString('utf8');
    for (const needle of NEEDLES) {
      if (text.includes(needle)) {
        offenders.push(join('.claude', rel) + ' carries ' + needle);
      }
    }
  }
  expect(offenders).toEqual([]);
});
