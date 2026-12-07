#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { spawn, type ChildProcess } from 'child_process';
import { computeGateDecision, parseLaneUnits, scanGateAttribution, type GateDecision } from './verify-scope-gate';

interface Stage {
  name: string;
  argv: string[];
}

interface StageOutcome {
  status: number | null;
  signal: NodeJS.Signals | null;
  error: Error | null;
}

interface LanePlan {
  mode: 'parallel' | 'sequential';
  continueOnError: boolean;
  lanes: string[];
}

function parseStages(rawArgs: string[]): Stage[] {
  const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
  const groups: string[][] = [[]];
  for (const arg of args) {
    if (arg === '--') {
      groups.push([]);
    } else {
      groups[groups.length - 1].push(arg);
    }
  }
  return groups
    .filter((group) => group.length > 0)
    .map((group) => {
      const tokens = group.join(' ').trim().split(/\s+/);
      return { name: tokens[tokens.length - 1], argv: group };
    });
}

function parseLaneLimit(value: string | undefined): number | null {
  if (value === undefined || value === '') return null;
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new TypeError(`TAMDOMA_VERIFY_JOBS must be a positive integer, got ${JSON.stringify(value)}`);
  }
  return Number(value);
}

// A stage whose argv is `bun run <script>` and whose script body is a bun
// lane runner expands to per-lane children when a limit is set. Anything
// else stays a single child.
function lanePlanFor(stage: Stage): LanePlan | null {
  if (stage.argv[0] !== 'bun' || stage.argv[1] !== 'run' || stage.argv.length !== 3) return null;
  const scripts = readManifestScripts(process.cwd());
  const body = scripts[stage.argv[2]];
  if (typeof body !== 'string') return null;
  const match = body.match(/^bun run\s+--(parallel|sequential)((?:\s+--no-exit-on-error)*)\s+(.+)$/);
  if (!match) return null;
  return {
    mode: match[1] as 'parallel' | 'sequential',
    continueOnError: match[2].includes('--no-exit-on-error'),
    lanes: match[3].trim().split(/\s+/).filter((token) => token !== ''),
  };
}

function readManifestScripts(cwd: string): Record<string, string> {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(cwd, 'package.json'), 'utf8')
  ) as { scripts?: Record<string, string> };
  return manifest.scripts ?? {};
}

// Mirrors `bun run <name>` output attribution: every child output line is
// rewritten with the lane name prefix that `bun run --parallel` prints.
function spawnLane(lane: string, onLine: (lane: string, line: string) => void): { child: ChildProcess; outcome: Promise<StageOutcome> } {
  const child = spawn('bun', ['run', lane], { stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) {
    let pending = '';
    stream?.on('data', (chunk: Buffer) => {
      pending += chunk.toString();
      const lines = pending.split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) onLine(lane, line);
    });
    stream?.on('end', () => {
      if (pending !== '') onLine(lane, pending);
      pending = '';
    });
  }
  const outcome = new Promise<StageOutcome>((resolve) => {
    let settled = false;
    child.on('error', (error: Error) => {
      if (settled) return;
      settled = true;
      resolve({ status: null, signal: null, error });
    });
    child.on('exit', (status: number | null, signal: NodeJS.Signals | null) => {
      if (settled) return;
      settled = true;
      resolve({ status, signal, error: null });
    });
  });
  return { child, outcome };
}

function runStage(argv: string[]): { child: ChildProcess; outcome: Promise<StageOutcome> } {
  const child = spawn(argv[0], argv.slice(1), { stdio: 'inherit' });
  const outcome = new Promise<StageOutcome>((resolve) => {
    let settled = false;
    child.on('error', (error: Error) => {
      if (settled) return;
      settled = true;
      resolve({ status: null, signal: null, error });
    });
    child.on('exit', (status: number | null, signal: NodeJS.Signals | null) => {
      if (settled) return;
      settled = true;
      resolve({ status, signal, error: null });
    });
  });
  return { child, outcome };
}

// The scope gate reads lane exits and failing titles out of core's output,
// so the core stage runs piped and is tee'd through to this process's
// streams unchanged. Bun's `--parallel` attribution lines (`<lane> |
// Exited with code N`, `(fail)` titles) live on the child's stderr; only
// lines the gate scans are tapped, never the full output.
const GATE_TAP = /\| Exited with code \d+\s*$|\| Signaled: \w+\s*$|\(fail\) |error: script "[^"]+" exited with code/;

function teeStream(
  stream: NodeJS.ReadableStream | null,
  sink: NodeJS.WritableStream,
  tap?: (line: string) => void,
): void {
  if (stream === null) return;
  let pending = '';
  stream.on('data', (chunk: Buffer) => {
    sink.write(chunk);
    if (tap === undefined) return;
    pending += chunk.toString();
    const lines = pending.split('\n');
    pending = lines.pop() ?? '';
    for (const line of lines) {
      if (GATE_TAP.test(line)) tap(line);
    }
  });
  stream.on('end', () => {
    if (pending !== '' && tap !== undefined && GATE_TAP.test(pending)) tap(pending);
    pending = '';
  });
}

function runStageTapped(argv: string[], tap: (line: string) => void): { child: ChildProcess; outcome: Promise<StageOutcome> } {
  const child = spawn(argv[0], argv.slice(1), { stdio: ['inherit', 'pipe', 'pipe'] });
  teeStream(child.stdout, process.stdout);
  teeStream(child.stderr, process.stderr, tap);
  const outcome = new Promise<StageOutcome>((resolve) => {
    let settled = false;
    child.on('error', (error: Error) => {
      if (settled) return;
      settled = true;
      resolve({ status: null, signal: null, error });
    });
    child.on('exit', (status: number | null, signal: NodeJS.Signals | null) => {
      if (settled) return;
      settled = true;
      resolve({ status, signal, error: null });
    });
  });
  return { child, outcome };
}

function stageResultToken(outcome: StageOutcome, trappedSignal: NodeJS.Signals | null): string {
  if (trappedSignal) return `signal=${trappedSignal}`;
  if (outcome.error) return 'exit_code=1';
  if (outcome.signal) return `signal=${outcome.signal}`;
  return `exit_code=${outcome.status}`;
}

function reportSkipped(stages: Stage[], startIndex: number, failedName: string): void {
  for (const stage of stages.slice(startIndex)) {
    console.log(`verify-stage ${stage.name} not_run`);
    console.log(`[verify-stages] ${stage.name} did not run: ${failedName} failed`);
  }
}

const stages = parseStages(process.argv.slice(2));
if (stages.length === 0) {
  throw new TypeError('Usage: run-verify-stages.ts -- <command> [args...]');
}

// K1: custom runners never load the test preload, so the verify runner sets
// the same refusal surface itself — the k1-stubs directory first on PATH and
// the in-process refusal flag, set unconditionally: the merge run is never a
// place where the =0 escape applies. bun test lanes get it from the preload
// too; the values match, so the duplication is a no-op there. The stub dir
// resolves against this script's own location, not the cwd, so a stage
// spawned from another directory still gets the refusal surface.
const k1StubDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'k1-stubs');
process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER = '1';
process.env.PATH = `${k1StubDir}:${process.env.PATH ?? ''}`;

const laneLimit = parseLaneLimit(process.env.TAMDOMA_VERIFY_JOBS);

const runningChildren = new Set<ChildProcess>();
let trappedSignal: NodeJS.Signals | null = null;

function onTerm(): void {
  trappedSignal = 'SIGTERM';
  for (const child of runningChildren) child.kill('SIGTERM');
}
function onInt(): void {
  trappedSignal = 'SIGINT';
  for (const child of runningChildren) child.kill('SIGINT');
}

process.on('SIGTERM', onTerm);
process.on('SIGINT', onInt);

// Runs one stage's lanes under the limit, stopping queued launches on signals.
async function runStageLanes(plan: LanePlan, tap?: (line: string) => void): Promise<StageOutcome> {
  const outcomes = new Map<string, StageOutcome>();
  const pending: Promise<StageOutcome>[] = [];
  let cursor = 0;

  const launch = (): void => {
    const lane = plan.lanes[cursor];
    cursor += 1;
    const run = spawnLane(lane, (name, line) => {
      console.log(`${name} | ${line}`);
      if (tap !== undefined && GATE_TAP.test(line)) tap(`${name} | ${line}`);
    });
    runningChildren.add(run.child);
    pending.push(run.outcome.then((outcome) => {
      runningChildren.delete(run.child);
      outcomes.set(lane, outcome);
      if (tap !== undefined && outcome.status !== 0) {
        tap(`${lane} | Exited with code ${outcome.status ?? 1}`);
      }
      return outcome;
    }));
  };

  let firstFailedOutcome: StageOutcome | null = null;
  if (plan.mode === 'sequential') {
    for (let laneIndex = 0; laneIndex < plan.lanes.length; laneIndex++) {
      if (trappedSignal) break;
      launch();
      const outcome = await pending[pending.length - 1];
      if (outcome.error || outcome.status !== 0) {
        firstFailedOutcome = outcome;
        if (!plan.continueOnError) break;
      }
    }
  } else {
    const cap = Math.min(laneLimit ?? plan.lanes.length, plan.lanes.length);
    while (pending.length > 0 || (!trappedSignal && cursor < plan.lanes.length)) {
      while (!trappedSignal && cursor < plan.lanes.length && pending.length < cap && (plan.continueOnError || firstFailedOutcome === null)) {
        launch();
      }
      if (pending.length === 0) break;
      const finished = await Promise.race(pending.map((done) => done.then((outcome) => ({ done, outcome }))));
      pending.splice(pending.indexOf(finished.done), 1);
      if (firstFailedOutcome === null && (finished.outcome.error || finished.outcome.status !== 0)) {
        firstFailedOutcome = finished.outcome;
      }
    }
  }
  return summarizeStageOutcomes(plan, outcomes, firstFailedOutcome);
}

function summarizeStageOutcomes(plan: LanePlan, outcomes: Map<string, StageOutcome>, firstFailed: StageOutcome | null): StageOutcome {
  for (const lane of plan.lanes) {
    const outcome = outcomes.get(lane);
    if (!outcome) {
      console.log(`verify-lane ${lane} not_run`);
      continue;
    }
    console.log(`verify-lane ${lane} ${stageResultToken(outcome, trappedSignal)}`);
  }
  if (trappedSignal) return { status: null, signal: null, error: null };
  if (firstFailed === null) return { status: 0, signal: null, error: null };
  if (firstFailed.error) return { status: null, signal: null, error: firstFailed.error };
  if (firstFailed.signal) return { status: null, signal: firstFailed.signal, error: null };
  return { status: firstFailed.status, signal: null, error: null };
}

function reRaiseTrappedSignal(): number {
  if (!trappedSignal) return 0;
  process.removeListener('SIGTERM', onTerm);
  process.removeListener('SIGINT', onInt);
  process.kill(process.pid, trappedSignal);
  return 1;
}

// ---- log-only scope gate (verify-scope-gate leaf) ----
// After cheap, before core launches: compute which area lanes the diff from
// AKROGON_BASE reaches and print the would-skip lanes, skipping nothing.
// After core: print the one record line the 50-land measurement reads. The
// gate never changes verify's exit code: any error inside it prints `run
// all` with the error and its stack, and the run goes on.
function computeDecisionGuarded(): GateDecision {
  try {
    if (process.env.TAMDOMA_SCOPE_GATE_DEBUG_THROW === '1') {
      throw new Error('scope gate debug throw (TAMDOMA_SCOPE_GATE_DEBUG_THROW)');
    }
    return computeGateDecision(process.cwd());
  } catch (error) {
    const err = error as Error;
    console.log(`verify-scope: run all: error ${err.message}`);
    console.error(`verify-scope: error stack: ${err.stack ?? '(no stack)'}`);
    return {
      runAllReason: `error ${err.message}`,
      wouldSkip: [],
      unplaced: [],
      unresolved: [],
      base: null,
      head: null,
      scanMs: 0,
    };
  }
}

function printGateDecision(decision: GateDecision): void {
  if (decision.runAllReason !== null) {
    console.log(`verify-scope: run all: ${decision.runAllReason}`);
  } else if (decision.wouldSkip.length === 0) {
    console.log('verify-scope: would-skip none');
  } else {
    for (const lane of decision.wouldSkip) console.log(`verify-scope: would-skip ${lane}`);
  }
  for (const note of decision.unresolved) console.error(`verify-scope: note ${note}`);
}

function printGateRecord(decision: GateDecision, tappedLines: string[], coreFailed: boolean): void {
  try {
    const scripts = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')
    ) as { scripts?: Record<string, string> };
    const units = parseLaneUnits(scripts.scripts ?? {});
    const attribution = scanGateAttribution({ lines: tappedLines, units, coreFailed, root: process.cwd() });
    const laneExits = decision.wouldSkip
      .map((lane) => `${lane}:${attribution.laneExits.get(lane) ?? 0}`)
      .join(',');
    const wrongSkip = decision.wouldSkip.some((lane) => (attribution.laneExits.get(lane) ?? 0) !== 0);
    const fields = [
      `base=${decision.base ?? 'none'}`,
      `head=${decision.head ?? 'none'}`,
      `reason=${decision.runAllReason ?? 'none'}`,
      `would_skip=${decision.wouldSkip.length === 0 ? '[]' : `[${decision.wouldSkip.join(',')}]`}`,
      `lane_exits=${laneExits === '' ? '[]' : `[${laneExits}]`}`,
      `unplaced=${decision.unplaced.length === 0 ? '[]' : `[${decision.unplaced.join(',')}]`}`,
      `unresolved=${decision.unresolved.length}`,
      `attributable=${attribution.attributable}`,
      `wrong_skip=${wrongSkip}`,
      `scan_s=${decision.scanMs.toFixed(1)}`,
    ];
    console.log(`verify-scope: record ${fields.join(' ')}`);
  } catch (error) {
    console.error(`verify-scope: record failed: ${(error as Error).stack ?? (error as Error).message}`);
  }
}

async function runStages(): Promise<number> {
  const stageNames = stages.map((stage) => stage.name);
  const gateActive = stageNames.includes('framework:verify:cheap') && stageNames.includes('framework:verify:core');
  let gateDecision: GateDecision | null = null;
  for (let index = 0; index < stages.length; index++) {
    if (trappedSignal) {
      return reRaiseTrappedSignal();
    }
    const stage = stages[index];
    const started = performance.now();
    const plan = laneLimit === null ? null : lanePlanFor(stage);
    const isCore = gateActive && stage.name === 'framework:verify:core';
    if (isCore && gateDecision === null) {
      gateDecision = computeDecisionGuarded();
      printGateDecision(gateDecision);
    }
    const tappedLines: string[] = [];
    const tap = isCore ? (line: string): void => { tappedLines.push(line); } : undefined;
    let outcome: StageOutcome;
    if (plan === null) {
      const run = tap === undefined ? runStage(stage.argv) : runStageTapped(stage.argv, tap);
      runningChildren.add(run.child);
      outcome = await run.outcome;
      runningChildren.delete(run.child);
    } else {
      outcome = await runStageLanes(plan, tap);
    }
    const wall = (performance.now() - started) / 1000;
    console.log(`verify-stage ${stage.name} wall_time=${wall.toFixed(1)}s ${stageResultToken(outcome, trappedSignal)}`);
    if (outcome.error) {
      console.error(`[verify-stages] ${stage.name} spawn failed: ${outcome.error.message}`);
    }
    if (isCore && gateDecision !== null) {
      printGateRecord(gateDecision, tappedLines, outcome.error !== null || outcome.status !== 0);
    }
    if (trappedSignal) {
      reportSkipped(stages, index + 1, stage.name);
      return reRaiseTrappedSignal();
    }
    if (outcome.error || outcome.status !== 0) {
      reportSkipped(stages, index + 1, stage.name);
      return outcome.status ?? 1;
    }
  }
  return 0;
}

process.exit(await runStages());
