import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';

const distRoot: string = resolve(import.meta.dir, '../../dev-build-astro/scripts/fixtures/archetype-intent/pass/dist');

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
