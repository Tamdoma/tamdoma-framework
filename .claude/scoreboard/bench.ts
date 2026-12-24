#!/usr/bin/env bun
/**
 * BENCH CLI - the one step-bench command (D1, D4, D10, D11).
 *
 *   bench.ts pin                 install/refresh the pin wrapper and copied binary under the user cache
 *   bench.ts run --job <page-brief|seo-plan|parallel-pages> --trials <k>
 *                [--kind baseline|proof|chart] [--results <path>] [--buffer <path>]
 *   bench.ts report [--results <path>]   rows with running session totals against 70, sequencing verified
 *   bench.ts baseline [--results <path>] render bench/baseline.md from the results rows
 *   bench.ts build-prep-input [--output <dir>]   regenerate the job (c) prep input (D7)
 *
 * Every trial is one akrogon run-check of the job command with the pin folder
 * and the omarchy account dispatchers on PATH and the marker-file env set,
 * spawned shell-free and awaited before the next trial starts: trials share
 * this machine and account, so they run strictly one after another. Tally
 * rows buffer outside the repo at tally-buffer.jsonl and flush into
 * results.jsonl at run start (stale rows), after the final trial and in the
 * failure path, so the worktree stays clean at every trial launch. The run
 * refuses before resolving the job or launching anything when recorded rows
 * plus requested trials pass the operator's 100-session cap.
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import path from 'node:path';
import * as yaml from 'yaml';

import {
  buildTallyRow,
  failedTallyRow,
  checkCap,
  checkMarkers,
  countSessions,
  renderBaseline,
  scanTrialTranscripts,
  verifySequencing,
  type TallyRow,
  type TrialFile,
} from './bench-tally';
import { installPin, MARKER_ENV, PIN_DIR } from './bench-pin';
import { writeSpecRoots, writeWorkspaceState, type CaptureTarget } from '../workflow/scripts/lib/phase-capture';

const REPO_ROOT: string = path.resolve(import.meta.dir, '..', '..');
const BENCH_DIR: string = path.join(REPO_ROOT, '.claude', 'scoreboard', 'bench');
const DEFAULT_RESULTS: string = path.join(BENCH_DIR, 'results.jsonl');
const CACHE_DIR: string = path.join(os.homedir(), '.cache', 'tamdoma', 'step-bench');
const DEFAULT_BUFFER: string = path.join(CACHE_DIR, 'tally-buffer.jsonl');
const MARKER_FILE: string = path.join(CACHE_DIR, 'session-markers.log');
const DISPATCHERS: string = path.join(os.homedir(), '.local', 'state', 'omarchy', 'agent-accounts', 'bin');
const SESSION_TOTAL_MARK: number = 70;

interface JobDef {
  slug: string;
  model: string;
  effort: string;
  argv: (evidence: string) => string[];
}

const JOBS: Record<string, JobDef> = {
  'page-brief': {
    slug: 'unique-pages-sonnet-5-6-high',
    model: 'claude-sonnet-5-6',
    effort: 'high',
    argv: (evidence) => [
      'bun', '.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts',
      '--case', 'unique-pages', '--prep-only',
      '--recording-dir', path.join(evidence, 'recording'),
      '--evidence-root', evidence,
      '--max-budget-usd', '6',
    ],
  },
  'seo-plan': {
    slug: 'seo-planning-national',
    model: 'claude-opus-5-6',
    effort: 'high',
    argv: (evidence) => [
      'bun', '.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts',
      '--case', 'national',
      '--recording-dir', path.join(evidence, 'recording'),
      '--evidence-root', evidence,
      '--max-budget-usd', '6',
    ],
  },
  'parallel-pages': {
    slug: 'parallel-pages',
    model: 'claude-sonnet-5-6',
    effort: 'high',
    argv: (evidence) => [
      'bun', '.claude/scoreboard/bench-parallel.ts', 'run-trial',
      '--evidence-root', evidence,
      '--max-budget-usd', '6',
    ],
  },
};

function fail(message: string): never {
  process.stderr.write(message + '\n');
  process.exit(1);
}

function argValue(args: string[], flag: string): string | null {
  const index: number = args.indexOf(flag);
  return index >= 0 && index + 1 < args.length ? args[index + 1] : null;
}

// ---------------------------------------------------------------------------
// results/buffer io (D4)
// ---------------------------------------------------------------------------

function readRows(file: string): TallyRow[] {
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as TallyRow);
}

function rowKey(row: TallyRow): string {
  return row.run_id + ' ' + String(row.trial_index);
}

// Stale buffer rows from a crashed earlier run flush into results first,
// deduped by run_id+trial_index; a flush with nothing buffered writes nothing.
function flushBuffer(resultsPath: string, bufferPath: string): void {
  if (!fs.existsSync(bufferPath)) return;
  const buffered: TallyRow[] = readRows(bufferPath);
  if (buffered.length === 0) {
    fs.rmSync(bufferPath);
    return;
  }
  const existing: TallyRow[] = readRows(resultsPath);
  const keys: Set<string> = new Set(existing.map(rowKey));
  const fresh: TallyRow[] = buffered.filter((row) => !keys.has(rowKey(row)));
  if (fresh.length > 0) {
    fs.mkdirSync(path.dirname(resultsPath), { recursive: true });
    fs.appendFileSync(resultsPath, fresh.map((row) => JSON.stringify(row)).join('\n') + '\n');
  }
  fs.rmSync(bufferPath);
}

function appendBufferRow(bufferPath: string, row: TallyRow): void {
  fs.mkdirSync(path.dirname(bufferPath), { recursive: true });
  fs.appendFileSync(bufferPath, JSON.stringify(row) + '\n');
}

// ---------------------------------------------------------------------------
// run
// ---------------------------------------------------------------------------

// stdout/stderr go to files, not pipes: a piped reader stalls forever when
// any grandchild inherits the write end. The wait polls proc.exitCode with a
// /proc fallback because Bun's exit watcher has been observed to miss exits
// when many spawned children terminate together (same shape as session-trace).
async function spawnTrial(argv: string[], stdoutPath: string, stderrPath: string): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  const proc = Bun.spawn(argv, {
    cwd: REPO_ROOT,
    stdout: Bun.file(stdoutPath),
    stderr: Bun.file(stderrPath),
  });
  while (proc.exitCode === null) {
    let state: string | null = null;
    try {
      const stat: string = fs.readFileSync('/proc/' + proc.pid + '/stat', 'utf8');
      state = stat.slice(stat.lastIndexOf(')') + 2, stat.lastIndexOf(')') + 3);
    } catch {
      state = null; // reaped elsewhere
    }
    if (state === 'Z' || state === null || state === 'X') {
      const grace: number = Date.now() + 5000;
      while (proc.exitCode === null && Date.now() < grace) await Bun.sleep(25);
      break;
    }
    await Bun.sleep(200);
  }
  const exitCode: number = proc.exitCode ?? 1;
  return {
    exitCode,
    stdout: fs.existsSync(stdoutPath) ? fs.readFileSync(stdoutPath, 'utf8') : '',
    stderr: fs.existsSync(stderrPath) ? fs.readFileSync(stderrPath, 'utf8') : '',
  };
}

// Transcripts land in ~/.claude/projects/<encoded>/ where the encoding
// replaces every '/' and '.' of the consumer path with '-' (leading slash included).
function encodeConsumerPath(consumerPath: string): string {
  return consumerPath.replace(/[/.]/g, '-');
}

function trialFiles(evidence: string, job: JobDef): { files: TrialFile[]; transcriptsDir: string } {
  const consumer: string = path.join(evidence, job.slug, 'consumer');
  const transcriptsDir: string = path.join(os.homedir(), '.claude', 'projects', encodeConsumerPath(consumer));
  if (!fs.existsSync(transcriptsDir)) {
    throw new Error('bench: no transcript directory at ' + transcriptsDir + ': the trial session never wrote transcripts');
  }
  const mains: string[] = fs
    .readdirSync(transcriptsDir)
    .filter((name) => name.endsWith('.jsonl') && fs.statSync(path.join(transcriptsDir, name)).isFile());
  if (mains.length !== 1) {
    throw new Error('bench: expected exactly one top-level transcript in ' + transcriptsDir + ', found ' + String(mains.length));
  }
  const files: TrialFile[] = [{ path: path.join(transcriptsDir, mains[0]), role: 'main' }];
  // Subagent transcripts sit under <session-dir>/<session-id>/, nested by
  // depth in some layouts, so collect every .jsonl recursively: job (c)'s
  // slot forks are depth-2 children of the background task agents.
  const sessionDir: string = path.join(transcriptsDir, mains[0].slice(0, -'.jsonl'.length));
  const walk = (dir: string): string[] => {
    if (!fs.existsSync(dir)) return [];
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full: string = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (entry.isFile() && entry.name.endsWith('.jsonl')) out.push(full);
    }
    return out;
  };
  for (const file of walk(sessionDir).sort()) {
    files.push({ path: file, role: 'subagent' });
  }
  return { files, transcriptsDir };
}

function markerLines(): number {
  if (!fs.existsSync(MARKER_FILE)) return 0;
  return fs.readFileSync(MARKER_FILE, 'utf8').split('\n').filter((line) => line.length > 0).length;
}

function parallelStdout(stdout: string): { overlap: string; fanout: number } {
  const line: string | undefined = stdout
    .split('\n')
    .filter((entry) => entry.trimStart().startsWith('{'))
    .at(-1);
  if (line === undefined) throw new Error('bench: parallel-pages trial printed no JSON result line');
  const parsed: unknown = JSON.parse(line);
  if (typeof parsed !== 'object' || parsed === null) throw new Error('bench: parallel-pages result line is not an object');
  const result: Record<string, unknown> = parsed as Record<string, unknown>;
  if (typeof result.overlap !== 'string' || typeof result.fanout !== 'number') {
    throw new Error('bench: parallel-pages result line lacks overlap/fanout: ' + line);
  }
  return { overlap: result.overlap, fanout: result.fanout };
}

async function cmdRun(args: string[]): Promise<number> {
  const resultsPath: string = path.resolve(argValue(args, '--results') ?? DEFAULT_RESULTS);
  const bufferPath: string = path.resolve(argValue(args, '--buffer') ?? DEFAULT_BUFFER);
  // order locked by T4b: flush stale buffer rows, then the cap check, then
  // job validation; the refusal writes nothing and launches nothing.
  flushBuffer(resultsPath, bufferPath);
  const trialsArg: string | null = argValue(args, '--trials');
  const trials: number = trialsArg === null ? 0 : Number.parseInt(trialsArg, 10);
  const existing: number = countSessions(readRows(resultsPath));
  const cap = checkCap(existing, trials);
  if (!cap.allowed) {
    process.stderr.write((cap.refusal ?? 'bench session cap refused') + '\n');
    return 1;
  }
  const jobName: string | null = argValue(args, '--job');
  const job: JobDef | undefined = jobName === null ? undefined : JOBS[jobName];
  if (job === undefined || jobName === null) {
    fail('bench run: unknown job ' + String(jobName) + '; jobs: ' + Object.keys(JOBS).join(', '));
  }
  if (!Number.isInteger(trials) || trials < 1) fail('bench run: --trials must be a positive integer, got ' + String(trialsArg));
  const kindArg: string | null = argValue(args, '--kind');
  if (kindArg !== null && kindArg !== 'baseline' && kindArg !== 'proof' && kindArg !== 'chart') {
    fail('bench run: --kind must be baseline|proof|chart, got ' + kindArg);
  }
  const kind: 'baseline' | 'proof' | 'chart' = kindArg === 'proof' || kindArg === 'chart' ? kindArg : 'baseline';

  fs.mkdirSync(path.dirname(MARKER_FILE), { recursive: true });
  const runId: string = 'run-' + String(Date.now()) + '-' + jobName;
  const commit: string = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
  const trialPath: string = DISPATCHERS + ':' + PIN_DIR + ':' + (process.env.PATH ?? '');

  for (let trialIndex: number = 1; trialIndex <= trials; trialIndex += 1) {
    const evidence: string = fs.mkdtempSync(path.join(os.tmpdir(), 'step-bench-' + jobName + '-'));
    const argv: string[] = [
      'akrogon', 'run-check', '--name', 'bench-' + jobName, '--',
      'env',
      'PATH=' + trialPath,
      MARKER_ENV + '=' + MARKER_FILE,
      ...job.argv(evidence),
    ];
    const markersBefore: number = markerLines();
    const trial = await spawnTrial(argv, path.join(evidence, 'trial-stdout.log'), path.join(evidence, 'trial-stderr.log'));
    if (trial.exitCode !== 0) {
      // a launched trial that failed still consumed its session: record it
      // when transcripts exist so the cap and the report count it.
      const failed: TallyRow | null = failedRow(evidence, job, jobName, { runId, trialIndex, kind, commit, resultsPath, bufferPath });
      if (failed !== null) appendBufferRow(bufferPath, failed);
      process.stderr.write('bench: trial ' + String(trialIndex) + ' of ' + jobName + ' exited ' + String(trial.exitCode) + '; evidence kept at ' + evidence + '\n');
      flushBuffer(resultsPath, bufferPath);
      return trial.exitCode;
    }
    let after: TallyRow;
    try {
      after = scanAndRow(evidence, job, jobName, { runId, trialIndex, kind, commit, resultsPath, bufferPath, markersBefore, trialStdout: trial.stdout });
    } catch (error) {
      // the session did launch: write the failed row from whatever scan data
      // is available, then fail loudly with the tally error.
      const failed: TallyRow | null = failedRow(evidence, job, jobName, { runId, trialIndex, kind, commit, resultsPath, bufferPath });
      if (failed !== null) appendBufferRow(bufferPath, failed);
      flushBuffer(resultsPath, bufferPath);
      process.stderr.write(
        'bench: trial ' + String(trialIndex) + ' of ' + jobName + ' exited zero but its tally failed: ' +
          (error instanceof Error ? error.message : String(error)) + '\n',
      );
      return 1;
    }
    appendBufferRow(bufferPath, after);
    process.stdout.write('bench: ' + runId + ' trial ' + String(trialIndex) + '/' + String(trials) + ' tallied\n');
  }
  flushBuffer(resultsPath, bufferPath);
  return 0;
}

function scanAndRow(
  evidence: string,
  job: JobDef,
  jobName: string,
  ctx: {
    runId: string;
    trialIndex: number;
    kind: 'baseline' | 'proof' | 'chart';
    commit: string;
    resultsPath: string;
    bufferPath: string;
    markersBefore: number;
    trialStdout: string;
  },
): TallyRow {
  const { files, transcriptsDir } = trialFiles(evidence, job);
  const scan = scanTrialTranscripts(files);
  checkMarkers(markerLines() - ctx.markersBefore, scan.sessions);
  const sessionTotalAfter: number = countSessions(readRows(ctx.resultsPath)) + countSessions(readRows(ctx.bufferPath)) + 1;
  const row: TallyRow = buildTallyRow(scan, {
    runId: ctx.runId,
    trialIndex: ctx.trialIndex,
    kind: ctx.kind,
    job: jobName,
    model: job.model,
    effort: job.effort,
    commit: ctx.commit,
    sessionTotalAfter,
    transcriptsDir,
    outcome: 'ok',
  });
  if (jobName === 'parallel-pages') {
    const parallel = parallelStdout(ctx.trialStdout);
    row.overlap = parallel.overlap;
    row.fanout = parallel.fanout;
  }
  return row;
}

// The failed-trial row: transcripts and their scan only, no marker check,
// stdout parse or pin validation (a launched trial consumes its cap slot even
// when its measurement is rejected; the failed outcome keeps it out of every
// baseline median). null means no recordable scan: the session never launched
// or the transcripts carry no timestamps.
function failedRow(
  evidence: string,
  job: JobDef,
  jobName: string,
  ctx: {
    runId: string;
    trialIndex: number;
    kind: 'baseline' | 'proof' | 'chart';
    commit: string;
    resultsPath: string;
    bufferPath: string;
  },
): TallyRow | null {
  try {
    const { files, transcriptsDir } = trialFiles(evidence, job);
    const scan = scanTrialTranscripts(files);
    const sessionTotalAfter: number = countSessions(readRows(ctx.resultsPath)) + countSessions(readRows(ctx.bufferPath)) + 1;
    return failedTallyRow(scan, {
      runId: ctx.runId,
      trialIndex: ctx.trialIndex,
      kind: ctx.kind,
      job: jobName,
      model: job.model,
      effort: job.effort,
      commit: ctx.commit,
      sessionTotalAfter,
      transcriptsDir,
      outcome: 'failed',
    });
  } catch (error) {
    process.stderr.write(
      'bench: trial ' + String(ctx.trialIndex) + ' of ' + jobName + ' left no recordable transcripts; no row written: ' +
        (error instanceof Error ? error.message : String(error)) + '\n',
    );
    return null;
  }
}

// ---------------------------------------------------------------------------
// report / baseline
// ---------------------------------------------------------------------------

function cmdReport(args: string[]): number {
  const resultsPath: string = path.resolve(argValue(args, '--results') ?? DEFAULT_RESULTS);
  const rows: TallyRow[] = readRows(resultsPath);
  if (rows.length === 0) {
    process.stdout.write('bench report: no results rows yet\n');
    return 0;
  }
  for (const row of rows) {
    const stops: number = Object.values(row.stops.byCode).reduce((sum, n) => sum + n, 0);
    process.stdout.write(
      row.run_id +
        ' trial ' + String(row.trial_index) +
        ' ' + row.job +
        ' (' + row.kind + ')' +
        (row.outcome === 'failed' ? ' (failed)' : '') +
        ' minutes ' + String(Math.round(row.minutes * 100) / 100) +
        ' cost $' + String(Math.round(row.cost_usd * 100) / 100) +
        ' tokens out ' + String(row.tokens.output) +
        ' cache-r ' + String(row.tokens.cacheRead) +
        ' cache-c ' + String(row.tokens.cacheCreation) +
        ' stops ' + String(stops) +
        ' claude ' + row.claude_version +
        ' session total ' + String(row.session_total_after) + '/' + String(SESSION_TOTAL_MARK) +
        '\n',
    );
  }
  const sequencing = verifySequencing(rows);
  if (!sequencing.ok) {
    for (const violation of sequencing.violations) process.stderr.write('bench sequencing violation: ' + violation + '\n');
    return 1;
  }
  process.stdout.write('bench sequencing: ok (' + String(rows.length) + ' rows)\n');
  return 0;
}

function cmdBaseline(args: string[]): number {
  const resultsPath: string = path.resolve(argValue(args, '--results') ?? DEFAULT_RESULTS);
  const rows: TallyRow[] = readRows(resultsPath);
  if (rows.length === 0) fail('bench baseline: no results rows in ' + resultsPath);
  const versions: string[] = [...new Set(rows.map((row) => row.claude_version))];
  if (versions.length !== 1) fail('bench baseline: rows carry more than one claude version: ' + versions.join(', '));
  const commits: string[] = [...new Set(rows.map((row) => row.commit))];
  const text: string = renderBaseline(rows, { pinnedVersion: versions[0], commit: commits.join(', ') });
  const out: string = path.join(BENCH_DIR, 'baseline.md');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text);
  process.stdout.write('bench baseline: wrote ' + out + '\n');
  return 0;
}

// ---------------------------------------------------------------------------
// pin
// ---------------------------------------------------------------------------

function cmdPin(): number {
  const version: string = installPin();
  process.stdout.write('bench pin: pinned claude ' + version + ' at ' + PIN_DIR + '\n');
  return 0;
}

// ---------------------------------------------------------------------------
// build-prep-input (D7): the regeneration procedure for the job (c) input.
// Copies the unique-pages recording artifacts and business, prunes to
// bed-bugs/new-providence-nj/chatham-nj, resets statuses to pending, rewrites
// batch assignments to one unit per batch, generates the three handoffs with
// the real batch-lane create in a scratch tree with the repo's .claude
// symlinked in, and writes the mapped input layout.
// ---------------------------------------------------------------------------

const REC_ROOT: string = path.join(REPO_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'client-voice-spine', 'website');
const SPEC_REL: string = '.spec/workspaces/website/context/writing/hollow-brook/unit-specs';
const PAGES_REL: string = '.spec/workspaces/website/deliverables/writing/pages/hollow-brook';
const HANDOFFS_REL: string = '.spec/workspaces/website/orchestrator/handoffs';
const PREP_UNITS: string[] = ['bed-bugs', 'new-providence-nj', 'chatham-nj'];
const PREP_TARGET: CaptureTarget = { workspace: 'website', blueprint: 'local-business-website' };

interface ManifestUnit {
  unit_id: string;
  route: string;
  status?: string;
  batch_id?: number;
  batch_sequence?: number;
  [key: string]: unknown;
}

function copyIntoPrep(scratch: string, out: string): void {
  const copies: [string, string][] = [
    ['.spec/shared/business', 'spec/shared/business'],
    [SPEC_REL, 'spec/workspaces/website/context/writing/hollow-brook/unit-specs'],
    [path.join(PAGES_REL, 'manifest.yaml'), 'spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml'],
    [HANDOFFS_REL, 'spec/workspaces/website/orchestrator/handoffs'],
    ['.spec/workspaces/website/orchestrator/state.md', 'spec/workspaces/website/orchestrator/state.md'],
    ['.spec/config.md', 'spec/config.md'],
    ['.temp/website-inputs/writer-objective.md', 'temp/website-inputs/writer-objective.md'],
  ];
  fs.rmSync(out, { recursive: true, force: true });
  for (const [from, to] of copies) {
    const source: string = path.join(scratch, from);
    const target: string = path.join(out, to);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.cpSync(source, target, { recursive: true });
  }
}

function buildPrepInput(out: string): void {
  const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'step-bench-prep-'));
  try {
    fs.symlinkSync(path.join(REPO_ROOT, '.claude'), path.join(scratch, '.claude'));
    const artifacts: string = path.join(REC_ROOT, 'unique-pages', 'artifacts', 'workspaces', 'website');
    fs.mkdirSync(path.join(scratch, SPEC_REL), { recursive: true });
    fs.cpSync(path.join(artifacts, 'context/writing/hollow-brook/unit-specs'), path.join(scratch, SPEC_REL), { recursive: true });
    fs.mkdirSync(path.join(scratch, PAGES_REL), { recursive: true });
    fs.cpSync(path.join(artifacts, 'deliverables/writing/pages/hollow-brook/manifest.yaml'), path.join(scratch, PAGES_REL, 'manifest.yaml'));
    fs.cpSync(path.join(REC_ROOT, 'inputs', 'unique-pages', 'business'), path.join(scratch, '.spec', 'shared', 'business'), { recursive: true });
    fs.mkdirSync(path.join(scratch, '.temp', 'website-inputs'), { recursive: true });
    fs.cpSync(path.join(REC_ROOT, 'inputs', 'writer-objective.md'), path.join(scratch, '.temp', 'website-inputs', 'writer-objective.md'));
    writeSpecRoots(scratch, PREP_TARGET);
    writeWorkspaceState(scratch, PREP_TARGET, 'content-writing');

    // prune homepage: the closure-minimal drop. bed-bugs links only to the
    // two towns and they link back, so no spec internal_links need editing;
    // verify rather than assume.
    fs.rmSync(path.join(scratch, SPEC_REL, 'homepage.yaml'));
    const manifestPath: string = path.join(scratch, PAGES_REL, 'manifest.yaml');
    const manifest = yaml.parse(fs.readFileSync(manifestPath, 'utf8')) as { units: ManifestUnit[]; total_units: number; batching?: { total_batches?: number } };
    manifest.units = manifest.units.filter((unit) => unit.unit_id !== 'homepage');
    const routes: Set<string> = new Set(manifest.units.map((unit) => unit.route));
    manifest.units.forEach((unit, index) => {
      unit.status = 'pending';
      unit.batch_id = index + 1;
      unit.batch_sequence = 0;
    });
    manifest.total_units = manifest.units.length;
    if (manifest.batching !== undefined) manifest.batching.total_batches = manifest.units.length;
    fs.writeFileSync(manifestPath, yaml.stringify(manifest));

    const linksPath: string = path.join(scratch, SPEC_REL, 'internal-links.yaml');
    const links = yaml.parse(fs.readFileSync(linksPath, 'utf8')) as { links: { from_slug: string; to_route: string }[] };
    links.links = links.links.filter((link) => link.from_slug !== 'homepage' && link.to_route !== '/');
    for (const link of links.links) {
      if (!routes.has(link.to_route)) throw new Error('build-prep-input: internal-links.yaml route ' + link.to_route + ' has no surviving unit');
    }
    fs.writeFileSync(linksPath, yaml.stringify(links));

    for (const unit of manifest.units) {
      const specPath: string = path.join(scratch, SPEC_REL, unit.unit_id + '.yaml');
      const spec = yaml.parse(fs.readFileSync(specPath, 'utf8')) as { inputs?: { internal_links?: { to_route: string }[] } };
      for (const link of spec.inputs?.internal_links ?? []) {
        if (!routes.has(link.to_route)) throw new Error('build-prep-input: spec ' + unit.unit_id + ' links to dropped route ' + link.to_route);
      }
    }

    const assignments = {
      config: { parallel_max: 5, units_per_agent_per_round: 1, total_units: manifest.units.length, total_batches: manifest.units.length },
      batches: manifest.units.map((unit, index) => ({ batch_id: index + 1, unit_ids: [unit.unit_id], unit_count: 1 })),
      rounds: [{ round_number: 1, batch_ids: manifest.units.map((_, index) => index + 1), units_in_round: manifest.units.length }],
    };
    fs.writeFileSync(path.join(scratch, SPEC_REL, '_batch-assignments.yaml'), yaml.stringify(assignments));
    fs.writeFileSync(path.join(scratch, SPEC_REL, 'parent.json'), JSON.stringify({
      '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
      blueprint: PREP_TARGET.blueprint, phase: 'content-writing',
      inputs: {}, outputs: { log_path: '/parent.md' },
    }, null, 2) + '\n');

    const create = Bun.spawnSync(
      [
        'bun', '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
        '/' + PAGES_REL + '/manifest.yaml',
        '/' + SPEC_REL + '/_batch-assignments.yaml',
        '/' + HANDOFFS_REL,
        'website-writing',
        '1',
        '/.temp/website-inputs/writer-objective.md',
        '/.spec/workspaces/website/logs/writing/write-batch',
        '/' + SPEC_REL + '/parent.json',
        'write-batch',
      ],
      { cwd: scratch },
    );
    if (create.exitCode !== 0) {
      throw new Error('build-prep-input: batch-lane create exited ' + String(create.exitCode) + ': ' + create.stderr.toString());
    }
    const handoffs: string[] = create.stdout
      .toString()
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.endsWith('.json'));
    if (handoffs.length === 0) throw new Error('build-prep-input: batch-lane create emitted no handoffs: ' + create.stdout.toString());
    // batch-lane prints absolute real paths inside the scratch root.
    for (const handoff of handoffs) {
      if (!path.isAbsolute(handoff) || !fs.existsSync(handoff)) throw new Error('build-prep-input: emitted handoff missing: ' + handoff);
      if (!handoff.startsWith(scratch)) throw new Error('build-prep-input: emitted handoff escaped the scratch root: ' + handoff);
    }

    copyIntoPrep(scratch, out);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// entry
// ---------------------------------------------------------------------------

async function main(): Promise<number> {
  const args: string[] = process.argv.slice(2);
  const command: string | undefined = args[0];
  const rest: string[] = args.slice(1);
  if (command === 'pin') return cmdPin();
  if (command === 'run') return cmdRun(rest);
  if (command === 'report') return cmdReport(rest);
  if (command === 'baseline') return cmdBaseline(rest);
  if (command === 'build-prep-input') {
    const out: string = path.resolve(argValue(rest, '--output') ?? path.join(BENCH_DIR, 'prep-input'));
    buildPrepInput(out);
    process.stdout.write('bench build-prep-input: wrote ' + out + '\n');
    return 0;
  }
  process.stderr.write('usage: bench.ts pin|run|report|baseline|build-prep-input\n');
  return 1;
}

process.exit(await main());
