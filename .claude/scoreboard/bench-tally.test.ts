/**
 * BENCH TALLY TESTS - proofs of the step-bench done-criteria for the tally,
 * the pin wrapper, the session cap, sequencing and the baseline record.
 *
 * All inputs are synthetic transcript JSONL fragments shaped like Claude Code
 * session files (same builders as stop-census.test.ts), written into temp
 * directories; no session ever launches here.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  buildTallyRow,
  checkCap,
  checkMarkers,
  countSessions,
  median,
  rangeOf,
  renderBaseline,
  scanTrialTranscripts,
  verifySequencing,
  type TallyRow,
  type TrialScan,
} from './bench-tally';
import { wrapperScript, MARKER_ENV } from './bench-pin';

const cleanup: string[] = [];
afterEach(() => {
  for (const dir of cleanup.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function tempDir(): string {
  const dir: string = mkdtempSync(path.join(tmpdir(), 'step-bench-test-'));
  cleanup.push(dir);
  return dir;
}

// ---------------------------------------------------------------------------
// Synthetic transcript rows
// ---------------------------------------------------------------------------

function assistantUsageRow(opts: {
  sessionId: string;
  timestamp: string;
  messageId: string;
  version: string;
  usage: { output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number };
}): string {
  return JSON.stringify({
    type: 'assistant',
    version: opts.version,
    message: { role: 'assistant', id: opts.messageId, usage: opts.usage },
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
  content: string;
}): string {
  return JSON.stringify({
    type: 'user',
    version: opts.version,
    message: {
      role: 'user',
      content: [{ type: 'tool_result', content: opts.content, is_error: true, tool_use_id: opts.toolUseId }],
    },
    timestamp: opts.timestamp,
    cwd: '/tmp/fixture-consumer',
    sessionId: opts.sessionId,
  });
}

function costStateRow(opts: { timestamp: string; totalCostUSD: number }): string {
  return JSON.stringify({ type: 'cost-state', timestamp: opts.timestamp, totalCostUSD: opts.totalCostUSD });
}

function writeTranscript(dir: string, rel: string, lines: string[]): string {
  const file: string = path.join(dir, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, lines.join('\n') + '\n');
  return file;
}

const PINNED = '2.1.334';
const HOOK_ERR = 'PreToolUse:Write hook error: [bun]: [tamdoma][BLOCK][fork-scratch] Cannot write';

function buildFixtureTallyRow(scan: TrialScan, meta: Parameters<typeof buildTallyRow>[1]): TallyRow {
  const home: string = tempDir();
  const binary: string = path.join(home, '.cache', 'tamdoma', 'step-bench', 'bin', 'claude-bin');
  mkdirSync(path.dirname(binary), { recursive: true });
  writeFileSync(binary, "#!/bin/sh\nprintf '%s\\n' '" + PINNED + " (Claude Code)'\n");
  chmodSync(binary, 0o755);
  const script: string =
    'import { buildTallyRow } from ' + JSON.stringify(path.resolve(import.meta.dir, 'bench-tally.ts')) + ';' +
    'const [scan, meta] = JSON.parse(process.argv[1]);' +
    'process.stdout.write(JSON.stringify(buildTallyRow(scan, meta)));';
  const output: string = execFileSync(process.execPath, ['-e', script, JSON.stringify([scan, meta])], {
    encoding: 'utf8',
    env: { ...process.env, HOME: home },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return JSON.parse(output) as TallyRow;
}

// One small but complete synthetic trial: a main file with two assistant
// usage snapshots and a cost-state row, one stop, and a subagent file with
// its own usage, so minutes must span both files and cost must come from the
// main file only.
function syntheticTrial(dir: string): { main: string; sub: string } {
  const session = 'sess-1';
  const main: string = writeTranscript(dir, session + '.jsonl', [
    assistantUsageRow({ sessionId: session, timestamp: '2026-12-04T10:00:00.000Z', messageId: 'm1', version: PINNED, usage: { output_tokens: 100, cache_read_input_tokens: 1000, cache_creation_input_tokens: 200 } }),
    userHookErrorRow({ sessionId: session, timestamp: '2026-12-04T10:01:00.000Z', version: PINNED, toolUseId: 'tu-1', content: HOOK_ERR }),
    assistantUsageRow({ sessionId: session, timestamp: '2026-12-04T10:02:00.000Z', messageId: 'm2', version: PINNED, usage: { output_tokens: 50, cache_read_input_tokens: 500, cache_creation_input_tokens: 100 } }),
    costStateRow({ timestamp: '2026-12-04T10:03:00.000Z', totalCostUSD: 1.5 }),
  ]);
  const sub: string = writeTranscript(dir, path.join(session, 'subagents', 'agent-aaa.jsonl'), [
    assistantUsageRow({ sessionId: session, timestamp: '2026-12-04T10:00:30.000Z', messageId: 's1', version: PINNED, usage: { output_tokens: 300, cache_read_input_tokens: 3000, cache_creation_input_tokens: 600 } }),
    assistantUsageRow({ sessionId: session, timestamp: '2026-12-04T10:04:00.000Z', messageId: 's2', version: PINNED, usage: { output_tokens: 30, cache_read_input_tokens: 300, cache_creation_input_tokens: 60 } }),
  ]);
  return { main, sub };
}

// ---------------------------------------------------------------------------
// T1/T2 — tally: minutes, tokens, cost and stops by class from transcripts (criteria 1, 2)
// ---------------------------------------------------------------------------

describe('scanTrialTranscripts', () => {
  test('T1: minutes span main and subagent files, tokens sum, cost reads top-level files only', () => {
    const dir: string = tempDir();
    const { main, sub } = syntheticTrial(dir);
    const scan = scanTrialTranscripts([
      { path: main, role: 'main' },
      { path: sub, role: 'subagent' },
    ]);
    // first 10:00:00 (main) to last 10:04:00 (subagent) = 4 minutes
    expect(scan.minutes).toBeCloseTo(4, 5);
    expect(scan.tokens.output).toBe(480);
    expect(scan.tokens.cacheRead).toBe(4800);
    expect(scan.tokens.cacheCreation).toBe(960);
    expect(scan.costUsd).toBeCloseTo(1.5, 6);
    expect(scan.versions).toEqual([PINNED]);
    expect(scan.stops.byCode['fork-scratch']).toBe(1);
    expect(scan.stops.byClass.mixed).toBe(1);
    expect(scan.sessions).toBe(1);
  });

  test('T2: buildTallyRow carries every tally field criterion 2 names', () => {
    const dir: string = tempDir();
    const { main, sub } = syntheticTrial(dir);
    const scan = scanTrialTranscripts([
      { path: main, role: 'main' },
      { path: sub, role: 'subagent' },
    ]);
    const row: TallyRow = buildFixtureTallyRow(scan, {
      runId: 'run-1',
      trialIndex: 1,
      kind: 'baseline',
      job: 'page-brief',
      model: 'claude-sonnet-5-5',
      effort: 'high',
      commit: 'deadbeef',
      sessionTotalAfter: 3,
      transcriptsDir: dir,
    });
    for (const key of ['job', 'model', 'effort', 'claude_version', 'commit', 'minutes', 'tokens', 'cost_usd', 'stops', 'session_total_after', 'first_ts', 'last_ts'] as const) {
      expect(row[key], 'missing tally field ' + key).not.toBeUndefined();
    }
    expect(row.claude_version).toBe(PINNED);
    expect(row.stops.byClass.mixed).toBe(1);
  });

  test('T5: a transcript version other than the pinned one fails the tally loudly', () => {
    const dir: string = tempDir();
    const file: string = writeTranscript(dir, 's.jsonl', [
      assistantUsageRow({ sessionId: 's', timestamp: '2026-12-04T10:00:00.000Z', messageId: 'm1', version: '2.1.331', usage: {} }),
      costStateRow({ timestamp: '2026-12-04T10:01:00.000Z', totalCostUSD: 1 }),
    ]);
    const scan = scanTrialTranscripts([{ path: file, role: 'main' }]);
    expect(() =>
      buildFixtureTallyRow(scan, {
        runId: 'run-1', trialIndex: 1, kind: 'baseline', job: 'page-brief',
        model: 'claude-sonnet-5-5', effort: 'high', commit: 'deadbeef', sessionTotalAfter: 1, transcriptsDir: dir,
      }),
    ).toThrow(/version/i);
  });

  test('T5b: more than one distinct version across a trial fails the tally loudly', () => {
    const dir: string = tempDir();
    const mainFile: string = writeTranscript(dir, 's.jsonl', [
      assistantUsageRow({ sessionId: 's', timestamp: '2026-12-04T10:00:00.000Z', messageId: 'm1', version: PINNED, usage: {} }),
      costStateRow({ timestamp: '2026-12-04T10:01:00.000Z', totalCostUSD: 1 }),
    ]);
    const subFile: string = writeTranscript(dir, path.join('s', 'subagents', 'agent-a.jsonl'), [
      assistantUsageRow({ sessionId: 's', timestamp: '2026-12-04T10:00:30.000Z', messageId: 'x', version: '2.1.335', usage: {} }),
    ]);
    const scan = scanTrialTranscripts([
      { path: mainFile, role: 'main' },
      { path: subFile, role: 'subagent' },
    ]);
    expect(() =>
      buildFixtureTallyRow(scan, {
        runId: 'run-1', trialIndex: 1, kind: 'baseline', job: 'page-brief',
        model: 'claude-sonnet-5-5', effort: 'high', commit: 'deadbeef', sessionTotalAfter: 1, transcriptsDir: dir,
      }),
    ).toThrow(/version/i);
  });

  test('T5c: a session count mismatch against the marker file fails the trial loudly', () => {
    expect(() => checkMarkers(0, 1)).toThrow(/marker/i);
    expect(() => checkMarkers(2, 1)).toThrow(/marker/i);
    expect(() => checkMarkers(1, 1)).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// T4 — session cap: refused before launch (criterion 3)
// ---------------------------------------------------------------------------

describe('checkCap', () => {
  test('T4: trials fitting under 100 are allowed, one past 100 is refused naming the count', () => {
    expect(checkCap(99, 1).allowed).toBe(true);
    const refused = checkCap(99, 2);
    expect(refused.allowed).toBe(false);
    expect(refused.refusal ?? '').toMatch(/100/);
    expect(refused.refusal ?? '').toMatch(/99/);
  });

  test('T4b: the CLI refuses before writing anything or resolving the job', () => {
    const dir: string = tempDir();
    const results: string = path.join(dir, 'results.jsonl');
    const rows: string[] = [];
    for (let i = 0; i < 99; i += 1) rows.push(JSON.stringify({ run_id: 'r', trial_index: i, job: 'page-brief' }));
    writeFileSync(results, rows.join('\n') + '\n');
    const buffer: string = path.join(dir, 'buffer.jsonl');
    const bench: string = path.resolve(import.meta.dir, 'bench.ts');
    const started: number = Date.now();
    const run = execFileSyncSafe(['bun', bench, 'run', '--job', 'bogus-job', '--trials', '2', '--results', results, '--buffer', buffer]);
    expect(run.status).not.toBe(0);
    expect(run.stderr + run.stdout).toMatch(/100/);
    expect(Date.now() - started).toBeLessThan(20000);
    expect(existsSync(buffer)).toBe(false);
  });
});

function execFileSyncSafe(argv: string[]): { status: number; stdout: string; stderr: string } {
  try {
    const stdout: string = execFileSync(argv[0], argv.slice(1), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { status: 0, stdout, stderr: '' };
  } catch (error) {
    const err = error as { status?: number; stdout?: string | Buffer; stderr?: string | Buffer };
    return {
      status: err.status ?? 1,
      stdout: String(err.stdout ?? ''),
      stderr: String(err.stderr ?? ''),
    };
  }
}

// ---------------------------------------------------------------------------
// T6 — sequencing: trials run one after another (criterion 2)
// ---------------------------------------------------------------------------

function seqRow(runId: string, trialIndex: number, firstTs: string, lastTs: string): TallyRow {
  return {
    schema: 'step-bench-tally/v1',
    run_id: runId,
    trial_index: trialIndex,
    kind: 'baseline',
    job: 'page-brief',
    model: 'claude-sonnet-5-5',
    effort: 'high',
    claude_version: PINNED,
    commit: 'deadbeef',
    first_ts: firstTs,
    last_ts: lastTs,
    minutes: 1,
    tokens: { output: 1, cacheRead: 1, cacheCreation: 1 },
    cost_usd: 1,
    stops: { byClass: {}, byCode: {} },
    session_total_after: trialIndex,
    transcripts_dir: '/tmp/x',
  };
}

describe('verifySequencing', () => {
  test('T6: sequential trial windows pass, overlapping windows are named as violations', () => {
    const sequential: TallyRow[] = [
      seqRow('run-1', 1, '2026-12-04T10:00:00Z', '2026-12-04T10:05:00Z'),
      seqRow('run-1', 2, '2026-12-04T10:06:00Z', '2026-12-04T10:11:00Z'),
    ];
    expect(verifySequencing(sequential).ok).toBe(true);
    const overlapping: TallyRow[] = [
      seqRow('run-1', 1, '2026-12-04T10:00:00Z', '2026-12-04T10:05:00Z'),
      seqRow('run-1', 2, '2026-12-04T10:04:00Z', '2026-12-04T10:11:00Z'),
    ];
    const result = verifySequencing(overlapping);
    expect(result.ok).toBe(false);
    expect(result.violations.length).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// T7 — baseline record: median, full range, stated limits (criterion 6)
// ---------------------------------------------------------------------------

describe('baseline record', () => {
  test('T7: median and range are exact, the stated limits render verbatim', () => {
    expect(median([1, 2, 3, 4, 5])).toBe(3);
    expect(median([5, 1, 3, 2, 4])).toBe(3);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(rangeOf([5, 1, 3, 2, 4])).toEqual({ min: 1, max: 5 });
    const rows: TallyRow[] = [1, 2, 3, 4, 5].map((n) => ({
      ...seqRow('run-1', n, '2026-12-04T10:0' + String(n) + ':00Z', '2026-12-04T10:0' + String(n) + ':30Z'),
      minutes: n,
    }));
    const text: string = renderBaseline(rows, { pinnedVersion: PINNED, commit: 'deadbeef' });
    expect(text).toContain('(c) measures dispatch, context load and side-by-side time, not prep-side splitting or context growth inside one agent');
    expect(text).toContain('this machine only');
    expect(text).toContain('median');
  });
});

// ---------------------------------------------------------------------------
// T11 — the pin wrapper marks only session-shaped invocations (criterion 1)
// ---------------------------------------------------------------------------

describe('wrapperScript', () => {
  test('T11: a -p invocation appends one marker line; --version appends none; the copy execs', () => {
    const dir: string = tempDir();
    const bin: string = path.join(dir, 'bin');
    mkdirSync(bin, { recursive: true });
    const marker: string = path.join(dir, 'markers.log');
    // A stub binary that records its argv, standing in for claude-bin.
    const stub: string = path.join(bin, 'claude-bin');
    writeFileSync(stub, '#!/bin/sh\necho stub-ran "$@"\n');
    chmodSync(stub, 0o755);
    const wrapper: string = path.join(bin, 'claude');
    writeFileSync(wrapper, wrapperScript(bin));
    chmodSync(wrapper, 0o755);

    const env = { ...process.env, [MARKER_ENV]: marker };
    const session = execFileSyncSafe2(wrapper, ['-p', '--output-format', 'json', 'do things'], env);
    expect(session.status).toBe(0);
    expect(session.stdout).toContain('stub-ran');
    expect(readFileSync(marker, 'utf8').trim().split('\n').length).toBe(1);

    rmSync(marker);
    const version = execFileSyncSafe2(wrapper, ['--version'], env);
    expect(version.status).toBe(0);
    expect(existsSync(marker)).toBe(false);
  });
});

function execFileSyncSafe2(file: string, args: string[], env: NodeJS.ProcessEnv): { status: number; stdout: string; stderr: string } {
  try {
    const stdout: string = execFileSync(file, args, { encoding: 'utf8', env });
    return { status: 0, stdout, stderr: '' };
  } catch (error) {
    const err = error as { status?: number; stdout?: string | Buffer; stderr?: string | Buffer };
    return { status: err.status ?? 1, stdout: String(err.stdout ?? ''), stderr: String(err.stderr ?? '') };
  }
}

// ---------------------------------------------------------------------------
// T17 — reproduction of review B-F1: failed trial rows count toward the cap
// and stay out of the baseline medians (criteria 2 and 3)
// ---------------------------------------------------------------------------

describe('failed trial accounting', () => {
  test('T17: a failed-outcome row counts for the session cap but never enters baseline medians', () => {
    const okRow: TallyRow = { ...seqRow('run-1', 1, '2026-12-04T10:01:00Z', '2026-12-04T10:02:00Z'), outcome: 'ok', minutes: 5 };
    const failedRow: TallyRow = { ...seqRow('run-failed', 1, '2026-12-04T10:03:00Z', '2026-12-04T10:03:30Z'), outcome: 'failed', minutes: 0.5 };
    // counting covers every launched trial, failed or not
    expect(countSessions([okRow, failedRow])).toBe(2);
    // the baseline renderer never lets the failed row drag the median down
    const rows: TallyRow[] = [
      { ...seqRow('run-1', 1, '2026-12-04T10:01:00Z', '2026-12-04T10:06:00Z'), outcome: 'ok', minutes: 5 },
      { ...seqRow('run-1', 2, '2026-12-04T10:07:00Z', '2026-12-04T10:12:00Z'), outcome: 'ok', minutes: 5 },
      { ...seqRow('run-1', 3, '2026-12-04T10:13:00Z', '2026-12-04T10:18:00Z'), outcome: 'ok', minutes: 5 },
      { ...seqRow('run-1', 4, '2026-12-04T10:19:00Z', '2026-12-04T10:24:00Z'), outcome: 'ok', minutes: 5 },
      { ...seqRow('run-1', 5, '2026-12-04T10:25:00Z', '2026-12-04T10:30:00Z'), outcome: 'ok', minutes: 5 },
      { ...seqRow('run-f', 1, '2026-12-04T09:00:00Z', '2026-12-04T09:00:30Z'), outcome: 'failed', minutes: 0.5 },
    ];
    const text: string = renderBaseline(rows, { pinnedVersion: PINNED, commit: 'deadbeef' });
    expect(text).toContain('| minutes | 5 | 5 .. 5 |');
  });
});

// ---------------------------------------------------------------------------
// T18 — reproduction of review B-F3: minutes span every timestamped row, not
// only the stop/token row types (criterion 2's minutes definition)
// ---------------------------------------------------------------------------

describe('queue-operation timestamps', () => {
  test('T18: a queue-operation row earlier than the first assistant row starts the measured window', () => {
    const dir: string = tempDir();
    const queueRow: string = JSON.stringify({
      type: 'queue-operation',
      operation: 'enqueue',
      timestamp: '2026-12-04T09:59:00.000Z',
      sessionId: 'sess-1',
      content: 'prompt',
    });
    const file: string = writeTranscript(dir, 'sess-1.jsonl', [
      queueRow,
      assistantUsageRow({ sessionId: 'sess-1', timestamp: '2026-12-04T10:00:00.000Z', messageId: 'm1', version: PINNED, usage: { output_tokens: 100 } }),
      assistantUsageRow({ sessionId: 'sess-1', timestamp: '2026-12-04T10:02:00.000Z', messageId: 'm2', version: PINNED, usage: {} }),
    ]);
    const scan = scanTrialTranscripts([{ path: file, role: 'main' }]);
    expect(scan.firstTs).toBe('2026-12-04T09:59:00.000Z');
    expect(scan.minutes).toBeCloseTo(3, 5);
  });
});

// ---------------------------------------------------------------------------
// T19 — reproduction of review B-F4: the fan-out measure renders in the
// baseline with median and full range (criterion 6's per-measure reading)
// ---------------------------------------------------------------------------

describe('baseline fanout measure', () => {
  test('T19: parallel-pages rows render fanout median and range', () => {
    const rows: TallyRow[] = [2.5, 2.6, 2.7, 2.8, 2.9].map((fanout, index) => ({
      ...seqRow('run-1', index + 1, '2026-12-04T10:0' + String(index + 1) + ':00Z', '2026-12-04T10:0' + String(index + 1) + ':30Z'),
      job: 'parallel-pages',
      overlap: 'pass',
      fanout,
    }));
    const text: string = renderBaseline(rows, { pinnedVersion: PINNED, commit: 'deadbeef' });
    expect(text).toMatch(/\| fanout \| 2\.7 \| 2\.5 \.\. 2\.9 \|/);
  });
});


// ---------------------------------------------------------------------------
// T20 — reproduction of review B-F1 round 2: a launched trial whose measurement
// is rejected by pin validation still consumes its cap slot (criteria 2/3).
// Real bench CLI boundary: fixture HOME holds a pin reporting 2.1.335 while the
// replayed transcripts carry 2.1.334; fixture akrogon/bun executables stand in
// for the ledger and the capture lane. No session ever launches.
// ---------------------------------------------------------------------------

function writeExecutable(file: string, lines: string[]): void {
  writeFileSync(file, lines.join('\n') + '\n');
  chmodSync(file, 0o755);
}

describe('failed trial cap accounting at the CLI', () => {
  test('T20: the pin-rejected trial writes a failed row and the next invocation is refused at 100', () => {
    const home: string = tempDir();
    // fixture pin: the "re-pinned" binary reports a newer version
    const pinBin: string = path.join(home, '.cache', 'tamdoma', 'step-bench', 'bin');
    mkdirSync(pinBin, { recursive: true });
    writeExecutable(path.join(pinBin, 'claude-bin'), ['#!/bin/sh', 'echo "2.1.335 (Claude Code)"']);
    writeExecutable(path.join(pinBin, 'claude'), ['#!/bin/sh', 'exec "' + path.join(pinBin, 'claude-bin') + '" "$@"']);

    // fixture akrogon: skip past `run-check --name x --` and exec the rest
    const fixtureBin: string = path.join(home, 'fixture-bin');
    mkdirSync(fixtureBin, { recursive: true });
    writeExecutable(path.join(fixtureBin, 'akrogon'), ['#!/bin/sh', 'while [ "$1" != "--" ]; do shift; done', 'shift', 'exec "$@"']);

    // fixture bun: replay transcripts (version 2.1.334, the old pin) into the
    // consumer project dir, then exit 1 like a failed capture.
    const rowA: string = '{"type":"assistant","version":"2.1.334","message":{"role":"assistant","id":"m1","usage":{"output_tokens":10}},"timestamp":"2026-12-04T10:00:00.000Z","sessionId":"sess-fixture"}';
    const rowB: string = '{"type":"cost-state","timestamp":"2026-12-04T10:01:00.000Z","totalCostUSD":0.5}';
    writeExecutable(path.join(fixtureBin, 'bun'), [
      '#!/bin/sh',
      'evidence=""',
      'prev=""',
      'for a in "$@"; do',
      '  if [ "$prev" = "--evidence-root" ]; then evidence="$a"; fi',
      '  prev="$a"',
      'done',
      'consumer="$evidence/unique-pages-sonnet-5-5-high/consumer"',
      'encoded=$(echo "$consumer" | sed "s#[/.]#-#g")',
      'proj="$HOME/.claude/projects/$encoded"',
      'mkdir -p "$proj"',
      'printf "%s\n" ' + JSON.stringify(rowA) + ' > "$proj/sess-fixture.jsonl"',
      'printf "%s\n" ' + JSON.stringify(rowB) + ' >> "$proj/sess-fixture.jsonl"',
      'exit 1',
    ]);

    const results: string = path.join(home, 'results.jsonl');
    const preRows: string[] = [];
    for (let i: number = 0; i < 99; i += 1) preRows.push(JSON.stringify({ run_id: 'r', trial_index: i, job: 'page-brief' }));
    writeFileSync(results, preRows.join('\n') + '\n');
    const buffer: string = path.join(home, 'buffer.jsonl');
    const bench: string = path.resolve(import.meta.dir, 'bench.ts');
    const env = { ...process.env, HOME: home, PATH: fixtureBin + ':' + (process.env.PATH ?? '') };

    const first = execFileSyncSafe2(process.execPath, [bench, 'run', '--job', 'page-brief', '--trials', '1', '--results', results, '--buffer', buffer], env);
    expect(first.status).not.toBe(0);
    const after: TallyRow[] = readFileSync(results, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as TallyRow);
    expect(after.length).toBe(100);
    const written: TallyRow = after[after.length - 1];
    expect(written.outcome).toBe('failed');
    expect(written.claude_version).toBe('2.1.334');

    const second = execFileSyncSafe2(process.execPath, [bench, 'run', '--job', 'page-brief', '--trials', '1', '--results', results, '--buffer', buffer], env);
    expect(second.status).not.toBe(0);
    expect(second.stderr + second.stdout).toMatch(/100/);
    expect(readFileSync(results, 'utf8').trim().split('\n').length).toBe(100);
  });
});
