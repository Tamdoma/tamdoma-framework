/**
 * check-slot-scratch-run Test
 *
 * Fixture coverage for the slot scratch run checker CLI:
 * - unrelated child transcript (agentId mismatch) exits non-zero
 * - child with zero assistant entries exits non-zero
 * - assistant entry without effort exits non-zero
 * - receipt argv without contrasting --model/--effort exits non-zero
 * - a passing fixture exits 0 and writes the artifact
 * - --artifact names the holder; without it nothing lands in <cwd>/.temp
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const checker = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'check-slot-scratch-run.ts');
const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

interface Fixture {
  dir: string;
  receiptPath: string;
  childPath: string;
  artifactPath: string;
}

const BASE_ARGV = [
  'claude', '-p', '--output-format', 'json',
  '--model', 'sonnet', '--effort', 'high',
  'invoke meta-batch-slot-1', '--dangerously-skip-permissions',
];

function userEntry(agentId: string, sessionId: string): Record<string, unknown> {
  return { type: 'user', agentId, sessionId, version: '2.1.280', message: { role: 'user', content: 'x' } };
}

function assistantEntry(agentId: string, sessionId: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    type: 'assistant',
    agentId,
    sessionId,
    version: '2.1.280',
    effort: 'medium',
    message: { role: 'assistant', model: 'claude-opus-5-5', content: [] },
    ...extra,
  };
}

function writeFixture(overrides: {
  argv?: string[];
  agentId?: string;
  sessionId?: string;
  childEntries?: Record<string, unknown>[];
  childPathMismatch?: boolean;
} = {}): Fixture {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slot-scratch-check-'));
  cleanupPaths.push(dir);
  const childPath = path.join(dir, 'child.jsonl');
  const receiptPath = path.join(dir, 'receipt.json');
  const agentId = overrides.agentId ?? 'agent-1';
  const sessionId = overrides.sessionId ?? 'sess-1';
  const entries = overrides.childEntries ?? [userEntry(agentId, sessionId), assistantEntry(agentId, sessionId)];
  fs.writeFileSync(childPath, entries.map((e) => JSON.stringify(e)).join('\n') + '\n');
  const receipt = {
    argv: overrides.argv ?? BASE_ARGV,
    cwd: dir,
    session_id: sessionId,
    slot: 'meta-batch-slot-1',
    worker: 'test-live-batch',
    handoff_path: '/.spec/orchestrator/handoffs/live-effort-001.json',
    tool_use_id: 'toolu_1',
    agent_id: 'agent-1',
    child_transcript_path: overrides.childPathMismatch ? path.join(dir, 'other.jsonl') : childPath,
  };
  fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 2));
  return { dir, receiptPath, childPath, artifactPath: path.join(dir, 'holder', 'slot-scratch-run.json') };
}

function runChecker(fixture: Fixture, artifactPath?: string): { code: number; stdout: string; stderr: string } {
  const args = ['bun', checker, '--receipt', fixture.receiptPath, '--child', fixture.childPath];
  if (artifactPath !== undefined) {
    args.push('--artifact', artifactPath);
  }
  const proc = Bun.spawnSync(args, {
    cwd: fixture.dir,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env },
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function readArtifact(fixture: Fixture): { pass: boolean; failure: string | null; assistant_entries: unknown[] } {
  return JSON.parse(fs.readFileSync(fixture.artifactPath, 'utf8'));
}

test('unrelated child transcript exits non-zero', () => {
  const fixture = writeFixture({ childEntries: [userEntry('other-agent', 'sess-1'), assistantEntry('other-agent', 'sess-1')] });
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).not.toBe(0);
  expect(readArtifact(fixture).failure).toBe('unrelated-child');
});

test('child path differing from receipt exits non-zero', () => {
  const fixture = writeFixture({ childPathMismatch: true });
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).not.toBe(0);
  expect(readArtifact(fixture).failure).toBe('unrelated-child');
});

test('zero assistant entries exits non-zero', () => {
  const fixture = writeFixture({ childEntries: [userEntry('agent-1', 'sess-1')] });
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).not.toBe(0);
  expect(readArtifact(fixture).failure).toBe('no-assistant-requests');
});

test('assistant entry without effort exits non-zero', () => {
  const entry = assistantEntry('agent-1', 'sess-1');
  delete entry.effort;
  const fixture = writeFixture({ childEntries: [userEntry('agent-1', 'sess-1'), entry] });
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).not.toBe(0);
  expect(readArtifact(fixture).failure).toBe('effort-missing');
});

test('receipt argv without contrasting model and effort exits non-zero', () => {
  const fixture = writeFixture({ argv: ['claude', '-p', 'invoke meta-batch-slot-1'] });
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).not.toBe(0);
  expect(readArtifact(fixture).failure).toBe('no-contrasting-session');
});

test('receipt argv matching the pinned tier exits non-zero', () => {
  const fixture = writeFixture({
    argv: ['claude', '-p', '--model', 'claude-opus-5-5', '--effort', 'medium', 'invoke meta-batch-slot-1'],
  });
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).not.toBe(0);
  expect(readArtifact(fixture).failure).toBe('no-contrasting-session');
});

test('assistant entry at wrong model exits non-zero', () => {
  const fixture = writeFixture({
    childEntries: [userEntry('agent-1', 'sess-1'), assistantEntry('agent-1', 'sess-1', { message: { role: 'assistant', model: 'sonnet' } })],
  });
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).not.toBe(0);
  expect(readArtifact(fixture).failure).toBe('model-mismatch');
});

test('assistant entry at wrong effort exits non-zero', () => {
  const fixture = writeFixture({
    childEntries: [userEntry('agent-1', 'sess-1'), assistantEntry('agent-1', 'sess-1', { effort: 'high' })],
  });
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).not.toBe(0);
  expect(readArtifact(fixture).failure).toBe('effort-mismatch');
});

test('passing fixture exits 0 and writes artifact', () => {
  const fixture = writeFixture();
  const result = runChecker(fixture, fixture.artifactPath);
  expect(result.code).toBe(0);
  const artifact = readArtifact(fixture);
  expect(artifact.pass).toBe(true);
  expect(artifact.failure).toBeNull();
  expect(artifact.assistant_entries).toEqual([{ model: 'claude-opus-5-5', effort: 'medium', version: '2.1.280' }]);
});

test('--artifact names the holder and the file lands there', () => {
  const fixture = writeFixture();
  const holder = path.join(fixture.dir, 'named-holder', 'custom-artifact.json');
  const result = runChecker(fixture, holder);
  expect(result.code).toBe(0);
  const artifact = JSON.parse(fs.readFileSync(holder, 'utf8')) as { pass: boolean };
  expect(artifact.pass).toBe(true);
  expect(fs.existsSync(path.join(fixture.dir, '.temp'))).toBe(false);
});

test('without --artifact no .temp appears under the fixture cwd', () => {
  const fixture = writeFixture();
  const result = runChecker(fixture);
  expect(result.code).toBe(0);
  expect(fs.existsSync(path.join(fixture.dir, '.temp'))).toBe(false);
});
