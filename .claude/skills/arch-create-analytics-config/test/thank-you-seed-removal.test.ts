/**
 * thank-you seed removal scan (status-lead-seed criteria 2-3)
 *
 * The deleted `.claude/skills/dev-build-astro/kit/thank-you.astro` seed was a
 * second, wrong copy of the lead rule: it picked the analytics transport by
 * probing the DOM for an injected gtm.js script tag, which kit/status-lead.js
 * says never to do. These cases scan the real .claude/ tree so no doc or test
 * can re-cite the deleted file, and check the retired 2026-09-18 lesson stays
 * retired with its history file carrying the lesson rule's Applied line.
 *
 * The scan lives outside open-event-items.test.ts because that file is one of
 * the scanned surfaces: scanning it from inside itself would be circular.
 * This file is the sole legitimate holder of the scanned literals.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { expect, test } from 'bun:test';

const skillRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(skillRoot, '..', '..', '..');
const openEventItemsTest = path.join(
  repoRoot,
  '.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts'
);
const SIZE_LIMIT = 2 * 1024 * 1024;

function collectClaudeFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'recordings') continue;
      out.push(...collectClaudeFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function readIfUnderLimit(file: string): string | null {
  try {
    if (fs.statSync(file).size > SIZE_LIMIT) return null;
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

test('kit/thank-you.astro is deleted and no .claude file references it outside recordings', () => {
  const seedPath = path.join(repoRoot, '.claude/skills/dev-build-astro/kit/thank-you.astro');
  expect(fs.existsSync(seedPath), 'kit/thank-you.astro must be deleted').toBe(false);
  const self = path.resolve(__filename);
  const hits: string[] = [];
  for (const file of collectClaudeFiles(path.join(repoRoot, '.claude'))) {
    if (path.resolve(file) === self) continue;
    const text = readIfUnderLimit(file);
    if (text !== null && text.includes('kit/thank-you.astro')) {
      hits.push(path.relative(repoRoot, file));
    }
  }
  expect(hits, '.claude files still referencing kit/thank-you.astro').toEqual([]);
});

test('analytics docs and the open-event-items test carry no seed phrasing for the deleted file', () => {
  const surfaces = [
    '.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md',
    '.claude/skills/dev-build-astro/subroutines/analytics/gtm.md',
    '.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts'
  ];
  const phrases = ['thank-you seed', 'thank-you lead seed', 'thank-you page seed'];
  for (const rel of surfaces) {
    const text = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    for (const phrase of phrases) {
      expect(text.includes(phrase), `${rel} must not say "${phrase}" for the deleted file`).toBe(false);
    }
  }
  const testText = fs.readFileSync(openEventItemsTest, 'utf8');
  expect(testText, 'the repoint must hold: open-event-items reads kit/status-lead.js').toContain('kit/status-lead.js');
});

test('the 2026-09-18 script-tag detection lesson is retired with an Applied line in its history', () => {
  const lessons = fs.readFileSync(path.join(repoRoot, 'learnings/LESSONS.md'), 'utf8');
  const lessonLine = lessons
    .split('\n')
    .find((line) => line.includes('script-tag-mode-detection-delayed-injection'));
  expect(lessonLine, 'LESSONS.md must not list the retired script-tag detection lesson').toBeUndefined();
  const history = fs.readFileSync(
    path.join(repoRoot, 'learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md'),
    'utf8'
  );
  expect(
    /^Applied \d{4}-\d{2}-\d{2} by .+/m.test(history),
    'the history file must carry the lesson rule\'s Applied <date> by <what stops it> line'
  ).toBe(true);
});
