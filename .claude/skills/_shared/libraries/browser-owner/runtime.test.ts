import { expect, test } from 'bun:test';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('concurrent runtime mints can sweep the same broken links', async (): Promise<void> => {
  const root: string = mkdtempSync(join(tmpdir(), 'runtime-race-'));
  const xdg: string = join(root, 'xdg');
  mkdirSync(xdg);
  const children: ChildProcessWithoutNullStreams[] = [];
  try {
    for (let i: number = 0; i < 1000; i += 1) symlinkSync(join(root, 'gone'), join(xdg, 'pm-dead-' + i));
    const script: string = `
      import { mintBrowserRuntime, removeBrowserRuntime } from ${JSON.stringify(join(import.meta.dir, 'index.mjs'))};
      process.stdout.write('ready');
      await new Promise((resolve) => process.stdin.once('data', resolve));
      removeBrowserRuntime(mintBrowserRuntime('runtime-'));
      process.exit(0);
    `;
    const ready: Promise<void>[] = [];
    const results: Promise<{ code: number | null; stderr: string }>[] = [];
    for (let i: number = 0; i < 16; i += 1) {
      const child: ChildProcessWithoutNullStreams = spawn(process.execPath, ['-e', script], {
        env: { ...process.env, TMPDIR: root, XDG_RUNTIME_DIR: xdg },
      });
      children.push(child);
      let stderr: string = '';
      child.stderr.on('data', (data: Buffer): void => { stderr += data.toString(); });
      ready.push(once(child.stdout, 'data').then((): void => {}));
      results.push(new Promise((resolve, reject): void => {
        child.once('error', reject);
        child.once('close', (code: number | null): void => resolve({ code, stderr }));
      }));
    }
    await Promise.all(ready);
    for (const child of children) child.stdin.end('go');
    const completed: { code: number | null; stderr: string }[] = await Promise.all(results);
    expect(completed.filter((result): boolean => result.code !== 0)).toEqual([]);
    expect(readdirSync(xdg)).toEqual([]);
  } finally {
    for (const child of children) {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }
    rmSync(root, { recursive: true, force: true });
  }
}, 30000);
