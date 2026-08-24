#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runSpawnSync } from '../../child-process';
import type { RunStatusBlockEnvironmentalProbe } from '../lifecycle-model';
import type { RunStatusTarget } from '../repository-discovery';
import { resolveBlockReplayRoot } from '../repository-discovery';
import type { EnvironmentalProbeReading } from './environmental-probe-runner';

// `environmental` means the check COULD NOT PRODUCE A VERDICT, not that the verdict was
// inconvenient. The probe runs the recorded check once at the block's origin root before the block
// is written, so the route states a measurement rather than a claim: a check that terminates has
// produced a verdict and cannot be an environment problem, whichever way it went.
export const ENVIRONMENTAL_PROBE_CUTOFF_SECONDS = 600;

export const ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE = 'LIFECYCLE_ENVIRONMENTAL_PROBE_CUTOFF_SECONDS';

// Fixtures need a cutoff they can reach in seconds. How long the probe RUNS is caller-settable; how
// long a run must have been for `unterminated` to mean anything is not, and is the constant above.
// Admission is clamped to that floor in `environmentalProbeRefusal`, so a shortened cutoff can only
// refuse the caller's own block.
export function environmentalProbeCutoffSeconds(): number {
  const configured = process.env[ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE];
  if (configured === undefined) return ENVIRONMENTAL_PROBE_CUTOFF_SECONDS;
  const seconds = Number(configured);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    throw new Error(`${ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE} must be a positive number of seconds, got ${configured}`);
  }
  return seconds;
}

// The runner is hard-killed at its own cutoff and prints immediately after, so anything past this
// margin is the probe machinery failing rather than the check running long. That case refuses too:
// an unmeasured route is exactly what this guard exists to stop.
const PROBE_MACHINERY_MARGIN_SECONDS = 30;

const OBSERVATION_FILE_NAME = 'environmental-probe.jsonl';

export const ENVIRONMENTAL_PROBE_OBSERVATION_PROTOCOL = 'environmental-probe/v1' as const;

export interface EnvironmentalProbeObservation {
  protocol: typeof ENVIRONMENTAL_PROBE_OBSERVATION_PROTOCOL;
  at: string;
  target: string;
  origin_root: string;
  failing_check: string;
  outcome: EnvironmentalProbeReading['outcome'];
  exit_status: number | null;
  duration_seconds: number;
  cutoff_seconds: number;
  admitted: boolean;
}

export function environmentalProbeObservationPath(controlRoot: string): string {
  return path.join(controlRoot, 'issues', 'run', 'lifecycle', OBSERVATION_FILE_NAME);
}

const PROBE_OUTCOMES: readonly EnvironmentalProbeReading['outcome'][] = ['passed', 'failed', 'unterminated'];

function isProbeOutcome(value: unknown): value is EnvironmentalProbeReading['outcome'] {
  return PROBE_OUTCOMES.some((outcome) => outcome === value);
}

export function parseEnvironmentalProbeReading(stdout: string): EnvironmentalProbeReading {
  const lines = stdout.trim().split('\n');
  const record = JSON.parse(lines[lines.length - 1]) as Record<string, unknown>;
  const { outcome, exitStatus, durationSeconds, cutoffSeconds } = record;
  const readable =
    isProbeOutcome(outcome) &&
    typeof durationSeconds === 'number' &&
    typeof cutoffSeconds === 'number' &&
    (exitStatus === null || typeof exitStatus === 'number');
  if (!readable) throw new Error(`Environmental probe printed an unreadable reading: ${JSON.stringify(stdout)}`);
  return { outcome, exitStatus, durationSeconds, cutoffSeconds };
}

export function probeEnvironmentalWall(
  failingCheck: string,
  originRoot: string,
  cutoffSeconds: number
): EnvironmentalProbeReading {
  const runnerPath = path.join(import.meta.dir, 'environmental-probe-runner.ts');
  const run = runSpawnSync(
    process.execPath,
    ['--no-install', runnerPath, String(cutoffSeconds), originRoot, failingCheck],
    {
      encoding: 'utf8',
      timeout: (cutoffSeconds + PROBE_MACHINERY_MARGIN_SECONDS) * 1000,
      killSignal: 'SIGKILL'
    }
  );
  if (run.error !== undefined) throw run.error;
  if (run.status !== 0) {
    throw new Error(
      `Environmental probe runner failed (exit ${run.status} signal ${run.signal}) for ${JSON.stringify(failingCheck)} in ${originRoot}: ${run.stderr}`
    );
  }
  return parseEnvironmentalProbeReading(run.stdout);
}

// Run-by-run history of what the probe saw, and nothing else: no decision reads this file. It is the
// only durable trace of a refused open, where the block itself is never written — an exit-0 probe
// against an executor that genuinely observed a failure is a flake finding, and refusing without
// recording it would trade a visible misclassification for an invisible flake class.
export function appendEnvironmentalProbeObservation(
  controlRoot: string,
  observation: Omit<EnvironmentalProbeObservation, 'protocol' | 'at'>
): string {
  const filePath = environmentalProbeObservationPath(controlRoot);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.appendFileSync(
    filePath,
    `${JSON.stringify({
      protocol: ENVIRONMENTAL_PROBE_OBSERVATION_PROTOCOL,
      at: new Date().toISOString(),
      ...observation
    })}\n`,
    'utf8'
  );
  return filePath;
}

export interface EnvironmentalProbeVerdict {
  reading: EnvironmentalProbeReading;
  probe: RunStatusBlockEnvironmentalProbe;
  originRoot: string;
  refusal?: { message: string; allowed: readonly string[] };
}

// The asymmetry is the whole rule. A check that TERMINATES has produced a verdict and is conclusive
// at any cutoff. A check that does NOT terminate against a SHORTENED cutoff has been proved slower
// than that cutoff and nothing else, so a lowered cutoff may refuse an environmental claim and must
// never admit one.
export function environmentalProbeRefusal(reading: EnvironmentalProbeReading): EnvironmentalProbeVerdict['refusal'] {
  if (reading.outcome === 'unterminated') {
    if (reading.cutoffSeconds >= ENVIRONMENTAL_PROBE_CUTOFF_SECONDS) return undefined;
    return {
      message: 'check outran a shortened cutoff, which proves it slow rather than unanswerable',
      allowed: [`re-open with ${ENVIRONMENTAL_PROBE_CUTOFF_VARIABLE} unset`, 'open no block']
    };
  }
  // Both messages stay short on purpose: the refusal clips at
  // RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS and `allowed` renders after `message`, so prose
  // spent here is taken directly from the corrective the executor has to act on.
  if (reading.outcome === 'passed') {
    return {
      message: 'check now exits 0 at its origin root; the wall it names is not there',
      allowed: ['record what the check reports', 'open no block']
    };
  }
  return {
    message: 'check terminated with a verdict; reproducible, not environmental',
    allowed: ['pre-existing-quality-failure', 'plan-amendment']
  };
}

// The measured figures are reported here rather than inside the refusal: that message clips at
// RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS, and every code point spent on numbers is one taken
// from the corrective the executor has to act on.
export function judgeEnvironmentalOpen(target: RunStatusTarget, failingCheck: string): EnvironmentalProbeVerdict {
  const originRoot = resolveBlockReplayRoot(target.controlRoot, target.slug);
  const cutoffSeconds = environmentalProbeCutoffSeconds();
  console.log(
    `open-block: probing ${JSON.stringify(failingCheck)} in ${originRoot} against a ${cutoffSeconds}s cutoff`
  );
  const reading = probeEnvironmentalWall(failingCheck, originRoot, cutoffSeconds);
  const refusal = environmentalProbeRefusal(reading);
  const durationSeconds = Math.round(reading.durationSeconds);
  console.log(
    `open-block: probe ${reading.outcome} after ${durationSeconds}s against a ${reading.cutoffSeconds}s cutoff (exit ${reading.exitStatus})`
  );
  appendEnvironmentalProbeObservation(target.controlRoot, {
    target: target.repoPath,
    origin_root: originRoot,
    failing_check: failingCheck,
    outcome: reading.outcome,
    exit_status: reading.exitStatus,
    duration_seconds: durationSeconds,
    cutoff_seconds: reading.cutoffSeconds,
    admitted: refusal === undefined
  });
  return {
    reading,
    probe: { duration_seconds: durationSeconds, cutoff_seconds: reading.cutoffSeconds },
    originRoot,
    ...(refusal === undefined ? {} : { refusal })
  };
}
