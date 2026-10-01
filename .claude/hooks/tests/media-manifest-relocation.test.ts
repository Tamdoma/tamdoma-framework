import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const CLAUDE_DIR = path.join(SOURCE_ROOT, '.claude');
const STALE_FRAGMENT = 'business/media/' + 'media-manifest.json';

function collectHits(dir: string, hits: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    const repoRelative = path.relative(SOURCE_ROOT, fullPath).replace(/\\/g, '/');
    if (repoRelative.includes('tests/fixtures')) {
      continue;
    }
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') {
        continue;
      }
      collectHits(fullPath, hits);
    } else if (entry.isFile()) {
      let content: string;
      try {
        content = fs.readFileSync(fullPath, 'utf8');
      } catch {
        continue;
      }
      if (content.includes('\0')) {
        continue;
      }
      if (content.includes(STALE_FRAGMENT)) {
        hits.push(repoRelative);
      }
    }
  }
}

test('media manifest relocation leaves no stale reference', () => {
  const hits: string[] = [];
  collectHits(CLAUDE_DIR, hits);
  expect(hits.length === 0, `Expected no stale manifest reference, got ${JSON.stringify(hits)}`).toBe(true);
});
