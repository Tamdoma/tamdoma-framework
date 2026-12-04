/**
 * BENCH TALLY - the step-bench measurement core: transcript scanning of one
 * trial's session files, the tally row shape committed to results.jsonl, the
 * session cap, the marker cross-check, trial sequencing verification and the
 * baseline record render. Transcripts are read with the stop-census scan.ts
 * reader; stops are classed with the frozen class table. Cost is summed over
 * top-level (main) session files only: child spend rolls into the parent's
 * cost-state rows.
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import path from 'node:path';

import { scanSessionFile, type SessionScan } from './scan';
import { classify } from './class-table';
import { PIN_DIR } from './bench-pin';

export interface TrialFile {
  path: string;
  role: 'main' | 'subagent';
}

export interface TrialScan {
  firstTs: string | null;
  lastTs: string | null;
  minutes: number;
  tokens: { output: number; cacheRead: number; cacheCreation: number };
  costUsd: number;
  versions: string[];
  stops: { byClass: Record<string, number>; byCode: Record<string, number> };
  sessions: number;
}

export interface TallyRow {
  schema: 'step-bench-tally/v1';
  run_id: string;
  trial_index: number;
  kind: 'baseline' | 'proof' | 'chart';
  job: string;
  model: string;
  effort: string;
  claude_version: string;
  commit: string;
  first_ts: string;
  last_ts: string;
  minutes: number;
  tokens: { output: number; cacheRead: number; cacheCreation: number };
  cost_usd: number;
  stops: { byClass: Record<string, number>; byCode: Record<string, number> };
  session_total_after: number;
  transcripts_dir: string;
  outcome?: 'ok' | 'failed';
  overlap?: string;
  fanout?: number;
}

export function scanTrialTranscripts(files: TrialFile[]): TrialScan {
  const scans: { scan: SessionScan; role: TrialFile['role'] }[] = files.map((file) => ({
    scan: scanSessionFile(file.path),
    role: file.role,
  }));
  const tokens = { output: 0, cacheRead: 0, cacheCreation: 0 };
  const versions: string[] = [];
  const byCode: Record<string, number> = {};
  const byClass: Record<string, number> = {};
  let costUsd: number = 0;
  let sessions: number = 0;
  let firstMs: number | null = null;
  let lastMs: number | null = null;
  let firstTs: string | null = null;
  let lastTs: string | null = null;
  for (const { scan, role } of scans) {
    tokens.output += scan.tokens.output;
    tokens.cacheRead += scan.tokens.cacheRead;
    tokens.cacheCreation += scan.tokens.cacheCreation;
    if (role === 'main') {
      costUsd += scan.costUSD;
      sessions += 1;
    }
    for (const version of scan.versions) {
      if (!versions.includes(version)) versions.push(version);
    }
    // each file counts independently: the same refusal appearing in both the
    // parent's and the child's transcript is two observed stops.
    for (const stop of scan.stops) {
      byCode[stop.code] = (byCode[stop.code] ?? 0) + 1;
      const stopClass: string = classify(stop.code) ?? 'unlabelled';
      byClass[stopClass] = (byClass[stopClass] ?? 0) + 1;
    }
    if (scan.firstTs !== null) {
      const ms: number = Date.parse(scan.firstTs);
      if (!Number.isNaN(ms) && (firstMs === null || ms < firstMs)) {
        firstMs = ms;
        firstTs = scan.firstTs;
      }
    }
    if (scan.lastTs !== null) {
      const ms: number = Date.parse(scan.lastTs);
      if (!Number.isNaN(ms) && (lastMs === null || ms > lastMs)) {
        lastMs = ms;
        lastTs = scan.lastTs;
      }
    }
  }
  const minutes: number = firstMs !== null && lastMs !== null ? (lastMs - firstMs) / 60000 : 0;
  return { firstTs, lastTs, minutes, tokens, costUsd, versions, stops: { byClass, byCode }, sessions };
}

// The pinned binary's own version is the only version a trial may carry:
// anything else means a session ran outside the pin (C1). claude --version
// prints "<semver> (Claude Code)".
export function pinnedVersion(): string {
  const binary: string = path.join(PIN_DIR, 'claude-bin');
  if (!fs.existsSync(binary)) {
    throw new Error('bench tally: no pinned claude binary at ' + binary + '; run bench.ts pin first');
  }
  const out: string = execFileSync(binary, ['--version'], { encoding: 'utf8' }).trim();
  const match: RegExpMatchArray | null = out.match(/\d+\.\d+\.\d+/);
  return match === null ? out : match[0];
}

interface RowMeta {
  runId: string;
  trialIndex: number;
  kind: 'baseline' | 'proof' | 'chart';
  job: string;
  model: string;
  effort: string;
  commit: string;
  sessionTotalAfter: number;
  transcriptsDir: string;
  outcome?: 'ok' | 'failed';
}

// The row builder both paths share. buildTallyRow validates the measurement
// (exactly one version matching the pin) before constructing; failedTallyRow
// skips the version validation only: a launched trial consumes its cap slot
// even when its measurement is rejected, while the outcome: failed row is
// excluded from every baseline median, so the rejected measurement never
// enters a comparison. Everything else — timestamps present, the scan's own
// numbers — is identical.
function constructTallyRow(scan: TrialScan, meta: RowMeta): TallyRow {
  if (scan.firstTs === null || scan.lastTs === null) {
    throw new Error('buildTallyRow: trial transcripts carry no timestamps');
  }
  return {
    schema: 'step-bench-tally/v1',
    run_id: meta.runId,
    trial_index: meta.trialIndex,
    kind: meta.kind,
    job: meta.job,
    model: meta.model,
    effort: meta.effort,
    claude_version: scan.versions[0] ?? 'unrecorded',
    commit: meta.commit,
    first_ts: scan.firstTs,
    last_ts: scan.lastTs,
    minutes: scan.minutes,
    tokens: scan.tokens,
    cost_usd: scan.costUsd,
    stops: scan.stops,
    session_total_after: meta.sessionTotalAfter,
    transcripts_dir: meta.transcriptsDir,
    outcome: meta.outcome ?? 'ok',
  };
}

// The successful-measurement row: pin validation first, then construction.
export function buildTallyRow(scan: TrialScan, meta: RowMeta): TallyRow {
  if (scan.versions.length !== 1) {
    throw new Error(
      'buildTallyRow: trial transcripts must carry exactly one distinct claude version, found ' +
        String(scan.versions.length) +
        (scan.versions.length > 0 ? ' (' + scan.versions.join(', ') + ')' : '') +
        ': the pinned binary did not run this trial',
    );
  }
  const pinned: string = pinnedVersion();
  if (scan.versions[0] !== pinned) {
    throw new Error(
      'buildTallyRow: trial transcript version ' +
        scan.versions[0] +
        ' is not the pinned claude version ' +
        pinned +
        ': a session ran outside the pinned binary',
    );
  }
  return constructTallyRow(scan, meta);
}

// The failed-trial accounting row: no pin validation — the measurement stays
// rejected (the row never enters a baseline median because its outcome is
// failed) but the launched trial must still consume its cap slot. Recording
// the observed version is honest: the row names exactly what ran.
export function failedTallyRow(scan: TrialScan, meta: RowMeta): TallyRow {
  return constructTallyRow(scan, meta);
}

// every row is one launched trial: rows.length is the cap/report count and
// failed rows count toward it.
export function countSessions(rows: TallyRow[]): number {
  return rows.length;
}

export const SESSION_CAP: number = 100;

export function checkCap(existing: number, requested: number): { allowed: boolean; refusal?: string } {
  if (existing + requested <= SESSION_CAP) return { allowed: true };
  return {
    allowed: false,
    refusal:
      'bench session cap: ' +
      String(existing) +
      ' recorded sessions plus ' +
      String(requested) +
      ' requested trials exceeds ' +
      String(SESSION_CAP) +
      ', the operator limit; refusing before launching anything',
  };
}

export function checkMarkers(markerLines: number, sessions: number): void {
  if (markerLines !== sessions) {
    throw new Error(
      'bench marker mismatch: the marker file gained ' +
        String(markerLines) +
        ' line(s) but the trial ran ' +
        String(sessions) +
        ' session(s): a session ran outside the pinned wrapper, or a non-session invocation marked',
    );
  }
}

export function verifySequencing(rows: TallyRow[]): { ok: boolean; violations: string[] } {
  const violations: string[] = [];
  const byRun: Map<string, TallyRow[]> = new Map();
  for (const row of rows) {
    const group: TallyRow[] = byRun.get(row.run_id) ?? [];
    group.push(row);
    byRun.set(row.run_id, group);
  }
  for (const [runId, group] of byRun) {
    const sorted: TallyRow[] = [...group].sort((a, b) => a.trial_index - b.trial_index);
    for (let i: number = 1; i < sorted.length; i += 1) {
      const first: number = Date.parse(sorted[i].first_ts);
      const previousLast: number = Date.parse(sorted[i - 1].last_ts);
      if (!Number.isNaN(first) && !Number.isNaN(previousLast) && first < previousLast) {
        violations.push(
          runId +
            ' trial ' +
            String(sorted[i].trial_index) +
            ' started ' +
            sorted[i].first_ts +
            ' before trial ' +
            String(sorted[i - 1].trial_index) +
            ' ended ' +
            sorted[i - 1].last_ts +
            ': trials must run one after another',
        );
      }
    }
  }
  return { ok: violations.length === 0, violations };
}

export function median(values: number[]): number {
  const sorted: number[] = [...values].sort((a, b) => a - b);
  const mid: number = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function rangeOf(values: number[]): { min: number; max: number } {
  return { min: Math.min(...values), max: Math.max(...values) };
}

function measureLine(label: string, values: number[]): string {
  const range: { min: number; max: number } = rangeOf(values);
  return '| ' + label + ' | ' + String(Math.round(median(values) * 1000) / 1000) + ' | ' + String(range.min) + ' .. ' + String(range.max) + ' |';
}

export function renderBaseline(rows: TallyRow[], meta: { pinnedVersion: string; commit: string }): string {
  // failed trials count toward the cap but never toward any measure.
  const baseline: TallyRow[] = rows.filter((row) => row.kind === 'baseline' && row.outcome !== 'failed');
  const lines: string[] = [
    '# step-bench baseline',
    '',
    'pinned claude version: ' + meta.pinnedVersion,
    'commit: ' + meta.commit,
    '',
    'median and full range over ' + String(baseline.length) + ' baseline trials (proof and chart rows excluded).',
    '',
  ];
  const jobs: string[] = [];
  for (const row of baseline) if (!jobs.includes(row.job)) jobs.push(row.job);
  for (const job of jobs) {
    const group: TallyRow[] = baseline.filter((row) => row.job === job);
    const stops: number[] = group.map((row) => Object.values(row.stops.byCode).reduce((sum, n) => sum + n, 0));
    lines.push('## ' + job + ' (' + String(group.length) + ' trials, model ' + group[0].model + ' / effort ' + group[0].effort + ')');
    lines.push('');
    lines.push('| measure | median | range |');
    lines.push('| --- | --- | --- |');
    lines.push(measureLine('minutes', group.map((row) => row.minutes)));
    lines.push(measureLine('cost_usd', group.map((row) => row.cost_usd)));
    lines.push(measureLine('tokens.output', group.map((row) => row.tokens.output)));
    lines.push(measureLine('tokens.cacheRead', group.map((row) => row.tokens.cacheRead)));
    lines.push(measureLine('tokens.cacheCreation', group.map((row) => row.tokens.cacheCreation)));
    lines.push(measureLine('stops', stops));
    const fanout: number[] = group.filter((row) => typeof row.fanout === 'number').map((row) => row.fanout as number);
    if (fanout.length > 0) lines.push(measureLine('fanout', fanout));
    lines.push('');
  }
  if (baseline.length === 0) lines.push('no baseline rows recorded yet.', '');
  lines.push('## stated limits');
  lines.push('');
  lines.push('(c) measures dispatch, context load and side-by-side time, not prep-side splitting or context growth inside one agent');
  lines.push('');
  lines.push('this machine only: the numbers bind this machine and account, never another host.');
  lines.push('');
  return lines.join('\n');
}
