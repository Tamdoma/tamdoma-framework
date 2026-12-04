/**
 * STOP CENSUS TESTS - proofs of the stop-census done-criteria.
 *
 * All inputs are synthetic fixtures in temp directories: transcript JSONL
 * fragments shaped like Claude Code session files, ledger JSONL fragments
 * shaped like tamdoma-blocks.jsonl, and git repos built with `git init`
 * carrying dated "framework: update to release <sha>" marker commits.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { z } from 'zod';

import { scanSessionFile, scanLedgerFile, type ScanStop, type ScanRow } from './scan';
import { collectCensus, renderCensus } from './census';
import { selectMixedStops } from './sample-mixed';
import { classTableMixedCodes } from './class-table';

const cleanup: string[] = [];
afterEach(() => {
  for (const dir of cleanup.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function tempDir(): string {
  const dir: string = mkdtempSync(path.join(tmpdir(), 'stop-census-test-'));
  cleanup.push(dir);
  return dir;
}

function userToolResultRow(opts: {
  sessionId: string;
  timestamp: string;
  cwd: string;
  toolUseId: string;
  content: string;
  isError: boolean;
}): string {
  return JSON.stringify({
    type: 'user',
    message: {
      role: 'user',
      content: [
        { type: 'tool_result', content: opts.content, is_error: opts.isError, tool_use_id: opts.toolUseId },
      ],
    },
    timestamp: opts.timestamp,
    cwd: opts.cwd,
    sessionId: opts.sessionId,
  });
}

function assistantSkillRow(opts: {
  sessionId: string;
  timestamp: string;
  cwd: string;
  toolUseId: string;
  skill: string;
  args: string;
}): string {
  return JSON.stringify({
    type: 'assistant',
    message: {
      role: 'assistant',
      content: [
        { type: 'tool_use', id: opts.toolUseId, name: 'Skill', input: { skill: opts.skill, args: opts.args } },
      ],
    },
    timestamp: opts.timestamp,
    cwd: opts.cwd,
    sessionId: opts.sessionId,
  });
}

function assistantUsageRow(opts: {
  sessionId: string;
  timestamp: string;
  messageId: string;
  usage: Record<string, number>;
}): string {
  return JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', id: opts.messageId, usage: opts.usage },
    timestamp: opts.timestamp,
    sessionId: opts.sessionId,
  });
}

const CWD: string = '/tmp/fixture-consumer';
const HOOK_ERR: string = 'PreToolUse:Write hook error: [bun]: [tamdoma][BLOCK][fork-scratch] Cannot write';

function writeSession(dir: string, sessionId: string, lines: string[]): string {
  const file: string = path.join(dir, sessionId + '.jsonl');
  writeFileSync(file, lines.join('\n') + '\n');
  return file;
}

// ---------------------------------------------------------------------------
// Transcript scanning (criterion 2 transcript rules, criterion 1 dedupe input)
// ---------------------------------------------------------------------------

describe('scanSessionFile', () => {
  test('counts a hook-error tool_result as a stop with its bracket code', () => {
    const dir: string = tempDir();
    const file: string = writeSession(dir, 's1', [
      userToolResultRow({
        sessionId: 's1', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
        toolUseId: 'toolu_aaa', content: HOOK_ERR, isError: true,
      }),
    ]);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.stops.length).toBe(1);
    expect(scan.stops[0].code).toBe('fork-scratch');
    expect(scan.stops[0].toolUseId).toBe('toolu_aaa');
    expect(scan.stops[0].sessionId).toBe('s1');
  });

  test('never counts Bash output or Read output carrying the block text', () => {
    const dir: string = tempDir();
    const bashOutput: string = '$ bun run hooks:selftest\nhooks:selftest | [tamdoma][BLOCK][fork-scratch] echoed in test output';
    const fileRead: string = '1\t#!/usr/bin/env bun\n2\t// [tamdoma][BLOCK][fork-scratch] inside a read file';
    const file: string = writeSession(dir, 's2', [
      userToolResultRow({
        sessionId: 's2', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
        toolUseId: 'toolu_b1', content: bashOutput, isError: false,
      }),
      userToolResultRow({
        sessionId: 's2', timestamp: '2026-11-20T10:01:00.000Z', cwd: CWD,
        toolUseId: 'toolu_b2', content: fileRead, isError: false,
      }),
      // Even an error Bash result that is plain command output is no hook refusal.
      userToolResultRow({
        sessionId: 's2', timestamp: '2026-11-20T10:02:00.000Z', cwd: CWD,
        toolUseId: 'toolu_b3', content: 'Command failed: grep: no match [tamdoma][BLOCK][fork-scratch]', isError: true,
      }),
    ]);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.stops.length).toBe(0);
  });

  test('counts a log-route stop by its sub-code, not the bare route code', () => {
    const dir: string = tempDir();
    const file: string = writeSession(dir, 's3', [
      userToolResultRow({
        sessionId: 's3', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
        toolUseId: 'toolu_c1',
        content: 'PreToolUse:Write hook error: [tamdoma][BLOCK][log-route][log-facts-context-missing] log missing context',
        isError: true,
      }),
    ]);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.stops.length).toBe(1);
    expect(scan.stops[0].code).toBe('log-facts-context-missing');
  });

  test('counts a UserPromptExpansion informational block as a non-tool hook stop', () => {
    const dir: string = tempDir();
    const row: string = JSON.stringify({
      type: 'system',
      subtype: 'informational',
      content: 'UserPromptExpansion operation blocked by hook:\nTyped /admin-x resolves to skill admin-x.\n\nOriginal prompt: /admin-x',
      timestamp: '2026-11-10T09:44:40.274Z',
      cwd: CWD,
      sessionId: 's4',
    });
    const file: string = writeSession(dir, 's4', [row]);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.stops.length).toBe(1);
    expect(scan.stops[0].sessionId).toBe('s4');
  });

  test('never counts block text inside api-request-blob, queue-operation, attachment or assistant rows', () => {
    const dir: string = tempDir();
    const rows: string[] = [
      JSON.stringify({ type: 'api-request-blob', sessionId: 's5', message: 'echo [tamdoma][BLOCK][fork-scratch]', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD }),
      JSON.stringify({ type: 'queue-operation', operation: 'enqueue', sessionId: 's5', content: '<agent-message>[tamdoma][BLOCK][fork-scratch]</agent-message>', timestamp: '2026-11-20T10:01:00.000Z', cwd: CWD }),
      JSON.stringify({ type: 'attachment', sessionId: 's5', attachment: { type: 'queued_command', prompt: '[tamdoma][BLOCK][fork-scratch]' }, timestamp: '2026-11-20T10:02:00.000Z', cwd: CWD }),
      JSON.stringify({
        type: 'assistant', sessionId: 's5', timestamp: '2026-11-20T10:03:00.000Z', cwd: CWD,
        message: { role: 'assistant', content: [{ type: 'text', text: 'I hit [tamdoma][BLOCK][fork-scratch] earlier' }] },
      }),
    ];
    const file: string = writeSession(dir, 's5', rows);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.stops.length).toBe(0);
  });

  test('never counts a refusal twice when two rows replay the same tool_use_id', () => {
    const dir: string = tempDir();
    const row: string = userToolResultRow({
      sessionId: 's6', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
      toolUseId: 'toolu_dup', content: HOOK_ERR, isError: true,
    });
    const file: string = writeSession(dir, 's6', [row, row]);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.stops.length).toBe(1);
  });

  test('reads Skill dispatches with skill and handoff args', () => {
    const dir: string = tempDir();
    const file: string = writeSession(dir, 's7', [
      assistantSkillRow({
        sessionId: 's7', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
        toolUseId: 'toolu_d1', skill: 'write-content', args: '/.spec/workspaces/website/orchestrator/handoffs/2026-10-04-content-writing-r2-b1.json',
      }),
    ]);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.dispatches.length).toBe(1);
    expect(scan.dispatches[0].skill).toBe('write-content');
    expect(scan.dispatches[0].args).toContain('-r2-b1.json');
  });

  test('reads the session cwd, message usage deduped by message id, and the final cost state', () => {
    const dir: string = tempDir();
    const usage: Record<string, number> = { input_tokens: 5, cache_creation_input_tokens: 100, cache_read_input_tokens: 200, output_tokens: 7 };
    const file: string = writeSession(dir, 's8', [
      assistantUsageRow({ sessionId: 's8', timestamp: '2026-11-20T10:00:00.000Z', messageId: 'msg_one', usage }),
      // same message id replayed (compact/blob replay): counted once
      assistantUsageRow({ sessionId: 's8', timestamp: '2026-11-20T10:00:05.000Z', messageId: 'msg_one', usage }),
      assistantUsageRow({ sessionId: 's8', timestamp: '2026-11-20T10:01:00.000Z', messageId: 'msg_two', usage }),
      userToolResultRow({
        sessionId: 's8', timestamp: '2026-11-20T10:02:00.000Z', cwd: CWD,
        toolUseId: 'toolu_none', content: 'plain result', isError: false,
      }),
      JSON.stringify({ type: 'cost-state', sessionId: 's8', totalCostUSD: 1.5, timestamp: '2026-11-20T10:03:00.000Z' }),
      JSON.stringify({ type: 'cost-state', sessionId: 's8', totalCostUSD: 2.5, timestamp: '2026-11-20T10:04:00.000Z' }),
    ]);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.cwd).toBe(CWD);
    expect(scan.tokens.cacheCreation).toBe(200);
    expect(scan.tokens.cacheRead).toBe(400);
    expect(scan.tokens.output).toBe(14);
    expect(scan.costUSD).toBe(2.5);
    expect(scan.firstTs).toBe('2026-11-20T10:00:00.000Z');
    expect(scan.lastTs).toBe('2026-11-20T10:04:00.000Z');
  });

  test('counts the final usage snapshot once per message when snapshots grow inside one message id', () => {
    const dir: string = tempDir();
    const file: string = writeSession(dir, 'sg', [
      assistantUsageRow({ sessionId: 'sg', timestamp: '2026-11-20T10:00:00.000Z', messageId: 'msg_g', usage: { output_tokens: 10, cache_creation_input_tokens: 100, cache_read_input_tokens: 50 } }),
      // the same message id streamed further: usage is cumulative inside one message
      assistantUsageRow({ sessionId: 'sg', timestamp: '2026-11-20T10:00:01.000Z', messageId: 'msg_g', usage: { output_tokens: 10, cache_creation_input_tokens: 100, cache_read_input_tokens: 50 } }),
      assistantUsageRow({ sessionId: 'sg', timestamp: '2026-11-20T10:00:02.000Z', messageId: 'msg_g', usage: { output_tokens: 299, cache_creation_input_tokens: 160, cache_read_input_tokens: 80 } }),
    ]);
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    // real Claude rows carry growing cumulative snapshots per message id:
    // the reader counts the message once, at its final snapshot
    expect(scan.tokens.output).toBe(299);
    expect(scan.tokens.cacheCreation).toBe(160);
    expect(scan.tokens.cacheRead).toBe(80);
  });

  test('reads subagent transcript files the same as session files', () => {
    const dir: string = tempDir();
    const sub: string = path.join(dir, 's9', 'subagents');
    mkdirSync(sub, { recursive: true });
    writeSession(sub, 'agent-abc', [
      userToolResultRow({
        sessionId: 's9', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
        toolUseId: 'toolu_sub', content: HOOK_ERR, isError: true,
      }),
    ]);
    const file: string = path.join(sub, 'agent-abc.jsonl');
    const scan: ReturnType<typeof scanSessionFile> = scanSessionFile(file);
    expect(scan.stops.length).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// Ledger scanning and code resolution (criterion 2 ledger rules)
// ---------------------------------------------------------------------------

function ledgerRow(row: Record<string, unknown>): string {
  return JSON.stringify({ test_run: null, ...row });
}

function writeLedger(dir: string, lines: string[]): string {
  const file: string = path.join(dir, 'tamdoma-blocks.jsonl');
  writeFileSync(file, lines.join('\n') + '\n');
  return file;
}

describe('scanLedgerFile', () => {
  test('skips test_run rows and keeps real rows', () => {
    const dir: string = tempDir();
    const file: string = writeLedger(dir, [
      ledgerRow({ ts: '2026-11-20T10:00:00.000Z', source: 'hook', rule: 'write-validation', code: 'fork-scratch', session: 's1', attempt: 'toolu_a1', file: 'x', diagnostic: '[tamdoma][BLOCK][fork-scratch] x', test_run: 'fixture' }),
      ledgerRow({ ts: '2026-11-20T10:01:00.000Z', source: 'hook', rule: 'write-validation', code: 'fork-scratch', session: 's1', attempt: 'toolu_a2', file: 'x', diagnostic: '[tamdoma][BLOCK][fork-scratch] x' }),
    ]);
    const rows: readonly ScanRow[] = scanLedgerFile(file);
    expect(rows.length).toBe(1);
    expect(rows[0].attempt).toBe('toolu_a2');
  });

  test('counts non-hook rows on their own line, never as hook stops, including a null-code row', () => {
    const dir: string = tempDir();
    const file: string = writeLedger(dir, [
      ledgerRow({ ts: '2026-11-10T10:00:00.000Z', source: 'contracts-verify', kind: null, file: null, sha: 'abc', rule: null, code: null, diagnostic: null }),
      ledgerRow({ ts: '2026-11-10T10:01:00.000Z', source: 'contracts-verify', kind: 'skill-frontmatter', file: null, sha: 'abc', rule: null, code: null, diagnostic: null }),
    ]);
    const rows: readonly ScanRow[] = scanLedgerFile(file);
    expect(rows.length).toBe(2);
    expect(rows.every((row) => row.kind === 'non-hook')).toBe(true);
  });

  test('classes old spec-path rows by the message family', () => {
    const dir: string = tempDir();
    const cases: Array<[string, string]> = [
      ['BLOCKED: Path traversal segment ".." is not allowed in .spec/ paths: x', 'spec-path-traversal'],
      ['BLOCKED: Cross-workspace write targets "b" while "a" is active', 'spec-path-cross-workspace'],
      ['BLOCKED: Workspace runtime path targets "b" while no workspace is active', 'spec-path-no-active-workspace'],
      ['BLOCKED: Malformed framework-owned orchestrator path: x', 'spec-path-framework-owned'],
      ['BLOCKED: Malformed structured context path: x', 'spec-path-malformed'],
      ['BLOCKED: Malformed workspace runtime namespace path: x', 'spec-path-malformed'],
      ['BLOCKED: Known structured-path typo: x', 'spec-path-malformed'],
      ['BLOCKED: Category-first workspace runtime layout: x', 'spec-path-malformed'],
      ['BLOCKED: Unregistered category "admin" in log path: x', 'spec-path-unregistered-category'],
    ];
    const lines: string[] = cases.map(([diagnostic], index) => ledgerRow({
      ts: '2026-11-20T10:0' + index + ':00.000Z', source: 'hook', rule: 'write-validation', code: 'spec-path',
      session: 's1', attempt: 'toolu_sp' + index, file: 'x', diagnostic,
    }));
    const file: string = writeLedger(dir, lines);
    const rows: readonly ScanRow[] = scanLedgerFile(file);
    expect(rows.length).toBe(cases.length);
    rows.forEach((row, index) => {
      expect(row.kind === 'stop' ? row.code : 'not-a-stop').toBe(cases[index][1]);
    });
  });

  test('classes orchestrator-work rows by the bracket code in diagnostic', () => {
    const dir: string = tempDir();
    const file: string = writeLedger(dir, [
      ledgerRow({ ts: '2026-11-20T10:00:00.000Z', source: 'hook', rule: 'write-validation', code: 'orchestrator-work', session: 's1', attempt: 'toolu_o1', file: 'x', diagnostic: '[tamdoma][BLOCK][user-phase-write] Cannot write business record' }),
      ledgerRow({ ts: '2026-11-20T10:01:00.000Z', source: 'hook', rule: 'write-validation', code: 'orchestrator-work', session: 's1', attempt: 'toolu_o2', file: 'x', diagnostic: '[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path' }),
    ]);
    const rows: readonly ScanRow[] = scanLedgerFile(file);
    expect(rows.map((row) => (row.kind === 'stop' ? row.code : ''))).toEqual(['user-phase-write', 'orchestrator-write']);
  });

  test('classes log-route rows by the sub-code in diagnostic', () => {
    const dir: string = tempDir();
    const file: string = writeLedger(dir, [
      ledgerRow({ ts: '2026-11-20T10:00:00.000Z', source: 'hook', rule: 'write-validation', code: 'log-route', session: 's1', attempt: 'toolu_l1', file: 'x', diagnostic: '[tamdoma][BLOCK][log-route][log-facts-unresolved] log-facts-unresolved: x' }),
      ledgerRow({ ts: '2026-11-20T10:01:00.000Z', source: 'hook', rule: 'write-validation', code: 'log-route', session: 's1', attempt: 'toolu_l2', file: 'x', diagnostic: '[tamdoma][BLOCK][log-route][log-route-skill-unknown] Cannot x' }),
    ]);
    const rows: readonly ScanRow[] = scanLedgerFile(file);
    expect(rows.map((row) => (row.kind === 'stop' ? row.code : ''))).toEqual(['log-facts-unresolved', 'log-route-skill-unknown']);
  });

  test('a hook row missing its timestamp fails loudly naming the file', () => {
    const dir: string = tempDir();
    const file: string = writeLedger(dir, [
      ledgerRow({ source: 'hook', rule: 'write-validation', code: 'fork-scratch', session: 's1', attempt: 'toolu_x1', file: 'x', diagnostic: 'x' }),
    ]);
    expect(() => scanLedgerFile(file)).toThrow(/tamdoma-blocks\.jsonl/);
  });

  test('a row carrying its own post-block-ledger-codes code is counted by that code', () => {
    const dir: string = tempDir();
    const file: string = writeLedger(dir, [
      ledgerRow({ ts: '2026-11-20T10:00:00.000Z', source: 'hook', rule: 'write-validation', code: 'spec-path-malformed', session: 's1', attempt: 'toolu_n1', file: 'x', diagnostic: 'BLOCKED: Malformed structured context path: x' }),
    ]);
    const rows: readonly ScanRow[] = scanLedgerFile(file);
    expect(rows[0].kind === 'stop' ? rows[0].code : '').toBe('spec-path-malformed');
  });
});

// ---------------------------------------------------------------------------
// Dedupe across transcript and ledger (criterion 2)
// ---------------------------------------------------------------------------

// Builds one consumer: a projects root holding one session file and, unless
// deadCwd, a real git repo whose ledger is written into .git. Transcript
// lines carry the placeholder cwd CWD, replaced here with the repo path, so
// every test resolves the consumer git root exactly as the live scan does.
function censusFixture(opts: {
  transcriptLines: string[];
  ledgerLines: string[];
  markerCommits?: Array<{ date: string; sha: string }>;
  deadCwd?: boolean;
}): { projectsRoot: string; ledgerRoots: string[] } {
  const root: string = tempDir();
  const projectsRoot: string = path.join(root, 'projects');
  const consumerFolder: string = path.join(projectsRoot, '-tmp-fixture-consumer');
  mkdirSync(consumerFolder, { recursive: true });
  const ledgerRoots: string[] = [];
  let cwd: string = CWD;
  const repo: string = path.join(root, 'consumer');
  mkdirSync(repo, { recursive: true });
  execFileSync('git', ['init', '-q', repo]);
  execFileSync('git', ['-C', repo, 'config', 'user.email', 'fixture@example.com']);
  execFileSync('git', ['-C', repo, 'config', 'user.name', 'fixture']);
  for (const marker of opts.markerCommits ?? []) {
    writeFileSync(path.join(repo, 'marker.txt'), marker.sha);
    execFileSync('git', ['-C', repo, 'add', 'marker.txt']);
    execFileSync('git', ['-C', repo, 'commit', '-q', '--no-verify', '-m', 'framework: update to release ' + marker.sha], {
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: marker.date,
        GIT_COMMITTER_DATE: marker.date,
      },
    });
  }
  writeFileSync(path.join(repo, '.git', 'tamdoma-blocks.jsonl'), opts.ledgerLines.join('\n') + '\n');
  ledgerRoots.push(repo);
  if (!opts.deadCwd) cwd = repo;
  const lines: string[] = opts.transcriptLines.map((line) => line.replaceAll(CWD, cwd));
  writeFileSync(path.join(consumerFolder, 's1.jsonl'), lines.join('\n') + '\n');
  return { projectsRoot, ledgerRoots };
}

describe('collectCensus dedupe and grouping', () => {
  test('a stop seen in both transcript and ledger counts once, deduped by tool-use id', () => {
    const fixture: { projectsRoot: string; ledgerRoots: string[] } = censusFixture({
      transcriptLines: [
        userToolResultRow({
          sessionId: 's1', timestamp: '2026-11-20T10:00:00.148Z', cwd: CWD,
          toolUseId: 'toolu_same', content: HOOK_ERR, isError: true,
        }),
      ],
      ledgerLines: [
        ledgerRow({ ts: '2026-11-20T10:00:00.148Z', source: 'hook', rule: 'write-validation', code: 'fork-scratch', session: 's1', attempt: 'toolu_same', file: 'x', diagnostic: '[tamdoma][BLOCK][fork-scratch] x' }),
      ],
    });
    const result: ReturnType<typeof collectCensus> = collectCensus({ projectsRoot: fixture.projectsRoot, ledgerRoots: fixture.ledgerRoots });
    expect(result.totals.stops).toBe(1);
  });

  test('a transcript stop and an attempt-null ledger row dedupe by session, code and a two-second window', () => {
    const fixture: { projectsRoot: string; ledgerRoots: string[] } = censusFixture({
      transcriptLines: [
        userToolResultRow({
          sessionId: 's1', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
          toolUseId: 'toolu_agent', content: 'PreToolUse:Agent hook error: [tamdoma][BLOCK][undeclared-agent] x', isError: true,
        }),
      ],
      ledgerLines: [
        ledgerRow({ ts: '2026-11-20T10:00:01.000Z', source: 'hook', rule: 'agent-launch', code: 'undeclared-agent', session: 's1', attempt: null, file: null, diagnostic: '[tamdoma][BLOCK][undeclared-agent] x' }),
      ],
    });
    const result: ReturnType<typeof collectCensus> = collectCensus({ projectsRoot: fixture.projectsRoot, ledgerRoots: fixture.ledgerRoots });
    expect(result.totals.stops).toBe(1);
  });

  test('a transcript stop in a dead cwd dedupes against a resolved repo ledger row by tool-use id', () => {
    const fixture: { projectsRoot: string; ledgerRoots: string[] } = censusFixture({
      transcriptLines: [
        userToolResultRow({
          sessionId: 's1', timestamp: '2026-11-20T10:00:00.000Z', cwd: '/tmp/gone-forever-cwd',
          toolUseId: 'toolu_cross', content: HOOK_ERR, isError: true,
        }),
      ],
      ledgerLines: [
        ledgerRow({ ts: '2026-11-20T10:00:00.000Z', source: 'hook', rule: 'write-validation', code: 'fork-scratch', session: 's1', attempt: 'toolu_cross', file: 'x', diagnostic: '[tamdoma][BLOCK][fork-scratch] x' }),
      ],
      deadCwd: true,
    });
    const result: ReturnType<typeof collectCensus> = collectCensus({ projectsRoot: fixture.projectsRoot, ledgerRoots: fixture.ledgerRoots });
    // one real refusal seen in both sources counts once even when the
    // transcript's consumer no longer resolves, D4
    expect(result.stops.filter((stop) => stop.toolUseId === 'toolu_cross').length).toBe(1);
    expect(result.totals.stops).toBe(1);
  });

  test('two same-code ledger rows more than two seconds apart both count', () => {
    const fixture: { projectsRoot: string; ledgerRoots: string[] } = censusFixture({
      transcriptLines: [],
      ledgerLines: [
        ledgerRow({ ts: '2026-11-20T10:00:00.000Z', source: 'hook', rule: 'agent-launch', code: 'undeclared-agent', session: 's1', attempt: null, file: null, diagnostic: 'a' }),
        ledgerRow({ ts: '2026-11-20T10:00:05.000Z', source: 'hook', rule: 'agent-launch', code: 'undeclared-agent', session: 's1', attempt: null, file: null, diagnostic: 'b' }),
      ],
    });
    const result: ReturnType<typeof collectCensus> = collectCensus({ projectsRoot: fixture.projectsRoot, ledgerRoots: fixture.ledgerRoots });
    expect(result.totals.stops).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// Version grouping (criterion 3)
// ---------------------------------------------------------------------------

describe('release grouping', () => {
  test('stops and dispatches land in the release in force at their time', () => {
    const fixture: { projectsRoot: string; ledgerRoots: string[] } = censusFixture({
      ledgerLines: [],
      markerCommits: [
        { date: '2026-11-01T10:00:00Z', sha: 'aaaa1111bbbb2222cccc3333dddd4444eeee5555' },
        { date: '2026-11-15T10:00:00Z', sha: 'ffff6666aaaa7777bbbb8888cccc9999dddd0000' },
      ],
      transcriptLines: [
        userToolResultRow({
          sessionId: 's1', timestamp: '2026-10-20T10:00:00.000Z', cwd: CWD,
          toolUseId: 'toolu_old', content: HOOK_ERR, isError: true,
        }),
        userToolResultRow({
          sessionId: 's1', timestamp: '2026-11-05T10:00:00.000Z', cwd: CWD,
          toolUseId: 'toolu_mid', content: HOOK_ERR, isError: true,
        }),
        userToolResultRow({
          sessionId: 's1', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
          toolUseId: 'toolu_new', content: HOOK_ERR, isError: true,
        }),
      ],
    });
    const result: ReturnType<typeof collectCensus> = collectCensus({ projectsRoot: fixture.projectsRoot, ledgerRoots: fixture.ledgerRoots });
    expect(result.groups.length).toBe(3);
    expect(result.groups[0].stops).toBe(1);
    expect(result.groups[1].stops).toBe(1);
    expect(result.groups[2].stops).toBe(1);
    expect(result.groups[0].marker).toBeNull();
    expect(result.groups[1].marker).toBe('aaaa1111');
    expect(result.groups[2].marker).toBe('ffff6666');
  });

  test('a consumer with no marker falls in the oldest group', () => {
    const fixture: { projectsRoot: string; ledgerRoots: string[] } = censusFixture({
      transcriptLines: [
        userToolResultRow({
          sessionId: 's1', timestamp: '2026-11-20T10:00:00.000Z', cwd: CWD,
          toolUseId: 'toolu_nm', content: HOOK_ERR, isError: true,
        }),
      ],
      ledgerLines: [
        ledgerRow({ ts: '2026-11-20T10:00:00.000Z', source: 'hook', rule: 'write-validation', code: 'fork-scratch', session: 's1', attempt: 'toolu_nm', file: 'x', diagnostic: '[tamdoma][BLOCK][fork-scratch] x' }),
      ],
    });
    const result: ReturnType<typeof collectCensus> = collectCensus({ projectsRoot: fixture.projectsRoot, ledgerRoots: fixture.ledgerRoots });
    expect(result.groups.length).toBe(1);
    expect(result.groups[0].marker).toBeNull();
    expect(result.groups[0].stops).toBe(1);
  });

  test('a consumer whose cwd no longer exists falls in the oldest group', () => {
    const fixture: { projectsRoot: string; ledgerRoots: string[] } = censusFixture({
      transcriptLines: [
        userToolResultRow({
          sessionId: 's1', timestamp: '2026-11-20T10:00:00.000Z', cwd: '/tmp/gone-forever-cwd',
          toolUseId: 'toolu_dead', content: HOOK_ERR, isError: true,
        }),
      ],
      ledgerLines: [],
      deadCwd: true,
    });
    const result: ReturnType<typeof collectCensus> = collectCensus({ projectsRoot: fixture.projectsRoot, ledgerRoots: [] });
    expect(result.groups.length).toBe(1);
    expect(result.groups[0].marker).toBeNull();
    expect(result.groups[0].stops).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// Output shape, privacy and rates (criteria 1 and 2)
// ---------------------------------------------------------------------------

describe('renderCensus output', () => {
  test('prints per consumer and group with rates, holds no slash or consumer name', () => {
    const fixture: { projectsRoot: string; ledgerRoots: string[] } = censusFixture({
      ledgerLines: [
        ledgerRow({ ts: '2026-11-20T10:00:00.000Z', source: 'hook', rule: 'write-validation', code: 'fork-scratch', session: 's1', attempt: 'toolu_p1', file: 'x', diagnostic: '[tamdoma][BLOCK][fork-scratch] x' }),
        ledgerRow({ ts: '2026-11-20T10:00:01.000Z', source: 'hook', rule: 'write-validation', code: 'effort-failure', session: 's1', attempt: 'toolu_p2', file: 'x', diagnostic: '[tamdoma][BLOCK][effort-failure] x' }),
        ledgerRow({ ts: '2026-11-20T10:00:02.000Z', source: 'hook', rule: 'fail-closed', code: 'pretool-write-error', session: 's1', attempt: null, file: null, diagnostic: 'x' }),
        ledgerRow({ ts: '2026-11-20T10:00:03.000Z', source: 'hook', rule: 'parallel-execution', code: 'PARALLEL_EXECUTION_MANDATE_VIOLATION', session: 's1', attempt: null, file: null, diagnostic: 'x' }),
        ledgerRow({ ts: '2026-11-20T10:00:04.000Z', source: 'contracts-verify', kind: 'skill-frontmatter', file: null, sha: 'abc', rule: null, code: null, diagnostic: null }),
      ],
      transcriptLines: [
        assistantSkillRow({
          sessionId: 's1', timestamp: '2026-11-20T09:00:00.000Z', cwd: CWD,
          toolUseId: 'toolu_q1', skill: 'write-content', args: '/x/2026-10-04-content-writing-r1-b1.json',
        }),
        assistantSkillRow({
          sessionId: 's1', timestamp: '2026-11-20T09:01:00.000Z', cwd: CWD,
          toolUseId: 'toolu_q2', skill: 'write-content', args: '/x/2026-10-04-content-writing-r2-b1.json',
        }),
        assistantSkillRow({
          sessionId: 's1', timestamp: '2026-11-20T09:02:00.000Z', cwd: CWD,
          toolUseId: 'toolu_q3', skill: 'write-content', args: '/x/content-writing-finalize.json',
        }),
        assistantSkillRow({
          sessionId: 's1', timestamp: '2026-11-20T09:03:00.000Z', cwd: CWD,
          toolUseId: 'toolu_q4', skill: 'write-content', args: '/x/content-writing-finalize.json',
        }),
      ],
    });
    const result: ReturnType<typeof collectCensus> = collectCensus({ projectsRoot: fixture.projectsRoot, ledgerRoots: fixture.ledgerRoots });
    const out: string = renderCensus(result);
    // privacy: no consumer name, no file path, no slash anywhere in body lines
    expect(out).not.toContain('fixture-consumer');
    expect(out).not.toContain('content-writing');
    const bodyLines: string[] = out.split('\n').filter((line) => line.trim() !== '');
    for (const line of bodyLines) {
      expect(line.includes('/')).toBe(false);
    }
    // per consumer numbered, never named
    expect(out).toMatch(/consumer 1\b/);
    // class subtotals and the three special lines
    expect(out).toMatch(/\bmixed\b/);
    expect(out).toMatch(/retired: 1/);
    expect(out).toMatch(/crash: 1/);
    expect(out).toMatch(/unlabelled: 1/);
    // non-hook rows on their own line, never as hook stops
    expect(out).toMatch(/non-hook: 1/);
    // dispatches and rates per 100: 4 dispatches, 4 stops -> 100.0 per 100
    expect(out).toMatch(/dispatches: 4/);
    expect(out).toMatch(/100\.0/);
    // repeat dispatches: the finalize handoff twice plus the r2 batch round redispatch, D7
    expect(out).toMatch(/repeat dispatches: 2/);
    // batch rounds above 1: round 2 of the content-writing batch job
    expect(out).toMatch(/batch rounds above 1: 1/);
  });
});

// ---------------------------------------------------------------------------
// Mixed-stop sampling (criterion 5 selection)
// ---------------------------------------------------------------------------

describe('selectMixedStops', () => {
  function stop(index: number, code: string): ScanStop {
    return { code, sessionId: 's', ts: '2026-11-20T10:' + String(index).padStart(2, '0') + ':00.000Z', toolUseId: 'toolu_' + code + index, file: '/x/f.jsonl' };
  }

  test('caps at 30 evenly spaced samples for a mixed code with more than 30 rows', () => {
    const stops: ScanStop[] = Array.from({ length: 65 }, (_, index) => stop(index, 'fork-scratch'));
    const picked: readonly ScanStop[] = selectMixedStops(stops, 'fork-scratch');
    expect(picked.length).toBe(30);
    expect(picked[0].toolUseId).toBe('toolu_fork-scratch0');
    expect(picked[picked.length - 1].toolUseId).toBe('toolu_fork-scratch64');
  });

  test('reads whole every mixed code under 10 real rows', () => {
    const stops: ScanStop[] = Array.from({ length: 8 }, (_, index) => stop(index, 'owned-by-other'));
    const picked: readonly ScanStop[] = selectMixedStops(stops, 'owned-by-other');
    expect(picked.length).toBe(8);
  });

  test('the class table names the mixed codes the read must cover', () => {
    const codes: readonly string[] = classTableMixedCodes();
    for (const code of ['fork-scratch', 'handoff-schema-invalid', 'orchestrator-write', 'undeclared-agent', 'log-facts-context-missing']) {
      expect(codes).toContain(code);
    }
  });
});

// ---------------------------------------------------------------------------
// Committed artifacts (criteria 4 and 5): function checks only
// ---------------------------------------------------------------------------

describe('committed census artifacts', () => {
  const censusPath: string = path.join(import.meta.dir, 'census.md');
  const mixedReadPath: string = path.join(import.meta.dir, 'mixed-read.md');

  test('the census artifact exists with run date, class table version and retired freeze', async () => {
    const file: Bun.BunFile = Bun.file(censusPath);
    expect(await file.exists()).toBe(true);
    const text: string = await file.text();
    expect(text).toMatch(/run date: 20\d\d-\d\d-\d\d/);
    expect(text).toMatch(/class table version: [0-9a-z-]+/);
    expect(text).toContain('retired');
    expect(text).toMatch(/consumer 1\b/);
    // the committed census is counts only: no slash, no consumer path
    for (const line of text.split('\n').filter((line) => line.trim() !== '')) {
      expect(line.includes('/')).toBe(false);
    }
  });

  test('the mixed-code read labels every sampled stop right or wrong with a non-blank reason', async () => {
    const file: Bun.BunFile = Bun.file(mixedReadPath);
    expect(await file.exists()).toBe(true);
    const text: string = await file.text();
    const labels: string[] = [...text.matchAll(/^- label: (right|wrong)$/gm)].map((match) => match[1]);
    expect(labels.length).toBeGreaterThan(0);
    const reasons: string[] = [...text.matchAll(/^  reason: (.+)$/gm)].map((match) => match[1]);
    expect(reasons.length).toBe(labels.length);
    for (const reason of reasons) {
      expect(reason.trim().length).toBeGreaterThan(0);
    }
    expect(text).not.toContain('/home/');
    // every mixed code in the class table is covered by the read
    for (const code of classTableMixedCodes()) {
      expect(text).toContain('code: ' + code);
    }
  });

  test('each mixed-read label retains its source stop identity', async () => {
    const text: string = await Bun.file(mixedReadPath).text();
    const entries: string[] = text.split(/^- label: /m).slice(1);
    expect(entries.length).toBeGreaterThan(0);
    const sourceSchema: z.ZodType<{ ts: string; sessionId: string; toolUseId: string | null }> = z.strictObject({
      ts: z.iso.datetime(),
      sessionId: z.string().min(1),
      toolUseId: z.string().min(1).nullable(),
    });
    for (const entry of entries) {
      const sources: RegExpMatchArray[] = [...entry.matchAll(/^  source: (.+)$/gm)];
      expect(sources).toHaveLength(1);
      sourceSchema.parse(JSON.parse(sources[0][1]));
    }
  });
});
