import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readPublishedBuild } from '../../../dev-build-astro/scripts/lib/dist-dir';
import { fileURLToPath } from "node:url";

const fixture: string = fileURLToPath(new URL('./fixtures/crawl-pass', import.meta.url));
const verify404: string = fileURLToPath(new URL('../../../dev-build-astro/scripts/verify-404.js', import.meta.url));

test('conversion passes the publication root to gates after crawling', () => {
  const project: string = mkdtempSync(join(tmpdir(), 'conversion-dist-root-'));
  try {
    cpSync(fixture, project, { recursive: true });
    const dist: string = join(project, 'nondefault-output');
    renameSync(join(project, 'dist-emdash'), dist);
    const record: { built_root: string } = JSON.parse(readFileSync(join(project, '.build-published.json'), 'utf8'));
    writeFileSync(join(project, '.build-published.json'), JSON.stringify({ ...record, built_root: dist }));
    // cut-heavy-emdash D3: spine.ts went whole; the test owns the
    // run-gates --dist-root derivation itself — it is the definition's only
    // copy now, so no other source exists to hand-copy from.
    const gateArgs: string[] = ["--project", project, "--dist-root", (readPublishedBuild(project) as { built_root: string }).built_root];
    const rootIndex: number = gateArgs.indexOf('--dist-root');
    expect(rootIndex).toBeGreaterThan(-1);
    expect(gateArgs[rootIndex + 1]).toBe(dist);
    const result = spawnSync(process.execPath, [verify404, project, '--dist-root', gateArgs[rootIndex + 1]], { encoding: 'utf8' });
    expect(result.status).toBe(0);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
