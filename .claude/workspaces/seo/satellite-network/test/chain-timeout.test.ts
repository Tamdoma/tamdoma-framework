import { expect, test } from 'bun:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('a timed-out chain test stops its checker descendants', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'chain-timeout-'));
  const marker: string = join(root, 'grandchild.called');
  writeFileSync(join(root, 'bun'), [
    '#!/bin/sh',
    'case "$1" in',
    '*/check-homepage-directions.ts)',
    '  (sleep 4; printf survived > "$LIMIT_MARKER") &',
    '  sleep 5',
    '  ;;',
    'esac',
    'exec "$REAL_BUN" "$@"',
    ''
  ].join('\n'), { mode: 0o755 });
  try {
    const start: number = performance.now();
    const proc: Bun.SyncSubprocess = Bun.spawnSync({
      cmd: [process.execPath, 'test', '--isolate', join(import.meta.dir, 'site-nav-routes.test.ts')],
      env: {
        ...process.env,
        PATH: root + ':' + process.env.PATH,
        TMPDIR: root,
        REAL_BUN: process.execPath,
        LIMIT_MARKER: marker
      },
      stdout: 'pipe',
      stderr: 'pipe'
    });
    expect(proc.exitCode, new TextDecoder().decode(proc.stderr)).not.toBe(0);
    Bun.sleepSync(Math.max(0, 5_500 - (performance.now() - start)));
    expect(existsSync(marker), 'checker grandchild ran after the chain test deadline').toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 15_000);
