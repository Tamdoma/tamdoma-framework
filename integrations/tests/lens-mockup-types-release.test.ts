import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'bun:test';

const recorded: string = readFileSync(join(import.meta.dir, 'fixtures/lens-mockup-types/recorded.ts'), 'utf8');
const script: string = join(import.meta.dir, '../lens/scripts/check-mockup-types.ts');

test.each([
  ['recorded map', recorded, 0],
  ['comment prose', recorded.replace("  '.ttf': 'font/ttf'", "  '.ttf': 'font/ttf'\n  // Example only: '.avif': 'image/avif'\n  /* Old example: '.vtt': 'text/plain' */"), 0],
  ['MIME change', recorded.replace("'.vtt': 'text/vtt'", "'.vtt': 'text/plain'"), 1]
] as const)('release CLI handles %s', (_name: string, body: string, expectedStatus: number): void => {
  const dir: string = mkdtempSync(join(tmpdir(), 'lens-types-release-'));
  try {
    const fixture: string = join(dir, 'source.ts');
    writeFileSync(fixture, body);
    const result: ReturnType<typeof spawnSync> = spawnSync('bun', [script, '--recorded', fixture], { encoding: 'utf8' });
    expect(result.status).toBe(expectedStatus);
    if (expectedStatus === 1) expect(result.stdout.toString()).toContain('.vtt');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
