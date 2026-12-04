/**
 * BENCH SCAN VERSION TEST - proof that the stop-census transcript reader
 * carries the transcript version rows the bench tally needs (criterion 1).
 * scan.ts exists; this fails on the missing field, not a missing module.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { scanSessionFile } from './scan';

const cleanup: string[] = [];
afterEach(() => {
  for (const dir of cleanup.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function tempDir(): string {
  const dir: string = mkdtempSync(path.join(tmpdir(), 'step-bench-scan-'));
  cleanup.push(dir);
  return dir;
}

function writeTranscript(dir: string, rel: string, lines: string[]): string {
  const file: string = path.join(dir, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, lines.join('\n') + '\n');
  return file;
}

const PINNED = '2.1.334';
const HOOK_ERR = 'PreToolUse:Write hook error: [bun]: [tamdoma][BLOCK][fork-scratch] Cannot write';

function assistantUsageRow(opts: {
  sessionId: string;
  timestamp: string;
  messageId: string;
  version: string;
}): string {
  return JSON.stringify({
    type: 'assistant',
    version: opts.version,
    message: { role: 'assistant', id: opts.messageId, usage: { output_tokens: 1 } },
    timestamp: opts.timestamp,
    cwd: '/tmp/fixture-consumer',
    sessionId: opts.sessionId,
  });
}

function userHookErrorRow(opts: {
  sessionId: string;
  timestamp: string;
  version: string;
  toolUseId: string;
}): string {
  return JSON.stringify({
    type: 'user',
    version: opts.version,
    message: {
      role: 'user',
      content: [{ type: 'tool_result', content: HOOK_ERR, is_error: true, tool_use_id: opts.toolUseId }],
    },
    timestamp: opts.timestamp,
    cwd: '/tmp/fixture-consumer',
    sessionId: opts.sessionId,
  });
}

// ---------------------------------------------------------------------------
// T13 — scan.ts reads transcript versions (the reader extension the bench consumes)
// ---------------------------------------------------------------------------

describe('scanSessionFile versions', () => {
  test('T13: collects distinct top-level version values in first-seen order', () => {
    const dir: string = tempDir();
    const file: string = writeTranscript(dir, 's.jsonl', [
      assistantUsageRow({ sessionId: 's', timestamp: '2026-12-04T10:00:00.000Z', messageId: 'm1', version: PINNED }),
      userHookErrorRow({ sessionId: 's', timestamp: '2026-12-04T10:01:00.000Z', version: PINNED, toolUseId: 'tu-1' }),
    ]);
    const scan = scanSessionFile(file);
    expect(scan.versions).toEqual([PINNED]);
  });
});
