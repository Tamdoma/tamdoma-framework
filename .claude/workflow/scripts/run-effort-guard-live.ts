#!/usr/bin/env bun
/**
 * RUN EFFORT GUARD LIVE - builds a scratch consumer (copied .claude/ plus
 * integrations/, fork workers test-live-batch and test-live-batch-low, seeded
 * .spec/) and drives four live 'claude -p --output-format json' dispatches of
 * meta-batch-slot-1, one per guard outcome. Writes one receipt per run to
 * .temp/effort-dispatch-guard/runs.json relative to the worktree root.
 *
 * Usage: bun .claude/workflow/scripts/run-effort-guard-live.ts [--scratch-root <dir>]
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { defaultRoot } from './shared-utils';

const SLOT = 'meta-batch-slot-1';
const WORKER = 'test-live-batch';
const WORKER_LOW = 'test-live-batch-low';
const DEFAULT_SCRATCH = '.temp/effort-dispatch-guard-live';
const RECEIPTS_REL = path.join('.temp', 'effort-dispatch-guard', 'runs.json');
const RUN_TIMEOUT_MS = 10 * 60 * 1000;

interface RunSpec {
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
    inputs: {},
    outputs: {
      log_path: '/.spec/testing/logs/' + run.worker + '/2026-09-23-' + run.run + '.md'
    },
    user_confirmation: { proceed: true }
  };
}

function buildScratch(root: string, scratch: string): void {
  fs.rmSync(scratch, { recursive: true, force: true });
  fs.mkdirSync(scratch, { recursive: true });
  fs.cpSync(path.join(root, '.claude'), path.join(scratch, '.claude'), { recursive: true });
  fs.cpSync(path.join(root, 'integrations'), path.join(scratch, 'integrations'), { recursive: true });
  rewriteBangLines(scratch);

  for (const spec of [{ name: WORKER, effort: 'medium' }, { name: WORKER_LOW, effort: 'low' }]) {
    const dir = path.join(scratch, '.claude', 'skills', spec.name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'SKILL.md'), workerSkillMd(spec.name, spec.effort).replaceAll('__SCRATCH__', scratch), 'utf8');
  }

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

  for (const run of RUNS) {
    fs.writeFileSync(
      path.join(specDir, 'orchestrator', 'handoffs', 'live-' + run.run + '.json'),
      JSON.stringify(handoffJson(run), null, 2) + '\n',
      'utf8'
    );
  }
}

async function runClaude(scratch: string, run: RunSpec): Promise<RunReceipt> {
  const handoffRel = '/.spec/orchestrator/handoffs/live-' + run.run + '.json';
  const prompt = 'Invoke the Skill tool with skill "' + SLOT + '" and args "' + handoffRel + '". Then stop.';
  const argv = ['claude', '-p', '--output-format', 'json', prompt, '--dangerously-skip-permissions'];
  const env: Record<string, string> = { ...process.env } as Record<string, string>;
  delete env.CLAUDE_PROJECT_DIR;
  delete env.TAMDOMA_TEST_SPEC_ROOT;
  delete env.CLAUDE_CODE_EFFORT_LEVEL;
  env.TAMDOMA_CAPTURE_HOOK_STDIN = '1';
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
    exit_code: exitCode
  };
}

async function main(): Promise<void> {
  const root = defaultRoot();
  const scratch = path.resolve(argValue(process.argv.slice(2), '--scratch-root') ?? path.join(root, DEFAULT_SCRATCH));
  buildScratch(root, scratch);
  console.log('scratch consumer: ' + scratch);

  const receipts: RunReceipt[] = [];
  for (const run of RUNS) {
    console.log('run ' + run.run + ' (expect ' + run.expected + ')...');
    const receipt = await runClaude(scratch, run);
    receipts.push(receipt);
    console.log('  session_id ' + receipt.session_id + ' exit ' + receipt.exit_code);
  }

  const reconcileEnv: Record<string, string> = { ...process.env } as Record<string, string>;
  delete reconcileEnv.CLAUDE_PROJECT_DIR;
  delete reconcileEnv.TAMDOMA_TEST_SPEC_ROOT;
  delete reconcileEnv.CLAUDE_CODE_EFFORT_LEVEL;
  const reconcile = spawnSync(
    'bun',
    [path.join(scratch, '.claude', 'hooks', 'scripts', 'effort-evidence-reconcile.ts')],
    { cwd: scratch, env: reconcileEnv, timeout: 60000, encoding: 'utf8' }
  );
  const reconcileLine = (reconcile.stdout ?? '').split('\n').find((line) => line.trim() !== '');
  console.log('reconcile: ' + (reconcileLine ?? 'exit ' + (reconcile.status ?? reconcile.error)));

  const receiptsPath = path.resolve(root, RECEIPTS_REL);
  fs.mkdirSync(path.dirname(receiptsPath), { recursive: true });
  fs.writeFileSync(receiptsPath, JSON.stringify(receipts, null, 2) + '\n', 'utf8');
  console.log('receipts: ' + receiptsPath);
}

if (import.meta.main) {
  await main();
}
