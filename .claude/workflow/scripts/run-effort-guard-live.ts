#!/usr/bin/env bun
/**
 * RUN EFFORT GUARD LIVE - builds one isolated scratch consumer per guard
 * outcome (copied .claude/ plus integrations/, the run's fork worker
 * test-live-batch or test-live-batch-low, seeded .spec/) and drives four live
 * 'claude -p --output-format json' dispatches of meta-batch-slot-1. Each
 * receipt records its exported state consumer and original transcript
 * consumer paths; hook captures route via TAMDOMA_CAPTURE_DIR.
 *
 * Usage: bun .claude/workflow/scripts/run-effort-guard-live.ts [--scratch-root <dir>] [--receipts <path>]
 * Default scratch root: a fresh mkdtemp under os.tmpdir(); default receipts
 * file: <scratchRoot>/runs.json.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defaultRoot } from './shared-utils';

const SLOT = 'meta-batch-slot-1';
const WORKER = 'test-live-batch';
const WORKER_LOW = 'test-live-batch-low';
const WORKER_EFFORT: Record<string, string> = { [WORKER]: 'medium', [WORKER_LOW]: 'low' };
const RUN_TIMEOUT_MS = 10 * 60 * 1000;

export interface RunSpec {
  run: string;
  worker: string;
  env_overrides: Record<string, string>;
  settings_local: { maxEffortLevel: string } | null;
  expected: string;
}

const RUNS: RunSpec[] = [
  { run: 'verified', worker: WORKER, env_overrides: {}, settings_local: null, expected: 'verified' },
  { run: 'effort-override-mismatch', worker: WORKER, env_overrides: { CLAUDE_CODE_EFFORT_LEVEL: 'high' }, settings_local: null, expected: 'effort-override-mismatch' },
  { run: 'effort-cap-below-pin', worker: WORKER, env_overrides: {}, settings_local: { maxEffortLevel: 'low' }, expected: 'effort-cap-below-pin' },
  { run: 'slot-worker-pin-mismatch', worker: WORKER_LOW, env_overrides: {}, settings_local: null, expected: 'slot-worker-pin-mismatch' }
];

interface RunReceipt {
  run: string;
  argv: string[];
  env_overrides: Record<string, string>;
  settings_local: { maxEffortLevel: string } | null;
  session_id: string;
  expected: string;
  handoff_path: string;
  exit_code: number;
  consumer: string;
  transcript_consumer: string;
}

function fail(message: string): never {
  console.error('run-effort-guard-live: ' + message);
  process.exit(1);
}

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  if (index < 0) return null;
  if (index + 1 >= args.length) fail('missing ' + flag + ' <dir>');
  return args[index + 1];
}

function workerSkillMd(name: string, effort: string): string {
  return [
    '---',
    'name: ' + name,
    'description: Live-run fork worker for the effort dispatch guard. Reads the handoff and writes the declared log.',
    'context: fork',
    'agent: general-purpose',
    'background: true',
    'model: claude-opus-5-5',
    'effort: ' + effort,
    'allowed-tools: [Read, Write]',
    'argument-hint: "[handoff-json-path]"',
    'argument-kind: handoff',
    'output-type: log',
    'batch:',
    '  parent: ' + name,
    '  units:',
    '    live-smoke: live-smoke',
    '---',
    '',
    '# ' + name,
    '',
    'Read the handoff JSON named by $ARGUMENTS, then Write outputs.log_path with frontmatter',
    'skill: ' + name + ' and status: success, body "DONE / Log <path>". Then stop.',
    '',
    '!`bun "__SCRATCH__/.claude/skills/_shared/scripts/inject-context.ts" ' + name + ' "$ARGUMENTS"`',
    ''
  ].join('\n');
}

function rewriteBangLines(scratch: string): void {
  const skillsDir = path.join(scratch, '.claude', 'skills');
  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
  const replacement = scratch + '/.claude/skills/_shared/scripts/inject-context.ts';
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillMd = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const content = fs.readFileSync(skillMd, 'utf8');
    if (!content.includes(needle)) continue;
    fs.writeFileSync(skillMd, content.split(needle).join(replacement), 'utf8');
  }
}

function handoffJson(run: RunSpec): Record<string, unknown> {
  return {
    '$schema': 'handoff-v1',
    id: 'live-effort-' + run.run,
    skill: run.worker,
    mode: 'direct',
    route: 'live-smoke',
    inputs: {},
    outputs: {
      log_path: '/.spec/testing/logs/' + run.worker + '/2026-09-23-' + run.run + '.md',
      deliverable_dir: '/.spec/testing/deliverables/' + run.worker + '/'
    },
    work: {
      items: [{ unit_id: 'live-smoke-1', unit_type: 'live-smoke' }]
    },
    user_confirmation: { proceed: true }
  };
}

function buildScratch(root: string, scratch: string, run: RunSpec): void {
  fs.rmSync(scratch, { recursive: true, force: true });
  fs.mkdirSync(scratch, { recursive: true });
  fs.cpSync(path.join(root, '.claude'), path.join(scratch, '.claude'), { recursive: true });
  fs.cpSync(path.join(root, 'integrations'), path.join(scratch, 'integrations'), { recursive: true });
  rewriteBangLines(scratch);

  const workerDir = path.join(scratch, '.claude', 'skills', run.worker);
  fs.mkdirSync(workerDir, { recursive: true });
  fs.mkdirSync(path.join(workerDir, 'subroutines'), { recursive: true });
  fs.writeFileSync(path.join(workerDir, 'subroutines', 'live-smoke.md'), '# Live smoke unit\n\nWrite the declared log and stop.\n', 'utf8');
  fs.writeFileSync(
    path.join(workerDir, 'SKILL.md'),
    workerSkillMd(run.worker, WORKER_EFFORT[run.worker]).replaceAll('__SCRATCH__', scratch),
    'utf8'
  );

  const specDir = path.join(scratch, '.spec');
  fs.mkdirSync(path.join(specDir, 'orchestrator', 'handoffs'), { recursive: true });
  fs.copyFileSync(
    path.join(root, '.claude', 'workflow', '.spec-template', 'config.md'),
    path.join(specDir, 'config.md')
  );
  fs.copyFileSync(
    path.join(root, '.claude', 'workflow', '.spec-template', 'orchestrator', 'state.md'),
    path.join(specDir, 'orchestrator', 'state.md')
  );

  fs.writeFileSync(
    path.join(specDir, 'orchestrator', 'handoffs', 'live-' + run.run + '.json'),
    JSON.stringify(handoffJson(run), null, 2) + '\n',
    'utf8'
  );
}

export async function runClaude(scratch: string, run: RunSpec): Promise<RunReceipt> {
  const handoffRel = '/.spec/orchestrator/handoffs/live-' + run.run + '.json';
  const prompt = 'Invoke the Skill tool with skill "' + SLOT + '" and args "' + handoffRel + '". Then stop.';
  const argv = ['claude', '-p', '--output-format', 'json', prompt, '--dangerously-skip-permissions'];
  const env: Record<string, string> = { ...process.env } as Record<string, string>;
  delete env.CLAUDE_PROJECT_DIR;
  delete env.TAMDOMA_TEST_SPEC_ROOT;
  delete env.CLAUDE_CODE_EFFORT_LEVEL;
  env.TAMDOMA_CAPTURE_HOOK_STDIN = '1';
  env.TAMDOMA_CAPTURE_DIR = path.join(scratch, '.temp');
  for (const [key, value] of Object.entries(run.env_overrides)) {
    env[key] = value;
  }

  const settingsLocalPath = path.join(scratch, '.claude', 'settings.local.json');
  if (run.settings_local !== null) {
    fs.writeFileSync(settingsLocalPath, JSON.stringify(run.settings_local) + '\n', 'utf8');
  }

  let stdout = '';
  let stderr = '';
  let exitCode = -1;
  try {
    const proc = Bun.spawn(argv, {
      cwd: scratch,
      stdout: 'pipe',
      stderr: 'pipe',
      env
    });
    const timer = setTimeout(() => proc.kill(), RUN_TIMEOUT_MS);
    const [out, err, code] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited
    ]);
    clearTimeout(timer);
    stdout = out;
    stderr = err;
    exitCode = code;
  } finally {
    if (run.settings_local !== null) {
      fs.rmSync(settingsLocalPath, { force: true });
    }
  }

  let result: { session_id?: string } | null = null;
  try {
    result = JSON.parse(stdout) as { session_id?: string };
  } catch {
    const lastLine = stdout.split('\n').filter((line) => line.trim() !== '').pop() ?? '';
    try {
      result = JSON.parse(lastLine) as { session_id?: string };
    } catch {
      result = null;
    }
  }
  if (result === null || typeof result.session_id !== 'string' || result.session_id === '') {
    fail('run ' + run.run + ': claude result missing session_id (exit ' + exitCode + '): '
      + stdout.slice(0, 1500) + ' | stderr: ' + stderr.slice(0, 1500));
  }

  return {
    run: run.run,
    argv,
    env_overrides: run.env_overrides,
    settings_local: run.settings_local,
    session_id: result.session_id,
    expected: run.expected,
    handoff_path: handoffRel,
    exit_code: exitCode,
    consumer: scratch,
    transcript_consumer: scratch
  };
}

export interface RunPaths {
  scratchRoot: string;
  receiptsPath: string;
  ownsScratch: boolean;
}

// Omitted flags default to a fresh mkdtemp under os.tmpdir(); receipts
// follow the scratch root unless --receipts names a path. ownsScratch is
// true when --scratch-root was absent: the root is this process's throwaway
// scratch, pruned on exit. A caller-named --scratch-root is never removed.
export function resolvePaths(args: string[]): RunPaths {
  const ownsScratch = argValue(args, '--scratch-root') === null;
  const scratchRoot = path.resolve(
    ownsScratch
      ? fs.mkdtempSync(path.join(os.tmpdir(), 'effort-guard-live-scratch-'))
      : argValue(args, '--scratch-root')!
  );
  const receiptsPath = path.resolve(argValue(args, '--receipts') ?? path.join(scratchRoot, 'runs.json'));
  return { scratchRoot, receiptsPath, ownsScratch };
}

async function main(): Promise<void> {
  const root = defaultRoot();
  const { scratchRoot, receiptsPath, ownsScratch } = resolvePaths(process.argv.slice(2));
  fs.rmSync(scratchRoot, { recursive: true, force: true });
  fs.mkdirSync(scratchRoot, { recursive: true });
  console.log('scratch consumers under: ' + scratchRoot);

  // Kept evidence must not depend on the consumer tree surviving: each
  // receipt points at an exported .spec under consumers/, and an owned
  // scratch root sheds its per-run consumer copies on exit (receipts and
  // exports stay as the named evidence; without runs.json nothing is
  // named, so the whole root goes). Registered on 'exit' so fail() and
  // thrown errors are covered the same as a normal return.
  const consumersDir = path.join(path.dirname(receiptsPath), 'consumers');
  let receiptsWritten = false;
  let scratchCleaned = false;
  const cleanOwnedScratch = (): void => {
    if (!ownsScratch || scratchCleaned || !fs.existsSync(scratchRoot)) return;
    scratchCleaned = true;
    if (!receiptsWritten) {
      fs.rmSync(scratchRoot, { recursive: true, force: true });
      return;
    }
    const keep = new Set([receiptsPath]);
    if (consumersDir === scratchRoot || consumersDir.startsWith(scratchRoot + path.sep)) {
      for (let dir = consumersDir; dir !== scratchRoot && dir.startsWith(scratchRoot + path.sep); dir = path.dirname(dir)) {
        keep.add(dir);
      }
    }
    for (let dir = path.dirname(receiptsPath); dir !== scratchRoot && dir.startsWith(scratchRoot + path.sep); dir = path.dirname(dir)) {
      keep.add(dir);
    }
    for (const entry of fs.readdirSync(scratchRoot)) {
      const entryPath = path.join(scratchRoot, entry);
      if (!keep.has(entryPath)) fs.rmSync(entryPath, { recursive: true, force: true });
    }
    if (fs.readdirSync(scratchRoot).length === 0) fs.rmdirSync(scratchRoot);
  };
  if (ownsScratch) process.on('exit', cleanOwnedScratch);

  const reconcileEnv: Record<string, string> = { ...process.env } as Record<string, string>;
  delete reconcileEnv.CLAUDE_PROJECT_DIR;
  delete reconcileEnv.TAMDOMA_TEST_SPEC_ROOT;
  delete reconcileEnv.CLAUDE_CODE_EFFORT_LEVEL;

  const receipts: RunReceipt[] = [];
  for (const run of RUNS) {
    const scratch = path.join(scratchRoot, run.run);
    buildScratch(root, scratch, run);
    console.log('run ' + run.run + ' (expect ' + run.expected + ', consumer ' + scratch + ')...');
    const receipt = await runClaude(scratch, run);
    receipts.push(receipt);
    console.log('  session_id ' + receipt.session_id + ' exit ' + receipt.exit_code);

    const reconcile = spawnSync(
      'bun',
      [path.join(scratch, '.claude', 'hooks', 'scripts', 'effort-evidence-reconcile.ts')],
      { cwd: scratch, env: reconcileEnv, timeout: 60000, encoding: 'utf8' }
    );
    const reconcileLine = (reconcile.stdout ?? '').split('\n').find((line) => line.trim() !== '');
    console.log('  reconcile: ' + (reconcileLine ?? 'exit ' + (reconcile.status ?? reconcile.error)));

    // Export the checker's inputs before any consumer deletion: the
    // receipt's consumer is the exported .spec holder, not the scratch
    // tree. Only owned scratch drops the per-run copy; a caller-named
    // --scratch-root keeps its consumers verbatim.
    const exported = path.join(consumersDir, run.run);
    fs.mkdirSync(exported, { recursive: true });
    fs.cpSync(path.join(scratch, '.spec'), path.join(exported, '.spec'), { recursive: true });
    receipt.consumer = exported;
    if (ownsScratch) fs.rmSync(scratch, { recursive: true, force: true });
  }

  fs.mkdirSync(path.dirname(receiptsPath), { recursive: true });
  fs.writeFileSync(receiptsPath, JSON.stringify(receipts, null, 2) + '\n', 'utf8');
  receiptsWritten = true;
  console.log('receipts: ' + receiptsPath);
}

if (import.meta.main) {
  await main();
}
