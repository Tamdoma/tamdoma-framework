import { expect, test } from 'bun:test';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

for (const driver of ['run-satellite-live-replay.ts', 'run-satellite-update-replay.ts']) {
  test(`${driver} reports how to install a missing blepsis`, async () => {
    const root: string = mkdtempSync(join(tmpdir(), 'replay-missing-'));
    const page: string = join(root, 'index.html');
    writeFileSync(page, '<!doctype html><h1>Fixture</h1>');
    const modulePath: string = join(import.meta.dir, driver);
    try {
      const child: ReturnType<typeof spawn> = spawn(process.execPath, ['-e',
        `import { measureContrastPages } from ${JSON.stringify(modulePath)}; await measureContrastPages('', ${JSON.stringify(root)}, [${JSON.stringify(page)}], ['light']);`,
      ], { env: { ...process.env, PATH: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
      let stderr: string = '';
      child.stderr!.on('data', (chunk: Buffer): void => { stderr += chunk.toString(); });
      const status: number | null = await new Promise((resolve, reject) => {
        child.on('error', reject);
        child.on('close', resolve);
      });
      expect(status).not.toBe(0);
      expect(stderr).toContain('Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser).');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
