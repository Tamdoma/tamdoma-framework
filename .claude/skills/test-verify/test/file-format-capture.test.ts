import { expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { captureFinishedSite } from '../../_shared/libraries/finished-site-review/site-capture';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';

const distRoot: string = resolve(import.meta.dir, '../../dev-build-astro/scripts/fixtures/archetype-intent/pass/dist');

test('capture accepts the shipped file-format status-page build', async (): Promise<void> => {
  const projectPath: string = mkdtempSync(join(tmpdir(), 'file-format-capture-'));
  try {
    writeFileSync(join(projectPath, '.build-published.json'), JSON.stringify({ build_id: 'fixture-pass' }));
    const manifest = await captureFinishedSite({ distRoot, projectPath, outDir: join(projectPath, 'capture'), browser: null, dependsOn: [] });
    expect(manifest.routes.map((route) => route.url_path)).toEqual(['/thank-you']);
    expect(manifest.routes[0].captures.map((capture) => capture.width)).toEqual([360, 1440]);
  } finally {
    rmSync(projectPath, { recursive: true, force: true });
  }
});

test('browser route receives the emitted flat HTML bytes', async (): Promise<void> => {
  const server = await serveStatic(distRoot, null);
  try {
    const response: Response = await fetch(`${server.origin}/thank-you`);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(readFileSync(join(distRoot, 'thank-you.html'), 'utf8'));
  } finally {
    await server.close();
  }
});
