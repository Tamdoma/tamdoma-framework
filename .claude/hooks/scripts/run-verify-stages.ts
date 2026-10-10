#!/usr/bin/env bun

import { spawn, type ChildProcess } from 'child_process';

interface Stage {
  name: string;
  argv: string[];
}

interface StageOutcome {
  status: number | null;
  signal: NodeJS.Signals | null;
  error: Error | null;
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

let currentChild: ChildProcess | null = null;
let trappedSignal: NodeJS.Signals | null = null;

function onTerm(): void {
  trappedSignal = 'SIGTERM';
  currentChild?.kill('SIGTERM');
}
function onInt(): void {
  trappedSignal = 'SIGINT';
  currentChild?.kill('SIGINT');
}

process.on('SIGTERM', onTerm);
process.on('SIGINT', onInt);

async function runStages(): Promise<number> {
  for (let index = 0; index < stages.length; index++) {
    if (trappedSignal) {
      process.removeListener('SIGTERM', onTerm);
      process.removeListener('SIGINT', onInt);
      process.kill(process.pid, trappedSignal);
      return 1;
    }
    const stage = stages[index];
    const started = performance.now();
    const run = runStage(stage.argv);
    currentChild = run.child;
    const outcome = await run.outcome;
    currentChild = null;
    const wall = (performance.now() - started) / 1000;
    console.log(`verify-stage ${stage.name} wall_time=${wall.toFixed(1)}s ${stageResultToken(outcome, trappedSignal)}`);
    if (outcome.error) {
      console.error(`[verify-stages] ${stage.name} spawn failed: ${outcome.error.message}`);
    }
    if (trappedSignal) {
      reportSkipped(stages, index + 1, stage.name);
      process.removeListener('SIGTERM', onTerm);
      process.removeListener('SIGINT', onInt);
      process.kill(process.pid, trappedSignal);
      return 1;
    }
    if (outcome.error || outcome.status !== 0) {
      reportSkipped(stages, index + 1, stage.name);
      return outcome.status ?? 1;
    }
  }
  return 0;
}

process.exit(await runStages());
