/**
 * transcript-host Test
 *
 * Fixture JSONL coverage for the running-version lookup:
 * - version of the assistant entry holding this call's tool_use_id
 * - filtered by session_id
 * - trailing versionless metadata ignored
 * - resumed-session older entries never substitute
 * - missing entry or missing file returns unknown
 * - short poll picks up a late-arriving entry
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawn } from 'child_process';
import { afterAll, expect, test } from 'bun:test';
import { findRunningVersion } from '../infrastructure/transcript-host';

const SESSION = 'sess-current';
const TOOL_USE = 'toolu_current';

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

function assistantEntry(sessionId: string, toolUseId: string, version: string): Record<string, unknown> {
  return {
    type: 'assistant',
    sessionId,
    version,
    message: {
      role: 'assistant',
      model: 'claude-opus-5-5',
      content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }],
    },
  };
}

function writeTranscript(entries: Record<string, unknown>[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'transcript-host-'));
  cleanupPaths.push(dir);
  const filePath = path.join(dir, 'transcript.jsonl');
  fs.writeFileSync(filePath, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
  return filePath;
}

test('returns the version of the assistant entry holding the tool_use_id', () => {
  const filePath = writeTranscript([
    { type: 'user', sessionId: SESSION, message: { role: 'user', content: 'go' } },
    assistantEntry(SESSION, TOOL_USE, '2.1.280'),
  ]);
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('2.1.280');
});

test('tool_use block is found anywhere in message content', () => {
  const entry = assistantEntry(SESSION, TOOL_USE, '2.1.281');
  (entry.message as { content: unknown[] }).content.unshift({ type: 'text', text: 'thinking' });
  const filePath = writeTranscript([entry]);
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('2.1.281');
});

test('trailing versionless metadata entries are ignored', () => {
  const filePath = writeTranscript([
    assistantEntry(SESSION, TOOL_USE, '2.1.280'),
    { type: 'queue-operation', sessionId: SESSION },
    { type: 'file-history-delta' },
    { type: 'last-prompt', sessionId: SESSION },
  ]);
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('2.1.280');
});

test('resumed-session older entries never substitute for the current call', () => {
  const filePath = writeTranscript([
    assistantEntry(SESSION, 'toolu_old_call', '2.0.50'),
    assistantEntry(SESSION, TOOL_USE, '2.1.280'),
  ]);
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('2.1.280');
});

test('resumed session restarted on a newer host reports the new version', () => {
  const filePath = writeTranscript([
    assistantEntry(SESSION, 'toolu_old_call', '2.0.50'),
    assistantEntry(SESSION, TOOL_USE, '2.1.300'),
  ]);
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('2.1.300');
});

test('entries from another session are ignored', () => {
  const filePath = writeTranscript([
    assistantEntry('sess-other', TOOL_USE, '2.1.280'),
  ]);
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('unknown');
});

test('a user tool_result carrying the tool_use_id does not count', () => {
  const filePath = writeTranscript([
    {
      type: 'user',
      sessionId: SESSION,
      version: '2.1.280',
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: TOOL_USE, content: 'ok' }] },
    },
  ]);
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('unknown');
});

test('missing entry returns unknown', () => {
  const filePath = writeTranscript([
    { type: 'user', sessionId: SESSION, message: { role: 'user', content: 'go' } },
  ]);
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('unknown');
});

test('missing file returns unknown', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'transcript-host-'));
  cleanupPaths.push(dir);
  expect(findRunningVersion(path.join(dir, 'absent.jsonl'), SESSION, TOOL_USE, { waitMs: 0 })).toBe('unknown');
});

test('malformed lines are skipped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'transcript-host-'));
  cleanupPaths.push(dir);
  const filePath = path.join(dir, 'transcript.jsonl');
  fs.writeFileSync(filePath, '{partial\n' + JSON.stringify(assistantEntry(SESSION, TOOL_USE, '2.1.280')) + '\n');
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 0 })).toBe('2.1.280');
});

test('poll picks up an entry appended after the first read', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'transcript-host-'));
  cleanupPaths.push(dir);
  const filePath = path.join(dir, 'transcript.jsonl');
  fs.writeFileSync(filePath, '');
  const writer = spawn('bun', ['-e',
    `setTimeout(() => require('fs').appendFileSync(${JSON.stringify(filePath)}, ${JSON.stringify(JSON.stringify(assistantEntry(SESSION, TOOL_USE, '2.1.280')) + '\n')}), 300);`,
  ], { detached: true, stdio: 'ignore' });
  writer.unref();
  const started = Date.now();
  expect(findRunningVersion(filePath, SESSION, TOOL_USE, { waitMs: 3000 })).toBe('2.1.280');
  expect(Date.now() - started).toBeGreaterThanOrEqual(250);
});
