import { expect, test } from 'bun:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RECORDED_REPLAY_LIMIT_MS, SITE_NAV_ROUTES_LIMIT_MS } from './chain-test';

const assertChainDeadline = (file: string, limitMs: number): void => {
  const root: string = mkdtempSync(join(tmpdir(), 'chain-timeout-'));
  const marker: string = join(root, 'grandchild.called');
  writeFileSync(join(root, 'bun'), [
    '#!/bin/sh',
    'case "$1" in',
    '*/check-homepage-directions.ts)',
    '  (sleep ' + String(limitMs / 1_000 + 1) + '; printf survived > "$LIMIT_MARKER") &',
    '  sleep ' + String(limitMs / 1_000 + 2),
    '  ;;',
    'esac',
    'exec "$REAL_BUN" "$@"',
    ''
  ].join('\n'), { mode: 0o755 });
  try {
    const start: number = performance.now();
    const proc: Bun.SyncSubprocess = Bun.spawnSync({
      cmd: [process.execPath, 'test', '--isolate', join(import.meta.dir, file)],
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
    Bun.sleepSync(Math.max(0, limitMs + 2_500 - (performance.now() - start)));
    expect(existsSync(marker), 'checker grandchild ran after the chain test deadline').toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

test('a timed-out chain test stops its checker descendants', () => {
  assertChainDeadline('site-nav-routes.test.ts', SITE_NAV_ROUTES_LIMIT_MS);
}, SITE_NAV_ROUTES_LIMIT_MS + 33_000);

test('the recorded-pass chain test enforces its measured deadline', () => {
  assertChainDeadline('chain-evidence-replay.test.ts', RECORDED_REPLAY_LIMIT_MS);
}, RECORDED_REPLAY_LIMIT_MS + 40_000);
