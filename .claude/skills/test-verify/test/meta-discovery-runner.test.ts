import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

test('meta procedure runner executes discovery assertions', () => {
  const runnerPath: string = resolve('.claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts');
  const root: string = mkdtempSync(join(tmpdir(), 'meta-discovery-runner-'));
  try {
    const seededPath: string = join(root, 'runner.ts');
    const source: string = readFileSync(runnerPath, 'utf8')
      .replace('createRequire(import.meta.url)', `createRequire(${JSON.stringify(runnerPath)})`)
      .replace('join(__dirname, "extract-meta-slice.js")', JSON.stringify(join(dirname(runnerPath), 'extract-meta-slice.js')))
      .replace('function assertDiscoveryPaths(): void {', 'function assertDiscoveryPaths(): void { throw new Error("SEEDED_DISCOVERY_FAILURE");');
    writeFileSync(seededPath, source);
    const result: ReturnType<typeof spawnSync> = spawnSync('bun', [seededPath], { encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr.toString()).toContain('SEEDED_DISCOVERY_FAILURE');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
